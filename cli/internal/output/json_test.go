package output

import (
	"bytes"
	"os"
	"path/filepath"
	"testing"

	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

func TestJSONGolden(t *testing.T) {
	run := engine.RunResult{
		Project: "payments-api",
		Results: []engine.CheckResult{{
			ID:       "env.required",
			Category: "env",
			Status:   engine.StatusFail,
			Severity: engine.SeverityError,
			Message:  "required env keys are missing",
			Evidence: []engine.Evidence{{
				Key:         "missing_key",
				Value:       "DATABASE_URL",
				Sensitivity: engine.SensitivitySensitiveKeyName,
			}},
			SuggestedFixID: "env_file.create_from_example",
		}},
	}
	run.Summary = engine.Summarize(run.Results)

	var buf bytes.Buffer
	if err := JSON(&buf, run); err != nil {
		t.Fatal(err)
	}
	want, err := os.ReadFile(filepath.Join("..", "..", "testdata", "golden", "check.json"))
	if err != nil {
		t.Fatal(err)
	}
	if buf.String() != string(want) {
		t.Fatalf("json mismatch\n--- got ---\n%s\n--- want ---\n%s", buf.String(), string(want))
	}
}
