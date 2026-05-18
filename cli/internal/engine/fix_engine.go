package engine

import (
	"fmt"
	"os"
	"path/filepath"
	"sort"

	"github.com/devdoctor/devdoctor/cli/internal/config"
)

type CommandPreview struct {
	Argv            []string `json:"argv,omitempty"`
	Shell           bool     `json:"shell,omitempty"`
	Script          string   `json:"script,omitempty"`
	CWD             string   `json:"cwd,omitempty"`
	RequiresNetwork bool     `json:"requires_network"`
	Source          string   `json:"source,omitempty"`
	Consent         string   `json:"consent,omitempty"`
	TimeoutSeconds  int      `json:"timeout_seconds,omitempty"`
}

type FixPlanItem struct {
	ID       string           `json:"id"`
	Risk     FixRisk          `json:"risk"`
	Preview  string           `json:"preview"`
	Commands []CommandPreview `json:"commands,omitempty"`
	Manual   bool             `json:"manual"`
	CanApply bool             `json:"can_apply"`
}

type FixPlan struct {
	Items []FixPlanItem `json:"items"`
}

type FixResult struct {
	FixerID string `json:"fixer_id"`
	Applied bool   `json:"applied"`
	Message string `json:"message,omitempty"`
}

type RollbackResult struct {
	FixerID    string `json:"fixer_id"`
	RolledBack bool   `json:"rolled_back"`
	Message    string `json:"message,omitempty"`
}

func GenerateFixPlan(root string, cfg config.Config) FixPlan {
	items := []FixPlanItem{}
	if cfg.Env.ExampleFile != "" && len(cfg.Env.Files) > 0 {
		target := filepath.Join(root, cfg.Env.Files[0])
		source := filepath.Join(root, cfg.Env.ExampleFile)
		if fileExists(source) && !fileExists(target) {
			items = append(items, FixPlanItem{
				ID:       "env_file.create_from_example",
				Risk:     FixRiskLocalWriteNonDestructive,
				Preview:  fmt.Sprintf("copy %s to %s if the target file does not exist", cfg.Env.ExampleFile, cfg.Env.Files[0]),
				CanApply: true,
			})
		}
	}

	keys := make([]string, 0, len(cfg.Commands))
	for key := range cfg.Commands {
		keys = append(keys, key)
	}
	sort.Strings(keys)
	for _, key := range keys {
		command := cfg.Commands[key]
		items = append(items, FixPlanItem{
			ID:      "command." + key,
			Risk:    FixRisk(command.Risk),
			Preview: "repo-defined command requires explicit consent and is not run automatically",
			Commands: []CommandPreview{{
				Argv:            append([]string(nil), command.Command.Argv...),
				CWD:             command.CWD,
				RequiresNetwork: command.RequiresNetwork,
			}},
			Manual:   true,
			CanApply: false,
		})
	}

	return FixPlan{Items: items}
}

func ApplySafeFixes(root string, cfg config.Config, plan FixPlan) ([]string, error) {
	applied := []string{}
	for _, item := range plan.Items {
		if item.ID != "env_file.create_from_example" || !item.CanApply {
			continue
		}
		if cfg.Env.ExampleFile == "" || len(cfg.Env.Files) == 0 {
			continue
		}
		source := filepath.Join(root, cfg.Env.ExampleFile)
		target := filepath.Join(root, cfg.Env.Files[0])
		if fileExists(target) {
			continue
		}
		data, err := os.ReadFile(source)
		if err != nil {
			return applied, err
		}
		if err := os.WriteFile(target, data, 0600); err != nil {
			return applied, err
		}
		applied = append(applied, item.ID)
	}
	return applied, nil
}

func fileExists(path string) bool {
	_, err := os.Stat(path)
	return err == nil
}
