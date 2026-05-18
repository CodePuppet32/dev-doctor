package provider

import (
	"context"
	"fmt"
	"sort"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/core/checks"
	"github.com/devdoctor/devdoctor/cli/internal/core/detect"
	"github.com/devdoctor/devdoctor/cli/internal/core/fixers"
)

type Registry struct {
	providers map[string]Provider
}

func NewRegistry() *Registry {
	return &Registry{providers: map[string]Provider{}}
}

func (r *Registry) Register(provider Provider) error {
	if provider == nil {
		return fmt.Errorf("provider is nil")
	}
	if provider.ID() == "" {
		return fmt.Errorf("provider id is required")
	}
	if _, exists := r.providers[provider.ID()]; exists {
		return fmt.Errorf("duplicate provider id: %s", provider.ID())
	}
	r.providers[provider.ID()] = provider
	return nil
}

func (r *Registry) Get(id string) (Provider, bool) {
	provider, ok := r.providers[id]
	return provider, ok
}

func (r *Registry) IDs() []string {
	ids := make([]string, 0, len(r.providers))
	for id := range r.providers {
		ids = append(ids, id)
	}
	sort.Strings(ids)
	return ids
}

func (r *Registry) Providers() []Provider {
	ids := r.IDs()
	out := make([]Provider, 0, len(ids))
	for _, id := range ids {
		out = append(out, r.providers[id])
	}
	return out
}

func (r *Registry) EnabledProviders(enabled []string) ([]Provider, error) {
	if len(enabled) == 0 {
		return r.Providers(), nil
	}
	out := make([]Provider, 0, len(enabled))
	seen := map[string]struct{}{}
	for _, id := range enabled {
		if _, duplicate := seen[id]; duplicate {
			continue
		}
		seen[id] = struct{}{}
		provider, ok := r.Get(id)
		if !ok {
			return nil, fmt.Errorf("unknown provider id: %s", id)
		}
		out = append(out, provider)
	}
	return out, nil
}

func (r *Registry) ProvidersByCapability(required Capability) []Provider {
	out := []Provider{}
	for _, provider := range r.Providers() {
		for _, capability := range provider.Capabilities() {
			if capability == required {
				out = append(out, provider)
				break
			}
		}
	}
	return out
}

func (r *Registry) CheckIDs(ctx context.Context, cfg config.Config, facts detect.Facts) []string {
	ids := map[string]struct{}{}
	for _, provider := range r.Providers() {
		for _, check := range provider.Checks(ctx, cfg, facts) {
			ids[check.ID()] = struct{}{}
		}
	}
	return sortedKeys(ids)
}

func (r *Registry) FixerIDs(ctx context.Context, cfg config.Config, facts detect.Facts) []string {
	ids := map[string]struct{}{}
	for _, provider := range r.Providers() {
		for _, fixer := range provider.Fixers(ctx, cfg, facts) {
			ids[fixer.ID()] = struct{}{}
		}
	}
	return sortedKeys(ids)
}

func (r *Registry) Checks(ctx context.Context, cfg config.Config, facts detect.Facts, enabled []string) (map[string]checks.Check, error) {
	selected, err := r.EnabledProviders(enabled)
	if err != nil {
		return nil, err
	}
	out := map[string]checks.Check{}
	for _, provider := range selected {
		for _, check := range provider.Checks(ctx, cfg, facts) {
			out[check.ID()] = check
		}
	}
	return out, nil
}

func (r *Registry) Fixers(ctx context.Context, cfg config.Config, facts detect.Facts, enabled []string) (map[string]fixers.Fixer, error) {
	selected, err := r.EnabledProviders(enabled)
	if err != nil {
		return nil, err
	}
	out := map[string]fixers.Fixer{}
	for _, provider := range selected {
		for _, fixer := range provider.Fixers(ctx, cfg, facts) {
			out[fixer.ID()] = fixer
		}
	}
	return out, nil
}

func sortedKeys(values map[string]struct{}) []string {
	keys := make([]string, 0, len(values))
	for key := range values {
		keys = append(keys, key)
	}
	sort.Strings(keys)
	return keys
}
