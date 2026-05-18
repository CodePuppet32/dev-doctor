package runner

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

func TestBuildFixPlanUsesProviderFixersAndRepoCommandConsent(t *testing.T) {
	root := t.TempDir()
	if err := os.WriteFile(filepath.Join(root, ".env.example"), []byte("DATABASE_URL=\n"), 0644); err != nil {
		t.Fatal(err)
	}
	cfg := config.Config{
		Providers: config.ProvidersConfig{Enabled: []string{"env_files", "package_managers"}},
		Env:       config.EnvConfig{Files: []string{".env"}, ExampleFile: ".env.example"},
		PackageManager: config.PackageManagerConfig{
			Name: "pnpm",
		},
		Commands: map[string]config.CommandConfig{
			"install": {
				Command:         config.CommandSpec{Argv: []string{"pnpm", "install"}},
				CWD:             ".",
				RequiresNetwork: true,
				Risk:            string(engine.FixRiskNetworkOrInstallRequiresConsent),
				Approval:        "first_run",
			},
		},
	}

	plan := BuildFixPlan(root, cfg)
	if len(plan.Items) != 3 {
		t.Fatalf("expected env, package manager, and repo command plans, got %#v", plan.Items)
	}
	if plan.Items[0].ID != "env_file.create_from_example" || !plan.Items[0].CanApply {
		t.Fatalf("unexpected first item: %#v", plan.Items[0])
	}
	if plan.Items[1].ID != "package_manager.install_deps" || plan.Items[1].Commands[0].Consent != "first_run" {
		t.Fatalf("unexpected package manager item: %#v", plan.Items[1])
	}
	if plan.Items[2].ID != "command.install" || plan.Items[2].Commands[0].Source != "repo_config" {
		t.Fatalf("unexpected command item: %#v", plan.Items[2])
	}
}

func TestBuildFixPlanIncludesPythonConsentAwarePlans(t *testing.T) {
	root := t.TempDir()
	if err := os.WriteFile(filepath.Join(root, "uv.lock"), []byte(""), 0644); err != nil {
		t.Fatal(err)
	}
	cfg := config.Config{
		Providers: config.ProvidersConfig{Enabled: []string{"python_environment", "python_package_manager"}},
		Python: config.PythonConfig{
			Environment:    config.PythonEnvironmentConfig{Path: ".venv", Manager: "uv"},
			PackageManager: config.PythonPackageManagerConfig{Preferred: "uv"},
		},
	}
	plan := BuildFixPlan(root, cfg)
	seen := map[string]engine.FixPlanItem{}
	for _, item := range plan.Items {
		seen[item.ID] = item
	}
	if seen["python.venv.create"].Risk != engine.FixRiskLocalWriteNonDestructive ||
		seen["python.venv.create"].Commands[0].Consent != "always" {
		t.Fatalf("unexpected venv plan: %#v", seen["python.venv.create"])
	}
	if seen["python.dependencies.sync"].Risk != engine.FixRiskNetworkOrInstallRequiresConsent ||
		seen["python.dependencies.sync"].Commands[0].Consent != "first_run" {
		t.Fatalf("unexpected dependency sync plan: %#v", seen["python.dependencies.sync"])
	}
}
