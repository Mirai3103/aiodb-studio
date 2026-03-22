package main

import (
	"embed"

	"github.com/wailsapp/wails/v3/pkg/application"
)

const (
	appName        = "aiodb-studio"
	appDescription = "Local-first desktop database client for developers."
)

//go:embed all:frontend/dist
var assets embed.FS

func newApp() *application.App {
	app := application.New(newAppOptions(application.AssetOptions{
		Handler: application.AssetFileServerFS(assets),
	}))

	app.Window.NewWithOptions(newMainWindowOptions())

	return app
}

func newAppOptions(assetOptions application.AssetOptions) application.Options {
	connectionService, err := NewConnectionService()
	if err != nil {
		panic(err)
	}

	return application.Options{
		Name:        appName,
		Description: appDescription,
		Services: []application.Service{
			application.NewService(&WorkspaceService{}),
			application.NewService(connectionService),
		},
		Assets: assetOptions,
		Mac: application.MacOptions{
			ApplicationShouldTerminateAfterLastWindowClosed: true,
		},
	}
}

func newMainWindowOptions() application.WebviewWindowOptions {
	return application.WebviewWindowOptions{
		Name:      "main",
		Title:     appName,
		Width:     1200,
		Height:    800,
		MinWidth:  1000,
		MinHeight: 640,
		Mac: application.MacWindow{
			InvisibleTitleBarHeight: 50,
			Backdrop:                application.MacBackdropTranslucent,
			TitleBar:                application.MacTitleBarHiddenInset,
		},
		BackgroundColour: application.NewRGB(14, 19, 28),
		URL:              "/",
	}
}
