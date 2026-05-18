package node

import (
	"context"
	"encoding/json"
	"os"
	"path/filepath"
	"strings"

	legacyruntime "github.com/devdoctor/devdoctor/cli/internal/checks/runtime"
	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/core/capability"
	"github.com/devdoctor/devdoctor/cli/internal/core/checks"
	coredetect "github.com/devdoctor/devdoctor/cli/internal/core/detect"
	"github.com/devdoctor/devdoctor/cli/internal/core/fixers"
	"github.com/devdoctor/devdoctor/cli/internal/core/provider"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

const ID = "node"

type Provider struct{}

func New() Provider {
	return Provider{}
}

func (Provider) ID() string {
	return ID
}

func (Provider) Name() string {
	return "Node.js"
}

func (Provider) Version() string {
	return "0.1.0"
}

func (Provider) Type() provider.ProviderType {
	return provider.TypeLanguageRuntime
}

func (Provider) Capabilities() []provider.Capability {
	return []provider.Capability{capability.FilesystemRead, capability.ProcessExecReadOnly}
}

func (Provider) SupportedPlatforms() []provider.PlatformConstraint {
	return provider.SupportedDesktopPlatforms()
}

func (p Provider) Detect(_ context.Context, workspace coredetect.Workspace) provider.DetectionResult {
	root := workspace.Root()
	facts := []coredetect.ProjectFact{}
	pkg, found := readPackageJSON(filepath.Join(root, "package.json"))
	if found {
		facts = append(facts,
			fact("package_json_found", true),
			fact("package_json_name", pkg.Name),
		)
		if pkg.Engines.Node != "" {
			facts = append(facts, fact("package_json_engines.node", pkg.Engines.Node))
		}
		if pkg.PackageManager != "" {
			facts = append(facts, fact("package_json.packageManager", pkg.PackageManager))
		}
	}
	for _, name := range []string{".nvmrc", ".node-version", ".tool-versions", "mise.toml"} {
		if value := readVersionHint(root, name); value != "" {
			facts = append(facts, fact(strings.TrimPrefix(strings.ReplaceAll(name, "-", "_"), ".")+"_present", true))
			facts = append(facts, fact(strings.TrimPrefix(strings.ReplaceAll(name, "-", "_"), ".")+"_value", value))
		}
	}
	return provider.DetectionResult{ProviderID: p.ID(), Detected: found || len(facts) > 0, Facts: facts}
}

func (Provider) Checks(_ context.Context, cfg config.Config, _ coredetect.Facts) []checks.Check {
	severity := severityFor(cfg, "node.version", engine.SeverityError)
	return []checks.Check{checks.FuncCheck{
		CheckID:       "node.version",
		CheckName:     "Node version",
		CheckCategory: "node",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.ProcessExecReadOnly},
		RunFunc: func(_ context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			result := legacyruntime.NodeVersion(runtime.Root(), cfg.Runtime.Node, severity)
			result.ProviderID = ID
			result.ProviderType = string(provider.TypeLanguageRuntime)
			result.Capabilities = []string{string(capability.ProcessExecReadOnly)}
			return result
		},
	}}
}

func (Provider) Fixers(context.Context, config.Config, coredetect.Facts) []fixers.Fixer {
	return nil
}

type packageJSON struct {
	Name           string `json:"name"`
	PackageManager string `json:"packageManager"`
	Engines        struct {
		Node string `json:"node"`
	} `json:"engines"`
}

func readPackageJSON(path string) (packageJSON, bool) {
	data, err := os.ReadFile(path)
	if err != nil {
		return packageJSON{}, false
	}
	var pkg packageJSON
	if err := json.Unmarshal(data, &pkg); err != nil {
		return packageJSON{}, true
	}
	return pkg, true
}

func readVersionHint(root, name string) string {
	data, err := os.ReadFile(filepath.Join(root, name))
	if err != nil {
		return ""
	}
	text := strings.TrimSpace(string(data))
	if name == ".tool-versions" {
		for _, line := range strings.Split(text, "\n") {
			fields := strings.Fields(line)
			if len(fields) >= 2 && fields[0] == "nodejs" {
				return fields[1]
			}
		}
		return ""
	}
	if name == "mise.toml" {
		for _, line := range strings.Split(text, "\n") {
			line = strings.TrimSpace(line)
			if strings.HasPrefix(line, "node") && strings.Contains(line, "=") {
				return strings.Trim(strings.TrimSpace(strings.SplitN(line, "=", 2)[1]), "\"'")
			}
		}
		return ""
	}
	return text
}

func fact(key string, value any) coredetect.ProjectFact {
	return coredetect.ProjectFact{
		Key:         key,
		Value:       value,
		ProviderID:  ID,
		Sensitivity: engine.SensitivityRepoMetadata,
	}
}

func severityFor(cfg config.Config, id string, fallback engine.Severity) engine.Severity {
	for _, check := range cfg.Checks {
		if check.ID == id {
			return engine.Severity(check.Severity)
		}
	}
	return fallback
}
