package execution

func UsesShell(command CommandSpec) bool {
	return command.Shell || command.Script != ""
}
