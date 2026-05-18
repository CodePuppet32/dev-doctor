package telemetry

import "github.com/devdoctor/devdoctor/cli/internal/engine"

func MarkUploadability(evidence []engine.Evidence) []engine.Evidence {
	out := make([]engine.Evidence, 0, len(evidence))
	for _, item := range evidence {
		item.UploadableByDefault = UploadableByDefault(item.Sensitivity)
		out = append(out, item)
	}
	return out
}
