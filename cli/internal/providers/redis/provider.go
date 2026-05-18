package redis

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

const ID = "redis"

type Provider struct{}

func New() Provider {
	return Provider{}
}

func (Provider) ID() string {
	return ID
}

func (Provider) Name() string {
	return "Redis"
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
	severity := severityFor(cfg, "redis.ready", engine.SeverityWarning)
	return []checks.Check{checks.FuncCheck{
		CheckID:       "redis.ready",
		CheckName:     "Redis ready",
		CheckCategory: "redis",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.NetworkLocalhost, capability.DatabaseConnectLocal},
		RunFunc: func(context.Context, checks.Runtime, coredetect.Facts) engine.CheckResult {
			return readyResult(redisPort(cfg), severity)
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

func redisPort(cfg config.Config) int {
	if service, ok := cfg.Services["redis"]; ok && service.Port > 0 {
		return service.Port
	}
	for _, service := range cfg.Services {
		if service.Service == "redis" && service.Port > 0 {
			return service.Port
		}
	}
	return 6379
}

func readyResult(port int, severity engine.Severity) engine.CheckResult {
	address := fmt.Sprintf("127.0.0.1:%d", port)
	conn, err := net.DialTimeout("tcp", address, 500*time.Millisecond)
	if err != nil {
		return engine.CheckResult{
			ID:           "redis.ready",
			ProviderID:   ID,
			ProviderType: string(provider.TypeDatabase),
			Capabilities: []string{string(capability.NetworkLocalhost), string(capability.DatabaseConnectLocal)},
			Category:     "redis",
			Status:       engine.StatusFail,
			Severity:     severity,
			Message:      "Redis localhost TCP connection failed",
			Evidence: []engine.Evidence{
				{Key: "port_number", Value: port, Sensitivity: engine.SensitivityLocalMachineMetadata},
				{Key: "credentials_exposed", Value: false, Sensitivity: engine.SensitivityPublicMetadata},
			},
		}
	}
	_ = conn.Close()
	return engine.CheckResult{
		ID:           "redis.ready",
		ProviderID:   ID,
		ProviderType: string(provider.TypeDatabase),
		Capabilities: []string{string(capability.NetworkLocalhost), string(capability.DatabaseConnectLocal)},
		Category:     "redis",
		Status:       engine.StatusPass,
		Severity:     severity,
		Message:      "Redis accepts localhost TCP connections",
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
