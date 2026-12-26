package main

import (
	"bytes"
	"context"
	"crypto/ed25519"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/abdullahdawar/Education-Made-Assessable/backend/internal/v3"
	"github.com/go-sql-driver/mysql"
)

// Only the disposable wrapper supplies a schema. No external DSN or listener.
func TestDeviceService(t *testing.T) {
	if os.Getenv("EMA_V3_DEVICE_DRILL") != "1" || os.Getenv("EMA_V3_TEST") != "1" {
		t.Skip("use internal/v3/verify.sh")
	}
	base := os.Getenv("EMA_V3_DIR")
	if !strings.HasPrefix(base, "v3.") || filepath.Base(base) != base {
		t.Fatal("invalid directory")
	}
	must := func(err error) {
		t.Helper()
		if err != nil {
			t.Fatal(err)
		}
	}
	dir, err := filepath.Abs("../../../output/local/" + base)
	must(err)
	sock := dir + "/s"
	admin, err := sql.Open("mysql", "root@unix("+sock+")/ema_v3_backend_test")
	must(err)
	defer admin.Close()
	var path, name string
	var offline bool
	must(admin.QueryRow("SELECT @@datadir,DATABASE(),@@skip_networking").Scan(&path, &name, &offline))
	if filepath.Clean(path) != dir+"/db" || name != "ema_v3_backend_test" || !offline {
		t.Fatal("wrong instance")
	}
	const learner = "10000000-0000-4000-8000-000000000001"
	const course = "g1-science"
	_, err = admin.Exec("INSERT INTO v3_learners(id) VALUES(?)", learner)
	must(err)
	_, err = admin.Exec("INSERT INTO v3_grants VALUES(?,?)", learner, course)
	must(err)
	invite, err := v3.IssueInvitation(t.Context(), admin, learner, time.Now(), nil)
	must(err)
	password := rand.Text()
	if _, err = admin.Exec("CREATE USER 'device_qa'@'localhost' IDENTIFIED BY '" + password + "'"); err != nil {
		t.Fatal("create test role failed")
	}
	grantFixture(t, admin, "ema_v3_backend_test", "'device_qa'@'localhost'")
	store := t.TempDir()
	p := fixturePolicy(t, store)
	const origin = "capacitor://localhost"
	raw := base64.RawURLEncoding
	pub := p.Keys["pilot"]
	file := filepath.Join(t.TempDir(), "policy.json")
	cursor := make([]byte, 32)
	_, err = rand.Read(cursor)
	must(err)
	env := map[string]string{"ENV": "test", "DB_ADDRESS": "db.invalid:3306", "DB_USER": "device_qa", "DB_PASSWORD": password, "CURSOR_KEY": raw.EncodeToString(cursor), "CERT": "fixture", "TLS_KEY": "fixture", "STORE": store, "POLICY": file}
	start := func() (*httptest.Server, error) {
		data, e := json.Marshal(p)
		must(e)
		must(os.WriteFile(file, data, 0600))
		d, c, e := settings(func(k string) string { return env[strings.TrimPrefix(k, "EMA_V3_")] })
		must(e)
		if d.DBName != "ema_v3_test" || d.TLS == nil || d.TLS.InsecureSkipVerify {
			t.Fatal("invalid DB defaults")
		}
		// Substitute only the guarded disposable Unix socket for the private TLS database.
		d.Net, d.Addr, d.DBName, d.TLS = "unix", sock, name, nil
		connector, e := mysql.NewConnector(d)
		must(e)
		db := sql.OpenDB(connector)
		t.Cleanup(func() { db.Close() })
		c.DB = db
		api, e := v3.NewHandler(c)
		if e != nil {
			return nil, e
		}
		return httptest.NewTLSServer(serviceHandler(api, func(ctx context.Context) bool { return ready(ctx, db) })), nil
	}
	device, _, err := ed25519.GenerateKey(rand.Reader)
	must(err)
	body, err := json.Marshal(map[string]string{"enrollmentCode": invite, "devicePublicKey": raw.EncodeToString(device)})
	must(err)
	probe := func(s *httptest.Server, method, path, from string, want int) {
		t.Helper()
		var b []byte
		if method == "POST" {
			b = body
		}
		req, e := http.NewRequest(method, s.URL+path, bytes.NewReader(b))
		must(e)
		if from != "" {
			req.Header.Set("Origin", from)
		}
		if method == "POST" {
			req.Header.Set("Content-Type", "application/json")
		}
		res, e := s.Client().Do(req)
		must(e)
		defer res.Body.Close()
		if res.StatusCode != want || (from == origin && res.Header.Get("Access-Control-Allow-Origin") != origin) {
			t.Fatalf("%s %s got %d want %d", method, path, res.StatusCode, want)
		}
	}
	s, err := start()
	must(err)
	defer s.Close()
	probe(s, "GET", "/livez", "", 204)
	probe(s, "GET", "/readyz", "", 204)
	const sessions = "/api/v3/sessions"
	probe(s, "OPTIONS", sessions, origin, 204)
	probe(s, "POST", sessions, "https://unapproved.invalid", 403)
	probe(s, "POST", sessions, origin, 200)
	s.Close()
	other, _, err := ed25519.GenerateKey(rand.Reader)
	must(err)
	p.Keys["pilot"] = other
	if bad, e := start(); e == nil {
		bad.Close()
		t.Fatal("accepted wrong key")
	}
	p.Keys["pilot"] = pub
	restored, err := start()
	must(err)
	defer restored.Close()
	probe(restored, "GET", "/readyz", "", 204)
	probe(restored, "POST", sessions, origin, 401)
	var count int
	must(admin.QueryRow("SELECT COUNT(*) FROM v3_devices WHERE learner=?", learner).Scan(&count))
	if count != 1 {
		t.Fatal("device persistence")
	}
	t.Log("TLS health, origin denial, enrollment, wrong-key rejection, policy rollback and consumed invitation replay passed")
}

func grantFixture(t *testing.T, admin *sql.DB, schema, account string) {
	for table, rights := range map[string]string{
		"invites": "SELECT, UPDATE", "learners": "SELECT, UPDATE", "grants": "SELECT", "practice": "SELECT",
		"devices": "SELECT, INSERT, UPDATE", "events": "SELECT, INSERT", "credit": "INSERT, UPDATE, SELECT (event_id)",
		"nonces": "INSERT, DELETE", "recovery": "SELECT, INSERT, DELETE",
	} {
		_, err := admin.Exec("GRANT " + rights + " ON " + schema + ".v3_" + table + " TO " + account)
		if err != nil {
			t.Fatal(err)
		}
	}
}

func fixturePolicy(t *testing.T, store string) policy {
	const course = "g1-science"
	must := func(err error) {
		t.Helper()
		if err != nil {
			t.Fatal(err)
		}
	}
	pub, key, err := ed25519.GenerateKey(rand.Reader)
	must(err)

	digest := func(data []byte) string { return fmt.Sprintf("%x", sha256.Sum256(data)) }

	blob := []byte(`{"course":"g1-science","revision":1,"title":"Fixture","units":[{"id":"light","title":"Light","lesson":"Synthetic lamp","challenge":"Tap","target":1,"forms":[{"id":"a","question":"Select A","choices":["A","B"],"correct":"A"},{"id":"b","question":"Select B","choices":["A","B"],"correct":"B"}]}]}`)
	must(os.WriteFile(filepath.Join(store, digest(blob)), blob, 0600))
	manifest, err := json.Marshal(v3.Manifest{Schema: 1, Course: course, Revision: 1, Locale: "en", MinimumReader: 1, KeyID: "pilot", Units: []v3.Unit{{ID: "light", Forms: []v3.Form{{ID: "a", Version: 1}, {ID: "b", Version: 1}}}}, Files: []v3.File{{Path: "course.json", Bytes: int64(len(blob)), SHA256: digest(blob), MIME: "application/json", RightsExpiry: time.Now().Add(365 * 24 * time.Hour).Unix()}}})
	must(err)
	const origin = "capacitor://localhost"
	p := policy{Origins: []string{origin}, Keys: map[string][]byte{"pilot": pub}, Active: map[string]v3.Approval{course: {FullDigest: digest(manifest), Revision: 1, ReviewID: "synthetic-only", RightsID: "synthetic-only", PublicPracticeOnly: true}}}
	p.Releases = append(p.Releases, struct{ Manifest, Signature []byte }{manifest, ed25519.Sign(key, manifest)})
	return p
}
