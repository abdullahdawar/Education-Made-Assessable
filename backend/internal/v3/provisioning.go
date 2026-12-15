package v3

import (
	"context"
	"crypto/rand"
	"database/sql"
	"errors"
	"io"
	"time"
)

type provisioner interface {
	ExecContext(context.Context, string, ...any) (sql.Result, error)
}

// IssueInvitation is for trusted educator workflows only. The caller must
// authorize access to the learner before calling and deliver the code privately.
func IssueInvitation(ctx context.Context, db *sql.DB, learner string, now time.Time, random io.Reader) (string, error) {
	return issueInvitation(ctx, db, learner, now, random)
}
func issueInvitation(ctx context.Context, db provisioner, learner string, now time.Time, random io.Reader) (string, error) {
	if !uuidPattern.MatchString(learner) {
		return "", errors.New("invalid learner")
	}
	if random == nil {
		random = rand.Reader
	}
	var secret [32]byte
	if _, err := io.ReadFull(random, secret[:]); err != nil {
		return "", err
	}
	code := b64.EncodeToString(secret[:])
	_, err := db.ExecContext(ctx, "INSERT INTO v3_invites(digest,learner,expires) VALUES(?,?,?)", digest([]byte(code)), learner, now.Add(15*time.Minute).Unix())
	if err != nil {
		return "", err
	}
	return code, nil
}

// RevokeDevice supports loss recovery from a trusted administrative workflow.
// The public HTTP endpoint allows self-revocation only.
func RevokeDevice(ctx context.Context, db *sql.DB, learner, device string) error {
	return revokeDevice(ctx, db, learner, device)
}
func revokeDevice(ctx context.Context, db provisioner, learner, device string) error {
	result, err := db.ExecContext(ctx, "UPDATE v3_devices SET revoked=1 WHERE learner=? AND id=?", learner, device)
	if err != nil {
		return err
	}
	n, err := result.RowsAffected()
	if err == nil && n == 0 {
		return sql.ErrNoRows
	}
	return err
}
