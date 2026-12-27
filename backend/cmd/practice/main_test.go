package main

import (
	"bytes"
	"crypto/ed25519"
	"crypto/rand"
	"encoding/base64"
	"encoding/binary"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func fixture(t *testing.T, scope string) (string, string, policy, []byte) {
	t.Helper()
	dir := t.TempDir()
	pub, key, e := ed25519.GenerateKey(rand.Reader)
	if e != nil {
		t.Fatal(e)
	}
	enc := base64.RawURLEncoding.EncodeToString
	course := []byte(`{"mode":"reader","title":"Fixture","course":"g2-science","revision":1,"units":[{"id":"lamp"}]}`)
	// Transport-only synthetic bytes. The reader review gate remains independent.
	media := bytes.Repeat(append([]byte{255, 243, 132, 196}, make([]byte, 188)...), 3000)
	exp := time.Now().Unix() + 365*86400
	type obj = map[string]any
	m, _ := json.Marshal(obj{"schema": 1, "minimumReader": 1, "scope": scope, "keyId": "pilot", "course": "g2-science", "revision": 1, "locale": "mul", "units": []obj{{"id": "lamp", "forms": []string{}}}, "files": []obj{
		{"path": "course.json", "mime": "application/json", "sha256": sum(course), "bytes": len(course), "rightsExpiry": exp},
		{"path": "speech/lamp/read/en.mp3", "mime": "audio/mpeg", "binding": "lesson", "unit": "lamp", "page": "read", "locale": "en", "source": sum(course), "clearance": "public-practice", "sha256": sum(media), "bytes": len(media), "rightsExpiry": exp}}})
	header, _ := json.Marshal(obj{"course": enc(course), "manifest": enc(m), "signature": enc(ed25519.Sign(key, m))})
	b := binary.BigEndian.AppendUint32([]byte("EMA3"), uint32(len(header)))
	b = append(append(b, header...), media...)
	p := policy{[]string{"capacitor://localhost"}, []approval{{entry{"g2-science", 1, len(b), sum(b), sum(m), exp}, "synthetic"}}}
	save(t, dir, p, b)
	return dir, enc(pub), p, b
}
func save(t *testing.T, dir string, p policy, b []byte) {
	t.Helper()
	data, _ := json.Marshal(p)
	if e := os.WriteFile(filepath.Join(dir, "policy.json"), data, 0600); e != nil {
		t.Fatal(e)
	}
	if len(p.Packages) > 0 {
		if e := os.WriteFile(filepath.Join(dir, p.Packages[0].SHA+".ema"), b, 0600); e != nil {
			t.Fatal(e)
		}
	}
}

const scope = "public-practice-media-v3"

func TestAdmission(t *testing.T) {
	dir, pin, p, b := fixture(t, scope)
	s, e := load(dir, pin)
	if e != nil {
		t.Fatal(e)
	}
	defer s.disk.Close()
	for _, tc := range []string{"no approvals", "wrong pin", "length", "expired", "review", "manifest", "changed", "resigned digest", "foreign", "symlink", "trailer", "wildcard"} {
		t.Run(tc, func(t *testing.T) {
			d := t.TempDir()
			q := p
			q.Packages = append([]approval(nil), p.Packages...)
			a := &q.Packages[0]
			data := bytes.Clone(b)
			k := pin
			switch tc {
			case "no approvals":
				q.Packages = nil
			case "wrong pin":
				k = base64.RawURLEncoding.EncodeToString(make([]byte, 32))
			case "length":
				a.Bytes--
			case "expired":
				a.Expires = 1
			case "review":
				a.Review = ""
			case "manifest":
				a.Manifest = sum(nil)
			case "changed":
				data[len(data)-1] ^= 1
			case "resigned digest":
				data[len(data)-1] ^= 1
				a.SHA = sum(data)
			case "foreign":
				data[3] = '2'
				a.SHA = sum(data)
			case "trailer":
				data = append(data, 1)
				a.Bytes++
				a.SHA = sum(data)
			case "wildcard":
				q.Origins = []string{"*"}
			}
			save(t, d, q, data)
			if tc == "symlink" {
				f := filepath.Join(d, a.SHA+".ema")
				if os.Rename(f, f+".real") != nil || os.Symlink(f+".real", f) != nil {
					t.Fatal("fixture")
				}
			}
			if _, e := load(d, k); e == nil {
				t.Fatal("admitted")
			}
		})
	}
	d, k, _, _ := fixture(t, "public-practice-media-v2")
	if _, e := load(d, k); e == nil {
		t.Fatal("wrong scope")
	}
}
func TestDelivery(t *testing.T) {
	dir, pin, p, b := fixture(t, scope)
	s, e := load(dir, pin)
	if e != nil {
		t.Fatal(e)
	}
	defer s.disk.Close()
	now := time.Now()
	s.now = func() time.Time { return now }
	srv := httptest.NewTLSServer(s)
	defer srv.Close()
	path := prefix + "g2-science.ema"
	client := srv.Client()
	request := func(method, path string, want int, headers ...string) *http.Response {
		t.Helper()
		req, e := http.NewRequest(method, srv.URL+path, nil)
		if e != nil {
			t.Fatal(e)
		}
		for i := 0; i < len(headers); i += 2 {
			req.Header.Add(headers[i], headers[i+1])
		}
		res, e := client.Do(req)
		if e != nil {
			t.Fatal(e)
		}
		t.Cleanup(func() { res.Body.Close() })
		if res.StatusCode != want || !strings.Contains(res.Header.Get("Cache-Control"), "no-store") {
			t.Fatalf("%s status %d", path, res.StatusCode)
		}
		return res
	}
	read := func(r *http.Response) []byte {
		data, e := io.ReadAll(r.Body)
		if e != nil {
			t.Fatal(e)
		}
		return data
	}
	cat := read(request("GET", prefix+"catalog", 200))
	if !bytes.Contains(cat, []byte(sum(b))) || bytes.Contains(cat, []byte("synthetic")) {
		t.Fatal("catalog")
	}
	head := request("HEAD", path, 200, "Origin", "capacitor://localhost")
	tag := head.Header.Get("ETag")
	if tag != "\""+sum(b)+"\"" || head.ContentLength != int64(len(b)) || head.Header.Get("Content-Type") != "application/octet-stream" || len(read(head)) != 0 || head.Header.Get("Access-Control-Allow-Origin") != "capacitor://localhost" {
		t.Fatal("headers")
	}
	r := request("GET", path, 200)
	start := make([]byte, 8192)
	if _, e = io.ReadFull(r.Body, start); e != nil {
		t.Fatal(e)
	}
	r.Body.Close()
	rest := request("GET", path, 206, "Range", "bytes=8192-", "If-Range", tag)
	if !strings.HasPrefix(rest.Header.Get("Content-Range"), "bytes 8192-") || !bytes.Equal(append(start, read(rest)...), b) {
		t.Fatal("resume")
	}
	if !bytes.Equal(read(request("GET", path, 200, "Range", "bytes=12-", "If-Range", `"stale"`)), b) {
		t.Fatal("stale")
	}
	request("GET", path, 304, "If-None-Match", tag)
	request("OPTIONS", path, 204, "Origin", "capacitor://localhost")
	request("GET", path, 403, "Origin", "https://bad.invalid")
	request("GET", path, 400, "Authorization", "Bearer fixture")
	request("POST", path, 405)
	request("GET", prefix+"%2e%2e/policy.json", 400)
	request("GET", prefix+"g1-mathematics.ema", 404)
	for _, v := range []string{"bytes=9999999-", "bytes=0-2,5-7", "bytes=-0", "bytes=3-1"} {
		request("GET", path, 416, "Range", v)
	}
	// Expiry at request time without a restart.
	srv.CloseClientConnections()
	expired := *s
	expired.now = func() time.Time { return time.Unix(p.Packages[0].Expires, 0) }
	rec := httptest.NewRecorder()
	expired.ServeHTTP(rec, httptest.NewRequest("GET", path, nil))
	if rec.Code != 400 {
		t.Fatal("plain HTTP")
	}
	tlsReq := httptest.NewRequest("GET", path, nil)
	tlsReq.TLS = head.TLS
	rec = httptest.NewRecorder()
	expired.ServeHTTP(rec, tlsReq)
	if rec.Code != 404 {
		t.Fatal("expired")
	}
}
