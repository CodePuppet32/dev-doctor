package providers

import (
	"context"
	"testing"

	"github.com/devdoctor/devdoctor/cli/internal/core/capability"
	"github.com/devdoctor/devdoctor/cli/internal/core/provider"
	"github.com/devdoctor/devdoctor/cli/internal/core/rules"
)

func TestBuiltinRulePackManifestsValidate(t *testing.T) {
	registry := NewBuiltinRegistry()
	for _, manifest := range BuiltinRulePacks() {
		if err := rules.ValidateManifest(context.Background(), manifest, registry); err != nil {
			t.Fatalf("%s did not validate: %v", manifest.ID, err)
		}
	}
}

func TestRulePackManifestRejectsInvalidReferences(t *testing.T) {
	registry := NewBuiltinRegistry()
	base := rules.RulePack{
		ID:                 "test.pack",
		Name:               "Test",
		Version:            "0.1.0",
		Publisher:          "devdoctor",
		Source:             rules.SourceBuiltin,
		Providers:          []string{"node"},
		Capabilities:       []capability.Capability{capability.FilesystemRead},
		Checks:             []string{"node.version"},
		SupportedPlatforms: provider.SupportedDesktopPlatforms(),
	}

	unknownCapability := base
	unknownCapability.Capabilities = []capability.Capability{"unknown.capability"}
	if err := rules.ValidateManifest(context.Background(), unknownCapability, registry); err == nil {
		t.Fatal("expected unknown capability error")
	}

	unknownProvider := base
	unknownProvider.Providers = []string{"missing"}
	if err := rules.ValidateManifest(context.Background(), unknownProvider, registry); err == nil {
		t.Fatal("expected unknown provider error")
	}

	unknownCheck := base
	unknownCheck.Checks = []string{"missing.check"}
	if err := rules.ValidateManifest(context.Background(), unknownCheck, registry); err == nil {
		t.Fatal("expected unknown check error")
	}

	unknownFixer := base
	unknownFixer.Fixers = []string{"missing.fixer"}
	if err := rules.ValidateManifest(context.Background(), unknownFixer, registry); err == nil {
		t.Fatal("expected unknown fixer error")
	}

	missingVersion := base
	missingVersion.Version = ""
	if err := rules.ValidateManifest(context.Background(), missingVersion, registry); err == nil {
		t.Fatal("expected missing version error")
	}

	missingPlatforms := base
	missingPlatforms.SupportedPlatforms = nil
	if err := rules.ValidateManifest(context.Background(), missingPlatforms, registry); err == nil {
		t.Fatal("expected missing supported platforms error")
	}
}
