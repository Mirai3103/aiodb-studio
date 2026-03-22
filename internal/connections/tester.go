package connections

import (
	"context"
	"database/sql"
	"fmt"
	"net"
	"net/url"
	"strings"
	"time"

	"github.com/go-sql-driver/mysql"
	_ "github.com/jackc/pgx/v5/stdlib"
	_ "modernc.org/sqlite"
)

type RuntimeConnectionInput struct {
	ConnectionID string
	Driver       string
	Host         string
	Port         int
	DatabaseName string
	Username     string
	SSLMode      string
	Password     string
}

type ConnectionTester interface {
	Test(ctx context.Context, input RuntimeConnectionInput) error
}

type SQLConnectionTester struct {
	timeout time.Duration
}

func NewSQLConnectionTester(timeout time.Duration) *SQLConnectionTester {
	if timeout <= 0 {
		timeout = 5 * time.Second
	}
	return &SQLConnectionTester{timeout: timeout}
}

func (t *SQLConnectionTester) Test(ctx context.Context, input RuntimeConnectionInput) error {
	driver := normalizeDriver(input.Driver)
	dsn, err := buildTestDSN(input)
	if err != nil {
		return err
	}

	timeoutCtx := ctx
	var cancel context.CancelFunc
	if _, hasDeadline := ctx.Deadline(); !hasDeadline {
		timeoutCtx, cancel = context.WithTimeout(ctx, t.timeout)
		defer cancel()
	}

	db, err := sql.Open(driverName(driver), dsn)
	if err != nil {
		return normalizeConnectError(err, input.Password)
	}
	defer db.Close()

	db.SetConnMaxLifetime(15 * time.Second)
	db.SetMaxIdleConns(0)
	db.SetMaxOpenConns(1)

	if err := db.PingContext(timeoutCtx); err != nil {
		return normalizeConnectError(err, input.Password)
	}
	return nil
}

func buildTestDSN(input RuntimeConnectionInput) (string, error) {
	driver := normalizeDriver(input.Driver)
	switch driver {
	case "postgres":
		sslMode := strings.TrimSpace(input.SSLMode)
		if sslMode == "" {
			sslMode = "disable"
		}
		u := &url.URL{
			Scheme: "postgres",
			User:   url.UserPassword(input.Username, input.Password),
			Host:   net.JoinHostPort(input.Host, fmt.Sprintf("%d", input.Port)),
			Path:   "/" + input.DatabaseName,
		}
		query := u.Query()
		query.Set("sslmode", sslMode)
		query.Set("connect_timeout", "5")
		u.RawQuery = query.Encode()
		return u.String(), nil
	case "mysql":
		cfg := mysql.NewConfig()
		cfg.Net = "tcp"
		cfg.Addr = net.JoinHostPort(input.Host, fmt.Sprintf("%d", input.Port))
		cfg.DBName = input.DatabaseName
		cfg.User = input.Username
		cfg.Passwd = input.Password
		cfg.Params = map[string]string{
			"timeout":      "5s",
			"readTimeout":  "5s",
			"writeTimeout": "5s",
		}
		return cfg.FormatDSN(), nil
	case "sqlite":
		return input.DatabaseName, nil
	default:
		return "", fmt.Errorf("%w: unsupported driver %q", ErrInvalidConnection, input.Driver)
	}
}

func driverName(driver string) string {
	switch driver {
	case "postgres":
		return "pgx"
	case "mysql":
		return "mysql"
	case "sqlite":
		return "sqlite"
	default:
		return driver
	}
}

func normalizeConnectError(err error, password string) error {
	if err == nil {
		return nil
	}
	msg := err.Error()
	if password != "" {
		msg = strings.ReplaceAll(msg, password, "******")
	}
	if strings.Contains(strings.ToLower(msg), "timeout") {
		return fmt.Errorf("connection test timed out")
	}
	return fmt.Errorf("connection test failed: %s", msg)
}
