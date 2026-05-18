package environment

import (
	"context"
	"os"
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

const ID = "python_environment"

type Provider struct{}

func New() Provider {
	return Provider{}
}

func (Provider) ID() string {
	return ID
}

func (Provider) Name() string {
	return "Python environment"
}

func (Provider) Version() string {
	return "0.1.0"
}

func (Provider) Type() provider.ProviderType {
	return provider.TypeEnvironment
}

func (Provider) Capabilities() []provider.Capability {
	return []provider.Capability{
		capability.FilesystemRead,
		capability.FilesystemWriteLocalNonDestructive,
		capability.ProcessExecReadOnly,
	}
}

func (Provider) SupportedPlatforms() []provider.PlatformConstraint {
	return provider.SupportedDesktopPlatforms()
}

func (p Provider) Detect(_ context.Context, workspace coredetect.Workspace) provider.DetectionResult {
	root := workspace.Root()
	facts := []coredetect.ProjectFact{}
	for _, rel := range []string{".venv", "venv"} {
		if common.Exists(filepath.Join(root, rel)) {
			facts = append(facts,
				common.Fact(ID, "python_venv_present", true, engine.SensitivityRepoMetadata),
				common.Fact(ID, "python_venv_path", rel, engine.SensitivityRepoMetadata),
			)
			break
		}
	}
	if os.Getenv("VIRTUAL_ENV") != "" {
		facts = append(facts, common.Fact(ID, "python_venv_active", true, engine.SensitivityLocalMachineMetadata))
	}
	if os.Getenv("CONDA_PREFIX") != "" {
		facts = append(facts, common.Fact(ID, "python_conda_env_active", true, engine.SensitivityLocalMachineMetadata))
	}
	if common.GitignoreHas(root, ".venv") {
		facts = append(facts, common.Fact(ID, "python_venv_ignored_by_git", true, engine.SensitivityRepoMetadata))
	}
	return provider.DetectionResult{ProviderID: p.ID(), Detected: len(facts) > 0, Facts: facts}
}

func (Provider) Checks(_ context.Context, cfg config.Config, _ coredetect.Facts) []checks.Check {
	return []checks.Check{
		venvExistsCheck(cfg),
		venvActiveCheck(cfg),
		venvMatchesProjectCheck(cfg),
		venvIgnoredByGitCheck(cfg),
	}
}

func (Provider) Fixers(_ context.Context, cfg config.Config, facts coredetect.Facts) []fixers.Fixer {
	return []fixers.Fixer{fixers.FuncFixer{
		FixerID:      "python.venv.create",
		FixerName:    "Create Python virtual environment",
		FixerRisk:    engine.FixRiskLocalWriteNonDestructive,
		RequiredCaps: []capability.Capability{capability.FilesystemWriteLocalNonDestructive, capability.ProcessExecRepoCommand},
		PlanFunc: func(context.Context, engine.CheckResult, coredetect.Facts) engine.FixPlanItem {
			venvPath := common.VenvPath(cfg)
			if facts.Bool("python_venv_present") {
				return engine.FixPlanItem{}
			}
			argv := []string{"python", "-m", "venv", venvPath}
			if cfg.Python.Environment.Manager == "uv" || factsString(facts, "python_package_manager_detected") == "uv" {
				argv = []string{"uv", "venv", venvPath}
			}
			return engine.FixPlanItem{
				ID:      "python.venv.create",
				Risk:    engine.FixRiskLocalWriteNonDestructive,
				Preview: "create " + venvPath + " if it does not exist; activate with `source " + venvPath + "/bin/activate` after creation",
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
	}}
}

func venvExistsCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.venv.exists", engine.SeverityError)
	return checks.FuncCheck{
		CheckID:       "python.venv.exists",
		CheckName:     "Python virtual environment exists",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.FilesystemRead},
		RunFunc: func(_ context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			venvPath := common.VenvPath(cfg)
			exists := common.Exists(filepath.Join(runtime.Root(), venvPath))
			status := engine.StatusPass
			message := "Python virtual environment exists"
			suggestedFix := ""
			if !exists {
				status = engine.StatusFail
				message = "Python virtual environment is missing"
				suggestedFix = "python.venv.create"
			}
			return engine.CheckResult{
				ID:             "python.venv.exists",
				ProviderID:     ID,
				ProviderType:   string(provider.TypeEnvironment),
				Capabilities:   []string{string(capability.FilesystemRead)},
				Category:       "python",
				Status:         status,
				Severity:       severity,
				Message:        message,
				SuggestedFixID: suggestedFix,
				Evidence: []engine.Evidence{
					common.Evidence("venv_path", venvPath, engine.SensitivityRepoMetadata),
					common.Evidence("venv_exists", exists, engine.SensitivityRepoMetadata),
				},
			}
		},
	}
}

func venvActiveCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.venv.active", engine.SeverityWarning)
	return checks.FuncCheck{
		CheckID:       "python.venv.active",
		CheckName:     "Python virtual environment active",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.ProcessExecReadOnly},
		RunFunc: func(_ context.Context, _ checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			active := os.Getenv("VIRTUAL_ENV") != "" || os.Getenv("CONDA_PREFIX") != ""
			status := engine.StatusPass
			message := "a Python environment is active"
			if !active {
				status = engine.StatusFail
				message = "no Python virtual environment is active"
			}
			if !cfg.Python.Environment.RequireActive && !active {
				status = engine.StatusNotApplicable
				message = "active Python environment is not required by config"
			}
			return engine.CheckResult{
				ID:           "python.venv.active",
				ProviderID:   ID,
				ProviderType: string(provider.TypeEnvironment),
				Capabilities: []string{string(capability.ProcessExecReadOnly)},
				Category:     "python",
				Status:       status,
				Severity:     severity,
				Message:      message,
				Evidence:     []engine.Evidence{common.Evidence("venv_active", active, engine.SensitivityLocalMachineMetadata)},
			}
		},
	}
}

func venvMatchesProjectCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.venv.matches_project", engine.SeverityWarning)
	return checks.FuncCheck{
		CheckID:       "python.venv.matches_project",
		CheckName:     "Python virtual environment matches project",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.ProcessExecReadOnly},
		RunFunc: func(_ context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			active := os.Getenv("VIRTUAL_ENV") != ""
			matches := common.ActiveVenvMatches(runtime.Root(), common.VenvPath(cfg))
			status := engine.StatusPass
			message := "active virtual environment matches the project environment"
			if !active {
				status = engine.StatusNotApplicable
				message = "no active virtual environment to compare"
			} else if !matches {
				status = engine.StatusFail
				message = "active virtual environment does not match the configured project environment"
			}
			return engine.CheckResult{
				ID:           "python.venv.matches_project",
				ProviderID:   ID,
				ProviderType: string(provider.TypeEnvironment),
				Capabilities: []string{string(capability.ProcessExecReadOnly)},
				Category:     "python",
				Status:       status,
				Severity:     severity,
				Message:      message,
				Evidence: []engine.Evidence{
					common.Evidence("venv_active", active, engine.SensitivityLocalMachineMetadata),
					common.Evidence("venv_matches_project", matches, engine.SensitivityLocalMachineMetadata),
				},
			}
		},
	}
}

func venvIgnoredByGitCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.venv.ignored_by_git", engine.SeverityWarning)
	return checks.FuncCheck{
		CheckID:       "python.venv.ignored_by_git",
		CheckName:     "Python virtual environment ignored by Git",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.FilesystemRead},
		RunFunc: func(_ context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			venvPath := common.VenvPath(cfg)
			ignored := common.GitignoreHas(runtime.Root(), venvPath)
			status := engine.StatusPass
			message := "Python virtual environment path is ignored by Git"
			if !ignored {
				status = engine.StatusFail
				message = "Python virtual environment path is not ignored by Git"
			}
			return engine.CheckResult{
				ID:           "python.venv.ignored_by_git",
				ProviderID:   ID,
				ProviderType: string(provider.TypeEnvironment),
				Capabilities: []string{string(capability.FilesystemRead)},
				Category:     "python",
				Status:       status,
				Severity:     severity,
				Message:      message,
				Evidence: []engine.Evidence{
					common.Evidence("venv_path", venvPath, engine.SensitivityRepoMetadata),
					common.Evidence("venv_ignored_by_git", ignored, engine.SensitivityRepoMetadata),
				},
			}
		},
	}
}

func factsString(facts coredetect.Facts, key string) string {
	value, _ := facts.String(key)
	return value
}
