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

//go:embed rejected-narration.json
var rejectedNarrationJSON []byte

type rejectedNarrationPolicy struct {
	Narrators     []string
	ModelVersions []string
}

var rejectedNarration = func() rejectedNarrationPolicy {
	var policy rejectedNarrationPolicy
	if err := json.Unmarshal(rejectedNarrationJSON, &policy); err != nil {
		panic(err)
	}
	return policy
}()

func narrationRejected(narrator, model string) bool {
	return slices.Contains(rejectedNarration.Narrators, narrator) ||
		slices.Contains(rejectedNarration.ModelVersions, model)
}
