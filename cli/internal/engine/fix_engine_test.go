package engine

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/devdoctor/devdoctor/cli/internal/config"
)

func TestGenerateFixPlanIncludesEnvCopyAndConsentCommands(t *testing.T) {
	root := t.TempDir()
	if err := os.WriteFile(filepath.Join(root, ".env.example"), []byte("DATABASE_URL=\n"), 0644); err != nil {
		t.Fatal(err)
	}
	cfg := config.Config{
		Project: config.ProjectConfig{Name: "demo"},
		Env: config.EnvConfig{
			Files:       []string{".env"},
			ExampleFile: ".env.example",
			Required:    []string{"DATABASE_URL"},
		},
		Commands: map[string]config.CommandConfig{
			"install": {
				Command:         config.CommandSpec{Argv: []string{"pnpm", "install"}},
				CWD:             ".",
				RequiresNetwork: true,
				Risk:            "network_or_install_requires_consent",
				Approval:        "first_run",
			},
		},
	}
	plan := GenerateFixPlan(root, cfg)
	if len(plan.Items) != 2 {
		t.Fatalf("expected 2 fix items, got %#v", plan.Items)
	}
	if plan.Items[0].Risk != FixRiskLocalWriteNonDestructive || !plan.Items[0].CanApply {
		t.Fatalf("unexpected env fix item: %#v", plan.Items[0])
	}
	if plan.Items[1].Risk != FixRiskNetworkOrInstallRequiresConsent || plan.Items[1].CanApply {
		t.Fatalf("unexpected install fix item: %#v", plan.Items[1])
	}
}

func TestApplySafeFixesCopiesEnvExampleWithoutOverwrite(t *testing.T) {
	root := t.TempDir()
	source := filepath.Join(root, ".env.example")
	target := filepath.Join(root, ".env")
	if err := os.WriteFile(source, []byte("DATABASE_URL=\n"), 0644); err != nil {
		t.Fatal(err)
	}
	cfg := config.Config{Env: config.EnvConfig{Files: []string{".env"}, ExampleFile: ".env.example"}}
	plan := FixPlan{Items: []FixPlanItem{{
		ID: "env_file.create_from_example", Risk: FixRiskLocalWriteNonDestructive, CanApply: true,
	}}}
	applied, err := ApplySafeFixes(root, cfg, plan)
	if err != nil {
		t.Fatal(err)
	}
	if len(applied) != 1 {
		t.Fatalf("expected one applied fix, got %#v", applied)
	}
	if _, err := os.Stat(target); err != nil {
		t.Fatal(err)
	}

	if err := os.WriteFile(target, []byte("keep=true\n"), 0600); err != nil {
		t.Fatal(err)
	}
	applied, err = ApplySafeFixes(root, cfg, plan)
	if err != nil {
		t.Fatal(err)
	}
	if len(applied) != 0 {
		t.Fatalf("expected no overwrite, got %#v", applied)
	}
	data, err := os.ReadFile(target)
	if err != nil {
		t.Fatal(err)
	}
	if string(data) != "keep=true\n" {
		t.Fatalf("target was overwritten: %s", string(data))
	}
}
