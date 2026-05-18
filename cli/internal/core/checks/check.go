package checks

import (
	"context"

	"github.com/devdoctor/devdoctor/cli/internal/core/capability"
	"github.com/devdoctor/devdoctor/cli/internal/core/detect"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

type Runtime interface {
	Root() string
}

type Check interface {
	ID() string
	Name() string
	Category() string
	Severity() engine.Severity
	Capabilities() []capability.Capability
	Run(ctx context.Context, runtime Runtime, facts detect.Facts) engine.CheckResult
}

type FuncCheck struct {
	CheckID       string
	CheckName     string
	CheckCategory string
	CheckSeverity engine.Severity
	RequiredCaps  []capability.Capability
	RunFunc       func(ctx context.Context, runtime Runtime, facts detect.Facts) engine.CheckResult
}

func (c FuncCheck) ID() string {
	return c.CheckID
}

func (c FuncCheck) Name() string {
	return c.CheckName
}

func (c FuncCheck) Category() string {
	return c.CheckCategory
}

func (c FuncCheck) Severity() engine.Severity {
	return c.CheckSeverity
}

func (c FuncCheck) Capabilities() []capability.Capability {
	return append([]capability.Capability(nil), c.RequiredCaps...)
}

func (c FuncCheck) Run(ctx context.Context, runtime Runtime, facts detect.Facts) engine.CheckResult {
	if c.RunFunc == nil {
		return engine.CheckResult{
			ID:       c.CheckID,
			Category: c.CheckCategory,
			Status:   engine.StatusError,
			Severity: c.CheckSeverity,
			Message:  "check has no implementation",
		}
	}
	return c.RunFunc(ctx, runtime, facts)
}
