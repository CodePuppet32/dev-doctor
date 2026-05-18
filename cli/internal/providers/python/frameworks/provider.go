package frameworks

import (
	"context"
	"os"
	"path/filepath"
	"strings"

	"github.com/devdoctor/devdoctor/cli/internal/config"
	"github.com/devdoctor/devdoctor/cli/internal/core/capability"
	"github.com/devdoctor/devdoctor/cli/internal/core/checks"
	coredetect "github.com/devdoctor/devdoctor/cli/internal/core/detect"
	"github.com/devdoctor/devdoctor/cli/internal/core/execution"
	"github.com/devdoctor/devdoctor/cli/internal/core/fixers"
	"github.com/devdoctor/devdoctor/cli/internal/core/provider"
	"github.com/devdoctor/devdoctor/cli/internal/engine"
	"github.com/devdoctor/devdoctor/cli/internal/providers/python/common"
)

const ID = "python_framework"

type Provider struct{}

func New() Provider {
	return Provider{}
}

func (Provider) ID() string {
	return ID
}

func (Provider) Name() string {
	return "Python frameworks"
}

func (Provider) Version() string {
	return "0.1.0"
}

func (Provider) Type() provider.ProviderType {
	return provider.TypeRepo
}

func (Provider) Capabilities() []provider.Capability {
	return []provider.Capability{capability.FilesystemRead, capability.ProcessExecRepoCommand}
}

func (Provider) SupportedPlatforms() []provider.PlatformConstraint {
	return provider.SupportedDesktopPlatforms()
}

func (p Provider) Detect(_ context.Context, workspace coredetect.Workspace) provider.DetectionResult {
	root := workspace.Root()
	django := detectDjango(root)
	fastapi := detectFastAPI(root)
	flask := detectFlask(root)
	facts := []coredetect.ProjectFact{
		common.Fact(ID, "python_django_detected", django, engine.SensitivityRepoMetadata),
		common.Fact(ID, "python_fastapi_detected", fastapi, engine.SensitivityRepoMetadata),
		common.Fact(ID, "python_flask_detected", flask, engine.SensitivityRepoMetadata),
	}
	if common.Exists(filepath.Join(root, "manage.py")) {
		facts = append(facts, common.Fact(ID, "python_django_manage_py_present", true, engine.SensitivityRepoMetadata))
	}
	if fastapiASGIEntrypoint(root) {
		facts = append(facts, common.Fact(ID, "python_fastapi_asgi_entrypoint_detected", true, engine.SensitivityRepoMetadata))
	}
	if flaskAppKeyPresent(root) {
		facts = append(facts, common.Fact(ID, "python_flask_app_key_present", true, engine.SensitivityRepoMetadata))
	}
	return provider.DetectionResult{ProviderID: p.ID(), Detected: django || fastapi || flask, Facts: facts}
}

func (Provider) Checks(_ context.Context, cfg config.Config, _ coredetect.Facts) []checks.Check {
	return []checks.Check{
		frameworkDetectedCheck(cfg, "python.django.detected", "Django", detectDjango),
		djangoManagePyCheck(cfg),
		frameworkDetectedCheck(cfg, "python.fastapi.detected", "FastAPI", detectFastAPI),
		frameworkDetectedCheck(cfg, "python.flask.detected", "Flask", detectFlask),
	}
}

func (Provider) Fixers(_ context.Context, _ config.Config, facts coredetect.Facts) []fixers.Fixer {
	return []fixers.Fixer{fixers.FuncFixer{
		FixerID:      "python.django.check",
		FixerName:    "Run Django system check",
		FixerRisk:    engine.FixRiskRepoCommandRequiresConsent,
		RequiredCaps: []capability.Capability{capability.ProcessExecRepoCommand},
		PlanFunc: func(context.Context, engine.CheckResult, coredetect.Facts) engine.FixPlanItem {
			if !facts.Bool("python_django_detected") && !facts.Bool("python_django_manage_py_present") {
				return engine.FixPlanItem{}
			}
			return engine.FixPlanItem{
				ID:      "python.django.check",
				Risk:    engine.FixRiskRepoCommandRequiresConsent,
				Preview: "run `python manage.py check` after explicit consent",
				Commands: []engine.CommandPreview{{
					Argv:            []string{"python", "manage.py", "check"},
					CWD:             ".",
					RequiresNetwork: false,
					Source:          string(execution.SourceBuiltIn),
					Consent:         string(execution.ConsentAlways),
				}},
				Manual:   true,
				CanApply: false,
			}
		},
	}}
}

func frameworkDetectedCheck(cfg config.Config, id string, name string, detector func(string) bool) checks.Check {
	severity := common.SeverityFor(cfg, id, engine.SeverityInfo)
	return checks.FuncCheck{
		CheckID:       id,
		CheckName:     name + " detected",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.FilesystemRead},
		RunFunc: func(_ context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			detected := detector(runtime.Root())
			status := engine.StatusPass
			message := name + " project signals were detected"
			if !detected {
				status = engine.StatusNotApplicable
				message = name + " project signals were not detected"
			}
			return engine.CheckResult{
				ID:           id,
				ProviderID:   ID,
				ProviderType: string(provider.TypeRepo),
				Capabilities: []string{string(capability.FilesystemRead)},
				Category:     "python",
				Status:       status,
				Severity:     severity,
				Message:      message,
				Evidence:     []engine.Evidence{common.Evidence(strings.ToLower(name)+"_detected", detected, engine.SensitivityRepoMetadata)},
			}
		},
	}
}

func djangoManagePyCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.django.manage_py.present", engine.SeverityWarning)
	return checks.FuncCheck{
		CheckID:       "python.django.manage_py.present",
		CheckName:     "Django manage.py present",
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.FilesystemRead},
		RunFunc: func(_ context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			present := common.Exists(filepath.Join(runtime.Root(), "manage.py"))
			status := engine.StatusPass
			message := "manage.py is present"
			if !present {
				status = engine.StatusFail
				message = "manage.py is missing"
			}
			if !detectDjango(runtime.Root()) && !present {
				status = engine.StatusNotApplicable
				message = "Django was not detected"
			}
			return engine.CheckResult{
				ID:           "python.django.manage_py.present",
				ProviderID:   ID,
				ProviderType: string(provider.TypeRepo),
				Capabilities: []string{string(capability.FilesystemRead)},
				Category:     "python",
				Status:       status,
				Severity:     severity,
				Message:      message,
				Evidence:     []engine.Evidence{common.Evidence("manage_py_present", present, engine.SensitivityRepoMetadata)},
			}
		},
	}
}

func detectDjango(root string) bool {
	return common.Exists(filepath.Join(root, "manage.py")) || common.HasDependency(root, "django")
}

func detectFastAPI(root string) bool {
	return common.HasDependency(root, "fastapi") || fastapiASGIEntrypoint(root)
}

func detectFlask(root string) bool {
	return common.HasDependency(root, "flask") || flaskAppKeyPresent(root) || flaskAppFactoryPresent(root)
}

func fastapiASGIEntrypoint(root string) bool {
	for _, rel := range []string{"main.py", "app/main.py", "src/main.py"} {
		data, err := os.ReadFile(filepath.Join(root, rel))
		if err == nil && strings.Contains(string(data), "FastAPI(") {
			return true
		}
	}
	return false
}

func flaskAppKeyPresent(root string) bool {
	for _, rel := range []string{".env", ".flaskenv"} {
		data, err := os.ReadFile(filepath.Join(root, rel))
		if err != nil {
			continue
		}
		for _, line := range strings.Split(string(data), "\n") {
			if strings.HasPrefix(strings.TrimSpace(line), "FLASK_APP=") {
				return true
			}
		}
	}
	return os.Getenv("FLASK_APP") != ""
}

func flaskAppFactoryPresent(root string) bool {
	for _, rel := range []string{"app.py", "wsgi.py", "src/app.py"} {
		data, err := os.ReadFile(filepath.Join(root, rel))
		if err == nil && strings.Contains(string(data), "create_app(") {
			return true
		}
	}
	return false
}
