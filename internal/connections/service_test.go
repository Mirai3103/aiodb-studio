package connections

import (
	"context"
	"errors"
	"path/filepath"
	"strings"
	"testing"

	"github.com/Mirai3103/aiodb-studio/internal/appstate"
	"github.com/Mirai3103/aiodb-studio/internal/secrets"
)

func TestServiceSaveAndLoadSeparatesMetadataFromSecret(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "app-state.db")
	state, err := appstate.Open(dbPath)
	if err != nil {
		t.Fatalf("open appstate failed: %v", err)
	}
	t.Cleanup(func() { _ = state.Close() })

	repo := NewSQLiteRepository(state.SQL())
	secretStore := secrets.NewInMemoryStore()
	svc := NewService(repo, secretStore)

	saved, err := svc.SaveConnection(context.Background(), SaveConnectionRequest{
		Name:           "Local Postgres",
		Driver:         "postgres",
		Host:           "localhost",
		Port:           5432,
		DatabaseName:   "postgres",
		Username:       "dev",
		Password:       "super-secret",
		RememberSecret: true,
	})
	if err != nil {
		t.Fatalf("save failed: %v", err)
	}

	if saved.SecretRef != "" {
		t.Fatal("dto must not expose secretRef")
	}

	stored, err := repo.GetByID(context.Background(), saved.ConnectionID)
	if err != nil {
		t.Fatalf("get by id failed: %v", err)
	}
	if stored.SecretRef == "" {
		t.Fatal("expected secret ref to be persisted")
	}
	secretValue, err := secretStore.Get(context.Background(), stored.SecretRef)
	if err != nil {
		t.Fatalf("expected secret in secret store: %v", err)
	}
	if secretValue != "super-secret" {
		t.Fatalf("expected stored secret value, got %q", secretValue)
	}

	loaded, err := svc.GetConnection(context.Background(), saved.ConnectionID)
	if err != nil {
		t.Fatalf("load failed: %v", err)
	}
	if loaded.Name != "Local Postgres" {
		t.Fatalf("expected saved name, got %q", loaded.Name)
	}
	if loaded.SecretRef != "" {
		t.Fatal("loaded dto must not expose secretRef")
	}
}

func TestServiceRedactsSecretFromErrors(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "app-state.db")
	state, err := appstate.Open(dbPath)
	if err != nil {
		t.Fatalf("open appstate failed: %v", err)
	}
	t.Cleanup(func() { _ = state.Close() })

	repo := NewSQLiteRepository(state.SQL())
	svc := NewService(repo, failingStore{err: errors.New("failed to store password super-secret")})

	_, err = svc.SaveConnection(context.Background(), SaveConnectionRequest{
		Name:           "Conn",
		Driver:         "postgres",
		RememberSecret: true,
		Password:       "super-secret",
	})
	if err == nil {
		t.Fatal("expected save to fail")
	}

	msg := err.Error()
	if strings.Contains(msg, "super-secret") {
		t.Fatalf("expected secret value to be redacted, got error: %s", msg)
	}
	if !strings.Contains(msg, "secure storage") {
		t.Fatalf("expected secure storage error context, got: %s", msg)
	}
}

type failingStore struct{ err error }

func (f failingStore) Set(context.Context, string, string) error   { return f.err }
func (f failingStore) Get(context.Context, string) (string, error) { return "", f.err }
func (f failingStore) Delete(context.Context, string) error        { return f.err }
