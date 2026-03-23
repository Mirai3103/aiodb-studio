package connections

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"sort"
	"strings"
	"sync"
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
	tester  ConnectionTester
	mu      sync.Mutex
}

func NewService(repo Repository, secretStore SecretStore) *Service {
	return NewServiceWithTester(repo, secretStore, NewSQLConnectionTester(5*time.Second))
}

func NewServiceWithTester(repo Repository, secretStore SecretStore, tester ConnectionTester) *Service {
	if tester == nil {
		tester = NewSQLConnectionTester(5 * time.Second)
	}
	return &Service{repo: repo, secrets: secretStore, tester: tester}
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

	s.mu.Lock()
	defer s.mu.Unlock()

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
		metadata.Favorite = existing.Favorite
		metadata.LastUsedAt = existing.LastUsedAt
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
	s.mu.Lock()
	defer s.mu.Unlock()

	metadata, err := s.repo.GetByID(ctx, strings.TrimSpace(connectionID))
	if err != nil {
		return ConnectionDTO{}, err
	}
	return toDTO(metadata), nil
}

func (s *Service) ListConnections(ctx context.Context) ([]ConnectionDTO, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	metadata, err := s.repo.List(ctx)
	if err != nil {
		return nil, err
	}
	sort.SliceStable(metadata, func(i, j int) bool {
		return compareConnections(metadata[i], metadata[j]) < 0
	})
	results := make([]ConnectionDTO, 0, len(metadata))
	for _, entry := range metadata {
		results = append(results, toDTO(entry))
	}
	return results, nil
}

func (s *Service) ToggleFavorite(ctx context.Context, req UpdateFavoriteRequest) (ConnectionDTO, error) {
	connectionID := strings.TrimSpace(req.ConnectionID)
	if connectionID == "" {
		return ConnectionDTO{}, fmt.Errorf("%w: connection id is required", ErrInvalidConnection)
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	metadata, err := s.repo.GetByID(ctx, connectionID)
	if err != nil {
		return ConnectionDTO{}, err
	}

	if metadata.Favorite == req.Favorite {
		return toDTO(metadata), nil
	}

	metadata.Favorite = req.Favorite
	now := time.Now().UTC().Truncate(time.Second)
	if !now.After(metadata.UpdatedAt) {
		metadata.UpdatedAt = metadata.UpdatedAt.Add(time.Second)
	} else {
		metadata.UpdatedAt = now
	}

	if err := s.repo.Save(ctx, metadata); err != nil {
		return ConnectionDTO{}, fmt.Errorf("persist favorite state: %w", err)
	}

	return toDTO(metadata), nil
}

func (s *Service) ResolveSecret(ctx context.Context, connectionID string) (string, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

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

func (s *Service) DeleteConnection(ctx context.Context, connectionID string) error {
	id := strings.TrimSpace(connectionID)
	if id == "" {
		return fmt.Errorf("%w: connection id is required", ErrInvalidConnection)
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	metadata, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return err
	}

	if metadata.SecretRef != "" {
		deleteErr := s.secrets.Delete(ctx, metadata.SecretRef)
		if deleteErr != nil && !errors.Is(deleteErr, secrets.ErrSecretNotFound) {
			return redactStorageError(deleteErr)
		}
	}

	return s.repo.DeleteByID(ctx, id)
}

func (s *Service) TestConnection(ctx context.Context, req TestConnectionRequest) (TestConnectionResultDTO, error) {
	input, err := s.resolveRuntimeInput(ctx, req)
	if err != nil {
		return TestConnectionResultDTO{}, err
	}

	if err := validateRuntimeInput(input); err != nil {
		return TestConnectionResultDTO{}, err
	}

	if err := s.tester.Test(ctx, input); err != nil {
		return TestConnectionResultDTO{}, err
	}

	now := time.Now().UTC().Format(time.RFC3339)
	return TestConnectionResultDTO{
		ConnectionID: input.ConnectionID,
		Driver:       input.Driver,
		Success:      true,
		Status:       "success",
		Message:      "Connection test succeeded.",
		TestedAt:     now,
	}, nil
}

func (s *Service) OpenConnection(ctx context.Context, req OpenConnectionRequest) (OpenConnectionResultDTO, error) {
	connectionID := strings.TrimSpace(req.ConnectionID)
	input, err := s.resolveRuntimeInput(ctx, TestConnectionRequest{
		ConnectionID: connectionID,
		Name:         strings.TrimSpace(req.Name),
		Driver:       req.Driver,
		Host:         req.Host,
		Port:         req.Port,
		DatabaseName: req.DatabaseName,
		Username:     req.Username,
		SSLMode:      req.SSLMode,
		Password:     req.Password,
	})
	if err != nil {
		return OpenConnectionResultDTO{}, err
	}

	if err := validateRuntimeInput(input); err != nil {
		return OpenConnectionResultDTO{}, err
	}
	if err := s.tester.Test(ctx, input); err != nil {
		return OpenConnectionResultDTO{}, err
	}

	now := time.Now().UTC().Truncate(time.Second)
	if connectionID == "" {
		return OpenConnectionResultDTO{
			ConnectionID: input.ConnectionID,
			Name:         displayConnectionName(req.Name, input.DatabaseName),
			Driver:       input.Driver,
			Active:       true,
			Message:      "Connection opened.",
			OpenedAt:     now.Format(time.RFC3339),
		}, nil
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	metadata, err := s.repo.GetByID(ctx, connectionID)
	if err != nil {
		return OpenConnectionResultDTO{}, err
	}
	metadata.LastUsedAt = &now
	if !now.After(metadata.UpdatedAt) {
		metadata.UpdatedAt = metadata.UpdatedAt.Add(time.Second)
	} else {
		metadata.UpdatedAt = now
	}
	if err := s.repo.Save(ctx, metadata); err != nil {
		return OpenConnectionResultDTO{}, fmt.Errorf("persist opened connection state: %w", err)
	}

	return OpenConnectionResultDTO{
		ConnectionID: metadata.ConnectionID,
		Name:         metadata.Name,
		Driver:       metadata.Driver,
		Active:       true,
		Message:      "Connection opened.",
		OpenedAt:     now.Format(time.RFC3339),
	}, nil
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

func compareConnections(left ConnectionMetadata, right ConnectionMetadata) int {
	if left.Favorite != right.Favorite {
		if left.Favorite {
			return -1
		}
		return 1
	}

	if left.LastUsedAt != nil && right.LastUsedAt != nil {
		if !left.LastUsedAt.Equal(*right.LastUsedAt) {
			if left.LastUsedAt.After(*right.LastUsedAt) {
				return -1
			}
			return 1
		}
	} else if left.LastUsedAt != nil || right.LastUsedAt != nil {
		if left.LastUsedAt != nil {
			return -1
		}
		return 1
	}

	if !left.UpdatedAt.Equal(right.UpdatedAt) {
		if left.UpdatedAt.After(right.UpdatedAt) {
			return -1
		}
		return 1
	}

	if !left.CreatedAt.Equal(right.CreatedAt) {
		if left.CreatedAt.After(right.CreatedAt) {
			return -1
		}
		return 1
	}

	leftName := strings.ToLower(strings.TrimSpace(left.Name))
	rightName := strings.ToLower(strings.TrimSpace(right.Name))
	if leftName != rightName {
		if leftName < rightName {
			return -1
		}
		return 1
	}

	if left.ConnectionID < right.ConnectionID {
		return -1
	}
	if left.ConnectionID > right.ConnectionID {
		return 1
	}
	return 0
}

func (s *Service) resolveRuntimeInput(ctx context.Context, req TestConnectionRequest) (RuntimeConnectionInput, error) {
	input := RuntimeConnectionInput{
		ConnectionID: strings.TrimSpace(req.ConnectionID),
		Driver:       normalizeDriver(strings.TrimSpace(req.Driver)),
		Host:         strings.TrimSpace(req.Host),
		Port:         req.Port,
		DatabaseName: strings.TrimSpace(req.DatabaseName),
		Username:     strings.TrimSpace(req.Username),
		SSLMode:      strings.TrimSpace(req.SSLMode),
		Password:     req.Password,
	}

	if input.ConnectionID == "" {
		return input, nil
	}

	metadata, err := s.repo.GetByID(ctx, input.ConnectionID)
	if err != nil {
		return RuntimeConnectionInput{}, err
	}

	if input.Driver == "" {
		input.Driver = normalizeDriver(metadata.Driver)
	}
	if input.Host == "" {
		input.Host = strings.TrimSpace(metadata.Host)
	}
	if input.Port == 0 {
		input.Port = metadata.Port
	}
	if input.DatabaseName == "" {
		input.DatabaseName = strings.TrimSpace(metadata.DatabaseName)
	}
	if input.Username == "" {
		input.Username = strings.TrimSpace(metadata.Username)
	}
	if input.SSLMode == "" {
		input.SSLMode = strings.TrimSpace(metadata.SSLMode)
	}
	if input.Password == "" && metadata.SecretRef != "" {
		secretValue, getErr := s.secrets.Get(ctx, metadata.SecretRef)
		if getErr != nil {
			return RuntimeConnectionInput{}, redactStorageError(getErr)
		}
		input.Password = secretValue
	}

	return input, nil
}

func displayConnectionName(name string, databaseName string) string {
	if trimmed := strings.TrimSpace(name); trimmed != "" {
		return trimmed
	}
	if trimmed := strings.TrimSpace(databaseName); trimmed != "" {
		return trimmed
	}
	return "Connection"
}

func validateRuntimeInput(input RuntimeConnectionInput) error {
	input.Driver = normalizeDriver(input.Driver)

	if input.Driver == "" {
		return fmt.Errorf("%w: driver is required", ErrInvalidConnection)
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
		cleanPath := strings.TrimSpace(input.DatabaseName)
		if cleanPath == "/" || cleanPath == "\\" || cleanPath == "." {
			return fmt.Errorf("%w: invalid sqlite database path %q", ErrInvalidConnection, input.DatabaseName)
		}
	default:
		return fmt.Errorf("%w: unsupported driver %q", ErrInvalidConnection, input.Driver)
	}

	return nil
}
