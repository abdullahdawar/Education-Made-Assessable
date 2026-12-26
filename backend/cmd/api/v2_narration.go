package main

import (
	"context"
	"crypto/sha256"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net"
	"net/http"
	"os"
	"path"
	"regexp"
	"strconv"
	"strings"
)

type narrationSection struct {
	ID    string `json:"id"`
	Label v2Text `json:"label"`
	Body  v2Text `json:"body"`
}

func lessonID(lesson v2Lesson, index int) string {
	if lesson.ID != "" {
		return lesson.ID
	}
	return fmt.Sprintf("lesson-%d", index+1)
}

func narrationSections(lessons []v2Lesson) []narrationSection {
	sections := []narrationSection{}
	for i, lesson := range lessons {
		id := lessonID(lesson, i)
		if len(lesson.Sections) == 0 {
			sections = append(sections, narrationSection{id, lesson.Label, lesson.Body})
			continue
		}
		for _, section := range lesson.Sections {
			sections = append(sections, narrationSection{id + "/" + section.ID, section.Label, section.Body})
		}
	}
	return sections
}

func validateNarrationLessons(lessons []v2Lesson) error {
	seen := map[string]bool{}
	for i, lesson := range lessons {
		id := lessonID(lesson, i)
		if !v2Slug.MatchString(id) || seen[id] || !lesson.Label.valid() || (len(lesson.Sections) == 0 && !lesson.Body.valid()) {
			return errors.New("invalid or duplicate lesson")
		}
		seen[id] = true
		if len(lesson.Sections) > 0 && (lesson.Body.En != "" || lesson.Body.Ps != "" || lesson.Body.Ur != "" || lesson.Body.Ar != "") {
			return errors.New("structured lessons must put their text in sections")
		}
		for _, section := range lesson.Sections {
			key := id + "/" + section.ID
			if !v2Slug.MatchString(section.ID) || seen[key] || !section.Label.valid() || !section.Body.valid() {
				return errors.New("invalid or duplicate lesson section")
			}
			seen[key] = true
		}
	}
	return nil
}

func narrationHash(value string) string { return fmt.Sprintf("%x", sha256.Sum256([]byte(value))) }

func narrationSource(sections []narrationSection, key, language string) string {
	for _, section := range sections {
		if section.ID != key {
			continue
		}
		if language == "en" {
			return section.Body.En
		}
		if language == "ps" {
			return section.Body.Ps
		}
		if language == "ur" {
			return section.Body.Ur
		}
		if language == "ar" {
			return section.Body.Ar
		}
	}
	return ""
}

type narrationAsset struct {
	ID                               int64           `json:"id"`
	Section                          string          `json:"section"`
	Narrator                         string          `json:"narrator"`
	Label                            string          `json:"label"`
	Language                         string          `json:"language"`
	Duration                         float64         `json:"duration"`
	Experimental                     bool            `json:"experimental"`
	URL                              string          `json:"url"`
	WordTiming                       json.RawMessage `json:"wordTiming,omitempty"`
	sourceHash, assetPath, audioHash string
}

const narrationSelect = `SELECT a.id,a.section_id,n.id,n.label,n.language,a.duration,(a.status<>'published'),a.source_hash,a.path,a.audio_hash,c.subject,a.model_version,a.settings
 FROM v2_narration a JOIN v2_narrators n ON n.id=a.narrator_id AND n.config_hash=a.config_hash
 JOIN v2_units u ON u.id=a.unit_id JOIN v2_courses c ON c.id=u.course_id
 WHERE a.unit_id=? AND ((a.status='published' AND NOT n.experimental) OR (? AND a.status IN ('generated','under-review','approved','experimental')))`

func availableNarration(ctx context.Context, db *sql.DB, unit int64, content v2Content, experimental bool, id int64) ([]narrationAsset, error) {
	query := narrationSelect
	args := []any{unit, experimental}
	if id != 0 {
		query += " AND a.id=?"
		args = append(args, id)
	}
	rows, err := db.QueryContext(ctx, query+" ORDER BY a.id DESC", args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	tracks := []narrationAsset{}
	sections := narrationSections(content.Lessons)
	for rows.Next() {
		var a narrationAsset
		var subject, model string
		var settings []byte
		if err := rows.Scan(&a.ID, &a.Section, &a.Narrator, &a.Label, &a.Language, &a.Duration, &a.Experimental, &a.sourceHash, &a.assetPath, &a.audioHash, &subject, &model, &settings); err != nil {
			return nil, err
		}
		if !narrationAllowed(subject, a.Language) || narrationRejected(a.Narrator, model) {
			continue
		}
		source := narrationSource(sections, a.Section, a.Language)
		if strings.TrimSpace(source) == "" || narrationHash(source) != a.sourceHash {
			continue
		}
		var metadata struct {
			WordTiming struct {
				SourceHash string          `json:"sourceHash"`
				AudioHash  string          `json:"audioHash"`
				Cues       json.RawMessage `json:"cues"`
			} `json:"wordTiming"`
		}
		if json.Unmarshal(settings, &metadata) == nil && metadata.WordTiming.SourceHash == a.sourceHash && metadata.WordTiming.AudioHash == a.audioHash {
			a.WordTiming = metadata.WordTiming.Cues
		}
		a.URL = fmt.Sprintf("/api/v2/units/%d/narration/%d", unit, a.ID)
		tracks = append(tracks, a)
	}
	return tracks, rows.Err()
}

var narrationDigest = regexp.MustCompile(`^[0-9a-f]{64}$`)

func openNarration(assets *os.Root, name, digest string) (*os.File, error) {
	if assets == nil || !strings.HasPrefix(name, "audio/") || path.Clean(name) != name || path.Ext(name) != ".mp3" || strings.ContainsAny(name, "\\:") {
		return nil, errors.New("expected a relative audio MP3 path")
	}
	f, err := assets.Open(name)
	if err != nil {
		return nil, err
	}
	info, err := f.Stat()
	if err != nil || !info.Mode().IsRegular() || info.Size() < 32 || info.Size() > 32<<20 {
		f.Close()
		return nil, errors.New("invalid MP3 size")
	}
	hash := sha256.New()
	_, err = io.Copy(hash, f)
	if err != nil || fmt.Sprintf("%x", hash.Sum(nil)) != digest {
		f.Close()
		return nil, errors.New("audio checksum mismatch")
	}
	if _, err = f.Seek(0, io.SeekStart); err != nil {
		f.Close()
		return nil, err
	}
	var head [512]byte
	count, _ := f.ReadAt(head[:], 0)
	if http.DetectContentType(head[:count]) != "audio/mpeg" {
		f.Close()
		return nil, errors.New("invalid MP3 signature")
	}
	return f, nil
}

func serveNarration(w http.ResponseWriter, r *http.Request, db *sql.DB, assets *os.Root, unit int64, content v2Content, experimental bool) {
	id, err := strconv.ParseInt(r.PathValue("asset"), 10, 64)
	if err != nil || id < 1 {
		http.NotFound(w, r)
		return
	}
	tracks, err := availableNarration(r.Context(), db, unit, content, localNarrationReview(r, experimental), id)
	if err != nil {
		v2CurriculumFailure(w, r, err)
		return
	}
	if len(tracks) != 1 {
		http.NotFound(w, r)
		return
	}
	a := tracks[0]
	file, err := openNarration(assets, a.assetPath, a.audioHash)
	if err != nil {
		http.NotFound(w, r)
		return
	}
	defer file.Close()
	info, err := file.Stat()
	if err != nil {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Cache-Control", "private, no-store")
	w.Header().Set("Content-Type", "audio/mpeg")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	http.ServeContent(w, r, path.Base(a.assetPath), info.ModTime(), file)
}

func localNarrationReview(r *http.Request, enabled bool) bool {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	return enabled && err == nil && net.ParseIP(host).IsLoopback()
}

func unitNarration(w http.ResponseWriter, r *http.Request, db *sql.DB, unit int64, content v2Content, experimental bool) {
	tracks, err := availableNarration(r.Context(), db, unit, content, localNarrationReview(r, experimental), 0)
	if err != nil {
		log.Printf("narration unit %d: %v", unit, err)
		v2CurriculumFailure(w, r, err)
		return
	}
	w.Header().Set("Cache-Control", "private, no-store")
	writeJSON(w, http.StatusOK, tracks)
}

type narrationImport struct {
	Grade                                                                                                                    int
	Subject, Unit, Section, Narrator, Label, Language, SourceHash, ConfigHash, ModelVersion, DictionaryHash, Path, AudioHash string
	Experimental                                                                                                             bool
	Settings                                                                                                                 json.RawMessage
	Duration                                                                                                                 float64
	GenerationSeconds                                                                                                        float64
	Bytes                                                                                                                    int64
}

func importNarration(ctx context.Context, db *sql.DB, assets *os.Root, entries []narrationImport, validateOnly bool) error {
	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	configs := map[string]string{}
	for _, entry := range entries {
		if entry.Grade < 1 || entry.Grade > 6 || !v2Slug.MatchString(entry.Subject) || !v2Slug.MatchString(entry.Unit) ||
			!v2Slug.MatchString(entry.Narrator) || !narrationAllowed(entry.Subject, entry.Language) ||
			narrationRejected(entry.Narrator, entry.ModelVersion) ||
			strings.TrimSpace(entry.Label) == "" || len(entry.Label) > 100 || entry.Duration <= 0 || entry.Duration > 86400 || !json.Valid(entry.Settings) ||
			!narrationDigest.MatchString(entry.SourceHash) || !narrationDigest.MatchString(entry.ConfigHash) ||
			!narrationDigest.MatchString(entry.ModelVersion) || !narrationDigest.MatchString(entry.DictionaryHash) || !narrationDigest.MatchString(entry.AudioHash) {
			return fmt.Errorf("invalid narration metadata: %s/%s", entry.Unit, entry.Section)
		}
		if previous, ok := configs[entry.Narrator]; ok && previous != entry.ConfigHash {
			return fmt.Errorf("mixed configurations for narrator %s", entry.Narrator)
		}
		configs[entry.Narrator] = entry.ConfigHash
		var payload []byte
		var unit int64
		err = tx.QueryRowContext(ctx, `SELECT u.id,u.payload FROM v2_units u JOIN v2_courses c ON c.id=u.course_id
    WHERE c.grade=? AND c.subject=? AND u.slug=? AND u.state='published' FOR UPDATE`, entry.Grade, entry.Subject, entry.Unit).Scan(&unit, &payload)
		if err != nil {
			return err
		}
		var content v2Content
		if err = json.Unmarshal(payload, &content); err != nil {
			return err
		}
		source := narrationSource(narrationSections(content.Lessons), entry.Section, entry.Language)
		if strings.TrimSpace(source) == "" || narrationHash(source) != entry.SourceHash {
			return fmt.Errorf("current notes differ: %s/%s/%s", entry.Unit, entry.Section, entry.Language)
		}
		f, err := openNarration(assets, entry.Path, entry.AudioHash)
		if err != nil {
			return fmt.Errorf("%s: %w", entry.Path, err)
		}
		f.Close()
		if _, err = tx.ExecContext(ctx, `INSERT IGNORE INTO v2_narrators (id,language,label,config_hash,experimental) VALUES (?,?,?,?,?)`,
			entry.Narrator, entry.Language, entry.Label, entry.ConfigHash, entry.Experimental); err != nil {
			return err
		}
		var language, oldConfig string
		var experimental bool
		if err = tx.QueryRowContext(ctx, "SELECT language,experimental,config_hash FROM v2_narrators WHERE id=? FOR UPDATE", entry.Narrator).Scan(&language, &experimental, &oldConfig); err != nil {
			return err
		}
		if language != entry.Language || experimental != entry.Experimental {
			return errors.New("a profile language or experimental classification requires a new narrator ID")
		}
		if oldConfig != entry.ConfigHash {
			if _, err = tx.ExecContext(ctx, "UPDATE v2_narration SET status='stale' WHERE narrator_id=? AND config_hash<>?", entry.Narrator, entry.ConfigHash); err != nil {
				return err
			}
		}
		if _, err = tx.ExecContext(ctx, "UPDATE v2_narrators SET label=?,config_hash=? WHERE id=?", entry.Label, entry.ConfigHash, entry.Narrator); err != nil {
			return err
		}
		status := "generated"
		if experimental {
			status = "experimental"
		}
		if _, err = tx.ExecContext(ctx, `INSERT IGNORE INTO v2_narration
   (unit_id,section_id,narrator_id,source_hash,config_hash,model_version,dictionary_hash,settings,path,audio_hash,duration,status)
   VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`, unit, entry.Section, entry.Narrator, entry.SourceHash, entry.ConfigHash, entry.ModelVersion,
			entry.DictionaryHash, entry.Settings, entry.Path, entry.AudioHash, entry.Duration, status); err != nil {
			return err
		}
		var same int
		if err = tx.QueryRowContext(ctx, `SELECT COUNT(*) FROM v2_narration WHERE unit_id=? AND section_id=? AND narrator_id=?
   AND config_hash=? AND source_hash=? AND path=? AND audio_hash=? AND duration=?`, unit, entry.Section, entry.Narrator,
			entry.ConfigHash, entry.SourceHash, entry.Path, entry.AudioHash, entry.Duration).Scan(&same); err != nil {
			return err
		}
		if same != 1 {
			return errors.New("recording version already exists with different bytes; change the profile revision")
		}
	}
	if validateOnly {
		return nil
	}
	return tx.Commit()
}

func markStaleNarration(ctx context.Context, tx *sql.Tx, unit int64, content v2Content) error {
	rows, err := tx.QueryContext(ctx, `SELECT a.id,a.section_id,n.language,a.source_hash FROM v2_narration a
 JOIN v2_narrators n ON n.id=a.narrator_id WHERE a.unit_id=? AND a.status<>'stale'`, unit)
	if err != nil {
		return err
	}
	var ids []int64
	sections := narrationSections(content.Lessons)
	for rows.Next() {
		var id int64
		var section, language, hash string
		if err := rows.Scan(&id, &section, &language, &hash); err != nil {
			rows.Close()
			return err
		}
		if narrationHash(narrationSource(sections, section, language)) != hash {
			ids = append(ids, id)
		}
	}
	err = rows.Err()
	rows.Close()
	if err != nil {
		return err
	}
	for _, id := range ids {
		if _, err := tx.ExecContext(ctx, "UPDATE v2_narration SET status='stale' WHERE id=?", id); err != nil {
			return err
		}
	}
	return nil
}

func changeNarrationStatus(ctx context.Context, db *sql.DB, assets *os.Root, rawID, action, reviewer string) error {
	id, err := strconv.ParseInt(rawID, 10, 64)
	if err != nil || id < 1 {
		return errors.New("expected a recording ID")
	}
	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	var status, section, language, hash, config, current, location, digest, state string
	var narrator, model string
	var experimental bool
	var raw []byte
	if err := tx.QueryRowContext(ctx, `SELECT a.status,a.section_id,n.language,a.source_hash,a.config_hash,n.config_hash,
  a.path,a.audio_hash,n.experimental,u.payload,u.state,n.id,a.model_version FROM v2_narration a JOIN v2_narrators n ON n.id=a.narrator_id
  JOIN v2_units u ON u.id=a.unit_id WHERE a.id=? FOR UPDATE`, id).Scan(&status, &section, &language, &hash, &config, &current,
		&location, &digest, &experimental, &raw, &state, &narrator, &model); err != nil {
		return err
	}
	if narrationRejected(narrator, model) {
		return errors.New("recording voice has been rejected")
	}
	if experimental {
		return errors.New("experimental profiles are ineligible for approval and publication")
	}
	var content v2Content
	if err = json.Unmarshal(raw, &content); err != nil {
		return err
	}
	if config != current || narrationHash(narrationSource(narrationSections(content.Lessons), section, language)) != hash || state != "published" {
		return errors.New("recording source or profile is stale")
	}
	f, err := openNarration(assets, location, digest)
	if err != nil {
		return err
	}
	f.Close()
	next := ""
	switch action {
	case "review":
		if status == "generated" {
			next = "under-review"
		}
	case "approve":
		if status == "under-review" && strings.TrimSpace(reviewer) != "" && len(reviewer) <= 100 {
			next = "approved"
		}
	case "publish":
		if status == "approved" {
			next = "published"
		}
	}
	if next == "" {
		return fmt.Errorf("invalid transition %s from %s", action, status)
	}
	if next == "approved" {
		_, err = tx.ExecContext(ctx, "UPDATE v2_narration SET status=?,reviewer=? WHERE id=?", next, reviewer, id)
	} else {
		_, err = tx.ExecContext(ctx, "UPDATE v2_narration SET status=? WHERE id=?", next, id)
	}
	if err != nil {
		return err
	}
	return tx.Commit()
}

func narrationCommand(ctx context.Context, db *sql.DB, args []string) error {
	if db == nil || os.Getenv("DB_NAME") == "" || len(args) < 2 {
		return errors.New("configure an explicit database and narration command")
	}
	if args[0] == "export" && len(args) == 2 && args[1] == "published" {
		rows, err := db.QueryContext(ctx, `SELECT c.grade,c.subject,u.slug,u.position,u.payload FROM v2_units u
 JOIN v2_courses c ON c.id=u.course_id WHERE u.state='published' ORDER BY c.grade,c.subject,u.position`)
		if err != nil {
			return err
		}
		defer rows.Close()
		units := []v2UnitImport{}
		for rows.Next() {
			var row v2UnitImport
			var payload []byte
			if err := rows.Scan(&row.Grade, &row.Subject, &row.Slug, &row.Position, &payload); err != nil {
				return err
			}
			if err := json.Unmarshal(payload, &row.v2Content); err != nil {
				return err
			}
			row.State = "published"
			units = append(units, row)
		}
		if err := rows.Err(); err != nil {
			return err
		}
		return json.NewEncoder(os.Stdout).Encode(struct {
			Units []v2UnitImport `json:"units"`
		}{units})
	}
	if args[0] == "list" && len(args) == 2 && args[1] == "all" {
		rows, err := db.QueryContext(ctx, `SELECT a.id,c.grade,c.subject,u.slug,a.section_id,a.narrator_id,a.status
  FROM v2_narration a JOIN v2_units u ON u.id=a.unit_id JOIN v2_courses c ON c.id=u.course_id ORDER BY a.id`)
		if err != nil {
			return err
		}
		defer rows.Close()
		for rows.Next() {
			var id, grade int64
			var subject, unit, section, narrator, status string
			if err := rows.Scan(&id, &grade, &subject, &unit, &section, &narrator, &status); err != nil {
				return err
			}
			fmt.Printf("%d\t%d/%s/%s/%s\t%s\t%s\n", id, grade, subject, unit, section, narrator, status)
		}
		return rows.Err()
	}
	assets, err := os.OpenRoot(os.Getenv("EMA_ASSETS"))
	if err != nil {
		return err
	}
	defer assets.Close()
	switch args[0] {
	case "import", "validate":
		if len(args) != 2 {
			return errors.New("expected narration manifest path")
		}
		input, err := os.Open(args[1])
		if err != nil {
			return err
		}
		defer input.Close()
		var entries []narrationImport
		decoder := json.NewDecoder(io.LimitReader(input, 32<<20))
		decoder.DisallowUnknownFields()
		if err := decoder.Decode(&entries); err != nil {
			return err
		}
		if err := decoder.Decode(new(any)); err != io.EOF {
			return errors.New("expected one narration manifest")
		}
		if len(entries) == 0 {
			return errors.New("manifest requires a recording")
		}
		return importNarration(ctx, db, assets, entries, args[0] == "validate")
	case "review", "publish":
		if len(args) == 2 {
			return changeNarrationStatus(ctx, db, assets, args[1], args[0], "")
		}
	case "approve":
		if len(args) == 4 && args[3] == "verified-language-voice-pacing-and-rights" {
			return changeNarrationStatus(ctx, db, assets, args[1], args[0], args[2])
		}
	}
	return errors.New("usage: narration (import|validate) MANIFEST | list all | (review|publish) ID | approve ID REVIEWER verified-language-voice-pacing-and-rights")
}
