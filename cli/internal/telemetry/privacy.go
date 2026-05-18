package telemetry

import "github.com/devdoctor/devdoctor/cli/internal/engine"

type UploadPolicy struct {
	UploadMachineName bool
	UploadUsername    bool
	UploadEnvKeyNames bool
	UploadRawOutput   bool
}

func Uploadable(sensitivity engine.Sensitivity, policy UploadPolicy) bool {
	switch sensitivity {
	case engine.SensitivitySecretValue, engine.SensitivityBlocked:
		return false
	case engine.SensitivityRawOutput:
		return policy.UploadRawOutput
	case engine.SensitivitySensitiveKeyName:
		return policy.UploadEnvKeyNames
	case engine.SensitivityDeveloperIdentifier:
		return policy.UploadUsername
	case engine.SensitivityLocalMachineMetadata:
		return policy.UploadMachineName
	default:
		return true
	}
}
