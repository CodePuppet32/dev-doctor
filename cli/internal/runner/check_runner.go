package runner

import (
	"context"
	"fmt"
	"path/filepath"
	"sort"
	"strings"

	"github.com/devdoctor/devdoctor/cli/internal/checks/ports"
	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
	"github.com/devdoctor/devdoctor/cli/internal/providers"
)

type CheckOptions struct {
	Category string
	Provider string
	Profile  string
	Strict   bool
}

func RunChecks(root string, cfg config.Config, options CheckOptions) engine.RunResult {
	activeRoot, activeCfg := applyProfile(root, cfg, options.Profile)
	results := make([]engine.CheckResult, 0, len(activeCfg.Checks))
	severityByID := map[string]engine.Severity{}
	for _, check := range activeCfg.Checks {
		severityByID[check.ID] = engine.Severity(check.Severity)
	}

	ctx := context.Background()
	registry := providers.NewBuiltinRegistry()
	enabledProviders := activeCfg.Providers.Enabled
	if options.Provider != "" {
		enabledProviders = []string{options.Provider}
	}
	facts, detectionErrors := providers.DetectFacts(ctx, activeRoot, registry, enabledProviders)
	availableChecks, registryErr := registry.Checks(ctx, activeCfg, facts, enabledProviders)

	for _, detectionError := range detectionErrors {
		results = append(results, engine.CheckResult{
			ID:       "detect.provider",
			Category: "detect",
			Status:   engine.StatusError,
			Severity: engine.SeverityWarning,
			Message:  detectionError,
		})
	}

	for _, check := range activeCfg.Checks {
		if options.Category != "" && !strings.HasPrefix(check.ID, options.Category+".") {
			continue
		}
		if options.Provider != "" {
			if _, ok := availableChecks[check.ID]; !ok {
				continue
			}
		}
		severity := engine.Severity(check.Severity)
		if registryErr != nil {
			results = append(results, engine.CheckResult{
				ID:       check.ID,
				Category: categoryFromID(check.ID),
				Status:   engine.StatusError,
				Severity: severity,
				Message:  registryErr.Error(),
			})
			continue
		}
		if providerCheck, ok := availableChecks[check.ID]; ok {
			result := providerCheck.Run(ctx, providers.Runtime{WorkspaceRoot: activeRoot}, facts)
			result.Evidence = applyEvidenceUploadDefaults(result.Evidence)
			results = append(results, result)
			continue
		}
		if check.ID == "ports.available" {
			results = append(results, runPortsAvailable(activeCfg, severity))
			continue
		}
		results = append(results, engine.CheckResult{
			ID:       check.ID,
			Category: categoryFromID(check.ID),
			Status:   engine.StatusError,
			Severity: severityByID[check.ID],
			Message:  "check is configured but not implemented by an enabled provider",
		})
	}

	return engine.RunResult{
		Project: activeCfg.Project.Name,
		Results: results,
		Summary: engine.Summarize(results),
	}
}

func applyProfile(root string, cfg config.Config, name string) (string, config.Config) {
	if name == "" {
		return root, cfg
	}
	profile, ok := cfg.Profiles[name]
	if !ok {
		return root, cfg
	}
	active := cfg
	if len(profile.Providers) > 0 {
		active.Providers.Enabled = append([]string(nil), profile.Providers...)
	}
	if len(profile.Checks) > 0 {
		active.Checks = append([]config.CheckConfig(nil), profile.Checks...)
	}
	if profile.Root != "" {
		if filepath.IsAbs(profile.Root) {
			return filepath.Clean(profile.Root), active
		}
		return filepath.Join(root, profile.Root), active
	}
	return root, active
}

func ResolveProfile(root string, cfg config.Config, name string) (string, config.Config) {
	return applyProfile(root, cfg, name)
}

func ValidateProfileSelection(cfg config.Config, name string) error {
	if name != "" {
		if _, ok := cfg.Profiles[name]; !ok {
			return fmt.Errorf("unknown profile %q; available profiles: %s", name, strings.Join(ProfileNames(cfg), ", "))
		}
		return nil
	}
	if len(cfg.Profiles) <= 1 {
		return nil
	}
	return fmt.Errorf("multiple profiles are configured; pass --profile with one of: %s", strings.Join(ProfileNames(cfg), ", "))
}

func ProfileNames(cfg config.Config) []string {
	names := make([]string, 0, len(cfg.Profiles))
	for name := range cfg.Profiles {
		names = append(names, name)
	}
	sort.Strings(names)
	return names
}

func applyEvidenceUploadDefaults(evidence []engine.Evidence) []engine.Evidence {
	out := make([]engine.Evidence, 0, len(evidence))
	for _, item := range evidence {
		switch item.Sensitivity {
		case engine.SensitivitySecretValue, engine.SensitivityRawOutput, engine.SensitivityBlocked, engine.SensitivitySensitiveKeyName:
			item.UploadableByDefault = false
		default:
			item.UploadableByDefault = true
		}
		out = append(out, item)
	}
	return out
}

func runPortsAvailable(cfg config.Config, severity engine.Severity) engine.CheckResult {
	// Port availability is a generic local-network check, not a Node or Docker Compose provider boundary.
	result := ports.Available(cfg.Services, severity)
	result.Evidence = applyEvidenceUploadDefaults(result.Evidence)
	return result
}

func HasRequiredFailure(result engine.RunResult, strict bool) bool {
	for _, check := range result.Results {
		if check.Status != engine.StatusFail && check.Status != engine.StatusError {
			continue
		}
		if check.Severity == engine.SeverityError || check.Severity == engine.SeverityCritical {
			return true
		}
		if strict && check.Severity == engine.SeverityWarning {
			return true
		}
	}
	return false
}

func categoryFromID(id string) string {
	before, _, ok := strings.Cut(id, ".")
	if !ok {
		return id
	}
	return before
}
