package detect

import (
	"context"
	"fmt"
)

type Detector interface {
	ID() string
	Detect(ctx context.Context, workspace Workspace) ([]ProjectFact, error)
}

type DetectionError struct {
	DetectorID string `json:"detector_id"`
	Message    string `json:"message"`
}

type GraphResult struct {
	Facts  Facts            `json:"facts"`
	Errors []DetectionError `json:"errors,omitempty"`
}

type Graph struct {
	detectors []Detector
}

func NewGraph(detectors ...Detector) Graph {
	return Graph{detectors: append([]Detector(nil), detectors...)}
}

func (g Graph) Run(ctx context.Context, workspace Workspace) GraphResult {
	facts := NewFacts()
	errors := []DetectionError{}
	for _, detector := range g.detectors {
		items, err := detector.Detect(ctx, workspace)
		if err != nil {
			errors = append(errors, DetectionError{
				DetectorID: detector.ID(),
				Message:    fmt.Sprintf("%v", err),
			})
			continue
		}
		for _, fact := range items {
			facts.Add(fact)
		}
	}
	return GraphResult{Facts: facts, Errors: errors}
}
