package fixers

import (
	"context"

	"github.com/devdoctor/devdoctor/cli/internal/core/capability"
	"github.com/devdoctor/devdoctor/cli/internal/core/detect"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

type Fixer interface {
	ID() string
	Name() string
	Risk() engine.FixRisk
	Capabilities() []capability.Capability
	Plan(ctx context.Context, failedResult engine.CheckResult, facts detect.Facts) engine.FixPlanItem
	Apply(ctx context.Context, plan engine.FixPlanItem, consent ConsentDecision) engine.FixResult
	Rollback(ctx context.Context, result engine.FixResult) engine.RollbackResult
}

type FuncFixer struct {
	FixerID      string
	FixerName    string
	FixerRisk    engine.FixRisk
	RequiredCaps []capability.Capability
	PlanFunc     func(ctx context.Context, failedResult engine.CheckResult, facts detect.Facts) engine.FixPlanItem
	ApplyFunc    func(ctx context.Context, plan engine.FixPlanItem, consent ConsentDecision) engine.FixResult
	RollbackFunc func(ctx context.Context, result engine.FixResult) engine.RollbackResult
}

func (f FuncFixer) ID() string {
	return f.FixerID
}

func (f FuncFixer) Name() string {
	return f.FixerName
}

func (f FuncFixer) Risk() engine.FixRisk {
	return f.FixerRisk
}

func (f FuncFixer) Capabilities() []capability.Capability {
	return append([]capability.Capability(nil), f.RequiredCaps...)
}

func (f FuncFixer) Plan(ctx context.Context, failedResult engine.CheckResult, facts detect.Facts) engine.FixPlanItem {
	if f.PlanFunc == nil {
		return engine.FixPlanItem{}
	}
	return f.PlanFunc(ctx, failedResult, facts)
}

func (f FuncFixer) Apply(ctx context.Context, plan engine.FixPlanItem, consent ConsentDecision) engine.FixResult {
	if f.ApplyFunc == nil {
		return engine.FixResult{FixerID: f.FixerID, Applied: false, Message: "fixer cannot apply automatically"}
	}
	return f.ApplyFunc(ctx, plan, consent)
}

func (f FuncFixer) Rollback(ctx context.Context, result engine.FixResult) engine.RollbackResult {
	if f.RollbackFunc == nil {
		return engine.RollbackResult{FixerID: f.FixerID, RolledBack: false, Message: "rollback is not available"}
	}
	return f.RollbackFunc(ctx, result)
}
