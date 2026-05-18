package telemetry

import "github.com/devdoctor/devdoctor/cli/internal/engine"

type OfflineQueue struct {
	items []engine.RunResult
}

func (q *OfflineQueue) Enqueue(run engine.RunResult) {
	q.items = append(q.items, run)
}

func (q OfflineQueue) Len() int {
	return len(q.items)
}
