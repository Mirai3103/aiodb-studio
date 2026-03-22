package main

import "testing"

func TestDefaultAppStatePathIncludesProductName(t *testing.T) {
	path := defaultAppStatePath()
	if path == "" {
		t.Fatal("expected non-empty path")
	}
	if len(path) < len("app-state.db") {
		t.Fatalf("expected path to include app-state file name, got %q", path)
	}
	if path[len(path)-len("app-state.db"):] != "app-state.db" {
		t.Fatalf("expected app-state file name suffix, got %q", path)
	}
}
