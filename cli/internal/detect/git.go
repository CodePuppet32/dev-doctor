package detect

import "path/filepath"

func HasGitDir(root string) bool {
	return exists(filepath.Join(root, ".git"))
}
