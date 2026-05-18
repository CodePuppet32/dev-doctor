package runtime

import (
	"context"
	"os/exec"
	"strings"
	"time"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

func NodeVersion(root string, cfg config.NodeRuntimeConfig, severity engine.Severity) engine.CheckResult {
	if !cfg.Required && cfg.Version == "" {
		return engine.CheckResult{
			ID:       "node.version",
			Category: "node",
			Status:   engine.StatusNotApplicable,
			Severity: engine.SeverityInfo,
			Message:  "node runtime is not required",
		}
	}

	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, "node", "--version")
	cmd.Dir = root
	out, err := cmd.Output()
	if err != nil {
		return engine.CheckResult{
			ID:             "node.version",
			Category:       "node",
			Status:         engine.StatusFail,
			Severity:       severity,
			Message:        "node executable was not found or did not run",
			SuggestedFixID: "node.install_manual",
		}
	}

	found := strings.TrimSpace(strings.TrimPrefix(string(out), "v"))
	if cfg.Version == "" || versionMatches(found, cfg.Version) {
		return engine.CheckResult{
			ID:       "node.version",
			Category: "node",
			Status:   engine.StatusPass,
			Severity: severity,
			Message:  "node version satisfies config",
			Evidence: []engine.Evidence{{
				Key:         "node_version",
				Value:       found,
				Sensitivity: engine.SensitivityLocalMachineMetadata,
			}},
		}
	}

	return engine.CheckResult{
		ID:       "node.version",
		Category: "node",
		Status:   engine.StatusFail,
		Severity: severity,
		Message:  "node version does not satisfy config",
		Evidence: []engine.Evidence{
			{Key: "expected", Value: cfg.Version, Sensitivity: engine.SensitivityRepoMetadata},
			{Key: "found", Value: found, Sensitivity: engine.SensitivityLocalMachineMetadata},
		},
		SuggestedFixID: "node.version_manual",
	}
}

func versionMatches(found, expected string) bool {
	expected = strings.TrimSpace(strings.TrimPrefix(expected, "v"))
	if strings.HasSuffix(expected, ".x") {
		return strings.Split(found, ".")[0] == strings.TrimSuffix(expected, ".x")
	}
	return found == expected
}
