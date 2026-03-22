package appstate

import "time"

type ConnectionRecord struct {
	ID           string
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
