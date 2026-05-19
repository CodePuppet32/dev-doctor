package execution

type Decision struct {
	AllowedAutomatically bool        `json:"allowed_automatically"`
	RequiredConsent      ConsentMode `json:"required_consent"`
	Reason               string      `json:"reason"`
}

type ConsentPolicy struct{}

func (ConsentPolicy) RequiredConsent(command CommandSpec) ConsentMode {
	if command.Consent == ConsentNever {
		return ConsentNever
	}
	if command.Consent == ConsentManualOnly {
		return ConsentManualOnly
	}
	if command.Risk == "manual_only" || command.Risk == "unsupported" {
		return ConsentManualOnly
	}
	if command.Risk == "destructive_requires_typed_confirmation" {
		return ConsentTyped
	}
	if command.Shell {
		return ConsentAlways
	}
	if command.Consent == ConsentEveryRun {
		return ConsentAlways
	}
	if command.Consent == ConsentTyped {
		return ConsentTyped
	}
	if command.Consent == ConsentAlways {
		return ConsentAlways
	}
	if command.Source == SourceRepoConfig {
		return ConsentFirstRun
	}
	if command.Source == SourcePlugin {
		return ConsentManualOnly
	}
	if command.RequiresNetwork || command.Risk == "network_or_install_requires_consent" {
		return ConsentFirstRun
	}
	if command.Risk == "service_start_requires_consent" ||
		command.Risk == "global_machine_change_requires_consent" ||
		command.Risk == "repo_command_requires_consent" {
		return ConsentAlways
	}
	if command.Source == SourceBuiltIn && command.Risk == "read_only" {
		return ConsentNotRequired
	}
	if command.Consent == ConsentNotRequired {
		return ConsentNotRequired
	}
	if command.Consent != "" {
		return command.Consent
	}
	return ConsentAlways
}

func (p ConsentPolicy) Decide(repoIdentity string, command CommandSpec, store ConsentStore) Decision {
	required := p.RequiredConsent(command)
	switch required {
	case ConsentNotRequired:
		return Decision{AllowedAutomatically: true, RequiredConsent: required, Reason: "built-in read-only command"}
	case ConsentFirstRun:
		key := ConsentKey{
			RepoIdentity: repoIdentity,
			CommandHash:  command.Hash(),
			Risk:         command.Risk,
			Source:       command.Source,
		}
		if store != nil && store.Approved(key) {
			return Decision{AllowedAutomatically: true, RequiredConsent: required, Reason: "previous consent covers this command hash"}
		}
		return Decision{AllowedAutomatically: false, RequiredConsent: required, Reason: "first-run consent required"}
	case ConsentAlways:
		return Decision{AllowedAutomatically: false, RequiredConsent: required, Reason: "explicit consent required"}
	case ConsentTyped:
		return Decision{AllowedAutomatically: false, RequiredConsent: required, Reason: "typed confirmation required"}
	case ConsentManualOnly:
		return Decision{AllowedAutomatically: false, RequiredConsent: required, Reason: "manual-only action"}
	case ConsentNever:
		return Decision{AllowedAutomatically: false, RequiredConsent: required, Reason: "command is blocked by consent policy"}
	default:
		return Decision{AllowedAutomatically: false, RequiredConsent: ConsentAlways, Reason: "unknown consent mode"}
	}
}
