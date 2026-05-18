package provider

import (
	"context"
	"testing"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/core/capability"
	"github.com/devdoctor/devdoctor/cli/internal/core/checks"
	"github.com/devdoctor/devdoctor/cli/internal/core/detect"
	"github.com/devdoctor/devdoctor/cli/internal/core/fixers"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

func TestRegistryRegistersRejectsDuplicatesAndResolvesCapabilities(t *testing.T) {
	registry := NewRegistry()
	node := fakeProvider{id: "node", capabilities: []Capability{capability.ProcessExecReadOnly}}
	if err := registry.Register(node); err != nil {
		t.Fatal(err)
	}
	if err := registry.Register(node); err == nil {
		t.Fatal("expected duplicate provider id error")
	}
	matches := registry.ProvidersByCapability(capability.ProcessExecReadOnly)
	if len(matches) != 1 || matches[0].ID() != "node" {
		t.Fatalf("unexpected capability resolution: %#v", matches)
	}
}

func TestRegistryEnabledProvidersHonorsConfig(t *testing.T) {
	registry := NewRegistry()
	if err := registry.Register(fakeProvider{id: "node"}); err != nil {
		t.Fatal(err)
	}
	if err := registry.Register(fakeProvider{id: "docker_compose"}); err != nil {
		t.Fatal(err)
	}
	enabled, err := registry.EnabledProviders([]string{"node"})
	if err != nil {
		t.Fatal(err)
	}
	if len(enabled) != 1 || enabled[0].ID() != "node" {
		t.Fatalf("unexpected enabled providers: %#v", enabled)
	}
	if _, err := registry.EnabledProviders([]string{"missing"}); err == nil {
		t.Fatal("expected unknown provider error")
	}
}

type fakeProvider struct {
	id           string
	capabilities []Capability
}

func (p fakeProvider) ID() string         { return p.id }
func (p fakeProvider) Name() string       { return p.id }
func (p fakeProvider) Version() string    { return "0.1.0" }
func (p fakeProvider) Type() ProviderType { return TypeLanguageRuntime }
func (p fakeProvider) Detect(context.Context, detect.Workspace) DetectionResult {
	return DetectionResult{ProviderID: p.id}
}
func (p fakeProvider) Checks(context.Context, config.Config, detect.Facts) []checks.Check {
	return []checks.Check{checks.FuncCheck{
		CheckID:       p.id + ".check",
		CheckName:     "check",
		CheckCategory: p.id,
		CheckSeverity: engine.SeverityInfo,
	}}
}
func (p fakeProvider) Fixers(context.Context, config.Config, detect.Facts) []fixers.Fixer {
	return nil
}
func (p fakeProvider) Capabilities() []Capability { return p.capabilities }
func (p fakeProvider) SupportedPlatforms() []PlatformConstraint {
	return SupportedDesktopPlatforms()
}
