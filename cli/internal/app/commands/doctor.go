package commands

import (
	"errors"
	"fmt"
	"os"

	cliauth "github.com/devdoctor/devdoctor/cli/internal/auth"
	"github.com/devdoctor/devdoctor/cli/internal/version"
	"github.com/spf13/cobra"
)

func newDoctorCommand() *cobra.Command {
	return &cobra.Command{
		Use:     "doctor",
		Aliases: []string{"self-check"},
		Short:   "Show local DevDoctor CLI environment status",
		RunE: func(cmd *cobra.Command, _ []string) error {
			info := version.Current()
			fmt.Fprintf(cmd.OutOrStdout(), "CLI version: %s\n", info.Version)
			fmt.Fprintf(cmd.OutOrStdout(), "Release channel: %s\n", info.Channel)
			fmt.Fprintf(cmd.OutOrStdout(), "Platform: %s/%s\n", info.OS, info.Arch)
			fmt.Fprintf(cmd.OutOrStdout(), "API URL: %s\n", normalizedAPIURL(""))
			fmt.Fprintf(cmd.OutOrStdout(), "Upload env token: %s\n", yesNo(os.Getenv("DEVDOCTOR_PROJECT_TOKEN") != ""))

			store, err := cliauth.NewDefaultFileTokenStore()
			if err != nil {
				return err
			}
			fmt.Fprintf(cmd.OutOrStdout(), "Auth store: %s\n", store.Path())
			session, err := store.LoadSession()
			if errors.Is(err, os.ErrNotExist) || session.Token == "" {
				fmt.Fprintln(cmd.OutOrStdout(), "CLI session: absent")
				return nil
			}
			if err != nil {
				return err
			}
			fmt.Fprintf(cmd.OutOrStdout(), "CLI session: present (%s)\n", session.TokenPrefix)
			if session.LinkedOrgID != "" {
				fmt.Fprintf(cmd.OutOrStdout(), "Linked org: %s\n", session.LinkedOrgID)
			}
			if session.LinkedProjectID != "" {
				fmt.Fprintf(cmd.OutOrStdout(), "Linked project: %s\n", session.LinkedProjectID)
			}
			return nil
		},
	}
}

func yesNo(value bool) string {
	if value {
		return "yes"
	}
	return "no"
}
