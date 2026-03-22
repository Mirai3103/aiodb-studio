package main

import (
	"testing"

	"github.com/wailsapp/wails/v3/pkg/application"
)

func TestWorkspaceServiceShellInfo(t *testing.T) {
	service := &WorkspaceService{}

	info := service.GetShellInfo()

	if info.ProductName != appName {
		t.Fatalf("expected product name %q, got %q", appName, info.ProductName)
	}
	if info.Tagline == "" {
		t.Fatal("expected non-empty tagline")
	}
	if !info.OfflineOnly {
		t.Fatal("expected shell info to report offline-only support")
	}
	if !info.ReadyForConnections {
		t.Fatal("expected shell info to report readiness for connection setup")
	}
}

func TestNewAppOptionsAreProductized(t *testing.T) {
	options := newAppOptions(application.AssetOptions{})

	if options.Name != appName {
		t.Fatalf("expected app name %q, got %q", appName, options.Name)
	}
	if options.Description != appDescription {
		t.Fatalf("expected app description %q, got %q", appDescription, options.Description)
	}
	if len(options.Services) != 2 {
		t.Fatalf("expected 2 bound services, got %d", len(options.Services))
	}

	if _, ok := options.Services[0].Instance().(*WorkspaceService); !ok {
		t.Fatalf("expected WorkspaceService binding, got %T", options.Services[0].Instance())
	}
	if _, ok := options.Services[1].Instance().(*ConnectionService); !ok {
		t.Fatalf("expected ConnectionService binding, got %T", options.Services[1].Instance())
	}
}

func TestMainWindowOptionsTargetWorkspaceShell(t *testing.T) {
	options := newMainWindowOptions()

	if options.Title != appName {
		t.Fatalf("expected window title %q, got %q", appName, options.Title)
	}
	if options.URL != "/" {
		t.Fatalf("expected window URL '/' , got %q", options.URL)
	}
	if options.Width < 1200 {
		t.Fatalf("expected workspace width >= 1200, got %d", options.Width)
	}
	if options.Height < 800 {
		t.Fatalf("expected workspace height >= 800, got %d", options.Height)
	}
	if options.MinWidth < 1000 {
		t.Fatalf("expected minimum width >= 1000, got %d", options.MinWidth)
	}
	if options.MinHeight < 640 {
		t.Fatalf("expected minimum height >= 640, got %d", options.MinHeight)
	}
}
