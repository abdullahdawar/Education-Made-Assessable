package v3

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/binary"
	"encoding/hex"
	"encoding/json"
	"io"
	"net/http"
	"os"
	"strings"
	"time"
	"unicode/utf8"
)

// PublishingPolicy comes from a trusted control plane independent of the
// signed package. Active pins exactly one full manifest per active course.
type PublishingPolicy struct {
	Store  BlobStore
	Active map[string]Approval
}

type Approval struct {
	FullDigest         string
	Revision           int
	ReviewID           string
	RightsID           string
	PublicPracticeOnly bool
	// Path to approved source recording digest. No transcoding is accepted.
	AudioSources  map[string]string
	ReviewedFiles map[string]string
}

// Pin resolves a digest to an immutable object version. Every open must
// return a new seekable reader over exactly that same version.
type BlobStore interface {
	Pin(digest string) (OpenBlob, error)
}
type OpenBlob func(context.Context) (io.ReadSeekCloser, error)

// DirectoryStore must point at an immutable, read-only snapshot.
type DirectoryStore string

func (d DirectoryStore) Pin(id string) (OpenBlob, error) {
	if !hexDigest.MatchString(id) {
		return nil, invalidPackage
	}
	root, err := os.OpenRoot(string(d))
	if err != nil {
		return nil, err
	}
	defer root.Close()
	info, err := root.Lstat(id)
	if err != nil || !info.Mode().IsRegular() {
		return nil, invalidPackage
	}
	return func(ctx context.Context) (io.ReadSeekCloser, error) {
		if err := ctx.Err(); err != nil {
			return nil, err
		}
		r, err := os.OpenRoot(string(d))
		if err != nil {
			return nil, err
		}
		defer r.Close()
		current, err := r.Lstat(id)
		if err != nil || !os.SameFile(info, current) {
			return nil, invalidPackage
		}
		f, err := r.Open(id)
		if err != nil {
			return nil, err
		}
		actual, err := f.Stat()
		if err != nil || !os.SameFile(info, actual) || info.Size() != actual.Size() || !info.ModTime().Equal(actual.ModTime()) {
			f.Close()
			return nil, invalidPackage
		}
		return f, nil
	}, nil
}

type memoryBlob struct{ *bytes.Reader }

func (memoryBlob) Close() error { return nil }

func (s *server) source(p Package, f File) (OpenBlob, error) {
	if !hexDigest.MatchString(f.SHA256) || f.Bytes <= 0 || f.Bytes > 64<<20 {
		return nil, invalidPackage
	}
	if s.Publishing != nil {
		if s.Publishing.Store == nil || len(p.Blobs) != 0 {
			return nil, invalidPackage
		}
		return s.Publishing.Store.Pin(f.SHA256)
	}
	if int64(len(p.Blobs[f.SHA256])) != f.Bytes {
		return nil, invalidPackage
	}
	data := bytes.Clone(p.Blobs[f.SHA256])
	return func(context.Context) (io.ReadSeekCloser, error) { return memoryBlob{bytes.NewReader(data)}, nil }, nil
}

func verifyAsset(open OpenBlob, f File, a Approval) error {
	if open == nil {
		return invalidPackage
	}
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	src, err := open(ctx)
	if err != nil {
		return invalidPackage
	}
	defer src.Close()
	h := sha256.New()
	stream := io.TeeReader(io.LimitReader(src, f.Bytes+1), h)
	head, err := io.ReadAll(io.LimitReader(stream, 512))
	if err != nil {
		return invalidPackage
	}
	switch f.MIME {
	case "application/json":
		if f.Bytes > 4<<20 {
			return invalidPackage
		}
		data, err := io.ReadAll(io.MultiReader(bytes.NewReader(head), stream))
		if err != nil || !utf8.Valid(data) || !json.Valid(data) {
			return invalidPackage
		}
	case "text/plain", "image/png", "image/jpeg":
		if strings.SplitN(http.DetectContentType(head), ";", 2)[0] != f.MIME {
			return invalidPackage
		}
	case "application/pdf", "image/svg+xml":
		if a.ReviewedFiles[f.Path] != f.SHA256 || f.Bytes > 4<<20 {
			return invalidPackage
		}
		raw, err := io.ReadAll(io.MultiReader(bytes.NewReader(head), stream))
		if err != nil || !safeDocument(f, raw) {
			return invalidPackage
		}
	case "audio/wav":
		if a.AudioSources[f.Path] != f.SHA256 || !strings.HasSuffix(f.Path, ".wav") || !pcmWave(head, f.Bytes) {
			return invalidPackage
		}
	default:
		return invalidPackage
	}
	if _, err := io.Copy(io.Discard, stream); err != nil {
		return invalidPackage
	}
	size, err := src.Seek(0, io.SeekCurrent)
	if err != nil || size != f.Bytes || hex.EncodeToString(h.Sum(nil)) != f.SHA256 {
		return invalidPackage
	}
	return nil
}

// Only canonical PCM16 mono with no ancillary chunks or trailing metadata.
func pcmWave(b []byte, size int64) bool {
	if len(b) < 44 || size <= 44 || size > 16<<20 || size%2 != 0 {
		return false
	}
	u16, u32 := binary.LittleEndian.Uint16, binary.LittleEndian.Uint32
	rate := u32(b[24:])
	return string(b[:4]) == "RIFF" && u32(b[4:]) == uint32(size-8) && string(b[8:16]) == "WAVEfmt " &&
		u32(b[16:]) == 16 && u16(b[20:]) == 1 && u16(b[22:]) == 1 && (rate == 16000 || rate == 24000 || rate == 48000) &&
		u32(b[28:]) == 2*rate && u16(b[32:]) == 2 && u16(b[34:]) == 16 && string(b[36:40]) == "data" && u32(b[40:]) == uint32(size-44)
}
