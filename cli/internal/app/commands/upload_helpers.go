package commands

import (
	"context"
	"fmt"
	"io"
	"time"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
	"github.com/devdoctor/devdoctor/cli/internal/upload"
)

func attemptUpload(
	errWriter io.Writer,
	root string,
	cfg config.Config,
	result engine.RunResult,
	plan *engine.FixPlan,
	profile string,
	runType string,
	started time.Time,
	ended time.Time,
	explicitUpload bool,
	noUpload bool,
) upload.Outcome {
	settings := upload.ResolveSettings(cfg, explicitUpload, noUpload)
	if !settings.Enabled {
		fmt.Fprintf(errWriter, "Upload skipped: %s\n", settings.SkipReason)
		return upload.Outcome{SkippedReason: settings.SkipReason}
	}
	payload := upload.BuildPayload(settings, upload.BuildOptions{
		Root:      root,
		Config:    cfg,
		Result:    result,
		FixPlan:   plan,
		Profile:   profile,
		RunType:   runType,
		StartedAt: started,
		EndedAt:   ended,
	})
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	outcome := upload.UploadCheckRun(ctx, settings, payload)
	if outcome.Uploaded {
		fmt.Fprintf(
			errWriter,
			"Upload complete: project %s, run %s\nDashboard: %s\n",
			settings.ProjectSlug,
			payload.RunID,
			outcome.DashboardURL,
		)
		return outcome
	}
	if outcome.Err != nil {
		fmt.Fprintf(
			errWriter,
			"Upload failed: %s\nLocal checks completed; fix auth or project token settings and retry upload.\n",
			outcome.Err.Error(),
		)
	}
	return outcome
}
