package main

import (
	"context"
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"github.com/Mirai3103/aiodb-studio/internal/appstate"
	"github.com/Mirai3103/aiodb-studio/internal/connections"
	"github.com/Mirai3103/aiodb-studio/internal/secrets"
	"github.com/wailsapp/wails/v3/pkg/application"
)

type ConnectionService struct {
	service          *connections.Service
	sqliteFilePicker func(currentPath string) (SQLiteFileDialogResult, error)
}

type SQLiteFileDialogResult struct {
	Path      string `json:"path"`
	Cancelled bool   `json:"cancelled"`
}

func NewConnectionService() (*ConnectionService, error) {
	state, err := appstate.Open(defaultAppStatePath())
	if err != nil {
		return nil, fmt.Errorf("initialize app state: %w", err)
	}

	repo := connections.NewSQLiteRepository(state.SQL())
	secretStore := secrets.NewKeyringStore(appName)
	return &ConnectionService{
		service:          connections.NewService(repo, secretStore),
		sqliteFilePicker: browseSQLiteFile,
	}, nil
}

func defaultAppStatePath() string {
	configDir, err := os.UserConfigDir()
	if err != nil {
		return filepath.Join(".", "aiodb-studio-app-state.db")
	}
	return filepath.Join(configDir, appName, "app-state.db")
}

func (c *ConnectionService) SaveConnection(req connections.SaveConnectionRequest) (connections.ConnectionDTO, error) {
	return c.service.SaveConnection(context.Background(), req)
}

func (c *ConnectionService) GetConnection(connectionID string) (connections.ConnectionDTO, error) {
	return c.service.GetConnection(context.Background(), connectionID)
}

func (c *ConnectionService) ListConnections() ([]connections.ConnectionDTO, error) {
	return c.service.ListConnections(context.Background())
}

func (c *ConnectionService) DeleteConnection(connectionID string) error {
	return c.service.DeleteConnection(context.Background(), connectionID)
}

func (c *ConnectionService) TestConnection(req connections.TestConnectionRequest) (connections.TestConnectionResultDTO, error) {
	return c.service.TestConnection(context.Background(), req)
}

func (c *ConnectionService) OpenConnection(req connections.OpenConnectionRequest) (connections.OpenConnectionResultDTO, error) {
	return c.service.OpenConnection(context.Background(), req)
}

func (c *ConnectionService) ToggleFavorite(req connections.UpdateFavoriteRequest) (connections.ConnectionDTO, error) {
	return c.service.ToggleFavorite(context.Background(), req)
}

func (c *ConnectionService) BrowseSQLiteFile(currentPath string) (SQLiteFileDialogResult, error) {
	picker := c.sqliteFilePicker
	if picker == nil {
		picker = browseSQLiteFile
	}
	return picker(currentPath)
}

func browseSQLiteFile(currentPath string) (SQLiteFileDialogResult, error) {
	app := application.Get()
	if app == nil || app.Dialog == nil {
		return SQLiteFileDialogResult{}, fmt.Errorf("sqlite file dialog unavailable")
	}

	dialog := app.Dialog.OpenFileWithOptions(&application.OpenFileDialogOptions{
		CanChooseFiles:          true,
		CanChooseDirectories:    false,
		AllowsMultipleSelection: false,
		AllowsOtherFileTypes:    true,
		Title:                   "Select SQLite Database",
		Message:                 "Choose a local SQLite database file.",
		ButtonText:              "Choose Database",
	})
	dialog.AddFilter("SQLite Databases", "*.db;*.sqlite;*.sqlite3;*.db3")

	if directory := sqliteDialogDirectory(currentPath); directory != "" {
		dialog.SetDirectory(directory)
	}

	selectedPath, err := dialog.PromptForSingleSelection()
	if err != nil {
		return SQLiteFileDialogResult{}, fmt.Errorf("open sqlite file dialog: %w", err)
	}

	selectedPath = strings.TrimSpace(selectedPath)
	if selectedPath == "" {
		return SQLiteFileDialogResult{Cancelled: true}, nil
	}

	return SQLiteFileDialogResult{
		Path:      selectedPath,
		Cancelled: false,
	}, nil
}

func sqliteDialogDirectory(currentPath string) string {
	trimmed := strings.TrimSpace(currentPath)
	if trimmed == "" {
		return ""
	}

	cleaned := filepath.Clean(trimmed)
	switch strings.ToLower(filepath.Ext(cleaned)) {
	case ".db", ".sqlite", ".sqlite3", ".db3":
		return filepath.Dir(cleaned)
	default:
		return cleaned
	}
}
