package docker

import (
	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

func ComposeServiceConfigured(name string, service config.ServiceConfig, severity engine.Severity) engine.CheckResult {
	if service.ComposeFile == "" || service.Service == "" {
		return engine.CheckResult{
			ID:       "docker.compose_service",
			Category: "docker",
			Status:   engine.StatusFail,
			Severity: severity,
			Message:  "compose service is missing compose_file or service",
			Evidence: []engine.Evidence{{
				Key:         "service_name",
				Value:       name,
				Sensitivity: engine.SensitivityRepoMetadata,
			}},
		}
	}
	return engine.CheckResult{
		ID:       "docker.compose_service",
		Category: "docker",
		Status:   engine.StatusPass,
		Severity: severity,
		Message:  "compose service is configured",
	}
}
