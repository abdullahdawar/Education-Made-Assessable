// Package v3 defines the offline boundary. It registers no classroom routes.
package v3

import (
	"context"
	"errors"
)

type Session struct {
	LearnerID    string `json:"learnerId"`
	AccessToken  string `json:"accessToken"`
	RefreshToken string `json:"refreshToken"`
}
type Identity interface {
	Enroll(ctx context.Context, enrollmentCode, publicKey string) (Session, error)
	Rotate(ctx context.Context, refreshToken, proof string) (Session, error)
	Register(ctx context.Context, learnerID, publicKey, platform string) (deviceID, challenge string, err error)
	Verify(ctx context.Context, deviceID, signature string) error
}

type Event struct {
	ID       string `json:"id"`
	Course   string `json:"course"`
	Revision int    `json:"revision"`
	Unit     string `json:"unit"`
	Form     string `json:"form"`
	Version  int    `json:"version"`
	Choice   string `json:"choice"`
}
type Receipt struct {
	ID     string `json:"id"`
	Status string `json:"status"`
	Score  *int   `json:"score,omitempty"`
}

// PracticeCatalog resolves only approved practice, including historical versions.
type PracticeCatalog interface {
	Resolve(ctx context.Context, course string, revision int, unit, form string, version int) (map[string]bool, error)
}

var errInvalidChoice = errors.New("invalid choice")

func Grade(ctx context.Context, catalog PracticeCatalog, e Event) (int, error) {
	choices, err := catalog.Resolve(ctx, e.Course, e.Revision, e.Unit, e.Form, e.Version)
	if err != nil {
		return 0, err
	}
	correct, ok := choices[e.Choice]
	if !ok || e.Choice == "" {
		return 0, errInvalidChoice
	}
	if correct {
		return 1, nil
	}
	return 0, nil
}

type Sync interface {
	// Commit must bind device to principal and atomically deduplicate, grade and record each event.
	Commit(ctx context.Context, learnerID, deviceID string, events []Event) ([]Receipt, error)
	Changes(ctx context.Context, learnerID, cursor string) (changes []Receipt, next string, more bool, err error)
}
type Distribution interface {
	Manifest(ctx context.Context, learnerID, course, baseDigest string) (payload, signature []byte, err error)
	ReadRange(ctx context.Context, learnerID, digest string, start, length int64) ([]byte, error)
}
