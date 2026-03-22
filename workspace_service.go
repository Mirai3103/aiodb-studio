package main

type WorkspaceShellInfo struct {
	ProductName         string `json:"productName"`
	Tagline             string `json:"tagline"`
	OfflineOnly         bool   `json:"offlineOnly"`
	ReadyForConnections bool   `json:"readyForConnections"`
}

type WorkspaceService struct{}

func (w *WorkspaceService) GetShellInfo() WorkspaceShellInfo {
	return WorkspaceShellInfo{
		ProductName:         appName,
		Tagline:             "Fast local database work starts here.",
		OfflineOnly:         true,
		ReadyForConnections: true,
	}
}
