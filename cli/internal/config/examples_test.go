package config

import (
	"os"
	"path/filepath"
	"testing"
)

func TestExampleConfigsValidate(t *testing.T) {
	root := filepath.Join("..", "..", "..", "examples")
	entries, err := os.ReadDir(root)
	if err != nil {
		t.Fatal(err)
	}
	for _, entry := range entries {
		if !entry.IsDir() {
			continue
		}
		t.Run(entry.Name(), func(t *testing.T) {
			body, err := os.ReadFile(filepath.Join(root, entry.Name(), ".devdoctor.yml"))
			if err != nil {
				t.Fatal(err)
			}
			if _, err := Parse(body); err != nil {
				t.Fatalf("example config should validate: %v", err)
			}
		})
	}
}

func TestProfileValidationRequiresExplicitProfileForMixedMonorepo(t *testing.T) {
	body, err := os.ReadFile(filepath.Join("..", "..", "..", "examples", "mixed-monorepo", ".devdoctor.yml"))
	if err != nil {
		t.Fatal(err)
	}
	cfg, err := Parse(body)
	if err != nil {
		t.Fatal(err)
	}
	if len(cfg.Profiles) != 2 {
		t.Fatalf("expected api/web profiles, got %#v", cfg.Profiles)
	}
}
