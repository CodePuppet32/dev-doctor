package upload

import (
	"encoding/json"
	"strings"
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

func TestBuildPayloadGoldenNodeAndPythonPrivacyContract(t *testing.T) {
	for _, tc := range []struct {
		name      string
		config    config.Config
		result    engine.RunResult
		wantStack string
	}{
		{
			name: "node",
			config: config.Config{
				Version:   1,
				Project:   config.ProjectConfig{Name: "Node API"},
				Providers: config.ProvidersConfig{Enabled: []string{"node", "env_files"}},
				RulePacks: []config.RulePackRef{{ID: "devdoctor.node", Version: "0.1.x", Source: "builtin"}},
			},
			result: runResultWithEvidence("node.version", "node", "language_runtime", []engine.Evidence{
				{Key: "node_version_found", Value: "22.0.0", Sensitivity: engine.SensitivityRepoMetadata, UploadableByDefault: true},
				{Key: "GITHUB_TOKEN", Value: "ghp_1234567890abcdefghijklmnop", Sensitivity: engine.SensitivitySecretValue},
				{Key: "stdout", Value: "raw output with token ddp_secret_value", Sensitivity: engine.SensitivityRawOutput},
			}),
			wantStack: "node",
		},
		{
			name: "python",
			config: config.Config{
				Version:   1,
				Project:   config.ProjectConfig{Name: "Python API"},
				Providers: config.ProvidersConfig{Enabled: []string{"python_runtime", "python_package_manager"}},
				RulePacks: []config.RulePackRef{{ID: "devdoctor.python", Version: "0.1.x", Source: "builtin"}},
				Python:    config.PythonConfig{PackageManager: config.PythonPackageManagerConfig{Preferred: "uv"}},
			},
			result: runResultWithEvidence("python.version", "python_runtime", "language_runtime", []engine.Evidence{
				{Key: "python_version_expected", Value: "3.12", Sensitivity: engine.SensitivityRepoMetadata, UploadableByDefault: true},
				{Key: "python_path", Value: "/Users/alice/.pyenv/shims/python", Sensitivity: engine.SensitivityLocalMachineMetadata},
				{Key: "DATABASE_URL", Value: "postgresql://user:secret@localhost/db", Sensitivity: engine.SensitivityRepoMetadata},
			}),
			wantStack: "python_runtime",
		},
	} {
		t.Run(tc.name, func(t *testing.T) {
			tc.result.Summary = engine.Summarize(tc.result.Results)
			payload := BuildPayload(Settings{
				OrgID:       "org",
				ProjectID:   "project",
				ProjectSlug: tc.name + "-api",
			}, BuildOptions{
				Root:      t.TempDir(),
				Config:    tc.config,
				Result:    tc.result,
				StartedAt: time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC),
				EndedAt:   time.Date(2026, 1, 1, 0, 0, 1, 0, time.UTC),
			})
			body, err := json.Marshal(payload)
			if err != nil {
				t.Fatal(err)
			}
			if !strings.Contains(string(body), tc.wantStack) {
				t.Fatalf("payload missing expected provider metadata %q: %s", tc.wantStack, string(body))
			}
			for _, forbidden := range []string{
				"postgresql://",
				"secret@localhost",
				"ghp_1234567890",
				"ddp_secret_value",
				"raw output",
				"/Users/alice",
				"machine",
			} {
				if strings.Contains(string(body), forbidden) {
					t.Fatalf("upload payload contained forbidden value %q:\n%s", forbidden, string(body))
				}
			}
		})
	}
}

func runResultWithEvidence(
	checkID string,
	providerID string,
	providerType string,
	evidence []engine.Evidence,
) engine.RunResult {
	return engine.RunResult{
		Project: "golden",
		Results: []engine.CheckResult{{
			ID:           checkID,
			ProviderID:   providerID,
			ProviderType: providerType,
			Category:     "runtime",
			Status:       engine.StatusPass,
			Severity:     engine.SeverityInfo,
			Message:      "safe check result",
			Evidence:     evidence,
		}},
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
