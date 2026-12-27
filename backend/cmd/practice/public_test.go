package main

import (
	"crypto/tls"
	"net/http/httptest"
	"sync"
	"testing"
	"time"
)

func TestPublicConcurrencyGate(t *testing.T) {
	// Hold all slots at the catalog clock, without relying on network timing.
	entered := make(chan struct{}, 16)
	release := make(chan struct{})
	var wg sync.WaitGroup
	defer func() { close(release); wg.Wait() }()
	s := &service{origins: map[string]bool{"https://localhost": true}, now: func() time.Time {
		select {
		case entered <- struct{}{}:
		case <-release:
		}
		<-release
		return time.Now()
	}}
	handler := bounded(s)
	request := func() *httptest.ResponseRecorder {
		r := httptest.NewRequest("GET", prefix+"catalog", nil)
		r.TLS = &tls.ConnectionState{}
		r.Header.Set("Origin", "https://localhost")
		rec := httptest.NewRecorder()
		handler.ServeHTTP(rec, r)
		return rec
	}
	for range 16 {
		wg.Go(func() {
			if request().Code != 200 {
				t.Error("admitted slot failed")
			}
		})
	}
	for range 16 {
		select {
		case <-entered:
		case <-time.After(3 * time.Second):
			t.Fatal("slot timeout")
		}
	}
	done := make(chan *httptest.ResponseRecorder, 1)
	wg.Go(func() { done <- request() })
	select {
	case r := <-done:
		if r.Code != 429 || r.Header().Get("Retry-After") != "5" || r.Header().Get("Cache-Control") != "no-store" || r.Header().Get("Access-Control-Allow-Origin") != "https://localhost" {
			t.Fatal("unexpected throttle response")
		}
	case <-time.After(3 * time.Second):
		t.Fatal("overflow request was not refused")
	}
}
