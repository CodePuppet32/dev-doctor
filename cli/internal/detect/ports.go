package detect

import (
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
)

var composePortPattern = regexp.MustCompile(`["']?([0-9]{2,5}):[0-9]{2,5}["']?`)

func DetectPorts(root, composeFile string) []int {
	if composeFile == "" {
		return nil
	}
	data, err := os.ReadFile(filepath.Join(root, composeFile))
	if err != nil {
		return nil
	}
	seen := map[int]struct{}{}
	for _, match := range composePortPattern.FindAllStringSubmatch(string(data), -1) {
		port, err := strconv.Atoi(match[1])
		if err == nil && port > 0 && port <= 65535 {
			seen[port] = struct{}{}
		}
	}
	out := make([]int, 0, len(seen))
	for port := range seen {
		out = append(out, port)
	}
	sort.Ints(out)
	return out
}
