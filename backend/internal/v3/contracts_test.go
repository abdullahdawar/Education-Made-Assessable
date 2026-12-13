package v3

import (
	"context"
	"errors"
	"testing"
)

type fixture struct{}

func (fixture) Resolve(_ context.Context, course string, revision int, unit, form string, version int) (map[string]bool, error) {
	if course != "g1-mathematics" || revision != 1 || unit != "counting" || form != "a" || version != 1 {
		return nil, errors.New("unknown_version")
	}
	return map[string]bool{"0": true, "1": false, "2": false}, nil
}
func TestPractice(t *testing.T) {
	for _, tc := range []struct {
		choice         string
		version, score int
		invalid        bool
	}{{"0", 1, 1, false}, {"1", 1, 0, false}, {"3", 1, 0, true}, {"0", 2, 0, true}} {
		score, err := Grade(context.Background(), fixture{}, Event{Course: "g1-mathematics", Revision: 1, Unit: "counting", Form: "a", Version: tc.version, Choice: tc.choice})
		if (err != nil) != tc.invalid || score != tc.score {
			t.Fatalf("%+v: %d %v", tc, score, err)
		}
	}
}
