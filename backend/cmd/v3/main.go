// Command v3 serves only the isolated learner API behind a host-local TLS proxy.
package main

import (
	"context"
	"crypto/ed25519"
	"crypto/tls"
	"database/sql"
	"encoding/base64"
	"encoding/json"
	"errors"
	"io"
	"log"
	"log/slog"
	"net"
	"net/http"
	"os"
	"os/signal"
	"runtime"
	"strings"
	"sync/atomic"
	"syscall"
	"time"

	"github.com/abdullahdawar/Education-Made-Assessable/backend/internal/v3"
	"github.com/go-sql-driver/mysql"
)

var invalid = errors.New("invalid V3 configuration")

type policy struct {
	TrustLocalProxy bool
	Origins         []string
	Limits          map[string]int
	MaxConcurrent   int
	Keys            map[string][]byte
	Active          map[string]v3.Approval
	Releases        []struct{ Manifest, Signature []byte }
}

func settings(get func(string) string) (*mysql.Config, v3.Config, error) {
	env := get("EMA_V3_ENV")
	var cfg v3.Config
	switch env {
	case "development", "test", "staging", "production":
	default:
		return nil, cfg, invalid
	}
	for _, name := range []string{"DB_ADDRESS", "DB_USER", "DB_PASSWORD", "CURSOR_KEY", "CERT", "TLS_KEY", "POLICY", "STORE"} {
		if strings.TrimSpace(get("EMA_V3_"+name)) == "" {
			return nil, cfg, invalid
		}
	}
	db := mysql.NewConfig()
	db.User = get("EMA_V3_DB_USER")
	db.Passwd = get("EMA_V3_DB_PASSWORD")
	db.Net = "tcp"
	db.Addr = get("EMA_V3_DB_ADDRESS")
	db.DBName = "ema_v3_" + env
	host, port, e := net.SplitHostPort(db.Addr)
	if e != nil || host == "" || port == "" || strings.EqualFold(db.User, "root") {
		return nil, cfg, invalid
	}
	db.TLS = &tls.Config{MinVersion: tls.VersionTLS12, ServerName: host}
	db.Timeout = 3 * time.Second
	db.ReadTimeout = 10 * time.Second
	db.WriteTimeout = 10 * time.Second
	db.Logger = quiet{}
	cfg.CursorKey, e = base64.RawURLEncoding.Strict().DecodeString(get("EMA_V3_CURSOR_KEY"))
	if e != nil || len(cfg.CursorKey) != 32 || strings.Count(string(cfg.CursorKey), string(cfg.CursorKey[:1])) == 32 || get("EMA_V3_CURSOR_KEY") == db.Passwd {
		return nil, cfg, invalid
	}
	f, e := os.Open(get("EMA_V3_POLICY"))
	if e != nil {
		return nil, cfg, invalid
	}
	defer f.Close()
	info, e := f.Stat()
	if e != nil || !info.Mode().IsRegular() || info.Size() > 64<<20 {
		return nil, cfg, invalid
	}
	dec := json.NewDecoder(f)
	dec.DisallowUnknownFields()
	var p policy
	if dec.Decode(&p) != nil || dec.Decode(new(any)) != io.EOF || len(p.Origins) == 0 || len(p.Keys) == 0 || len(p.Active) == 0 || len(p.Releases) == 0 {
		return nil, cfg, invalid
	}
	for id, k := range p.Keys {
		if id == "" || len(k) != ed25519.PublicKeySize {
			return nil, cfg, invalid
		}
	}
	cfg.TrustLocalProxy = p.TrustLocalProxy
	cfg.Limits = p.Limits
	cfg.MaxConcurrent = p.MaxConcurrent
	cfg.Origins = p.Origins
	cfg.ReleaseKey = func(id string) ed25519.PublicKey { return p.Keys[id] }
	cfg.Publishing = &v3.PublishingPolicy{Store: v3.DirectoryStore(get("EMA_V3_STORE")), Active: p.Active}
	for _, r := range p.Releases {
		cfg.Packages = append(cfg.Packages, v3.Package{Manifest: r.Manifest, Signature: r.Signature})
	}
	return db, cfg, nil
}

type quiet struct{}

func (quiet) Print(...any) { slog.Error("database driver failure") }

func ready(ctx context.Context, db *sql.DB) bool {
	ctx, cancel := context.WithTimeout(ctx, 2*time.Second)
	defer cancel()
	var n int
	return db.QueryRowContext(ctx, "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name IN ('v3_learners','v3_grants','v3_recovery','v3_events','v3_credit','v3_nonces','v3_devices','v3_invites','v3_practice')").Scan(&n) == nil && n == 9
}

// Keep concurrent readiness requests from competing with learner traffic
// for the entire SQL pool. Liveness does not depend on the database.
func serviceHandler(api http.Handler, probe func(context.Context) bool) http.Handler {
	mux := http.NewServeMux()
	mux.Handle("/", api)
	slot := make(chan struct{}, 1)
	mux.HandleFunc("GET /livez", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		w.WriteHeader(http.StatusNoContent)
	})
	mux.HandleFunc("GET /readyz", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		select {
		case slot <- struct{}{}:
			defer func() { <-slot }()
		default:
			w.WriteHeader(http.StatusServiceUnavailable)
			return
		}
		if !probe(r.Context()) {
			w.WriteHeader(http.StatusServiceUnavailable)
			return
		}
		w.WriteHeader(http.StatusNoContent)
	})
	return mux
}

func run(ctx context.Context) error {
	d, c, e := settings(os.Getenv)
	if e != nil {
		return e
	}
	connector, e := mysql.NewConnector(d)
	if e != nil {
		return e
	}
	db := sql.OpenDB(connector)
	defer db.Close()
	db.SetMaxOpenConns(24)
	db.SetMaxIdleConns(8)
	db.SetConnMaxLifetime(5 * time.Minute)
	db.SetConnMaxIdleTime(time.Minute)
	c.DB = db
	c.Logger = slog.Default()
	api, e := v3.NewHandler(c)
	if e != nil {
		return e
	}
	if !ready(ctx, db) {
		return errors.New("schema unavailable")
	}
	mux := serviceHandler(api, func(ctx context.Context) bool { return ready(ctx, db) })
	var connections atomic.Int64
	srv := &http.Server{Addr: "127.0.0.1:8393", Handler: mux, ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 15 * time.Second, WriteTimeout: 2 * time.Minute, IdleTimeout: 45 * time.Second, MaxHeaderBytes: 16384, TLSConfig: &tls.Config{MinVersion: tls.VersionTLS12}, ErrorLog: log.New(io.Discard, "", 0),
		ConnState: func(c net.Conn, state http.ConnState) {
			switch state {
			case http.StateNew:
				if connections.Add(1) > 256 {
					c.Close()
				}
			case http.StateHijacked, http.StateClosed:
				connections.Add(-1)
			}
		}}
	done := make(chan error, 1)
	go func() { done <- srv.ListenAndServeTLS(os.Getenv("EMA_V3_CERT"), os.Getenv("EMA_V3_TLS_KEY")) }()
	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()
	for {
		select {
		case e := <-done:
			return e
		case <-ticker.C:
			var mem runtime.MemStats
			runtime.ReadMemStats(&mem)
			stats := db.Stats()
			start := time.Now()
			ok := ready(ctx, db)
			slog.Info("health", "ready", ok, "probe_us", time.Since(start).Microseconds(), "heap_bytes", mem.HeapAlloc, "connections", connections.Load(), "db_in_use", stats.InUse, "db_waits", stats.WaitCount)
		case <-ctx.Done():
			stop, cancel := context.WithTimeout(context.Background(), 125*time.Second)
			defer cancel()
			return srv.Shutdown(stop)
		}
	}
}
func main() {
	slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stderr, nil)))
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if run(ctx) != nil {
		slog.Error("V3 service stopped with error")
		os.Exit(1)
	}
}
