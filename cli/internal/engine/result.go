package engine

type Status string
type Severity string
type Sensitivity string
type FixRisk string

const (
	StatusPass          Status = "pass"
	StatusFail          Status = "fail"
	StatusSkip          Status = "skip"
	StatusError         Status = "error"
	StatusNotApplicable Status = "not_applicable"

	SeverityInfo     Severity = "info"
	SeverityWarning  Severity = "warning"
	SeverityError    Severity = "error"
	SeverityCritical Severity = "critical"

	SensitivityPublicMetadata       Sensitivity = "public_metadata"
	SensitivityRepoMetadata         Sensitivity = "repo_metadata"
	SensitivityLocalMachineMetadata Sensitivity = "local_machine_metadata"
	SensitivityDeveloperIdentifier  Sensitivity = "developer_identifier"
	SensitivitySensitiveKeyName     Sensitivity = "sensitive_key_name"
	SensitivitySecretValue          Sensitivity = "secret_value"
	SensitivityRawOutput            Sensitivity = "raw_output"
	SensitivityBlocked              Sensitivity = "blocked"

	FixRiskReadOnly                             FixRisk = "read_only"
	FixRiskLocalWriteNonDestructive             FixRisk = "local_write_non_destructive"
	FixRiskRepoCommandRequiresConsent           FixRisk = "repo_command_requires_consent"
	FixRiskNetworkOrInstallRequiresConsent      FixRisk = "network_or_install_requires_consent"
	FixRiskServiceStartRequiresConsent          FixRisk = "service_start_requires_consent"
	FixRiskGlobalMachineChangeRequiresConsent   FixRisk = "global_machine_change_requires_consent"
	FixRiskDestructiveRequiresTypedConfirmation FixRisk = "destructive_requires_typed_confirmation"
	FixRiskManualOnly                           FixRisk = "manual_only"
	FixRiskUnsupported                          FixRisk = "unsupported"
)

type Evidence struct {
	Key                 string      `json:"key"`
	Value               any         `json:"value"`
	Sensitivity         Sensitivity `json:"sensitivity"`
	UploadableByDefault bool        `json:"uploadable_by_default"`
}

type CheckResult struct {
	ID             string     `json:"id"`
	ProviderID     string     `json:"provider_id,omitempty"`
	ProviderType   string     `json:"provider_type,omitempty"`
	RulePackID     string     `json:"rule_pack_id,omitempty"`
	Capabilities   []string   `json:"capabilities,omitempty"`
	Category       string     `json:"category"`
	Status         Status     `json:"status"`
	Severity       Severity   `json:"severity"`
	Message        string     `json:"message"`
	Evidence       []Evidence `json:"evidence"`
	SuggestedFixID string     `json:"suggested_fix_id,omitempty"`
}

type Summary struct {
	Pass          int `json:"pass"`
	Fail          int `json:"fail"`
	Skip          int `json:"skip"`
	Error         int `json:"error"`
	NotApplicable int `json:"not_applicable"`
}

type RunResult struct {
	Project string        `json:"project"`
	Results []CheckResult `json:"results"`
	Summary Summary       `json:"summary"`
}

func Summarize(results []CheckResult) Summary {
	var summary Summary
	for _, result := range results {
		switch result.Status {
		case StatusPass:
			summary.Pass++
		case StatusFail:
			summary.Fail++
		case StatusSkip:
			summary.Skip++
		case StatusError:
			summary.Error++
		case StatusNotApplicable:
			summary.NotApplicable++
		}
	}
	return summary
}
