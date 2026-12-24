package v3

import (
	"bytes"
	"database/sql"
)

// Called in the device transaction. Keep one digest per device, never the
// resulting credentials. A newer rotation supersedes any previous right.
func (q *request) remember(device string, spent []byte, rotation bool, expires int64) error {
	if err := q.exec("DELETE FROM v3_recovery WHERE device=?", device); err != nil {
		return err
	}
	return q.exec("INSERT INTO v3_recovery(device,spent,rotation,expires) VALUES(?,?,?,?)", device, spent, rotation, min(q.now+300, expires))
}

// Recovery has a distinct signature domain. A normal refresh proof cannot
// be replayed as authorization to replace a lost response.
func (q *request) recoverSession(secret string, pendingKey []byte, proof string) (response, error) {
	rotation := pendingKey == nil
	purpose := "enroll"
	if rotation {
		purpose = "refresh"
	}
	spent := digest([]byte(secret))
	// The unlocked lookup is only a hint. Lock the device first, as in rotate,
	// then recheck the spent digest under lock to serialize concurrent retries.
	err := q.row("SELECT device FROM v3_recovery WHERE spent=? AND rotation=? AND expires>?", spent, rotation, q.now).Scan(&q.device)
	if err == sql.ErrNoRows {
		return nil, unauthorized
	}
	if err != nil {
		return nil, err
	}
	err = q.row("SELECT learner,pub FROM v3_devices WHERE id=? AND active=? AND revoked=0 AND refresh_until>? FOR UPDATE", q.device, rotation, q.now).Scan(&q.learner, &q.pub)
	if err == sql.ErrNoRows {
		return nil, unauthorized
	}
	if err != nil {
		return nil, err
	}
	if (!rotation && !bytes.Equal(q.pub, pendingKey)) || !signed(q.pub, "ema-v3-recover\n"+purpose+"\n"+hash([]byte(secret)), proof) {
		return nil, forbidden
	}
	q.now = max(q.now, q.Now().Unix())
	result, err := q.tx.ExecContext(q.Context(), "DELETE FROM v3_recovery WHERE device=? AND spent=? AND rotation=? AND expires>?", q.device, spent, rotation, q.now)
	if err != nil {
		return nil, err
	}
	n, err := result.RowsAffected()
	if err != nil {
		return nil, err
	}
	if n != 1 {
		return nil, unauthorized
	}
	return q.replaceTokens()
}
