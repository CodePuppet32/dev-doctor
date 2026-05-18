package telemetry

import (
	"testing"

	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

func TestValidateEvidenceForUploadRejectsForbiddenSensitivity(t *testing.T) {
	for _, sensitivity := range []engine.Sensitivity{
		engine.SensitivitySecretValue,
		engine.SensitivityRawOutput,
		engine.SensitivityBlocked,
	} {
		err := ValidateEvidenceForUpload([]engine.Evidence{{
			Key:         "canary",
			Value:       "devdoctor_canary_secret_DO_NOT_UPLOAD",
			Sensitivity: sensitivity,
		}}, Policy{})
		if err == nil {
			t.Fatalf("expected %s to be rejected", sensitivity)
		}
	}
}

func TestValidateEvidenceForUploadAllowsRepoMetadataAndPolicyControlledKeyNames(t *testing.T) {
	if err := ValidateEvidenceForUpload([]engine.Evidence{{
		Key:         "package_manager_detected",
		Value:       "pnpm",
		Sensitivity: engine.SensitivityRepoMetadata,
	}}, Policy{}); err != nil {
		t.Fatal(err)
	}
	if err := ValidateEvidenceForUpload([]engine.Evidence{{
		Key:         "missing_key",
		Value:       "DATABASE_URL",
		Sensitivity: engine.SensitivitySensitiveKeyName,
	}}, Policy{}); err == nil {
		t.Fatal("expected sensitive key names to require policy")
	}
	if err := ValidateEvidenceForUpload([]engine.Evidence{{
		Key:         "missing_key",
		Value:       "DATABASE_URL",
		Sensitivity: engine.SensitivitySensitiveKeyName,
	}}, Policy{AllowSensitiveKeyNames: true}); err != nil {
		t.Fatal(err)
	}
}

func TestValidateEvidenceForUploadRejectsMislabeledSecrets(t *testing.T) {
	for _, item := range []engine.Evidence{
		{Key: "database_url", Value: "postgresql://user:pass@localhost:5432/app", Sensitivity: engine.SensitivityRepoMetadata},
		{Key: "token", Value: "ghp_1234567890abcdefghijklmnop", Sensitivity: engine.SensitivityRepoMetadata},
	} {
		if err := ValidateEvidenceForUpload([]engine.Evidence{item}, Policy{}); err == nil {
			t.Fatalf("expected %s to be rejected", item.Key)
		}
	}
}

func TestValidateEvidenceForUploadControlsLocalMachineMetadata(t *testing.T) {
	item := engine.Evidence{Key: "port_number", Value: 5432, Sensitivity: engine.SensitivityLocalMachineMetadata}
	if err := ValidateEvidenceForUpload([]engine.Evidence{item}, Policy{}); err == nil {
		t.Fatal("expected local machine metadata to require policy")
	}
	if err := ValidateEvidenceForUpload([]engine.Evidence{item}, Policy{AllowLocalMachineMetadata: true}); err != nil {
		t.Fatal(err)
	}
}
