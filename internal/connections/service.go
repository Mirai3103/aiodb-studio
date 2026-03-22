package connections

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/Mirai3103/aiodb-studio/internal/secrets"
)

var (
	ErrInvalidConnection = errors.New("invalid connection")
)

type SecretStore interface {
	Set(ctx context.Context, reference string, value string) error
	Get(ctx context.Context, reference string) (string, error)
	Delete(ctx context.Context, reference string) error
}

type Service struct {
	repo    Repository
	secrets SecretStore
}

func NewService(repo Repository, secretStore SecretStore) *Service {
	return &Service{repo: repo, secrets: secretStore}
}

func (s *Service) SaveConnection(ctx context.Context, req SaveConnectionRequest) (ConnectionDTO, error) {
	input := SaveConnectionInput{
		ConnectionID:   strings.TrimSpace(req.ConnectionID),
		Name:           strings.TrimSpace(req.Name),
		Driver:         normalizeDriver(strings.TrimSpace(req.Driver)),
		Host:           strings.TrimSpace(req.Host),
		Port:           req.Port,
		DatabaseName:   strings.TrimSpace(req.DatabaseName),
		Username:       strings.TrimSpace(req.Username),
		SSLMode:        strings.TrimSpace(req.SSLMode),
		Password:       req.Password,
		RememberSecret: req.RememberSecret,
	}

	metadata, err := s.save(ctx, input)
	if err != nil {
		return ConnectionDTO{}, err
	}

	return toDTO(metadata), nil
}

func (s *Service) save(ctx context.Context, input SaveConnectionInput) (ConnectionMetadata, error) {
	if input.Name == "" {
		return ConnectionMetadata{}, fmt.Errorf("%w: name is required", ErrInvalidConnection)
	}
	if input.Driver == "" {
		return ConnectionMetadata{}, fmt.Errorf("%w: driver is required", ErrInvalidConnection)
	}
	if err := validateInput(input); err != nil {
		return ConnectionMetadata{}, err
	}
	if input.RememberSecret && strings.TrimSpace(input.Password) == "" {
		return ConnectionMetadata{}, fmt.Errorf("%w: password is required when rememberSecret is true", ErrInvalidConnection)
	}

	now := time.Now().UTC().Truncate(time.Second)
	if input.ConnectionID == "" {
		id, err := randomID("conn")
		if err != nil {
			return ConnectionMetadata{}, fmt.Errorf("generate connection id: %w", err)
		}
		input.ConnectionID = id
	}

	secretRef := ""
	if input.RememberSecret {
		ref, err := randomID("secret")
		if err != nil {
			return ConnectionMetadata{}, fmt.Errorf("generate secret ref: %w", err)
		}
		secretRef = ref
		if err := s.secrets.Set(ctx, secretRef, input.Password); err != nil {
			return ConnectionMetadata{}, redactStorageError(err)
		}
	}

	metadata := ConnectionMetadata{
		ConnectionID: input.ConnectionID,
		Name:         input.Name,
		Driver:       input.Driver,
		Host:         input.Host,
		Port:         input.Port,
		DatabaseName: input.DatabaseName,
		Username:     input.Username,
		SSLMode:      input.SSLMode,
		SecretRef:    secretRef,
		CreatedAt:    now,
		UpdatedAt:    now,
	}

	existing, err := s.repo.GetByID(ctx, metadata.ConnectionID)
	if err == nil {
		metadata.CreatedAt = existing.CreatedAt
		// Ensure UpdatedAt always moves forward even in rapid successive updates.
		// RFC3339 resolution used in repository is 1s, so we must add at least 1s.
		if !now.After(existing.UpdatedAt) {
			metadata.UpdatedAt = existing.UpdatedAt.Add(time.Second)
		}

		// Handle secret lifecycle: if we created a new secret, delete the old one
		if secretRef != "" && existing.SecretRef != "" && secretRef != existing.SecretRef {
			// Best-effort deletion of the old secret
			_ = s.secrets.Delete(ctx, existing.SecretRef)
		}

		// If no new secret was provided in this update, preserve the existing reference
		if metadata.SecretRef == "" {
			metadata.SecretRef = existing.SecretRef
		}
	} else if !errors.Is(err, ErrConnectionNotFound) {
		return ConnectionMetadata{}, fmt.Errorf("check existing connection: %w", err)
	}

	if err := s.repo.Save(ctx, metadata); err != nil {
		return ConnectionMetadata{}, fmt.Errorf("persist connection metadata: %w", err)
	}
	return metadata, nil
}

func (s *Service) GetConnection(ctx context.Context, connectionID string) (ConnectionDTO, error) {
	metadata, err := s.repo.GetByID(ctx, strings.TrimSpace(connectionID))
	if err != nil {
		return ConnectionDTO{}, err
	}
	return toDTO(metadata), nil
}

func (s *Service) ListConnections(ctx context.Context) ([]ConnectionDTO, error) {
	metadata, err := s.repo.List(ctx)
	if err != nil {
		return nil, err
	}
	results := make([]ConnectionDTO, 0, len(metadata))
	for _, entry := range metadata {
		results = append(results, toDTO(entry))
	}
	return results, nil
}

func (s *Service) ResolveSecret(ctx context.Context, connectionID string) (string, error) {
	metadata, err := s.repo.GetByID(ctx, strings.TrimSpace(connectionID))
	if err != nil {
		return "", err
	}
	if metadata.SecretRef == "" {
		return "", fmt.Errorf("%w: no secret reference", secrets.ErrSecretNotFound)
	}

	value, getErr := s.secrets.Get(ctx, metadata.SecretRef)
	if getErr != nil {
		return "", redactStorageError(getErr)
	}
	return value, nil
}

func randomID(prefix string) (string, error) {
	buf := make([]byte, 12)
	if _, err := rand.Read(buf); err != nil {
		return "", err
	}
	return prefix + "-" + hex.EncodeToString(buf), nil
}

func redactStorageError(err error) error {
	return fmt.Errorf("secure storage operation failed")
}

func normalizeDriver(driver string) string {
	value := strings.ToLower(strings.TrimSpace(driver))
	switch value {
	case "postgres", "postgresql":
		return "postgres"
	case "mysql", "sqlite":
		return value
	default:
		return value
	}
}

func validateInput(input SaveConnectionInput) error {
	if input.Name == "" {
		return fmt.Errorf("%w: name is required", ErrInvalidConnection)
	}

	switch input.Driver {
	case "postgres", "mysql":
		if input.Host == "" {
			return fmt.Errorf("%w: host is required for %s", ErrInvalidConnection, input.Driver)
		}
		if input.Port <= 0 || input.Port > 65535 {
			return fmt.Errorf("%w: port must be between 1 and 65535 for %s", ErrInvalidConnection, input.Driver)
		}
		if input.DatabaseName == "" {
			return fmt.Errorf("%w: databaseName is required for %s", ErrInvalidConnection, input.Driver)
		}
		if input.Username == "" {
			return fmt.Errorf("%w: username is required for %s", ErrInvalidConnection, input.Driver)
		}
	case "sqlite":
		if input.DatabaseName == "" {
			return fmt.Errorf("%w: databaseName is required for sqlite", ErrInvalidConnection)
		}
		// Basic check for SQLite path: shouldn't be just a directory separator or whitespace
		cleanPath := strings.TrimSpace(input.DatabaseName)
		if cleanPath == "/" || cleanPath == "\\" || cleanPath == "." {
			return fmt.Errorf("%w: invalid sqlite database path %q", ErrInvalidConnection, input.DatabaseName)
		}
	default:
		return fmt.Errorf("%w: unsupported driver %q", ErrInvalidConnection, input.Driver)
	}

	return nil
}
