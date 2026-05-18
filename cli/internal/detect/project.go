package detect

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"

	"github.com/devdoctor/devdoctor/cli/internal/config"
)

type packageJSON struct {
	Name    string            `json:"name"`
	Engines map[string]string `json:"engines"`
}

func Project(root string) (config.DetectedProject, error) {
	pkgPath := filepath.Join(root, "package.json")
	pkg, hasPackageJSON, err := readPackageJSON(pkgPath)
	if err != nil {
		return config.DetectedProject{}, err
	}

	name := filepath.Base(root)
	nodeVersion := ""
	if hasPackageJSON {
		if pkg.Name != "" {
			name = pkg.Name
		}
		nodeVersion = pkg.Engines["node"]
	}
	if fileVersion := DetectNodeVersionFile(root); fileVersion != "" {
		nodeVersion = fileVersion
	}

	composeFile := DetectComposeFile(root)
	envExample := DetectEnvExample(root)
	envKeys := []string{}
	if envExample != "" {
		envKeys, err = RequiredEnvKeys(filepath.Join(root, envExample))
		if err != nil {
			return config.DetectedProject{}, err
		}
	}

	return config.DetectedProject{
		Name:            name,
		HasPackageJSON:  hasPackageJSON,
		PackageManager:  DetectPackageManager(root),
		ComposeFile:     composeFile,
		EnvExampleFile:  envExample,
		RequiredEnvKeys: envKeys,
		NodeVersion:     nodeVersion,
		ServicePorts:    DetectPorts(root, composeFile),
		Python:          DetectPython(root),
	}, nil
}

func DetectPython(root string) config.DetectedPythonProject {
	project := config.DetectedPythonProject{
		HasPyProject:       exists(filepath.Join(root, "pyproject.toml")),
		HasUVLock:          exists(filepath.Join(root, "uv.lock")),
		HasPoetryLock:      exists(filepath.Join(root, "poetry.lock")),
		HasRequirementsTxt: exists(filepath.Join(root, "requirements.txt")),
		HasRequirementsIn:  exists(filepath.Join(root, "requirements.in")),
		HasVenv:            exists(filepath.Join(root, ".venv")) || exists(filepath.Join(root, "venv")),
		HasManagePy:        exists(filepath.Join(root, "manage.py")),
		HasAlembic:         exists(filepath.Join(root, "alembic.ini")),
		HasDevContainer: exists(filepath.Join(root, ".devcontainer", "devcontainer.json")) ||
			exists(filepath.Join(root, ".devcontainer.json")),
	}
	project.ProjectName, project.Version = readPyProjectHints(root)
	if project.Version != "" {
		project.VersionSource = "pyproject_requires_python"
	}
	if value := readTrim(filepath.Join(root, ".python-version")); value != "" {
		project.Version = value
		project.VersionSource = "python_version_file"
	} else if value := readTrim(filepath.Join(root, "runtime.txt")); value != "" {
		project.Version = strings.TrimPrefix(value, "python-")
		project.VersionSource = "runtime_txt"
	} else if value := readToolVersionsPython(root); value != "" {
		project.Version = value
		project.VersionSource = "tool_versions"
	} else if value := readMisePython(root); value != "" {
		project.Version = value
		project.VersionSource = "mise_toml"
	}
	project.PackageManager = detectPythonPackageManager(root, project)
	project.HasMultiplePyProjects = hasMultiplePyProjects(root)
	project.HasDjango = project.HasManagePy || pythonDependencyPresent(root, "django")
	project.HasFastAPI = pythonDependencyPresent(root, "fastapi")
	project.HasFlask = pythonDependencyPresent(root, "flask")
	project.Detected = project.HasPyProject ||
		project.HasUVLock ||
		project.HasPoetryLock ||
		project.HasRequirementsTxt ||
		project.HasRequirementsIn ||
		project.HasManagePy ||
		project.HasAlembic ||
		project.HasMultiplePyProjects
	return project
}

func readPyProjectHints(root string) (string, string) {
	data, err := os.ReadFile(filepath.Join(root, "pyproject.toml"))
	if err != nil {
		return "", ""
	}
	section := ""
	name := ""
	requiresPython := ""
	for _, raw := range strings.Split(string(data), "\n") {
		line := strings.TrimSpace(strings.SplitN(raw, "#", 2)[0])
		if line == "" {
			continue
		}
		if strings.HasPrefix(line, "[") && strings.HasSuffix(line, "]") {
			section = strings.Trim(line, "[] ")
			continue
		}
		if section == "project" {
			if value, ok := simpleTomlStringValue(line, "name"); ok {
				name = value
			}
			if value, ok := simpleTomlStringValue(line, "requires-python"); ok {
				requiresPython = value
			}
		}
	}
	return name, requiresPython
}

func simpleTomlStringValue(line string, key string) (string, bool) {
	before, after, ok := strings.Cut(line, "=")
	if !ok || strings.TrimSpace(before) != key {
		return "", false
	}
	return strings.Trim(strings.TrimSpace(after), "\"'"), true
}

func readTrim(path string) string {
	data, err := os.ReadFile(path)
	if err != nil {
		return ""
	}
	return strings.TrimSpace(string(data))
}

func readToolVersionsPython(root string) string {
	for _, line := range strings.Split(readTrim(filepath.Join(root, ".tool-versions")), "\n") {
		fields := strings.Fields(line)
		if len(fields) >= 2 && (fields[0] == "python" || fields[0] == "python3") {
			return fields[1]
		}
	}
	return ""
}

func readMisePython(root string) string {
	for _, line := range strings.Split(readTrim(filepath.Join(root, "mise.toml")), "\n") {
		line = strings.TrimSpace(strings.SplitN(line, "#", 2)[0])
		if strings.HasPrefix(line, "python") && strings.Contains(line, "=") {
			_, value, _ := strings.Cut(line, "=")
			return strings.Trim(strings.TrimSpace(value), "\"'")
		}
	}
	return ""
}

func detectPythonPackageManager(root string, project config.DetectedPythonProject) string {
	switch {
	case project.HasUVLock:
		return "uv"
	case project.HasPoetryLock:
		return "poetry"
	case exists(filepath.Join(root, "pdm.lock")):
		return "pdm"
	case project.HasRequirementsIn:
		return "pip_tools"
	case project.HasRequirementsTxt:
		return "pip"
	case exists(filepath.Join(root, "environment.yml")) || exists(filepath.Join(root, "environment.yaml")):
		return "conda"
	default:
		data, err := os.ReadFile(filepath.Join(root, "pyproject.toml"))
		if err != nil {
			return ""
		}
		text := string(data)
		if strings.Contains(text, "[tool.uv]") || strings.Contains(text, "[tool.uv.workspace]") {
			return "uv"
		}
		if strings.Contains(text, "[tool.poetry]") {
			return "poetry"
		}
		if strings.Contains(text, "[tool.pdm]") {
			return "pdm"
		}
		if strings.Contains(text, "hatchling") || strings.Contains(text, "[tool.hatch") {
			return "hatch"
		}
		return ""
	}
}

func hasMultiplePyProjects(root string) bool {
	count := 0
	_ = filepath.WalkDir(root, func(path string, entry os.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		if entry.IsDir() && entry.Name() != "." {
			switch entry.Name() {
			case ".git", "node_modules", ".venv", "venv", "__pycache__":
				return filepath.SkipDir
			}
		}
		if !entry.IsDir() && entry.Name() == "pyproject.toml" {
			count++
		}
		return nil
	})
	return count > 1
}

func pythonDependencyPresent(root string, name string) bool {
	lowerNeedle := strings.ToLower(name)
	for _, rel := range []string{"pyproject.toml", "requirements.txt", "requirements-dev.txt", "requirements.in", "requirements-dev.in"} {
		data, err := os.ReadFile(filepath.Join(root, rel))
		if err != nil {
			continue
		}
		for _, line := range strings.Split(strings.ToLower(string(data)), "\n") {
			line = strings.TrimSpace(strings.SplitN(line, "#", 2)[0])
			if strings.HasPrefix(line, lowerNeedle) || strings.Contains(line, `"`+lowerNeedle) || strings.Contains(line, `'`+lowerNeedle) {
				return true
			}
		}
	}
	return false
}

func readPackageJSON(path string) (packageJSON, bool, error) {
	data, err := os.ReadFile(path)
	if os.IsNotExist(err) {
		return packageJSON{}, false, nil
	}
	if err != nil {
		return packageJSON{}, false, err
	}
	var pkg packageJSON
	if err := json.Unmarshal(data, &pkg); err != nil {
		return packageJSON{}, true, err
	}
	return pkg, true, nil
}
