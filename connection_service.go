package main

import (
	"context"
	"fmt"
	"os"
	"path/filepath"

	"github.com/Mirai3103/aiodb-studio/internal/appstate"
	"github.com/Mirai3103/aiodb-studio/internal/connections"
	"github.com/Mirai3103/aiodb-studio/internal/secrets"
)

type ConnectionService struct {
	service *connections.Service
}

func NewConnectionService() (*ConnectionService, error) {
	state, err := appstate.Open(defaultAppStatePath())
	if err != nil {
		return nil, fmt.Errorf("initialize app state: %w", err)
	}

	repo := connections.NewSQLiteRepository(state.SQL())
	secretStore := secrets.NewKeyringStore(appName)
	return &ConnectionService{
		service: connections.NewService(repo, secretStore),
	}, nil
}

func defaultAppStatePath() string {
	configDir, err := os.UserConfigDir()
	if err != nil {
		return filepath.Join(".", "aiodb-studio-app-state.db")
	}
	return filepath.Join(configDir, appName, "app-state.db")
}

func (c *ConnectionService) SaveConnection(req connections.SaveConnectionRequest) (connections.ConnectionDTO, error) {
	return c.service.SaveConnection(context.Background(), req)
}

func (c *ConnectionService) GetConnection(connectionID string) (connections.ConnectionDTO, error) {
	return c.service.GetConnection(context.Background(), connectionID)
}

func (c *ConnectionService) ListConnections() ([]connections.ConnectionDTO, error) {
	return c.service.ListConnections(context.Background())
}

func (c *ConnectionService) DeleteConnection(connectionID string) error {
	return c.service.DeleteConnection(context.Background(), connectionID)
}

func (c *ConnectionService) TestConnection(req connections.TestConnectionRequest) (connections.TestConnectionResultDTO, error) {
	return c.service.TestConnection(context.Background(), req)
}

func (c *ConnectionService) OpenConnection(req connections.OpenConnectionRequest) (connections.OpenConnectionResultDTO, error) {
	return c.service.OpenConnection(context.Background(), req)
}
