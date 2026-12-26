package v3

import (
	"bytes"
	"crypto/ed25519"
	"crypto/rand"
	"database/sql"
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

func check(t *testing.T, err error) {
	t.Helper()
	if err != nil {
		t.Fatal(err)
	}
}

func encode(v any) []byte {
	b, err := json.Marshal(v)
	if err != nil {
		panic(err)
	}
	return b
}

func parse[T any](t *testing.T, data []byte) T {
	t.Helper()
	var v T
	check(t, json.Unmarshal(data, &v))
	return v
}

const courseID = "g1-mathematics"

var lesson = []byte("Count the five stars.")

func fixtureConfig(t *testing.T, db *sql.DB) Config {
	return signedFixture(t, db, lesson)
}

func signedFixture(t *testing.T, db *sql.DB, lesson []byte) Config {
	pub, key, err := ed25519.GenerateKey(rand.Reader)
	check(t, err)
	now := time.Unix(1800000000, 0)
	m := Manifest{1, courseID, 2, "en", 1, "release", []Unit{{"counting", []Form{{"a", 2}}}}, []File{{"lesson.txt", int64(len(lesson)), hash(lesson), "text/plain", now.Unix() + 2*horizon}}, ""}
	sign := func() Package { raw := encode(m); return Package{raw, ed25519.Sign(key, raw), nil} }
	full := sign()
	full.Blobs = map[string][]byte{hash(lesson): lesson}
	m.BaseDigest = hash([]byte("old"))
	return Config{DB: db, Now: func() time.Time { return now }, CursorKey: bytes.Repeat([]byte{1}, 32), ReleaseKey: func(id string) ed25519.PublicKey {
		if id == "release" {
			return pub
		}
		return nil
	}, Packages: []Package{full, sign()}}
}

func TestValidation(t *testing.T) {
	for _, raw := range []string{`{"id":"x","ID":"y"}`, `{"id":"x","score":1}`, `{"id":null}`, `{} {}`, `[]`} {
		if strict([]byte(raw), &Event{}) == nil {
			t.Fatal(raw)
		}
	}
	c := fixtureConfig(t, &sql.DB{})
	h, e := NewHandler(c)
	check(t, e)
	w := httptest.NewRecorder()
	h.ServeHTTP(w, httptest.NewRequest("GET", "http://localhost/api/v3/changes", nil))
	if w.Code != 403 {
		t.Fatal(w.Code)
	}
	for _, mutate := range []func(*Config){
		func(c *Config) { c.Packages[0].Signature[0] ^= 1 },
		func(c *Config) { c.Packages[0].Blobs[hash(lesson)] = []byte("changed") },
		func(c *Config) { c.Packages[0].Blobs["extra"] = lesson },
		func(c *Config) { c.Now = func() time.Time { return time.Unix(1900000000, 0) } },
		func(c *Config) { c.Packages = c.Packages[1:] },
	} {
		c := fixtureConfig(t, &sql.DB{})
		mutate(&c)
		if _, e := NewHandler(c); e == nil {
			t.Fatal("accepted unsafe release")
		}
	}
}

func isolated(t *testing.T) *sql.DB {
	if os.Getenv("EMA_V3_TEST") != "1" {
		t.Skip("set EMA_V3_TEST=1 only for the isolated socket")
	}
	base := os.Getenv("EMA_V3_DIR")
	if base == "" {
		base = "v3"
	} else if !strings.HasPrefix(base, "v3.") || filepath.Base(base) != base {
		t.Fatal("invalid test directory")
	}
	dir, err := filepath.Abs("../../../output/local/" + base)
	check(t, err)
	socket := dir + "/test.sock"
	if base != "v3" {
		socket = dir + "/s"
	}
	db, err := sql.Open("mysql", "root@unix("+socket+")/ema_v3_backend_test")
	check(t, err)
	t.Cleanup(func() { db.Close() })
	var name, path string
	check(t, db.QueryRow("SELECT DATABASE(),@@datadir").Scan(&name, &path))
	if name != "ema_v3_backend_test" || filepath.Clean(path) != dir+"/db" {
		t.Fatal("unexpected instance")
	}
	migrate := func(file string) {
		raw, err := os.ReadFile("migrations/" + file + ".sql")
		check(t, err)
		for _, stmt := range strings.Split(string(raw), ";") {
			if strings.TrimSpace(stmt) != "" {
				_, err = db.Exec(stmt)
				check(t, err)
			}
		}
	}
	migrate("001_down")
	migrate("001_backend")
	migrate("001_backend")
	t.Cleanup(func() { migrate("001_down") })
	return db
}

type client struct {
	t   *testing.T
	s   *httptest.Server
	key ed25519.PrivateKey
	Session
	device string
}

func (c client) sign(msg string) string { return b64.EncodeToString(ed25519.Sign(c.key, []byte(msg))) }
func (c client) req(path string, in any) *http.Request {
	method := "GET"
	var raw []byte
	if in != nil {
		method = "POST"
		raw = encode(in)
	}
	r, e := http.NewRequest(method, c.s.URL+"/api/v3/"+path, bytes.NewReader(raw))
	check(c.t, e)
	if c.AccessToken != "" {
		nonce := make([]byte, 32)
		_, e = rand.Read(nonce)
		check(c.t, e)
		n := b64.EncodeToString(nonce)
		r.Header.Set("Authorization", "Bearer "+c.AccessToken)
		r.Header.Set("X-Nonce", n)
		r.Header.Set("X-Proof", c.sign(strings.Join([]string{"ema-v3", method, r.URL.RequestURI(), hash([]byte(c.AccessToken)), n, hash(raw)}, "\n")))
	}
	return r
}

func (c client) send(r *http.Request, want int) ([]byte, http.Header) {
	c.t.Helper()
	res, err := c.s.Client().Do(r)
	if err != nil {
		c.t.Error(err)
		return nil, nil
	}
	defer res.Body.Close()
	data, err := io.ReadAll(res.Body)
	if err != nil || res.StatusCode != want {
		c.t.Errorf("%s got %d want %d (%v)", r.URL.Path, res.StatusCode, want, err)
	}
	return data, res.Header
}

func (c client) call(path string, in any, want int) []byte {
	c.t.Helper()
	b, _ := c.send(c.req(path, in), want)
	return b
}

type fields = map[string]any

func onboard(t *testing.T, s *httptest.Server, db *sql.DB, learner string) client {
	code, err := IssueInvitation(t.Context(), db, learner, time.Unix(1800000000, 0), nil)
	check(t, err)
	pub, key, err := ed25519.GenerateKey(rand.Reader)
	check(t, err)
	c := client{t: t, s: s, key: key}
	k := b64.EncodeToString(pub)
	in := fields{"enrollmentCode": code, "devicePublicKey": k}
	c.Session = parse[Session](t, c.call("sessions", in, 200))
	c.call("sessions", in, 401)
	c.call("changes", nil, 403)
	c.call("devices", fields{"publicKey": "wrong", "platform": "android"}, 403)
	reg := parse[map[string]string](t, c.call("devices", fields{"publicKey": k, "platform": "android"}, 200))
	c.device = reg["deviceId"]
	proof := fields{"deviceId": c.device, "signature": "bad"}
	c.call("devices/verify", proof, 403)
	proof["signature"] = c.sign("verify\n" + c.device + "\n" + reg["challenge"])
	c.call("devices/verify", proof, 200)
	c.call("devices/verify", proof, 403)
	return c
}

func TestBackend(t *testing.T) {
	db := isolated(t)
	run := func(q string, args ...any) { t.Helper(); _, err := db.Exec(q, args...); check(t, err) }
	count := func(q string, want int) {
		t.Helper()
		var n int
		check(t, db.QueryRow(q).Scan(&n))
		if n != want {
			t.Fatalf("%s got %d want %d", q, n, want)
		}
	}
	c := fixtureConfig(t, db)
	var clock atomic.Int64
	clock.Store(c.Now().Unix())
	c.Now = func() time.Time { return time.Unix(clock.Load(), 0) }
	handler, err := NewHandler(c)
	check(t, err)
	s := httptest.NewUnstartedServer(handler)
	s.Listener.Close()
	s.Listener, err = net.Listen("tcp", "127.0.0.1:8393")
	check(t, err)
	s.StartTLS()
	defer s.Close()
	const alice = "10000000-0000-4000-8000-000000000001"
	const bob = "10000000-0000-4000-8000-000000000002"
	run("INSERT INTO v3_learners(id) VALUES (?),(?)", alice, bob)
	run("INSERT INTO v3_grants VALUES(?,?)", alice, courseID)
	run("INSERT INTO v3_practice VALUES(?,1,'counting','a',1,?), (?,2,'counting','a',2,?)", courseID, `{"0":true,"1":false,"2":false}`, courseID, `{"0":false,"1":true}`)
	if _, err = db.Exec("INSERT INTO v3_practice VALUES(?,1,'counting','a',1,'{}')", courseID); err == nil {
		t.Fatal("overwrote version")
	}
	for _, query := range []string{"DELETE FROM v3_practice WHERE version=1", "UPDATE v3_practice SET options_json='{}' WHERE version=1"} {
		if _, err := db.Exec(query); err == nil {
			t.Fatal("mutable version")
		}
	}
	run("INSERT INTO v3_invites VALUES(?,?,1,0)", digest([]byte("expired-invitation")), alice)
	stale := client{t: t, s: s}
	stale.call("sessions", fields{"enrollmentCode": "expired-invitation", "devicePublicKey": b64.EncodeToString(make([]byte, 32))}, 401)
	a := onboard(t, s, db, alice)
	other := onboard(t, s, db, alice)
	b := onboard(t, s, db, bob)
	e := Event{"10000000-0000-4000-8000-000000000003", courseID, 1, "counting", "a", 1, "0"}
	batch := func(c client, events ...Event) fields { return fields{"deviceId": c.device, "events": events} }
	b.call("sync", batch(a, e), 403)
	b.call("sync", batch(b, e), 403)
	a.call("sync", fields{"deviceId": a.device, "events": []fields{{"score": 1}}}, 400)
	a.call("sync", batch(a, make([]Event, 101)...), 400)
	a.call("sync", fields{"padding": strings.Repeat("x", 262144)}, 413)
	broken := a.req("sync", batch(a, e))
	broken.Header.Set("X-Proof", b.sign("fake"))
	a.send(broken, 403)
	tampered := a.req("sync", batch(a, e))
	tampered.Header.Set("X-Nonce", b64.EncodeToString(make([]byte, 32)))
	a.send(tampered, 403)
	altered := a.req("sync", batch(a, e))
	mutated := e
	mutated.Choice = "1"
	altered.Body = io.NopCloser(bytes.NewReader(encode(batch(a, mutated))))
	a.send(altered, 403)
	invalid := e
	invalid.ID = "not-a-uuid"
	a.call("sync", batch(a, e, invalid), 400)
	count("SELECT COUNT(*) FROM v3_events", 0)
	count("SELECT COUNT(*) FROM v3_credit", 0)
	replay := a.req("changes", nil)
	a.send(replay, 200)
	a.send(replay, 409)
	var wg sync.WaitGroup
	results := make(chan []byte, 12)
	for i := 0; i < 12; i++ {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			actor := []client{a, other}[i%2]
			results <- actor.call("sync", batch(actor, e), 200)
		}(i)
	}
	wg.Wait()
	close(results)
	type push struct{ Receipts []Receipt }
	accepted := 0
	for raw := range results {
		r := parse[push](t, raw).Receipts[0]
		if r.Score == nil || *r.Score != 1 {
			t.Fatal("historical grade")
		}
		switch r.Status {
		case "accepted":
			accepted++
		case "duplicate":
		default:
			t.Fatal(r.Status)
		}
	}
	if accepted != 1 {
		t.Fatal(accepted)
	}
	changed := e
	changed.Choice = "1"
	next := e
	next.ID = "10000000-0000-4000-8000-000000000004"
	next.Version = 2
	next.Revision = 2
	wrong := next
	wrong.ID = "10000000-0000-4000-8000-000000000005"
	wrong.Choice = "9"
	unknown := wrong
	unknown.ID = "10000000-0000-4000-8000-000000000006"
	unknown.Version = 5
	res := parse[push](t, a.call("sync", batch(a, changed, next, wrong, unknown), 200)).Receipts
	if res[0].Status != "conflict" || *res[1].Score != 0 || res[2].Status != "invalid" || res[3].Status != "unknown_version" {
		t.Fatal(res)
	}
	count("SELECT COUNT(*) FROM v3_credit", 1)
	many := make([]Event, 100)
	for i := range many {
		many[i] = e
		many[i].ID = fmt.Sprintf("20000000-0000-4000-8000-%012d", i)
	}
	a.call("sync", batch(a, many...), 200)
	type feed struct {
		Changes []change
		Next    string
		More    bool
	}
	page := parse[feed](t, other.call("changes", nil, 200))
	if len(page.Changes) != 100 || !page.More || page.Changes[0].Event != e {
		t.Fatal("first page")
	}
	tail := parse[feed](t, a.call("changes?after="+page.Next, nil, 200))
	if len(tail.Changes) != 4 || tail.More || tail.Changes[3].Event != many[99] {
		t.Fatal("second page")
	}
	b.call("changes?after="+page.Next, nil, 410)
	if len(parse[feed](t, b.call("changes", nil, 200)).Changes) != 0 {
		t.Fatal("profile leak")
	}
	testContent(t, a, b, c)
	for _, query := range []string{"UPDATE v3_events SET seq=700 WHERE seq=1", "DELETE FROM v3_events WHERE seq=2"} {
		if _, err := db.Exec(query); err == nil {
			t.Fatal("mutable event")
		}
	}
	clock.Add(901)
	a.call("changes", nil, 401)
	clock.Add(-901)
	rotateBody := fields{"refreshToken": a.RefreshToken, "proof": "invalid"}
	a.call("sessions/refresh", rotateBody, 403)
	rotateBody["proof"] = a.sign("refresh\n" + hash([]byte(a.RefreshToken)))
	updated := parse[Session](t, a.call("sessions/refresh", rotateBody, 200))
	a.call("sessions/refresh", rotateBody, 401)
	a.call("changes", nil, 401)
	a.Session = updated
	a.call("devices/revoke", fields{"deviceId": b.device}, 403)
	a.call("devices/revoke", fields{"deviceId": a.device}, 200)
	a.call("changes", nil, 401)
	a.call("sessions/refresh", fields{"refreshToken": a.RefreshToken, "proof": a.sign("refresh\n" + hash([]byte(a.RefreshToken)))}, 401)
	other.call("changes", nil, 200)
	if RevokeDevice(t.Context(), db, alice, b.device) != sql.ErrNoRows {
		t.Fatal("cross-learner revocation")
	}
	check(t, RevokeDevice(t.Context(), db, bob, b.device))
	b.call("changes", nil, 401)
	clock.Add(366 * 86400)
	other.call("sessions/refresh", fields{"refreshToken": other.RefreshToken, "proof": other.sign("refresh\n" + hash([]byte(other.RefreshToken)))}, 401)
}

func testContent(t *testing.T, a, b client, c Config) {
	path := "courses/" + courseID + "/manifest"
	b.call(path, nil, 403)
	full, h := a.send(a.req(path, nil), 200)
	if !bytes.Equal(full, c.Packages[0].Manifest) || !signed(c.ReleaseKey("release"), string(full), h.Get("X-Manifest-Signature")) {
		t.Fatal("signature")
	}
	conditional := a.req(path, nil)
	conditional.Header.Set("If-None-Match", h.Get("ETag"))
	a.send(conditional, 304)
	if !bytes.Equal(a.call(path+"?base="+hash([]byte("old")), nil, 200), c.Packages[1].Manifest) {
		t.Fatal("delta")
	}
	if !bytes.Equal(a.call(path+"?base=missing", nil, 200), full) {
		t.Fatal("fallback")
	}
	asset := "blobs/" + hash(lesson)
	b.call(asset, nil, 404)
	r := a.req(asset, nil)
	r.Header.Set("Range", "bytes=2-6")
	part, _ := a.send(r, 206)
	if !bytes.Equal(part, lesson[2:7]) {
		t.Fatal("range")
	}
	r = a.req(asset, nil)
	r.Header.Set("Range", "bytes=500-")
	a.send(r, 416)
}
