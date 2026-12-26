package v3

import (
	"bytes"
	"net/http/httptest"
	"os"
	"sort"
	"strconv"
	"sync"
	"testing"
	"time"
)

// Smoke only. Never accept a remote endpoint or production DSN.
func TestPacedSmoke(t *testing.T) {
	raw := os.Getenv("EMA_V3_PACED_USERS")
	if raw == "" {
		t.Skip("opt in via verify.sh")
	}
	n, err := strconv.Atoi(raw)
	if err != nil || n < 2 || n > 10 || os.Getenv("EMA_V3_DIR") == "" {
		t.Fatal("use verify.sh with 2-10 users")
	}
	db := isolated(t)
	var offline bool
	check(t, db.QueryRow("SELECT @@skip_networking").Scan(&offline))
	if !offline {
		t.Fatal("socket-only server required")
	}
	db.SetMaxOpenConns(24)
	db.SetMaxIdleConns(8)
	blob := bytes.Repeat([]byte("practice"), 32768)
	digest := hash(blob)
	cfg := signedFixture(t, db, blob)
	base, start := cfg.Now(), time.Now()
	cfg.Now = func() time.Time { return base.Add(time.Since(start)) }
	users := practiceUsers(t, db, n, cfg)
	before := db.Stats()
	const cycles = 3
	var mu sync.Mutex
	samples := map[string][]time.Duration{}
	begin := time.Now()
	for round := range cycles {
		var wg sync.WaitGroup
		for i := range users {
			wg.Go(func() {
				c := users[i]
				stamp := time.Now()
				mark := func(route string) {
					d := time.Since(stamp)
					mu.Lock()
					samples[route] = append(samples[route], d)
					mu.Unlock()
					stamp = time.Now()
				}
				next := reconnect(c)
				mark("refresh")
				if next.LearnerID != c.LearnerID || next.RefreshToken == c.RefreshToken || next.AccessToken == "" {
					t.Error("rotation mismatch")
					return
				}
				users[i] = next
				batch := pending(next, round, 1)
				raw := next.call("sync", batch, 200)
				mark("sync")
				r := parse[struct{ Receipts []Receipt }](t, raw).Receipts
				if len(r) != 1 || r[0].ID != batch["events"].([]Event)[0].ID || r[0].Status != "accepted" || r[0].Score == nil || *r[0].Score != 1 {
					t.Error("receipt mismatch")
					return
				}
				next.call("changes", nil, 200)
				mark("changes")
				next.call("courses/"+courseID+"/manifest", nil, 200)
				mark("manifest")
				data := next.call("blobs/"+digest, nil, 200)
				mark("blob")
				if hash(data) != digest {
					t.Error("resource mismatch")
				}
			})
		}
		wg.Wait()
		if t.Failed() {
			t.FailNow()
		}
		if round+1 < cycles {
			time.Sleep(time.Second)
		}
	}
	elapsed := time.Since(begin)
	after := db.Stats()
	t.Logf("users=%d elapsed=%s pool waits=%d cumulative wait=%s", n, elapsed, after.WaitCount-before.WaitCount, after.WaitDuration-before.WaitDuration)
	for route, d := range samples {
		sort.Slice(d, func(i, j int) bool { return d[i] < d[j] })
		t.Logf("%s count=%d paced_rps=%.2f p95=%s", route, len(d), float64(len(d))/elapsed.Seconds(), d[(95*len(d)-1)/100])
	}
	for _, c := range users {
		var seq int
		check(t, db.QueryRow("SELECT last_seq FROM v3_learners WHERE id=?", c.LearnerID).Scan(&seq))
		if seq != cycles {
			t.Fatal("sequence mismatch")
		}
	}

	// Separate deterministic shared-IP admission check, outside timed traffic.
	for route, limit := range map[string]int{"POST /api/v3/sessions": 60, "POST /api/v3/sessions/refresh": 120} {
		now := time.Unix(1800000010, 0)
		cfg.Now = func() time.Time { return now }
		g, e := newGuard(cfg)
		check(t, e)
		req := httptest.NewRequest("POST", "/", nil)
		req.Pattern = route
		for range limit {
			if !g.admit(httptest.NewRecorder(), req, "ip:192.0.2.1") {
				t.Fatal("early throttle")
			}
		}
		w := httptest.NewRecorder()
		if g.admit(w, req, "ip:192.0.2.1") || w.Code != 429 || w.Header().Get("Retry-After") != "50" {
			t.Fatal("missing backoff")
		}
		now = now.Add(50 * time.Second)
		if !g.admit(httptest.NewRecorder(), req, "ip:192.0.2.1") {
			t.Fatal("retry denied")
		}
		t.Logf("%s expected_429=1 simulated_retry_s=50", route)
	}
}
