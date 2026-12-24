package v3

import (
	"crypto/ed25519"
	"net/http/httptest"
	"testing"
	"time"
)

func TestRecoveryAfterRestart(t *testing.T) {
	db := isolated(t)
	users, clock := practiceFixture(t, db, 1)
	old := users[0]
	queued := pending(old, 1, 1)
	old.call("sync", queued, 200)
	secret := old.RefreshToken
	normal := fields{"refreshToken": secret, "proof": old.sign("refresh\n" + hash([]byte(secret)))}
	lost := parse[Session](t, old.call("sessions/refresh", normal, 200))
	// Recreate the handler with only durable DB state and the same cursor key.
	cfg := fixtureConfig(t, db)
	cfg.Now = func() time.Time { return *clock }
	h, e := NewHandler(cfg)
	check(t, e)
	srv := httptest.NewTLSServer(h)
	defer srv.Close()
	old.s = srv
	old.call("sessions/refresh", normal, 401)
	recover := fields{"refreshToken": secret, "recoveryProof": old.sign("ema-v3-recover\nrefresh\n" + hash([]byte(secret)))}
	c := old
	c.Session = parse[Session](t, c.call("sessions/refresh", recover, 200))
	old.call("sessions/refresh", recover, 401)
	old.Session = lost
	old.call("changes", nil, 401)
	type results struct{ Receipts []Receipt }
	retry := parse[results](t, c.call("sync", queued, 200))
	if len(retry.Receipts) != 1 || retry.Receipts[0].Status != "duplicate" {
		t.Fatal("lost pending event identity")
	}
	_, e = db.Exec("INSERT INTO v3_practice VALUES (?,2,'counting','tiles',1,?)", courseID, `{"1.0.1":true,"0.1.1":false}`)
	check(t, e)
	event := Event{"11111111-1111-4111-8111-111111111111", courseID, 2, "counting", "tiles", 1, "1.0.1"}
	body := fields{"deviceId": c.device, "events": []Event{event}}
	grade := parse[results](t, c.call("sync", body, 200))
	if len(grade.Receipts) != 1 || grade.Receipts[0].Score == nil || *grade.Receipts[0].Score != 1 {
		t.Fatal("ordered response")
	}
	event.Choice = "0.1.1"
	body["events"] = []Event{event}
	if parse[results](t, c.call("sync", body, 200)).Receipts[0].Status != "conflict" {
		t.Fatal("replaced historical response")
	}
	page := parse[struct{ Changes []change }](t, c.call("changes", nil, 200))
	if len(page.Changes) != 2 || page.Changes[1].Event.Choice != "1.0.1" {
		t.Fatal("historical response changed")
	}
	q := request{server: &server{Config: cfg}, learner: c.LearnerID}
	c.call("changes?after="+q.cursor(3), nil, 410)
	c.call("changes?after="+q.cursor(2), nil, 200)
	c.call("sync", fields{"deviceId": c.device, "events": []fields{{"choice": []int{1, 0, 1}}}}, 400)
	c.call("sync", fields{"deviceId": c.device, "events": []fields{{"official": true}}}, 400)
}

func TestCredentialDeadlineAfterWait(t *testing.T) {
	db := isolated(t)
	users, clock := practiceFixture(t, db, 1)
	c := users[0]
	cfg := fixtureConfig(t, db)
	now := clock.Unix()
	code, e := IssueInvitation(t.Context(), db, c.LearnerID, *clock, nil)
	check(t, e)
	// Model a request admitted one second before expiry. The clock observed
	// after acquiring the SQL lock has reached the exact expiry boundary.
	cfg.Now = func() time.Time { return time.Unix(now+900, 0) }
	tx, e := db.BeginTx(t.Context(), nil)
	check(t, e)
	defer tx.Rollback()
	q := request{server: &server{Config: cfg}, tx: tx, now: now + 899, Request: c.req("changes", nil)}
	if e = q.authorize(true); e != unauthorized {
		t.Fatalf("access deadline: %v", e)
	}
	q.now = now + 899
	q.body = encode(fields{"enrollmentCode": code, "devicePublicKey": b64.EncodeToString(c.key.Public().(ed25519.PublicKey))})
	if _, e = enroll(&q); e != unauthorized {
		t.Fatalf("invitation deadline: %v", e)
	}
	q.now = now + 365*86400 - 1
	q.Now = func() time.Time { return time.Unix(now+365*86400, 0) }
	q.body = encode(fields{"refreshToken": c.RefreshToken, "proof": c.sign("refresh\n" + hash([]byte(c.RefreshToken)))})
	if _, e = rotate(&q); e != unauthorized {
		t.Fatalf("rotation deadline: %v", e)
	}
}
