package git

import (
	"context"
	"os"
	"path/filepath"
	"strings"

	legacygit "github.com/devdoctor/devdoctor/cli/internal/checks/git"
	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/core/capability"
	"github.com/devdoctor/devdoctor/cli/internal/core/checks"
	coredetect "github.com/devdoctor/devdoctor/cli/internal/core/detect"
	"github.com/devdoctor/devdoctor/cli/internal/core/fixers"
	"github.com/devdoctor/devdoctor/cli/internal/core/provider"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

const ID = "git"

type Provider struct{}

func New() Provider {
	return Provider{}
}

func (Provider) ID() string {
	return ID
}

func (Provider) Name() string {
	return "Git"
}

func (Provider) Version() string {
	return "0.1.0"
}

func (Provider) Type() provider.ProviderType {
	return provider.TypeRepo
}

func (Provider) Detect(_ context.Context, workspace coredetect.Workspace) provider.DetectionResult {
	root := workspace.Root()
	facts := []coredetect.ProjectFact{}
	if exists(filepath.Join(root, ".git")) {
		facts = append(facts, fact("git_repo_root", root, engine.SensitivityLocalMachineMetadata))
	}
	if remote := redactedRemote(filepath.Join(root, ".git", "config")); remote != "" {
		facts = append(facts, fact("git_remote", remote, engine.SensitivityRepoMetadata))
	}
	return provider.DetectionResult{ProviderID: ID, Detected: len(facts) > 0, Facts: facts}
}

func (Provider) Checks(_ context.Context, cfg config.Config, _ coredetect.Facts) []checks.Check {
	severity := severityFor(cfg, "git.hooks_installed", engine.SeverityWarning)
	return []checks.Check{checks.FuncCheck{
		CheckID:       "git.hooks_installed",
		CheckName:     "Git hooks installed",
		CheckCategory: "git",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.FilesystemRead},
		RunFunc: func(context.Context, checks.Runtime, coredetect.Facts) engine.CheckResult {
			result := legacygit.HooksInstalled(severity)
			result.ProviderID = ID
			result.ProviderType = string(provider.TypeRepo)
			result.Capabilities = []string{string(capability.FilesystemRead)}
			return result
		},
	}}
}

func (Provider) Fixers(context.Context, config.Config, coredetect.Facts) []fixers.Fixer {
	return nil
}

func (Provider) Capabilities() []provider.Capability {
	return []provider.Capability{capability.FilesystemRead}
}

func (Provider) SupportedPlatforms() []provider.PlatformConstraint {
	return provider.SupportedDesktopPlatforms()
}

func redactedRemote(path string) string {
	data, err := os.ReadFile(path)
	if err != nil {
		return ""
	}
	for _, line := range strings.Split(string(data), "\n") {
		line = strings.TrimSpace(line)
		if !strings.HasPrefix(line, "url = ") {
			continue
		}
		value := strings.TrimSpace(strings.TrimPrefix(line, "url = "))
		if strings.Contains(value, "@") && strings.Contains(value, "://") {
			parts := strings.SplitN(value, "://", 2)
			afterScheme := strings.SplitN(parts[1], "@", 2)
			if len(afterScheme) == 2 {
				return parts[0] + "://<redacted>@" + afterScheme[1]
			}
		}
		return value
	}
	return ""
}

func exists(path string) bool {
	_, err := os.Stat(path)
	return err == nil
}

func fact(key string, value any, sensitivity engine.Sensitivity) coredetect.ProjectFact {
	return coredetect.ProjectFact{Key: key, Value: value, ProviderID: ID, Sensitivity: sensitivity}
}

func severityFor(cfg config.Config, id string, fallback engine.Severity) engine.Severity {
	for _, check := range cfg.Checks {
		if check.ID == id {
			return engine.Severity(check.Severity)
		}
	}
	return fallback
}
