package v3

import (
	"bytes"
	"encoding/xml"
	"io"
	"regexp"
	"strings"
)

var passiveAttribute = regexp.MustCompile("^(xmlns|viewBox|width|height|r|x|y|rx|cx|cy|stroke|stroke-linecap|stroke-width|fill|fill-opacity|font-family|font-size|text-anchor|d)$")

// Admission also requires an independently reviewed digest. Structural
// checks here cannot establish that a PDF is safe or free of private content.
func safeDocument(f File, raw []byte) bool {
	if f.MIME == "application/pdf" {
		if !strings.HasSuffix(f.Path, ".pdf") || !bytes.HasPrefix(raw, []byte("%PDF-")) || !bytes.HasSuffix(bytes.TrimSpace(raw), []byte("%%EOF")) {
			return false
		}
		for _, tag := range []string{"/JavaScript", "/OpenAction", "/Launch", "/EmbeddedFile", "/RichMedia", "/AcroForm", "/URI", "/JS "} {
			if bytes.Contains(raw, []byte(tag)) {
				return false
			}
		}
		return true
	}
	if f.MIME != "image/svg+xml" || len(raw) > 65536 || !strings.HasSuffix(f.Path, ".svg") {
		return false
	}
	dec := xml.NewDecoder(bytes.NewReader(raw))
	depth := 0
	root := false
	for {
		t, err := dec.Token()
		if err == io.EOF {
			return root && depth == 0
		}
		if err != nil {
			return false
		}
		switch v := t.(type) {
		case xml.StartElement:
			if v.Name.Space != "http://www.w3.org/2000/svg" || depth > 16 {
				return false
			}
			if depth == 0 {
				if root || v.Name.Local != "svg" {
					return false
				}
				root = true
			}
			switch v.Name.Local {
			case "svg", "g", "text", "circle", "rect", "path":
			default:
				return false
			}
			for _, a := range v.Attr {
				if a.Name.Space != "" || !passiveAttribute.MatchString(a.Name.Local) || strings.ContainsAny(a.Value, "()\\") {
					return false
				}
			}
			depth++
		case xml.EndElement:
			depth--
		case xml.CharData:
			if depth == 0 && len(bytes.TrimSpace(v)) != 0 {
				return false
			}
		default:
			return false
		}
	}
}
