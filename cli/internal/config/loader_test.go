package config

import (
	"os"
	"path/filepath"
	"testing"
)

func TestParseRejectsUnknownTopLevelField(t *testing.T) {
	_, err := Parse([]byte("version: 1\nproject:\n  name: demo\nwat: true\n"))
	if err == nil {
		t.Fatal("expected error")
	}
}

func TestParseAllowsTopLevelExtension(t *testing.T) {
	cfg, err := Parse([]byte("version: 1\nproject:\n  name: demo\nx-team:\n  owner: platform\n"))
	if err != nil {
		t.Fatal(err)
	}
	if cfg.Project.Name != "demo" {
		t.Fatalf("expected project name demo, got %s", cfg.Project.Name)
	}
}

func TestParseRejectsUnknownCheckID(t *testing.T) {
	_, err := Parse([]byte("version: 1\nproject:\n  name: demo\nchecks:\n  - id: nope\n    severity: error\n"))
	if err == nil {
		t.Fatal("expected error")
	}
}

func TestParseRejectsUnknownProviderID(t *testing.T) {
	_, err := Parse([]byte("version: 1\nproject:\n  name: demo\nproviders:\n  enabled:\n    - nope\n"))
	if err == nil {
		t.Fatal("expected error")
	}
}

func TestParseRejectsUnknownCommandApproval(t *testing.T) {
	_, err := Parse([]byte(`version: 1
project:
  name: demo
commands:
  bad:
    command:
      argv: ["pnpm", "install"]
    risk: repo_command_requires_consent
    approval: sometimes
`))
	if err == nil {
		t.Fatal("expected error")
	}
}

func TestParseAcceptsSupportedCommandApprovalModes(t *testing.T) {
	for _, mode := range KnownApprovalModes {
		_, err := Parse([]byte(`version: 1
project:
  name: demo
commands:
  install:
    command:
      argv: ["pnpm", "install"]
    risk: repo_command_requires_consent
    approval: ` + mode + `
`))
		if err != nil {
			t.Fatalf("expected approval mode %s to validate: %v", mode, err)
		}
	}
}

func TestParseAcceptsPythonConfig(t *testing.T) {
	cfg, err := Parse([]byte(`version: 1
project:
  name: python-api
providers:
  enabled:
    - python_runtime
    - python_environment
    - python_package_manager
    - pyproject
rule_packs:
  - id: devdoctor.python
    version: "0.1.x"
    source: builtin
runtime:
  python:
    version: ">=3.11,<3.13"
    required: true
python:
  environment:
    manager: auto
    path: ".venv"
    require_active: true
  package_manager:
    preferred: uv
    allowed:
      - uv
      - poetry
      - pip
      - pip_tools
  quality:
    test:
      tool: pytest
      command:
        argv: ["uv", "run", "pytest"]
        risk: repo_command_requires_consent
checks:
  - id: python.runtime.available
    severity: error
  - id: python.venv.exists
    severity: error
reporting:
  upload_dependency_names: false
`))
	if err != nil {
		t.Fatal(err)
	}
	if cfg.Runtime.Python.Version != ">=3.11,<3.13" {
		t.Fatalf("unexpected Python version: %#v", cfg.Runtime.Python)
	}
	if cfg.Python.PackageManager.Preferred != "uv" {
		t.Fatalf("unexpected Python package manager config: %#v", cfg.Python.PackageManager)
	}
}

func TestParseRejectsUnknownPythonCheckID(t *testing.T) {
	_, err := Parse([]byte("version: 1\nproject:\n  name: demo\nchecks:\n  - id: python.nope\n    severity: error\n"))
	if err == nil {
		t.Fatal("expected error")
	}
}

func TestParseRejectsRulePackWithoutVersion(t *testing.T) {
	_, err := Parse([]byte("version: 1\nproject:\n  name: demo\nrule_packs:\n  - id: devdoctor.node\n    source: builtin\n"))
	if err == nil {
		t.Fatal("expected error")
	}
}

func TestRenderDefaultConfigGolden(t *testing.T) {
	got := RenderDefaultConfig(DetectedProject{
		Name:            "payments-api",
		HasPackageJSON:  true,
		PackageManager:  "pnpm",
		ComposeFile:     "docker-compose.yml",
		EnvExampleFile:  ".env.example",
		RequiredEnvKeys: []string{"REDIS_URL", "DATABASE_URL"},
		NodeVersion:     "20.x",
		ServicePorts:    []int{5432},
	})
	want, err := os.ReadFile(filepath.Join("..", "..", "testdata", "golden", "devdoctor.yml"))
	if err != nil {
		t.Fatal(err)
	}
	if got != string(want) {
		t.Fatalf("default config mismatch\n--- got ---\n%s\n--- want ---\n%s", got, string(want))
	}
}

func TestRenderPythonConfigValidates(t *testing.T) {
	body := RenderPythonConfig(DetectedProject{
		Name:           "python-api",
		EnvExampleFile: ".env.example",
		Python: DetectedPythonProject{
			Detected:       true,
			ProjectName:    "python-api",
			Version:        ">=3.11,<3.13",
			PackageManager: "uv",
			HasPyProject:   true,
		},
	})
	want, err := os.ReadFile(filepath.Join("..", "..", "testdata", "golden", "devdoctor.python.yml"))
	if err != nil {
		t.Fatal(err)
	}
	if body != string(want) {
		t.Fatalf("python default config mismatch\n--- got ---\n%s\n--- want ---\n%s", body, string(want))
	}
	cfg, err := Parse([]byte(body))
	if err != nil {
		t.Fatalf("generated Python config did not validate: %v\n%s", err, body)
	}
	if len(cfg.Providers.Enabled) == 0 || cfg.Providers.Enabled[0] != "python_runtime" {
		t.Fatalf("expected Python providers in generated config: %#v", cfg.Providers.Enabled)
	}
}
