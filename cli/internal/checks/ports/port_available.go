package ports

import (
	"fmt"
	"net"
	"sort"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

func Available(services map[string]config.ServiceConfig, severity engine.Severity) engine.CheckResult {
	ports := servicePorts(services)
	if len(ports) == 0 {
		return engine.CheckResult{
			ID:       "ports.available",
			Category: "ports",
			Status:   engine.StatusNotApplicable,
			Severity: engine.SeverityInfo,
			Message:  "no service ports are configured",
		}
	}
	blocked := []int{}
	for _, port := range ports {
		listener, err := net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", port))
		if err != nil {
			blocked = append(blocked, port)
			continue
		}
		_ = listener.Close()
	}
	if len(blocked) == 0 {
		return engine.CheckResult{
			ID:       "ports.available",
			Category: "ports",
			Status:   engine.StatusPass,
			Severity: severity,
			Message:  "configured service ports are available",
		}
	}
	evidence := make([]engine.Evidence, 0, len(blocked))
	for _, port := range blocked {
		evidence = append(evidence, engine.Evidence{
			Key:         "port",
			Value:       port,
			Sensitivity: engine.SensitivityLocalMachineMetadata,
		})
	}
	return engine.CheckResult{
		ID:       "ports.available",
		Category: "ports",
		Status:   engine.StatusFail,
		Severity: severity,
		Message:  "one or more configured service ports are already in use",
		Evidence: evidence,
	}
}

func servicePorts(services map[string]config.ServiceConfig) []int {
	seen := map[int]struct{}{}
	for _, service := range services {
		if service.Port > 0 {
			seen[service.Port] = struct{}{}
		}
	}
	out := make([]int, 0, len(seen))
	for port := range seen {
		out = append(out, port)
	}
	sort.Ints(out)
	return out
}
