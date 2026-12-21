package v3

import (
	"bytes"
	"database/sql"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestGuard(t *testing.T) {
	c := fixtureConfig(t, &sql.DB{})
	c.Origins = []string{"*"}
	if _, e := NewHandler(c); e == nil {
		t.Fatal("wildcard")
	}
	c.Origins = []string{"capacitor://localhost"}
	var logs bytes.Buffer
	c.Logger = slog.New(slog.NewJSONHandler(&logs, nil))
	c.Limits = map[string]int{"GET /api/v3/changes": 1}
	now := c.Now()
	c.Now = func() time.Time { return now }
	h, e := NewHandler(c)
	check(t, e)
	call := func(method, origin string, want int) {
		r := httptest.NewRequest(method, "https://localhost/api/v3/changes?role=admin", nil)
		r.Header.Set("Origin", origin)
		r.Header.Set("Authorization", "Bearer private-marker")
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		if w.Code != want || want == 429 && w.Header().Get("Retry-After") == "" || want == 204 && w.Header().Get("Access-Control-Allow-Origin") != origin {
			t.Fatal(w.Code, w.Header())
		}
	}
	call("GET", "https://untrusted.example", 403)
	call("OPTIONS", c.Origins[0], 204)
	call("GET", c.Origins[0], 400)
	call("GET", c.Origins[0], 429)
	now = now.Add(time.Minute)
	call("GET", c.Origins[0], 400)
	if bytes.Contains(logs.Bytes(), []byte("private-marker")) || bytes.Contains(logs.Bytes(), []byte("role=")) {
		t.Fatal("sensitive logging")
	}
	c.MaxConcurrent = 1
	g, e := newGuard(c)
	check(t, e)
	g.slots <- struct{}{}
	w := httptest.NewRecorder()
	g.protect(http.NotFoundHandler()).ServeHTTP(w, httptest.NewRequest("GET", "https://localhost", nil))
	if w.Code != 429 {
		t.Fatal(w.Code)
	}
}

func TestTrustedPeer(t *testing.T) {
	r := httptest.NewRequest("GET", "https://localhost", nil)
	r.Header.Set("X-Real-IP", "192.0.2.1")
	r.RemoteAddr = "192.0.2.2:1122"
	if peer(r, true) != "" || peer(r, false) != "192.0.2.2" {
		t.Fatal("untrusted proxy")
	}
	r.RemoteAddr = "127.0.0.1:1122"
	if peer(r, true) != "192.0.2.1" {
		t.Fatal("local proxy")
	}
	r.Header.Add("X-Real-IP", "192.0.2.2")
	if peer(r, true) != "" {
		t.Fatal("ambiguous peer")
	}
}

func TestEmbeddedPilotOrigin(t *testing.T) {
	h, e := NewHandler(fixtureConfig(t, &sql.DB{}))
	check(t, e)
	srv := httptest.NewTLSServer(h)
	defer srv.Close()
	for _, tc := range []struct {
		origin string
		status int
	}{{srv.URL, 204}, {"https://other.example", 403}} {
		req, e := http.NewRequest("OPTIONS", srv.URL+"/api/v3/sessions", nil)
		check(t, e)
		req.Header.Set("Origin", tc.origin)
		res, e := srv.Client().Do(req)
		check(t, e)
		res.Body.Close()
		if res.StatusCode != tc.status {
			t.Fatal(res.StatusCode)
		}
	}
}

func TestDelayedWindow(t *testing.T) {
	const route = "POST /api/v3/sessions"
	g, err := newGuard(Config{Limits: map[string]int{route: 1}})
	check(t, err)
	if !g.allow(route, 120, "ip:one") || g.allow(route, 119, "ip:one") || g.allow(route, 121, "ip:one") || !g.allow(route, 180, "ip:one") {
		t.Fatal("rate window moved backward")
	}
}

func TestAmbiguousSignedRequest(t *testing.T) {
	for _, key := range []string{"Authorization", "X-Nonce", "X-Proof", "Range"} {
		r := httptest.NewRequest("GET", "https://localhost/api/v3/changes", nil)
		r.Pattern = "GET /api/v3/changes"
		r.Header.Add(key, "first")
		r.Header.Add(key, "second")
		if validRequest(r) {
			t.Fatal("duplicate", key)
		}
	}
	for _, query := range []string{"after=a&after=b", "after=%zz", "after=a&role=staff", "base=other"} {
		r := httptest.NewRequest("GET", "https://localhost/api/v3/changes?"+query, nil)
		r.Pattern = "GET /api/v3/changes"
		if validRequest(r) {
			t.Fatal("ambiguous query accepted")
		}
	}
}
