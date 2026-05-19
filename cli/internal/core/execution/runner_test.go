package execution

import (
	"testing"

	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

func TestBuiltInReadOnlyCommandAllowedWithoutPrompt(t *testing.T) {
	decision := ConsentPolicy{}.Decide("repo", CommandSpec{
		Argv:   []string{"node", "--version"},
		Source: SourceBuiltIn,
		Risk:   engine.FixRiskReadOnly,
	}, nil)
	if !decision.AllowedAutomatically || decision.RequiredConsent != ConsentNotRequired {
		t.Fatalf("unexpected decision: %#v", decision)
	}
}

func TestRepoCommandRequiresConsentAndHashChangesInvalidateApproval(t *testing.T) {
	policy := ConsentPolicy{}
	store := NewMemoryConsentStore()
	command := CommandSpec{
		Argv:   []string{"pnpm", "install"},
		Source: SourceRepoConfig,
		Risk:   engine.FixRiskNetworkOrInstallRequiresConsent,
	}
	if decision := policy.Decide("repo", command, store); decision.AllowedAutomatically {
		t.Fatalf("expected first-run consent, got %#v", decision)
	}
	store.Approve(ConsentKey{
		RepoIdentity: "repo",
		CommandHash:  command.Hash(),
		Risk:         command.Risk,
		Source:       command.Source,
	})
	if decision := policy.Decide("repo", command, store); !decision.AllowedAutomatically {
		t.Fatalf("expected stored consent, got %#v", decision)
	}
	command.Argv = []string{"npm", "install"}
	if decision := policy.Decide("repo", command, store); decision.AllowedAutomatically {
		t.Fatalf("changed command hash should require new consent: %#v", decision)
	}
}

func TestShellCommandRequiresExplicitConsent(t *testing.T) {
	decision := ConsentPolicy{}.Decide("repo", CommandSpec{
		Shell:  true,
		Script: "echo hi",
		Source: SourceRepoConfig,
		Risk:   engine.FixRiskRepoCommandRequiresConsent,
	}, nil)
	if decision.AllowedAutomatically || decision.RequiredConsent != ConsentAlways {
		t.Fatalf("unexpected shell decision: %#v", decision)
	}
}

func TestDestructiveRiskRequiresTypedConfirmation(t *testing.T) {
	decision := ConsentPolicy{}.Decide("repo", CommandSpec{
		Argv:   []string{"rm", "-rf", "data"},
		Source: SourceBuiltIn,
		Risk:   engine.FixRiskDestructiveRequiresTypedConfirmation,
	}, nil)
	if decision.AllowedAutomatically || decision.RequiredConsent != ConsentTyped {
		t.Fatalf("unexpected destructive decision: %#v", decision)
	}
}

func TestEveryRunAndNeverConsentModesAreExplicit(t *testing.T) {
	everyRun := ConsentPolicy{}.Decide("repo", CommandSpec{
		Argv:    []string{"pnpm", "install"},
		Source:  SourceBuiltIn,
		Risk:    engine.FixRiskNetworkOrInstallRequiresConsent,
		Consent: ConsentEveryRun,
	}, NewMemoryConsentStore())
	if everyRun.AllowedAutomatically || everyRun.RequiredConsent != ConsentAlways {
		t.Fatalf("every_run should require approval every time: %#v", everyRun)
	}

	never := ConsentPolicy{}.Decide("repo", CommandSpec{
		Argv:    []string{"pnpm", "install"},
		Source:  SourceRepoConfig,
		Risk:    engine.FixRiskRepoCommandRequiresConsent,
		Consent: ConsentNever,
	}, NewMemoryConsentStore())
	if never.AllowedAutomatically || never.RequiredConsent != ConsentNever {
		t.Fatalf("never should block command execution: %#v", never)
	}
}

func TestRepoCommandNotRequiredConsentDoesNotAutoApprove(t *testing.T) {
	decision := ConsentPolicy{}.Decide("repo", CommandSpec{
		Argv:    []string{"pnpm", "install"},
		Source:  SourceRepoConfig,
		Risk:    engine.FixRiskRepoCommandRequiresConsent,
		Consent: ConsentNotRequired,
	}, NewMemoryConsentStore())
	if decision.AllowedAutomatically || decision.RequiredConsent == ConsentNotRequired {
		t.Fatalf("repo command must not be auto-approved: %#v", decision)
	}
}
