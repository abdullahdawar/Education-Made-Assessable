package main

import (
	"database/sql"
	"errors"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
	"time"
)

// Never use the classroom DSN. Create a fresh schema only after verifying the
// socket-only generated instance used by internal/v3/verify.sh.
func TestCountingHold(t *testing.T) {
	base := os.Getenv("EMA_V3_DIR")
	if os.Getenv("EMA_V3_TEST") != "1" || !strings.HasPrefix(base, "v3.") || filepath.Base(base) != base {
		t.Skip("requires isolated closure runner")
	}
	check := func(err error) {
		t.Helper()
		if err != nil {
			t.Fatal(err)
		}
	}
	dir, err := filepath.Abs("../../../output/local/" + base)
	check(err)
	prefix := "root@unix(" + dir + "/s)/"
	admin, err := sql.Open("mysql", prefix+"ema_v3_backend_test")
	check(err)
	defer admin.Close()
	var path, name string
	var local int
	check(admin.QueryRow("SELECT @@datadir,DATABASE(),@@skip_networking").Scan(&path, &name, &local))
	if filepath.Clean(path) != dir+"/db" || name != "ema_v3_backend_test" || local != 1 {
		t.Fatal("unverified instance")
	}
	// Separate schemas also for the subsequent race run.
	schema := "ema_v3_hold_" + strconv.FormatInt(time.Now().UnixNano(), 10)
	_, err = admin.Exec("CREATE DATABASE " + schema + " CHARACTER SET utf8mb4 COLLATE utf8mb4_bin")
	check(err)
	db, err := sql.Open("mysql", prefix+schema)
	check(err)
	defer db.Close()
	ctx := t.Context()
	check(migrateV2(ctx, db))
	run := func(query string, args ...any) { t.Helper(); _, err := db.Exec(query, args...); check(err) }
	run("INSERT INTO v2_learners(id,token_digest) VALUES(1,random_bytes(32))")
	run(`INSERT INTO v2_units (id,course_id,slug,position,state,payload)
 SELECT grade,id,'lesson',1,'published',JSON_OBJECT() FROM v2_courses WHERE grade IN (1,2) AND subject='mathematics'`)
	run("INSERT INTO v2_units(id,course_id,slug,position,state,payload) SELECT 3,course_id,'counting',2,'published',JSON_OBJECT() FROM v2_units WHERE id=1")
	run("INSERT INTO v2_assessments(id,unit_id,slot) VALUES(1,1,1),(2,2,1),(3,3,5)")
	run("INSERT INTO v2_assessment_versions(id,assessment_id,version,state,definition,fingerprint) SELECT id,id,1,'published',JSON_OBJECT(),random_bytes(32) FROM v2_assessments")
	run("INSERT INTO v2_assessment_versions(id,assessment_id,version,state,definition,fingerprint) VALUES(4,1,2,'published',JSON_OBJECT(),random_bytes(32))")
	run("INSERT INTO v2_attempts(learner_id,version_id,assessment_id,state,responses,started_at,earned_marks) VALUES(1,1,1,'submitted',JSON_OBJECT(),1,7)")
	run("INSERT INTO v2_unit_unlocks(learner_id,unit_id) VALUES(1,3)")
	for _, a := range []int64{1, 3} {
		if _, fresh, e := v2StartAttempt(ctx, db, 1, a, time.Now()); fresh || !errors.Is(e, v2ErrLocked) {
			t.Fatalf("hold failed: %v", e)
		}
	}
	if _, fresh, e := v2StartAttempt(ctx, db, 1, 2, time.Now()); !fresh || e != nil {
		t.Fatalf("unrelated course affected: %v", e)
	}
	var n, marks int
	check(db.QueryRow("SELECT COUNT(*),SUM(earned_marks) FROM v2_attempts WHERE assessment_id IN (1,3)").Scan(&n, &marks))
	if n != 1 || marks != 7 {
		t.Fatal("history changed")
	}
	check(db.QueryRow("SELECT COUNT(*) FROM v2_unit_unlocks WHERE learner_id=1 AND unit_id=3").Scan(&n))
	if n != 1 {
		t.Fatal("lost progression")
	}
}
