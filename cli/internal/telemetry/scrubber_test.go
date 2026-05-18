package telemetry

import (
	"testing"

	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

func TestScrubEvidenceBlocksSecretsAndRawOutput(t *testing.T) {
	got := ScrubEvidence([]engine.Evidence{
		{Key: "node", Value: "20.0.0", Sensitivity: engine.SensitivityRepoMetadata},
		{Key: "DATABASE_URL", Value: nil, Sensitivity: engine.SensitivitySensitiveKeyName},
		{Key: "token", Value: "secret", Sensitivity: engine.SensitivitySecretValue},
		{Key: "stdout", Value: "raw", Sensitivity: engine.SensitivityRawOutput},
	}, UploadPolicy{})

	if len(got) != 1 || got[0].Key != "node" {
		t.Fatalf("unexpected scrubbed evidence: %#v", got)
	}
}
