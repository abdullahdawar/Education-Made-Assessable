package v3

import (
	"crypto/rand"
	"errors"
	"net"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"sync"
	"time"
)

var defaults = map[string]int{
	"POST /api/v3/sessions": 60, "POST /api/v3/sessions/refresh": 120,
	"POST /api/v3/devices": 120, "POST /api/v3/devices/verify": 120, "POST /api/v3/devices/revoke": 60,
	"POST /api/v3/sync": 600, "GET /api/v3/changes": 600, "GET /api/v3/courses/{course}/manifest": 300, "GET /api/v3/blobs/{digest}": 1800,
}

type guard struct {
	sync.Mutex
	c      Config
	slots  chan struct{}
	minute int64
	counts map[string]int
}

func newGuard(c Config) (*guard, error) {
	if c.MaxConcurrent == 0 {
		c.MaxConcurrent = 64
	}
	if c.MaxConcurrent < 1 || c.MaxConcurrent > 1024 {
		return nil, errors.New("invalid concurrency")
	}
	for k, v := range c.Limits {
		if (defaults[k] == 0 && k != staffAction) || v < 1 || v > 100000 {
			return nil, errors.New("invalid rate policy")
		}
	}
	for _, o := range c.Origins {
		u, e := url.Parse(o)
		if e != nil || u.Hostname() == "" || u.User != nil || o != u.Scheme+"://"+u.Host || strings.Contains(o, "*") || !(u.Scheme == "https" || u.Host == "localhost" && (u.Scheme == "capacitor" || u.Scheme == "http")) {
			return nil, errors.New("invalid origin")
		}
	}
	return &guard{c: c, slots: make(chan struct{}, c.MaxConcurrent), counts: map[string]int{}}, nil
}
func peer(r *http.Request, proxy bool) string {
	host, _, _ := net.SplitHostPort(r.RemoteAddr)
	ip := net.ParseIP(host)
	if proxy {
		if !ip.IsLoopback() || len(r.Header.Values("X-Real-IP")) != 1 {
			return ""
		}
		ip = net.ParseIP(r.Header.Get("X-Real-IP"))
		if ip == nil {
			return ""
		}
	}
	if ip.To4() == nil {
		return ip.Mask(net.CIDRMask(64, 128)).String()
	}
	return ip.String()
}
func throttle(w http.ResponseWriter, seconds int) {
	w.Header().Set("Retry-After", strconv.Itoa(seconds))
	failure(w, problem(429))
}
func (g *guard) admit(w http.ResponseWriter, r *http.Request, subjects ...string) bool {
	now := g.c.Now().Unix()
	if g.allow(r.Pattern, now, subjects...) {
		return true
	}
	throttle(w, 60-int(now%60))
	return false
}
func (g *guard) allow(pattern string, now int64, subjects ...string) bool {
	limit := g.c.Limits[pattern]
	if limit == 0 {
		limit = defaults[pattern]
	}
	g.Lock()
	// Delayed requests from an older window must not reset the current counters.
	if now/60 > g.minute {
		g.minute = now / 60
		clear(g.counts)
	}
	for _, subject := range subjects {
		k := pattern + " " + subject
		n := limit
		if strings.HasPrefix(subject, "device:") {
			n = max(1, n/4)
		} else if strings.HasPrefix(subject, "learner:") {
			n = max(1, n/2)
		}
		if g.counts[k] >= n || len(g.counts) >= 65536 && g.counts[k] == 0 {
			g.Unlock()
			return false
		}
		g.counts[k]++
	}
	g.Unlock()
	return true
}
func validRequest(r *http.Request) bool {
	for _, key := range []string{"Authorization", "X-Nonce", "X-Proof", "Range"} {
		if len(r.Header.Values(key)) > 1 {
			return false
		}
	}
	values, err := url.ParseQuery(r.URL.RawQuery)
	if err != nil {
		return false
	}
	for k, v := range values {
		if len(v) != 1 || !(k == "after" && r.Pattern == "GET /api/v3/changes" || k == "base" && r.Pattern == "GET /api/v3/courses/{course}/manifest") {
			return false
		}
	}
	return true
}

type observed struct {
	http.ResponseWriter
	status, bytes int
}

func (o *observed) WriteHeader(n int) {
	if o.status == 0 {
		o.status = n
		o.ResponseWriter.WriteHeader(n)
	}
}
func (o *observed) Write(b []byte) (int, error) {
	if o.status == 0 {
		o.WriteHeader(200)
	}
	n, e := o.ResponseWriter.Write(b)
	o.bytes += n
	return n, e
}
func (g *guard) protect(next http.Handler) http.Handler {
	return http.HandlerFunc(func(out http.ResponseWriter, r *http.Request) {
		start := time.Now()
		w := &observed{ResponseWriter: out}
		id := rand.Text()
		h := w.Header()
		h.Set("X-Request-ID", id)
		h.Set("Cache-Control", "private, no-store")
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("Referrer-Policy", "no-referrer")
		if g.c.Logger != nil {
			defer func() {
				route := r.Pattern
				if defaults[route] == 0 {
					route = "other"
				}
				g.c.Logger.Info("request", "id", id, "route", route, "status", w.status, "elapsed_us", time.Since(start).Microseconds(), "bytes", w.bytes)
			}()
		}
		if r.TLS == nil {
			failure(w, forbidden)
			return
		}
		h.Set("Strict-Transport-Security", "max-age=31536000")
		h.Add("Vary", "Origin")
		if len(r.Header.Values("Origin")) > 0 {
			origin := r.Header.Get("Origin")
			// Embedded TLS pilots serve their UI on the same loopback listener.
			// Match the actual socket as well as Host. Never derive a public allowlist from Host.
			local, _ := r.Context().Value(http.LocalAddrContextKey).(*net.TCPAddr)
			ok := len(g.c.Origins) == 0 && local != nil && local.IP.IsLoopback() && r.Host == local.String() && origin == "https://"+r.Host
			for _, v := range g.c.Origins {
				if v == origin {
					ok = true
				}
			}
			if !ok || len(r.Header.Values("Origin")) != 1 {
				failure(w, forbidden)
				return
			}
			h.Set("Access-Control-Allow-Origin", origin)
			h.Set("Access-Control-Expose-Headers", "Retry-After, X-Request-ID, ETag, X-Full-Digest, X-Manifest-Signature, Content-Range, Accept-Ranges")
			if r.Method == "OPTIONS" {
				h.Set("Access-Control-Allow-Methods", "GET, POST")
				h.Set("Access-Control-Allow-Headers", "Authorization, Content-Type, X-Nonce, X-Proof, Range, If-None-Match, If-Range")
				w.WriteHeader(204)
				return
			}
		}
		select {
		case g.slots <- struct{}{}:
			defer func() { <-g.slots }()
		default:
			throttle(w, 1)
			return
		}
		next.ServeHTTP(w, r)
	})
}
