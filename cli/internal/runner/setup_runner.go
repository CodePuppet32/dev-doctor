package runner

import (
	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

type SetupPlan struct {
	CheckRun       engine.RunResult `json:"check_run"`
	FixPlan        engine.FixPlan   `json:"fix_plan"`
	ManualStepNote string           `json:"manual_step_note"`
}

func BuildSetupPlan(root string, cfg config.Config, options CheckOptions) SetupPlan {
	return SetupPlan{
		CheckRun:       RunChecks(root, cfg, options),
		FixPlan:        BuildFixPlanForProfile(root, cfg, options.Profile),
		ManualStepNote: "repo commands, network installs, service starts, and destructive actions require explicit consent",
	}
}
