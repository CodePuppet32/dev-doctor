package providers

import (
	"context"
	"os"
	"path/filepath"
	"testing"

	coredetect "github.com/devdoctor/devdoctor/cli/internal/core/detect"
	"github.com/devdoctor/devdoctor/cli/internal/core/provider"
	"github.com/devdoctor/devdoctor/cli/internal/providers/docker_compose"
	"github.com/devdoctor/devdoctor/cli/internal/providers/node"
	"github.com/devdoctor/devdoctor/cli/internal/providers/package_managers"
)

func TestDetectionGraphDetectsNodePnpmComposeAndProfileRoot(t *testing.T) {
	repo := t.TempDir()
	profileRoot := filepath.Join(repo, "apps", "api")
	if err := os.MkdirAll(profileRoot, 0755); err != nil {
		t.Fatal(err)
	}
	writeFile(t, filepath.Join(profileRoot, "package.json"), `{"name":"api","engines":{"node":"20.x"}}`)
	writeFile(t, filepath.Join(profileRoot, "pnpm-lock.yaml"), "lockfileVersion: '9.0'\n")
	writeFile(t, filepath.Join(profileRoot, "compose.yaml"), "services:\n  app:\n    image: node:20\n")

	graph := coredetect.NewGraph(
		providerDetector{provider: node.New()},
		providerDetector{provider: package_managers.New()},
		providerDetector{provider: docker_compose.New()},
	)
	result := graph.Run(context.Background(), coredetect.Workspace{
		RepoRoot:    repo,
		ProfileName: "api",
		ProfileRoot: profileRoot,
	})
	if len(result.Errors) != 0 {
		t.Fatalf("unexpected detection errors: %#v", result.Errors)
	}
	if !result.Facts.Bool("package_json_found") {
		t.Fatal("expected package_json_found fact")
	}
	if got, _ := result.Facts.String("package_manager_detected"); got != "pnpm" {
		t.Fatalf("expected pnpm, got %q", got)
	}
	if got, _ := result.Facts.String("compose_file_found"); got != "compose.yaml" {
		t.Fatalf("expected compose.yaml, got %q", got)
	}
}

func TestDetectionGraphToleratesMissingOptionalProvider(t *testing.T) {
	graph := coredetect.NewGraph(errorDetector{id: "optional"})
	result := graph.Run(context.Background(), coredetect.Workspace{RepoRoot: t.TempDir()})
	if len(result.Errors) != 1 {
		t.Fatalf("expected one non-fatal error, got %#v", result.Errors)
	}
}

type providerDetector struct {
	provider provider.Provider
}

func (d providerDetector) ID() string {
	return d.provider.ID()
}

func (d providerDetector) Detect(ctx context.Context, workspace coredetect.Workspace) ([]coredetect.ProjectFact, error) {
	return d.provider.Detect(ctx, workspace).Facts, nil
}

type errorDetector struct {
	id string
}

func (d errorDetector) ID() string {
	return d.id
}

func (d errorDetector) Detect(context.Context, coredetect.Workspace) ([]coredetect.ProjectFact, error) {
	return nil, os.ErrNotExist
}

func writeFile(t *testing.T, path string, body string) {
	t.Helper()
	if err := os.WriteFile(path, []byte(body), 0644); err != nil {
		t.Fatal(err)
	}
}
