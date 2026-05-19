package upload

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"os/exec"
	"runtime"
	"sort"
	"strings"
	"time"

	cliauth "github.com/devdoctor/devdoctor/cli/internal/auth"
	"github.com/devdoctor/devdoctor/cli/internal/config"
	coretelemetry "github.com/devdoctor/devdoctor/cli/internal/core/telemetry"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
	"github.com/devdoctor/devdoctor/cli/internal/providers"
	"github.com/devdoctor/devdoctor/cli/internal/version"
)

type Settings struct {
	Enabled     bool
	Explicit    bool
	SkipReason  string
	BaseURL     string
	Token       string
	TokenSource string
	OrgID       string
	ProjectID   string
	ProjectSlug string
}

type BuildOptions struct {
	Root      string
	Config    config.Config
	Result    engine.RunResult
	FixPlan   *engine.FixPlan
	Profile   string
	RunType   string
	StartedAt time.Time
	EndedAt   time.Time
}

type Payload struct {
	RunID         string             `json:"runId"`
	Source        string             `json:"source"`
	RunType       string             `json:"runType"`
	OrgID         string             `json:"orgId,omitempty"`
	ProjectID     string             `json:"projectId,omitempty"`
	ProjectSlug   string             `json:"projectSlug"`
	ConfigVersion int                `json:"configVersion"`
	ProfileName   string             `json:"profileName,omitempty"`
	Providers     []ProviderMetadata `json:"providers,omitempty"`
	RulePacks     []RulePackMetadata `json:"rulePacks,omitempty"`
	Capabilities  []string           `json:"capabilities,omitempty"`
	Ecosystem     map[string]any     `json:"ecosystem,omitempty"`
	Summary       map[string]int     `json:"summary,omitempty"`
	CLIVersion    string             `json:"cliVersion"`
	OS            string             `json:"os"`
	Arch          string             `json:"arch"`
	CommitSHA     string             `json:"commitSha,omitempty"`
	Branch        string             `json:"branch,omitempty"`
	DurationMs    int64              `json:"durationMs"`
	StartedAt     string             `json:"startedAt"`
	CompletedAt   string             `json:"completedAt"`
	Results       []CheckResult      `json:"results"`
}

type ProviderMetadata struct {
	ID      string `json:"id"`
	Type    string `json:"type"`
	Version string `json:"version"`
}

type RulePackMetadata struct {
	ID                string `json:"id"`
	Version           string `json:"version"`
	Publisher         string `json:"publisher"`
	Source            string `json:"source"`
	SignatureRequired bool   `json:"signatureRequired"`
}

type CheckResult struct {
	CheckID      string          `json:"checkId"`
	ProviderID   string          `json:"providerId,omitempty"`
	ProviderType string          `json:"providerType,omitempty"`
	RulePackID   string          `json:"rulePackId,omitempty"`
	Capabilities []string        `json:"capabilities,omitempty"`
	Category     string          `json:"category,omitempty"`
	Status       engine.Status   `json:"status"`
	Severity     engine.Severity `json:"severity"`
	Message      string          `json:"message"`
	FixAvailable bool            `json:"fixAvailable"`
	FixRisk      string          `json:"fixRisk,omitempty"`
	Evidence     []Evidence      `json:"evidence"`
}

type Evidence struct {
	Key                 string             `json:"key"`
	Value               any                `json:"value"`
	Sensitivity         engine.Sensitivity `json:"sensitivity"`
	UploadableByDefault bool               `json:"uploadableByDefault"`
}

type Outcome struct {
	Attempted     bool
	Uploaded      bool
	SkippedReason string
	DashboardURL  string
	Err           error
}

func ResolveSettings(cfg config.Config, explicitUpload bool, noUpload bool) Settings {
	if noUpload {
		return Settings{SkipReason: "--no-upload"}
	}
	token := os.Getenv("DEVDOCTOR_PROJECT_TOKEN")
	tokenSource := ""
	session, _ := cliauth.LoadDefaultSession()
	if token != "" {
		tokenSource = "project token env var"
	} else if session.Token != "" {
		token = session.Token
		tokenSource = "user login"
	}
	enabled := explicitUpload || cfg.Reporting.UploadResults || token != ""
	if !enabled {
		return Settings{SkipReason: "disabled by config"}
	}
	baseURL := firstNonEmpty(os.Getenv("DEVDOCTOR_API_URL"), cfg.Reporting.APIURL, session.APIURL, "http://localhost:4000")
	orgID := firstNonEmpty(os.Getenv("DEVDOCTOR_ORG_ID"), cfg.Reporting.OrgID, session.LinkedOrgID)
	projectID := firstNonEmpty(os.Getenv("DEVDOCTOR_PROJECT_ID"), cfg.Reporting.ProjectID, session.LinkedProjectID)
	projectSlug := firstNonEmpty(os.Getenv("DEVDOCTOR_PROJECT_SLUG"), cfg.Reporting.ProjectSlug, slugify(cfg.Project.Name))
	if token == "" {
		return Settings{
			Enabled:     false,
			Explicit:    explicitUpload,
			SkipReason:  "no auth/token",
			BaseURL:     baseURL,
			OrgID:       orgID,
			ProjectID:   projectID,
			ProjectSlug: projectSlug,
		}
	}
	if orgID == "" || projectID == "" {
		return Settings{
			Enabled:     false,
			Explicit:    explicitUpload,
			SkipReason:  "missing org/project scope",
			BaseURL:     baseURL,
			Token:       token,
			TokenSource: tokenSource,
			OrgID:       orgID,
			ProjectID:   projectID,
			ProjectSlug: projectSlug,
		}
	}
	return Settings{
		Enabled:     true,
		Explicit:    explicitUpload,
		BaseURL:     baseURL,
		Token:       token,
		TokenSource: tokenSource,
		OrgID:       orgID,
		ProjectID:   projectID,
		ProjectSlug: projectSlug,
	}
}

func BuildPayload(settings Settings, opts BuildOptions) Payload {
	started := opts.StartedAt
	if started.IsZero() {
		started = time.Now()
	}
	ended := opts.EndedAt
	if ended.IsZero() {
		ended = started
	}
	runType := opts.RunType
	if runType == "" {
		runType = "check"
	}
	policy := coretelemetry.Policy{
		AllowSensitiveKeyNames:    opts.Config.Reporting.UploadEnvKeyNames || opts.Config.Env.UploadKeyNames,
		AllowRawOutput:            false,
		AllowLocalMachineMetadata: opts.Config.Reporting.UploadMachineName,
	}
	fixRisk := fixRiskByID(opts.FixPlan)
	results := make([]CheckResult, 0, len(opts.Result.Results))
	capabilitySet := map[string]struct{}{}
	for _, result := range opts.Result.Results {
		for _, capability := range result.Capabilities {
			capabilitySet[capability] = struct{}{}
		}
		evidence := coretelemetry.FilterUploadable(result.Evidence, policy)
		evidencePayload := make([]Evidence, 0, len(evidence))
		for _, item := range evidence {
			evidencePayload = append(evidencePayload, Evidence{
				Key:                 item.Key,
				Value:               coretelemetry.RedactEvidenceValue(item.Value),
				Sensitivity:         item.Sensitivity,
				UploadableByDefault: item.UploadableByDefault,
			})
		}
		risk := ""
		if result.SuggestedFixID != "" {
			risk = fixRisk[result.SuggestedFixID]
		}
		results = append(results, CheckResult{
			CheckID:      result.ID,
			ProviderID:   result.ProviderID,
			ProviderType: result.ProviderType,
			RulePackID:   result.RulePackID,
			Capabilities: append([]string(nil), result.Capabilities...),
			Category:     result.Category,
			Status:       result.Status,
			Severity:     result.Severity,
			Message:      result.Message,
			FixAvailable: result.SuggestedFixID != "",
			FixRisk:      risk,
			Evidence:     evidencePayload,
		})
	}
	branch, commit := gitMetadata(opts.Root)
	return Payload{
		RunID:         runID(started),
		Source:        "cli",
		RunType:       runType,
		OrgID:         settings.OrgID,
		ProjectID:     settings.ProjectID,
		ProjectSlug:   settings.ProjectSlug,
		ConfigVersion: opts.Config.Version,
		ProfileName:   opts.Profile,
		Providers:     providerMetadata(opts.Config, opts.Profile),
		RulePacks:     rulePackMetadata(opts.Config),
		Capabilities:  sortedKeys(capabilitySet),
		Ecosystem:     ecosystemMetadata(opts.Config, results),
		Summary: map[string]int{
			"pass":           opts.Result.Summary.Pass,
			"fail":           opts.Result.Summary.Fail,
			"skip":           opts.Result.Summary.Skip,
			"error":          opts.Result.Summary.Error,
			"not_applicable": opts.Result.Summary.NotApplicable,
		},
		CLIVersion:  version.Current().Version,
		OS:          runtime.GOOS,
		Arch:        runtime.GOARCH,
		CommitSHA:   commit,
		Branch:      branch,
		DurationMs:  ended.Sub(started).Milliseconds(),
		StartedAt:   started.UTC().Format(time.RFC3339Nano),
		CompletedAt: ended.UTC().Format(time.RFC3339Nano),
		Results:     results,
	}
}

func UploadCheckRun(ctx context.Context, settings Settings, payload Payload) Outcome {
	if !settings.Enabled {
		return Outcome{SkippedReason: settings.SkipReason}
	}
	body, err := json.Marshal(payload)
	if err != nil {
		return Outcome{Attempted: true, Err: err}
	}
	request, err := http.NewRequestWithContext(
		ctx,
		http.MethodPost,
		strings.TrimRight(settings.BaseURL, "/")+"/v1/orgs/"+settings.OrgID+"/projects/"+settings.ProjectID+"/check-runs",
		bytes.NewReader(body),
	)
	if err != nil {
		return Outcome{Attempted: true, Err: err}
	}
	request.Header.Set("content-type", "application/json")
	request.Header.Set("idempotency-key", payload.RunID)
	if settings.Token != "" {
		request.Header.Set("authorization", "Bearer "+settings.Token)
	}
	response, err := http.DefaultClient.Do(request)
	if err != nil {
		return Outcome{Attempted: true, Err: err}
	}
	defer response.Body.Close()
	if response.StatusCode < 200 || response.StatusCode >= 300 {
		return Outcome{Attempted: true, Err: fmt.Errorf("api returned HTTP %d", response.StatusCode)}
	}
	return Outcome{
		Attempted:    true,
		Uploaded:     true,
		DashboardURL: strings.TrimRight(settings.BaseURL, "/") + "/orgs/" + settings.OrgID + "/projects/" + settings.ProjectID,
	}
}

func fixRiskByID(plan *engine.FixPlan) map[string]string {
	out := map[string]string{}
	if plan == nil {
		return out
	}
	for _, item := range plan.Items {
		out[item.ID] = string(item.Risk)
	}
	return out
}

func providerMetadata(cfg config.Config, profile string) []ProviderMetadata {
	enabled := cfg.Providers.Enabled
	if profile != "" {
		if profileCfg, ok := cfg.Profiles[profile]; ok && len(profileCfg.Providers) > 0 {
			enabled = profileCfg.Providers
		}
	}
	registry := providers.NewBuiltinRegistry()
	out := []ProviderMetadata{}
	seen := map[string]struct{}{}
	for _, id := range enabled {
		if _, duplicate := seen[id]; duplicate {
			continue
		}
		seen[id] = struct{}{}
		provider, ok := registry.Get(id)
		if !ok {
			continue
		}
		out = append(out, ProviderMetadata{ID: provider.ID(), Type: string(provider.Type()), Version: provider.Version()})
	}
	return out
}

func rulePackMetadata(cfg config.Config) []RulePackMetadata {
	builtin := map[string]RulePackMetadata{}
	for _, item := range providers.BuiltinRulePacks() {
		builtin[item.ID] = RulePackMetadata{
			ID:                item.ID,
			Version:           item.Version,
			Publisher:         item.Publisher,
			Source:            string(item.Source),
			SignatureRequired: item.Signature.Required,
		}
	}
	out := make([]RulePackMetadata, 0, len(cfg.RulePacks))
	for _, item := range cfg.RulePacks {
		metadata := builtin[item.ID]
		metadata.ID = item.ID
		metadata.Version = item.Version
		if metadata.Publisher == "" {
			metadata.Publisher = "devdoctor"
		}
		if item.Source != "" {
			metadata.Source = item.Source
		}
		out = append(out, metadata)
	}
	return out
}

func ecosystemMetadata(cfg config.Config, results []CheckResult) map[string]any {
	ecosystem := map[string]any{}
	python := map[string]any{}
	frameworks := []string{}
	for _, result := range results {
		for _, evidence := range result.Evidence {
			if evidence.Key == "package_manager_detected" && strings.HasPrefix(result.CheckID, "python.") {
				if value, ok := evidence.Value.(string); ok && value != "" {
					python["packageManager"] = value
				}
			}
			if evidence.Key == "pyproject_present" {
				python["hasPyProject"] = evidence.Value
			}
			if evidence.Key == "venv_exists" {
				python["hasVirtualEnvironment"] = evidence.Value
			}
			if strings.HasSuffix(evidence.Key, "_detected") {
				if value, ok := evidence.Value.(bool); ok && value {
					switch strings.TrimSuffix(evidence.Key, "_detected") {
					case "django", "fastapi", "flask":
						frameworks = append(frameworks, strings.TrimSuffix(evidence.Key, "_detected"))
					}
				}
			}
		}
	}
	if cfg.Python.PackageManager.Preferred != "" && cfg.Python.PackageManager.Preferred != "auto" {
		python["packageManager"] = cfg.Python.PackageManager.Preferred
	}
	if len(frameworks) > 0 {
		sort.Strings(frameworks)
		python["frameworks"] = frameworks
	}
	if len(python) > 0 {
		ecosystem["python"] = python
	}
	return ecosystem
}

func gitMetadata(root string) (string, string) {
	if root == "" {
		return "", ""
	}
	if _, err := os.Stat(root + string(os.PathSeparator) + ".git"); err != nil {
		return "", ""
	}
	branch := gitOutput(root, "rev-parse", "--abbrev-ref", "HEAD")
	commit := gitOutput(root, "rev-parse", "--short=12", "HEAD")
	return branch, commit
}

func gitOutput(root string, args ...string) string {
	ctx, cancel := context.WithTimeout(context.Background(), 500*time.Millisecond)
	defer cancel()
	cmd := exec.CommandContext(ctx, "git", args...)
	cmd.Dir = root
	out, err := cmd.Output()
	if err != nil {
		return ""
	}
	return strings.TrimSpace(string(out))
}

func runID(started time.Time) string {
	return "cli-" + started.UTC().Format("20060102T150405.000000000Z")
}

func firstNonEmpty(values ...string) string {
	for _, value := range values {
		if strings.TrimSpace(value) != "" {
			return strings.TrimSpace(value)
		}
	}
	return ""
}

func slugify(value string) string {
	value = strings.ToLower(strings.TrimSpace(value))
	var b strings.Builder
	lastDash := false
	for _, r := range value {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			b.WriteRune(r)
			lastDash = false
			continue
		}
		if !lastDash {
			b.WriteByte('-')
			lastDash = true
		}
	}
	return strings.Trim(b.String(), "-")
}

func sortedKeys(values map[string]struct{}) []string {
	out := make([]string, 0, len(values))
	for key := range values {
		out = append(out, key)
	}
	sort.Strings(out)
	return out
}
