package secrets

import (
	"context"
	"errors"
	"fmt"
	"sync"
)

var ErrSecretNotFound = errors.New("secret not found")

type Store interface {
	Set(ctx context.Context, reference string, value string) error
	Get(ctx context.Context, reference string) (string, error)
	Delete(ctx context.Context, reference string) error
}

type InMemoryStore struct {
	mu   sync.RWMutex
	data map[string]string
}

func NewInMemoryStore() *InMemoryStore {
	return &InMemoryStore{data: make(map[string]string)}
}

func (s *InMemoryStore) Set(_ context.Context, reference string, value string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.data[reference] = value
	return nil
}

func (s *InMemoryStore) Get(_ context.Context, reference string) (string, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	value, ok := s.data[reference]
	if !ok {
		return "", fmt.Errorf("%w: %s", ErrSecretNotFound, reference)
	}
	return value, nil
}

func (s *InMemoryStore) Delete(_ context.Context, reference string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	if _, ok := s.data[reference]; !ok {
		return fmt.Errorf("%w: %s", ErrSecretNotFound, reference)
	}
	delete(s.data, reference)
	return nil
}
