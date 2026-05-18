package platform

import (
	"context"
	"os/exec"
)

func CommandContext(ctx context.Context, argv []string) *exec.Cmd {
	if len(argv) == 0 {
		return nil
	}
	return exec.CommandContext(ctx, argv[0], argv[1:]...)
}
