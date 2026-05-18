package runner

import (
	"context"
	"os"
	"path/filepath"
	"sort"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/core/execution"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
	"github.com/devdoctor/devdoctor/cli/internal/providers"
)

func BuildFixPlan(root string, cfg config.Config) engine.FixPlan {
	return BuildFixPlanForProfile(root, cfg, "")
}

func BuildFixPlanForProfile(root string, cfg config.Config, profile string) engine.FixPlan {
	activeRoot, activeCfg := applyProfile(root, cfg, profile)
	ctx := context.Background()
	registry := providers.NewBuiltinRegistry()
	facts, _ := providers.DetectFacts(ctx, activeRoot, registry, activeCfg.Providers.Enabled)
	items := []engine.FixPlanItem{}

	fixersByID, err := registry.Fixers(ctx, activeCfg, facts, activeCfg.Providers.Enabled)
	if err == nil {
		ids := make([]string, 0, len(fixersByID))
		for id := range fixersByID {
			ids = append(ids, id)
		}
		sort.Strings(ids)
		for _, id := range ids {
			item := fixersByID[id].Plan(ctx, engine.CheckResult{}, facts)
			if item.ID == "" {
				continue
			}
			if item.ID == "env_file.create_from_example" && !envCopyApplicable(activeRoot, activeCfg) {
				continue
			}
			items = append(items, item)
		}
	}

	keys := make([]string, 0, len(activeCfg.Commands))
	for key := range activeCfg.Commands {
		keys = append(keys, key)
	}
	sort.Strings(keys)
	for _, key := range keys {
		command := activeCfg.Commands[key]
		preview := engine.CommandPreview{
			Argv:            append([]string(nil), command.Command.Argv...),
			Shell:           command.Command.Shell,
			Script:          command.Command.Script,
			CWD:             command.CWD,
			RequiresNetwork: command.RequiresNetwork,
			Source:          string(execution.SourceRepoConfig),
			Consent:         command.Approval,
		}
		items = append(items, engine.FixPlanItem{
			ID:      "command." + key,
			Risk:    engine.FixRisk(command.Risk),
			Preview: "repo-defined command requires explicit consent and is not run automatically",
			Commands: []engine.CommandPreview{
				preview,
			},
			Manual:   true,
			CanApply: false,
		})
	}

	return engine.FixPlan{Items: items}
}

func envCopyApplicable(root string, cfg config.Config) bool {
	if cfg.Env.ExampleFile == "" || len(cfg.Env.Files) == 0 {
		return false
	}
	return fileExists(filepath.Join(root, cfg.Env.ExampleFile)) && !fileExists(filepath.Join(root, cfg.Env.Files[0]))
}

func fileExists(path string) bool {
	_, err := os.Stat(path)
	return err == nil
}
