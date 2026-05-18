package rules

import (
	"context"
	"fmt"
	"slices"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/core/capability"
	"github.com/devdoctor/devdoctor/cli/internal/core/detect"
	"github.com/devdoctor/devdoctor/cli/internal/core/provider"
)

func ValidateManifest(ctx context.Context, manifest RulePack, registry *provider.Registry) error {
	if manifest.ID == "" {
		return fmt.Errorf("rule pack id is required")
	}
	if manifest.Version == "" {
		return fmt.Errorf("rule pack %s version is required", manifest.ID)
	}
	if manifest.Publisher == "" {
		return fmt.Errorf("rule pack %s publisher is required", manifest.ID)
	}
	if len(manifest.SupportedPlatforms) == 0 {
		return fmt.Errorf("rule pack %s supported platforms are required", manifest.ID)
	}
	if manifest.Source != SourceBuiltin && manifest.Source != SourceOrgPolicy && manifest.Source != SourceThirdParty {
		return fmt.Errorf("rule pack %s source is invalid: %s", manifest.ID, manifest.Source)
	}
	for _, required := range manifest.Capabilities {
		if !capability.Known(required) {
			return fmt.Errorf("rule pack %s has unknown capability: %s", manifest.ID, required)
		}
	}
	for _, providerID := range manifest.Providers {
		if _, ok := registry.Get(providerID); !ok {
			return fmt.Errorf("rule pack %s references unknown provider: %s", manifest.ID, providerID)
		}
	}

	facts := detect.NewFacts()
	emptyConfig := config.Config{}
	checkIDs := registry.CheckIDs(ctx, emptyConfig, facts)
	fixerIDs := registry.FixerIDs(ctx, emptyConfig, facts)
	for _, checkID := range manifest.Checks {
		if !slices.Contains(checkIDs, checkID) {
			return fmt.Errorf("rule pack %s references unknown check: %s", manifest.ID, checkID)
		}
	}
	for _, fixerID := range manifest.Fixers {
		if !slices.Contains(fixerIDs, fixerID) {
			return fmt.Errorf("rule pack %s references unknown fixer: %s", manifest.ID, fixerID)
		}
	}
	return nil
}
