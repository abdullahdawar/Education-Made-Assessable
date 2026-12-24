package integration

import (
	"crypto/ed25519"
	"database/sql"
	"encoding/json"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"testing"
	"time"

	v3 "github.com/abdullahdawar/Education-Made-Assessable/backend/internal/v3"
)

// Private loopback test fixture only. Generate from the explicit public
// projection in a new directory. Never sign arbitrary files from a previous run.
func readers(t *testing.T, out, learner string, db *sql.DB, clock func() time.Time, cursor []byte, key ed25519.PrivateKey) http.Handler {
	t.Helper()
	check := func(err error) {
		t.Helper()
		if err != nil {
			t.Fatal(err)
		}
	}
	directory, err := os.MkdirTemp(out, "projection-")
	check(err)
	t.Cleanup(func() { os.RemoveAll(directory) })
	cmd := exec.Command("python3", "../../mobile/tools/convert.py", "3", filepath.Base(directory))
	if result, err := cmd.CombinedOutput(); err != nil {
		t.Fatalf("convert: %s %v", result, err)
	}
	return signedReaders(t, directory, learner, db, clock, cursor, key, 3, []string{"g1-mathematics", "g1-english", "g3-mathematics", "g2-urdu", "g4-computer-science"})
}

func signedReaders(t *testing.T, directory, learner string, db *sql.DB, clock func() time.Time, cursor []byte, key ed25519.PrivateKey, revision int, courses []string) http.Handler {
	check := func(err error) {
		t.Helper()
		if err != nil {
			t.Fatal(err)
		}
	}
	var packages []v3.Package
	for _, course := range courses {
		data, err := os.ReadFile(filepath.Join(directory, course+".json"))
		check(err)
		if revision == 4 {
			var obj map[string]any
			check(json.Unmarshal(data, &obj))
			obj["revision"] = revision
			data = marshal(obj)
		}
		var book struct {
			Course, Mode string
			Revision     int
			Units        []struct{ ID string }
		}
		check(json.Unmarshal(data, &book))
		if book.Mode != "reader" || book.Course != course || book.Revision != revision {
			t.Fatal(course)
		}
		if revision == 3 && course != "g1-mathematics" {
			_, err = db.Exec("INSERT INTO v3_grants VALUES(?,?)", learner, course)
			check(err)
		}
		m := v3.Manifest{Schema: 1, Course: course, Revision: revision, Locale: "mul", MinimumReader: 1, KeyID: "pilot"}
		for _, u := range book.Units {
			m.Units = append(m.Units, v3.Unit{ID: u.ID, Forms: []v3.Form{}})
		}
		m.Files = []v3.File{{Path: "course.json", Bytes: int64(len(data)), SHA256: sha(data), MIME: "application/json", RightsExpiry: clock().Unix() + 500*86400}}
		raw := marshal(m)
		packages = append(packages, v3.Package{Manifest: raw, Signature: ed25519.Sign(key, raw), Blobs: map[string][]byte{sha(data): data}})
	}
	handler, err := v3.NewHandler(v3.Config{DB: db, Now: clock, Packages: packages, CursorKey: cursor, ReleaseKey: func(id string) ed25519.PublicKey {
		if id == "pilot" {
			return key.Public().(ed25519.PublicKey)
		}
		return nil
	}})
	check(err)
	return handler
}
