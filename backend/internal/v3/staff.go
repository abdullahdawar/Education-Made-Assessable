package v3

import (
	"context"
	"crypto/rand"
	"database/sql"
	"errors"
	"time"
)

// StaffService is for a separately authenticated operator process only.
// Principal comes from its verified identity, never the learner HTTP body.
// One shared service per process. No platform-wide override is available.
type StaffService struct {
	db      *sql.DB
	limiter *guard
}

func NewStaffService(db *sql.DB, perMinute int) (*StaffService, error) {
	if db == nil || perMinute < 1 || perMinute > 120 {
		return nil, errors.New("invalid staff policy")
	}
	g, e := newGuard(Config{Now: time.Now, Limits: map[string]int{staffAction: perMinute}})
	return &StaffService{db, g}, e
}

const staffAction = "staff provisioning"

func (s *StaffService) provision(ctx context.Context, principal [16]byte, learner, device string) (string, error) {
	if principal == [16]byte{} || !uuidPattern.MatchString(learner) {
		return "", forbidden
	}
	if !s.limiter.allow(staffAction, time.Now().Unix(), string(principal[:])) {
		return "", problem(429)
	}
	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	tx, e := s.db.BeginTx(ctx, &sql.TxOptions{Isolation: sql.LevelReadCommitted})
	if e != nil {
		return "", e
	}
	defer tx.Rollback()
	var role string
	e = tx.QueryRowContext(ctx, `SELECT s.authority FROM v3_staff s JOIN v3_membership m ON m.institution=s.institution
 WHERE s.principal=? AND m.learner=? FOR SHARE`, principal[:], learner).Scan(&role)
	if e == sql.ErrNoRows {
		return "", forbidden
	}
	if e != nil {
		return "", e
	}
	switch role {
	case "educator":
		if device != "" {
			return "", forbidden
		}
		var marker int
		e = tx.QueryRowContext(ctx, "SELECT 1 FROM v3_assignments WHERE principal=? AND learner=? FOR SHARE", principal[:], learner).Scan(&marker)
		if e == sql.ErrNoRows {
			return "", forbidden
		}
		if e != nil {
			return "", e
		}
	case "institution_admin":
	default:
		return "", forbidden
	}
	var code string
	if device == "" {
		code, e = issueInvitation(ctx, tx, learner, time.Now(), rand.Reader)
	} else {
		e = revokeDevice(ctx, tx, learner, device)
	}
	if e != nil {
		return "", e
	}
	if e = tx.Commit(); e != nil {
		return "", e
	}
	return code, nil
}
func (s *StaffService) Invite(ctx context.Context, principal [16]byte, learner string) (string, error) {
	return s.provision(ctx, principal, learner, "")
}
func (s *StaffService) Revoke(ctx context.Context, principal [16]byte, learner, device string) error {
	if !uuidPattern.MatchString(device) {
		return bad
	}
	_, e := s.provision(ctx, principal, learner, device)
	return e
}
