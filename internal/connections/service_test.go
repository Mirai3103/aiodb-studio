package connections

import (
	"context"
	"errors"
	"path/filepath"
	"strings"
	"testing"
	"time"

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

func TestServiceDeleteConnectionRemovesMetadataAndSecret(t *testing.T) {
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
		Name:           "Delete Me",
		Driver:         "postgres",
		Host:           "localhost",
		Port:           5432,
		DatabaseName:   "postgres",
		Username:       "dev",
		Password:       "delete-secret",
		RememberSecret: true,
	})
	if err != nil {
		t.Fatalf("save failed: %v", err)
	}
	metadata, err := repo.GetByID(context.Background(), saved.ConnectionID)
	if err != nil {
		t.Fatalf("expected metadata before delete: %v", err)
	}

	if err := svc.DeleteConnection(context.Background(), saved.ConnectionID); err != nil {
		t.Fatalf("delete failed: %v", err)
	}

	_, err = repo.GetByID(context.Background(), saved.ConnectionID)
	if !errors.Is(err, ErrConnectionNotFound) {
		t.Fatalf("expected metadata to be deleted, got %v", err)
	}
	if _, err := secretStore.Get(context.Background(), metadata.SecretRef); !errors.Is(err, secrets.ErrSecretNotFound) {
		t.Fatalf("expected secret to be deleted, got %v", err)
	}
}

func TestServiceDeleteConnectionHandlesMissingSecret(t *testing.T) {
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
		Name:           "Delete Missing Secret",
		Driver:         "postgres",
		Host:           "localhost",
		Port:           5432,
		DatabaseName:   "postgres",
		Username:       "dev",
		Password:       "missing-secret",
		RememberSecret: true,
	})
	if err != nil {
		t.Fatalf("save failed: %v", err)
	}
	metadata, err := repo.GetByID(context.Background(), saved.ConnectionID)
	if err != nil {
		t.Fatalf("expected metadata before delete: %v", err)
	}
	if err := secretStore.Delete(context.Background(), metadata.SecretRef); err != nil {
		t.Fatalf("delete secret from store failed: %v", err)
	}

	if err := svc.DeleteConnection(context.Background(), saved.ConnectionID); err != nil {
		t.Fatalf("delete should succeed when secret is already missing: %v", err)
	}
}

func TestServiceDeleteConnectionNotFound(t *testing.T) {
	svc := NewService(newInMemoryRepository(), secrets.NewInMemoryStore())
	err := svc.DeleteConnection(context.Background(), "conn-missing")
	if !errors.Is(err, ErrConnectionNotFound) {
		t.Fatalf("expected ErrConnectionNotFound, got %v", err)
	}
}

func TestServiceDeleteConnectionRedactsSecretDeleteErrors(t *testing.T) {
	repo := newInMemoryRepository()
	store := failingDeleteStore{}
	svc := NewService(repo, store)

	// Seed with a persisted metadata entry so delete exercises secret removal.
	repo.items["conn-seeded"] = ConnectionMetadata{
		ConnectionID: "conn-seeded",
		Name:         "Seeded",
		Driver:       "postgres",
		Host:         "localhost",
		Port:         5432,
		DatabaseName: "postgres",
		Username:     "dev",
		SecretRef:    "secret-seeded",
	}

	deleteErr := svc.DeleteConnection(context.Background(), "conn-seeded")
	if deleteErr == nil {
		t.Fatal("expected delete to fail due to secret store error")
	}
	msg := deleteErr.Error()
	if strings.Contains(msg, "super-secret") {
		t.Fatalf("expected secret value to be redacted, got %s", msg)
	}
	if !strings.Contains(msg, "secure storage") {
		t.Fatalf("expected secure storage redaction message, got %s", msg)
	}
}

func TestServiceTestConnectionUsesProvidedInput(t *testing.T) {
	tester := &capturingConnectionTester{result: nil}
	svc := NewServiceWithTester(newInMemoryRepository(), secrets.NewInMemoryStore(), tester)

	result, err := svc.TestConnection(context.Background(), TestConnectionRequest{
		Driver:       "postgres",
		Host:         "localhost",
		Port:         5432,
		DatabaseName: "postgres",
		Username:     "dev",
		Password:     "provided-password",
		SSLMode:      "disable",
	})
	if err != nil {
		t.Fatalf("expected successful test, got error: %v", err)
	}
	if !result.Success {
		t.Fatal("expected success=true")
	}
	if result.Status != "success" {
		t.Fatalf("expected status=success, got %q", result.Status)
	}
	if tester.lastInput == nil {
		t.Fatal("expected tester to receive input")
	}
	if tester.lastInput.Password != "provided-password" {
		t.Fatalf("expected provided password to be used, got %q", tester.lastInput.Password)
	}
}

func TestServiceTestConnectionResolvesStoredSecretForSavedConnection(t *testing.T) {
	repo := newInMemoryRepository()
	secretStore := secrets.NewInMemoryStore()
	tester := &capturingConnectionTester{result: nil}
	svc := NewServiceWithTester(repo, secretStore, tester)

	saved, err := svc.SaveConnection(context.Background(), SaveConnectionRequest{
		Name:           "Saved PG",
		Driver:         "postgres",
		Host:           "localhost",
		Port:           5432,
		DatabaseName:   "postgres",
		Username:       "dev",
		Password:       "stored-password",
		RememberSecret: true,
	})
	if err != nil {
		t.Fatalf("save failed: %v", err)
	}

	result, err := svc.TestConnection(context.Background(), TestConnectionRequest{
		ConnectionID: saved.ConnectionID,
	})
	if err != nil {
		t.Fatalf("test connection failed: %v", err)
	}
	if !result.Success {
		t.Fatal("expected successful connection test")
	}
	if tester.lastInput == nil {
		t.Fatal("expected tester input")
	}
	if tester.lastInput.Password != "stored-password" {
		t.Fatalf("expected stored secret to be resolved, got %q", tester.lastInput.Password)
	}
}

func TestServiceTestConnectionRedactsSecretResolutionErrors(t *testing.T) {
	repo := newInMemoryRepository()
	repo.items["conn-1"] = ConnectionMetadata{
		ConnectionID: "conn-1",
		Name:         "Conn",
		Driver:       "postgres",
		Host:         "localhost",
		Port:         5432,
		DatabaseName: "postgres",
		Username:     "dev",
		SecretRef:    "secret-1",
		CreatedAt:    time.Now().UTC(),
		UpdatedAt:    time.Now().UTC(),
	}

	svc := NewServiceWithTester(repo, failingGetStore{}, &capturingConnectionTester{})

	_, err := svc.TestConnection(context.Background(), TestConnectionRequest{ConnectionID: "conn-1"})
	if err == nil {
		t.Fatal("expected secret resolution failure")
	}
	if strings.Contains(err.Error(), "super-secret") {
		t.Fatalf("expected redacted error, got: %v", err)
	}
	if !strings.Contains(err.Error(), "secure storage") {
		t.Fatalf("expected secure storage redaction, got: %v", err)
	}
}

func TestServiceOpenConnectionMarksLastUsed(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "app-state.db")
	state, err := appstate.Open(dbPath)
	if err != nil {
		t.Fatalf("open appstate failed: %v", err)
	}
	t.Cleanup(func() { _ = state.Close() })

	repo := NewSQLiteRepository(state.SQL())
	secretStore := secrets.NewInMemoryStore()
	tester := &capturingConnectionTester{result: nil}
	svc := NewServiceWithTester(repo, secretStore, tester)

	saved, err := svc.SaveConnection(context.Background(), SaveConnectionRequest{
		Name:         "SQLite Local",
		Driver:       "sqlite",
		DatabaseName: filepath.Join(t.TempDir(), "local.db"),
	})
	if err != nil {
		t.Fatalf("save failed: %v", err)
	}

	before, err := repo.GetByID(context.Background(), saved.ConnectionID)
	if err != nil {
		t.Fatalf("load before open failed: %v", err)
	}

	opened, err := svc.OpenConnection(context.Background(), OpenConnectionRequest{
		ConnectionID: saved.ConnectionID,
	})
	if err != nil {
		t.Fatalf("open failed: %v", err)
	}
	if !opened.Active {
		t.Fatal("expected active connection")
	}
	if opened.ConnectionID != saved.ConnectionID {
		t.Fatalf("expected opened connection id %q, got %q", saved.ConnectionID, opened.ConnectionID)
	}

	after, err := repo.GetByID(context.Background(), saved.ConnectionID)
	if err != nil {
		t.Fatalf("load after open failed: %v", err)
	}
	if after.LastUsedAt == nil {
		t.Fatal("expected lastUsedAt to be populated after open")
	}
	if !after.UpdatedAt.After(before.UpdatedAt) {
		t.Fatalf("expected updatedAt to advance, before=%s after=%s", before.UpdatedAt, after.UpdatedAt)
	}
}

func TestServiceOpenConnectionTestFailure(t *testing.T) {
	repo := newInMemoryRepository()
	repo.items["conn-1"] = ConnectionMetadata{
		ConnectionID: "conn-1",
		Name:         "Conn",
		Driver:       "postgres",
		Host:         "localhost",
		Port:         5432,
		DatabaseName: "postgres",
		Username:     "dev",
		CreatedAt:    time.Now().UTC(),
		UpdatedAt:    time.Now().UTC(),
	}
	svc := NewServiceWithTester(repo, secrets.NewInMemoryStore(), &capturingConnectionTester{result: errors.New("dial tcp timeout")})

	_, err := svc.OpenConnection(context.Background(), OpenConnectionRequest{ConnectionID: "conn-1"})
	if err == nil {
		t.Fatal("expected open to fail when test fails")
	}
}

func TestServiceOpenConnectionUsesRuntimePasswordOverride(t *testing.T) {
	repo := newInMemoryRepository()
	now := time.Now().UTC()
	repo.items["conn-1"] = ConnectionMetadata{
		ConnectionID: "conn-1",
		Name:         "Conn",
		Driver:       "postgres",
		Host:         "localhost",
		Port:         5432,
		DatabaseName: "postgres",
		Username:     "dev",
		CreatedAt:    now,
		UpdatedAt:    now,
	}
	tester := &capturingConnectionTester{}
	svc := NewServiceWithTester(repo, secrets.NewInMemoryStore(), tester)

	opened, err := svc.OpenConnection(context.Background(), OpenConnectionRequest{
		ConnectionID: "conn-1",
		Password:     "runtime-password",
	})
	if err != nil {
		t.Fatalf("expected open to succeed with runtime password, got %v", err)
	}
	if !opened.Active {
		t.Fatal("expected opened connection to be active")
	}
	if tester.lastInput == nil || tester.lastInput.Password != "runtime-password" {
		t.Fatalf("expected runtime password override to be used, got %#v", tester.lastInput)
	}
}

func TestServiceOpenConnectionSupportsUnsavedRuntimeInput(t *testing.T) {
	tester := &capturingConnectionTester{}
	svc := NewServiceWithTester(newInMemoryRepository(), secrets.NewInMemoryStore(), tester)

	opened, err := svc.OpenConnection(context.Background(), OpenConnectionRequest{
		Name:         "Ad Hoc SQLite",
		Driver:       "sqlite",
		DatabaseName: filepath.Join(t.TempDir(), "adhoc.db"),
	})
	if err != nil {
		t.Fatalf("expected runtime open to succeed, got %v", err)
	}
	if !opened.Active {
		t.Fatal("expected runtime-opened connection to be active")
	}
	if opened.ConnectionID != "" {
		t.Fatalf("expected unsaved open to keep empty connection id, got %q", opened.ConnectionID)
	}
	if opened.Name != "Ad Hoc SQLite" {
		t.Fatalf("expected runtime name to be preserved, got %q", opened.Name)
	}
}

func TestServiceToggleFavoritePersistsForSavedConnection(t *testing.T) {
	repo := newInMemoryRepository()
	svc := NewService(repo, secrets.NewInMemoryStore())

	saved, err := svc.SaveConnection(context.Background(), SaveConnectionRequest{
		Name:         "Primary DB",
		Driver:       "sqlite",
		DatabaseName: filepath.Join(t.TempDir(), "primary.db"),
	})
	if err != nil {
		t.Fatalf("save failed: %v", err)
	}

	updated, err := svc.ToggleFavorite(context.Background(), UpdateFavoriteRequest{
		ConnectionID: saved.ConnectionID,
		Favorite:     true,
	})
	if err != nil {
		t.Fatalf("toggle favorite on failed: %v", err)
	}
	if !updated.Favorite {
		t.Fatal("expected dto favorite flag to be true after toggle")
	}

	stored, err := repo.GetByID(context.Background(), saved.ConnectionID)
	if err != nil {
		t.Fatalf("load after favorite on failed: %v", err)
	}
	if !stored.Favorite {
		t.Fatal("expected repository favorite flag to be persisted")
	}

	cleared, err := svc.ToggleFavorite(context.Background(), UpdateFavoriteRequest{
		ConnectionID: saved.ConnectionID,
		Favorite:     false,
	})
	if err != nil {
		t.Fatalf("toggle favorite off failed: %v", err)
	}
	if cleared.Favorite {
		t.Fatal("expected dto favorite flag to be false after clearing")
	}
}

func TestServiceToggleFavoriteMissingConnection(t *testing.T) {
	svc := NewService(newInMemoryRepository(), secrets.NewInMemoryStore())

	_, err := svc.ToggleFavorite(context.Background(), UpdateFavoriteRequest{
		ConnectionID: "conn-missing",
		Favorite:     true,
	})
	if !errors.Is(err, ErrConnectionNotFound) {
		t.Fatalf("expected ErrConnectionNotFound, got %v", err)
	}
}

func TestServiceListConnectionsPrioritizesFavoritesAndRecentActivity(t *testing.T) {
	repo := newInMemoryRepository()
	now := time.Date(2026, time.March, 23, 10, 0, 0, 0, time.UTC)
	recent := now.Add(-5 * time.Minute)
	older := now.Add(-2 * time.Hour)

	repo.items["conn-recent-favorite"] = ConnectionMetadata{
		ConnectionID: "conn-recent-favorite",
		Name:         "Recent Favorite",
		Driver:       "postgres",
		Host:         "localhost",
		Port:         5432,
		DatabaseName: "app",
		Username:     "dev",
		Favorite:     true,
		LastUsedAt:   &recent,
		CreatedAt:    older,
		UpdatedAt:    now,
	}
	repo.items["conn-never-favorite"] = ConnectionMetadata{
		ConnectionID: "conn-never-favorite",
		Name:         "Never Favorite",
		Driver:       "postgres",
		Host:         "localhost",
		Port:         5432,
		DatabaseName: "app",
		Username:     "dev",
		Favorite:     true,
		CreatedAt:    older,
		UpdatedAt:    older,
	}
	repo.items["conn-recent"] = ConnectionMetadata{
		ConnectionID: "conn-recent",
		Name:         "Recent Standard",
		Driver:       "postgres",
		Host:         "localhost",
		Port:         5432,
		DatabaseName: "app",
		Username:     "dev",
		LastUsedAt:   &older,
		CreatedAt:    older,
		UpdatedAt:    older,
	}
	repo.items["conn-never"] = ConnectionMetadata{
		ConnectionID: "conn-never",
		Name:         "Never Used",
		Driver:       "postgres",
		Host:         "localhost",
		Port:         5432,
		DatabaseName: "app",
		Username:     "dev",
		CreatedAt:    older,
		UpdatedAt:    older,
	}

	svc := NewService(repo, secrets.NewInMemoryStore())

	results, err := svc.ListConnections(context.Background())
	if err != nil {
		t.Fatalf("list connections failed: %v", err)
	}

	if len(results) != 4 {
		t.Fatalf("expected 4 connections, got %d", len(results))
	}

	gotOrder := []string{
		results[0].ConnectionID,
		results[1].ConnectionID,
		results[2].ConnectionID,
		results[3].ConnectionID,
	}
	wantOrder := []string{
		"conn-recent-favorite",
		"conn-never-favorite",
		"conn-recent",
		"conn-never",
	}
	if strings.Join(gotOrder, ",") != strings.Join(wantOrder, ",") {
		t.Fatalf("unexpected order: got %v want %v", gotOrder, wantOrder)
	}
}

func TestServiceSaveConnectionPreservesFavoriteAndRecentMetadataOnUpdate(t *testing.T) {
	repo := newInMemoryRepository()
	svc := NewServiceWithTester(repo, secrets.NewInMemoryStore(), &capturingConnectionTester{})

	saved, err := svc.SaveConnection(context.Background(), SaveConnectionRequest{
		Name:         "Primary DB",
		Driver:       "sqlite",
		DatabaseName: filepath.Join(t.TempDir(), "primary.db"),
	})
	if err != nil {
		t.Fatalf("save failed: %v", err)
	}

	_, err = svc.ToggleFavorite(context.Background(), UpdateFavoriteRequest{
		ConnectionID: saved.ConnectionID,
		Favorite:     true,
	})
	if err != nil {
		t.Fatalf("toggle favorite failed: %v", err)
	}

	if _, err := svc.OpenConnection(context.Background(), OpenConnectionRequest{
		ConnectionID: saved.ConnectionID,
	}); err != nil {
		t.Fatalf("open failed: %v", err)
	}

	updated, err := svc.SaveConnection(context.Background(), SaveConnectionRequest{
		ConnectionID: saved.ConnectionID,
		Name:         "Primary DB Renamed",
		Driver:       "sqlite",
		DatabaseName: filepath.Join(t.TempDir(), "primary.db"),
	})
	if err != nil {
		t.Fatalf("update failed: %v", err)
	}

	if !updated.Favorite {
		t.Fatal("expected favorite flag to survive metadata update")
	}
	if updated.LastUsedAt == "" {
		t.Fatal("expected lastUsedAt to survive metadata update")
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

func (r *inMemoryRepository) DeleteByID(_ context.Context, connectionID string) error {
	if _, ok := r.items[connectionID]; !ok {
		return ErrConnectionNotFound
	}
	delete(r.items, connectionID)
	return nil
}

type failingStore struct{ err error }

func (f failingStore) Set(context.Context, string, string) error   { return f.err }
func (f failingStore) Get(context.Context, string) (string, error) { return "", f.err }
func (f failingStore) Delete(context.Context, string) error        { return f.err }

type failingDeleteStore struct{}

func (failingDeleteStore) Set(context.Context, string, string) error { return nil }
func (failingDeleteStore) Get(context.Context, string) (string, error) {
	return "", secrets.ErrSecretNotFound
}
func (failingDeleteStore) Delete(context.Context, string) error {
	return errors.New("failed to delete password super-secret")
}

type failingGetStore struct{}

func (failingGetStore) Set(context.Context, string, string) error { return nil }
func (failingGetStore) Get(context.Context, string) (string, error) {
	return "", errors.New("failed to load password super-secret")
}
func (failingGetStore) Delete(context.Context, string) error { return nil }

type capturingConnectionTester struct {
	lastInput *RuntimeConnectionInput
	result    error
}

func (c *capturingConnectionTester) Test(_ context.Context, input RuntimeConnectionInput) error {
	copied := input
	c.lastInput = &copied
	return c.result
}
