package package_manager

import (
	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/detect"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

func Detected(root string, cfg config.PackageManagerConfig, severity engine.Severity) engine.CheckResult {
	detected := detect.DetectPackageManager(root)
	if cfg.Name == "" && !cfg.Required {
		return engine.CheckResult{
			ID:       "package_manager.detected",
			Category: "package_manager",
			Status:   engine.StatusNotApplicable,
			Severity: engine.SeverityInfo,
			Message:  "package manager is not required",
		}
	}
	if detected == "" {
		return engine.CheckResult{
			ID:             "package_manager.detected",
			Category:       "package_manager",
			Status:         engine.StatusFail,
			Severity:       severity,
			Message:        "no supported package manager lockfile was detected",
			SuggestedFixID: "package_manager.install_deps",
		}
	}
	if cfg.Name == "" || detected == cfg.Name {
		return engine.CheckResult{
			ID:       "package_manager.detected",
			Category: "package_manager",
			Status:   engine.StatusPass,
			Severity: severity,
			Message:  "package manager lockfile was detected",
			Evidence: []engine.Evidence{{
				Key:         "package_manager",
				Value:       detected,
				Sensitivity: engine.SensitivityRepoMetadata,
			}},
		}
	}
	return engine.CheckResult{
		ID:       "package_manager.detected",
		Category: "package_manager",
		Status:   engine.StatusFail,
		Severity: severity,
		Message:  "detected package manager does not match config",
		Evidence: []engine.Evidence{
			{Key: "expected", Value: cfg.Name, Sensitivity: engine.SensitivityRepoMetadata},
			{Key: "found", Value: detected, Sensitivity: engine.SensitivityRepoMetadata},
		},
		SuggestedFixID: "package_manager.install_deps",
	}
}
