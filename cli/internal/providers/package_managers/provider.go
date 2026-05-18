package package_managers

import (
	"context"
	"encoding/json"
	"os"
	"path/filepath"

	legacypm "github.com/devdoctor/devdoctor/cli/internal/checks/package_manager"
	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/core/capability"
	"github.com/devdoctor/devdoctor/cli/internal/core/checks"
	coredetect "github.com/devdoctor/devdoctor/cli/internal/core/detect"
	"github.com/devdoctor/devdoctor/cli/internal/core/execution"
	"github.com/devdoctor/devdoctor/cli/internal/core/fixers"
	"github.com/devdoctor/devdoctor/cli/internal/core/provider"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

const ID = "package_managers"

type Provider struct{}

func New() Provider {
	return Provider{}
}

func (Provider) ID() string {
	return ID
}

func (Provider) Name() string {
	return "Node package managers"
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
	}
}

func (Provider) SupportedPlatforms() []provider.PlatformConstraint {
	return provider.SupportedDesktopPlatforms()
}

func (p Provider) Detect(_ context.Context, workspace coredetect.Workspace) provider.DetectionResult {
	root := workspace.Root()
	pm := Detect(root)
	facts := []coredetect.ProjectFact{}
	if pm != "" {
		facts = append(facts, fact("package_manager_detected", pm))
	}
	if value := packageManagerField(root); value != "" {
		facts = append(facts, fact("package_manager_field", value))
	}
	return provider.DetectionResult{ProviderID: p.ID(), Detected: pm != "", Facts: facts}
}

func (Provider) Checks(_ context.Context, cfg config.Config, _ coredetect.Facts) []checks.Check {
	detectedSeverity := severityFor(cfg, "package_manager.detected", engine.SeverityError)
	versionSeverity := severityFor(cfg, "package_manager.version", engine.SeverityWarning)
	return []checks.Check{
		checks.FuncCheck{
			CheckID:       "package_manager.detected",
			CheckName:     "Package manager detected",
			CheckCategory: "package_manager",
			CheckSeverity: detectedSeverity,
			RequiredCaps:  []capability.Capability{capability.FilesystemRead},
			RunFunc: func(_ context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
				result := legacypm.Detected(runtime.Root(), cfg.PackageManager, detectedSeverity)
				result.ProviderID = ID
				result.ProviderType = string(provider.TypePackageManager)
				result.Capabilities = []string{string(capability.FilesystemRead)}
				return result
			},
		},
		checks.FuncCheck{
			CheckID:       "package_manager.version",
			CheckName:     "Package manager availability",
			CheckCategory: "package_manager",
			CheckSeverity: versionSeverity,
			RequiredCaps:  []capability.Capability{capability.ProcessExecReadOnly},
			RunFunc: func(_ context.Context, runtime checks.Runtime, facts coredetect.Facts) engine.CheckResult {
				return checkPackageManagerAvailable(runtime.Root(), cfg, facts, versionSeverity)
			},
		},
	}
}

func (Provider) Fixers(_ context.Context, cfg config.Config, facts coredetect.Facts) []fixers.Fixer {
	return []fixers.Fixer{fixers.FuncFixer{
		FixerID:      "package_manager.install_deps",
		FixerName:    "Install package dependencies",
		FixerRisk:    engine.FixRiskNetworkOrInstallRequiresConsent,
		RequiredCaps: []capability.Capability{capability.PackageManagerInstall, capability.NetworkPublicInternet},
		PlanFunc: func(context.Context, engine.CheckResult, coredetect.Facts) engine.FixPlanItem {
			pm := preferredPackageManager(cfg, facts)
			if pm == "" {
				return engine.FixPlanItem{}
			}
			consent := execution.ConsentFirstRun
			return engine.FixPlanItem{
				ID:      "package_manager.install_deps",
				Risk:    engine.FixRiskNetworkOrInstallRequiresConsent,
				Preview: pm + " install requires explicit consent before network/package-manager execution",
				Commands: []engine.CommandPreview{{
					Argv:            []string{pm, "install"},
					CWD:             ".",
					RequiresNetwork: true,
					Source:          string(execution.SourceBuiltIn),
					Consent:         string(consent),
				}},
				Manual:   true,
				CanApply: false,
			}
		},
	}}
}

func Detect(root string) string {
	switch {
	case exists(filepath.Join(root, "pnpm-lock.yaml")):
		return "pnpm"
	case exists(filepath.Join(root, "yarn.lock")):
		return "yarn"
	case exists(filepath.Join(root, "package-lock.json")):
		return "npm"
	default:
		return ""
	}
}

func checkPackageManagerAvailable(root string, cfg config.Config, facts coredetect.Facts, severity engine.Severity) engine.CheckResult {
	pm := preferredPackageManager(cfg, facts)
	if pm == "" {
		return engine.CheckResult{
			ID:           "package_manager.version",
			ProviderID:   ID,
			ProviderType: string(provider.TypePackageManager),
			Category:     "package_manager",
			Status:       engine.StatusNotApplicable,
			Severity:     engine.SeverityInfo,
			Message:      "no package manager was configured or detected",
		}
	}
	pathEnv := os.Getenv("PATH")
	available := false
	for _, dir := range filepath.SplitList(pathEnv) {
		if exists(filepath.Join(dir, pm)) {
			available = true
			break
		}
	}
	if !available {
		return engine.CheckResult{
			ID:             "package_manager.version",
			ProviderID:     ID,
			ProviderType:   string(provider.TypePackageManager),
			Capabilities:   []string{string(capability.ProcessExecReadOnly)},
			Category:       "package_manager",
			Status:         engine.StatusFail,
			Severity:       severity,
			Message:        "configured package manager is not available on PATH",
			Evidence:       []engine.Evidence{{Key: "package_manager_detected", Value: pm, Sensitivity: engine.SensitivityRepoMetadata}},
			SuggestedFixID: "package_manager.install_deps",
		}
	}
	return engine.CheckResult{
		ID:           "package_manager.version",
		ProviderID:   ID,
		ProviderType: string(provider.TypePackageManager),
		Capabilities: []string{string(capability.ProcessExecReadOnly)},
		Category:     "package_manager",
		Status:       engine.StatusPass,
		Severity:     severity,
		Message:      "package manager executable is available",
		Evidence:     []engine.Evidence{{Key: "package_manager_detected", Value: pm, Sensitivity: engine.SensitivityRepoMetadata}},
	}
}

func preferredPackageManager(cfg config.Config, facts coredetect.Facts) string {
	if cfg.PackageManager.Preferred != "" {
		return cfg.PackageManager.Preferred
	}
	if cfg.PackageManager.Name != "" {
		return cfg.PackageManager.Name
	}
	if value, ok := facts.String("package_manager_detected"); ok {
		return value
	}
	return ""
}

func packageManagerField(root string) string {
	data, err := os.ReadFile(filepath.Join(root, "package.json"))
	if err != nil {
		return ""
	}
	var pkg struct {
		PackageManager string `json:"packageManager"`
	}
	if err := json.Unmarshal(data, &pkg); err != nil {
		return ""
	}
	return pkg.PackageManager
}

func exists(path string) bool {
	_, err := os.Stat(path)
	return err == nil
}

func fact(key string, value any) coredetect.ProjectFact {
	return coredetect.ProjectFact{Key: key, Value: value, ProviderID: ID, Sensitivity: engine.SensitivityRepoMetadata}
}

func severityFor(cfg config.Config, id string, fallback engine.Severity) engine.Severity {
	for _, check := range cfg.Checks {
		if check.ID == id {
			return engine.Severity(check.Severity)
		}
	}
	return fallback
}
