package providers

import (
	"context"
	"os"
	"path/filepath"
	"testing"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	coredetect "github.com/devdoctor/devdoctor/cli/internal/core/detect"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
	"github.com/devdoctor/devdoctor/cli/internal/providers/python/common"
	python_environment "github.com/devdoctor/devdoctor/cli/internal/providers/python/environment"
	python_frameworks "github.com/devdoctor/devdoctor/cli/internal/providers/python/frameworks"
	python_package_manager "github.com/devdoctor/devdoctor/cli/internal/providers/python/package_manager"
	python_pyproject "github.com/devdoctor/devdoctor/cli/internal/providers/python/pyproject"
	python_runtime "github.com/devdoctor/devdoctor/cli/internal/providers/python/runtime"
	python_workspace "github.com/devdoctor/devdoctor/cli/internal/providers/python/workspace"
)

func TestPythonProviderDetectsProjectTypes(t *testing.T) {
	tests := []struct {
		name      string
		files     map[string]string
		provider  string
		factKey   string
		wantValue string
	}{
		{
			name: "pyproject only",
			files: map[string]string{
				"pyproject.toml": "[project]\nname = \"api\"\nrequires-python = \">=3.11\"\n",
			},
			provider: "pyproject", factKey: "python_requires_python", wantValue: ">=3.11",
		},
		{name: "uv", files: map[string]string{"uv.lock": ""}, provider: "package", factKey: "python_package_manager_detected", wantValue: "uv"},
		{name: "poetry", files: map[string]string{"poetry.lock": ""}, provider: "package", factKey: "python_package_manager_detected", wantValue: "poetry"},
		{name: "pip", files: map[string]string{"requirements.txt": "flask==3.0.0\n"}, provider: "package", factKey: "python_package_manager_detected", wantValue: "pip"},
		{name: "pip tools", files: map[string]string{"requirements.in": "django\n"}, provider: "package", factKey: "python_package_manager_detected", wantValue: "pip_tools"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			root := t.TempDir()
			for rel, body := range tt.files {
				writeNestedFile(t, filepath.Join(root, rel), body)
			}
			var result coredetect.ProjectFact
			facts := coredetect.NewFacts()
			switch tt.provider {
			case "pyproject":
				for _, fact := range python_pyproject.New().Detect(context.Background(), coredetect.Workspace{RepoRoot: root}).Facts {
					facts.Add(fact)
				}
			case "package":
				for _, fact := range python_package_manager.New().Detect(context.Background(), coredetect.Workspace{RepoRoot: root}).Facts {
					facts.Add(fact)
				}
			}
			var ok bool
			result, ok = facts.Get(tt.factKey)
			if !ok || result.Value != tt.wantValue {
				t.Fatalf("expected %s=%s, got %#v", tt.factKey, tt.wantValue, result)
			}
		})
	}
}

func TestPythonFrameworkAndWorkspaceDetection(t *testing.T) {
	root := t.TempDir()
	writeNestedFile(t, filepath.Join(root, "manage.py"), "#!/usr/bin/env python\n")
	writeNestedFile(t, filepath.Join(root, "app", "migrations", "__init__.py"), "")
	writeNestedFile(t, filepath.Join(root, "app", "main.py"), "from fastapi import FastAPI\napp = FastAPI()\n")
	writeNestedFile(t, filepath.Join(root, "packages", "lib", "pyproject.toml"), "[project]\nname = \"lib\"\n")
	writeNestedFile(t, filepath.Join(root, "pyproject.toml"), "[tool.uv.workspace]\nmembers = [\"packages/*\"]\n")

	frameworkFacts := coredetect.NewFacts()
	for _, fact := range python_frameworks.New().Detect(context.Background(), coredetect.Workspace{RepoRoot: root}).Facts {
		frameworkFacts.Add(fact)
	}
	if !frameworkFacts.Bool("python_django_detected") {
		t.Fatal("expected Django detection")
	}
	if !frameworkFacts.Bool("python_fastapi_detected") {
		t.Fatal("expected FastAPI detection")
	}

	workspaceFacts := coredetect.NewFacts()
	for _, fact := range python_workspace.New().Detect(context.Background(), coredetect.Workspace{RepoRoot: root}).Facts {
		workspaceFacts.Add(fact)
	}
	if !workspaceFacts.Bool("python_workspace_detected") {
		t.Fatal("expected Python workspace detection")
	}
}

func TestPythonRuntimeVersionMatchingAndMissingPython(t *testing.T) {
	for _, test := range []struct {
		found    string
		expected string
		want     bool
	}{
		{"3.11.7", ">=3.11,<3.13", true},
		{"3.10.9", ">=3.11,<3.13", false},
		{"3.12.1", "3.12.x", true},
	} {
		if got := common.VersionSatisfies(test.found, test.expected); got != test.want {
			t.Fatalf("VersionSatisfies(%q, %q)=%v want %v", test.found, test.expected, got, test.want)
		}
	}

	root := t.TempDir()
	oldPath := os.Getenv("PATH")
	t.Cleanup(func() { _ = os.Setenv("PATH", oldPath) })
	if err := os.Setenv("PATH", root); err != nil {
		t.Fatal(err)
	}
	cfg := config.Config{Checks: []config.CheckConfig{{ID: "python.runtime.available", Severity: "error"}}}
	check := python_runtime.New().Checks(context.Background(), cfg, coredetect.NewFacts())[1]
	result := check.Run(context.Background(), Runtime{WorkspaceRoot: root}, coredetect.NewFacts())
	if result.Status != engine.StatusFail || result.SuggestedFixID != "python.runtime.install_manual" {
		t.Fatalf("unexpected missing runtime result: %#v", result)
	}
}

func TestPythonEnvironmentChecksAndFixPlan(t *testing.T) {
	root := t.TempDir()
	writeNestedFile(t, filepath.Join(root, ".gitignore"), ".venv\n")
	cfg := config.Config{
		Python: config.PythonConfig{Environment: config.PythonEnvironmentConfig{Path: ".venv", Manager: "uv", RequireActive: true}},
		Checks: []config.CheckConfig{
			{ID: "python.venv.exists", Severity: "error"},
			{ID: "python.venv.ignored_by_git", Severity: "warning"},
		},
	}
	provider := python_environment.New()
	existsResult := provider.Checks(context.Background(), cfg, coredetect.NewFacts())[0].Run(context.Background(), Runtime{WorkspaceRoot: root}, coredetect.NewFacts())
	if existsResult.Status != engine.StatusFail || existsResult.SuggestedFixID != "python.venv.create" {
		t.Fatalf("unexpected venv exists result: %#v", existsResult)
	}
	ignoreResult := provider.Checks(context.Background(), cfg, coredetect.NewFacts())[3].Run(context.Background(), Runtime{WorkspaceRoot: root}, coredetect.NewFacts())
	if ignoreResult.Status != engine.StatusPass {
		t.Fatalf("expected .venv ignored by git, got %#v", ignoreResult)
	}
	plan := provider.Fixers(context.Background(), cfg, coredetect.NewFacts())[0].Plan(context.Background(), engine.CheckResult{}, coredetect.NewFacts())
	if plan.Risk != engine.FixRiskLocalWriteNonDestructive || !plan.Manual || plan.CanApply {
		t.Fatalf("unexpected venv plan risk/consent shape: %#v", plan)
	}
	if len(plan.Commands) != 1 || plan.Commands[0].Consent != "always" {
		t.Fatalf("expected consent-required venv command: %#v", plan)
	}
}

func TestPythonDependencySyncFixPlansRequireInstallConsent(t *testing.T) {
	for manager, wantArgv := range map[string][]string{
		"uv":        []string{"uv", "sync", "--dev"},
		"poetry":    []string{"poetry", "install"},
		"pip":       []string{"python", "-m", "pip", "install", "-r", "requirements.txt"},
		"pip_tools": []string{"python", "-m", "pip", "install", "-r", "requirements.txt"},
		"conda":     []string{"conda", "env", "create", "-f", "environment.yml"},
		"mamba":     []string{"mamba", "env", "create", "-f", "environment.yml"},
		"pdm":       []string{"pdm", "install"},
		"hatch":     []string{"hatch", "env", "create"},
	} {
		t.Run(manager, func(t *testing.T) {
			facts := coredetect.NewFacts()
			facts.Add(common.Fact("test", "python_package_manager_detected", manager, engine.SensitivityRepoMetadata))
			plan := python_package_manager.New().Fixers(context.Background(), config.Config{}, facts)[0].Plan(context.Background(), engine.CheckResult{}, facts)
			if plan.Risk != engine.FixRiskNetworkOrInstallRequiresConsent || !plan.Manual || plan.CanApply {
				t.Fatalf("unexpected dependency sync plan: %#v", plan)
			}
			if len(plan.Commands) != 1 || plan.Commands[0].Consent != "first_run" {
				t.Fatalf("expected first-run consent command: %#v", plan)
			}
			for index, want := range wantArgv {
				if index >= len(plan.Commands[0].Argv) || plan.Commands[0].Argv[index] != want {
					t.Fatalf("expected argv prefix %#v, got %#v", wantArgv, plan.Commands[0].Argv)
				}
			}
		})
	}
}

func TestPythonEvidenceAvoidsForbiddenSensitivity(t *testing.T) {
	root := t.TempDir()
	writeNestedFile(t, filepath.Join(root, "pyproject.toml"), "[project]\ndependencies = [\"devdoctor_canary_secret_DO_NOT_UPLOAD\"]\n")
	cfg := config.Config{Checks: []config.CheckConfig{{ID: "python.pyproject.valid", Severity: "error"}}}
	result := python_pyproject.New().Checks(context.Background(), cfg, coredetect.NewFacts())[1].Run(context.Background(), Runtime{WorkspaceRoot: root}, coredetect.NewFacts())
	for _, evidence := range result.Evidence {
		if evidence.Sensitivity == engine.SensitivitySecretValue || evidence.Sensitivity == engine.SensitivityRawOutput || evidence.Sensitivity == engine.SensitivityBlocked {
			t.Fatalf("forbidden sensitivity emitted: %#v", evidence)
		}
		if value, ok := evidence.Value.(string); ok && value == "devdoctor_canary_secret_DO_NOT_UPLOAD" {
			t.Fatalf("dependency name leaked in evidence: %#v", evidence)
		}
	}
}

func writeNestedFile(t *testing.T, path string, body string) {
	t.Helper()
	if err := os.MkdirAll(filepath.Dir(path), 0755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte(body), 0644); err != nil {
		t.Fatal(err)
	}
}
