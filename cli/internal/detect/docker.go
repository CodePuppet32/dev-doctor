package detect

import "path/filepath"

func DetectComposeFile(root string) string {
	for _, name := range []string{"docker-compose.yml", "docker-compose.yaml", "compose.yml", "compose.yaml"} {
		if exists(filepath.Join(root, name)) {
			return name
		}
	}
	return ""
}
