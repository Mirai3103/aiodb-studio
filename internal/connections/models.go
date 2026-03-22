package connections

import "time"

type ConnectionMetadata struct {
	ConnectionID string
	Name         string
	Driver       string
	Host         string
	Port         int
	DatabaseName string
	Username     string
	SSLMode      string
	Favorite     bool
	LastUsedAt   *time.Time
	CreatedAt    time.Time
	UpdatedAt    time.Time
	SecretRef    string
}

type SaveConnectionInput struct {
	ConnectionID   string
	Name           string
	Driver         string
	Host           string
	Port           int
	DatabaseName   string
	Username       string
	SSLMode        string
	Password       string
	RememberSecret bool
}
