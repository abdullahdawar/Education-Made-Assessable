package v3

import (
	"bytes"
	"crypto/ed25519"
	"database/sql"
	"strings"

	"filippo.io/edwards25519"
	"github.com/go-sql-driver/mysql"
)

func (q *request) tokens() (Session, error) {
	a, err := q.random(32)
	if err != nil {
		return Session{}, err
	}
	b, err := q.random(32)
	if err != nil {
		return Session{}, err
	}
	return Session{q.learner, b64.EncodeToString(a), b64.EncodeToString(b)}, nil
}

// A row lock can outlive the credential. Never authorize using only
// the timestamp captured before waiting for the lock.
func (q *request) liveUntil(expiry int64) bool {
	q.now = max(q.now, q.Now().Unix())
	return q.now < expiry
}

func enroll(q *request) (response, error) {
	var in struct{ EnrollmentCode, DevicePublicKey, RecoveryProof string }
	if strict(q.body, &in) != nil || len(in.EnrollmentCode) < 16 {
		return nil, bad
	}
	pub := decode64(in.DevicePublicKey, 32)
	if pub == nil {
		return nil, bad
	}
	h := digest([]byte(in.EnrollmentCode))
	if in.RecoveryProof != "" {
		return q.recoverSession(in.EnrollmentCode, pub, in.RecoveryProof)
	}
	var expires int64
	err := q.row("SELECT learner,expires FROM v3_invites WHERE digest=? AND consumed=0 AND expires>? FOR UPDATE", h, q.now).Scan(&q.learner, &expires)
	if err == sql.ErrNoRows {
		return nil, unauthorized
	}
	if err != nil {
		return nil, err
	}
	if !q.liveUntil(expires) {
		return nil, unauthorized
	}
	if !validDeviceKey(pub) {
		return nil, bad
	}
	if err = q.exec("UPDATE v3_invites SET consumed=1 WHERE digest=?", h); err != nil {
		return nil, err
	}
	id, err := q.uuid()
	if err != nil {
		return nil, err
	}
	t, err := q.tokens()
	if err != nil {
		return nil, err
	}
	err = q.exec("INSERT INTO v3_devices(id,learner,pub,access_hash,refresh_hash,access_until,refresh_until) VALUES (?,?,?,?,?,?,?)", id, q.learner, pub, digest([]byte(t.AccessToken)), digest([]byte(t.RefreshToken)), q.now+900, q.now+365*86400)
	if err != nil {
		return nil, err
	}
	q.device = id
	if err = q.remember(id, h, false, expires); err != nil {
		return nil, err
	}
	return reply(t)
}

// Check imported and previously enrolled keys too. Reject non-canonical
// encodings and points whose entire order divides the cofactor.
func validDeviceKey(pub []byte) bool {
	p, err := new(edwards25519.Point).SetBytes(pub)
	return err == nil && bytes.Equal(p.Bytes(), pub) && new(edwards25519.Point).MultByCofactor(p).Equal(edwards25519.NewIdentityPoint()) == 0
}

func signed(pub []byte, msg, sig string) bool {
	return validDeviceKey(pub) && ed25519.Verify(pub, []byte(msg), decode64(sig, 64))
}

func (q *request) authorize(active bool) error {
	auth := q.Header.Get("Authorization")
	token, ok := strings.CutPrefix(auth, "Bearer ")
	if !ok || decode64(token, 32) == nil {
		return unauthorized
	}
	var verified bool
	var expires int64
	err := q.row("SELECT id,learner,pub,active,access_until FROM v3_devices WHERE access_hash=? AND access_until>? AND revoked=0 FOR UPDATE", digest([]byte(token)), q.now).Scan(&q.device, &q.learner, &q.pub, &verified, &expires)
	if err == sql.ErrNoRows {
		return unauthorized
	}
	if err != nil {
		return err
	}
	if !q.liveUntil(expires) {
		return unauthorized
	}
	if verified != active {
		return forbidden
	}
	if !active {
		return nil
	}
	nonce := q.Header.Get("X-Nonce")
	msg := strings.Join([]string{"ema-v3", q.Method, q.URL.RequestURI(), hash([]byte(token)), nonce, hash(q.body)}, "\n")
	if decode64(nonce, 32) == nil || !signed(q.pub, msg, q.Header.Get("X-Proof")) {
		return forbidden
	}
	err = q.exec("INSERT INTO v3_nonces(device,nonce) VALUES (?,?)", q.device, decode64(nonce, 32))
	if e, ok := err.(*mysql.MySQLError); ok && e.Number == 1062 {
		return conflict
	}
	return err
}

func register(q *request) (response, error) {
	var in struct{ PublicKey, Platform string }
	if strict(q.body, &in) != nil || in.Platform == "" || len(in.Platform) > 20 {
		return nil, bad
	}
	if !bytes.Equal(q.pub, decode64(in.PublicKey, 32)) {
		return nil, forbidden
	}
	raw, err := q.random(32)
	if err != nil {
		return nil, err
	}
	challenge := b64.EncodeToString(raw)
	if err = q.exec("UPDATE v3_devices SET platform=?,challenge=?,challenge_until=? WHERE id=?", in.Platform, challenge, q.now+300, q.device); err != nil {
		return nil, err
	}
	return reply(map[string]string{"deviceId": q.device, "challenge": challenge})
}

func verify(q *request) (response, error) {
	var in struct{ DeviceID, Signature string }
	if strict(q.body, &in) != nil {
		return nil, bad
	}
	if in.DeviceID != q.device {
		return nil, forbidden
	}
	var challenge string
	var expires int64
	err := q.row("SELECT challenge,challenge_until FROM v3_devices WHERE id=? AND challenge_until>?", q.device, q.now).Scan(&challenge, &expires)
	if err == sql.ErrNoRows {
		return nil, forbidden
	}
	if err != nil {
		return nil, err
	}
	if !q.liveUntil(expires) || !signed(q.pub, "verify\n"+q.device+"\n"+challenge, in.Signature) {
		return nil, forbidden
	}
	if err = q.exec("UPDATE v3_devices SET active=1,challenge=NULL,challenge_until=NULL WHERE id=?", q.device); err != nil {
		return nil, err
	}
	if err = q.exec("DELETE FROM v3_recovery WHERE device=?", q.device); err != nil {
		return nil, err
	}
	return reply(map[string]bool{"verified": true})
}

func rotate(q *request) (response, error) {
	var in struct{ RefreshToken, Proof, RecoveryProof string }
	if strict(q.body, &in) != nil || decode64(in.RefreshToken, 32) == nil {
		return nil, bad
	}
	if in.RecoveryProof != "" {
		if in.Proof != "" {
			return nil, bad
		}
		return q.recoverSession(in.RefreshToken, nil, in.RecoveryProof)
	}
	var expires int64
	spent := digest([]byte(in.RefreshToken))
	err := q.row("SELECT id,learner,pub,refresh_until FROM v3_devices WHERE refresh_hash=? AND active=1 AND revoked=0 AND refresh_until>? FOR UPDATE", spent, q.now).Scan(&q.device, &q.learner, &q.pub, &expires)
	if err == sql.ErrNoRows {
		return nil, unauthorized
	}
	if err != nil {
		return nil, err
	}
	if !q.liveUntil(expires) {
		return nil, unauthorized
	}
	if !signed(q.pub, "refresh\n"+hash([]byte(in.RefreshToken)), in.Proof) {
		return nil, forbidden
	}
	if err = q.remember(q.device, spent, true, expires); err != nil {
		return nil, err
	}
	return q.replaceTokens()
}

func (q *request) replaceTokens() (response, error) {
	t, err := q.tokens()
	if err != nil {
		return nil, err
	}
	// Active proofs bind the old token hash. Device row lock excludes concurrent authorization.
	if err = q.exec("DELETE FROM v3_nonces WHERE device=?", q.device); err != nil {
		return nil, err
	}
	if err = q.exec("UPDATE v3_devices SET challenge=NULL,challenge_until=NULL,access_hash=?,refresh_hash=?,access_until=?,refresh_until=? WHERE id=?", digest([]byte(t.AccessToken)), digest([]byte(t.RefreshToken)), q.now+900, q.now+365*86400, q.device); err != nil {
		return nil, err
	}
	return reply(t)
}

func revoke(q *request) (response, error) {
	var in struct{ DeviceID string }
	if strict(q.body, &in) != nil {
		return nil, bad
	}
	if in.DeviceID != q.device {
		return nil, forbidden
	}
	if err := q.exec("UPDATE v3_devices SET revoked=1 WHERE id=?", q.device); err != nil {
		return nil, err
	}
	return reply(map[string]bool{"revoked": true})
}
