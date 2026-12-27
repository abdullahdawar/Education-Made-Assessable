package main

import (
	"bytes"
	"compress/gzip"
	_ "embed"
	"encoding/json"
	"fmt"
	"io"
	"regexp"
	"strings"
	"unicode/utf16"
)

//go:embed courseRegistry.json
var registryBytes []byte
var registry = func() map[string]string {
	var r map[string]string
	if sum(registryBytes) != "05d2d16bc95c1965b82738b88452420d044de06141dc2e95efa5e24db2229164" || json.Unmarshal(registryBytes, &r) != nil {
		panic("invalid course registry")
	}
	return r
}()

func reviewable(id string) bool { return registry[id] == "review-required" }

type local map[string]string

func (l local) valid(max int, langs local) bool {
	if len(l) == 0 || langs != nil && len(l) != len(langs) {
		return false
	}
	for k, v := range l {
		if k != "en" && k != "ps" && k != "ur" || strings.TrimSpace(v) == "" || langs != nil && langs[k] == "" || len(utf16.Encode([]rune(v))) > max {
			return false
		}
	}
	return true
}

type studyUnit struct {
	ID       string
	Label    local
	Programs []json.RawMessage
	Pages    []struct {
		ID                  string
		Label, Body, Hashes local
	}
	Practice []struct {
		ID, ResourceID        string
		Prompt, Hint, Explain local
		Tiles                 []local
		Take                  int
		Solution              []*int
	}
	Study struct {
		Illustration struct {
			ID, Original string
			Alt          local
		}
		Worksheets []struct {
			ID, Locale, Original string
			Page                 *string
			Count                int
		}
	}
}

var homework = regexp.MustCompile(`^homework-[1-7]$`)

func studyID(s string) bool { return len(s) <= 80 && slug.MatchString(s) }

const gray = "application/vnd.ema.gray-gzip"
const rgb = "application/vnd.ema.rgb-gzip"

// Each expected descriptor is consumed once, irrespective of incoming file order.
type resources map[string]file

func (expected resources) declare(raw []byte, source, course string) bool {
	var u studyUnit
	if !strict(raw, &u) || !studyID(u.ID) || !u.Label.valid(4<<20, nil) || u.Programs == nil || len(u.Programs) > 0 || len(u.Pages) == 0 || len(u.Practice) < 1 || len(u.Practice) > 7 {
		return false
	}
	pic := u.Study.Illustration
	sheets := u.Study.Worksheets
	if !studyID(pic.ID) || !hexDigest.MatchString(pic.Original) || !pic.Alt.valid(512, nil) || pic.Alt["en"] == "" || pic.Alt["ur"] != "" || sheets == nil || len(sheets) > 14 {
		return false
	}
	pages := map[string]local{}
	for _, p := range u.Pages {
		if !studyID(p.ID) || pages[p.ID] != nil || !p.Label.valid(4<<20, nil) || !p.Body.valid(4<<20, nil) || len(p.Body) != len(p.Hashes) {
			return false
		}
		for k, text := range p.Body {
			if sum([]byte(text)) != p.Hashes[k] {
				return false
			}
		}
		pages[p.ID] = p.Body
	}
	rounds := map[string]bool{}
	for _, r := range u.Practice {
		n := len(r.Tiles)
		if !studyID(r.ID) || rounds[r.ID] || r.ResourceID != pic.ID || n < 2 || n > 6 || r.Take < 1 || r.Take > 4 || len(r.Solution) != r.Take {
			return false
		}
		// Keep this ordered exception exclusive to Grade 2 Science.
		// This slot requires the ordered shape even when a smaller shape
		// would pass the general reader bounds.
		if course == "g2-science" && u.ID == "animal-features" && r.ID == "round-5" {
			if n != 5 || r.Take != 4 || len(u.Practice) != 7 || pic.ID != "review-illustration" {
				return false
			}
			for i, row := range u.Practice {
				if row.ID != fmt.Sprintf("round-%d", i+1) {
					return false
				}
			}
		} else if n == 5 && r.Take == 4 {
			return false
		}
		rounds[r.ID] = true
		for _, v := range r.Solution {
			if v == nil || *v < 0 || *v >= n {
				return false
			}
		}
		for _, l := range append(r.Tiles, r.Prompt, r.Hint, r.Explain) {
			if !l.valid(4095, pic.Alt) {
				return false
			}
		}
	}
	path := "pictures/" + u.ID + "/" + pic.ID + ".rgbz"
	expected[path] = file{Path: path, Unit: u.ID, Binding: "activity", MIME: rgb, ResourceID: pic.ID, Original: pic.Original, Source: source}
	for _, w := range sheets {
		if !homework.MatchString(w.ID) || w.Locale != "en" && w.Locale != "ps" || w.Count < 1 || w.Count > 5 || !hexDigest.MatchString(w.Original) || w.Page == nil {
			return false
		}
		if *w.Page == "" {
			for _, body := range pages {
				if body[w.Locale] == "" {
					return false
				}
			}
		} else if pages[*w.Page][w.Locale] == "" {
			return false
		}
		for i := 1; i <= w.Count; i++ {
			path := fmt.Sprintf("worksheets/%s/%s/%s/%d.grayz", u.ID, w.Locale, w.ID, i)
			if _, ok := expected[path]; ok {
				return false
			}
			expected[path] = file{Path: path, Unit: u.ID, Binding: "worksheet", MIME: gray, ResourceID: w.ID, Original: w.Original, Source: source, Page: *w.Page, Locale: w.Locale, Number: i, Count: w.Count}
		}
	}
	return true
}
func (expected resources) consume(f file, data []byte) bool {
	want, ok := expected[f.Path]
	if !ok {
		return false
	}
	want.Bytes, want.SHA256, want.Clearance, want.RightsExpiry = f.Bytes, f.SHA256, f.Clearance, f.RightsExpiry
	if f != want {
		return false
	}
	delete(expected, f.Path)
	return pixels(data, f.MIME)
}
func pixels(data []byte, mime string) bool {
	size := int64(1024 * 1448)
	if mime == rgb {
		size = 768 * 432 * 3
	}
	src := bytes.NewReader(data)
	z, e := gzip.NewReader(src)
	if e != nil {
		return false
	}
	defer z.Close()
	z.Multistream(false)
	n, e := io.Copy(io.Discard, io.LimitReader(z, size+1))
	return e == nil && n == size && src.Len() == 0
}

type noteSet struct {
	original        string
	count, received int
}

func checkNote(groups map[string]noteSet, u readerUnit, f file, b []byte) bool {
	rows := make([][2]string, 0, len(u.Pages))
	for _, p := range u.Pages {
		if p.Body[f.Locale] == "" {
			return false
		}
		rows = append(rows, [2]string{p.ID, p.Hashes[f.Locale]})
	}
	encoded, _ := json.Marshal(rows)
	if sum(encoded) != f.Source || !pixels(b, gray) {
		return false
	}
	key := f.Unit + "/" + f.Locale
	group := groups[key]
	if group.received > 0 && (group.original != f.Original || group.count != f.Count) {
		return false
	}
	groups[key] = noteSet{f.Original, f.Count, group.received + 1}
	return true
}

// encoding/json normally accepts case-insensitive field names.
var studyKeys = func() map[string]bool {
	keys := map[string]bool{}
	for _, k := range strings.Fields("manifest signature course schema keyId locale revision minimumReader files units scope id forms path sha256 mime bytes rightsExpiry mode title label pages programs practice study body hashes prompt tiles take solution hint explain resourceId illustration worksheets original alt page count binding unit source clearance number voiceId en ps ur") {
		keys[k] = true
	}
	return keys
}()
