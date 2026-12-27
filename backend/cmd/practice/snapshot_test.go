package main

import (
	"bytes"
	"crypto/ed25519"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/binary"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"runtime"
	"sync"
	"testing"
	"time"
)

func TestSnapshot(t *testing.T) {
	dir, pin, p, b := fixture(t, scope)
	s, e := load(dir, pin)
	if e != nil {
		t.Fatal(e)
	}
	defer s.disk.Close()
	if _, e = os.Stat(s.disk.Name()); !os.IsNotExist(e) {
		t.Fatal("snapshot still linked")
	}
	srv := httptest.NewTLSServer(bounded(s))
	defer srv.Close()
	url := srv.URL + prefix + "g2-science.ema"
	file := filepath.Join(dir, p.Packages[0].SHA+".ema")
	if e = os.WriteFile(file, []byte("changed"), 0600); e != nil {
		t.Fatal(e)
	}
	if _, e = load(dir, pin); e == nil {
		t.Fatal("changed source admitted")
	}
	res, e := srv.Client().Get(url)
	if e != nil {
		t.Fatal(e)
	}
	got, e := io.ReadAll(res.Body)
	res.Body.Close()
	if e != nil || !bytes.Equal(got, b) {
		t.Fatal("source write changed snapshot")
	}
	// Inject a fault after the first block. No corrupt block may be returned.
	if _, e = s.disk.WriteAt([]byte{b[blockSize] ^ 1}, blockSize); e != nil {
		t.Fatal(e)
	}
	res, e = srv.Client().Get(url)
	if e == nil {
		got, e = io.ReadAll(res.Body)
		res.Body.Close()
		if e == nil || len(got) > blockSize || !bytes.Equal(got, b[:len(got)]) {
			t.Fatal("corruption escaped")
		}
	}
	// Withdrawal takes effect in a new process. The previous one must be drained.
	srv.Close()
	p.Packages = nil
	save(t, dir, p, nil)
	if _, e = load(dir, pin); e == nil {
		t.Fatal("empty release started")
	}
}

func makeCourse(t *testing.T, dir, id string, key ed25519.PrivateKey, n int) approval {
	t.Helper()
	enc := base64.RawURLEncoding.EncodeToString
	body := []byte(fmt.Sprintf(`{"mode":"reader","title":"Fixture","course":"%s","revision":1,"units":[{"id":"lamp"}]}`, id))
	media := bytes.Repeat(append([]byte{255, 243, 132, 196}, make([]byte, 188)...), n)
	exp := time.Now().Unix() + 365*86400
	type obj = map[string]any
	files := []obj{{"path": "course.json", "mime": "application/json", "sha256": sum(body), "bytes": len(body), "rightsExpiry": exp}}
	for i := range 9 {
		page := fmt.Sprintf("p%d", i)
		files = append(files, obj{"path": "speech/lamp/" + page + "/en.mp3", "mime": "audio/mpeg", "binding": "lesson", "unit": "lamp", "page": page, "locale": "en", "source": sum(body), "clearance": "public-practice", "sha256": sum(media), "bytes": len(media), "rightsExpiry": exp})
	}
	m, _ := json.Marshal(obj{"schema": 1, "minimumReader": 1, "scope": scope, "keyId": "pilot", "course": id, "revision": 1, "locale": "mul", "units": []obj{{"id": "lamp", "forms": []string{}}}, "files": files})
	h, _ := json.Marshal(obj{"course": enc(body), "manifest": enc(m), "signature": enc(ed25519.Sign(key, m))})
	data := make([]byte, 8, 8+len(h)+9*len(media))
	copy(data, "EMA3")
	binary.BigEndian.PutUint32(data[4:], uint32(len(h)))
	data = append(data, h...)
	for range 9 {
		data = append(data, media...)
	}
	a := approval{entry{id, 1, len(data), sum(data), sum(m), exp}, "synthetic"}
	if e := os.WriteFile(filepath.Join(dir, a.SHA+".ema"), data, 0600); e != nil {
		t.Fatal(e)
	}
	return a
}

func TestSnapshotCatalog(t *testing.T) {
	dir := t.TempDir()
	pub, key, e := ed25519.GenerateKey(rand.Reader)
	if e != nil {
		t.Fatal(e)
	}
	pin := base64.RawURLEncoding.EncodeToString(pub)
	frames := 200
	if os.Getenv("EMA_LARGE_SNAPSHOT") == "1" {
		frames = 10922
	}
	var p policy
	ids := map[string]bool{}
	for i := range 39 {
		id := fmt.Sprintf("qa-%02d", i)
		ids[id] = true
		p.Packages = append(p.Packages, makeCourse(t, dir, id, key, frames))
	}
	policyFile := filepath.Join(dir, "policy.json")
	update := func() {
		b, _ := json.Marshal(p)
		if e := os.WriteFile(policyFile, b, 0600); e != nil {
			t.Fatal(e)
		}
	}
	update()
	if _, e = load(dir, pin); e == nil {
		t.Fatal("QA course IDs in release policy")
	}
	allow := func(id string) bool { return ids[id] }
	s, e := loadCatalog(dir, pin, allow)
	if e != nil {
		t.Fatal(e)
	}
	defer s.disk.Close()
	info, e := s.disk.Stat()
	if e != nil {
		t.Fatal(e)
	}
	runtime.GC()
	var stats runtime.MemStats
	runtime.ReadMemStats(&stats)
	t.Logf("courses=%d disk_bytes=%d retained_go_heap=%d", len(s.items), info.Size(), stats.HeapAlloc)
	srv := httptest.NewTLSServer(bounded(s))
	defer srv.Close()
	c := srv.Client()
	res, e := c.Get(srv.URL + prefix + "catalog")
	if e != nil {
		t.Fatal(e)
	}
	var catalog struct{ Courses []entry }
	e = json.NewDecoder(res.Body).Decode(&catalog)
	res.Body.Close()
	if e != nil || len(catalog.Courses) != 39 {
		t.Fatal("catalog")
	}
	var wg sync.WaitGroup
	for i := range 8 {
		wg.Go(func() {
			a := catalog.Courses[i%4]
			url := srv.URL + prefix + a.Course + ".ema"
			r, e := c.Get(url)
			if e != nil {
				t.Error(e)
				return
			}
			h := sha256.New()
			at := int64(blockSize + i*17)
			_, e = io.CopyN(h, r.Body, at)
			r.Body.Close()
			if e != nil {
				t.Error(e)
				return
			}
			req, _ := http.NewRequest("GET", url, nil)
			req.Header.Set("Range", fmt.Sprintf("bytes=%d-", at))
			req.Header.Set("If-Range", r.Header.Get("ETag"))
			tail, e := c.Do(req)
			if e != nil {
				t.Error(e)
				return
			}
			defer tail.Body.Close()
			n, e := io.Copy(h, tail.Body)
			if e != nil || tail.StatusCode != 206 || n+at != int64(a.Bytes) || fmt.Sprintf("%x", h.Sum(nil)) != a.SHA {
				t.Error("resume mismatch")
			}
		})
	}
	wg.Wait()
	srv.Close()
	if e = s.disk.Close(); e != nil {
		t.Fatal(e)
	}
	p.Packages = p.Packages[1:2]
	update()
	next, e := loadCatalog(dir, pin, allow)
	if e != nil {
		t.Fatal(e)
	}
	defer next.disk.Close()
	if len(next.items) != 1 || next.items[0].Course != "qa-01" {
		t.Fatal("withdrawal")
	}
}
