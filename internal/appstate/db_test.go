package appstate

import (
	"database/sql"
	"path/filepath"
	"testing"
)

func TestOpenAppliesMigrationsAndCreatesConnectionsTable(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "app-state.db")

	store, err := Open(dbPath)
	if err != nil {
		t.Fatalf("expected Open to succeed, got error: %v", err)
	}
	t.Cleanup(func() { _ = store.Close() })

	if !tableExists(t, store.SQL(), "connections") {
		t.Fatal("expected connections table to exist")
	}
	if columnExists(t, store.SQL(), "connections", "password") {
		t.Fatal("did not expect plaintext password column in connections table")
	}
	if !columnExists(t, store.SQL(), "connections", "secret_ref") {
		t.Fatal("expected secret_ref column to exist")
	}
}

func tableExists(t *testing.T, db *sql.DB, table string) bool {
	t.Helper()
	var count int
	if err := db.QueryRow("SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name=?", table).Scan(&count); err != nil {
		t.Fatalf("query table exists failed: %v", err)
	}
	return count == 1
}

func columnExists(t *testing.T, db *sql.DB, table, column string) bool {
	t.Helper()
	rows, err := db.Query("PRAGMA table_info(" + table + ")")
	if err != nil {
		t.Fatalf("query table info failed: %v", err)
	}
	defer rows.Close()

	for rows.Next() {
		var (
			cid      int
			name     string
			typeName string
			notNull  int
			defaultV any
			primaryK int
		)
		if err := rows.Scan(&cid, &name, &typeName, &notNull, &defaultV, &primaryK); err != nil {
			t.Fatalf("scan table info failed: %v", err)
		}
		if name == column {
			return true
		}
	}

	if err := rows.Err(); err != nil {
		t.Fatalf("iterate table info failed: %v", err)
	}
	return false
}
