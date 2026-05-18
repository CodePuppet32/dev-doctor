package telemetry

import "github.com/devdoctor/devdoctor/cli/internal/engine"

func ScrubEvidence(evidence []engine.Evidence, policy UploadPolicy) []engine.Evidence {
	out := make([]engine.Evidence, 0, len(evidence))
	for _, item := range evidence {
		if Uploadable(item.Sensitivity, policy) {
			out = append(out, item)
		}
	}
	return out
}
