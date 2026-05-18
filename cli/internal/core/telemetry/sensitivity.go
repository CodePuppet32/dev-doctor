package telemetry

import "github.com/devdoctor/devdoctor/cli/internal/engine"

type Sensitivity = engine.Sensitivity

func UploadableByDefault(sensitivity engine.Sensitivity) bool {
	switch sensitivity {
	case engine.SensitivitySecretValue, engine.SensitivityRawOutput, engine.SensitivityBlocked, engine.SensitivitySensitiveKeyName:
		return false
	default:
		return true
	}
}
