package commands

import (
	"fmt"
	"os"
	"path/filepath"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
	"github.com/devdoctor/devdoctor/cli/internal/output"
	"github.com/devdoctor/devdoctor/cli/internal/runner"
	"github.com/spf13/cobra"
)

func newFixCommand() *cobra.Command {
	var dryRun bool
	var yes bool
	var jsonOutput bool
	var profile string
	cmd := &cobra.Command{
		Use:   "fix",
		Short: "Generate or apply safe fix plans",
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
			plan := runner.BuildFixPlanForProfile(root, cfg, profile)
			if jsonOutput {
				if err := output.JSON(cmd.OutOrStdout(), plan); err != nil {
					return &ExitError{Code: ExitInternalError, Message: err.Error()}
				}
			} else {
				output.FixPlan(cmd.OutOrStdout(), plan)
			}
			if dryRun || !yes {
				if !dryRun && !yes {
					fmt.Fprintln(cmd.OutOrStdout(), "No fixes applied. Re-run with --yes to apply safe non-destructive fixes.")
				}
				return nil
			}
			activeRoot, activeCfg := runner.ResolveProfile(root, cfg, profile)
			applied, err := engine.ApplySafeFixes(activeRoot, activeCfg, plan)
			if err != nil {
				return &ExitError{Code: ExitInternalError, Message: err.Error()}
			}
			for _, id := range applied {
				fmt.Fprintf(cmd.OutOrStdout(), "Applied: %s\n", id)
			}
			return nil
		},
	}
	cmd.Flags().BoolVar(&dryRun, "dry-run", false, "only print the fix plan")
	cmd.Flags().BoolVar(&yes, "yes", false, "apply safe non-destructive fixes without prompting")
	cmd.Flags().BoolVar(&jsonOutput, "json", false, "emit stable JSON output")
	cmd.Flags().StringVar(&profile, "profile", "", "generate fixes for a configured profile")
	return cmd
}
