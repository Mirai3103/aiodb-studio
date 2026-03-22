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
		Host:           "localhost",
		Port:           5432,
		DatabaseName:   "postgres",
		Username:       "dev",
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

func TestServiceRejectsUnsupportedDriver(t *testing.T) {
	svc := NewService(newInMemoryRepository(), secrets.NewInMemoryStore())

	_, err := svc.SaveConnection(context.Background(), SaveConnectionRequest{
		Name:         "Unsupported",
		Driver:       "oracle",
		Host:         "localhost",
		Port:         1521,
		DatabaseName: "xe",
		Username:     "dev",
	})
	if err == nil {
		t.Fatal("expected validation error for unsupported driver")
	}
	if !errors.Is(err, ErrInvalidConnection) {
		t.Fatalf("expected ErrInvalidConnection, got %v", err)
	}
}

func TestServiceRequiresEngineSpecificFields(t *testing.T) {
	tests := []struct {
		name    string
		req     SaveConnectionRequest
		wantErr bool
	}{
		{
			name: "requires name",
			req: SaveConnectionRequest{
				Driver:       "postgres",
				Host:         "localhost",
				Port:         5432,
				DatabaseName: "postgres",
				Username:     "dev",
			},
			wantErr: true,
		},
		{
			name: "postgres requires host",
			req: SaveConnectionRequest{
				Name:         "PG Local",
				Driver:       "postgres",
				Port:         5432,
				DatabaseName: "postgres",
				Username:     "dev",
			},
			wantErr: true,
		},
		{
			name: "mysql requires port",
			req: SaveConnectionRequest{
				Name:         "MySQL Local",
				Driver:       "mysql",
				Host:         "127.0.0.1",
				DatabaseName: "mysql",
				Username:     "dev",
			},
			wantErr: true,
		},
		{
			name: "postgres invalid port high",
			req: SaveConnectionRequest{
				Name:         "PG Local",
				Driver:       "postgres",
				Host:         "localhost",
				Port:         70000,
				DatabaseName: "postgres",
				Username:     "dev",
			},
			wantErr: true,
		},
		{
			name: "sqlite requires database name",
			req: SaveConnectionRequest{
				Name:   "SQLite",
				Driver: "sqlite",
			},
			wantErr: true,
		},
		{
			name: "sqlite invalid path",
			req: SaveConnectionRequest{
				Name:         "SQLite Invalid",
				Driver:       "sqlite",
				DatabaseName: "/",
			},
			wantErr: true,
		},
		{
			name: "sqlite valid without host port username",
			req: SaveConnectionRequest{
				Name:         "SQLite Valid",
				Driver:       "sqlite",
				DatabaseName: "/tmp/data.db",
			},
			wantErr: false,
		},
		{
			name: "postgres valid",
			req: SaveConnectionRequest{
				Name:         "PG Valid",
				Driver:       "postgres",
				Host:         "localhost",
				Port:         5432,
				DatabaseName: "postgres",
				Username:     "dev",
			},
			wantErr: false,
		},
	}

	svc := NewService(newInMemoryRepository(), secrets.NewInMemoryStore())

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			_, err := svc.SaveConnection(context.Background(), tt.req)
			if tt.wantErr && err == nil {
				t.Fatal("expected validation error")
			}
			if !tt.wantErr && err != nil {
				t.Fatalf("expected success, got error: %v", err)
			}
		})
	}
}

func TestServiceUpdatePreservesCreatedAtAndSupportsSecretBehaviors(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "app-state.db")
	state, err := appstate.Open(dbPath)
	if err != nil {
		t.Fatalf("open appstate failed: %v", err)
	}
	t.Cleanup(func() { _ = state.Close() })

	repo := NewSQLiteRepository(state.SQL())
	secretStore := secrets.NewInMemoryStore()
	svc := NewService(repo, secretStore)

	created, err := svc.SaveConnection(context.Background(), SaveConnectionRequest{
		Name:           "Primary DB",
		Driver:         "postgres",
		Host:           "localhost",
		Port:           5432,
		DatabaseName:   "postgres",
		Username:       "dev",
		Password:       "initial-secret",
		RememberSecret: true,
	})
	if err != nil {
		t.Fatalf("initial save failed: %v", err)
	}

	before, err := repo.GetByID(context.Background(), created.ConnectionID)
	if err != nil {
		t.Fatalf("load metadata before update failed: %v", err)
	}
	if before.SecretRef == "" {
		t.Fatal("expected initial secret reference")
	}

	updatedWithoutNewPassword, err := svc.SaveConnection(context.Background(), SaveConnectionRequest{
		ConnectionID:   created.ConnectionID,
		Name:           "Primary DB - Renamed",
		Driver:         "postgres",
		Host:           "127.0.0.1",
		Port:           5433,
		DatabaseName:   "appdb",
		Username:       "app_user",
		SSLMode:        "require",
		RememberSecret: false,
	})
	if err != nil {
		t.Fatalf("update without new password failed: %v", err)
	}

	afterFirstUpdate, err := repo.GetByID(context.Background(), created.ConnectionID)
	if err != nil {
		t.Fatalf("load metadata after first update failed: %v", err)
	}

	if !afterFirstUpdate.CreatedAt.Equal(before.CreatedAt) {
		t.Fatalf("expected createdAt to be preserved: before=%s after=%s", before.CreatedAt, afterFirstUpdate.CreatedAt)
	}
	if !afterFirstUpdate.UpdatedAt.After(before.UpdatedAt) {
		t.Fatalf("expected updatedAt to advance: before=%s after=%s", before.UpdatedAt, afterFirstUpdate.UpdatedAt)
	}
	if afterFirstUpdate.SecretRef != before.SecretRef {
		t.Fatalf("expected existing secretRef to be retained when no new password is provided")
	}
	if updatedWithoutNewPassword.Name != "Primary DB - Renamed" {
		t.Fatalf("expected updated name, got %q", updatedWithoutNewPassword.Name)
	}
	if updatedWithoutNewPassword.Port != 5433 {
		t.Fatalf("expected updated port, got %d", updatedWithoutNewPassword.Port)
	}

	updatedWithNewPassword, err := svc.SaveConnection(context.Background(), SaveConnectionRequest{
		ConnectionID:   created.ConnectionID,
		Name:           "Primary DB - Renamed",
		Driver:         "postgres",
		Host:           "127.0.0.1",
		Port:           5433,
		DatabaseName:   "appdb",
		Username:       "app_user",
		SSLMode:        "require",
		Password:       "rotated-secret",
		RememberSecret: true,
	})
	if err != nil {
		t.Fatalf("update with new password failed: %v", err)
	}

	afterSecondUpdate, err := repo.GetByID(context.Background(), created.ConnectionID)
	if err != nil {
		t.Fatalf("load metadata after second update failed: %v", err)
	}

	if afterSecondUpdate.SecretRef == "" {
		t.Fatal("expected secretRef after password rotation")
	}
	if afterSecondUpdate.SecretRef == before.SecretRef {
		t.Fatal("expected secretRef to rotate when a new password is stored")
	}
	rotatedSecret, err := secretStore.Get(context.Background(), afterSecondUpdate.SecretRef)
	if err != nil {
		t.Fatalf("expected rotated secret in store: %v", err)
	}
	if rotatedSecret != "rotated-secret" {
		t.Fatalf("expected rotated secret value, got %q", rotatedSecret)
	}
	if updatedWithNewPassword.SecretRef != "" {
		t.Fatal("dto must not expose secretRef")
	}
}

type inMemoryRepository struct {
	items map[string]ConnectionMetadata
}

func newInMemoryRepository() *inMemoryRepository {
	return &inMemoryRepository{items: map[string]ConnectionMetadata{}}
}

func (r *inMemoryRepository) Save(_ context.Context, metadata ConnectionMetadata) error {
	r.items[metadata.ConnectionID] = metadata
	return nil
}

func (r *inMemoryRepository) GetByID(_ context.Context, connectionID string) (ConnectionMetadata, error) {
	item, ok := r.items[connectionID]
	if !ok {
		return ConnectionMetadata{}, ErrConnectionNotFound
	}
	return item, nil
}

func (r *inMemoryRepository) List(_ context.Context) ([]ConnectionMetadata, error) {
	out := make([]ConnectionMetadata, 0, len(r.items))
	for _, item := range r.items {
		out = append(out, item)
	}
	return out, nil
}

type failingStore struct{ err error }

func (f failingStore) Set(context.Context, string, string) error   { return f.err }
func (f failingStore) Get(context.Context, string) (string, error) { return "", f.err }
func (f failingStore) Delete(context.Context, string) error        { return f.err }
