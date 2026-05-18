package env_files

import (
	"context"
	"os"
	"path/filepath"

	legacyenv "github.com/devdoctor/devdoctor/cli/internal/checks/env"
	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/core/capability"
	"github.com/devdoctor/devdoctor/cli/internal/core/checks"
	coredetect "github.com/devdoctor/devdoctor/cli/internal/core/detect"
	"github.com/devdoctor/devdoctor/cli/internal/core/fixers"
	"github.com/devdoctor/devdoctor/cli/internal/core/provider"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

const ID = "env_files"

type Provider struct{}

func New() Provider {
	return Provider{}
}

func (Provider) ID() string {
	return ID
}

func (Provider) Name() string {
	return "Environment files"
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
		capability.SecretsReadKeyNames,
		capability.SecretsReadValuesForbidden,
	}
}

func (Provider) SupportedPlatforms() []provider.PlatformConstraint {
	return provider.SupportedDesktopPlatforms()
}

func (p Provider) Detect(_ context.Context, workspace coredetect.Workspace) provider.DetectionResult {
	root := workspace.Root()
	facts := []coredetect.ProjectFact{}
	for _, name := range []string{".env", ".env.local"} {
		if exists(filepath.Join(root, name)) {
			facts = append(facts, fact("env_file_present", name))
			break
		}
	}
	for _, name := range []string{".env.example", ".env.sample"} {
		if exists(filepath.Join(root, name)) {
			facts = append(facts, fact("env_example_file_present", name))
			break
		}
	}
	return provider.DetectionResult{ProviderID: p.ID(), Detected: len(facts) > 0, Facts: facts}
}

func (Provider) Checks(_ context.Context, cfg config.Config, _ coredetect.Facts) []checks.Check {
	severity := severityFor(cfg, "env.required", engine.SeverityError)
	return []checks.Check{checks.FuncCheck{
		CheckID:       "env.required",
		CheckName:     "Required env keys",
		CheckCategory: "env",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.FilesystemRead, capability.SecretsReadKeyNames},
		RunFunc: func(_ context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			result := legacyenv.Required(runtime.Root(), cfg.Env, severity)
			result.ProviderID = ID
			result.ProviderType = string(provider.TypeEnvironment)
			result.Capabilities = []string{string(capability.FilesystemRead), string(capability.SecretsReadKeyNames)}
			return result
		},
	}}
}

func (Provider) Fixers(_ context.Context, cfg config.Config, facts coredetect.Facts) []fixers.Fixer {
	return []fixers.Fixer{fixers.FuncFixer{
		FixerID:      "env_file.create_from_example",
		FixerName:    "Create env file from example",
		FixerRisk:    engine.FixRiskLocalWriteNonDestructive,
		RequiredCaps: []capability.Capability{capability.FilesystemWriteLocalNonDestructive},
		PlanFunc: func(context.Context, engine.CheckResult, coredetect.Facts) engine.FixPlanItem {
			example := cfg.Env.ExampleFile
			if example == "" {
				if value, ok := facts.String("env_example_file_present"); ok {
					example = value
				}
			}
			target := ".env"
			if len(cfg.Env.Files) > 0 {
				target = cfg.Env.Files[0]
			}
			if example == "" {
				return engine.FixPlanItem{}
			}
			return engine.FixPlanItem{
				ID:       "env_file.create_from_example",
				Risk:     engine.FixRiskLocalWriteNonDestructive,
				Preview:  "copy " + example + " to " + target + " if the target file does not exist",
				CanApply: true,
			}
		},
		ApplyFunc: func(_ context.Context, _ engine.FixPlanItem, consent fixers.ConsentDecision) engine.FixResult {
			if consent != fixers.ConsentGranted {
				return engine.FixResult{FixerID: "env_file.create_from_example", Applied: false, Message: "consent was not granted"}
			}
			return engine.FixResult{FixerID: "env_file.create_from_example", Applied: false, Message: "apply through safe fix engine"}
		},
	}}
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
