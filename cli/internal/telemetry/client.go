package telemetry

import "github.com/devdoctor/devdoctor/cli/internal/engine"

type Client interface {
	UploadCheckRun(run engine.RunResult) error
}

type DisabledClient struct{}

func (DisabledClient) UploadCheckRun(engine.RunResult) error {
	return nil
}
