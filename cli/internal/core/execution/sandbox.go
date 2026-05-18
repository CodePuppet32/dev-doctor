package execution

func RequiresSandbox(command CommandSpec) bool {
	return command.Source == SourcePlugin
}
