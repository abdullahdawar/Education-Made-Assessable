package main

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/cookiejar"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestNarrationSharedSectionIDsAndExactSource(t *testing.T) {
	lesson := v2Lesson{ID: "topic", Label: v2Text{En: "Topic"}, Sections: []v2LessonSection{
		{ID: "example", Label: v2Text{En: "Example"}, Body: v2Text{En: "First\n\nSecond", Ps: "لومړی"}},
	}}
	if err := validateNarrationLessons([]v2Lesson{lesson}); err != nil {
		t.Fatal(err)
	}
	sections := narrationSections([]v2Lesson{lesson})
	if got := narrationSource(sections, "topic/example", "en"); got != "First\n\nSecond" {
		t.Fatal(got)
	}
	if narrationSource(sections, "topic/example", "ps") != "لومړی" || narrationSource(sections, "topic/example", "ur") != "" {
		t.Fatal("language source incorrectly selected")
	}
	lesson.Sections = append(lesson.Sections, lesson.Sections[0])
	if validateNarrationLessons([]v2Lesson{lesson}) == nil {
		t.Fatal("accepted duplicate section")
	}
}

func TestNarrationDisposableMySQL(t *testing.T) {
	if os.Getenv("EMA_V2_DISPOSABLE_TEST") != "1" || os.Getenv("DB_NAME") != "ema_v2_test" {
		t.Skip("requires disposable ema_v2_test database")
	}
	ctx := context.Background()
	db, err := openDatabase()
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	if err = migrateV2(ctx, db); err != nil {
		t.Fatal(err)
	}
	storage := t.TempDir()
	if err = os.Mkdir(filepath.Join(storage, "audio"), 0700); err != nil {
		t.Fatal(err)
	}
	// The signature fixture tests the protected transport; full decode is exercised by the generator.
	audio := []byte("ID3" + strings.Repeat("a", 80))
	const location = "audio/demo.mp3"
	if err = os.WriteFile(filepath.Join(storage, location), audio, 0600); err != nil {
		t.Fatal(err)
	}
	root, err := os.OpenRoot(storage)
	if err != nil {
		t.Fatal(err)
	}
	defer root.Close()
	copy := v2Text{En: "Original text", Ps: "اصلي متن"}
	content := v2Content{Label: copy, Description: copy, Lessons: []v2Lesson{{Label: copy, Body: copy}}}
	units := []v2UnitImport{
		{Grade: 6, Subject: "pakistan-studies", Slug: "narration-test-first", Position: 1, State: "published", v2Content: content},
		{Grade: 6, Subject: "pakistan-studies", Slug: "narration-test-second", Position: 2, State: "published", v2Content: content},
	}
	if err = importV2Bundle(ctx, db, units, root, false); err != nil {
		t.Fatal(err)
	}
	var first, second int64
	if err = db.QueryRowContext(ctx, "SELECT MIN(id),MAX(id) FROM v2_units WHERE slug LIKE 'narration-test-%'").Scan(&first, &second); err != nil {
		t.Fatal(err)
	}
	hash := narrationHash("configuration")
	entries := []narrationImport{}
	for _, unit := range units {
		for _, language := range []string{"en", "ps"} {
			entries = append(entries, narrationImport{Grade: 6, Subject: "pakistan-studies", Unit: unit.Slug, Section: "lesson-1",
				Narrator: "test-" + language, Label: "Test", Language: language, SourceHash: narrationHash(narrationSource(narrationSections(content.Lessons), "lesson-1", language)),
				ConfigHash: hash, ModelVersion: hash, DictionaryHash: hash, Path: location, AudioHash: narrationHash(string(audio)),
				Experimental: language == "ps", Settings: json.RawMessage(`{}`), Duration: 1})
		}
	}
	if err = importNarration(ctx, db, root, entries, false); err != nil {
		t.Fatal(err)
	}
	if err = importNarration(ctx, db, root, entries, false); err != nil {
		t.Fatal(err)
	}
	var en, ps, locked int64
	for i, destination := range []*int64{&en, &ps, &locked} {
		unit := first
		if i == 2 {
			unit = second
		}
		lang := []string{"en", "ps", "en"}[i]
		if err = db.QueryRowContext(ctx, "SELECT id FROM v2_narration WHERE unit_id=? AND narrator_id=?", unit, "test-"+lang).Scan(destination); err != nil {
			t.Fatal(err)
		}
	}
	transition := func(id int64, action string) error {
		return changeNarrationStatus(ctx, db, root, fmt.Sprint(id), action, "Fixture reviewer")
	}
	if transition(ps, "review") == nil || transition(en, "publish") == nil {
		t.Fatal("publication gate bypass")
	}
	for _, id := range []int64{en, locked} {
		for _, action := range []string{"review", "approve", "publish"} {
			if err = transition(id, action); err != nil {
				t.Fatal(err)
			}
		}
	}
	t.Setenv("EMA_EXPERIMENTAL_NARRATION", "0")
	public := httptest.NewServer(newPlatformMux(db, root))
	defer public.Close()
	t.Setenv("EMA_EXPERIMENTAL_NARRATION", "1")
	review := httptest.NewServer(newPlatformMux(db, root))
	defer review.Close()
	get := func(server *httptest.Server, unit, id int64, rangeHeader string, want int) {
		t.Helper()
		jar, _ := cookiejar.New(nil)
		client := http.Client{Jar: jar}
		req, err := http.NewRequest("GET", fmt.Sprintf("%s/api/v2/units/%d/narration/%d", server.URL, unit, id), nil)
		if err != nil {
			t.Fatal(err)
		}
		if rangeHeader != "" {
			req.Header.Set("Range", rangeHeader)
		}
		res, err := client.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		defer res.Body.Close()
		if res.StatusCode != want {
			t.Fatalf("asset %d status %d, want %d", id, res.StatusCode, want)
		}
	}
	get(public, first, en, "bytes=5-25", 206)
	get(public, first, ps, "", 404)
	get(review, first, ps, "bytes=5-25", 206)
	get(review, second, locked, "", 403)
	rejected := entries[1]
	rejected.Narrator = rejectedNarration.Narrators[0]
	if err = importNarration(ctx, db, root, []narrationImport{rejected}, false); err == nil {
		t.Fatal("rejected narrator could be reimported")
	}
	rejected.Narrator = "renamed-pashto"
	rejected.ModelVersion = rejectedNarration.ModelVersions[0]
	if err = importNarration(ctx, db, root, []narrationImport{rejected}, false); err == nil {
		t.Fatal("rejected model could be reimported under another narrator ID")
	}
	// Simulate an existing row created before rejection, including an alias.
	if _, err = db.ExecContext(ctx, "UPDATE v2_narration SET model_version=? WHERE id=?", rejected.ModelVersion, ps); err != nil {
		t.Fatal(err)
	}
	get(review, first, ps, "", 404)
	tracks, err := availableNarration(ctx, db, first, content, true, 0)
	if err != nil || len(tracks) != 1 || tracks[0].ID != en {
		t.Fatalf("retired model appeared in review catalogue: %v, %v", tracks, err)
	}
	if _, err = db.ExecContext(ctx, "UPDATE v2_narration SET model_version=? WHERE id=?", hash, ps); err != nil {
		t.Fatal(err)
	}
	if err = os.WriteFile(filepath.Join(storage, location), []byte("corrupted"), 0600); err != nil {
		t.Fatal(err)
	}
	get(public, first, en, "", 404)
	if err = os.WriteFile(filepath.Join(storage, location), audio, 0600); err != nil {
		t.Fatal(err)
	}
	units[0].Lessons[0].Body.En = "Edited content"
	if err = importV2Bundle(ctx, db, units[:1], root, false); err != nil {
		t.Fatal(err)
	}
	get(public, first, en, "", 404)
	get(review, first, ps, "", 200)
	var status string
	if err = db.QueryRowContext(ctx, "SELECT status FROM v2_narration WHERE id=?", en).Scan(&status); err != nil || status != "stale" {
		t.Fatalf("status %s: %v", status, err)
	}
	entries[2].ConfigHash = narrationHash("updated model config")
	if err = importNarration(ctx, db, root, entries[2:3], false); err != nil {
		t.Fatal(err)
	}
	if err = db.QueryRowContext(ctx, "SELECT status FROM v2_narration WHERE id=?", locked).Scan(&status); err != nil || status != "stale" {
		t.Fatalf("superseded config status %s: %v", status, err)
	}
}

func TestNarrationPolicyAndSeparateSource(t *testing.T) {
	for subject, langs := range map[string][]string{
		"mathematics": {"en", "ps"}, "english": {"en"}, "science": {"en", "ps"}, "urdu": {"ur"},
		"pakistan-studies": {"en", "ps"}, "islamiyat": {"en", "ps"}, "computer-science": {"en", "ps"},
	} {
		if len(narrationPolicy[subject]) != len(langs) {
			t.Fatalf("wrong language count for %s", subject)
		}
		for _, lang := range langs {
			if !narrationAllowed(subject, lang) {
				t.Fatalf("%s is missing %s", subject, lang)
			}
		}
	}
	if narrationAllowed("english", "ps") || narrationAllowed("urdu", "en") || narrationAllowed("urdu", "ps") {
		t.Fatal("language excluded by subject policy")
	}
	source := []narrationSection{{ID: "topic", Body: v2Text{En: "Instruction", Ur: "اردو", Ar: "عربي"}}}
	if narrationSource(source, "topic", "ur") != "اردو" || narrationSource(source, "topic", "ar") != "عربي" || narrationSource(source, "topic", "ps") != "" {
		t.Fatal("narration locale fell back to a written presentation")
	}
}
