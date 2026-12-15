package main

import (
	"crypto/rand"
	"encoding/base64"
	"os"
	"path/filepath"
	"testing"
)

func TestSettings(t *testing.T) {
	file := filepath.Join(t.TempDir(), "policy")
	if e := os.WriteFile(file, []byte(`{"origins":["https://example.org"],"keys":{"a":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="},"active":{"a":{}},"releases":[{}]}`), 0600); e != nil {
		t.Fatal(e)
	}
	secret := make([]byte, 32)
	rand.Read(secret)
	m := map[string]string{"ENV": "production", "DB_USER": "service", "DB_PASSWORD": rand.Text(), "DB_ADDRESS": "db.example.org:3306", "CERT": "cert", "TLS_KEY": "key", "POLICY": file, "STORE": "assets", "CURSOR_KEY": base64.RawURLEncoding.EncodeToString(secret)}
	get := func(k string) string { return m[k[len("EMA_V3_"):]] }
	d, _, e := settings(get)
	if e != nil || d.DBName != "ema_v3_production" || d.TLS == nil || d.TLS.InsecureSkipVerify {
		t.Fatal("settings")
	}
	for k, v := range m {
		m[k] = ""
		if _, _, e := settings(get); e == nil {
			t.Fatal(k)
		}
		m[k] = v
	}
	m["ENV"] = "prod"
	if _, _, e := settings(get); e == nil {
		t.Fatal("unknown profile")
	}
}
