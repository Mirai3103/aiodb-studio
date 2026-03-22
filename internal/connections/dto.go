package connections

import "time"

type SaveConnectionRequest struct {
	ConnectionID   string `json:"connectionId"`
	Name           string `json:"name"`
	Driver         string `json:"driver"`
	Host           string `json:"host"`
	Port           int    `json:"port"`
	DatabaseName   string `json:"databaseName"`
	Username       string `json:"username"`
	SSLMode        string `json:"sslMode"`
	Password       string `json:"password"`
	RememberSecret bool   `json:"rememberSecret"`
}

type ConnectionDTO struct {
	ConnectionID string `json:"connectionId"`
	Name         string `json:"name"`
	Driver       string `json:"driver"`
	Host         string `json:"host"`
	Port         int    `json:"port"`
	DatabaseName string `json:"databaseName"`
	Username     string `json:"username"`
	SSLMode      string `json:"sslMode"`
	Favorite     bool   `json:"favorite"`
	LastUsedAt   string `json:"lastUsedAt,omitempty"`
	CreatedAt    string `json:"createdAt"`
	UpdatedAt    string `json:"updatedAt"`
	SecretRef    string `json:"-"`
}

func toDTO(metadata ConnectionMetadata) ConnectionDTO {
	dto := ConnectionDTO{
		ConnectionID: metadata.ConnectionID,
		Name:         metadata.Name,
		Driver:       metadata.Driver,
		Host:         metadata.Host,
		Port:         metadata.Port,
		DatabaseName: metadata.DatabaseName,
		Username:     metadata.Username,
		SSLMode:      metadata.SSLMode,
		Favorite:     metadata.Favorite,
		CreatedAt:    metadata.CreatedAt.UTC().Format(time.RFC3339),
		UpdatedAt:    metadata.UpdatedAt.UTC().Format(time.RFC3339),
	}
	if metadata.LastUsedAt != nil {
		dto.LastUsedAt = metadata.LastUsedAt.UTC().Format(time.RFC3339)
	}
	return dto
}
