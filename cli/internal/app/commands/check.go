package commands

import (
	"os"
	"path/filepath"
	"time"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/output"
	"github.com/devdoctor/devdoctor/cli/internal/runner"
	"github.com/spf13/cobra"
)

func newCheckCommand() *cobra.Command {
	var jsonOutput bool
	var noUpload bool
	var uploadResults bool
	var category string
	var providerID string
	var profile string
	var strict bool
	cmd := &cobra.Command{
		Use:   "check",
		Short: "Run local environment checks",
		RunE: func(cmd *cobra.Command, _ []string) error {
			root, err := os.Getwd()
			if err != nil {
				return &ExitError{Code: ExitInternalError, Message: err.Error()}
			}
			cfg, err := config.LoadFile(filepath.Join(root, ".devdoctor.yml"))
			if err != nil {
				return &ExitError{Code: ExitInvalidConfig, Message: err.Error()}
			}
			if err := runner.ValidateProfileSelection(cfg, profile); err != nil {
				return &ExitError{Code: ExitInvalidConfig, Message: err.Error()}
			}
			started := time.Now()
			result := runner.RunChecks(root, cfg, runner.CheckOptions{
				Category: category,
				Provider: providerID,
				Profile:  profile,
				Strict:   strict,
			})
			ended := time.Now()
			if jsonOutput {
				if err := output.JSON(cmd.OutOrStdout(), result); err != nil {
					return &ExitError{Code: ExitInternalError, Message: err.Error()}
				}
			} else {
				output.CheckRun(cmd.OutOrStdout(), result)
			}
			fixPlan := runner.BuildFixPlanForProfile(root, cfg, profile)
			uploadOutcome := attemptUpload(cmd.ErrOrStderr(), root, cfg, result, &fixPlan, profile, "check", started, ended, uploadResults, noUpload)
			if runner.HasRequiredFailure(result, strict) {
				return &ExitError{Code: ExitRequiredChecksFailed}
			}
			if uploadOutcome.Err != nil && uploadResults {
				return &ExitError{Code: ExitUploadFailed, Message: uploadOutcome.Err.Error()}
			}
			return nil
		},
	}
	cmd.Flags().BoolVar(&jsonOutput, "json", false, "emit stable JSON output")
	cmd.Flags().BoolVar(&uploadResults, "upload", false, "upload a sanitized check-run report")
	cmd.Flags().BoolVar(&noUpload, "no-upload", false, "disable cloud upload for this run")
	cmd.Flags().StringVar(&category, "category", "", "run checks for a single category")
	cmd.Flags().StringVar(&providerID, "provider", "", "run checks implemented by a single provider")
	cmd.Flags().StringVar(&profile, "profile", "", "run checks for a configured profile")
	cmd.Flags().BoolVar(&strict, "strict", false, "treat warnings as failures")
	return cmd
}
