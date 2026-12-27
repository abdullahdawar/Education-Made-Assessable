package main

import (
	"regexp"
)

// Only a test binary overrides the speaker set. No runtime configuration.
var voiceAllowed = func(locale, id string) bool {
	return locale == "en" && (id == "bella" || id == "adam") || locale == "ps" && id == "omnivoice-peshawari"
}
var slug = regexp.MustCompile(`^[a-z0-9_-]+$`)

type readerUnit struct {
	ID    string
	Pages []struct {
		ID           string
		Body, Hashes map[string]string
	}
}

func sourceMatches(u readerUnit, f file) bool {
	if !slug.MatchString(f.Unit) || !slug.MatchString(f.Page) {
		return false
	}
	found := false
	for _, p := range u.Pages {
		if p.ID == f.Page {
			text := p.Body[f.Locale]
			if found || text == "" || sum([]byte(text)) != f.Source || p.Hashes[f.Locale] != f.Source {
				return false
			}
			found = true
		}
	}
	return found
}

// Match mobile/src/preview.ts structural checks. No decoding or speaker inference.
func validFrames(b []byte) bool {
	rates := [16]int{0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160}
	n := 0
	for len(b) > 0 {
		if len(b) < 4 || b[0] != 255 || b[1]&254 != 242 || b[2]&12 != 4 || b[3]>>6 != 3 || b[3]&3 == 2 {
			return false
		}
		rate := rates[b[2]>>4]
		size := rate*3 + int(b[2]>>1&1)
		if rate == 0 || size > len(b) {
			return false
		}
		b = b[size:]
		n++
	}
	return n >= 3 && n <= 25000
}
