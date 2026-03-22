package connections

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"
)

var ErrConnectionNotFound = errors.New("connection not found")

type Repository interface {
	Save(ctx context.Context, metadata ConnectionMetadata) error
	GetByID(ctx context.Context, connectionID string) (ConnectionMetadata, error)
	List(ctx context.Context) ([]ConnectionMetadata, error)
	DeleteByID(ctx context.Context, connectionID string) error
}

type SQLiteRepository struct {
	db *sql.DB
}

func NewSQLiteRepository(db *sql.DB) *SQLiteRepository {
	return &SQLiteRepository{db: db}
}

func (r *SQLiteRepository) Save(ctx context.Context, metadata ConnectionMetadata) error {
	query := `
INSERT INTO connections (
	id, name, driver, host, port, database_name, username, ssl_mode,
	favorite, last_used_at, created_at, updated_at, secret_ref
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
ON CONFLICT(id) DO UPDATE SET
	name=excluded.name,
	driver=excluded.driver,
	host=excluded.host,
	port=excluded.port,
	database_name=excluded.database_name,
	username=excluded.username,
	ssl_mode=excluded.ssl_mode,
	favorite=excluded.favorite,
	last_used_at=excluded.last_used_at,
	updated_at=excluded.updated_at,
	secret_ref=excluded.secret_ref
`

	var lastUsed any
	if metadata.LastUsedAt != nil {
		lastUsed = metadata.LastUsedAt.UTC().Format(time.RFC3339)
	}

	_, err := r.db.ExecContext(
		ctx,
		query,
		metadata.ConnectionID,
		metadata.Name,
		metadata.Driver,
		metadata.Host,
		metadata.Port,
		metadata.DatabaseName,
		metadata.Username,
		metadata.SSLMode,
		boolToInt(metadata.Favorite),
		lastUsed,
		metadata.CreatedAt.UTC().Format(time.RFC3339),
		metadata.UpdatedAt.UTC().Format(time.RFC3339),
		metadata.SecretRef,
	)
	if err != nil {
		return fmt.Errorf("save connection metadata: %w", err)
	}
	return nil
}

func (r *SQLiteRepository) GetByID(ctx context.Context, connectionID string) (ConnectionMetadata, error) {
	query := `
SELECT id, name, driver, host, port, database_name, username, ssl_mode,
	favorite, last_used_at, created_at, updated_at, secret_ref
FROM connections
WHERE id = ?
`

	row := r.db.QueryRowContext(ctx, query, connectionID)
	metadata, err := scanConnection(row)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return ConnectionMetadata{}, fmt.Errorf("%w: %s", ErrConnectionNotFound, connectionID)
		}
		return ConnectionMetadata{}, err
	}

	return metadata, nil
}

func (r *SQLiteRepository) List(ctx context.Context) ([]ConnectionMetadata, error) {
	query := `
SELECT id, name, driver, host, port, database_name, username, ssl_mode,
	favorite, last_used_at, created_at, updated_at, secret_ref
FROM connections
ORDER BY updated_at DESC
`

	rows, err := r.db.QueryContext(ctx, query)
	if err != nil {
		return nil, fmt.Errorf("list connection metadata: %w", err)
	}
	defer rows.Close()

	results := make([]ConnectionMetadata, 0)
	for rows.Next() {
		metadata, scanErr := scanConnection(rows)
		if scanErr != nil {
			return nil, scanErr
		}
		results = append(results, metadata)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate connections: %w", err)
	}

	return results, nil
}

func (r *SQLiteRepository) DeleteByID(ctx context.Context, connectionID string) error {
	result, err := r.db.ExecContext(ctx, `DELETE FROM connections WHERE id = ?`, connectionID)
	if err != nil {
		return fmt.Errorf("delete connection metadata: %w", err)
	}
	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return fmt.Errorf("delete connection metadata rows affected: %w", err)
	}
	if rowsAffected == 0 {
		return fmt.Errorf("%w: %s", ErrConnectionNotFound, connectionID)
	}
	return nil
}

type scanner interface {
	Scan(dest ...any) error
}

func scanConnection(s scanner) (ConnectionMetadata, error) {
	var (
		metadata           ConnectionMetadata
		favoriteInt        int
		lastUsedAtNullable sql.NullString
		createdAtRaw       string
		updatedAtRaw       string
	)

	err := s.Scan(
		&metadata.ConnectionID,
		&metadata.Name,
		&metadata.Driver,
		&metadata.Host,
		&metadata.Port,
		&metadata.DatabaseName,
		&metadata.Username,
		&metadata.SSLMode,
		&favoriteInt,
		&lastUsedAtNullable,
		&createdAtRaw,
		&updatedAtRaw,
		&metadata.SecretRef,
	)
	if err != nil {
		return ConnectionMetadata{}, err
	}

	metadata.Favorite = favoriteInt == 1
	if lastUsedAtNullable.Valid {
		parsed, parseErr := time.Parse(time.RFC3339, lastUsedAtNullable.String)
		if parseErr != nil {
			return ConnectionMetadata{}, fmt.Errorf("parse last_used_at: %w", parseErr)
		}
		metadata.LastUsedAt = &parsed
	}

	createdAt, err := time.Parse(time.RFC3339, createdAtRaw)
	if err != nil {
		return ConnectionMetadata{}, fmt.Errorf("parse created_at: %w", err)
	}
	updatedAt, err := time.Parse(time.RFC3339, updatedAtRaw)
	if err != nil {
		return ConnectionMetadata{}, fmt.Errorf("parse updated_at: %w", err)
	}
	metadata.CreatedAt = createdAt
	metadata.UpdatedAt = updatedAt

	return metadata, nil
}

func boolToInt(v bool) int {
	if v {
		return 1
	}
	return 0
}
