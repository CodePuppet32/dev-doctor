package detect

import (
	"os"
	"path/filepath"
	"strings"
)

func DetectNodeVersionFile(root string) string {
	for _, name := range []string{".nvmrc", ".node-version"} {
		data, err := os.ReadFile(filepath.Join(root, name))
		if err == nil {
			return strings.TrimSpace(string(data))
		}
	}
	return ""
}
