package providers

import (
	"context"
	"os"
	"path/filepath"
	"testing"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	coredetect "github.com/devdoctor/devdoctor/cli/internal/core/detect"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
	"github.com/devdoctor/devdoctor/cli/internal/providers/docker_compose"
	"github.com/devdoctor/devdoctor/cli/internal/providers/env_files"
	"github.com/devdoctor/devdoctor/cli/internal/providers/node"
	"github.com/devdoctor/devdoctor/cli/internal/providers/package_managers"
	"github.com/devdoctor/devdoctor/cli/internal/providers/postgres"
	"github.com/devdoctor/devdoctor/cli/internal/providers/redis"
)

func TestNodeProviderDetectsPackageJSONAndEngine(t *testing.T) {
	root := t.TempDir()
	writeFile(t, filepath.Join(root, "package.json"), `{"engines":{"node":"20.x"}}`)
	result := node.New().Detect(context.Background(), coredetect.Workspace{RepoRoot: root})
	if !result.Detected {
		t.Fatal("expected node provider to detect package.json")
	}
	facts := coredetect.NewFacts()
	for _, fact := range result.Facts {
		facts.Add(fact)
	}
	if got, _ := facts.String("package_json_engines.node"); got != "20.x" {
		t.Fatalf("expected engine 20.x, got %q", got)
	}
}

func TestPackageManagerProviderDetectsLockfiles(t *testing.T) {
	for lockfile, want := range map[string]string{
		"pnpm-lock.yaml":    "pnpm",
		"yarn.lock":         "yarn",
		"package-lock.json": "npm",
	} {
		root := t.TempDir()
		writeFile(t, filepath.Join(root, lockfile), "")
		if got := package_managers.Detect(root); got != want {
			t.Fatalf("expected %s for %s, got %s", want, lockfile, got)
		}
	}
}

func TestEnvFilesProviderDetectsMissingEnvWithExamplePlan(t *testing.T) {
	root := t.TempDir()
	writeFile(t, filepath.Join(root, ".env.example"), "DATABASE_URL=devdoctor_canary_secret_DO_NOT_UPLOAD\n")
	cfg := config.Config{Env: config.EnvConfig{Files: []string{".env"}, ExampleFile: ".env.example"}}
	result := env_files.New().Detect(context.Background(), coredetect.Workspace{RepoRoot: root})
	facts := coredetect.NewFacts()
	for _, fact := range result.Facts {
		facts.Add(fact)
	}
	fixer := env_files.New().Fixers(context.Background(), cfg, facts)[0]
	plan := fixer.Plan(context.Background(), engine.CheckResult{}, facts)
	if plan.ID != "env_file.create_from_example" || !plan.CanApply {
		t.Fatalf("unexpected env fix plan: %#v", plan)
	}
}

func TestDockerComposeProviderDetectsCommonFileNames(t *testing.T) {
	for _, name := range docker_compose.ComposeFileNames() {
		root := t.TempDir()
		writeFile(t, filepath.Join(root, name), "services: {}\n")
		result := docker_compose.New().Detect(context.Background(), coredetect.Workspace{RepoRoot: root})
		if !result.Detected {
			t.Fatalf("expected %s to be detected", name)
		}
	}
}

func TestDatabaseProvidersDoNotExposeCredentials(t *testing.T) {
	cfg := config.Config{Services: map[string]config.ServiceConfig{
		"postgres": {Port: 1},
		"redis":    {Port: 1},
	}}
	for _, result := range []engine.CheckResult{
		postgres.New().Checks(context.Background(), cfg, coredetect.NewFacts())[0].Run(context.Background(), Runtime{}, coredetect.NewFacts()),
		redis.New().Checks(context.Background(), cfg, coredetect.NewFacts())[0].Run(context.Background(), Runtime{}, coredetect.NewFacts()),
	} {
		for _, evidence := range result.Evidence {
			if evidence.Sensitivity == engine.SensitivitySecretValue || evidence.Sensitivity == engine.SensitivityRawOutput {
				t.Fatalf("database provider exposed forbidden evidence: %#v", evidence)
			}
			if value, ok := evidence.Value.(string); ok && value == "devdoctor_canary_secret_DO_NOT_UPLOAD" {
				t.Fatalf("database provider exposed canary secret: %#v", evidence)
			}
		}
	}
}

func TestMain(m *testing.M) {
	os.Exit(m.Run())
}
