package provider

import "github.com/devdoctor/devdoctor/cli/internal/core/capability"

type Capability = capability.Capability

const (
	CapabilityFilesystemRead                     = capability.FilesystemRead
	CapabilityFilesystemWriteLocalNonDestructive = capability.FilesystemWriteLocalNonDestructive
	CapabilityFilesystemWriteRepo                = capability.FilesystemWriteRepo
	CapabilityFilesystemWriteGlobal              = capability.FilesystemWriteGlobal
	CapabilityProcessExecReadOnly                = capability.ProcessExecReadOnly
	CapabilityProcessExecRepoCommand             = capability.ProcessExecRepoCommand
	CapabilityProcessExecShell                   = capability.ProcessExecShell
	CapabilityNetworkLocalhost                   = capability.NetworkLocalhost
	CapabilityNetworkPublicInternet              = capability.NetworkPublicInternet
	CapabilityDockerInspect                      = capability.DockerInspect
	CapabilityDockerServiceStart                 = capability.DockerServiceStart
	CapabilityDockerVolumeMutation               = capability.DockerVolumeMutation
	CapabilityPackageManagerInstall              = capability.PackageManagerInstall
	CapabilityDatabaseConnectLocal               = capability.DatabaseConnectLocal
	CapabilityDatabaseMigrate                    = capability.DatabaseMigrate
	CapabilitySecretsReadKeyNames                = capability.SecretsReadKeyNames
	CapabilitySecretsReadValuesForbidden         = capability.SecretsReadValuesForbidden
	CapabilityTelemetryUpload                    = capability.TelemetryUpload
	CapabilityPluginSandboxRequired              = capability.PluginSandboxRequired
)

func KnownCapability(value Capability) bool {
	return capability.Known(value)
}
