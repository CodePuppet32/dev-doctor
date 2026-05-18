package postgres

import (
	"context"
	"fmt"
	"net"
	"time"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/core/capability"
	"github.com/devdoctor/devdoctor/cli/internal/core/checks"
	coredetect "github.com/devdoctor/devdoctor/cli/internal/core/detect"
	"github.com/devdoctor/devdoctor/cli/internal/core/fixers"
	"github.com/devdoctor/devdoctor/cli/internal/core/provider"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

const ID = "postgres"

type Provider struct{}

func New() Provider {
	return Provider{}
}

func (Provider) ID() string {
	return ID
}

func (Provider) Name() string {
	return "PostgreSQL"
}

func (Provider) Version() string {
	return "0.1.0"
}

func (Provider) Type() provider.ProviderType {
	return provider.TypeDatabase
}

func (Provider) Detect(_ context.Context, _ coredetect.Workspace) provider.DetectionResult {
	return provider.DetectionResult{ProviderID: ID}
}

func (Provider) Checks(_ context.Context, cfg config.Config, _ coredetect.Facts) []checks.Check {
	severity := severityFor(cfg, "postgres.ready", engine.SeverityError)
	return []checks.Check{checks.FuncCheck{
		CheckID:       "postgres.ready",
		CheckName:     "PostgreSQL ready",
		CheckCategory: "postgres",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.NetworkLocalhost, capability.DatabaseConnectLocal},
		RunFunc: func(context.Context, checks.Runtime, coredetect.Facts) engine.CheckResult {
			return readyResult("postgres.ready", "postgres", postgresPort(cfg), severity)
		},
	}}
}

func (Provider) Fixers(context.Context, config.Config, coredetect.Facts) []fixers.Fixer {
	return nil
}

func (Provider) Capabilities() []provider.Capability {
	return []provider.Capability{capability.NetworkLocalhost, capability.DatabaseConnectLocal}
}

func (Provider) SupportedPlatforms() []provider.PlatformConstraint {
	return provider.SupportedDesktopPlatforms()
}

func postgresPort(cfg config.Config) int {
	if service, ok := cfg.Services["postgres"]; ok && service.Port > 0 {
		return service.Port
	}
	for name, service := range cfg.Services {
		if (name == "db" || service.Service == "postgres" || service.Service == "db") && service.Port > 0 {
			return service.Port
		}
	}
	return 5432
}

func readyResult(id, category string, port int, severity engine.Severity) engine.CheckResult {
	address := fmt.Sprintf("127.0.0.1:%d", port)
	conn, err := net.DialTimeout("tcp", address, 500*time.Millisecond)
	if err != nil {
		return engine.CheckResult{
			ID:           id,
			ProviderID:   ID,
			ProviderType: string(provider.TypeDatabase),
			Capabilities: []string{string(capability.NetworkLocalhost), string(capability.DatabaseConnectLocal)},
			Category:     category,
			Status:       engine.StatusFail,
			Severity:     severity,
			Message:      "PostgreSQL localhost TCP connection failed",
			Evidence: []engine.Evidence{
				{Key: "port_number", Value: port, Sensitivity: engine.SensitivityLocalMachineMetadata},
				{Key: "credentials_exposed", Value: false, Sensitivity: engine.SensitivityPublicMetadata},
			},
		}
	}
	_ = conn.Close()
	return engine.CheckResult{
		ID:           id,
		ProviderID:   ID,
		ProviderType: string(provider.TypeDatabase),
		Capabilities: []string{string(capability.NetworkLocalhost), string(capability.DatabaseConnectLocal)},
		Category:     category,
		Status:       engine.StatusPass,
		Severity:     severity,
		Message:      "PostgreSQL accepts localhost TCP connections",
		Evidence: []engine.Evidence{
			{Key: "port_number", Value: port, Sensitivity: engine.SensitivityLocalMachineMetadata},
			{Key: "credentials_exposed", Value: false, Sensitivity: engine.SensitivityPublicMetadata},
		},
	}
}

func severityFor(cfg config.Config, id string, fallback engine.Severity) engine.Severity {
	for _, check := range cfg.Checks {
		if check.ID == id {
			return engine.Severity(check.Severity)
		}
	}
	return fallback
}
