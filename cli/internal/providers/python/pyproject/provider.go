package pyproject

import (
	"context"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/core/capability"
	"github.com/devdoctor/devdoctor/cli/internal/core/checks"
	coredetect "github.com/devdoctor/devdoctor/cli/internal/core/detect"
	"github.com/devdoctor/devdoctor/cli/internal/core/fixers"
	"github.com/devdoctor/devdoctor/cli/internal/core/provider"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
	"github.com/devdoctor/devdoctor/cli/internal/providers/python/common"
)

const ID = "pyproject"

type Provider struct{}

func New() Provider {
	return Provider{}
}

func (Provider) ID() string {
	return ID
}

func (Provider) Name() string {
	return "Python pyproject"
}

func (Provider) Version() string {
	return "0.1.0"
}

func (Provider) Type() provider.ProviderType {
	return provider.TypeRepo
}

func (Provider) Capabilities() []provider.Capability {
	return []provider.Capability{capability.FilesystemRead}
}

func (Provider) SupportedPlatforms() []provider.PlatformConstraint {
	return provider.SupportedDesktopPlatforms()
}

func (p Provider) Detect(_ context.Context, workspace coredetect.Workspace) provider.DetectionResult {
	info := common.ParsePyProject(workspace.Root())
	facts := []coredetect.ProjectFact{
		common.Fact(ID, "python_pyproject_present", info.Present, engine.SensitivityRepoMetadata),
		common.Fact(ID, "python_pyproject_valid", info.Valid, engine.SensitivityRepoMetadata),
	}
	if info.ProjectName != "" {
		facts = append(facts, common.Fact(ID, "python_project_name_present", true, engine.SensitivityRepoMetadata))
	}
	if info.RequiresPython != "" {
		facts = append(facts, common.Fact(ID, "python_requires_python", info.RequiresPython, engine.SensitivityRepoMetadata))
	}
	if info.DependencyCount > 0 {
		facts = append(facts, common.Fact(ID, "python_dependency_count", info.DependencyCount, engine.SensitivityRepoMetadata))
	}
	return provider.DetectionResult{ProviderID: p.ID(), Detected: info.Present, Facts: facts}
}

func (Provider) Checks(_ context.Context, cfg config.Config, _ coredetect.Facts) []checks.Check {
	return []checks.Check{
		presentCheck(cfg),
		validCheck(cfg),
		requiresPythonCheck(cfg),
		toolingConfiguredCheck(cfg),
	}
}

func (Provider) Fixers(context.Context, config.Config, coredetect.Facts) []fixers.Fixer {
	return nil
}

func presentCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.pyproject.present", engine.SeverityWarning)
	return checks.FuncCheck{
		CheckID:       "python.pyproject.present",
		CheckName:     "pyproject.toml present",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.FilesystemRead},
		RunFunc: func(_ context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			info := common.ParsePyProject(runtime.Root())
			status := engine.StatusPass
			message := "pyproject.toml is present"
			if !info.Present {
				status = engine.StatusFail
				message = "pyproject.toml is missing"
			}
			return engine.CheckResult{
				ID:           "python.pyproject.present",
				ProviderID:   ID,
				ProviderType: string(provider.TypeRepo),
				Capabilities: []string{string(capability.FilesystemRead)},
				Category:     "python",
				Status:       status,
				Severity:     severity,
				Message:      message,
				Evidence:     []engine.Evidence{common.Evidence("pyproject_present", info.Present, engine.SensitivityRepoMetadata)},
			}
		},
	}
}

func validCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.pyproject.valid", engine.SeverityError)
	return checks.FuncCheck{
		CheckID:       "python.pyproject.valid",
		CheckName:     "pyproject.toml valid",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.FilesystemRead},
		RunFunc: func(_ context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			info := common.ParsePyProject(runtime.Root())
			if !info.Present {
				return engine.CheckResult{
					ID:           "python.pyproject.valid",
					ProviderID:   ID,
					ProviderType: string(provider.TypeRepo),
					Category:     "python",
					Status:       engine.StatusNotApplicable,
					Severity:     engine.SeverityInfo,
					Message:      "pyproject.toml is not present",
				}
			}
			status := engine.StatusPass
			message := "pyproject.toml has valid basic structure"
			if !info.Valid {
				status = engine.StatusFail
				message = "pyproject.toml has invalid basic structure"
			}
			return engine.CheckResult{
				ID:           "python.pyproject.valid",
				ProviderID:   ID,
				ProviderType: string(provider.TypeRepo),
				Capabilities: []string{string(capability.FilesystemRead)},
				Category:     "python",
				Status:       status,
				Severity:     severity,
				Message:      message,
				Evidence: []engine.Evidence{
					common.Evidence("pyproject_valid", info.Valid, engine.SensitivityRepoMetadata),
					common.Evidence("dependency_count", info.DependencyCount, engine.SensitivityRepoMetadata),
					common.Evidence("optional_dependency_group_count", len(info.OptionalGroups), engine.SensitivityRepoMetadata),
				},
			}
		},
	}
}

func requiresPythonCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.requires_python.present", engine.SeverityWarning)
	return checks.FuncCheck{
		CheckID:       "python.requires_python.present",
		CheckName:     "requires-python present",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.FilesystemRead},
		RunFunc: func(_ context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			info := common.ParsePyProject(runtime.Root())
			present := info.RequiresPython != "" || cfg.Runtime.Python.Version != ""
			status := engine.StatusPass
			message := "Python version requirement is present"
			if !present {
				status = engine.StatusFail
				message = "Python version requirement is missing"
			}
			return engine.CheckResult{
				ID:           "python.requires_python.present",
				ProviderID:   ID,
				ProviderType: string(provider.TypeRepo),
				Capabilities: []string{string(capability.FilesystemRead)},
				Category:     "python",
				Status:       status,
				Severity:     severity,
				Message:      message,
				Evidence:     []engine.Evidence{common.Evidence("requires_python_present", present, engine.SensitivityRepoMetadata)},
			}
		},
	}
}

func toolingConfiguredCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.tooling.configured", engine.SeverityWarning)
	return checks.FuncCheck{
		CheckID:       "python.tooling.configured",
		CheckName:     "Python tooling configured",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.FilesystemRead},
		RunFunc: func(_ context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			info := common.ParsePyProject(runtime.Root())
			count := 0
			for _, present := range info.Tools {
				if present {
					count++
				}
			}
			configured := count > 0
			status := engine.StatusPass
			message := "Python tool configuration was detected"
			if !configured {
				status = engine.StatusFail
				message = "Python tool configuration was not detected"
			}
			return engine.CheckResult{
				ID:           "python.tooling.configured",
				ProviderID:   ID,
				ProviderType: string(provider.TypeRepo),
				Capabilities: []string{string(capability.FilesystemRead)},
				Category:     "python",
				Status:       status,
				Severity:     severity,
				Message:      message,
				Evidence: []engine.Evidence{
					common.Evidence("tooling_configured", configured, engine.SensitivityRepoMetadata),
					common.Evidence("tool_config_count", count, engine.SensitivityRepoMetadata),
					common.Evidence("ruff_configured", info.Tools["ruff"], engine.SensitivityRepoMetadata),
					common.Evidence("pytest_configured", info.Tools["pytest"], engine.SensitivityRepoMetadata),
					common.Evidence("mypy_configured", info.Tools["mypy"], engine.SensitivityRepoMetadata),
					common.Evidence("pyright_configured", info.Tools["pyright"], engine.SensitivityRepoMetadata),
					common.Evidence("uv_configured", info.Tools["uv"], engine.SensitivityRepoMetadata),
					common.Evidence("poetry_configured", info.Tools["poetry"], engine.SensitivityRepoMetadata),
				},
			}
		},
	}
}
