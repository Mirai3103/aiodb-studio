package connections

import (
	"context"
	"errors"
	"path/filepath"
	"testing"
	"time"

	"github.com/Mirai3103/aiodb-studio/internal/appstate"
)

func TestSQLiteRepositoryDeleteByIDRemovesRow(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "app-state.db")
	state, err := appstate.Open(dbPath)
	if err != nil {
		t.Fatalf("open appstate failed: %v", err)
	}
	t.Cleanup(func() { _ = state.Close() })

	repo := NewSQLiteRepository(state.SQL())
	now := time.Now().UTC().Truncate(time.Second)
	metadata := ConnectionMetadata{
		ConnectionID: "conn-delete",
		Name:         "Delete",
		Driver:       "postgres",
		Host:         "localhost",
		Port:         5432,
		DatabaseName: "postgres",
		Username:     "dev",
		CreatedAt:    now,
		UpdatedAt:    now,
	}
	if err := repo.Save(context.Background(), metadata); err != nil {
		t.Fatalf("seed metadata failed: %v", err)
	}

	if err := repo.DeleteByID(context.Background(), metadata.ConnectionID); err != nil {
		t.Fatalf("delete by id failed: %v", err)
	}
	_, err = repo.GetByID(context.Background(), metadata.ConnectionID)
	if !errors.Is(err, ErrConnectionNotFound) {
		t.Fatalf("expected ErrConnectionNotFound after delete, got %v", err)
	}
}

func TestSQLiteRepositoryDeleteByIDNotFound(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "app-state.db")
	state, err := appstate.Open(dbPath)
	if err != nil {
		t.Fatalf("open appstate failed: %v", err)
	}
	t.Cleanup(func() { _ = state.Close() })

	repo := NewSQLiteRepository(state.SQL())
	err = repo.DeleteByID(context.Background(), "missing")
	if !errors.Is(err, ErrConnectionNotFound) {
		t.Fatalf("expected ErrConnectionNotFound, got %v", err)
	}
}
