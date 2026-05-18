package docker_compose

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"

	legacydocker "github.com/devdoctor/devdoctor/cli/internal/checks/docker"
	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/core/capability"
	"github.com/devdoctor/devdoctor/cli/internal/core/checks"
	coredetect "github.com/devdoctor/devdoctor/cli/internal/core/detect"
	"github.com/devdoctor/devdoctor/cli/internal/core/execution"
	"github.com/devdoctor/devdoctor/cli/internal/core/fixers"
	"github.com/devdoctor/devdoctor/cli/internal/core/provider"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

const ID = "docker_compose"

type Provider struct{}

func New() Provider {
	return Provider{}
}

func (Provider) ID() string {
	return ID
}

func (Provider) Name() string {
	return "Docker Compose"
}

func (Provider) Version() string {
	return "0.1.0"
}

func (Provider) Type() provider.ProviderType {
	return provider.TypeServiceRuntime
}

func (Provider) Capabilities() []provider.Capability {
	return []provider.Capability{
		capability.FilesystemRead,
		capability.ProcessExecReadOnly,
		capability.DockerInspect,
		capability.DockerServiceStart,
	}
}

func (Provider) SupportedPlatforms() []provider.PlatformConstraint {
	return provider.SupportedDesktopPlatforms()
}

func (p Provider) Detect(_ context.Context, workspace coredetect.Workspace) provider.DetectionResult {
	root := workspace.Root()
	facts := []coredetect.ProjectFact{}
	for _, name := range ComposeFileNames() {
		if exists(filepath.Join(root, name)) {
			facts = append(facts, fact("compose_file_found", name))
			break
		}
	}
	return provider.DetectionResult{ProviderID: p.ID(), Detected: len(facts) > 0, Facts: facts}
}

func (Provider) Checks(_ context.Context, cfg config.Config, _ coredetect.Facts) []checks.Check {
	dockerSeverity := severityFor(cfg, "docker.running", engine.SeverityError)
	serviceSeverity := severityFor(cfg, "docker.compose_service", engine.SeverityError)
	healthSeverity := severityFor(cfg, "docker_compose.service_health", engine.SeverityError)
	return []checks.Check{
		checks.FuncCheck{
			CheckID:       "docker.running",
			CheckName:     "Docker daemon running",
			CheckCategory: "docker",
			CheckSeverity: dockerSeverity,
			RequiredCaps:  []capability.Capability{capability.DockerInspect},
			RunFunc: func(_ context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
				result := legacydocker.Running(runtime.Root(), cfg.Services, dockerSeverity)
				result.ProviderID = ID
				result.ProviderType = string(provider.TypeServiceRuntime)
				result.Capabilities = []string{string(capability.DockerInspect)}
				return result
			},
		},
		checks.FuncCheck{
			CheckID:       "docker.compose_service",
			CheckName:     "Docker Compose service configured",
			CheckCategory: "docker",
			CheckSeverity: serviceSeverity,
			RequiredCaps:  []capability.Capability{capability.FilesystemRead},
			RunFunc: func(_ context.Context, _ checks.Runtime, _ coredetect.Facts) engine.CheckResult {
				return composeServicesConfigured(cfg, "docker.compose_service", serviceSeverity)
			},
		},
		checks.FuncCheck{
			CheckID:       "docker_compose.service_health",
			CheckName:     "Docker Compose service health",
			CheckCategory: "docker_compose",
			CheckSeverity: healthSeverity,
			RequiredCaps:  []capability.Capability{capability.DockerInspect},
			RunFunc: func(ctx context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
				return inspectComposeServices(ctx, runtime.Root(), cfg, healthSeverity)
			},
		},
	}
}

func (Provider) Fixers(_ context.Context, cfg config.Config, facts coredetect.Facts) []fixers.Fixer {
	return []fixers.Fixer{fixers.FuncFixer{
		FixerID:      "docker.compose_up",
		FixerName:    "Start Docker Compose services",
		FixerRisk:    engine.FixRiskServiceStartRequiresConsent,
		RequiredCaps: []capability.Capability{capability.DockerServiceStart},
		PlanFunc: func(context.Context, engine.CheckResult, coredetect.Facts) engine.FixPlanItem {
			if len(cfg.Services) == 0 {
				if _, ok := facts.String("compose_file_found"); !ok {
					return engine.FixPlanItem{}
				}
			}
			composeFile := firstComposeFile(cfg, facts)
			argv := []string{"docker", "compose"}
			if composeFile != "" {
				argv = append(argv, "-f", composeFile)
			}
			argv = append(argv, "up", "-d")
			return engine.FixPlanItem{
				ID:      "docker.compose_up",
				Risk:    engine.FixRiskServiceStartRequiresConsent,
				Preview: "docker compose services may be started after explicit consent",
				Commands: []engine.CommandPreview{{
					Argv:            argv,
					CWD:             ".",
					RequiresNetwork: false,
					Source:          string(execution.SourceBuiltIn),
					Consent:         string(execution.ConsentAlways),
				}},
				Manual:   true,
				CanApply: false,
			}
		},
	}}
}

func ComposeFileNames() []string {
	return []string{"compose.yaml", "compose.yml", "docker-compose.yaml", "docker-compose.yml"}
}

func composeServicesConfigured(cfg config.Config, id string, severity engine.Severity) engine.CheckResult {
	if len(cfg.Services) == 0 {
		return engine.CheckResult{
			ID:           id,
			ProviderID:   ID,
			ProviderType: string(provider.TypeServiceRuntime),
			Category:     category(id),
			Status:       engine.StatusNotApplicable,
			Severity:     engine.SeverityInfo,
			Message:      "no docker compose services are configured",
		}
	}
	for name, service := range cfg.Services {
		result := legacydocker.ComposeServiceConfigured(name, service, severity)
		if result.Status != engine.StatusPass {
			result.ID = id
			result.ProviderID = ID
			result.ProviderType = string(provider.TypeServiceRuntime)
			result.Capabilities = []string{string(capability.FilesystemRead)}
			return result
		}
	}
	return engine.CheckResult{
		ID:           id,
		ProviderID:   ID,
		ProviderType: string(provider.TypeServiceRuntime),
		Capabilities: []string{string(capability.FilesystemRead)},
		Category:     category(id),
		Status:       engine.StatusPass,
		Severity:     severity,
		Message:      "docker compose services are configured",
	}
}

func inspectComposeServices(ctx context.Context, root string, cfg config.Config, severity engine.Severity) engine.CheckResult {
	if len(cfg.Services) == 0 {
		return engine.CheckResult{
			ID:           "docker_compose.service_health",
			ProviderID:   ID,
			ProviderType: string(provider.TypeServiceRuntime),
			Category:     "docker_compose",
			Status:       engine.StatusNotApplicable,
			Severity:     engine.SeverityInfo,
			Message:      "no docker compose services are configured",
		}
	}
	evidence := []engine.Evidence{}
	for name, service := range cfg.Services {
		if service.ComposeFile == "" || service.Service == "" {
			return composeServicesConfigured(cfg, "docker_compose.service_health", severity)
		}
		state, err := inspectServiceState(ctx, root, service.ComposeFile, service.Service)
		evidence = append(evidence,
			engine.Evidence{Key: "service_name", Value: name, Sensitivity: engine.SensitivityRepoMetadata},
			engine.Evidence{Key: "compose_file_found", Value: service.ComposeFile, Sensitivity: engine.SensitivityRepoMetadata},
		)
		if err != nil {
			return engine.CheckResult{
				ID:             "docker_compose.service_health",
				ProviderID:     ID,
				ProviderType:   string(provider.TypeServiceRuntime),
				Capabilities:   []string{string(capability.DockerInspect)},
				Category:       "docker_compose",
				Status:         engine.StatusFail,
				Severity:       severity,
				Message:        "docker compose service status could not be inspected",
				Evidence:       evidence,
				SuggestedFixID: "docker.compose_up",
			}
		}
		evidence = append(evidence, engine.Evidence{Key: "service_state", Value: state, Sensitivity: engine.SensitivityLocalMachineMetadata})
		if state != "running" && state != "healthy" {
			return engine.CheckResult{
				ID:             "docker_compose.service_health",
				ProviderID:     ID,
				ProviderType:   string(provider.TypeServiceRuntime),
				Capabilities:   []string{string(capability.DockerInspect)},
				Category:       "docker_compose",
				Status:         engine.StatusFail,
				Severity:       severity,
				Message:        "one or more docker compose services are not running",
				Evidence:       evidence,
				SuggestedFixID: "docker.compose_up",
			}
		}
	}
	return engine.CheckResult{
		ID:           "docker_compose.service_health",
		ProviderID:   ID,
		ProviderType: string(provider.TypeServiceRuntime),
		Capabilities: []string{string(capability.DockerInspect)},
		Category:     "docker_compose",
		Status:       engine.StatusPass,
		Severity:     severity,
		Message:      "docker compose services are running",
		Evidence:     evidence,
	}
}

func inspectServiceState(parent context.Context, root string, composeFile string, serviceName string) (string, error) {
	ctx, cancel := context.WithTimeout(parent, 2*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, "docker", "compose", "-f", composeFile, "ps", "--format", "json", serviceName)
	cmd.Dir = root
	output, err := cmd.Output()
	if err != nil {
		return "", err
	}
	state := parseComposeState(output)
	if state == "" {
		return "", os.ErrNotExist
	}
	return state, nil
}

func parseComposeState(output []byte) string {
	var items []map[string]any
	if err := json.Unmarshal(output, &items); err == nil && len(items) > 0 {
		return stateFromMap(items[0])
	}
	var item map[string]any
	if err := json.Unmarshal(output, &item); err == nil && len(item) > 0 {
		return stateFromMap(item)
	}
	text := strings.TrimSpace(string(output))
	if strings.Contains(strings.ToLower(text), "running") {
		return "running"
	}
	return ""
}

func stateFromMap(item map[string]any) string {
	for _, key := range []string{"Health", "State", "Status"} {
		value, ok := item[key]
		if !ok {
			continue
		}
		state := strings.ToLower(strings.TrimSpace(strings.Trim(strings.Split(fmt.Sprint(value), " ")[0], "\"")))
		if state != "" {
			return state
		}
	}
	return ""
}

func firstComposeFile(cfg config.Config, facts coredetect.Facts) string {
	for _, service := range cfg.Services {
		if service.ComposeFile != "" {
			return service.ComposeFile
		}
	}
	if value, ok := facts.String("compose_file_found"); ok {
		return value
	}
	return ""
}

func category(id string) string {
	if id == "docker_compose.service_health" {
		return "docker_compose"
	}
	return "docker"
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
