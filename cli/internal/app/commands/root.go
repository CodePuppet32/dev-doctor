package commands

import (
	"github.com/devdoctor/devdoctor/cli/internal/version"
	"github.com/spf13/cobra"
)

const (
	ExitOK                    = 0
	ExitRequiredChecksFailed  = 1
	ExitInternalError         = 2
	ExitInvalidConfig         = 3
	ExitUploadFailed          = 4
	ExitUnsafeFixRefused      = 5
	ExitUnsupportedCapability = 6
)

type ExitError struct {
	Code    int
	Message string
}

func (e *ExitError) Error() string {
	return e.Message
}

func NewRootCommand() *cobra.Command {
	root := &cobra.Command{
		Use:           "devdoctor",
		Short:         "Local-first developer environment health checks",
		Version:       version.Short(),
		SilenceUsage:  true,
		SilenceErrors: true,
	}
	root.SetVersionTemplate("{{.Version}}\n")
	root.AddCommand(
		newVersionCommand(),
		newDoctorCommand(),
		newInitCommand(),
		newCheckCommand(),
		newFixCommand(),
		newSetupCommand(),
		newLoginCommand(),
		newLogoutCommand(),
		newAuthCommand(),
		newWhoamiCommand(),
		newOrgsCommand(),
		newProjectsCommand(),
		newProjectCommand(),
		newSyncCommand(),
		newCICommand(),
	)
	return root
}
