package secrets

import (
	"context"
	"fmt"
	"strings"

	"github.com/zalando/go-keyring"
)

type KeyringStore struct {
	service string
}

func NewKeyringStore(service string) *KeyringStore {
	return &KeyringStore{service: service}
}

func (s *KeyringStore) Set(_ context.Context, reference string, value string) error {
	if err := keyring.Set(s.service, reference, value); err != nil {
		return fmt.Errorf("keyring set: %w", err)
	}
	return nil
}

func (s *KeyringStore) Get(_ context.Context, reference string) (string, error) {
	value, err := keyring.Get(s.service, reference)
	if err != nil {
		if strings.Contains(strings.ToLower(err.Error()), "not found") {
			return "", fmt.Errorf("%w: %s", ErrSecretNotFound, reference)
		}
		return "", fmt.Errorf("keyring get: %w", err)
	}
	return value, nil
}

func (s *KeyringStore) Delete(_ context.Context, reference string) error {
	if err := keyring.Delete(s.service, reference); err != nil {
		if strings.Contains(strings.ToLower(err.Error()), "not found") {
			return fmt.Errorf("%w: %s", ErrSecretNotFound, reference)
		}
		return fmt.Errorf("keyring delete: %w", err)
	}
	return nil
}
