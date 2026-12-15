package v3

import (
	"crypto/ed25519"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"sync/atomic"
	"testing"
	"time"
)

func TestDeviceKeyValidation(t *testing.T) {
	for _, key := range [][]byte{nil, make([]byte, 32), append([]byte{1}, make([]byte, 31)...)} {
		if validDeviceKey(key) {
			t.Fatal("accepted invalid device key")
		}
	}
	key, _, err := ed25519.GenerateKey(nil)
	check(t, err)
	if !validDeviceKey(key) {
		t.Fatal("rejected generated key")
	}
}

func TestRecoveryFixture(t *testing.T) {
	raw, err := os.ReadFile("testdata/recovery.json")
	check(t, err)
	var cases []struct{ Purpose, Credential, DevicePublicKey, RecoveryProof string }
	check(t, json.Unmarshal(raw, &cases))
	if len(cases) != 2 {
		t.Fatal("missing fixture")
	}
	for _, v := range cases {
		if !signed(decode64(v.DevicePublicKey, 32), "ema-v3-recover\n"+v.Purpose+"\n"+hash([]byte(v.Credential)), v.RecoveryProof) {
			t.Fatal("fixture signature mismatch")
		}
	}
}

func TestRecovery(t *testing.T) {
	db := isolated(t)
	cfg := fixtureConfig(t, db)
	var clock atomic.Int64
	clock.Store(cfg.Now().Unix())
	cfg.Now = func() time.Time { return time.Unix(clock.Load(), 0) }
	h, err := NewHandler(cfg)
	check(t, err)
	srv := httptest.NewTLSServer(h)
	defer srv.Close()
	const learner = "10000000-0000-4000-8000-000000000001"
	_, err = db.Exec("INSERT INTO v3_learners(id) VALUES(?)", learner)
	check(t, err)
	code, err := IssueInvitation(t.Context(), db, learner, cfg.Now(), nil)
	check(t, err)
	pub, key, err := ed25519.GenerateKey(nil)
	check(t, err)
	c := client{t: t, s: srv, key: key}
	input := fields{"enrollmentCode": code, "devicePublicKey": b64.EncodeToString(make([]byte, 32))}
	c.call("sessions", input, 400)
	input["devicePublicKey"] = b64.EncodeToString(pub)
	lost := parse[Session](t, c.call("sessions", input, 200))
	c.call("sessions", input, 401)
	input["recoveryProof"] = c.sign("ema-v3-recover\nrefresh\n" + hash([]byte(code)))
	c.call("sessions", input, 403)
	input["recoveryProof"] = c.sign("ema-v3-recover\nenroll\n" + hash([]byte(code)))
	c.Session = parse[Session](t, c.call("sessions", input, 200))
	c.call("sessions", input, 401)
	stale := c
	stale.Session = lost
	reg := fields{"platform": "android", "publicKey": input["devicePublicKey"]}
	stale.call("devices", reg, 401)
	issue := func() fields {
		r := parse[map[string]string](t, c.call("devices", reg, 200))
		c.device = r["deviceId"]
		return fields{"deviceId": c.device, "signature": c.sign("verify\n" + c.device + "\n" + r["challenge"])}
	}
	proof := issue()
	clock.Add(300)
	c.call("devices/verify", proof, 403)
	old := issue()
	latest := issue()
	c.call("devices/verify", old, 403)
	c.call("devices/verify", latest, 200)
	c.call("changes", nil, 200)
	clock.Add(181 * 86400)
	c.call("changes", nil, 401)
	rotation := func() fields {
		return fields{"refreshToken": c.RefreshToken, "proof": c.sign("refresh\n" + hash([]byte(c.RefreshToken)))}
	}
	retry := func() fields {
		return fields{"refreshToken": c.RefreshToken, "recoveryProof": c.sign("ema-v3-recover\nrefresh\n" + hash([]byte(c.RefreshToken)))}
	}
	const path = "sessions/refresh"
	// Exactly one response must win even with simultaneous delivery.
	race := func(body fields) Session {
		type outcome struct {
			res *http.Response
			err error
		}
		ch := make(chan outcome, 2)
		for i := 0; i < 2; i++ {
			r := c.req(path, body)
			go func() { res, err := srv.Client().Do(r); ch <- outcome{res, err} }()
		}
		var winner Session
		var rejects int
		for i := 0; i < 2; i++ {
			o := <-ch
			check(t, o.err)
			defer o.res.Body.Close()
			switch o.res.StatusCode {
			case 200:
				check(t, json.NewDecoder(o.res.Body).Decode(&winner))
			case 401:
				rejects++
			default:
				t.Fatal(o.res.StatusCode)
			}
		}
		if rejects != 1 || winner.LearnerID != learner {
			t.Fatal("expected exactly one committed response")
		}
		return winner
	}
	stale.Session = race(rotation())
	var n int
	check(t, db.QueryRow("SELECT COUNT(*) FROM v3_nonces WHERE device=?", c.device).Scan(&n))
	if n != 0 {
		t.Fatal("retired token nonces still present")
	}
	c.call(path, fields{"refreshToken": c.RefreshToken, "recoveryProof": rotation()["proof"]}, 403)
	_, other, err := ed25519.GenerateKey(nil)
	check(t, err)
	stranger := client{key: other}
	c.call(path, fields{"refreshToken": c.RefreshToken, "recoveryProof": stranger.sign("ema-v3-recover\nrefresh\n" + hash([]byte(c.RefreshToken)))}, 403)
	c.Session = race(retry())
	stale.call("changes", nil, 401)
	c.call("changes", nil, 200)
	expired := retry()
	c.Session = parse[Session](t, c.call(path, rotation(), 200))
	clock.Add(300)
	c.call(path, expired, 401)
	revoked := retry()
	c.Session = parse[Session](t, c.call(path, rotation(), 200))
	check(t, RevokeDevice(t.Context(), db, learner, c.device))
	c.call(path, revoked, 401)
}
