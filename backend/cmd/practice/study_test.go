package main

import (
	"fmt"
	"os"
	"path/filepath"
	"testing"
)

func TestRegistry(t *testing.T) {
	n := 0
	for id := range registry {
		if reviewable(id) {
			n++
		}
	}
	if n != 33 || len(registry) != 39 {
		t.Fatal("inventory")
	}
	for grade := 1; grade <= 6; grade++ {
		if reviewable(fmt.Sprintf("g%d-islamiyat", grade)) || reviewable(fmt.Sprintf("g%d-computer-science", grade)) != (grade >= 4) {
			t.Fatal(grade)
		}
	}
	if reviewable("g2-Science") || reviewable("g2-cs") {
		t.Fatal("alias")
	}
}

func TestStudyFixtures(t *testing.T) {
	if os.Getenv("EMA_TEST_STUDY") != "1" {
		t.Skip("check-ema3.sh ema5")
	}
	root := os.Getenv("EMA_PRACTICE_DIR")
	pin := os.Getenv("EMA_PRACTICE_PIN")
	ordered, err := load(filepath.Join(root, "ordered"), pin)
	if err != nil {
		t.Fatal("signed Animal Features ordered fixture rejected", err)
	}
	ordered.disk.Close()
	t.Log("signed EMA5 Animal Features ordered fixture accepted")
	cases, e := os.ReadDir(filepath.Join(root, "negative"))
	if e != nil || len(cases) < 36 {
		t.Fatal("missing fixtures")
	}
	for _, c := range cases {
		if s, e := load(filepath.Join(root, "negative", c.Name()), pin); e == nil {
			s.disk.Close()
			t.Error("admitted", c.Name())
		}
	}
	t.Log("negative fixtures checked", len(cases))
}
