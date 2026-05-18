package output

import (
	"fmt"
	"io"
	"strings"

	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

func CheckRun(w io.Writer, result engine.RunResult) {
	fmt.Fprintf(w, "DevDoctor Report - %s\n\n", result.Project)
	for _, group := range groupedChecks(result.Results) {
		fmt.Fprintf(w, "%s\n", group.label)
		for _, check := range group.results {
			fmt.Fprintf(w, "  %-14s %-34s %s\n", strings.ToUpper(string(check.Status)), check.ID, check.Message)
			for _, evidence := range check.Evidence {
				if evidence.Sensitivity == engine.SensitivitySecretValue ||
					evidence.Sensitivity == engine.SensitivityRawOutput ||
					evidence.Sensitivity == engine.SensitivityBlocked {
					continue
				}
				fmt.Fprintf(w, "    - %s: %v (%s)\n", evidence.Key, evidence.Value, evidence.Sensitivity)
			}
			if check.SuggestedFixID != "" {
				fmt.Fprintf(w, "    Next action: safe fix available via %s when consent policy allows it\n", check.SuggestedFixID)
			} else if check.Status == engine.StatusFail || check.Status == engine.StatusError {
				fmt.Fprintln(w, "    Next action: manual step required")
			}
		}
		fmt.Fprintln(w)
	}
	warnings := warningCount(result.Results)
	fmt.Fprintf(w, "Summary: passed=%d failed=%d warnings=%d skipped=%d errors=%d not_applicable=%d duration=n/a\n",
		result.Summary.Pass,
		result.Summary.Fail,
		warnings,
		result.Summary.Skip,
		result.Summary.Error,
		result.Summary.NotApplicable,
	)
}

type checkGroup struct {
	label   string
	results []engine.CheckResult
}

func groupedChecks(results []engine.CheckResult) []checkGroup {
	order := []string{"runtime", "package_manager", "environment", "services", "database", "quality", "framework", "migrations", "other"}
	labels := map[string]string{
		"runtime":         "Runtime",
		"package_manager": "Package manager",
		"environment":     "Environment",
		"services":        "Services",
		"database":        "Database",
		"quality":         "Quality",
		"framework":       "Framework",
		"migrations":      "Migrations",
		"other":           "Other",
	}
	groups := map[string][]engine.CheckResult{}
	for _, check := range results {
		key := groupKey(check)
		groups[key] = append(groups[key], check)
	}
	out := []checkGroup{}
	for _, key := range order {
		if len(groups[key]) == 0 {
			continue
		}
		out = append(out, checkGroup{label: labels[key], results: groups[key]})
	}
	return out
}

func groupKey(check engine.CheckResult) string {
	switch {
	case strings.HasPrefix(check.ID, "node.") || strings.HasPrefix(check.ID, "python.runtime") || strings.HasPrefix(check.ID, "python.version"):
		return "runtime"
	case strings.Contains(check.ID, "package_manager") || strings.HasPrefix(check.ID, "python.lockfile") || strings.HasPrefix(check.ID, "python.dependencies"):
		return "package_manager"
	case strings.HasPrefix(check.ID, "env.") || strings.HasPrefix(check.ID, "python.venv") || strings.HasPrefix(check.ID, "devcontainer."):
		return "environment"
	case strings.HasPrefix(check.ID, "docker.") || strings.HasPrefix(check.ID, "docker_compose.") || strings.HasPrefix(check.ID, "ports."):
		return "services"
	case strings.HasPrefix(check.ID, "postgres.") || strings.HasPrefix(check.ID, "redis."):
		return "database"
	case strings.Contains(check.ID, "ruff") || strings.Contains(check.ID, "pytest") || strings.Contains(check.ID, "typecheck") || strings.Contains(check.ID, "precommit") || strings.Contains(check.ID, "tooling"):
		return "quality"
	case strings.Contains(check.ID, "django") || strings.Contains(check.ID, "fastapi") || strings.Contains(check.ID, "flask"):
		return "framework"
	case strings.Contains(check.ID, "migration") || strings.Contains(check.ID, "alembic"):
		return "migrations"
	default:
		return "other"
	}
}

func warningCount(results []engine.CheckResult) int {
	count := 0
	for _, check := range results {
		if check.Severity == engine.SeverityWarning && (check.Status == engine.StatusFail || check.Status == engine.StatusError) {
			count++
		}
	}
	return count
}

func FixPlan(w io.Writer, plan engine.FixPlan) {
	if len(plan.Items) == 0 {
		fmt.Fprintln(w, "No fixes are currently available.")
		return
	}
	fmt.Fprintln(w, "Fix plan:")
	for _, item := range plan.Items {
		fmt.Fprintf(w, "- %s\n", item.ID)
		fmt.Fprintf(w, "  Risk: %s\n", item.Risk)
		fmt.Fprintf(w, "  Preview: %s\n", item.Preview)
		if item.Manual {
			fmt.Fprintln(w, "  Manual: true")
		}
		for _, command := range item.Commands {
			if len(command.Argv) > 0 {
				fmt.Fprintf(w, "  Command argv: %s\n", strings.Join(command.Argv, " "))
			}
			if command.RequiresNetwork {
				fmt.Fprintln(w, "  Network: required")
			}
		}
	}
}
