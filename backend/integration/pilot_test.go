package integration

import (
	"crypto/ed25519"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/base64"
	"encoding/binary"
	"encoding/hex"
	"encoding/json"
	"math"
	"net"
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	v3 "github.com/abdullahdawar/Education-Made-Assessable/backend/internal/v3"
)

func sha(b []byte) string { h := sha256.Sum256(b); return hex.EncodeToString(h[:]) }
func marshal(v any) []byte {
	b, e := json.Marshal(v)
	if e != nil {
		panic(e)
	}
	return b
}

// Synthetic, low-amplitude calibration tone. No recording or voice model.
func tone() []byte {
	b := make([]byte, 44+32000*2)
	copy(b, "RIFF")
	copy(b[8:], "WAVEfmt ")
	copy(b[36:], "data")
	for i, n := range map[int]int{4: len(b) - 8, 16: 16, 24: 16000, 28: 32000, 40: len(b) - 44} {
		binary.LittleEndian.PutUint32(b[i:], uint32(n))
	}
	b[20] = 1
	b[22] = 1
	b[32] = 2
	b[34] = 16
	for i := 0; i < 32000; i++ {
		binary.LittleEndian.PutUint16(b[44+2*i:], uint16(int16(300*math.Sin(float64(i)*440*2*math.Pi/16000))))
	}
	return b
}
func TestPilot(t *testing.T) {
	if os.Getenv("EMA_INTEGRATED") != "1" {
		t.Skip("isolated integration only")
	}
	check := func(e error) {
		t.Helper()
		if e != nil {
			t.Fatal(e)
		}
	}
	out, e := filepath.Abs("../../output/local/int")
	check(e)
	db, e := sql.Open("mysql", "root@unix("+out+"/test.sock)/ema_v3_backend_test")
	check(e)
	defer db.Close()
	var dir, name string
	check(db.QueryRow("SELECT @@datadir,DATABASE()").Scan(&dir, &name))
	if filepath.Clean(dir) != out+"/db" || name != "ema_v3_backend_test" {
		t.Fatal("wrong database")
	}
	run := func(q string, args ...any) { t.Helper(); _, err := db.Exec(q, args...); check(err) }
	migrate := func(file string) {
		raw, e := os.ReadFile("../internal/v3/migrations/001_" + file + ".sql")
		check(e)
		for _, q := range strings.Split(string(raw), ";") {
			if strings.TrimSpace(q) != "" {
				run(q)
			}
		}
	}
	migrate("down")
	migrate("backend")
	defer migrate("down")
	const learner = "10000000-0000-4000-8000-000000000001"
	const course = "g1-mathematics"
	run("INSERT INTO v3_learners(id) VALUES(?)", learner)
	run("INSERT INTO v3_grants VALUES(?,?)", learner, course)
	now := time.Now()
	var advanced atomic.Bool
	clock := func() time.Time {
		if advanced.Load() {
			return now.Add(181 * 24 * time.Hour)
		}
		return now
	}
	invite, e := v3.IssueInvitation(t.Context(), db, learner, now, nil)
	check(e)
	second, e := v3.IssueInvitation(t.Context(), db, learner, now.Add(181*24*time.Hour), nil)
	check(e)
	pub, private, e := ed25519.GenerateKey(rand.Reader)
	check(e)
	cursor := make([]byte, 32)
	_, e = rand.Read(cursor)
	check(e)
	pin := base64.RawURLEncoding.EncodeToString(pub)
	assets, batch, prefix := os.Getenv("EMA_H1_ASSETS"), "h1", "g1-"
	handoff := os.Getenv("EMA_H1_HANDOFF")
	if handoff != "" {
		if assets != "" || os.Getenv("EMA_H1_QUEUE") != "" {
			t.Fatal("require one H1 input")
		}
		assets = handoff
	}
	for _, grade := range []string{"2", "3", "4", "5", "6"} {
		if root, requested := os.LookupEnv("EMA_G" + grade + "_ASSETS"); requested {
			if assets != "" || root == "" {
				t.Fatal("require one reader batch")
			}
			assets, batch, prefix = root, "g"+grade, "g"+grade+"-"
		}
	}
	if assets != "" {
		dir, err := os.MkdirTemp(out, batch+"-")
		check(err)
		defer os.RemoveAll(dir)
		converter := batch
		if handoff != "" {
			converter = "h1_export"
		}
		if batch == "h1" && os.Getenv("EMA_H1_QUEUE") != "" {
			converter = "h1_lessons"
		}
		cmd := exec.Command("python3", "-B", "../../mobile/tools/"+converter+".py", dir, assets)
		cmd.Stderr = os.Stderr
		check(cmd.Run())
		courses := []string{}
		for _, subject := range []string{"mathematics", "english", "science", "urdu", "pakistan-studies", "islamiyat"} {
			courses = append(courses, prefix+subject)
		}
		if batch == "g4" || batch == "g5" || batch == "g6" {
			courses = append(courses, prefix+"computer-science")
		}
		first := signedReaders(t, dir, learner, db, clock, cursor, private, 3, courses)
		next := signedReaders(t, dir, learner, db, clock, cursor, private, 4, courses)
		var updated atomic.Bool
		mux := http.NewServeMux()
		mux.HandleFunc("/api/v3/", func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Query().Get("base") != "" {
				updated.Store(true)
			}
			if updated.Load() {
				next.ServeHTTP(w, r)
			} else {
				first.ServeHTTP(w, r)
			}
		})
		mux.Handle("/", http.FileServer(http.Dir("../../mobile/dist")))
		server := httptest.NewUnstartedServer(mux)
		server.Listener.Close()
		server.Listener, e = net.Listen("tcp", "127.0.0.1:8493")
		check(e)
		server.StartTLS()
		defer server.Close()
		cert := sha256.Sum256(server.Certificate().RawSubjectPublicKeyInfo)
		for _, args := range [][]string{{"run", "build"}, {"exec", "--", "playwright", "test", "--config=pilot.config.js", "h1.spec.js"}} {
			c := exec.Command("npm", args...)
			c.Dir = "../../mobile"
			c.Env = append(os.Environ(), "VITE_EMA_PIN="+pin, "EMA_READER_DIR="+dir, "EMA_INVITE="+invite, "EMA_CERT="+base64.StdEncoding.EncodeToString(cert[:]))
			c.Stdout = os.Stdout
			c.Stderr = os.Stderr
			check(c.Run())
		}
		var total int
		check(db.QueryRow("SELECT (SELECT COUNT(*) FROM v3_events)+(SELECT COUNT(*) FROM v3_credit)+(SELECT COUNT(*) FROM v3_practice)").Scan(&total))
		if total != 0 || !updated.Load() {
			t.Fatal("reader isolation failed")
		}
		return
	}
	reference, e := os.MkdirTemp(out, "reference-")
	check(e)
	defer os.RemoveAll(reference)
	python := os.Getenv("EMA_PDF_PYTHON")
	if python == "" {
		python = "python3"
	}
	cmd := exec.Command(python, "-B", "../../mobile/tools/reference.py", reference)
	cmd.Stderr = os.Stderr
	check(cmd.Run())
	raw, e := os.ReadFile(filepath.Join(reference, "course.json"))
	check(e)
	var pack map[string]any
	check(json.Unmarshal(raw, &pack))
	var handlers []http.Handler
	base := ""
	for rev := 1; rev <= 2; rev++ {
		pack["revision"] = rev
		m := v3.Manifest{Schema: 1, Course: course, Revision: rev, Locale: "en", KeyID: "pilot", MinimumReader: 1}
		for i, unit := range pack["units"].([]any) {
			u := unit.(map[string]any)
			ref := v3.Unit{ID: u["id"].(string)}
			if i == 0 {

				u["notes"] = "notes.txt"
				u["recordings"] = []map[string]string{{"lang": "en", "path": "test.wav", "name": "Synthetic tone", "digest": sha(tone()), "source": sha([]byte(u["lesson"].(string)))}}
			}
			for _, form := range u["forms"].([]any) {
				f := form.(map[string]any)
				opts := map[string]bool{}
				for _, s := range f["choices"].([]any) {
					opts[s.(string)] = s == f["correct"]
				}
				run("INSERT INTO v3_practice VALUES(?,?,?,?,1,?)", course, rev, ref.ID, f["id"], string(marshal(opts)))
				ref.Forms = append(ref.Forms, v3.Form{ID: f["id"].(string), Version: 1})
			}
			m.Units = append(m.Units, ref)
		}
		blobs := map[string][]byte{}
		add := func(path, mime string, b []byte) {
			blobs[sha(b)] = b
			m.Files = append(m.Files, v3.File{Path: path, MIME: mime, Bytes: int64(len(b)), SHA256: sha(b), RightsExpiry: now.Unix() + 500*86400})
		}
		add("course.json", "application/json", marshal(pack))
		add("notes.txt", "text/plain", []byte("Count once for every dot."+strings.Repeat(" ", 70000)))
		add("test.wav", "audio/wav", tone())
		reviewed := map[string]string{}
		entries, err := os.ReadDir(reference)
		check(err)
		for _, entry := range entries {
			name := entry.Name()
			if name == "course.json" {
				continue
			}
			mime := map[string]string{".pdf": "application/pdf", ".svg": "image/svg+xml"}[filepath.Ext(name)]
			if mime == "" || !entry.Type().IsRegular() {
				t.Fatal("unexpected resource")
			}
			b, e := os.ReadFile(filepath.Join(reference, name))
			check(e)
			add(name, mime, b)
			reviewed[name] = sha(b)
		}
		if len(reviewed) != 54 {
			t.Fatal("missing files")
		}
		sign := func() v3.Package {
			b := marshal(m)
			return v3.Package{Manifest: b, Signature: ed25519.Sign(private, b)}
		}
		p := sign()
		directory, err := os.MkdirTemp(out, "snapshot-")
		check(err)
		defer os.RemoveAll(directory)
		for id, data := range blobs {
			check(os.WriteFile(filepath.Join(directory, id), data, 0400))
		}
		policy := &v3.PublishingPolicy{Store: v3.DirectoryStore(directory), Active: map[string]v3.Approval{course: {FullDigest: sha(p.Manifest), Revision: rev, ReviewID: "synthetic", RightsID: "synthetic", PublicPracticeOnly: true, ReviewedFiles: reviewed, AudioSources: map[string]string{"test.wav": sha(tone())}}}}
		packages := []v3.Package{p}
		if rev == 2 {
			m.BaseDigest = base
			packages = append(packages, sign())
		}
		base = sha(p.Manifest)
		h, e := v3.NewHandler(v3.Config{Publishing: policy, DB: db, CursorKey: cursor, Now: clock, Packages: packages, ReleaseKey: func(id string) ed25519.PublicKey {
			if id == "pilot" {
				return pub
			}
			return nil
		}})
		check(e)
		handlers = append(handlers, h)
	}
	readerHandler := readers(t, out, learner, db, clock, cursor, private)
	var reading atomic.Bool
	mobile := func(env []string, args ...string) {
		cmd := exec.Command("npm", args...)
		cmd.Dir = "../../mobile"
		cmd.Env = append(os.Environ(), env...)
		cmd.Stdout = os.Stdout
		cmd.Stderr = os.Stderr
		check(cmd.Run())
	}
	mobile([]string{"VITE_EMA_PIN=" + pin}, "run", "build")
	var refreshed, delta, lost, interrupted, corrupt, duplicate, lostInvite, lostRefresh, recoveredInvite, recoveredRefresh atomic.Bool
	mux := http.NewServeMux()
	mux.HandleFunc("/api/v3/", func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Query().Get("base") == base {
			reading.Store(true)
		}
		if reading.Load() {
			readerHandler.ServeHTTP(w, r)
			return
		}
		if r.URL.Path == "/api/v3/sync" {
			advanced.Store(true)
		}
		if r.URL.Path == "/api/v3/sessions/refresh" {
			refreshed.Store(true)
		}
		if r.URL.Query().Get("base") != "" {
			delta.Store(true)
		}
		i := 0
		if advanced.Load() {
			i = 1
		}
		if strings.HasPrefix(r.URL.Path, "/api/v3/blobs/") && strings.HasPrefix(r.Header.Get("Range"), "bytes=65536-") && !interrupted.Swap(true) {
			http.Error(w, "retry", 503)
			return
		}
		if i == 1 && strings.HasPrefix(r.URL.Path, "/api/v3/blobs/") && !corrupt.Swap(true) {
			rec := httptest.NewRecorder()
			handlers[i].ServeHTTP(rec, r)
			if rec.Code == 206 {
				rec.Body.Bytes()[0] ^= 1
			}
			for k, v := range rec.Header() {
				w.Header()[k] = v
			}
			w.WriteHeader(rec.Code)
			w.Write(rec.Body.Bytes())
			return
		}
		if r.URL.Path == "/api/v3/sessions" || r.URL.Path == "/api/v3/sessions/refresh" {
			rec := httptest.NewRecorder()
			handlers[i].ServeHTTP(rec, r)
			failed, recovered := &lostInvite, &recoveredInvite
			if r.URL.Path == "/api/v3/sessions/refresh" {
				failed, recovered = &lostRefresh, &recoveredRefresh
			}
			t.Log(r.URL.Path, rec.Code)
			if rec.Code == 200 && !failed.Swap(true) {
				// Force an incomplete response after headers. A closed idle connection can be transparently retried by browsers.
				w.Header().Set("Content-Length", "1000")
				w.WriteHeader(200)
				w.(http.Flusher).Flush()
				panic(http.ErrAbortHandler)
			}
			if rec.Code == 200 && !advanced.Load() && failed == &lostInvite {
				recovered.Store(true)
			}
			if rec.Code == 200 && failed == &lostRefresh {
				recovered.Store(true)
			}
			for k, v := range rec.Header() {
				w.Header()[k] = v
			}
			w.WriteHeader(rec.Code)
			w.Write(rec.Body.Bytes())
			return
		}
		if r.URL.Path == "/api/v3/sync" {
			rec := httptest.NewRecorder()
			handlers[i].ServeHTTP(rec, r)
			if rec.Code == 200 && !lost.Swap(true) {
				panic(http.ErrAbortHandler)
			}
			if strings.Contains(rec.Body.String(), "duplicate") {
				duplicate.Store(true)
			}
			for k, v := range rec.Header() {
				w.Header()[k] = v
			}
			w.WriteHeader(rec.Code)
			w.Write(rec.Body.Bytes())
			return
		}
		handlers[i].ServeHTTP(w, r)
	})
	mux.Handle("/", http.FileServer(http.Dir("../../mobile/dist")))
	s := httptest.NewUnstartedServer(mux)
	s.Listener.Close()
	s.Listener, e = net.Listen("tcp", "127.0.0.1:8493")
	check(e)
	s.StartTLS()
	defer s.Close()
	cert := sha256.Sum256(s.Certificate().RawSubjectPublicKeyInfo)
	mobile([]string{"EMA_REFERENCE=" + filepath.Join(reference, "course.json"), "EMA_CERT=" + base64.StdEncoding.EncodeToString(cert[:]), "EMA_INVITE=" + invite, "EMA_SECOND=" + second}, "exec", "--", "playwright", "test", "--config=pilot.config.js")
	var count int
	check(db.QueryRow("SELECT COUNT(*) FROM v3_events WHERE learner=?", learner).Scan(&count))
	var credit, accepted int
	check(db.QueryRow("SELECT COUNT(*) FROM v3_credit WHERE learner=?", learner).Scan(&credit))
	check(db.QueryRow("SELECT COUNT(*) FROM v3_events WHERE learner=? AND JSON_UNQUOTE(JSON_EXTRACT(result,'$.status'))='accepted' AND JSON_EXTRACT(result,'$.score')=1", learner).Scan(&accepted))
	if credit != 26 || accepted != 26 {
		t.Fatal("practice mismatch", credit, accepted)
	}
	if !recoveredInvite.Load() || !recoveredRefresh.Load() || !duplicate.Load() || !interrupted.Load() || !corrupt.Load() || count != 27 || !refreshed.Load() || !delta.Load() {
		t.Fatal("missing evidence", count, refreshed.Load(), delta.Load())
	}
}
