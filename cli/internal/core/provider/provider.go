package provider

import (
	"context"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/core/checks"
	"github.com/devdoctor/devdoctor/cli/internal/core/detect"
	"github.com/devdoctor/devdoctor/cli/internal/core/fixers"
)

type DetectionResult struct {
	ProviderID string               `json:"provider_id"`
	Detected   bool                 `json:"detected"`
	Facts      []detect.ProjectFact `json:"facts,omitempty"`
	Errors     []string             `json:"errors,omitempty"`
}

type Provider interface {
	ID() string
	Name() string
	Version() string
	Type() ProviderType
	Detect(ctx context.Context, workspace detect.Workspace) DetectionResult
	Checks(ctx context.Context, cfg config.Config, facts detect.Facts) []checks.Check
	Fixers(ctx context.Context, cfg config.Config, facts detect.Facts) []fixers.Fixer
	Capabilities() []Capability
	SupportedPlatforms() []PlatformConstraint
}
