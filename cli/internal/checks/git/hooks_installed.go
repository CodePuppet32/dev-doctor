package git

import (
	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

func HooksInstalled(severity engine.Severity) engine.CheckResult {
	return engine.CheckResult{
		ID:       "git.hooks_installed",
		Category: "git",
		Status:   engine.StatusSkip,
		Severity: severity,
		Message:  "git hook detection is deferred",
	}
}
