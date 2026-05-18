package workspace

import (
	"context"
	"path/filepath"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/core/capability"
	"github.com/devdoctor/devdoctor/cli/internal/core/checks"
	coredetect "github.com/devdoctor/devdoctor/cli/internal/core/detect"
	"github.com/devdoctor/devdoctor/cli/internal/core/fixers"
	"github.com/devdoctor/devdoctor/cli/internal/core/provider"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
	"github.com/devdoctor/devdoctor/cli/internal/providers/python/common"
)

const ID = "python_workspace"

type Provider struct{}

func New() Provider {
	return Provider{}
}

func (Provider) ID() string {
	return ID
}

func (Provider) Name() string {
	return "Python workspace"
}

func (Provider) Version() string {
	return "0.1.0"
}

func (Provider) Type() provider.ProviderType {
	return provider.TypeRepo
}

func (Provider) Capabilities() []provider.Capability {
	return []provider.Capability{capability.FilesystemRead}
}

func (Provider) SupportedPlatforms() []provider.PlatformConstraint {
	return provider.SupportedDesktopPlatforms()
}

func (p Provider) Detect(_ context.Context, workspace coredetect.Workspace) provider.DetectionResult {
	root := workspace.Root()
	pyprojects := common.ListPyProjects(root)
	info := common.ParsePyProject(root)
	members := workspaceMembers(root, pyprojects, info)
	detected := len(pyprojects) > 1 || info.UVWorkspace || len(members) > 0
	facts := []coredetect.ProjectFact{
		common.Fact(ID, "python_workspace_detected", detected, engine.SensitivityRepoMetadata),
		common.Fact(ID, "python_workspace_member_count", len(members), engine.SensitivityRepoMetadata),
		common.Fact(ID, "devcontainer_detected", common.DevContainerPresent(root), engine.SensitivityRepoMetadata),
	}
	return provider.DetectionResult{ProviderID: p.ID(), Detected: detected || common.DevContainerPresent(root), Facts: facts}
}

func (Provider) Checks(_ context.Context, cfg config.Config, _ coredetect.Facts) []checks.Check {
	return []checks.Check{
		workspaceDetectedCheck(cfg),
		membersDetectedCheck(cfg),
		profileRootValidCheck(cfg),
		devContainerDetectedCheck(cfg),
	}
}

func (Provider) Fixers(context.Context, config.Config, coredetect.Facts) []fixers.Fixer {
	return nil
}

func workspaceDetectedCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.workspace.detected", engine.SeverityInfo)
	return checks.FuncCheck{
		CheckID:       "python.workspace.detected",
		CheckName:     "Python workspace detected",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.FilesystemRead},
		RunFunc: func(_ context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			info := common.ParsePyProject(runtime.Root())
			pyprojects := common.ListPyProjects(runtime.Root())
			detected := len(pyprojects) > 1 || info.UVWorkspace || len(workspaceMembers(runtime.Root(), pyprojects, info)) > 0
			status := engine.StatusPass
			message := "Python workspace signals were detected"
			if !detected {
				status = engine.StatusNotApplicable
				message = "Python workspace signals were not detected"
			}
			return engine.CheckResult{
				ID:           "python.workspace.detected",
				ProviderID:   ID,
				ProviderType: string(provider.TypeRepo),
				Capabilities: []string{string(capability.FilesystemRead)},
				Category:     "python",
				Status:       status,
				Severity:     severity,
				Message:      message,
				Evidence: []engine.Evidence{
					common.Evidence("workspace_detected", detected, engine.SensitivityRepoMetadata),
					common.Evidence("pyproject_count", len(pyprojects), engine.SensitivityRepoMetadata),
					common.Evidence("uv_workspace", info.UVWorkspace, engine.SensitivityRepoMetadata),
				},
			}
		},
	}
}

func membersDetectedCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.workspace.members.detected", engine.SeverityInfo)
	return checks.FuncCheck{
		CheckID:       "python.workspace.members.detected",
		CheckName:     "Python workspace members detected",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.FilesystemRead},
		RunFunc: func(_ context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			info := common.ParsePyProject(runtime.Root())
			members := workspaceMembers(runtime.Root(), common.ListPyProjects(runtime.Root()), info)
			detected := len(members) > 0
			status := engine.StatusPass
			message := "Python workspace members were detected"
			if !detected {
				status = engine.StatusNotApplicable
				message = "Python workspace members were not detected"
			}
			return engine.CheckResult{
				ID:           "python.workspace.members.detected",
				ProviderID:   ID,
				ProviderType: string(provider.TypeRepo),
				Capabilities: []string{string(capability.FilesystemRead)},
				Category:     "python",
				Status:       status,
				Severity:     severity,
				Message:      message,
				Evidence:     []engine.Evidence{common.Evidence("workspace_member_count", len(members), engine.SensitivityRepoMetadata)},
			}
		},
	}
}

func profileRootValidCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.profile.root.valid", engine.SeverityError)
	return checks.FuncCheck{
		CheckID:       "python.profile.root.valid",
		CheckName:     "Python profile roots valid",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.FilesystemRead},
		RunFunc: func(_ context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			invalid := 0
			for _, profile := range cfg.Profiles {
				if profile.Root == "" {
					continue
				}
				if !common.Exists(filepath.Join(runtime.Root(), profile.Root)) {
					invalid++
				}
			}
			status := engine.StatusPass
			message := "profile roots exist"
			if invalid > 0 {
				status = engine.StatusFail
				message = "one or more profile roots do not exist"
			}
			return engine.CheckResult{
				ID:           "python.profile.root.valid",
				ProviderID:   ID,
				ProviderType: string(provider.TypeRepo),
				Capabilities: []string{string(capability.FilesystemRead)},
				Category:     "python",
				Status:       status,
				Severity:     severity,
				Message:      message,
				Evidence:     []engine.Evidence{common.Evidence("invalid_profile_root_count", invalid, engine.SensitivityRepoMetadata)},
			}
		},
	}
}

func devContainerDetectedCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "devcontainer.detected", engine.SeverityInfo)
	return checks.FuncCheck{
		CheckID:       "devcontainer.detected",
		CheckName:     "Dev Container detected",
		CheckCategory: "devcontainer",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.FilesystemRead},
		RunFunc: func(_ context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			detected := common.DevContainerPresent(runtime.Root())
			status := engine.StatusPass
			message := "Dev Container configuration was detected"
			if !detected {
				status = engine.StatusNotApplicable
				message = "Dev Container configuration was not detected"
			}
			return engine.CheckResult{
				ID:           "devcontainer.detected",
				ProviderID:   ID,
				ProviderType: string(provider.TypeRepo),
				Capabilities: []string{string(capability.FilesystemRead)},
				Category:     "devcontainer",
				Status:       status,
				Severity:     severity,
				Message:      message,
				Evidence:     []engine.Evidence{common.Evidence("devcontainer_detected", detected, engine.SensitivityRepoMetadata)},
			}
		},
	}
}

func workspaceMembers(root string, pyprojects []string, info common.PyProjectInfo) []string {
	members := append([]string(nil), info.WorkspaceMembers...)
	for _, rel := range pyprojects {
		dir := filepath.Dir(rel)
		if dir == "." {
			continue
		}
		if hasWorkspacePrefix(dir) {
			members = append(members, filepath.ToSlash(dir))
		}
	}
	for _, prefix := range []string{"apps", "packages", "services"} {
		for _, candidate := range []string{filepath.Join(root, prefix)} {
			if common.Exists(candidate) {
				members = append(members, prefix+"/*")
			}
		}
	}
	return uniqueStrings(members)
}

func hasWorkspacePrefix(dir string) bool {
	for _, prefix := range []string{"apps/", "packages/", "services/"} {
		if len(dir) > len(prefix) && dir[:len(prefix)] == prefix {
			return true
		}
	}
	return false
}

func uniqueStrings(values []string) []string {
	seen := map[string]struct{}{}
	out := []string{}
	for _, value := range values {
		if value == "" {
			continue
		}
		if _, ok := seen[value]; ok {
			continue
		}
		seen[value] = struct{}{}
		out = append(out, value)
	}
	return out
}
