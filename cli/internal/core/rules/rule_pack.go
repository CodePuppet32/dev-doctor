package rules

import (
	"github.com/devdoctor/devdoctor/cli/internal/core/capability"
	"github.com/devdoctor/devdoctor/cli/internal/core/provider"
)

type Source string

const (
	SourceBuiltin    Source = "builtin"
	SourceOrgPolicy  Source = "org_policy"
	SourceThirdParty Source = "third_party"
)

type SignatureMetadata struct {
	Required bool   `json:"required" yaml:"required"`
	Subject  string `json:"subject,omitempty" yaml:"subject,omitempty"`
	Issuer   string `json:"issuer,omitempty" yaml:"issuer,omitempty"`
}

type RulePack struct {
	ID                 string                        `json:"id" yaml:"id"`
	Name               string                        `json:"name" yaml:"name"`
	Version            string                        `json:"version" yaml:"version"`
	Publisher          string                        `json:"publisher" yaml:"publisher"`
	Source             Source                        `json:"source" yaml:"source"`
	Providers          []string                      `json:"providers" yaml:"providers"`
	Checks             []string                      `json:"checks" yaml:"checks"`
	Fixers             []string                      `json:"fixers" yaml:"fixers"`
	Capabilities       []capability.Capability       `json:"capabilities" yaml:"capabilities"`
	SupportedPlatforms []provider.PlatformConstraint `json:"supported_platforms" yaml:"supported_platforms"`
	Signature          SignatureMetadata             `json:"signature" yaml:"signature"`
}
