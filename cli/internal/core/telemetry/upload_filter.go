package telemetry

import (
	"fmt"
	"os"
	"regexp"
	"strings"

	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

type Policy struct {
	AllowSensitiveKeyNames    bool
	AllowRawOutput            bool
	AllowLocalMachineMetadata bool
}

var (
	sensitiveKeyPattern = regexp.MustCompile(`(?i)(^|[_\-.])(secret|token|password|passwd|credential|private[_\-.]?key|database[_\-.]?url|redis[_\-.]?url|dsn|api[_\-.]?key)($|[_\-.])`)
	dsnPattern          = regexp.MustCompile(`(?i)\b(postgres(?:ql)?|mysql|redis|mongodb(?:\+srv)?|amqp|kafka)://[^@\s]+@`)
	tokenPattern        = regexp.MustCompile(`\b(?:ghp|gho|ghu|ghs|glpat|sk|xox[baprs])-[-A-Za-z0-9_]{12,}\b`)
)

func ValidateEvidenceForUpload(evidence []engine.Evidence, policy Policy) error {
	for _, item := range evidence {
		switch item.Sensitivity {
		case engine.SensitivitySecretValue, engine.SensitivityBlocked:
			return fmt.Errorf("evidence %q uses forbidden sensitivity %q", item.Key, item.Sensitivity)
		case engine.SensitivityRawOutput:
			if !policy.AllowRawOutput {
				return fmt.Errorf("evidence %q uses raw_output without policy approval", item.Key)
			}
		case engine.SensitivitySensitiveKeyName:
			if !policy.AllowSensitiveKeyNames {
				return fmt.Errorf("evidence %q uses sensitive_key_name without policy approval", item.Key)
			}
		case engine.SensitivityLocalMachineMetadata:
			if !policy.AllowLocalMachineMetadata {
				return fmt.Errorf("evidence %q uses local_machine_metadata without policy approval", item.Key)
			}
		}
		if containsForbiddenValue(item.Key, item.Value) {
			return fmt.Errorf("evidence %q contains a forbidden secret-like value", item.Key)
		}
	}
	return nil
}

func FilterUploadable(evidence []engine.Evidence, policy Policy) []engine.Evidence {
	out := make([]engine.Evidence, 0, len(evidence))
	for _, item := range evidence {
		if ValidateEvidenceForUpload([]engine.Evidence{item}, policy) == nil {
			out = append(out, item)
		}
	}
	return out
}

func RedactEvidenceValue(value any) any {
	text, ok := value.(string)
	if !ok {
		return value
	}
	home, err := os.UserHomeDir()
	if err == nil && home != "" {
		text = strings.ReplaceAll(text, home, "<home>")
	}
	return text
}

func containsForbiddenValue(key string, value any) bool {
	text, ok := value.(string)
	if !ok {
		return false
	}
	if strings.TrimSpace(text) == "" {
		return false
	}
	if sensitiveKeyPattern.MatchString(key) {
		return true
	}
	return dsnPattern.MatchString(text) || tokenPattern.MatchString(text)
}
