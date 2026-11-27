package main

import (
	_ "embed"
	"encoding/json"
	"slices"
)

//go:embed narration-policy.json
var narrationPolicyJSON []byte

var narrationPolicy = func() map[string][]string {
	var policy map[string][]string
	if err := json.Unmarshal(narrationPolicyJSON, &policy); err != nil {
		panic(err)
	}
	return policy
}()

func narrationAllowed(subject, language string) bool {
	return slices.Contains(narrationPolicy[subject], language)
}
