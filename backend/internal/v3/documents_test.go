package v3

import (
	"bytes"
	"context"
	"io"
	"testing"
)

func TestReviewedDocuments(t *testing.T) {
	for _, tc := range []struct {
		path, mime, body string
		ok               bool
	}{
		{"lesson.svg", "image/svg+xml", `<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>`, true},
		{"lesson.svg", "image/svg+xml", `<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>`, false},
		{"lesson.svg", "image/svg+xml", `<svg xmlns="http://www.w3.org/2000/svg" onload="x"/>`, false},
		{"lesson.svg", "image/svg+xml", `<svg xmlns="http://www.w3.org/2000/svg" fill="url(remote)"/>`, false},
		{"sheet.pdf", "application/pdf", "%PDF-1.4\n%%EOF", true},
		{"sheet.pdf", "application/pdf", "%PDF-1.4\n/OpenAction\n%%EOF", false},
		{"sheet.pdf", "application/pdf", "%PDF-1.4", false},
	} {
		data := []byte(tc.body)
		f := File{Path: tc.path, MIME: tc.mime, Bytes: int64(len(data)), SHA256: hash(data)}
		open := func(context.Context) (io.ReadSeekCloser, error) { return memoryBlob{bytes.NewReader(data)}, nil }
		if verifyAsset(open, f, Approval{}) == nil {
			t.Fatal("missing digest approval")
		}
		a := Approval{ReviewedFiles: map[string]string{tc.path: f.SHA256}}
		if (verifyAsset(open, f, a) == nil) != tc.ok {
			t.Fatal(tc.path, tc.ok)
		}
	}
}
