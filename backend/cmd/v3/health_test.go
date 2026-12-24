package main

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestHealthIsolation(t *testing.T) {
	entered, release := make(chan struct{}), make(chan struct{})
	var h http.Handler
	call := func(path string) int {
		w := httptest.NewRecorder()
		h.ServeHTTP(w, httptest.NewRequest("GET", "https://localhost"+path, nil))
		if w.Header().Get("Cache-Control") != "no-store" || w.Body.Len() != 0 {
			t.Error("unexpected probe data")
		}
		return w.Code
	}
	h = serviceHandler(http.NotFoundHandler(), func(context.Context) bool { close(entered); <-release; return true })
	done := make(chan int, 1)
	go func() { done <- call("/readyz") }()
	<-entered
	if call("/readyz") != 503 || call("/livez") != 204 {
		t.Error("unbounded probe or blocked liveness")
	}
	close(release)
	if <-done != 204 {
		t.Fatal("healthy database")
	}
	h = serviceHandler(http.NotFoundHandler(), func(context.Context) bool { return false })
	if call("/readyz") != 503 || call("/livez") != 204 {
		t.Fatal("database outage")
	}
}
