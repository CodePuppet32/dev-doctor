package config

import (
	"fmt"
	"path/filepath"
	"sort"
	"strings"
)

type DetectedProject struct {
	Name            string
	HasPackageJSON  bool
	PackageManager  string
	ComposeFile     string
	EnvExampleFile  string
	RequiredEnvKeys []string
	NodeVersion     string
	ServicePorts    []int
	Python          DetectedPythonProject
}

type DetectedPythonProject struct {
	Detected              bool
	ProjectName           string
	Version               string
	VersionSource         string
	PackageManager        string
	HasPyProject          bool
	HasUVLock             bool
	HasPoetryLock         bool
	HasRequirementsTxt    bool
	HasRequirementsIn     bool
	HasVenv               bool
	HasManagePy           bool
	HasAlembic            bool
	HasDevContainer       bool
	HasMultiplePyProjects bool
	HasDjango             bool
	HasFastAPI            bool
	HasFlask              bool
}

func RenderDefaultConfig(d DetectedProject) string {
	name := d.Name
	if name == "" {
		name = filepath.Base(".")
	}
	nodeVersion := d.NodeVersion
	if nodeVersion == "" {
		nodeVersion = "20.x"
	}
	packageManager := d.PackageManager
	if packageManager == "" && d.HasPackageJSON {
		packageManager = "npm"
	}

	var b strings.Builder
	b.WriteString("version: 1\n\n")
	b.WriteString("project:\n")
	b.WriteString(fmt.Sprintf("  name: %s\n", quoteYAML(name)))
	b.WriteString("  owner: platform\n\n")
	b.WriteString("requires:\n")
	b.WriteString("  devdoctor: \">=0.1.0\"\n")
	b.WriteString("  capabilities:\n")
	b.WriteString("    - node.version\n")
	b.WriteString("    - package_manager.detected\n")
	if d.ComposeFile != "" {
		b.WriteString("    - docker.compose\n")
	}
	b.WriteString("    - env.required\n")
	b.WriteString("    - ports.available\n\n")
	b.WriteString("providers:\n")
	b.WriteString("  enabled:\n")
	b.WriteString("    - node\n")
	b.WriteString("    - package_managers\n")
	if d.ComposeFile != "" {
		b.WriteString("    - docker_compose\n")
	}
	b.WriteString("    - env_files\n")
	b.WriteString("    - git\n\n")
	b.WriteString("rule_packs:\n")
	b.WriteString("  - id: devdoctor.node\n")
	b.WriteString("    version: \"0.1.x\"\n")
	b.WriteString("    source: builtin\n")
	if d.ComposeFile != "" {
		b.WriteString("  - id: devdoctor.docker_compose\n")
		b.WriteString("    version: \"0.1.x\"\n")
		b.WriteString("    source: builtin\n")
	}
	b.WriteString("  - id: devdoctor.env_files\n")
	b.WriteString("    version: \"0.1.x\"\n")
	b.WriteString("    source: builtin\n\n")
	b.WriteString("runtime:\n")
	b.WriteString("  node:\n")
	b.WriteString(fmt.Sprintf("    version: %s\n", quoteYAML(nodeVersion)))
	b.WriteString("    required: true\n\n")
	b.WriteString("package_manager:\n")
	b.WriteString(fmt.Sprintf("  name: %s\n", packageManager))
	b.WriteString("  version: \"9.x\"\n")
	b.WriteString("  required: true\n\n")
	b.WriteString("services:\n")
	if d.ComposeFile == "" {
		b.WriteString("  {}\n\n")
	} else {
		port := 5432
		if len(d.ServicePorts) > 0 {
			port = d.ServicePorts[0]
		}
		b.WriteString("  app:\n")
		b.WriteString("    runtime: docker_compose\n")
		b.WriteString(fmt.Sprintf("    compose_file: %s\n", d.ComposeFile))
		b.WriteString("    service: app\n")
		b.WriteString(fmt.Sprintf("    port: %d\n", port))
		b.WriteString("    healthcheck:\n")
		b.WriteString("      command:\n")
		b.WriteString(fmt.Sprintf("        argv: [\"docker\", \"compose\", \"-f\", %s, \"ps\"]\n", quoteYAML(d.ComposeFile)))
		b.WriteString("      timeout_seconds: 5\n\n")
	}
	b.WriteString("env:\n")
	b.WriteString("  files:\n")
	b.WriteString("    - .env\n")
	if d.EnvExampleFile != "" {
		b.WriteString(fmt.Sprintf("  example_file: %s\n", d.EnvExampleFile))
	}
	b.WriteString("  required:\n")
	keys := append([]string(nil), d.RequiredEnvKeys...)
	sort.Strings(keys)
	if len(keys) == 0 {
		b.WriteString("    []\n")
	} else {
		for _, key := range keys {
			b.WriteString(fmt.Sprintf("    - %s\n", key))
		}
	}
	b.WriteString("  upload_key_names: false\n\n")
	b.WriteString("commands:\n")
	if packageManager == "" {
		b.WriteString("  {}\n\n")
	} else {
		b.WriteString("  install:\n")
		b.WriteString("    command:\n")
		b.WriteString(fmt.Sprintf("      argv: [%s, \"install\"]\n", quoteYAML(packageManager)))
		b.WriteString("    cwd: \".\"\n")
		b.WriteString("    requires_network: true\n")
		b.WriteString("    risk: network_or_install_requires_consent\n")
		b.WriteString("    approval: first_run\n\n")
	}
	b.WriteString("checks:\n")
	b.WriteString("  - id: node.version\n")
	b.WriteString("    severity: error\n")
	b.WriteString("  - id: package_manager.detected\n")
	b.WriteString("    severity: error\n")
	if d.ComposeFile != "" {
		b.WriteString("  - id: docker.running\n")
		b.WriteString("    severity: error\n")
	}
	b.WriteString("  - id: env.required\n")
	b.WriteString("    severity: error\n")
	b.WriteString("  - id: ports.available\n")
	b.WriteString("    severity: warning\n\n")
	b.WriteString("reporting:\n")
	b.WriteString("  upload_results: false\n")
	b.WriteString("  upload_machine_name: false\n")
	b.WriteString("  upload_username: false\n")
	b.WriteString("  upload_env_key_names: false\n")
	return b.String()
}

func RenderPythonConfig(d DetectedProject) string {
	name := d.Python.ProjectName
	if name == "" {
		name = d.Name
	}
	if name == "" {
		name = filepath.Base(".")
	}
	pythonVersion := d.Python.Version
	if pythonVersion == "" {
		pythonVersion = ">=3.11,<3.13"
	}
	manager := d.Python.PackageManager
	if manager == "" {
		manager = "uv"
	}

	var b strings.Builder
	b.WriteString("version: 1\n\n")
	b.WriteString("project:\n")
	b.WriteString(fmt.Sprintf("  name: %s\n", quoteYAML(name)))
	b.WriteString("  owner: platform\n\n")
	b.WriteString("requires:\n")
	b.WriteString("  devdoctor: \">=0.1.0\"\n")
	b.WriteString("  capabilities:\n")
	for _, capability := range []string{
		"python.runtime.available",
		"python.version",
		"python.venv.exists",
		"python.package_manager.detected",
		"python.pyproject.valid",
		"env.required",
	} {
		b.WriteString(fmt.Sprintf("    - %s\n", capability))
	}
	if d.ComposeFile != "" {
		b.WriteString("    - docker.compose\n")
	}
	b.WriteString("\nproviders:\n")
	b.WriteString("  enabled:\n")
	for _, id := range []string{
		"python_runtime",
		"python_environment",
		"python_package_manager",
		"pyproject",
		"python_quality",
		"python_framework",
		"python_migrations",
		"python_workspace",
	} {
		b.WriteString(fmt.Sprintf("    - %s\n", id))
	}
	if d.ComposeFile != "" {
		b.WriteString("    - docker_compose\n")
	}
	b.WriteString("    - env_files\n")
	b.WriteString("    - git\n\n")
	b.WriteString("rule_packs:\n")
	for _, id := range []string{"devdoctor.python", "devdoctor.python.quality", "devdoctor.python.web"} {
		b.WriteString(fmt.Sprintf("  - id: %s\n", id))
		b.WriteString("    version: \"0.1.x\"\n")
		b.WriteString("    source: builtin\n")
	}
	if d.ComposeFile != "" {
		b.WriteString("  - id: devdoctor.docker_compose\n")
		b.WriteString("    version: \"0.1.x\"\n")
		b.WriteString("    source: builtin\n")
	}
	b.WriteString("  - id: devdoctor.env_files\n")
	b.WriteString("    version: \"0.1.x\"\n")
	b.WriteString("    source: builtin\n\n")
	b.WriteString("runtime:\n")
	b.WriteString("  python:\n")
	b.WriteString(fmt.Sprintf("    version: %s\n", quoteYAML(pythonVersion)))
	b.WriteString("    sources:\n")
	for _, source := range []string{"pyproject_requires_python", "python_version_file", "runtime_txt", "tool_versions", "mise_toml"} {
		b.WriteString(fmt.Sprintf("      - %s\n", source))
	}
	b.WriteString("    required: true\n\n")
	b.WriteString("python:\n")
	b.WriteString("  environment:\n")
	b.WriteString("    manager: auto\n")
	b.WriteString("    path: \".venv\"\n")
	b.WriteString("    require_active: true\n\n")
	b.WriteString("  package_manager:\n")
	b.WriteString(fmt.Sprintf("    preferred: %s\n", manager))
	b.WriteString("    allowed:\n")
	for _, item := range []string{"uv", "poetry", "pip", "pip_tools"} {
		b.WriteString(fmt.Sprintf("      - %s\n", item))
	}
	b.WriteString("\n")
	b.WriteString("  dependency_groups:\n")
	b.WriteString("    include:\n")
	b.WriteString("      - default\n")
	b.WriteString("      - dev\n\n")
	b.WriteString("  quality:\n")
	writeQualityCommand(&b, "lint", "ruff", []string{"uv", "run", "ruff", "check", "."})
	writeQualityCommand(&b, "test", "pytest", []string{"uv", "run", "pytest"})
	writeQualityCommand(&b, "typecheck", "pyright", []string{"uv", "run", "pyright"})
	b.WriteString("  frameworks:\n")
	b.WriteString("    detect:\n")
	for _, framework := range []string{"django", "fastapi", "flask"} {
		b.WriteString(fmt.Sprintf("      - %s\n", framework))
	}
	if d.ComposeFile == "" {
		b.WriteString("\nservices: {}\n\n")
	} else {
		b.WriteString("\nservices:\n")
		writeServiceConfig(&b, d)
	}
	b.WriteString("env:\n")
	b.WriteString("  files:\n")
	b.WriteString("    - .env\n")
	if d.EnvExampleFile != "" {
		b.WriteString(fmt.Sprintf("  example_file: %s\n", d.EnvExampleFile))
	}
	keys := append([]string(nil), d.RequiredEnvKeys...)
	sort.Strings(keys)
	if len(keys) == 0 {
		b.WriteString("  required: []\n")
	} else {
		b.WriteString("  required:\n")
		for _, key := range keys {
			b.WriteString(fmt.Sprintf("    - %s\n", key))
		}
	}
	b.WriteString("  upload_key_names: false\n\n")
	b.WriteString("checks:\n")
	for _, check := range pythonDefaultChecks(d) {
		b.WriteString(fmt.Sprintf("  - id: %s\n", check.id))
		b.WriteString(fmt.Sprintf("    severity: %s\n", check.severity))
	}
	b.WriteString("\nreporting:\n")
	b.WriteString("  upload_results: false\n")
	b.WriteString("  upload_machine_name: false\n")
	b.WriteString("  upload_username: false\n")
	b.WriteString("  upload_env_key_names: false\n")
	b.WriteString("  upload_dependency_names: false\n")
	return b.String()
}

func writeQualityCommand(b *strings.Builder, name string, tool string, argv []string) {
	b.WriteString(fmt.Sprintf("    %s:\n", name))
	b.WriteString(fmt.Sprintf("      tool: %s\n", tool))
	b.WriteString("      command:\n")
	b.WriteString("        argv: [")
	for index, arg := range argv {
		if index > 0 {
			b.WriteString(", ")
		}
		b.WriteString(quoteYAML(arg))
	}
	b.WriteString("]\n")
	b.WriteString("        risk: repo_command_requires_consent\n\n")
}

func writeServiceConfig(b *strings.Builder, d DetectedProject) {
	port := 5432
	if len(d.ServicePorts) > 0 {
		port = d.ServicePorts[0]
	}
	b.WriteString("  postgres:\n")
	b.WriteString("    provider: docker_compose\n")
	b.WriteString(fmt.Sprintf("    compose_file: %s\n", d.ComposeFile))
	b.WriteString("    service: postgres\n")
	b.WriteString(fmt.Sprintf("    port: %d\n\n", port))
}

func pythonDefaultChecks(d DetectedProject) []struct {
	id       string
	severity string
} {
	checks := []struct {
		id       string
		severity string
	}{
		{"python.runtime.available", "error"},
		{"python.version", "error"},
		{"python.venv.exists", "error"},
		{"python.venv.active", "warning"},
		{"python.package_manager.detected", "error"},
		{"python.package_manager.available", "error"},
		{"python.lockfile.present", "warning"},
		{"python.dependencies.installed", "error"},
		{"python.pyproject.present", "warning"},
		{"python.pyproject.valid", "error"},
		{"python.ruff.configured", "warning"},
		{"python.pytest.configured", "warning"},
		{"python.django.detected", "info"},
		{"python.fastapi.detected", "info"},
		{"python.flask.detected", "info"},
		{"python.migrations.detected", "info"},
		{"python.workspace.detected", "info"},
		{"env.required", "error"},
	}
	if d.ComposeFile != "" {
		checks = append(checks, struct {
			id       string
			severity string
		}{"docker.running", "error"})
	}
	if d.Python.HasDevContainer {
		checks = append(checks, struct {
			id       string
			severity string
		}{"devcontainer.detected", "info"})
	}
	return checks
}

func quoteYAML(value string) string {
	return fmt.Sprintf("%q", value)
}
