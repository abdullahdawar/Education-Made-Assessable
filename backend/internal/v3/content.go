package v3

import (
	"bytes"
	"crypto/ed25519"
	"errors"
	"io"
	"io/fs"
	"net/http"
	"reflect"
	"regexp"
	"strconv"
	"strings"
	"time"
	"unicode"
)

// Package is provided by a trusted release loader. Only detached signatures
// and approved public practice assets enter the serving process.
type Package struct {
	Manifest, Signature []byte
	Blobs               map[string][]byte
}

type File struct {
	Path         string `json:"path"`
	Bytes        int64  `json:"bytes"`
	SHA256       string `json:"sha256"`
	MIME         string `json:"mime"`
	RightsExpiry int64  `json:"rightsExpiry"`
}

type Form struct {
	ID      string `json:"id"`
	Version int    `json:"version"`
}

type Unit struct {
	ID    string `json:"id"`
	Forms []Form `json:"forms"`
}

type Manifest struct {
	Schema        int    `json:"schema"`
	Course        string `json:"course"`
	Revision      int    `json:"revision"`
	Locale        string `json:"locale"`
	MinimumReader int    `json:"minimumReader"`
	KeyID         string `json:"keyId"`
	Units         []Unit `json:"units"`
	Files         []File `json:"files"`
	BaseDigest    string `json:"baseDigest,omitempty"`
}

type release struct {
	rightsUntil int64
	assets      map[string]OpenBlob
	full        Package
	meta        Manifest
	delta       map[string]Package
}

var hexDigest = regexp.MustCompile("^[0-9a-f]{64}$")
var invalidPackage = errors.New("invalid release package")

const horizon = 180 * 86400

func (s *server) load() error {
	for _, p := range s.Packages {
		var m Manifest
		if s.ReleaseKey == nil || len(p.Manifest) > 4<<20 || strict(p.Manifest, &m) != nil {
			return invalidPackage
		}
		key := s.ReleaseKey(m.KeyID)
		if !validDeviceKey(key) || !ed25519.Verify(key, p.Manifest, p.Signature) || m.Schema != 1 || m.Revision < 1 || m.MinimumReader < 1 || m.Locale == "" || m.KeyID == "" || !slug.MatchString(m.Course) || len(m.Files) == 0 || len(m.Units) == 0 {
			return invalidPackage
		}
		r := s.catalog[m.Course]
		if r == nil {
			r = &release{delta: map[string]Package{}}
			s.catalog[m.Course] = r
		}
		copyPkg := Package{Manifest: bytes.Clone(p.Manifest), Signature: bytes.Clone(p.Signature)}
		if m.BaseDigest != "" {
			if !hexDigest.MatchString(m.BaseDigest) || r.delta[m.BaseDigest].Manifest != nil || len(p.Blobs) > 0 {
				return invalidPackage
			}
			r.delta[m.BaseDigest] = copyPkg
			continue
		}
		if r.full.Manifest != nil {
			return invalidPackage
		}
		var approval Approval
		if s.Publishing != nil {
			approval = s.Publishing.Active[m.Course]
			if approval.FullDigest != hash(p.Manifest) || approval.Revision != m.Revision || !approval.PublicPracticeOnly || strings.TrimSpace(approval.ReviewID) == "" || strings.TrimSpace(approval.RightsID) == "" {
				return invalidPackage
			}
		}
		r.assets = map[string]OpenBlob{}
		r.rightsUntil = m.Files[0].RightsExpiry
		seen := map[string]bool{}
		for _, u := range m.Units {
			if !slug.MatchString(u.ID) || seen[u.ID] {
				return invalidPackage
			}
			seen[u.ID] = true
			forms := map[string]bool{}
			for _, f := range u.Forms {
				if !slug.MatchString(f.ID) || forms[f.ID] || f.Version <= 0 {
					return invalidPackage
				}
				forms[f.ID] = true
			}
		}
		paths := map[string]bool{}
		for _, f := range m.Files {
			if len(f.Path) > 512 || strings.IndexFunc(f.Path, unicode.IsControl) >= 0 || !fs.ValidPath(f.Path) || f.Path == "." || strings.ContainsAny(f.Path, "\\:%\x00") || paths[strings.ToLower(f.Path)] || f.RightsExpiry < s.Now().Unix()+horizon {
				return invalidPackage
			}
			paths[strings.ToLower(f.Path)] = true
			r.rightsUntil = min(r.rightsUntil, f.RightsExpiry)
			open, err := s.source(p, f)
			if err != nil || verifyAsset(open, f, approval) != nil {
				return invalidPackage
			}
			r.assets[f.SHA256] = open
		}
		if s.Publishing == nil && len(r.assets) != len(p.Blobs) {
			return invalidPackage
		}
		r.full = copyPkg
		r.meta = m
	}
	s.Packages = nil
	if s.Publishing != nil && len(s.Publishing.Active) != len(s.catalog) {
		return invalidPackage
	}
	for _, r := range s.catalog {
		if r.full.Manifest == nil {
			return invalidPackage
		}
		for _, p := range r.delta {
			var d Manifest
			if strict(p.Manifest, &d) != nil || d.BaseDigest == hash(r.full.Manifest) {
				return invalidPackage
			}
			d.BaseDigest = ""
			if !reflect.DeepEqual(d, r.meta) {
				return invalidPackage
			}
		}
	}
	return nil
}

func (r *release) valid(now int64) bool {
	return r.rightsUntil >= now+horizon
}

func manifest(q *request) (response, error) {
	course := q.PathValue("course")
	if err := q.entitled(course); err != nil {
		return nil, err
	}
	r := q.catalog[course]
	if r == nil || !r.valid(q.now) {
		return nil, missing
	}
	p := r.full
	if delta, ok := r.delta[q.URL.Query().Get("base")]; ok {
		p = delta
	}
	return func(w http.ResponseWriter) {
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("X-Manifest-Signature", b64.EncodeToString(p.Signature))
		w.Header().Set("X-Full-Digest", hash(r.full.Manifest))
		serve(q, w, p.Manifest)
	}, nil
}

func blob(q *request) (response, error) {
	id := q.PathValue("digest")
	if !hexDigest.MatchString(id) {
		return nil, missing
	}
	for course, r := range q.catalog {
		open, ok := r.assets[id]
		if !ok || !r.valid(q.now) {
			continue
		}
		if err := q.entitled(course); err == forbidden {
			continue
		} else if err != nil {
			return nil, err
		}
		return func(w http.ResponseWriter) {
			src, err := open(q.Context())
			if err != nil {
				failure(w, err)
				return
			}
			defer src.Close()
			w.Header().Set("Content-Type", "application/octet-stream")
			w.Header().Set("Content-Disposition", "attachment")
			w.Header().Set("Content-Security-Policy", "sandbox")
			serveReader(q, w, id, src)
		}, nil
	}
	return nil, missing
}

func serve(q *request, w http.ResponseWriter, data []byte) {
	serveReader(q, w, hash(data), bytes.NewReader(data))
}

func serveReader(q *request, w http.ResponseWriter, id string, src io.ReadSeeker) {
	ranges := q.Header.Values("Range")
	if len(ranges) > 1 || (len(ranges) == 1 && (len(ranges[0]) > 512 || strings.Count(ranges[0], ",") >= 8)) {
		size, err := src.Seek(0, io.SeekEnd)
		if err != nil {
			failure(w, err)
			return
		}
		w.Header().Set("Content-Range", "bytes */"+strconv.FormatInt(size, 10))
		w.WriteHeader(http.StatusRequestedRangeNotSatisfiable)
		return
	}
	w.Header().Set("ETag", `"`+id+`"`)
	http.ServeContent(w, q.Request, "", time.Time{}, src)
}
