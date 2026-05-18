package quality

import (
	"context"
	"path/filepath"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/core/capability"
	"github.com/devdoctor/devdoctor/cli/internal/core/checks"
	coredetect "github.com/devdoctor/devdoctor/cli/internal/core/detect"
	"github.com/devdoctor/devdoctor/cli/internal/core/execution"
	"github.com/devdoctor/devdoctor/cli/internal/core/fixers"
	"github.com/devdoctor/devdoctor/cli/internal/core/provider"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
	"github.com/devdoctor/devdoctor/cli/internal/providers/python/common"
)

const ID = "python_quality"

type Provider struct{}

func New() Provider {
	return Provider{}
}

func (Provider) ID() string {
	return ID
}

func (Provider) Name() string {
	return "Python quality tooling"
}

func (Provider) Version() string {
	return "0.1.0"
}

func (Provider) Type() provider.ProviderType {
	return provider.TypeTest
}

func (Provider) Capabilities() []provider.Capability {
	return []provider.Capability{capability.FilesystemRead, capability.ProcessExecReadOnly, capability.ProcessExecRepoCommand}
}

func (Provider) SupportedPlatforms() []provider.PlatformConstraint {
	return provider.SupportedDesktopPlatforms()
}

func (p Provider) Detect(_ context.Context, workspace coredetect.Workspace) provider.DetectionResult {
	root := workspace.Root()
	info := common.ParsePyProject(root)
	facts := []coredetect.ProjectFact{}
	for _, tool := range []string{"ruff", "pytest", "mypy", "pyright", "basedpyright", "coverage", "uv", "poetry"} {
		if info.Tools[tool] || common.HasDependency(root, tool) {
			facts = append(facts, common.Fact(ID, "python_tool_"+tool+"_configured", true, engine.SensitivityRepoMetadata))
		}
	}
	if common.Exists(filepath.Join(root, "tox.ini")) {
		facts = append(facts, common.Fact(ID, "python_tool_tox_configured", true, engine.SensitivityRepoMetadata))
	}
	if common.Exists(filepath.Join(root, "noxfile.py")) {
		facts = append(facts, common.Fact(ID, "python_tool_nox_configured", true, engine.SensitivityRepoMetadata))
	}
	if common.Exists(filepath.Join(root, ".pre-commit-config.yaml")) || common.Exists(filepath.Join(root, ".pre-commit-config.yml")) {
		facts = append(facts, common.Fact(ID, "python_tool_precommit_configured", true, engine.SensitivityRepoMetadata))
	}
	return provider.DetectionResult{ProviderID: p.ID(), Detected: len(facts) > 0, Facts: facts}
}

func (Provider) Checks(_ context.Context, cfg config.Config, _ coredetect.Facts) []checks.Check {
	return []checks.Check{
		configuredCheck(cfg, "python.ruff.configured", "ruff", engine.SeverityWarning),
		availableCheck(cfg, "python.ruff.available", "ruff", engine.SeverityWarning),
		configuredCheck(cfg, "python.pytest.configured", "pytest", engine.SeverityWarning),
		availableCheck(cfg, "python.pytest.available", "pytest", engine.SeverityWarning),
		typecheckConfiguredCheck(cfg),
		precommitConfiguredCheck(cfg),
	}
}

func (Provider) Fixers(_ context.Context, cfg config.Config, facts coredetect.Facts) []fixers.Fixer {
	return []fixers.Fixer{
		commandPlanFixer("python.quality.ruff_check", "Run Ruff", engine.FixRiskRepoCommandRequiresConsent, qualityArgv(cfg, facts, "lint")),
		commandPlanFixer("python.quality.pytest", "Run pytest", engine.FixRiskRepoCommandRequiresConsent, qualityArgv(cfg, facts, "test")),
		commandPlanFixer("python.quality.typecheck", "Run Python typecheck", engine.FixRiskRepoCommandRequiresConsent, qualityArgv(cfg, facts, "typecheck")),
	}
}

func configuredCheck(cfg config.Config, id string, tool string, fallback engine.Severity) checks.Check {
	severity := common.SeverityFor(cfg, id, fallback)
	return checks.FuncCheck{
		CheckID:       id,
		CheckName:     "Python " + tool + " configured",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.FilesystemRead},
		RunFunc: func(_ context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			configured := isToolConfigured(runtime.Root(), tool)
			status := engine.StatusPass
			message := tool + " is configured"
			if !configured {
				status = engine.StatusFail
				message = tool + " is not configured"
			}
			return engine.CheckResult{
				ID:           id,
				ProviderID:   ID,
				ProviderType: string(provider.TypeTest),
				Capabilities: []string{string(capability.FilesystemRead)},
				Category:     "python",
				Status:       status,
				Severity:     severity,
				Message:      message,
				Evidence:     []engine.Evidence{common.Evidence(tool+"_configured", configured, engine.SensitivityRepoMetadata)},
			}
		},
	}
}

func availableCheck(cfg config.Config, id string, tool string, fallback engine.Severity) checks.Check {
	severity := common.SeverityFor(cfg, id, fallback)
	return checks.FuncCheck{
		CheckID:       id,
		CheckName:     "Python " + tool + " available",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.ProcessExecReadOnly},
		RunFunc: func(_ context.Context, _ checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			_, available := common.FindOnPATH(tool)
			status := engine.StatusPass
			message := tool + " executable is available"
			if !available {
				status = engine.StatusFail
				message = tool + " executable is not available"
			}
			return engine.CheckResult{
				ID:           id,
				ProviderID:   ID,
				ProviderType: string(provider.TypeTest),
				Capabilities: []string{string(capability.ProcessExecReadOnly)},
				Category:     "python",
				Status:       status,
				Severity:     severity,
				Message:      message,
				Evidence:     []engine.Evidence{common.Evidence(tool+"_available", available, engine.SensitivityLocalMachineMetadata)},
			}
		},
	}
}

func typecheckConfiguredCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.typecheck.configured", engine.SeverityWarning)
	return checks.FuncCheck{
		CheckID:       "python.typecheck.configured",
		CheckName:     "Python typecheck configured",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.FilesystemRead},
		RunFunc: func(_ context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			root := runtime.Root()
			configured := isToolConfigured(root, "mypy") || isToolConfigured(root, "pyright") || isToolConfigured(root, "basedpyright")
			status := engine.StatusPass
			message := "Python typechecker is configured"
			if !configured {
				status = engine.StatusFail
				message = "Python typechecker is not configured"
			}
			return engine.CheckResult{
				ID:           "python.typecheck.configured",
				ProviderID:   ID,
				ProviderType: string(provider.TypeTest),
				Capabilities: []string{string(capability.FilesystemRead)},
				Category:     "python",
				Status:       status,
				Severity:     severity,
				Message:      message,
				Evidence: []engine.Evidence{
					common.Evidence("typecheck_configured", configured, engine.SensitivityRepoMetadata),
					common.Evidence("mypy_configured", isToolConfigured(root, "mypy"), engine.SensitivityRepoMetadata),
					common.Evidence("pyright_configured", isToolConfigured(root, "pyright"), engine.SensitivityRepoMetadata),
					common.Evidence("basedpyright_configured", isToolConfigured(root, "basedpyright"), engine.SensitivityRepoMetadata),
				},
			}
		},
	}
}

func precommitConfiguredCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.precommit.configured", engine.SeverityWarning)
	return checks.FuncCheck{
		CheckID:       "python.precommit.configured",
		CheckName:     "pre-commit configured",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.FilesystemRead},
		RunFunc: func(_ context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			configured := common.Exists(filepath.Join(runtime.Root(), ".pre-commit-config.yaml")) ||
				common.Exists(filepath.Join(runtime.Root(), ".pre-commit-config.yml"))
			status := engine.StatusPass
			message := "pre-commit is configured"
			if !configured {
				status = engine.StatusFail
				message = "pre-commit is not configured"
			}
			return engine.CheckResult{
				ID:           "python.precommit.configured",
				ProviderID:   ID,
				ProviderType: string(provider.TypeTest),
				Capabilities: []string{string(capability.FilesystemRead)},
				Category:     "python",
				Status:       status,
				Severity:     severity,
				Message:      message,
				Evidence:     []engine.Evidence{common.Evidence("precommit_configured", configured, engine.SensitivityRepoMetadata)},
			}
		},
	}
}

func isToolConfigured(root string, tool string) bool {
	info := common.ParsePyProject(root)
	if info.Tools[tool] || common.HasDependency(root, tool) {
		return true
	}
	switch tool {
	case "pytest":
		return common.Exists(filepath.Join(root, "pytest.ini")) || common.Exists(filepath.Join(root, "tox.ini"))
	case "ruff":
		return common.Exists(filepath.Join(root, "ruff.toml")) || common.Exists(filepath.Join(root, ".ruff.toml"))
	case "mypy":
		return common.Exists(filepath.Join(root, "mypy.ini")) || common.Exists(filepath.Join(root, ".mypy.ini"))
	case "pyright":
		return common.Exists(filepath.Join(root, "pyrightconfig.json"))
	default:
		return false
	}
}

func commandPlanFixer(id string, name string, risk engine.FixRisk, argv []string) fixers.Fixer {
	return fixers.FuncFixer{
		FixerID:      id,
		FixerName:    name,
		FixerRisk:    risk,
		RequiredCaps: []capability.Capability{capability.ProcessExecRepoCommand},
		PlanFunc: func(context.Context, engine.CheckResult, coredetect.Facts) engine.FixPlanItem {
			if len(argv) == 0 {
				return engine.FixPlanItem{}
			}
			return engine.FixPlanItem{
				ID:      id,
				Risk:    risk,
				Preview: name + " is a repo command and requires explicit consent",
				Commands: []engine.CommandPreview{{
					Argv:            argv,
					CWD:             ".",
					RequiresNetwork: false,
					Source:          string(execution.SourceBuiltIn),
					Consent:         string(execution.ConsentAlways),
				}},
				Manual:   true,
				CanApply: false,
			}
		},
	}
}

func qualityArgv(cfg config.Config, facts coredetect.Facts, kind string) []string {
	var configured config.PythonQualityCommandSpec
	switch kind {
	case "lint":
		configured = cfg.Python.Quality.Lint.Command
	case "test":
		configured = cfg.Python.Quality.Test.Command
	case "typecheck":
		configured = cfg.Python.Quality.Typecheck.Command
	}
	if len(configured.Argv) > 0 {
		return append([]string(nil), configured.Argv...)
	}
	manager, _ := facts.String("python_package_manager_detected")
	if cfg.Python.PackageManager.Preferred != "" && cfg.Python.PackageManager.Preferred != "auto" {
		manager = cfg.Python.PackageManager.Preferred
	}
	switch kind {
	case "lint":
		if manager == "uv" {
			return []string{"uv", "run", "ruff", "check", "."}
		}
		if manager == "poetry" {
			return []string{"poetry", "run", "ruff", "check", "."}
		}
		return []string{"python", "-m", "ruff", "check", "."}
	case "test":
		if manager == "uv" {
			return []string{"uv", "run", "pytest"}
		}
		if manager == "poetry" {
			return []string{"poetry", "run", "pytest"}
		}
		return []string{"python", "-m", "pytest"}
	case "typecheck":
		if manager == "uv" {
			return []string{"uv", "run", "pyright"}
		}
		if manager == "poetry" {
			return []string{"poetry", "run", "pyright"}
		}
		return []string{"python", "-m", "mypy", "."}
	default:
		return nil
	}
}
