package commands

import (
	"fmt"

	"github.com/devdoctor/devdoctor/cli/internal/output"
	"github.com/devdoctor/devdoctor/cli/internal/version"
	"github.com/spf13/cobra"
)

func newVersionCommand() *cobra.Command {
	var jsonOutput bool
	cmd := &cobra.Command{
		Use:   "version",
		Short: "Show DevDoctor CLI version and build metadata",
		RunE: func(cmd *cobra.Command, _ []string) error {
			info := version.Current()
			if jsonOutput {
				return output.JSON(cmd.OutOrStdout(), info)
			}
			fmt.Fprintf(cmd.OutOrStdout(), "version: %s\n", info.Version)
			fmt.Fprintf(cmd.OutOrStdout(), "commit: %s\n", info.Commit)
			fmt.Fprintf(cmd.OutOrStdout(), "buildDate: %s\n", info.Date)
			fmt.Fprintf(cmd.OutOrStdout(), "channel: %s\n", info.Channel)
			fmt.Fprintf(cmd.OutOrStdout(), "goVersion: %s\n", info.GoVersion)
			fmt.Fprintf(cmd.OutOrStdout(), "platform: %s/%s\n", info.OS, info.Arch)
			return nil
		},
	}
	cmd.Flags().BoolVar(&jsonOutput, "json", false, "emit JSON output")
	return cmd
}
