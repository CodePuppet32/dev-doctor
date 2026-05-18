package common

import (
	"bufio"
	"context"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/core/detect"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
)

type PyProjectInfo struct {
	Present          bool
	Valid            bool
	Error            string
	ProjectName      string
	RequiresPython   string
	DependencyCount  int
	OptionalGroups   []string
	Tools            map[string]bool
	Dependencies     map[string]bool
	UVWorkspace      bool
	WorkspaceMembers []string
}

type VersionExpectation struct {
	Version string
	Source  string
}

func Exists(path string) bool {
	_, err := os.Stat(path)
	return err == nil
}

func ReadTrim(path string) string {
	data, err := os.ReadFile(path)
	if err != nil {
		return ""
	}
	return strings.TrimSpace(string(data))
}

func Fact(providerID string, key string, value any, sensitivity engine.Sensitivity) detect.ProjectFact {
	return detect.ProjectFact{Key: key, Value: value, ProviderID: providerID, Sensitivity: sensitivity}
}

func Evidence(key string, value any, sensitivity engine.Sensitivity) engine.Evidence {
	return engine.Evidence{Key: key, Value: value, Sensitivity: sensitivity}
}

func SeverityFor(cfg config.Config, id string, fallback engine.Severity) engine.Severity {
	for _, check := range cfg.Checks {
		if check.ID == id {
			return engine.Severity(check.Severity)
		}
	}
	return fallback
}

func FindOnPATH(names ...string) (string, bool) {
	for _, name := range names {
		if name == "" {
			continue
		}
		if _, err := exec.LookPath(name); err == nil {
			return name, true
		}
	}
	return "", false
}

func PythonExecutable() (string, bool) {
	return FindOnPATH("python3", "python")
}

func PythonVersion(ctx context.Context) (string, string, bool) {
	executable, ok := PythonExecutable()
	if !ok {
		return "", "", false
	}
	timeoutCtx, cancel := context.WithTimeout(ctx, 2*time.Second)
	defer cancel()
	cmd := exec.CommandContext(timeoutCtx, executable, "--version")
	output, err := cmd.CombinedOutput()
	if err != nil {
		return executable, "", false
	}
	return executable, ParsePythonVersion(string(output)), true
}

func ParsePythonVersion(text string) string {
	re := regexp.MustCompile(`(?i)python\s+([0-9]+(?:\.[0-9]+){1,2})`)
	if match := re.FindStringSubmatch(text); len(match) == 2 {
		return match[1]
	}
	re = regexp.MustCompile(`([0-9]+(?:\.[0-9]+){1,2})`)
	if match := re.FindStringSubmatch(text); len(match) == 2 {
		return match[1]
	}
	return ""
}

func ExpectedPythonVersion(root string, cfg config.Config) VersionExpectation {
	if cfg.Runtime.Python.Version != "" {
		return VersionExpectation{Version: cfg.Runtime.Python.Version, Source: "config"}
	}
	if value := ReadTrim(filepath.Join(root, ".python-version")); value != "" {
		return VersionExpectation{Version: value, Source: "python_version_file"}
	}
	if info := ParsePyProject(root); info.RequiresPython != "" {
		return VersionExpectation{Version: info.RequiresPython, Source: "pyproject_requires_python"}
	}
	if value := ReadTrim(filepath.Join(root, "runtime.txt")); value != "" {
		return VersionExpectation{Version: strings.TrimPrefix(value, "python-"), Source: "runtime_txt"}
	}
	if value := ToolVersionsPython(root); value != "" {
		return VersionExpectation{Version: value, Source: "tool_versions"}
	}
	if value := MisePython(root); value != "" {
		return VersionExpectation{Version: value, Source: "mise_toml"}
	}
	return VersionExpectation{}
}

func ToolVersionsPython(root string) string {
	for _, line := range strings.Split(ReadTrim(filepath.Join(root, ".tool-versions")), "\n") {
		fields := strings.Fields(line)
		if len(fields) >= 2 && (fields[0] == "python" || fields[0] == "python3") {
			return fields[1]
		}
	}
	return ""
}

func MisePython(root string) string {
	section := ""
	for _, raw := range strings.Split(ReadTrim(filepath.Join(root, "mise.toml")), "\n") {
		line := strings.TrimSpace(stripComment(raw))
		if line == "" {
			continue
		}
		if strings.HasPrefix(line, "[") && strings.HasSuffix(line, "]") {
			section = strings.Trim(line, "[] ")
			continue
		}
		if strings.HasPrefix(line, "python") && strings.Contains(line, "=") {
			_, value, _ := strings.Cut(line, "=")
			return cleanTomlString(value)
		}
		if section == "tools" {
			if value, ok := tomlStringValue(line, "python"); ok {
				return value
			}
		}
	}
	return ""
}

func VersionSatisfies(found string, expected string) bool {
	expected = strings.TrimSpace(expected)
	if expected == "" || found == "" {
		return true
	}
	expected = strings.TrimPrefix(expected, "python-")
	foundParts, ok := parseVersionParts(found)
	if !ok {
		return false
	}
	for _, constraint := range strings.Split(expected, ",") {
		constraint = strings.TrimSpace(constraint)
		if constraint == "" || constraint == "*" {
			continue
		}
		operator := "=="
		for _, candidate := range []string{">=", "<=", "==", "!=", ">", "<", "~="} {
			if strings.HasPrefix(constraint, candidate) {
				operator = candidate
				constraint = strings.TrimSpace(strings.TrimPrefix(constraint, candidate))
				break
			}
		}
		if strings.HasSuffix(constraint, ".x") || strings.HasSuffix(constraint, ".*") {
			prefix := strings.TrimSuffix(strings.TrimSuffix(constraint, ".x"), ".*")
			if operator == "!=" {
				if strings.HasPrefix(found, prefix+".") || found == prefix {
					return false
				}
				continue
			}
			if !strings.HasPrefix(found, prefix+".") && found != prefix {
				return false
			}
			continue
		}
		expectedParts, ok := parseVersionParts(constraint)
		if !ok {
			return strings.HasPrefix(found, constraint)
		}
		compare := compareVersion(foundParts, expectedParts)
		switch operator {
		case ">=":
			if compare < 0 {
				return false
			}
		case "<=":
			if compare > 0 {
				return false
			}
		case ">":
			if compare <= 0 {
				return false
			}
		case "<":
			if compare >= 0 {
				return false
			}
		case "!=":
			if compare == 0 {
				return false
			}
		case "~=":
			if compare < 0 || foundParts[0] != expectedParts[0] || foundParts[1] != expectedParts[1] {
				return false
			}
		default:
			if compare != 0 && !strings.HasPrefix(found, constraint+".") {
				return false
			}
		}
	}
	return true
}

func parseVersionParts(value string) ([3]int, bool) {
	var out [3]int
	value = strings.TrimSpace(strings.TrimPrefix(value, "v"))
	pieces := strings.Split(value, ".")
	if len(pieces) < 2 {
		return out, false
	}
	for i := 0; i < len(out) && i < len(pieces); i++ {
		digits := regexp.MustCompile(`^[0-9]+`).FindString(pieces[i])
		if digits == "" {
			return out, false
		}
		parsed, err := strconv.Atoi(digits)
		if err != nil {
			return out, false
		}
		out[i] = parsed
	}
	return out, true
}

func compareVersion(left [3]int, right [3]int) int {
	for i := range left {
		if left[i] < right[i] {
			return -1
		}
		if left[i] > right[i] {
			return 1
		}
	}
	return 0
}

func ParsePyProject(root string) PyProjectInfo {
	path := filepath.Join(root, "pyproject.toml")
	data, err := os.ReadFile(path)
	if os.IsNotExist(err) {
		return PyProjectInfo{Present: false, Valid: false, Tools: map[string]bool{}, Dependencies: map[string]bool{}}
	}
	if err != nil {
		return PyProjectInfo{Present: true, Valid: false, Error: err.Error(), Tools: map[string]bool{}, Dependencies: map[string]bool{}}
	}
	info := PyProjectInfo{Present: true, Valid: true, Tools: map[string]bool{}, Dependencies: map[string]bool{}}
	section := ""
	arrayKey := ""
	arrayValue := ""
	scanner := bufio.NewScanner(strings.NewReader(string(data)))
	lineNumber := 0
	for scanner.Scan() {
		lineNumber++
		line := strings.TrimSpace(stripComment(scanner.Text()))
		if line == "" {
			continue
		}
		if arrayKey != "" {
			arrayValue += "\n" + line
			if strings.Contains(line, "]") {
				applyArrayValue(&info, section, arrayKey, arrayValue)
				arrayKey = ""
				arrayValue = ""
			}
			continue
		}
		if strings.HasPrefix(line, "[") {
			if !strings.HasSuffix(line, "]") || strings.Trim(line, "[] ") == "" {
				info.Valid = false
				info.Error = fmt.Sprintf("invalid section header on line %d", lineNumber)
				return info
			}
			section = strings.Trim(line, "[] ")
			markToolSection(&info, section)
			continue
		}
		if !strings.Contains(line, "=") {
			info.Valid = false
			info.Error = fmt.Sprintf("invalid key/value on line %d", lineNumber)
			return info
		}
		key, value, _ := strings.Cut(line, "=")
		key = strings.TrimSpace(strings.Trim(key, `"'`))
		value = strings.TrimSpace(value)
		if strings.Contains(value, "[") && !strings.Contains(value, "]") {
			arrayKey = key
			arrayValue = value
			continue
		}
		applyScalarValue(&info, section, key, value)
	}
	if scanner.Err() != nil {
		info.Valid = false
		info.Error = scanner.Err().Error()
	}
	if arrayKey != "" {
		info.Valid = false
		info.Error = "unterminated array"
	}
	return info
}

func applyScalarValue(info *PyProjectInfo, section string, key string, value string) {
	switch section {
	case "project":
		switch key {
		case "name":
			info.ProjectName = cleanTomlString(value)
		case "requires-python":
			info.RequiresPython = cleanTomlString(value)
		case "dependencies":
			applyArrayValue(info, section, key, value)
		}
	case "project.optional-dependencies", "dependency-groups":
		if key != "" {
			info.OptionalGroups = appendUnique(info.OptionalGroups, key)
			applyArrayValue(info, section, key, value)
		}
	case "tool.poetry.dependencies", "tool.poetry.group.dev.dependencies":
		if key != "" && key != "python" {
			info.DependencyCount++
			info.Dependencies[strings.ToLower(key)] = true
		}
	case "tool.uv.workspace":
		if key == "members" {
			info.UVWorkspace = true
			info.WorkspaceMembers = append(info.WorkspaceMembers, quotedItems(value)...)
		}
	}
}

func applyArrayValue(info *PyProjectInfo, section string, key string, value string) {
	items := quotedItems(value)
	if section == "project" && key == "dependencies" {
		info.DependencyCount += len(items)
		for _, item := range items {
			if name := dependencyName(item); name != "" {
				info.Dependencies[name] = true
			}
		}
	}
	if section == "project.optional-dependencies" || section == "dependency-groups" {
		info.DependencyCount += len(items)
		for _, item := range items {
			if name := dependencyName(item); name != "" {
				info.Dependencies[name] = true
			}
		}
	}
	if section == "tool.uv.workspace" && key == "members" {
		info.UVWorkspace = true
		info.WorkspaceMembers = append(info.WorkspaceMembers, items...)
	}
}

func markToolSection(info *PyProjectInfo, section string) {
	if strings.HasPrefix(section, "tool.ruff") {
		info.Tools["ruff"] = true
	}
	if strings.HasPrefix(section, "tool.pytest") {
		info.Tools["pytest"] = true
	}
	if strings.HasPrefix(section, "tool.mypy") {
		info.Tools["mypy"] = true
	}
	if strings.HasPrefix(section, "tool.pyright") {
		info.Tools["pyright"] = true
	}
	if strings.HasPrefix(section, "tool.basedpyright") {
		info.Tools["basedpyright"] = true
	}
	if strings.HasPrefix(section, "tool.coverage") {
		info.Tools["coverage"] = true
	}
	if strings.HasPrefix(section, "tool.uv") {
		info.Tools["uv"] = true
	}
	if strings.HasPrefix(section, "tool.poetry") {
		info.Tools["poetry"] = true
	}
}

func HasDependency(root string, name string) bool {
	needle := strings.ToLower(name)
	info := ParsePyProject(root)
	if info.Dependencies[needle] {
		return true
	}
	for _, rel := range []string{"requirements.txt", "requirements-dev.txt", "requirements.in", "requirements-dev.in"} {
		data, err := os.ReadFile(filepath.Join(root, rel))
		if err != nil {
			continue
		}
		for _, raw := range strings.Split(string(data), "\n") {
			if dependencyName(raw) == needle {
				return true
			}
		}
	}
	return false
}

func DependencyCountFromRequirements(root string) int {
	count := 0
	for _, rel := range []string{"requirements.txt", "requirements-dev.txt", "requirements.in", "requirements-dev.in"} {
		data, err := os.ReadFile(filepath.Join(root, rel))
		if err != nil {
			continue
		}
		for _, raw := range strings.Split(string(data), "\n") {
			if dependencyName(raw) != "" {
				count++
			}
		}
	}
	return count
}

func DetectPackageManager(root string, cfg config.Config) string {
	if cfg.Python.PackageManager.Preferred != "" && cfg.Python.PackageManager.Preferred != "auto" {
		return cfg.Python.PackageManager.Preferred
	}
	switch {
	case Exists(filepath.Join(root, "uv.lock")):
		return "uv"
	case Exists(filepath.Join(root, "poetry.lock")):
		return "poetry"
	case Exists(filepath.Join(root, "pdm.lock")):
		return "pdm"
	case Exists(filepath.Join(root, "requirements.in")) || Exists(filepath.Join(root, "requirements-dev.in")):
		return "pip_tools"
	case Exists(filepath.Join(root, "requirements.txt")) || Exists(filepath.Join(root, "requirements-dev.txt")):
		return "pip"
	case Exists(filepath.Join(root, "environment.yml")) || Exists(filepath.Join(root, "environment.yaml")):
		return "conda"
	default:
		info := ParsePyProject(root)
		switch {
		case info.Tools["uv"] || info.UVWorkspace:
			return "uv"
		case info.Tools["poetry"]:
			return "poetry"
		default:
			text := ReadTrim(filepath.Join(root, "pyproject.toml"))
			if strings.Contains(text, "[tool.pdm]") {
				return "pdm"
			}
			if strings.Contains(text, "hatchling") || strings.Contains(text, "[tool.hatch") {
				return "hatch"
			}
			return ""
		}
	}
}

func PackageManagerCommandAvailable(manager string) bool {
	switch manager {
	case "uv":
		_, ok := FindOnPATH("uv")
		return ok
	case "poetry":
		_, ok := FindOnPATH("poetry")
		return ok
	case "pip", "pip_tools":
		if _, ok := FindOnPATH("pip", "pip3"); ok {
			return true
		}
		_, ok := PythonExecutable()
		return ok
	case "conda":
		_, ok := FindOnPATH("conda")
		return ok
	case "mamba":
		_, ok := FindOnPATH("mamba")
		return ok
	case "pdm":
		_, ok := FindOnPATH("pdm")
		return ok
	case "hatch":
		_, ok := FindOnPATH("hatch")
		return ok
	default:
		return false
	}
}

func LockfilePresent(root string, manager string) bool {
	switch manager {
	case "uv":
		return Exists(filepath.Join(root, "uv.lock"))
	case "poetry":
		return Exists(filepath.Join(root, "poetry.lock"))
	case "pip", "pip_tools":
		return Exists(filepath.Join(root, "requirements.txt")) || Exists(filepath.Join(root, "requirements-dev.txt"))
	case "conda", "mamba":
		return Exists(filepath.Join(root, "environment.yml")) || Exists(filepath.Join(root, "environment.yaml"))
	default:
		return Exists(filepath.Join(root, "uv.lock")) ||
			Exists(filepath.Join(root, "poetry.lock")) ||
			Exists(filepath.Join(root, "requirements.txt")) ||
			Exists(filepath.Join(root, "requirements-dev.txt")) ||
			Exists(filepath.Join(root, "environment.yml")) ||
			Exists(filepath.Join(root, "environment.yaml"))
	}
}

func ProjectDetected(root string) bool {
	return Exists(filepath.Join(root, "pyproject.toml")) ||
		Exists(filepath.Join(root, "requirements.txt")) ||
		Exists(filepath.Join(root, "requirements-dev.txt")) ||
		Exists(filepath.Join(root, "requirements.in")) ||
		Exists(filepath.Join(root, "requirements-dev.in")) ||
		Exists(filepath.Join(root, "setup.py")) ||
		Exists(filepath.Join(root, "setup.cfg")) ||
		Exists(filepath.Join(root, "tox.ini")) ||
		Exists(filepath.Join(root, "noxfile.py")) ||
		Exists(filepath.Join(root, "uv.lock")) ||
		Exists(filepath.Join(root, "poetry.lock")) ||
		Exists(filepath.Join(root, "manage.py"))
}

func ListPyProjects(root string) []string {
	out := []string{}
	_ = filepath.WalkDir(root, func(path string, entry os.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		if entry.IsDir() && entry.Name() != "." {
			switch entry.Name() {
			case ".git", "node_modules", ".venv", "venv", "__pycache__", ".mypy_cache", ".pytest_cache", ".ruff_cache":
				return filepath.SkipDir
			}
		}
		if !entry.IsDir() && entry.Name() == "pyproject.toml" {
			if rel, err := filepath.Rel(root, path); err == nil {
				out = append(out, filepath.ToSlash(rel))
			}
		}
		return nil
	})
	return out
}

func VenvPath(cfg config.Config) string {
	if cfg.Python.Environment.Path != "" {
		return cfg.Python.Environment.Path
	}
	return ".venv"
}

func ActiveVenvMatches(root string, expectedRel string) bool {
	active := os.Getenv("VIRTUAL_ENV")
	if active == "" {
		return false
	}
	expectedAbs, err := filepath.Abs(filepath.Join(root, expectedRel))
	if err != nil {
		return false
	}
	activeAbs, err := filepath.Abs(active)
	if err != nil {
		return false
	}
	return filepath.Clean(activeAbs) == filepath.Clean(expectedAbs)
}

func GitignoreHas(root string, value string) bool {
	data, err := os.ReadFile(filepath.Join(root, ".gitignore"))
	if err != nil {
		return false
	}
	value = strings.Trim(value, "/")
	for _, raw := range strings.Split(string(data), "\n") {
		line := strings.Trim(strings.TrimSpace(strings.SplitN(raw, "#", 2)[0]), "/")
		if line == value {
			return true
		}
	}
	return false
}

func DevContainerPresent(root string) bool {
	return Exists(filepath.Join(root, ".devcontainer", "devcontainer.json")) ||
		Exists(filepath.Join(root, ".devcontainer.json"))
}

func quotedItems(value string) []string {
	re := regexp.MustCompile(`"([^"]+)"|'([^']+)'`)
	matches := re.FindAllStringSubmatch(value, -1)
	out := make([]string, 0, len(matches))
	for _, match := range matches {
		if match[1] != "" {
			out = append(out, match[1])
		} else if match[2] != "" {
			out = append(out, match[2])
		}
	}
	return out
}

func dependencyName(value string) string {
	value = strings.TrimSpace(stripComment(value))
	value = strings.Trim(value, `"',`)
	if value == "" || strings.HasPrefix(value, "-") {
		return ""
	}
	lower := strings.ToLower(value)
	for _, separator := range []string{"[", "==", ">=", "<=", "~=", "!=", ">", "<", ";", " "} {
		if before, _, ok := strings.Cut(lower, separator); ok {
			lower = before
		}
	}
	lower = strings.Trim(lower, `"',`)
	if lower == "" || strings.Contains(lower, "/") {
		return ""
	}
	return lower
}

func cleanTomlString(value string) string {
	return strings.Trim(strings.TrimSpace(value), "\"'")
}

func tomlStringValue(line string, key string) (string, bool) {
	before, after, ok := strings.Cut(line, "=")
	if !ok || strings.TrimSpace(strings.Trim(before, `"'`)) != key {
		return "", false
	}
	return cleanTomlString(after), true
}

func stripComment(line string) string {
	inSingle := false
	inDouble := false
	for index, char := range line {
		switch char {
		case '\'':
			if !inDouble {
				inSingle = !inSingle
			}
		case '"':
			if !inSingle {
				inDouble = !inDouble
			}
		case '#':
			if !inSingle && !inDouble {
				return line[:index]
			}
		}
	}
	return line
}

func appendUnique(values []string, value string) []string {
	for _, existing := range values {
		if existing == value {
			return values
		}
	}
	return append(values, value)
}
