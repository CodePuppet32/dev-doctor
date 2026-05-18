package commands

import (
	"fmt"
	"os"
	"path/filepath"
	"time"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
	"github.com/devdoctor/devdoctor/cli/internal/output"
	"github.com/devdoctor/devdoctor/cli/internal/runner"
	"github.com/spf13/cobra"
)

func newSetupCommand() *cobra.Command {
	var yes bool
	var noUpload bool
	var uploadResults bool
	var profile string
	cmd := &cobra.Command{
		Use:   "setup",
		Short: "Run check plus consent-aware setup planning",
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
			plan := runner.BuildSetupPlan(root, cfg, runner.CheckOptions{Profile: profile})
			ended := time.Now()
			output.CheckRun(cmd.OutOrStdout(), plan.CheckRun)
			fmt.Fprintln(cmd.OutOrStdout())
			output.FixPlan(cmd.OutOrStdout(), plan.FixPlan)
			if yes {
				activeRoot, activeCfg := runner.ResolveProfile(root, cfg, profile)
				applied, err := engine.ApplySafeFixes(activeRoot, activeCfg, plan.FixPlan)
				if err != nil {
					return &ExitError{Code: ExitInternalError, Message: err.Error()}
				}
				for _, id := range applied {
					fmt.Fprintf(cmd.OutOrStdout(), "Applied: %s\n", id)
				}
			}
			fmt.Fprintf(cmd.OutOrStdout(), "\nManual steps: %s\n", plan.ManualStepNote)
			uploadOutcome := attemptUpload(cmd.ErrOrStderr(), root, cfg, plan.CheckRun, &plan.FixPlan, profile, "setup", started, ended, uploadResults, noUpload)
			if runner.HasRequiredFailure(plan.CheckRun, false) {
				return &ExitError{Code: ExitRequiredChecksFailed}
			}
			if uploadOutcome.Err != nil && uploadResults {
				return &ExitError{Code: ExitUploadFailed, Message: uploadOutcome.Err.Error()}
			}
			return nil
		},
	}
	cmd.Flags().BoolVar(&yes, "yes", false, "apply safe non-destructive fixes")
	cmd.Flags().BoolVar(&uploadResults, "upload", false, "upload a sanitized setup report")
	cmd.Flags().BoolVar(&noUpload, "no-upload", false, "disable cloud upload for this run")
	cmd.Flags().StringVar(&profile, "profile", "", "run setup for a configured profile")
	return cmd
}
