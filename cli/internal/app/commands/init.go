package commands

import (
	"fmt"
	"os"
	"path/filepath"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/detect"
	"github.com/spf13/cobra"
)

func newInitCommand() *cobra.Command {
	var overwrite bool
	var stack string
	cmd := &cobra.Command{
		Use:   "init",
		Short: "Generate a starter .devdoctor.yml",
		RunE: func(cmd *cobra.Command, _ []string) error {
			root, err := os.Getwd()
			if err != nil {
				return &ExitError{Code: ExitInternalError, Message: err.Error()}
			}
			target := filepath.Join(root, ".devdoctor.yml")
			if _, err := os.Stat(target); err == nil && !overwrite {
				fmt.Fprintln(cmd.OutOrStdout(), ".devdoctor.yml already exists; use --overwrite to replace it")
				return nil
			}
			detected, err := detect.Project(root)
			if err != nil {
				return &ExitError{Code: ExitInternalError, Message: err.Error()}
			}
			body := renderInitConfig(detected, stack)
			if err := os.WriteFile(target, []byte(body), 0644); err != nil {
				return &ExitError{Code: ExitInternalError, Message: err.Error()}
			}
			fmt.Fprintln(cmd.OutOrStdout(), "Created .devdoctor.yml")
			return nil
		},
	}
	cmd.Flags().BoolVar(&overwrite, "overwrite", false, "replace an existing .devdoctor.yml")
	cmd.Flags().StringVar(&stack, "stack", "auto", "project stack hint (auto, node, python)")
	cmd.Flags().String("profile", "backend", "project profile hint")
	cmd.Flags().Bool("non-interactive", true, "run without prompts")
	return cmd
}

func renderInitConfig(detected config.DetectedProject, stack string) string {
	switch stack {
	case "python":
		return config.RenderPythonConfig(detected)
	case "node":
		return config.RenderDefaultConfig(detected)
	default:
		if detected.Python.Detected && !detected.HasPackageJSON {
			return config.RenderPythonConfig(detected)
		}
		if detected.Python.Detected && detected.HasPackageJSON {
			// Deterministic mixed-repo behavior: keep one config with Python at the
			// top level and let profiles narrow provider/check subsets later.
			return config.RenderPythonConfig(detected)
		}
		return config.RenderDefaultConfig(detected)
	}
}
