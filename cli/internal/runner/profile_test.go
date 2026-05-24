package runner

import (
	"path/filepath"
	"strings"
	"testing"

	"github.com/devdoctor/devdoctor/cli/internal/config"
)

func TestValidateProfileSelection(t *testing.T) {
	cfg := config.Config{
		Profiles: map[string]config.ProfileConfig{
			"api": {Root: "apps/api"},
			"web": {Root: "apps/web"},
		},
	}
	if err := ValidateProfileSelection(cfg, "api"); err != nil {
		t.Fatal(err)
	}
	if err := ValidateProfileSelection(cfg, "missing"); err == nil || !strings.Contains(err.Error(), "available profiles") {
		t.Fatalf("expected invalid profile error, got %v", err)
	}
	if err := ValidateProfileSelection(cfg, ""); err == nil || !strings.Contains(err.Error(), "multiple profiles") {
		t.Fatalf("expected multiple profile hint, got %v", err)
	}
}

func TestResolveProfilePathHandling(t *testing.T) {
	root := t.TempDir()
	cfg := config.Config{
		Profiles: map[string]config.ProfileConfig{
			"relative": {Root: filepath.Join("apps", "api")},
			"absolute": {Root: t.TempDir()},
		},
	}

	relativeRoot, _ := ResolveProfile(root, cfg, "relative")
	if relativeRoot != filepath.Join(root, "apps", "api") {
		t.Fatalf("expected relative profile root to resolve under workspace, got %s", relativeRoot)
	}

	absoluteRoot, _ := ResolveProfile(root, cfg, "absolute")
	if absoluteRoot != cfg.Profiles["absolute"].Root {
		t.Fatalf("expected absolute profile root to be preserved, got %s", absoluteRoot)
	}
}
