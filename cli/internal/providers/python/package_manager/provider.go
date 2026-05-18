package package_manager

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

const ID = "python_package_manager"

type Provider struct{}

func New() Provider {
	return Provider{}
}

func (Provider) ID() string {
	return ID
}

func (Provider) Name() string {
	return "Python package manager"
}

func (Provider) Version() string {
	return "0.1.0"
}

func (Provider) Type() provider.ProviderType {
	return provider.TypePackageManager
}

func (Provider) Capabilities() []provider.Capability {
	return []provider.Capability{
		capability.FilesystemRead,
		capability.ProcessExecReadOnly,
		capability.PackageManagerInstall,
		capability.NetworkPublicInternet,
	}
}

func (Provider) SupportedPlatforms() []provider.PlatformConstraint {
	return provider.SupportedDesktopPlatforms()
}

func (p Provider) Detect(_ context.Context, workspace coredetect.Workspace) provider.DetectionResult {
	root := workspace.Root()
	manager := common.DetectPackageManager(root, config.Config{})
	facts := []coredetect.ProjectFact{}
	if manager != "" {
		facts = append(facts, common.Fact(ID, "python_package_manager_detected", manager, engine.SensitivityRepoMetadata))
	}
	for _, rel := range []string{"uv.lock", "poetry.lock", "pdm.lock", "requirements.txt", "requirements-dev.txt", "requirements.in", "requirements-dev.in", "environment.yml", "environment.yaml"} {
		if common.Exists(filepath.Join(root, rel)) {
			facts = append(facts, common.Fact(ID, "python_lock_or_requirements_present:"+rel, true, engine.SensitivityRepoMetadata))
		}
	}
	return provider.DetectionResult{ProviderID: p.ID(), Detected: manager != "", Facts: facts}
}

func (Provider) Checks(_ context.Context, cfg config.Config, _ coredetect.Facts) []checks.Check {
	return []checks.Check{
		detectedCheck(cfg),
		availableCheck(cfg),
		lockfilePresentCheck(cfg),
		dependenciesInstalledCheck(cfg),
		lockConsistentCheck(cfg),
	}
}

func (Provider) Fixers(_ context.Context, cfg config.Config, facts coredetect.Facts) []fixers.Fixer {
	return []fixers.Fixer{fixers.FuncFixer{
		FixerID:      "python.dependencies.sync",
		FixerName:    "Sync Python dependencies",
		FixerRisk:    engine.FixRiskNetworkOrInstallRequiresConsent,
		RequiredCaps: []capability.Capability{capability.PackageManagerInstall, capability.NetworkPublicInternet},
		PlanFunc: func(context.Context, engine.CheckResult, coredetect.Facts) engine.FixPlanItem {
			manager := preferredManager(cfg, facts)
			argv := dependencySyncArgv(manager)
			if len(argv) == 0 {
				return engine.FixPlanItem{}
			}
			return engine.FixPlanItem{
				ID:      "python.dependencies.sync",
				Risk:    engine.FixRiskNetworkOrInstallRequiresConsent,
				Preview: "sync Python dependencies with " + manager + " after explicit consent",
				Commands: []engine.CommandPreview{{
					Argv:            argv,
					CWD:             ".",
					RequiresNetwork: true,
					Source:          string(execution.SourceBuiltIn),
					Consent:         string(execution.ConsentFirstRun),
				}},
				Manual:   true,
				CanApply: false,
			}
		},
	}}
}

func detectedCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.package_manager.detected", engine.SeverityError)
	return checks.FuncCheck{
		CheckID:       "python.package_manager.detected",
		CheckName:     "Python package manager detected",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.FilesystemRead},
		RunFunc: func(_ context.Context, runtime checks.Runtime, facts coredetect.Facts) engine.CheckResult {
			manager := preferredManager(cfg, facts)
			if manager == "" {
				manager = common.DetectPackageManager(runtime.Root(), cfg)
			}
			status := engine.StatusPass
			message := "Python package manager was detected"
			if manager == "" {
				status = engine.StatusFail
				message = "Python package manager could not be detected"
			}
			return engine.CheckResult{
				ID:           "python.package_manager.detected",
				ProviderID:   ID,
				ProviderType: string(provider.TypePackageManager),
				Capabilities: []string{string(capability.FilesystemRead)},
				Category:     "python",
				Status:       status,
				Severity:     severity,
				Message:      message,
				Evidence:     []engine.Evidence{common.Evidence("package_manager_detected", manager, engine.SensitivityRepoMetadata)},
			}
		},
	}
}

func availableCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.package_manager.available", engine.SeverityError)
	return checks.FuncCheck{
		CheckID:       "python.package_manager.available",
		CheckName:     "Python package manager available",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.ProcessExecReadOnly},
		RunFunc: func(_ context.Context, runtime checks.Runtime, facts coredetect.Facts) engine.CheckResult {
			manager := preferredManager(cfg, facts)
			if manager == "" {
				manager = common.DetectPackageManager(runtime.Root(), cfg)
			}
			if manager == "" {
				return engine.CheckResult{
					ID:           "python.package_manager.available",
					ProviderID:   ID,
					ProviderType: string(provider.TypePackageManager),
					Category:     "python",
					Status:       engine.StatusNotApplicable,
					Severity:     engine.SeverityInfo,
					Message:      "no Python package manager was detected",
				}
			}
			available := common.PackageManagerCommandAvailable(manager)
			status := engine.StatusPass
			message := "Python package manager executable is available"
			if !available {
				status = engine.StatusFail
				message = "Python package manager executable is not available"
			}
			return engine.CheckResult{
				ID:           "python.package_manager.available",
				ProviderID:   ID,
				ProviderType: string(provider.TypePackageManager),
				Capabilities: []string{string(capability.ProcessExecReadOnly)},
				Category:     "python",
				Status:       status,
				Severity:     severity,
				Message:      message,
				Evidence: []engine.Evidence{
					common.Evidence("package_manager_detected", manager, engine.SensitivityRepoMetadata),
					common.Evidence("package_manager_available", available, engine.SensitivityLocalMachineMetadata),
				},
			}
		},
	}
}

func lockfilePresentCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.lockfile.present", engine.SeverityWarning)
	return checks.FuncCheck{
		CheckID:       "python.lockfile.present",
		CheckName:     "Python lockfile present",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.FilesystemRead},
		RunFunc: func(_ context.Context, runtime checks.Runtime, facts coredetect.Facts) engine.CheckResult {
			manager := preferredManager(cfg, facts)
			if manager == "" {
				manager = common.DetectPackageManager(runtime.Root(), cfg)
			}
			present := common.LockfilePresent(runtime.Root(), manager)
			status := engine.StatusPass
			message := "Python dependency lock or requirements file is present"
			if !present {
				status = engine.StatusFail
				message = "Python dependency lock or requirements file is missing"
			}
			return engine.CheckResult{
				ID:           "python.lockfile.present",
				ProviderID:   ID,
				ProviderType: string(provider.TypePackageManager),
				Capabilities: []string{string(capability.FilesystemRead)},
				Category:     "python",
				Status:       status,
				Severity:     severity,
				Message:      message,
				Evidence: []engine.Evidence{
					common.Evidence("package_manager_detected", manager, engine.SensitivityRepoMetadata),
					common.Evidence("lockfile_present", present, engine.SensitivityRepoMetadata),
				},
			}
		},
	}
}

func dependenciesInstalledCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.dependencies.installed", engine.SeverityError)
	return checks.FuncCheck{
		CheckID:       "python.dependencies.installed",
		CheckName:     "Python dependencies installed",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.FilesystemRead},
		RunFunc: func(_ context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			venvPath := common.VenvPath(cfg)
			installed := common.Exists(filepath.Join(runtime.Root(), venvPath, "pyvenv.cfg")) ||
				common.Exists(filepath.Join(runtime.Root(), venvPath, "lib")) ||
				common.Exists(filepath.Join(runtime.Root(), ".venv"))
			status := engine.StatusPass
			message := "Python dependencies appear installed (best effort)"
			suggestedFix := ""
			if !installed {
				status = engine.StatusFail
				message = "Python dependencies do not appear installed (best effort)"
				suggestedFix = "python.dependencies.sync"
			}
			return engine.CheckResult{
				ID:             "python.dependencies.installed",
				ProviderID:     ID,
				ProviderType:   string(provider.TypePackageManager),
				Capabilities:   []string{string(capability.FilesystemRead)},
				Category:       "python",
				Status:         status,
				Severity:       severity,
				Message:        message,
				SuggestedFixID: suggestedFix,
				Evidence:       []engine.Evidence{common.Evidence("dependencies_installed_best_effort", installed, engine.SensitivityLocalMachineMetadata)},
			}
		},
	}
}

func lockConsistentCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.dependencies.lock_consistent", engine.SeverityWarning)
	return checks.FuncCheck{
		CheckID:       "python.dependencies.lock_consistent",
		CheckName:     "Python dependency lock consistency",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.FilesystemRead},
		RunFunc: func(_ context.Context, runtime checks.Runtime, facts coredetect.Facts) engine.CheckResult {
			root := runtime.Root()
			manager := preferredManager(cfg, facts)
			if manager == "" {
				manager = common.DetectPackageManager(root, cfg)
			}
			consistent := true
			message := "Python dependency lock inputs appear consistent"
			if manager == "pip_tools" && (common.Exists(filepath.Join(root, "requirements.in")) || common.Exists(filepath.Join(root, "requirements-dev.in"))) &&
				!common.Exists(filepath.Join(root, "requirements.txt")) && !common.Exists(filepath.Join(root, "requirements-dev.txt")) {
				consistent = false
				message = "pip-tools input files exist but compiled requirements files are missing"
			}
			status := engine.StatusPass
			if !consistent {
				status = engine.StatusFail
			}
			return engine.CheckResult{
				ID:           "python.dependencies.lock_consistent",
				ProviderID:   ID,
				ProviderType: string(provider.TypePackageManager),
				Capabilities: []string{string(capability.FilesystemRead)},
				Category:     "python",
				Status:       status,
				Severity:     severity,
				Message:      message,
				Evidence: []engine.Evidence{
					common.Evidence("package_manager_detected", manager, engine.SensitivityRepoMetadata),
					common.Evidence("dependencies_lock_consistent", consistent, engine.SensitivityRepoMetadata),
				},
			}
		},
	}
}

func preferredManager(cfg config.Config, facts coredetect.Facts) string {
	if cfg.Python.PackageManager.Preferred != "" && cfg.Python.PackageManager.Preferred != "auto" {
		return cfg.Python.PackageManager.Preferred
	}
	if value, ok := facts.String("python_package_manager_detected"); ok {
		return value
	}
	return ""
}

func dependencySyncArgv(manager string) []string {
	switch manager {
	case "uv":
		return []string{"uv", "sync", "--dev"}
	case "poetry":
		return []string{"poetry", "install"}
	case "pip", "pip_tools":
		return []string{"python", "-m", "pip", "install", "-r", "requirements.txt"}
	case "conda":
		return []string{"conda", "env", "create", "-f", "environment.yml"}
	case "mamba":
		return []string{"mamba", "env", "create", "-f", "environment.yml"}
	case "pdm":
		return []string{"pdm", "install"}
	case "hatch":
		return []string{"hatch", "env", "create"}
	default:
		return nil
	}
}
