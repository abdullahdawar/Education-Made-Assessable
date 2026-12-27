package main

import (
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
)

func TestVoicePolicy(t *testing.T) {
	for _, locale := range []string{"en", "ps", "ur"} {
		for _, id := range []string{"bella", "adam", "omnivoice-peshawari", "Bella", "qa-one", "qa-two", "", "device"} {
			want := map[string]string{"bella": "en", "adam": "en", "omnivoice-peshawari": "ps"}[id] == locale
			if voiceAllowed(locale, id) != want {
				t.Fatal(locale, id)
			}
		}
	}
}

// Invoked only by the isolated interoperability runner in a fresh test process.
func TestVoiceFixtureServer(t *testing.T) {
	if os.Getenv("EMA_TEST_VOICE_FIXTURE") != "1" {
		t.Skip()
	}
	dir, pin := os.Getenv("EMA_PRACTICE_DIR"), os.Getenv("EMA_PRACTICE_PIN")
	if _, e := load(dir, pin); e == nil {
		t.Fatal("standard service admitted QA voices")
	}
	voiceAllowed = func(locale, id string) bool { return locale == "en" && (id == "qa-one" || id == "qa-two") }
	cases, e := os.ReadDir(filepath.Join(dir, "negative"))
	if e != nil || len(cases) < 10 {
		t.Fatal("missing cases")
	}
	for _, c := range cases {
		if _, e := load(filepath.Join(dir, "negative", c.Name()), pin); e == nil {
			t.Fatal("admitted", c.Name())
		}
	}
	t.Log("rejected signed negative fixtures", len(cases))
	main()
}

func TestBusyOrigins(t *testing.T) {
	s := &service{origins: map[string]bool{"capacitor://localhost": true}}
	for _, o := range []string{"capacitor://localhost", "https://bad.invalid", ""} {
		r := httptest.NewRequest("GET", "/", nil)
		r.Header.Set("Origin", o)
		rec := httptest.NewRecorder()
		s.busy(rec, r)
		if rec.Code != 429 || rec.Header().Get("Retry-After") != "5" || (rec.Header().Get("Access-Control-Allow-Origin") != "") != (o == "capacitor://localhost") {
			t.Fatal(o)
		}
	}
}
