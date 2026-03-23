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

type TestConnectionRequest struct {
	ConnectionID string `json:"connectionId,omitempty"`
	Name         string `json:"name,omitempty"`
	Driver       string `json:"driver"`
	Host         string `json:"host"`
	Port         int    `json:"port"`
	DatabaseName string `json:"databaseName"`
	Username     string `json:"username"`
	SSLMode      string `json:"sslMode"`
	Password     string `json:"password"`
}

type TestConnectionResultDTO struct {
	ConnectionID string `json:"connectionId,omitempty"`
	Driver       string `json:"driver"`
	Success      bool   `json:"success"`
	Status       string `json:"status"`
	Message      string `json:"message"`
	TestedAt     string `json:"testedAt"`
}

type OpenConnectionRequest struct {
	ConnectionID string `json:"connectionId,omitempty"`
	Name         string `json:"name,omitempty"`
	Driver       string `json:"driver"`
	Host         string `json:"host"`
	Port         int    `json:"port"`
	DatabaseName string `json:"databaseName"`
	Username     string `json:"username"`
	SSLMode      string `json:"sslMode"`
	Password     string `json:"password"`
}

type OpenConnectionResultDTO struct {
	ConnectionID string `json:"connectionId"`
	Name         string `json:"name"`
	Driver       string `json:"driver"`
	Active       bool   `json:"active"`
	Message      string `json:"message"`
	OpenedAt     string `json:"openedAt"`
}

type UpdateFavoriteRequest struct {
	ConnectionID string `json:"connectionId"`
	Favorite     bool   `json:"favorite"`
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
	HasSecret    bool   `json:"hasSecret"`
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
		HasSecret:    metadata.SecretRef != "",
	}
	if metadata.LastUsedAt != nil {
		dto.LastUsedAt = metadata.LastUsedAt.UTC().Format(time.RFC3339)
	}
	return dto
}
