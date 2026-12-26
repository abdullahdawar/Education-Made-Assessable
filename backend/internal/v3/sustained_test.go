package v3

import (
	"context"
	"crypto/ed25519"
	"crypto/rand"
	"database/sql"
	"encoding/binary"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"runtime"
	"sort"
	"strconv"
	"strings"
	"sync"
	"syscall"
	"testing"
	"time"
)

func capacityAudio(t *testing.T, db *sql.DB) (Config, string) {
	cfg := fixtureConfig(t, db)
	pub, key, err := ed25519.GenerateKey(rand.Reader)
	check(t, err)
	cfg.ReleaseKey = func(string) ed25519.PublicKey { return pub }
	b := make([]byte, 2<<20)
	copy(b, "RIFF")
	copy(b[8:], "WAVEfmt ")
	copy(b[36:], "data")
	for off, v := range map[int]uint32{4: uint32(len(b) - 8), 16: 16, 20: 65537, 24: 16000, 28: 32000, 32: 16<<16 | 2, 40: uint32(len(b) - 44)} {
		binary.LittleEndian.PutUint32(b[off:], v)
	}
	id := hash(b)
	dir := t.TempDir()
	check(t, os.WriteFile(filepath.Join(dir, id), b, 0600))
	m := parse[Manifest](t, cfg.Packages[0].Manifest)
	m.Files = []File{{"sample.wav", int64(len(b)), id, "audio/wav", m.Files[0].RightsExpiry}}
	raw := encode(m)
	cfg.Packages = []Package{{raw, ed25519.Sign(key, raw), nil}}
	cfg.Publishing = &PublishingPolicy{Store: DirectoryStore(dir), Active: map[string]Approval{courseID: {FullDigest: hash(raw), Revision: 2, ReviewID: "fixture", RightsID: "synthetic", PublicPracticeOnly: true, AudioSources: map[string]string{"sample.wav": id}}}}
	return cfg, id
}

type routeMeasurement struct {
	latency                    []time.Duration
	errors, limited, recovered int
	delay                      time.Duration
}
type capacityRun struct {
	ctx    context.Context
	mu     sync.Mutex
	routes map[string]*routeMeasurement
}

func (r *capacityRun) pause(d time.Duration) bool {
	select {
	case <-r.ctx.Done():
		return false
	case <-time.After(d):
		return true
	}
}
func (r *capacityRun) request(c client, path string, in any, out any, jitter int) bool {
	route, _, _ := strings.Cut(path, "?")
	for attempt := 0; attempt < 6; attempt++ {
		req := c.req(path, in).WithContext(r.ctx)
		start := time.Now()
		res, err := c.s.Client().Do(req)
		var raw []byte
		var wait int
		if err == nil {
			raw, err = io.ReadAll(io.LimitReader(res.Body, 3<<20))
			res.Body.Close()
			if res.StatusCode == 429 && (route == "sessions" || route == "sessions/refresh" || route == "sync" || route == "changes") {
				wait, _ = strconv.Atoi(res.Header.Get("Retry-After"))
			}
		}
		elapsed := time.Since(start)
		retry := err == nil && wait > 0 && wait <= 60 && attempt < 5
		ok := err == nil && res.StatusCode == 200
		if ok && out != nil {
			ok = json.Unmarshal(raw, out) == nil
		}
		if ok && strings.HasPrefix(path, "blobs/") {
			ok = path == "blobs/"+hash(raw)
		}
		delay := time.Duration(wait)*time.Second + time.Duration(100+jitter*37%3000)*time.Millisecond
		r.mu.Lock()
		s := r.routes[route]
		if s == nil {
			s = &routeMeasurement{}
			r.routes[route] = s
		}
		if retry {
			s.limited++
			s.delay += delay
		} else if !ok {
			s.errors++
		} else {
			if attempt > 0 {
				s.recovered++
			}
			s.latency = append(s.latency, elapsed)
		}
		r.mu.Unlock()
		if !retry {
			return ok
		}
		if !r.pause(delay) {
			return false
		}
	}
	return false
}

func usageSample() (float64, int64) {
	var u syscall.Rusage
	if syscall.Getrusage(syscall.RUSAGE_SELF, &u) != nil {
		return -1, -1
	}
	return float64(u.Utime.Sec+u.Stime.Sec) + float64(u.Utime.Usec+u.Stime.Usec)/1e6, int64(u.Maxrss)
}

func capacityPhase(t *testing.T, db *sql.DB, n int, name string, worker func(*capacityRun, int) bool) {
	ctx, cancel := context.WithCancel(t.Context())
	defer cancel()
	run := &capacityRun{ctx: ctx, routes: map[string]*routeMeasurement{}}
	before := db.Stats()
	cpu, _ := usageSample()
	start := time.Now()
	var wg sync.WaitGroup
	for i := range n {
		wg.Go(func() {
			if !worker(run, i) {
				cancel()
			}
		})
	}
	wg.Wait()
	elapsed := time.Since(start)
	after := db.Stats()
	end, rss := usageSample()
	t.Logf("%s elapsed=%s pool_waits=%d wait_sum=%s process_cpu_s=%.3f peak_rss_raw=%d os=%s", name, elapsed, after.WaitCount-before.WaitCount, after.WaitDuration-before.WaitDuration, end-cpu, rss, runtime.GOOS)
	for route, s := range run.routes {
		d := s.latency
		sort.Slice(d, func(i, j int) bool { return d[i] < d[j] })
		pct := func(p int) time.Duration {
			if len(d) == 0 {
				return 0
			}
			return d[(p*len(d)-1)/100]
		}
		t.Logf("%s ok=%d errors=%d throttled=%d recovered_requests=%d backoff_sum=%s rps=%.2f p50=%s p95=%s p99=%s", route, len(d), s.errors, s.limited, s.recovered, s.delay, float64(len(d))/elapsed.Seconds(), pct(50), pct(95), pct(99))
	}
	if ctx.Err() != nil {
		t.Fatal(name, "stopped on request or integrity failure")
	}
}

func TestSustainedLocal(t *testing.T) {
	raw := os.Getenv("EMA_V3_SUSTAINED_USERS")
	if raw == "" {
		t.Skip("opt in through verify.sh")
	}
	n, _ := strconv.Atoi(raw)
	if (n != 100 && n != 200 && n != 300) || !strings.HasPrefix(os.Getenv("EMA_V3_DIR"), "v3.") {
		t.Fatal("use isolated wrapper with 100, 200 or 300")
	}
	rounds := 3
	if v := os.Getenv("EMA_V3_SUSTAINED_ROUNDS"); v != "" {
		rounds, _ = strconv.Atoi(v)
		if rounds < 3 || rounds > 22 {
			t.Fatal("3-22 rounds")
		}
	}
	db := isolated(t)
	var offline bool
	check(t, db.QueryRow("SELECT @@skip_networking").Scan(&offline))
	if !offline {
		t.Fatal("socket only")
	}
	db.SetMaxOpenConns(24)
	db.SetMaxIdleConns(8)
	cfg, id := capacityAudio(t, db)
	base, start := cfg.Now().Add(40*time.Second), time.Now()
	cfg.Now = func() time.Time { return base.Add(time.Since(start)) }
	h, e := NewHandler(cfg)
	check(t, e)
	s := httptest.NewTLSServer(h)
	defer s.Close()
	s.Client().Timeout = 10 * time.Second
	s.Client().CheckRedirect = func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }
	_, e = db.Exec("INSERT INTO v3_practice VALUES(?,1,'counting','a',1,?)", courseID, `{"red":true,"blue":false}`)
	check(t, e)
	users := make([]client, n)
	codes := make([]string, n)
	for i := range users {
		learner := fmt.Sprintf("10000000-0000-4000-8000-%012d", i)
		_, e = db.Exec("INSERT INTO v3_learners(id) VALUES(?)", learner)
		check(t, e)
		_, e = db.Exec("INSERT INTO v3_grants VALUES(?,?)", learner, courseID)
		check(t, e)
		codes[i], e = IssueInvitation(t.Context(), db, learner, cfg.Now(), nil)
		check(t, e)
		_, key, e := ed25519.GenerateKey(rand.Reader)
		check(t, e)
		users[i] = client{t: t, s: s, key: key, Session: Session{LearnerID: learner}}
	}
	t.Logf("users=%d rounds=%d", n, rounds)
	enrollment := make([]time.Duration, n)
	capacityPhase(t, db, n, "enroll", func(r *capacityRun, i int) bool {
		if !r.pause(time.Duration(i) * 100 * time.Millisecond) {
			return false
		}
		began := time.Now()
		c := &users[i]
		learner := c.LearnerID
		k := b64.EncodeToString(c.key.Public().(ed25519.PublicKey))
		if !r.request(*c, "sessions", fields{"enrollmentCode": codes[i], "devicePublicKey": k}, &c.Session, i) || c.LearnerID != learner {
			return false
		}
		var reg map[string]string
		if !r.request(*c, "devices", fields{"publicKey": k, "platform": "android"}, &reg, i) {
			return false
		}
		c.device = reg["deviceId"]
		ok := r.request(*c, "devices/verify", fields{"deviceId": c.device, "signature": c.sign("verify\n" + c.device + "\n" + reg["challenge"])}, nil, i)
		enrollment[i] = time.Since(began)
		return ok
	})
	sort.Slice(enrollment, func(i, j int) bool { return enrollment[i] < enrollment[j] })
	t.Logf("individual enrollment including retry p50=%s p95=%s p99=%s max=%s", enrollment[n/2-1], enrollment[n*95/100-1], enrollment[n*99/100-1], enrollment[n-1])
	capacityPhase(t, db, n, "practice", func(r *capacityRun, i int) bool {
		if !r.pause(time.Duration(i) * 20 * time.Second / time.Duration(n)) {
			return false
		}
		c := users[i]
		var cursor string
		for round := range rounds {
			if round > 0 && !r.pause(time.Duration(29+(i+round)%3)*time.Second) {
				return false
			}
			if round == 0 && i%3 == 0 {
				old := c.Session
				if !r.request(c, "sessions/refresh", fields{"refreshToken": old.RefreshToken, "proof": c.sign("refresh\n" + hash([]byte(old.RefreshToken)))}, &c.Session, i) || c.LearnerID != old.LearnerID || c.RefreshToken == old.RefreshToken {
					return false
				}
			}
			batch := pending(c, i*100+round, 1)
			event := batch["events"].([]Event)[0]
			valid := func(v Receipt) bool {
				return v.ID == event.ID && v.Status == "accepted" && v.Score != nil && *v.Score == 1
			}
			var result struct{ Receipts []Receipt }
			if !r.request(c, "sync", batch, &result, i) || len(result.Receipts) != 1 || !valid(result.Receipts[0]) {
				return false
			}
			var page struct {
				Changes []change
				Next    string
				More    bool
			}
			if !r.request(c, "changes?after="+cursor, nil, &page, i) || page.More || page.Next == "" || len(page.Changes) != 1 || page.Changes[0].Event != event || !valid(page.Changes[0].Receipt) {
				return false
			}
			cursor = page.Next
			if (round+i)%3 == 0 && !r.request(c, "courses/"+courseID+"/manifest", nil, nil, i) {
				return false
			}
			if (round+i)%10 == 0 && !r.request(c, "blobs/"+id, nil, nil, i) {
				return false
			}
		}
		return true
	})
	for _, c := range users {
		var seq int
		check(t, db.QueryRow("SELECT last_seq FROM v3_learners WHERE id=?", c.LearnerID).Scan(&seq))
		if seq != rounds {
			t.Fatal("sequence mismatch")
		}
	}
}

func TestCapacityPracticeBackoff(t *testing.T) {
	for _, path := range []string{"sync", "changes?after=fixture"} {
		t.Run(strings.Split(path, "?")[0], func(t *testing.T) {
			var calls int
			server := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, req *http.Request) {
				calls++
				if calls == 1 {
					throttle(w, 1)
					return
				}
				w.WriteHeader(http.StatusOK)
			}))
			defer server.Close()
			run := capacityRun{ctx: t.Context(), routes: map[string]*routeMeasurement{}}
			var in any
			if path == "sync" {
				in = fields{}
			}
			start := time.Now()
			if !run.request(client{t: t, s: server}, path, in, nil, 0) {
				t.Fatal("retry failed")
			}
			m := run.routes[strings.Split(path, "?")[0]]
			if m.limited != 1 || m.recovered != 1 || m.errors != 0 || len(m.latency) != 1 || time.Since(start) < time.Second {
				t.Fatal("incorrect retry accounting")
			}
		})
	}
}
