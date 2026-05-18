package runtime

import (
	"context"
	"path/filepath"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/core/capability"
	"github.com/devdoctor/devdoctor/cli/internal/core/checks"
	coredetect "github.com/devdoctor/devdoctor/cli/internal/core/detect"
	"github.com/devdoctor/devdoctor/cli/internal/core/fixers"
	"github.com/devdoctor/devdoctor/cli/internal/core/provider"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
	"github.com/devdoctor/devdoctor/cli/internal/providers/python/common"
)

const ID = "python_runtime"

type Provider struct{}

func New() Provider {
	return Provider{}
}

func (Provider) ID() string {
	return ID
}

func (Provider) Name() string {
	return "Python runtime"
}

func (Provider) Version() string {
	return "0.1.0"
}

func (Provider) Type() provider.ProviderType {
	return provider.TypeLanguageRuntime
}

func (Provider) Capabilities() []provider.Capability {
	return []provider.Capability{capability.FilesystemRead, capability.ProcessExecReadOnly}
}

func (Provider) SupportedPlatforms() []provider.PlatformConstraint {
	return provider.SupportedDesktopPlatforms()
}

func (p Provider) Detect(_ context.Context, workspace coredetect.Workspace) provider.DetectionResult {
	root := workspace.Root()
	facts := []coredetect.ProjectFact{}
	projectDetected := common.ProjectDetected(root)
	facts = append(facts, common.Fact(ID, "python_project_detected", projectDetected, engine.SensitivityRepoMetadata))
	expected := common.ExpectedPythonVersion(root, config.Config{})
	if expected.Version != "" {
		facts = append(facts,
			common.Fact(ID, "python_version_expected", expected.Version, engine.SensitivityRepoMetadata),
			common.Fact(ID, "python_version_source", expected.Source, engine.SensitivityRepoMetadata),
		)
	}
	for _, rel := range []string{".python-version", "runtime.txt", ".tool-versions", "mise.toml", "pyproject.toml"} {
		if common.Exists(filepath.Join(root, rel)) {
			facts = append(facts, common.Fact(ID, "python_version_source_file:"+rel, true, engine.SensitivityRepoMetadata))
		}
	}
	return provider.DetectionResult{ProviderID: p.ID(), Detected: projectDetected || expected.Version != "", Facts: facts}
}

func (Provider) Checks(_ context.Context, cfg config.Config, _ coredetect.Facts) []checks.Check {
	return []checks.Check{
		projectDetectedCheck(cfg),
		runtimeAvailableCheck(cfg),
		versionCheck(cfg),
		versionSourceCheck(cfg),
	}
}

func (Provider) Fixers(_ context.Context, _ config.Config, _ coredetect.Facts) []fixers.Fixer {
	return []fixers.Fixer{fixers.FuncFixer{
		FixerID:      "python.runtime.install_manual",
		FixerName:    "Install Python runtime manually",
		FixerRisk:    engine.FixRiskManualOnly,
		RequiredCaps: []capability.Capability{},
		PlanFunc: func(context.Context, engine.CheckResult, coredetect.Facts) engine.FixPlanItem {
			if _, ok := common.PythonExecutable(); ok {
				return engine.FixPlanItem{}
			}
			return engine.FixPlanItem{
				ID:       "python.runtime.install_manual",
				Risk:     engine.FixRiskManualOnly,
				Preview:  "install Python with your approved local toolchain; DevDoctor does not install global runtimes or edit shell profiles",
				Manual:   true,
				CanApply: false,
			}
		},
	}}
}

func projectDetectedCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.project.detected", engine.SeverityInfo)
	return checks.FuncCheck{
		CheckID:       "python.project.detected",
		CheckName:     "Python project detected",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.FilesystemRead},
		RunFunc: func(_ context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			detected := common.ProjectDetected(runtime.Root())
			status := engine.StatusPass
			message := "Python project signals were detected"
			if !detected {
				status = engine.StatusFail
				message = "no Python project signals were detected"
			}
			return engine.CheckResult{
				ID:           "python.project.detected",
				ProviderID:   ID,
				ProviderType: string(provider.TypeLanguageRuntime),
				Capabilities: []string{string(capability.FilesystemRead)},
				Category:     "python",
				Status:       status,
				Severity:     severity,
				Message:      message,
				Evidence:     []engine.Evidence{common.Evidence("project_detected", detected, engine.SensitivityRepoMetadata)},
			}
		},
	}
}

func runtimeAvailableCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.runtime.available", engine.SeverityError)
	return checks.FuncCheck{
		CheckID:       "python.runtime.available",
		CheckName:     "Python runtime available",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.ProcessExecReadOnly},
		RunFunc: func(_ context.Context, _ checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			executable, ok := common.PythonExecutable()
			evidence := []engine.Evidence{
				common.Evidence("python_executable_found", ok, engine.SensitivityLocalMachineMetadata),
			}
			if ok {
				evidence = append(evidence, common.Evidence("python_executable_name", executable, engine.SensitivityLocalMachineMetadata))
				return engine.CheckResult{
					ID:           "python.runtime.available",
					ProviderID:   ID,
					ProviderType: string(provider.TypeLanguageRuntime),
					Capabilities: []string{string(capability.ProcessExecReadOnly)},
					Category:     "python",
					Status:       engine.StatusPass,
					Severity:     severity,
					Message:      "Python executable is available",
					Evidence:     evidence,
				}
			}
			return engine.CheckResult{
				ID:             "python.runtime.available",
				ProviderID:     ID,
				ProviderType:   string(provider.TypeLanguageRuntime),
				Capabilities:   []string{string(capability.ProcessExecReadOnly)},
				Category:       "python",
				Status:         engine.StatusFail,
				Severity:       severity,
				Message:        "Python executable was not found on PATH",
				Evidence:       evidence,
				SuggestedFixID: "python.runtime.install_manual",
			}
		},
	}
}

func versionCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.version", engine.SeverityError)
	return checks.FuncCheck{
		CheckID:       "python.version",
		CheckName:     "Python version",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.ProcessExecReadOnly},
		RunFunc: func(ctx context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			expected := common.ExpectedPythonVersion(runtime.Root(), cfg)
			executable, found, ok := common.PythonVersion(ctx)
			evidence := []engine.Evidence{
				common.Evidence("python_executable_found", ok, engine.SensitivityLocalMachineMetadata),
				common.Evidence("python_version_expected", expected.Version, engine.SensitivityRepoMetadata),
				common.Evidence("version_source", expected.Source, engine.SensitivityRepoMetadata),
			}
			if executable != "" {
				evidence = append(evidence, common.Evidence("python_executable_name", executable, engine.SensitivityLocalMachineMetadata))
			}
			if found != "" {
				evidence = append(evidence, common.Evidence("python_version_found", found, engine.SensitivityLocalMachineMetadata))
			}
			if !ok || found == "" {
				return engine.CheckResult{
					ID:             "python.version",
					ProviderID:     ID,
					ProviderType:   string(provider.TypeLanguageRuntime),
					Capabilities:   []string{string(capability.ProcessExecReadOnly)},
					Category:       "python",
					Status:         engine.StatusFail,
					Severity:       severity,
					Message:        "Python version could not be detected",
					Evidence:       evidence,
					SuggestedFixID: "python.runtime.install_manual",
				}
			}
			if expected.Version != "" && !common.VersionSatisfies(found, expected.Version) {
				return engine.CheckResult{
					ID:           "python.version",
					ProviderID:   ID,
					ProviderType: string(provider.TypeLanguageRuntime),
					Capabilities: []string{string(capability.ProcessExecReadOnly)},
					Category:     "python",
					Status:       engine.StatusFail,
					Severity:     severity,
					Message:      "Python version does not satisfy the configured expectation",
					Evidence:     evidence,
				}
			}
			return engine.CheckResult{
				ID:           "python.version",
				ProviderID:   ID,
				ProviderType: string(provider.TypeLanguageRuntime),
				Capabilities: []string{string(capability.ProcessExecReadOnly)},
				Category:     "python",
				Status:       engine.StatusPass,
				Severity:     severity,
				Message:      "Python version satisfies the configured expectation",
				Evidence:     evidence,
			}
		},
	}
}

func versionSourceCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.version_source", engine.SeverityInfo)
	return checks.FuncCheck{
		CheckID:       "python.version_source",
		CheckName:     "Python version source",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.FilesystemRead},
		RunFunc: func(_ context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			expected := common.ExpectedPythonVersion(runtime.Root(), cfg)
			status := engine.StatusPass
			message := "Python version expectation source was found"
			if expected.Source == "" {
				status = engine.StatusFail
				message = "Python version expectation source was not found"
			}
			return engine.CheckResult{
				ID:           "python.version_source",
				ProviderID:   ID,
				ProviderType: string(provider.TypeLanguageRuntime),
				Capabilities: []string{string(capability.FilesystemRead)},
				Category:     "python",
				Status:       status,
				Severity:     severity,
				Message:      message,
				Evidence: []engine.Evidence{
					common.Evidence("python_version_expected", expected.Version, engine.SensitivityRepoMetadata),
					common.Evidence("version_source", expected.Source, engine.SensitivityRepoMetadata),
				},
			}
		},
	}
}
