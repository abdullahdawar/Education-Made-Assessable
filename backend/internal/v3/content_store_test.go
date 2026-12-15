package v3

import (
	"bytes"
	"crypto/ed25519"
	"crypto/rand"
	"database/sql"
	"encoding/binary"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
	"time"
)

func TestPublishedAsset(t *testing.T) {
	dir := t.TempDir()
	id := hash(lesson)
	path := filepath.Join(dir, id)
	check(t, os.WriteFile(path, lesson, 0600))
	c := fixtureConfig(t, &sql.DB{})
	c.Packages[0].Blobs = nil
	a := Approval{FullDigest: hash(c.Packages[0].Manifest), Revision: 2, ReviewID: "fixture", RightsID: "synthetic", PublicPracticeOnly: true}
	c.Publishing = &PublishingPolicy{Store: DirectoryStore(dir), Active: map[string]Approval{courseID: a}}
	s := server{Config: c, catalog: map[string]*release{}}
	check(t, s.load())
	r := s.catalog[courseID]
	if r.valid(c.Now().Add((horizon + 1) * time.Second).Unix()) {
		t.Fatal("served beyond rights window")
	}
	if len(r.full.Blobs) != 0 {
		t.Fatal("retained bytes")
	}
	for _, test := range []struct {
		header string
		code   int
	}{{"bytes=2-6", 206}, {"bytes=200-", 416}, {"bytes=" + strings.Repeat("0-0,", 8) + "0-0", 416}} {
		src, err := r.assets[id](t.Context())
		check(t, err)
		q := &request{Request: httptest.NewRequest("GET", "https://localhost", nil)}
		q.Header.Set("Range", test.header)
		w := httptest.NewRecorder()
		serveReader(q, w, id, src)
		check(t, src.Close())
		if w.Code != test.code || w.Code == 206 && !bytes.Equal(w.Body.Bytes(), lesson[2:7]) {
			t.Fatalf("range %q returned %d", test.header, w.Code)
		}
	}
	for _, change := range []func(*Approval){
		func(a *Approval) { a.Revision++ },
		func(a *Approval) { a.FullDigest = hash(nil) },
		func(a *Approval) { a.PublicPracticeOnly = false },
		func(a *Approval) { a.RightsID = "" },
		func(a *Approval) { a.ReviewID = "" },
	} {
		altered := a
		change(&altered)
		c.Publishing.Active[courseID] = altered
		if _, err := NewHandler(c); err == nil {
			t.Fatal("accepted unapproved package")
		}
	}
	delete(c.Publishing.Active, courseID)
	if _, err := NewHandler(c); err == nil {
		t.Fatal("accepted withdrawn package")
	}
	c.Publishing.Active[courseID] = a
	check(t, os.Rename(path, path+".old"))
	check(t, os.Symlink(path+".old", path))
	if _, err := r.assets[id](t.Context()); err == nil {
		t.Fatal("reopened symlink")
	}
	if _, err := NewHandler(c); err == nil {
		t.Fatal("accepted symlink")
	}
}

func TestApprovedPCM(t *testing.T) {
	dir := t.TempDir()
	c := fixtureConfig(t, &sql.DB{})
	pub, key, err := ed25519.GenerateKey(rand.Reader)
	check(t, err)
	c.ReleaseKey = func(string) ed25519.PublicKey { return pub }
	// 10 ms of synthetic silence
	data := make([]byte, 364)
	copy(data, "RIFF")
	copy(data[8:], "WAVEfmt ")
	copy(data[36:], "data")
	for off, v := range map[int]uint32{4: 356, 16: 16, 20: 65537, 24: 16000, 28: 32000, 32: 16<<16 | 2, 40: 320} {
		binary.LittleEndian.PutUint32(data[off:], v)
	}
	for _, tc := range []string{"approved", "no-source", "wrong-source", "broken-header", "wrong-size", "traversal", "wrong-mime"} {
		t.Run(tc, func(t *testing.T) {
			b := bytes.Clone(data)
			if tc == "broken-header" {
				b[20] = 3
			}
			id := hash(b)
			check(t, os.WriteFile(filepath.Join(dir, id), b, 0600))
			m := parse[Manifest](t, c.Packages[0].Manifest)
			f := File{"test.wav", int64(len(b)), id, "audio/wav", m.Files[0].RightsExpiry}
			switch tc {
			case "wrong-size":
				f.Bytes++
			case "traversal":
				f.Path = "../test.wav"
			case "wrong-mime":
				f.MIME = "image/png"
			}
			m.Files = []File{f}
			raw := encode(m)
			sources := map[string]string{f.Path: id}
			if tc == "no-source" {
				sources = nil
			}
			if tc == "wrong-source" {
				sources[f.Path] = hash(nil)
			}
			cfg := c
			cfg.Packages = []Package{{raw, ed25519.Sign(key, raw), nil}}
			cfg.Publishing = &PublishingPolicy{Store: DirectoryStore(dir), Active: map[string]Approval{courseID: {FullDigest: hash(raw), Revision: 2, ReviewID: "fixture", RightsID: "synthetic", PublicPracticeOnly: true, AudioSources: sources}}}
			if _, err := NewHandler(cfg); (err == nil) != (tc == "approved") {
				t.Fatalf("unexpected verification result %v", err)
			}
		})
	}
}

// BenchmarkDirectoryVerify isolates startup hashing from network and SQL.
func BenchmarkDirectoryVerify(b *testing.B) {
	for _, size := range []int{1 << 20, 16 << 20} {
		b.Run(strconv.Itoa(size), func(b *testing.B) {
			dir := b.TempDir()
			data := bytes.Repeat([]byte("A"), size)
			id := hash(data)
			if err := os.WriteFile(filepath.Join(dir, id), data, 0600); err != nil {
				b.Fatal(err)
			}
			f := File{Path: "fixture.txt", SHA256: id, MIME: "text/plain", Bytes: int64(size)}
			b.SetBytes(int64(size))
			b.ReportAllocs()
			for b.Loop() {
				open, err := DirectoryStore(dir).Pin(id)
				if err != nil {
					b.Fatal(err)
				}
				if err := verifyAsset(open, f, Approval{}); err != nil {
					b.Fatal(err)
				}
			}
		})
	}
}
