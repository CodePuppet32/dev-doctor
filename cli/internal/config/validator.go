package config

import (
	"errors"
	"fmt"
	"slices"
)

var KnownTopLevelFields = map[string]struct{}{
	"version":         {},
	"project":         {},
	"requires":        {},
	"providers":       {},
	"rule_packs":      {},
	"profiles":        {},
	"runtime":         {},
	"package_manager": {},
	"python":          {},
	"services":        {},
	"env":             {},
	"commands":        {},
	"checks":          {},
	"reporting":       {},
}

var KnownCheckIDs = []string{
	"node.version",
	"package_manager.detected",
	"package_manager.version",
	"docker.running",
	"docker.compose",
	"docker.compose_service",
	"docker_compose.service_health",
	"env.required",
	"ports.available",
	"git.hooks_installed",
	"postgres.ready",
	"redis.ready",
	"python.project.detected",
	"python.runtime.available",
	"python.version",
	"python.version_source",
	"python.venv.exists",
	"python.venv.active",
	"python.venv.matches_project",
	"python.venv.ignored_by_git",
	"python.package_manager.detected",
	"python.package_manager.available",
	"python.lockfile.present",
	"python.dependencies.installed",
	"python.dependencies.lock_consistent",
	"python.pyproject.present",
	"python.pyproject.valid",
	"python.requires_python.present",
	"python.tooling.configured",
	"python.ruff.configured",
	"python.ruff.available",
	"python.pytest.configured",
	"python.pytest.available",
	"python.typecheck.configured",
	"python.precommit.configured",
	"python.django.detected",
	"python.django.manage_py.present",
	"python.fastapi.detected",
	"python.flask.detected",
	"python.migrations.detected",
	"python.alembic.config_present",
	"python.django.migrations.present",
	"python.migrations.status_command.available",
	"python.workspace.detected",
	"python.workspace.members.detected",
	"python.profile.root.valid",
	"devcontainer.detected",
}

var KnownSeverities = []string{"info", "warning", "error", "critical"}

var KnownProviderIDs = []string{
	"node",
	"package_managers",
	"docker_compose",
	"env_files",
	"postgres",
	"redis",
	"git",
	"python_runtime",
	"python_environment",
	"python_package_manager",
	"pyproject",
	"python_quality",
	"python_framework",
	"python_migrations",
	"python_workspace",
}

var KnownRulePackSources = []string{"builtin", "org_policy", "third_party"}

var KnownFixRisks = []string{
	"read_only",
	"local_write_non_destructive",
	"repo_command_requires_consent",
	"network_or_install_requires_consent",
	"service_start_requires_consent",
	"global_machine_change_requires_consent",
	"destructive_requires_typed_confirmation",
	"manual_only",
	"unsupported",
}

var KnownApprovalModes = []string{
	"not_required",
	"first_run",
	"always",
	"typed",
	"manual_only",
	"every_run",
	"never",
}

func Validate(cfg Config) error {
	if cfg.Version == 0 {
		return errors.New("missing version")
	}
	if cfg.Version != 1 {
		return fmt.Errorf("unsupported version: %d", cfg.Version)
	}
	if cfg.Project.Name == "" {
		return errors.New("project.name is required")
	}

	for _, check := range cfg.Checks {
		if !slices.Contains(KnownCheckIDs, check.ID) {
			return fmt.Errorf("unknown check id: %s", check.ID)
		}
		if !slices.Contains(KnownSeverities, check.Severity) {
			return fmt.Errorf("invalid severity for %s: %s", check.ID, check.Severity)
		}
	}

	for _, id := range cfg.Providers.Enabled {
		if !slices.Contains(KnownProviderIDs, id) {
			return fmt.Errorf("unknown provider id: %s", id)
		}
	}

	for _, rulePack := range cfg.RulePacks {
		if rulePack.ID == "" {
			return errors.New("rule_packs.id is required")
		}
		if rulePack.Version == "" {
			return fmt.Errorf("rule_packs.%s.version is required", rulePack.ID)
		}
		if !slices.Contains(KnownRulePackSources, rulePack.Source) {
			return fmt.Errorf("rule_packs.%s.source is invalid: %s", rulePack.ID, rulePack.Source)
		}
	}

	for name, profile := range cfg.Profiles {
		for _, id := range profile.Providers {
			if !slices.Contains(KnownProviderIDs, id) {
				return fmt.Errorf("profiles.%s has unknown provider id: %s", name, id)
			}
		}
		for _, check := range profile.Checks {
			if !slices.Contains(KnownCheckIDs, check.ID) {
				return fmt.Errorf("profiles.%s has unknown check id: %s", name, check.ID)
			}
			if !slices.Contains(KnownSeverities, check.Severity) {
				return fmt.Errorf("profiles.%s has invalid severity for %s: %s", name, check.ID, check.Severity)
			}
		}
	}

	for name, command := range cfg.Commands {
		if err := validateCommandSpec(command.Command); err != nil {
			return fmt.Errorf("commands.%s.command: %w", name, err)
		}
		if !slices.Contains(KnownFixRisks, command.Risk) {
			return fmt.Errorf("commands.%s.risk is invalid: %s", name, command.Risk)
		}
		if !slices.Contains(KnownApprovalModes, command.Approval) {
			return fmt.Errorf("commands.%s.approval is invalid: %s", name, command.Approval)
		}
	}

	if err := validatePythonConfig(cfg.Python); err != nil {
		return err
	}

	for name, service := range cfg.Services {
		runtime := service.Runtime
		if runtime == "" {
			runtime = service.Provider
		}
		if runtime != "docker_compose" && runtime != "local_process" && runtime != "" {
			return fmt.Errorf("services.%s.runtime is invalid: %s", name, service.Runtime)
		}
		if service.Healthcheck != nil {
			if err := validateCommandSpec(service.Healthcheck.Command); err != nil {
				return fmt.Errorf("services.%s.healthcheck.command: %w", name, err)
			}
		}
	}

	return nil
}

func validatePythonConfig(python PythonConfig) error {
	for _, manager := range python.PackageManager.Allowed {
		if !slices.Contains([]string{"uv", "poetry", "pip", "pip_tools", "conda", "mamba", "pdm", "hatch"}, manager) {
			return fmt.Errorf("python.package_manager.allowed has unsupported manager: %s", manager)
		}
	}
	if python.PackageManager.Preferred != "" &&
		!slices.Contains([]string{"auto", "uv", "poetry", "pip", "pip_tools", "conda", "mamba", "pdm", "hatch"}, python.PackageManager.Preferred) {
		return fmt.Errorf("python.package_manager.preferred is invalid: %s", python.PackageManager.Preferred)
	}
	if python.Environment.Manager != "" &&
		!slices.Contains([]string{"auto", "uv", "venv", "conda"}, python.Environment.Manager) {
		return fmt.Errorf("python.environment.manager is invalid: %s", python.Environment.Manager)
	}
	for _, framework := range python.Frameworks.Detect {
		if !slices.Contains([]string{"django", "fastapi", "flask"}, framework) {
			return fmt.Errorf("python.frameworks.detect has unsupported framework: %s", framework)
		}
	}
	for name, command := range map[string]PythonQualityCommandSpec{
		"python.quality.lint.command":      python.Quality.Lint.Command,
		"python.quality.test.command":      python.Quality.Test.Command,
		"python.quality.typecheck.command": python.Quality.Typecheck.Command,
	} {
		if len(command.Argv) == 0 && !command.Shell && command.Script == "" && command.Risk == "" {
			continue
		}
		if err := validatePythonQualityCommandSpec(command); err != nil {
			return fmt.Errorf("%s: %w", name, err)
		}
	}
	return nil
}

func validatePythonQualityCommandSpec(command PythonQualityCommandSpec) error {
	if command.Risk != "" && !slices.Contains(KnownFixRisks, command.Risk) {
		return fmt.Errorf("risk is invalid: %s", command.Risk)
	}
	return validateCommandSpec(CommandSpec{Argv: command.Argv, Shell: command.Shell, Script: command.Script})
}

func validateCommandSpec(command CommandSpec) error {
	hasArgv := len(command.Argv) > 0
	hasShell := command.Shell
	if !hasArgv && !hasShell {
		return errors.New("command must specify either argv or explicit shell execution")
	}
	if hasArgv && hasShell {
		return errors.New("command must not specify both argv and shell")
	}
	if hasShell && command.Script == "" {
		return errors.New("shell commands must include script")
	}
	return nil
}

func ApplyDefaults(cfg *Config) {
	if cfg.Requires.Capabilities == nil {
		cfg.Requires.Capabilities = []string{}
	}
	if cfg.Providers.Enabled == nil {
		cfg.Providers.Enabled = []string{}
	}
	if cfg.RulePacks == nil {
		cfg.RulePacks = []RulePackRef{}
	}
	if cfg.Profiles == nil {
		cfg.Profiles = map[string]ProfileConfig{}
	}
	if cfg.Services == nil {
		cfg.Services = map[string]ServiceConfig{}
	}
	if cfg.Env.Files == nil {
		cfg.Env.Files = []string{".env"}
	}
	if cfg.Env.Required == nil {
		cfg.Env.Required = []string{}
	}
	if cfg.Python.Environment.Path == "" {
		cfg.Python.Environment.Path = ".venv"
	}
	if cfg.Python.Environment.Manager == "" {
		cfg.Python.Environment.Manager = "auto"
	}
	if cfg.Python.PackageManager.Allowed == nil {
		cfg.Python.PackageManager.Allowed = []string{}
	}
	if cfg.Python.DependencyGroups.Include == nil {
		cfg.Python.DependencyGroups.Include = []string{}
	}
	if cfg.Python.Frameworks.Detect == nil {
		cfg.Python.Frameworks.Detect = []string{}
	}
	if cfg.Commands == nil {
		cfg.Commands = map[string]CommandConfig{}
	}
	for name, command := range cfg.Commands {
		if command.Approval == "" {
			command.Approval = "every_run"
			cfg.Commands[name] = command
		}
	}
	if cfg.Checks == nil {
		cfg.Checks = []CheckConfig{}
	}
}
