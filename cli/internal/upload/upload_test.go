package upload

import (
	"testing"
	"time"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

func TestResolveSettingsDisabledByDefaultAndNoUploadWins(t *testing.T) {
	cfg := config.Config{Project: config.ProjectConfig{Name: "demo"}}
	if got := ResolveSettings(cfg, false, false); got.Enabled || got.SkipReason != "disabled by config" {
		t.Fatalf("expected disabled by default, got %+v", got)
	}
	cfg.Reporting.UploadResults = true
	if got := ResolveSettings(cfg, false, true); got.Enabled || got.SkipReason != "--no-upload" {
		t.Fatalf("expected --no-upload to win, got %+v", got)
	}
}

func TestBuildPayloadFiltersForbiddenEvidenceAndPreservesMetadata(t *testing.T) {
	cfg := config.Config{
		Version:   1,
		Project:   config.ProjectConfig{Name: "Payments API"},
		Providers: config.ProvidersConfig{Enabled: []string{"python_runtime", "python_package_manager"}},
		RulePacks: []config.RulePackRef{{ID: "devdoctor.python", Version: "0.1.x", Source: "builtin"}},
		Reporting: config.ReportingConfig{UploadMachineName: false},
	}
	run := engine.RunResult{
		Project: "Payments API",
		Results: []engine.CheckResult{{
			ID:           "python.version",
			ProviderID:   "python_runtime",
			ProviderType: "language_runtime",
			Category:     "runtime",
			Status:       engine.StatusFail,
			Severity:     engine.SeverityError,
			Message:      "wrong Python",
			Evidence: []engine.Evidence{
				{Key: "python_version_expected", Value: "3.11", Sensitivity: engine.SensitivityRepoMetadata, UploadableByDefault: true},
				{Key: "DATABASE_URL", Value: "postgresql://user:pass@localhost/db", Sensitivity: engine.SensitivityRepoMetadata},
				{Key: "stdout", Value: "raw", Sensitivity: engine.SensitivityRawOutput},
				{Key: "python_path", Value: "/Users/demo/.pyenv/shims/python", Sensitivity: engine.SensitivityLocalMachineMetadata},
			},
			SuggestedFixID: "python.runtime.install_manual",
		}},
	}
	run.Summary = engine.Summarize(run.Results)
	plan := engine.FixPlan{Items: []engine.FixPlanItem{{ID: "python.runtime.install_manual", Risk: engine.FixRiskManualOnly}}}
	payload := BuildPayload(Settings{OrgID: "org", ProjectID: "project", ProjectSlug: "payments"}, BuildOptions{
		Root:      t.TempDir(),
		Config:    cfg,
		Result:    run,
		FixPlan:   &plan,
		StartedAt: time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC),
		EndedAt:   time.Date(2026, 1, 1, 0, 0, 1, 0, time.UTC),
	})
	if len(payload.Results[0].Evidence) != 1 {
		t.Fatalf("expected one safe evidence item, got %+v", payload.Results[0].Evidence)
	}
	if payload.Results[0].FixRisk != string(engine.FixRiskManualOnly) {
		t.Fatalf("expected fix risk metadata, got %q", payload.Results[0].FixRisk)
	}
	if payload.ProjectSlug != "payments" || len(payload.Providers) != 2 || len(payload.RulePacks) != 1 {
		t.Fatalf("payload should keep stable metadata: %+v", payload)
	}
}
