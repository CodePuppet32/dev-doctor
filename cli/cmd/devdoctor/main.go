package main

import (
	"errors"
	"fmt"
	"os"

	"github.com/devdoctor/devdoctor/cli/internal/app/commands"
)

func main() {
	if err := commands.NewRootCommand().Execute(); err != nil {
		var exitErr *commands.ExitError
		if errors.As(err, &exitErr) {
			if exitErr.Message != "" {
				fmt.Fprintln(os.Stderr, exitErr.Message)
			}
			os.Exit(exitErr.Code)
		}
		fmt.Fprintln(os.Stderr, err)
		os.Exit(commands.ExitInternalError)
	}
}
