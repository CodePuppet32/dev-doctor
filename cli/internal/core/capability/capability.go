package capability

type Capability string

const (
	FilesystemRead                     Capability = "filesystem.read"
	FilesystemWriteLocalNonDestructive Capability = "filesystem.write_local_non_destructive"
	FilesystemWriteRepo                Capability = "filesystem.write_repo"
	FilesystemWriteGlobal              Capability = "filesystem.write_global"
	ProcessExecReadOnly                Capability = "process.exec.read_only"
	ProcessExecRepoCommand             Capability = "process.exec.repo_command"
	ProcessExecShell                   Capability = "process.exec.shell"
	NetworkLocalhost                   Capability = "network.localhost"
	NetworkPublicInternet              Capability = "network.public_internet"
	DockerInspect                      Capability = "docker.inspect"
	DockerServiceStart                 Capability = "docker.service_start"
	DockerVolumeMutation               Capability = "docker.volume_mutation"
	PackageManagerInstall              Capability = "package_manager.install"
	DatabaseConnectLocal               Capability = "database.connect_local"
	DatabaseMigrate                    Capability = "database.migrate"
	SecretsReadKeyNames                Capability = "secrets.read_key_names"
	SecretsReadValuesForbidden         Capability = "secrets.read_values_forbidden"
	TelemetryUpload                    Capability = "telemetry.upload"
	PluginSandboxRequired              Capability = "plugin.sandbox_required"
)

var known = map[Capability]struct{}{
	FilesystemRead:                     {},
	FilesystemWriteLocalNonDestructive: {},
	FilesystemWriteRepo:                {},
	FilesystemWriteGlobal:              {},
	ProcessExecReadOnly:                {},
	ProcessExecRepoCommand:             {},
	ProcessExecShell:                   {},
	NetworkLocalhost:                   {},
	NetworkPublicInternet:              {},
	DockerInspect:                      {},
	DockerServiceStart:                 {},
	DockerVolumeMutation:               {},
	PackageManagerInstall:              {},
	DatabaseConnectLocal:               {},
	DatabaseMigrate:                    {},
	SecretsReadKeyNames:                {},
	SecretsReadValuesForbidden:         {},
	TelemetryUpload:                    {},
	PluginSandboxRequired:              {},
}

func Known(value Capability) bool {
	_, ok := known[value]
	return ok
}

func All() []Capability {
	out := make([]Capability, 0, len(known))
	for value := range known {
		out = append(out, value)
	}
	return out
}
