package main

import (
	"errors"
	"path/filepath"
	"testing"
)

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

func TestConnectionServiceBrowseSQLiteFileUsesInjectedPicker(t *testing.T) {
	t.Helper()

	var gotCurrentPath string
	service := &ConnectionService{
		sqliteFilePicker: func(currentPath string) (SQLiteFileDialogResult, error) {
			gotCurrentPath = currentPath
			return SQLiteFileDialogResult{
				Path:      "/tmp/selected.db",
				Cancelled: false,
			}, nil
		},
	}

	result, err := service.BrowseSQLiteFile("/tmp/existing.db")
	if err != nil {
		t.Fatalf("expected browse to succeed: %v", err)
	}
	if gotCurrentPath != "/tmp/existing.db" {
		t.Fatalf("expected picker to receive current path, got %q", gotCurrentPath)
	}
	if result.Path != "/tmp/selected.db" {
		t.Fatalf("expected selected path to be returned, got %q", result.Path)
	}
	if result.Cancelled {
		t.Fatal("expected selected file result, got cancelled")
	}
}

func TestConnectionServiceBrowseSQLiteFilePropagatesPickerError(t *testing.T) {
	service := &ConnectionService{
		sqliteFilePicker: func(currentPath string) (SQLiteFileDialogResult, error) {
			return SQLiteFileDialogResult{}, errors.New("dialog unavailable")
		},
	}

	_, err := service.BrowseSQLiteFile("")
	if err == nil {
		t.Fatal("expected browse error")
	}
}

func TestSQLiteDialogDirectory(t *testing.T) {
	tests := []struct {
		name        string
		currentPath string
		expected    string
	}{
		{
			name:        "blank path returns empty",
			currentPath: "   ",
			expected:    "",
		},
		{
			name:        "file path uses parent directory",
			currentPath: filepath.Join("/tmp", "data", "local.db"),
			expected:    filepath.Join("/tmp", "data"),
		},
		{
			name:        "directory-like path is preserved",
			currentPath: filepath.Join("/tmp", "data"),
			expected:    filepath.Join("/tmp", "data"),
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := sqliteDialogDirectory(tt.currentPath)
			if got != tt.expected {
				t.Fatalf("expected %q, got %q", tt.expected, got)
			}
		})
	}
}
