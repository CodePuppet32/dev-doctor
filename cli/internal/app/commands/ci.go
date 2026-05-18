package commands

import (
	"os"
	"path/filepath"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/output"
	"github.com/spf13/cobra"
)

type validateResult struct {
	Valid bool   `json:"valid"`
	Error string `json:"error,omitempty"`
}

func newCICommand() *cobra.Command {
	ci := &cobra.Command{
		Use:   "ci",
		Short: "CI helpers",
	}
	var jsonOutput bool
	validate := &cobra.Command{
		Use:   "validate",
		Short: "Validate .devdoctor.yml",
		RunE: func(cmd *cobra.Command, _ []string) error {
			root, err := os.Getwd()
			if err != nil {
				return &ExitError{Code: ExitInternalError, Message: err.Error()}
			}
			_, err = config.LoadFile(filepath.Join(root, ".devdoctor.yml"))
			if err != nil {
				if jsonOutput {
					_ = output.JSON(cmd.OutOrStdout(), validateResult{Valid: false, Error: err.Error()})
				}
				return &ExitError{Code: ExitInvalidConfig, Message: err.Error()}
			}
			if jsonOutput {
				return output.JSON(cmd.OutOrStdout(), validateResult{Valid: true})
			}
			cmd.Println(".devdoctor.yml is valid")
			return nil
		},
	}
	validate.Flags().BoolVar(&jsonOutput, "json", false, "emit JSON output")
	ci.AddCommand(validate)
	return ci
}
