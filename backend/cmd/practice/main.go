// Command practice serves a bounded snapshot of independently reviewed EMA3 through EMA6 files.
package main

import (
	"bytes"
	"crypto/ed25519"
	"crypto/sha256"
	"crypto/tls"
	"encoding/base64"
	"encoding/binary"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"regexp"
	"strings"
	"time"
	"unicode/utf8"
)

const prefix = "/practice/v1/"
const horizon = 180 * 86400

var invalid = errors.New("invalid practice release")
var hexDigest = regexp.MustCompile(`^[a-f0-9]{64}$`)
var mediaPath = regexp.MustCompile(`^([a-z0-9_-]+/)+[a-z0-9_-]+\.(grayz|mp3)$`)
var singleRange = regexp.MustCompile(`^bytes=([0-9]{1,9}-[0-9]{0,9}|-[0-9]{1,9})$`)

type entry struct {
	Course   string `json:"course"`
	Revision int    `json:"revision"`
	Bytes    int    `json:"bytes"`
	SHA      string `json:"sha256"`
	Manifest string `json:"manifestSha256"`
	Expires  int64  `json:"expires"`
}
type approval struct {
	entry
	Review string `json:"review"`
}
type policy struct {
	Origins  []string   `json:"origins"`
	Packages []approval `json:"packages"`
}
type file struct {
	ResourceID                                                                   string
	VoiceID                                                                      string `json:"voiceId"`
	Path, MIME, SHA256, Clearance, Binding, Unit, Page, Locale, Source, Original string
	Number, Count, Bytes                                                         int
	RightsExpiry                                                                 int64
}
type manifest struct {
	Schema, MinimumReader, Revision int
	Scope, KeyID, Course, Locale    string
	Units                           []struct {
		ID    string
		Forms []json.RawMessage
	}
	Files []json.RawMessage
}

func sum(b []byte) string { return fmt.Sprintf("%x", sha256.Sum256(b)) }
func decode(s string) []byte {
	b, e := base64.RawURLEncoding.Strict().DecodeString(s)
	if e != nil || base64.RawURLEncoding.EncodeToString(b) != s {
		return nil
	}
	return b
}

// Reject duplicate and case-conflicting keys before decoding into Go structs.
func strict(b []byte, v any) bool { return decodeFields(b, v, false) }
func decodeFields(b []byte, v any, study bool) bool {
	if !utf8.Valid(b) {
		return false
	}
	d := json.NewDecoder(bytes.NewReader(b))
	var walk func(int) bool
	walk = func(depth int) bool {
		if depth > 64 {
			return false
		}
		tok, e := d.Token()
		if e != nil {
			return false
		}
		delim, ok := tok.(json.Delim)
		if !ok {
			return true
		}
		seen := map[string]bool{}
		for d.More() {
			if delim == '{' {
				k, e := d.Token()
				name, ok := k.(string)
				if study && !studyKeys[name] {
					return false
				}
				name = strings.ToLower(name)
				if !ok || e != nil || seen[name] {
					return false
				}
				seen[name] = true
			}
			if !walk(depth + 1) {
				return false
			}
		}
		_, e = d.Token()
		return e == nil
	}
	if !walk(0) || len(bytes.Trim(b[d.InputOffset():], " \t\r\n")) != 0 {
		return false
	}
	d = json.NewDecoder(bytes.NewReader(b))
	d.DisallowUnknownFields()
	return d.Decode(v) == nil
}

func verify(data []byte, a entry, key ed25519.PublicKey, public6 bool) bool {
	if len(data) < 8 || len(data) != a.Bytes || sum(data) != a.SHA {
		return false
	}
	version := string(data[:4])
	if (version == "EMA6") != public6 {
		return false
	}
	study := version == "EMA5" || public6
	keyID, maxUnits := "pilot", 10
	if public6 {
		keyID, maxUnits = "public-practice-v6", 13
	}
	maxManifest, maxFiles := 262144, 193
	if study {
		if !public6 && a.Course != "g2-science" {
			return false
		}
		maxManifest, maxFiles = 393216, 385
	} else if version != "EMA3" && version != "EMA4" {
		return false
	}
	voicesEnabled := study || version == "EMA4"
	end := 8 + int(binary.BigEndian.Uint32(data[4:8]))
	if end < 8 || end > 6<<20 || end > len(data) {
		return false
	}
	var pack struct{ Manifest, Signature, Course string }
	if !decodeFields(data[8:end], &pack, study) || len(pack.Manifest) > maxManifest {
		return false
	}
	raw := decode(pack.Manifest)
	if sum(raw) != a.Manifest || !ed25519.Verify(key, raw, decode(pack.Signature)) {
		return false
	}
	var m manifest
	if !decodeFields(raw, &m, study) || m.Schema != 1 || m.MinimumReader != 1 || m.KeyID != keyID || m.Scope != "public-practice-media-v"+version[3:] || m.Course != a.Course || m.Revision != a.Revision || m.Locale == "" || len(m.Units) == 0 || len(m.Files) < 2 || len(m.Files) > maxFiles || study && len(m.Units) > maxUnits {
		return false
	}
	body := decode(pack.Course)
	var book struct {
		Mode, Course, Title string
		Revision            int
		Units               []json.RawMessage
	}
	if !decodeFields(body, &book, study) || study && book.Title == "" || book.Mode != "reader" || book.Course != a.Course || book.Revision != a.Revision || len(book.Units) != len(m.Units) {
		return false
	}
	units := map[string]readerUnit{}
	expected := resources{}
	courseDigest := sum(body)
	if len(body) > 4<<20 {
		return false
	}
	for i, u := range m.Units {
		var unit readerUnit
		if units[u.ID].ID != "" || u.ID == "" || u.Forms == nil || len(u.Forms) != 0 || json.Unmarshal(book.Units[i], &unit) != nil || unit.ID != u.ID {
			return false
		}
		if study {
			if !expected.declare(book.Units[i], courseDigest, a.Course) {
				return false
			}
		} else {
			var legacy map[string]json.RawMessage
			if json.Unmarshal(book.Units[i], &legacy) != nil || legacy["study"] != nil {
				return false
			}
		}
		units[u.ID] = unit
	}
	seen := map[string]bool{}
	size := len(body)
	voices := map[string]string{}
	notes := map[string]noteSet{}
	for i, descriptor := range m.Files {
		var f file
		var fields map[string]json.RawMessage
		if json.Unmarshal(descriptor, &fields) != nil || json.Unmarshal(descriptor, &f) != nil {
			return false
		}
		keys := "path bytes sha256 mime rightsExpiry"
		if i > 0 {
			keys += " binding clearance locale page source unit"
			if study && (f.Binding == "activity" || f.Binding == "worksheet") {
				keys = "binding bytes clearance mime original path resourceId rightsExpiry sha256 source unit"
				if f.Binding == "worksheet" {
					keys += " count locale number page"
				}
			} else if f.MIME == "audio/mpeg" {
				if voicesEnabled {
					keys += " voiceId"
				}
			} else {
				keys += " original number count"
			}
		}
		for _, k := range strings.Fields(keys) {
			v, ok := fields[k]
			if !ok || string(v) == "null" {
				return false
			}
			delete(fields, k)
		}
		if len(fields) != 0 {
			return false
		}

		if seen[f.Path] || f.Bytes <= 0 || f.RightsExpiry < a.Expires {
			return false
		}
		seen[f.Path] = true
		if i == 0 {
			if f.Path != "course.json" || f.MIME != "application/json" || f.Bytes != len(body) || len(body) > 4<<20 || sum(body) != f.SHA256 {
				return false
			}
			continue
		}
		if units[f.Unit].ID == "" || !hexDigest.MatchString(f.Source) || f.Clearance != "public-practice" || f.Bytes > 2<<20 || f.Bytes > len(data)-end || sum(data[end:end+f.Bytes]) != f.SHA256 {
			return false
		}
		if study && (f.Binding == "activity" || f.Binding == "worksheet") {
			if !expected.consume(f, data[end:end+f.Bytes]) {
				return false
			}
			end += f.Bytes
			size += f.Bytes
			continue
		}
		if !mediaPath.MatchString(f.Path) || (f.Locale != "en" && f.Locale != "ps" && f.Locale != "ur") {
			return false
		}
		switch f.MIME {
		case "audio/mpeg":
			path := "speech/" + f.Unit + "/" + f.Page + "/" + f.Locale
			if voicesEnabled {
				if !voiceAllowed(f.Locale, f.VoiceID) || !sourceMatches(units[f.Unit], f) || !validFrames(data[end:end+f.Bytes]) {
					return false
				}
				if old, ok := voices[f.SHA256]; ok && old != f.VoiceID {
					return false
				}
				voices[f.SHA256] = f.VoiceID
				path += "/" + f.VoiceID
			}
			if f.Binding != "lesson" || f.Path != path+".mp3" {
				return false
			}
		case gray:
			if study && !checkNote(notes, units[f.Unit], f, data[end:end+f.Bytes]) {
				return false
			}
			if f.Number < 1 || f.Number > f.Count || f.Count > 5 || f.Page != "" || !hexDigest.MatchString(f.Original) || f.Binding != "unit" || f.Path != fmt.Sprintf("notes/%s/%s/%d.grayz", f.Unit, f.Locale, f.Number) {
				return false
			}
		default:
			return false
		}
		end += f.Bytes
		size += f.Bytes
	}
	for _, group := range notes {
		if group.received != group.count {
			return false
		}
	}
	return len(expected) == 0 && end == len(data) && size <= 64<<20
}

type item struct {
	entry
	data snapshot
}
type service struct {
	disk    *os.File
	origins map[string]bool
	items   []item
	now     func() time.Time
}

func load(dir, pin string) (*service, error) { return loadCatalog(dir, pin, reviewable) }
func loadCatalog(dir, pin string, allowed func(string) bool) (*service, error) {
	return loadSnapshot(dir, pin, allowed, "")
}

// Public delivery requires an independently pinned exact release policy.
// Its digest is supplied by the supervisor, never read from the object store.
func configured(dir, legacyPin, publicPin, policyHash string) (*service, error) {
	if publicPin == "" && policyHash == "" {
		return load(dir, legacyPin)
	}
	if legacyPin != "" || !hexDigest.MatchString(policyHash) {
		return nil, invalid
	}
	return loadSnapshot(dir, publicPin, func(id string) bool {
		return reviewable(id) && id != "g1-mathematics"
	}, policyHash)
}
func loadSnapshot(dir, pin string, allowed func(string) bool, policyHash string) (*service, error) {
	public6 := policyHash != ""
	key := decode(pin)
	if len(key) != ed25519.PublicKeySize {
		return nil, invalid
	}
	root, e := os.OpenRoot(dir)
	if e != nil {
		return nil, invalid
	}
	defer root.Close()
	read := func(name string, limit int) []byte {
		info, e := root.Lstat(name)
		if e != nil || !info.Mode().IsRegular() || info.Size() > int64(limit) {
			return nil
		}
		f, e := root.Open(name)
		if e != nil {
			return nil
		}
		defer f.Close()
		actual, e := f.Stat()
		if e != nil || !os.SameFile(info, actual) {
			return nil
		}
		if actual.Size() != info.Size() {
			return nil
		}
		b := make([]byte, actual.Size())
		if _, e = io.ReadFull(f, b); e != nil {
			return nil
		}
		var extra [1]byte
		if _, e = f.Read(extra[:]); e != io.EOF {
			return nil
		}
		return b
	}
	var p policy
	policyBytes := read("policy.json", 64<<10)
	if public6 && sum(policyBytes) != policyHash {
		return nil, invalid
	}
	if !strict(policyBytes, &p) || public6 && len(p.Origins) == 0 || len(p.Packages) == 0 || len(p.Packages) > 39 {
		return nil, invalid
	}
	s := &service{origins: map[string]bool{}, now: time.Now}
	for _, o := range p.Origins {
		if o != "capacitor://localhost" && o != "https://localhost" {
			return nil, invalid
		}
		s.origins[o] = true
	}
	disk, e := os.CreateTemp("", "ema-practice-*")
	if e != nil {
		return nil, invalid
	}
	// Unlink before writing. No served pathname survives, including after a crash.
	if os.Remove(disk.Name()) != nil {
		disk.Close()
		return nil, invalid
	}
	s.disk = disk
	committed := false
	defer func() {
		if !committed {
			disk.Close()
		}
	}()
	var total int64
	seen := map[string]bool{}
	for _, a := range p.Packages {
		if !allowed(a.Course) || seen[a.Course] || a.Revision < 1 || strings.TrimSpace(a.Review) == "" || !hexDigest.MatchString(a.SHA) || !hexDigest.MatchString(a.Manifest) || a.Bytes < 8 || a.Bytes > 66<<20 || a.Expires <= time.Now().Unix()+horizon {
			return nil, invalid
		}
		seen[a.Course] = true
		total += int64(a.Bytes)
		if total > 3<<30 {
			return nil, invalid
		}
		data := read(a.SHA+".ema", a.Bytes)
		if !verify(data, a.entry, key, public6) {
			return nil, invalid
		}
		snap, err := freeze(disk, data)
		if err != nil {
			return nil, invalid
		}
		s.items = append(s.items, item{a.entry, snap})
	}
	if disk.Sync() != nil {
		return nil, invalid
	}
	committed = true
	return s, nil
}

// Keep error responses private even when ServeContent resets entity headers.
type privateWriter struct{ http.ResponseWriter }

func (w privateWriter) WriteHeader(code int) {
	if code >= 400 {
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Del("Content-Disposition")
		w.Header().Del("ETag")
	}
	w.ResponseWriter.WriteHeader(code)
}
func (s *service) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	h := w.Header()
	h.Set("Cache-Control", "no-store, no-transform")
	h.Set("X-Content-Type-Options", "nosniff")
	h.Set("Vary", "Origin")
	fail := func(code int) { w.WriteHeader(code) }
	if r.TLS == nil || r.ContentLength != 0 || len(r.TransferEncoding) > 0 || r.RequestURI != r.URL.Path || r.URL.IsAbs() || len(r.RequestURI) > 100 || r.Header.Values("Cookie") != nil || r.Header.Values("Authorization") != nil {
		fail(400)
		return
	}
	if o := r.Header.Values("Origin"); len(o) > 0 {
		if len(o) != 1 || !s.origins[o[0]] {
			fail(403)
			return
		}
		h.Set("Access-Control-Allow-Origin", o[0])
		h.Set("Access-Control-Expose-Headers", "ETag, Content-Range, Accept-Ranges, Content-Length, Retry-After")
	}
	if r.Method == "OPTIONS" {
		h.Set("Access-Control-Allow-Methods", "GET, HEAD")
		h.Set("Access-Control-Allow-Headers", "Range, If-Range, If-None-Match")
		fail(204)
		return
	}
	if r.Method != "GET" && r.Method != "HEAD" {
		h.Set("Allow", "GET, HEAD, OPTIONS")
		fail(405)
		return
	}
	catalog := []entry{}
	cutoff := s.now().Unix() + horizon
	for _, i := range s.items {
		if i.Expires <= cutoff {
			continue
		}
		catalog = append(catalog, i.entry)
		if r.URL.Path != prefix+i.Course+".ema" {
			continue
		}
		tag := "\"" + i.SHA + "\""
		if ranges := r.Header.Values("Range"); len(ranges) > 0 {
			if len(ranges) != 1 || !singleRange.MatchString(ranges[0]) || strings.TrimLeft(strings.TrimPrefix(ranges[0], "bytes=-"), "0") == "" {
				h.Set("Content-Range", fmt.Sprintf("bytes */%d", i.Bytes))
				fail(416)
				return
			}
			if match := r.Header.Values("If-Range"); len(match) > 0 && (len(match) != 1 || match[0] != tag) {
				r.Header.Del("Range")
			}
		}
		h.Set("ETag", tag)
		h.Set("Content-Type", "application/octet-stream")
		h.Set("Content-Disposition", `attachment; filename="`+i.Course+`.ema"`)
		reader := &checkedReader{snapshot: i.data}
		http.ServeContent(privateWriter{w}, r, "", time.Time{}, io.NewSectionReader(reader, 0, int64(i.Bytes)))
		if reader.failed {
			panic(http.ErrAbortHandler)
		}
		return
	}
	if r.URL.Path != prefix+"catalog" {
		fail(404)
		return
	}
	b, _ := json.Marshal(struct {
		Courses []entry `json:"courses"`
	}{catalog})
	h.Set("Content-Type", "application/json")
	h.Set("Content-Length", fmt.Sprint(len(b)))
	if r.Method == "GET" {
		w.Write(b)
	}
}
func (next *service) busy(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("Vary", "Origin")
	if o := r.Header.Values("Origin"); len(o) == 1 && next.origins[o[0]] {
		w.Header().Set("Access-Control-Allow-Origin", o[0])
		w.Header().Set("Access-Control-Expose-Headers", "Retry-After")
	}
	w.Header().Set("Retry-After", "5")
	w.WriteHeader(http.StatusTooManyRequests)
}
func bounded(next *service) http.Handler {
	slots := make(chan struct{}, 16)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		select {
		case slots <- struct{}{}:
			defer func() { <-slots }()
			next.ServeHTTP(w, r)
		default:
			next.busy(w, r)
		}
	})
}

func main() {
	s, e := configured(os.Getenv("EMA_PRACTICE_DIR"), os.Getenv("EMA_PRACTICE_PIN"), os.Getenv("EMA_PUBLIC6_PIN"), os.Getenv("EMA_PUBLIC6_POLICY_SHA256"))
	if e != nil {
		log.Fatal("practice release rejected")
	}
	srv := http.Server{Addr: "127.0.0.1:8494", Handler: bounded(s), MaxHeaderBytes: 8192, ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 10 * time.Second, WriteTimeout: 2 * time.Minute, IdleTimeout: 30 * time.Second, TLSConfig: &tls.Config{MinVersion: tls.VersionTLS12}, ErrorLog: log.New(io.Discard, "", 0)}
	if srv.ListenAndServeTLS(os.Getenv("EMA_PRACTICE_CERT"), os.Getenv("EMA_PRACTICE_TLS_KEY")) != nil {
		log.Fatal("practice listener stopped")
	}
}
