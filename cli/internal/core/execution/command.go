package execution

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"sort"

	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

type CommandSource string

const (
	SourceBuiltIn    CommandSource = "built_in"
	SourceRepoConfig CommandSource = "repo_config"
	SourceOrgPolicy  CommandSource = "org_policy"
	SourcePlugin     CommandSource = "plugin"
)

type ConsentMode string

const (
	ConsentNotRequired ConsentMode = "not_required"
	ConsentFirstRun    ConsentMode = "first_run"
	ConsentAlways      ConsentMode = "always"
	ConsentTyped       ConsentMode = "typed"
	ConsentManualOnly  ConsentMode = "manual_only"
	ConsentEveryRun    ConsentMode = "every_run"
	ConsentNever       ConsentMode = "never"
)

type CommandSpec struct {
	Argv            []string          `json:"argv,omitempty"`
	Shell           bool              `json:"shell,omitempty"`
	Script          string            `json:"script,omitempty"`
	CWD             string            `json:"cwd,omitempty"`
	Env             map[string]string `json:"env,omitempty"`
	TimeoutSeconds  int               `json:"timeout_seconds,omitempty"`
	RequiresNetwork bool              `json:"requires_network"`
	Source          CommandSource     `json:"source"`
	Risk            engine.FixRisk    `json:"risk"`
	Consent         ConsentMode       `json:"consent"`
}

func (c CommandSpec) Hash() string {
	envKeys := make([]string, 0, len(c.Env))
	for key := range c.Env {
		envKeys = append(envKeys, key)
	}
	sort.Strings(envKeys)
	normalizedEnv := make([][2]string, 0, len(envKeys))
	for _, key := range envKeys {
		normalizedEnv = append(normalizedEnv, [2]string{key, c.Env[key]})
	}
	payload := struct {
		Argv            []string       `json:"argv,omitempty"`
		Shell           bool           `json:"shell,omitempty"`
		Script          string         `json:"script,omitempty"`
		CWD             string         `json:"cwd,omitempty"`
		Env             [][2]string    `json:"env,omitempty"`
		TimeoutSeconds  int            `json:"timeout_seconds,omitempty"`
		RequiresNetwork bool           `json:"requires_network"`
		Source          CommandSource  `json:"source"`
		Risk            engine.FixRisk `json:"risk"`
		Consent         ConsentMode    `json:"consent"`
	}{
		Argv:            append([]string(nil), c.Argv...),
		Shell:           c.Shell,
		Script:          c.Script,
		CWD:             c.CWD,
		Env:             normalizedEnv,
		TimeoutSeconds:  c.TimeoutSeconds,
		RequiresNetwork: c.RequiresNetwork,
		Source:          c.Source,
		Risk:            c.Risk,
		Consent:         c.Consent,
	}
	data, _ := json.Marshal(payload)
	sum := sha256.Sum256(data)
	return hex.EncodeToString(sum[:])
}
