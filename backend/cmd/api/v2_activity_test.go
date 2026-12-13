package main

import "testing"

func TestProgramGridConstraints(t *testing.T) {
	grid := v2ProgramGrid{
		Columns: 4, Rows: 4, Start: 0, Goal: 10, Blocked: []int{5}, MaxBlocks: 3,
		Commands: []v2ProgramCommand{{Direction: "right", Repeat: 2}, {Direction: "down", Repeat: 2}},
	}
	if err := grid.validate(2, false); err != nil {
		t.Fatal(err)
	}
	if err := grid.validate(2, true); err == nil {
		t.Fatal("program rounds must not accept a static answer or a legacy movement grid")
	}
	if err := grid.validate(1, false); err == nil {
		t.Fatal("each command must have exactly one corresponding accessible choice")
	}
	grid.Blocked = []int{10}
	if err := grid.validate(2, false); err == nil {
		t.Fatal("blocked cells must not contain the goal")
	}
	grid.Blocked = nil
	grid.Commands[0].Repeat = 7
	if err := grid.validate(2, false); err == nil {
		t.Fatal("the loop count must be bounded")
	}
}
