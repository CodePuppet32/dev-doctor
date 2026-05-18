package commands

import (
	"errors"
	"os"
	"path/filepath"
	"testing"
)

func TestCIValidateReturnsInvalidConfigExitCode(t *testing.T) {
	root := t.TempDir()
	if err := os.WriteFile(filepath.Join(root, ".devdoctor.yml"), []byte("version: 1\nwat: true\n"), 0644); err != nil {
		t.Fatal(err)
	}
	previous, err := os.Getwd()
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		_ = os.Chdir(previous)
	})
	if err := os.Chdir(root); err != nil {
		t.Fatal(err)
	}

	cmd := NewRootCommand()
	cmd.SetArgs([]string{"ci", "validate"})
	err = cmd.Execute()
	var exitErr *ExitError
	if !errors.As(err, &exitErr) {
		t.Fatalf("expected ExitError, got %v", err)
	}
	if exitErr.Code != ExitInvalidConfig {
		t.Fatalf("expected exit code %d, got %d", ExitInvalidConfig, exitErr.Code)
	}
}
