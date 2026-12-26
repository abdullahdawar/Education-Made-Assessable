package v3

import (
	"bytes"
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"database/sql"
	"fmt"
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"runtime/metrics"
	"sort"
	"sync"
	"testing"
	"time"
)

func practiceFixture(t *testing.T, db *sql.DB, n int) ([]client, *time.Time) {
	cfg := fixtureConfig(t, db)
	if n > 64 {
		cfg.MaxConcurrent = n
	}
	now := cfg.Now()
	cfg.Now = func() time.Time { return now }
	cfg.Limits = map[string]int{"POST /api/v3/sessions": 300, "POST /api/v3/devices": 300, "POST /api/v3/devices/verify": 300}
	return practiceUsers(t, db, n, cfg), &now
}
func practiceUsers(t *testing.T, db *sql.DB, n int, cfg Config) []client {
	h, e := NewHandler(cfg)
	check(t, e)
	s := httptest.NewTLSServer(h)
	t.Cleanup(s.Close)
	_, e = db.Exec("INSERT INTO v3_practice VALUES(?,1,'counting','a',1,?)", courseID, `{"red":true,"blue":false}`)
	check(t, e)
	users := make([]client, n)
	for i := range users {
		id := fmt.Sprintf("10000000-0000-4000-8000-%012d", i)
		_, e = db.Exec("INSERT INTO v3_learners(id) VALUES(?)", id)
		check(t, e)
		_, e = db.Exec("INSERT INTO v3_grants VALUES(?,?)", id, courseID)
		check(t, e)
		users[i] = onboard(t, s, db, id)
	}
	return users
}
func reconnect(c client) client {
	c.Session = parse[Session](c.t, c.call("sessions/refresh", fields{"refreshToken": c.RefreshToken, "proof": c.sign("refresh\n" + hash([]byte(c.RefreshToken)))}, 200))
	return c
}
func pending(c client, start, n int) fields {
	events := make([]Event, n)
	for i := range events {
		events[i] = Event{fmt.Sprintf("20000000-0000-4000-8000-%012d", start+i), courseID, 1, "counting", "a", 1, "red"}
	}
	return fields{"deviceId": c.device, "events": events}
}
func TestOfflineRestore(t *testing.T) {
	db := isolated(t)
	users, now := practiceFixture(t, db, 1)
	*now = now.Add(181 * 24 * time.Hour)
	c := reconnect(users[0])
	type push struct{ Receipts []Receipt }
	for i := 0; i < 3600; i += 100 {
		r := parse[push](t, c.call("sync", pending(c, i, 100), 200))
		if len(r.Receipts) != 100 {
			t.Fatal("missing batch")
		}
		for _, v := range r.Receipts {
			if v.Status != "accepted" || v.Score == nil || *v.Score != 1 {
				t.Fatal("grading")
			}
		}
	}
	var plan string
	check(t, db.QueryRow("EXPLAIN FORMAT=TREE SELECT seq,payload,result FROM v3_events WHERE learner=? AND seq>3500 ORDER BY seq LIMIT 101", c.LearnerID).Scan(&plan))
	t.Log(plan)
	var socket string
	check(t, db.QueryRow("SELECT @@socket").Scan(&socket))
	dir, e := filepath.Abs("../../../output/local/" + os.Getenv("EMA_V3_DIR"))
	check(t, e)
	if os.Getenv("EMA_V3_DIR") == "" {
		dir = filepath.Join(dir, "v3")
	}
	if filepath.Dir(socket) != dir {
		t.Fatal("unexpected socket")
	}
	args := []string{"--no-defaults", "-uroot", "-S", socket}
	dump, e := exec.Command("mysqldump", append(args, "--single-transaction", "--set-gtid-purged=OFF", "--no-tablespaces", "ema_v3_backend_test")...).Output()
	check(t, e)
	// Exercise authenticated backup transport using an ephemeral test-only key.
	key := make([]byte, 32)
	_, e = rand.Read(key)
	check(t, e)
	block, e := aes.NewCipher(key)
	check(t, e)
	box, e := cipher.NewGCMWithRandomNonce(block)
	check(t, e)
	scope := []byte("ema_v3_backend_test")
	sealed := box.Seal(nil, nil, dump, scope)
	clear(dump)
	damaged := bytes.Clone(sealed)
	damaged[len(damaged)-1] ^= 1
	if _, e = box.Open(nil, nil, damaged, scope); e == nil {
		t.Fatal("accepted corrupted backup")
	}
	dump, e = box.Open(nil, nil, sealed, scope)
	check(t, e)
	// Rebuild only the verified synthetic schema. No production DSN accepted.
	restore := exec.Command("mysql", append(args, "ema_v3_backend_test")...)
	restore.Stdin = bytes.NewReader(dump)
	restore.Stderr = os.Stderr
	check(t, restore.Run())
	r := parse[push](t, c.call("sync", pending(c, 0, 1), 200))
	if r.Receipts[0].Status != "duplicate" || *r.Receipts[0].Score != 1 {
		t.Fatal("lost receipt")
	}
	var n int
	check(t, db.QueryRow("SELECT COUNT(*) FROM v3_events").Scan(&n))
	if n != 3600 {
		t.Fatal(n)
	}
	if _, e = db.Exec("DELETE FROM v3_practice"); e == nil {
		t.Fatal("lost trigger")
	}
	next := parse[push](t, c.call("sync", pending(c, 3600, 1), 200))
	if len(next.Receipts) != 1 || next.Receipts[0].Status != "accepted" || *next.Receipts[0].Score != 1 {
		t.Fatal("lost historical definition")
	}
	check(t, db.QueryRow("SELECT COUNT(*) FROM v3_credit").Scan(&n))
	if n != 1 {
		t.Fatal("credit duplication")
	}
	check(t, db.QueryRow("SELECT last_seq FROM v3_learners WHERE id=?", c.LearnerID).Scan(&n))
	if n != 3601 {
		t.Fatal("lost sequence")
	}
	t.Log("restored bytes", len(dump))
}

func TestReconnectLoad(t *testing.T) {
	if os.Getenv("EMA_V3_LOAD") != "1" {
		t.Skip("opt in to local load")
	}
	sizes := []int{10, 50}
	if os.Getenv("EMA_V3_EXTENDED") == "1" {
		sizes = append(sizes, 100)
	}
	for _, n := range sizes {
		t.Run(fmt.Sprint(n), func(t *testing.T) {
			db := isolated(t)
			db.SetMaxOpenConns(16)
			users, now := practiceFixture(t, db, n)
			*now = now.Add(180 * 24 * time.Hour)
			waits := func() int64 {
				var label string
				var value int64
				check(t, db.QueryRow("SHOW GLOBAL STATUS LIKE 'Innodb_row_lock_waits'").Scan(&label, &value))
				return value
			}
			cpu := func() float64 {
				samples := []metrics.Sample{{Name: "/cpu/classes/total:cpu-seconds"}, {Name: "/cpu/classes/idle:cpu-seconds"}}
				metrics.Read(samples)
				return samples[0].Value.Float64() - samples[1].Value.Float64()
			}
			baseline := waits()
			before := cpu()
			durations := make(chan time.Duration, n*5)
			start := time.Now()
			var wg sync.WaitGroup
			for _, u := range users {
				wg.Go(func() {
					stamp := time.Now()
					mark := func() { durations <- time.Since(stamp); stamp = time.Now() }
					c := reconnect(u)
					mark()
					c.call("sync", pending(c, 0, 10), 200)
					mark()
					c.call("changes", nil, 200)
					mark()
					c.call("courses/"+courseID+"/manifest", nil, 200)
					mark()
					c.call("blobs/"+hash(lesson), nil, 200)
					mark()
				})
			}
			wg.Wait()
			elapsed := time.Since(start)
			used := cpu() - before
			var mem runtime.MemStats
			runtime.ReadMemStats(&mem)
			t.Logf("Go busy CPU estimate %.3fs heap-end=%d row-lock-waits=%d", used, mem.HeapAlloc, waits()-baseline)
			close(durations)
			var d []time.Duration
			for v := range durations {
				d = append(d, v)
			}
			sort.Slice(d, func(i, j int) bool { return d[i] < d[j] })
			pct := func(p int) time.Duration { return d[(len(d)*p+99)/100-1] }
			t.Logf("requests=%d rps=%.1f p50=%s p95=%s p99=%s events/s=%.1f blob_B/s=%.1f pool=%+v", len(d), float64(len(d))/elapsed.Seconds(), pct(50), pct(95), pct(99), float64(n*10)/elapsed.Seconds(), float64(n*len(lesson))/elapsed.Seconds(), db.Stats())
		})
	}
}

func TestStaffScope(t *testing.T) {
	db := isolated(t)
	u, _ := practiceFixture(t, db, 3)
	teacher, admin := [16]byte{1}, [16]byte{2}
	a, b, c := u[0].LearnerID, u[1].LearnerID, u[2].LearnerID
	_, e := db.Exec("INSERT INTO v3_staff VALUES(?,1,'educator'),(?,1,'institution_admin')", teacher[:], admin[:])
	check(t, e)
	_, e = db.Exec("INSERT INTO v3_membership VALUES(?,1),(?,1),(?,2)", a, b, c)
	check(t, e)
	_, e = db.Exec("INSERT INTO v3_assignments VALUES(?,?),(?,?)", teacher[:], a, teacher[:], c)
	check(t, e)
	s, e := NewStaffService(db, 20)
	check(t, e)
	for _, v := range []struct {
		who     [16]byte
		id      string
		allowed bool
	}{{teacher, a, true}, {teacher, b, false}, {teacher, c, false}, {admin, b, true}, {admin, c, false}, {[16]byte{3}, a, false}} {
		code, e := s.Invite(t.Context(), v.who, v.id)
		if v.allowed {
			check(t, e)
			if code == "" {
				t.Fatal("no invitation")
			}
		} else if e != forbidden || code != "" {
			t.Fatal("scope")
		}
	}
	if s.Revoke(t.Context(), teacher, a, u[0].device) != forbidden {
		t.Fatal("role escalation")
	}
	check(t, s.Revoke(t.Context(), admin, a, u[0].device))
	u[0].call("changes", nil, 401)
	limited, e := NewStaffService(db, 1)
	check(t, e)
	_, e = limited.Invite(t.Context(), teacher, a)
	check(t, e)
	if _, e = limited.Invite(t.Context(), teacher, a); e != problem(429) {
		t.Fatal("staff rate")
	}
}
