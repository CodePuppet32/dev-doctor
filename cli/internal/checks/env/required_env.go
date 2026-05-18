package env

import (
	"bufio"
	"os"
	"path/filepath"
	"sort"
	"strings"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

func Required(root string, cfg config.EnvConfig, severity engine.Severity) engine.CheckResult {
	if len(cfg.Required) == 0 {
		return engine.CheckResult{
			ID:       "env.required",
			Category: "env",
			Status:   engine.StatusPass,
			Severity: severity,
			Message:  "no required env keys are configured",
		}
	}
	present := map[string]struct{}{}
	for _, file := range cfg.Files {
		keys, _ := envKeys(filepath.Join(root, file))
		for _, key := range keys {
			present[key] = struct{}{}
		}
	}
	missing := []string{}
	for _, key := range cfg.Required {
		if _, ok := present[key]; !ok {
			missing = append(missing, key)
		}
	}
	sort.Strings(missing)
	if len(missing) == 0 {
		return engine.CheckResult{
			ID:       "env.required",
			Category: "env",
			Status:   engine.StatusPass,
			Severity: severity,
			Message:  "required env keys are present",
		}
	}
	evidence := make([]engine.Evidence, 0, len(missing))
	for _, key := range missing {
		evidence = append(evidence, engine.Evidence{
			Key:         "missing_key",
			Value:       key,
			Sensitivity: engine.SensitivitySensitiveKeyName,
		})
	}
	return engine.CheckResult{
		ID:             "env.required",
		Category:       "env",
		Status:         engine.StatusFail,
		Severity:       severity,
		Message:        "required env keys are missing",
		Evidence:       evidence,
		SuggestedFixID: "env_file.create_from_example",
	}
}

func envKeys(path string) ([]string, error) {
	file, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer file.Close()
	keys := []string{}
	scanner := bufio.NewScanner(file)
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" || strings.HasPrefix(line, "#") || !strings.Contains(line, "=") {
			continue
		}
		keys = append(keys, strings.TrimSpace(strings.SplitN(line, "=", 2)[0]))
	}
	return keys, scanner.Err()
}
