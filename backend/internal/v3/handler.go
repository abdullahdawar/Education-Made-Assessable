package v3

import (
	"bytes"
	"context"
	"crypto/ed25519"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"strings"
	"time"
	"unicode/utf8"
)

type Config struct {
	TrustLocalProxy bool
	Publishing      *PublishingPolicy
	Limits          map[string]int
	MaxConcurrent   int
	Origins         []string
	Logger          *slog.Logger

	DB         *sql.DB
	Now        func() time.Time
	Random     io.Reader
	CursorKey  []byte
	ReleaseKey func(string) ed25519.PublicKey
	Packages   []Package
}

type server struct {
	Config
	guard   *guard
	catalog map[string]*release
}

type request struct {
	*server
	*http.Request
	duplicates, conflicts int
	tx                    *sql.Tx
	body                  []byte
	now                   int64
	device, learner       string
	pub                   []byte
}

type response func(http.ResponseWriter)
type endpoint func(*request) (response, error)
type problem int

func (p problem) Error() string { return http.StatusText(int(p)) }

const (
	bad          problem = 400
	unauthorized problem = 401
	forbidden    problem = 403
	missing      problem = 404
	conflict     problem = 409
)

func failure(w http.ResponseWriter, err error) {
	code := 503
	var p problem
	if errors.As(err, &p) {
		code = int(p)
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(code)
	json.NewEncoder(w).Encode(map[string]any{"code": strings.ToLower(strings.ReplaceAll(http.StatusText(code), " ", "_")), "retryable": code >= 500 || code == 429})
}

func reply(value any) (response, error) {
	return func(w http.ResponseWriter) {
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(value)
	}, nil
}

func digest(data []byte) []byte { d := sha256.Sum256(data); return d[:] }
func hash(data []byte) string   { return hex.EncodeToString(digest(data)) }

var b64 = base64.RawURLEncoding.Strict()

func decode64(s string, n int) []byte {
	b, e := b64.DecodeString(s)
	if e != nil || len(b) != n || b64.EncodeToString(b) != s {
		return nil
	}
	return b
}

func (s *server) random(n int) ([]byte, error) {
	b := make([]byte, n)
	_, err := io.ReadFull(s.Random, b)
	return b, err
}

func (s *server) uuid() (string, error) {
	b, err := s.random(16)
	if err != nil {
		return "", err
	}
	b[6] = b[6]&15 | 64
	b[8] = b[8]&63 | 128
	return fmt.Sprintf("%x-%x-%x-%x-%x", b[:4], b[4:6], b[6:8], b[8:10], b[10:]), nil
}

// Reject duplicate keys (including case aliases), nulls and trailing documents.
func strict(raw []byte, out any) error {
	if !utf8.Valid(raw) {
		return bad
	}
	dec := json.NewDecoder(bytes.NewReader(raw))
	var walk func(int) bool
	walk = func(depth int) bool {
		if depth > 16 {
			return false
		}
		t, e := dec.Token()
		if e != nil || t == nil {
			return false
		}
		if t != json.Delim('{') && t != json.Delim('[') {
			return true
		}
		seen := map[string]bool{}
		for dec.More() {
			if t == json.Delim('{') {
				k, e := dec.Token()
				if e != nil {
					return false
				}
				key, ok := k.(string)
				key = strings.ToLower(key)
				if !ok || seen[key] {
					return false
				}
				seen[key] = true
			}
			if !walk(depth + 1) {
				return false
			}
		}
		_, e = dec.Token()
		return e == nil
	}
	if !walk(0) {
		return bad
	}
	if _, e := dec.Token(); e != io.EOF {
		return bad
	}
	dec = json.NewDecoder(bytes.NewReader(raw))
	dec.DisallowUnknownFields()
	if dec.Decode(out) != nil {
		return bad
	}
	return nil
}

func NewHandler(c Config) (http.Handler, error) {
	if c.DB == nil || len(c.CursorKey) < 32 {
		return nil, errors.New("database and cursor key required")
	}
	if c.Now == nil {
		c.Now = time.Now
	}
	if c.Random == nil {
		c.Random = rand.Reader
	}
	s := &server{Config: c, catalog: map[string]*release{}}
	g, err := newGuard(c)
	if err != nil {
		return nil, err
	}
	s.guard = g
	if err := s.load(); err != nil {
		if c.Logger != nil {
			c.Logger.Error("package verification failed")
		}
		return nil, err
	}
	mux := http.NewServeMux()
	for pattern, fn := range map[string]endpoint{
		"POST /api/v3/sessions": enroll, "POST /api/v3/sessions/refresh": rotate,
		"POST /api/v3/devices": register, "POST /api/v3/devices/verify": verify,
		"POST /api/v3/devices/revoke": revoke, "POST /api/v3/sync": ingest,
		"GET /api/v3/changes": changes, "GET /api/v3/courses/{course}/manifest": manifest, "GET /api/v3/blobs/{digest}": blob,
	} {
		mux.HandleFunc(pattern, s.wrap(fn))
	}
	return g.protect(mux), nil
}

func (s *server) wrap(fn endpoint) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		network := peer(r, s.TrustLocalProxy)
		if network == "" {
			failure(w, forbidden)
			return
		}
		if !s.guard.admit(w, r, "ip:"+network) {
			return
		}
		if !validRequest(r) {
			failure(w, bad)
			return
		}
		body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 256<<10))
		if err != nil {
			failure(w, problem(413))
			return
		}
		ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
		defer cancel()
		start := time.Now()
		tx, err := s.DB.BeginTx(ctx, &sql.TxOptions{Isolation: sql.LevelReadCommitted})
		if err != nil {
			failure(w, err)
			return
		}
		defer tx.Rollback()
		q := &request{server: s, Request: r.WithContext(ctx), tx: tx, body: body, now: s.Now().Unix()}
		switch r.Pattern {
		case "POST /api/v3/sessions", "POST /api/v3/sessions/refresh":
		case "POST /api/v3/devices", "POST /api/v3/devices/verify":
			err = q.authorize(false)
		default:
			err = q.authorize(true)
		}
		if err != nil {
			failure(w, err)
			return
		}
		if q.device != "" && !s.guard.admit(w, r, "device:"+q.device, "learner:"+q.learner) {
			return
		}
		send, err := fn(q)
		if err == nil && q.device != "" && (r.Pattern == "POST /api/v3/sessions" || r.Pattern == "POST /api/v3/sessions/refresh") && !s.guard.admit(w, r, "device:"+q.device, "learner:"+q.learner) {
			return
		}
		if err == nil {
			err = tx.Commit()
		}
		if s.Logger != nil {
			s.Logger.Info("transaction", "id", w.Header().Get("X-Request-ID"), "elapsed_us", time.Since(start).Microseconds(), "committed", err == nil)
		}
		if err != nil {
			failure(w, err)
			return
		}
		if s.Logger != nil && r.Pattern == "POST /api/v3/sync" {
			s.Logger.Info("receipts", "id", w.Header().Get("X-Request-ID"), "duplicates", q.duplicates, "conflicts", q.conflicts)
		}
		send(w)
	}
}

func (q *request) row(query string, args ...any) *sql.Row {
	return q.tx.QueryRowContext(q.Context(), query, args...)
}

func (q *request) exec(query string, args ...any) error {
	_, err := q.tx.ExecContext(q.Context(), query, args...)
	return err
}
