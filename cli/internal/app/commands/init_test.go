package commands

import (
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/devdoctor/devdoctor/cli/internal/config"
)

func TestInitStackPythonGeneratesValidConfig(t *testing.T) {
	root := t.TempDir()
	writeCommandTestFile(t, filepath.Join(root, "pyproject.toml"), "[project]\nname = \"python-api\"\nrequires-python = \">=3.11,<3.13\"\ndependencies = [\"fastapi\"]\n")
	writeCommandTestFile(t, filepath.Join(root, "uv.lock"), "")
	previous, err := os.Getwd()
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = os.Chdir(previous) })
	if err := os.Chdir(root); err != nil {
		t.Fatal(err)
	}

	cmd := NewRootCommand()
	cmd.SetArgs([]string{"init", "--stack", "python"})
	if err := cmd.Execute(); err != nil {
		t.Fatal(err)
	}
	body, err := os.ReadFile(filepath.Join(root, ".devdoctor.yml"))
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(body), "python_runtime") || !strings.Contains(string(body), "devdoctor.python") {
		t.Fatalf("expected Python config, got:\n%s", string(body))
	}
	if _, err := config.Parse(body); err != nil {
		t.Fatalf("generated config should validate: %v\n%s", err, string(body))
	}
}

func TestInitAutoDetectsPythonAndDoesNotOverwrite(t *testing.T) {
	root := t.TempDir()
	writeCommandTestFile(t, filepath.Join(root, "requirements.txt"), "flask==3.0.0\n")
	previous, err := os.Getwd()
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = os.Chdir(previous) })
	if err := os.Chdir(root); err != nil {
		t.Fatal(err)
	}

	cmd := NewRootCommand()
	cmd.SetArgs([]string{"init"})
	if err := cmd.Execute(); err != nil {
		t.Fatal(err)
	}
	body, err := os.ReadFile(filepath.Join(root, ".devdoctor.yml"))
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(body), "python_package_manager") {
		t.Fatalf("expected auto-detected Python config, got:\n%s", string(body))
	}

	cmd = NewRootCommand()
	cmd.SetArgs([]string{"init", "--stack", "node"})
	if err := cmd.Execute(); err != nil {
		t.Fatal(err)
	}
	bodyAfter, err := os.ReadFile(filepath.Join(root, ".devdoctor.yml"))
	if err != nil {
		t.Fatal(err)
	}
	if string(bodyAfter) != string(body) {
		t.Fatal("init overwrote existing config without --overwrite")
	}
}

func writeCommandTestFile(t *testing.T, path string, body string) {
	t.Helper()
	if err := os.MkdirAll(filepath.Dir(path), 0755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte(body), 0644); err != nil {
		t.Fatal(err)
	}
}
