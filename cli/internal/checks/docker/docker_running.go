package docker

import (
	"context"
	"os/exec"
	"time"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

func Running(root string, services map[string]config.ServiceConfig, severity engine.Severity) engine.CheckResult {
	if len(services) == 0 {
		return engine.CheckResult{
			ID:       "docker.running",
			Category: "docker",
			Status:   engine.StatusNotApplicable,
			Severity: engine.SeverityInfo,
			Message:  "no docker compose services are configured",
		}
	}

	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, "docker", "info")
	cmd.Dir = root
	if err := cmd.Run(); err != nil {
		return engine.CheckResult{
			ID:             "docker.running",
			Category:       "docker",
			Status:         engine.StatusFail,
			Severity:       severity,
			Message:        "docker is not running or is unavailable",
			SuggestedFixID: "docker.start_manual",
		}
	}

	return engine.CheckResult{
		ID:       "docker.running",
		Category: "docker",
		Status:   engine.StatusPass,
		Severity: severity,
		Message:  "docker is running",
	}
}
