package migrations

import (
	"context"
	"os"
	"path/filepath"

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

const ID = "python_migrations"

type Provider struct{}

func New() Provider {
	return Provider{}
}

func (Provider) ID() string {
	return ID
}

func (Provider) Name() string {
	return "Python migrations"
}

func (Provider) Version() string {
	return "0.1.0"
}

func (Provider) Type() provider.ProviderType {
	return provider.TypeMigration
}

func (Provider) Capabilities() []provider.Capability {
	return []provider.Capability{capability.FilesystemRead, capability.ProcessExecRepoCommand, capability.DatabaseMigrate}
}

func (Provider) SupportedPlatforms() []provider.PlatformConstraint {
	return provider.SupportedDesktopPlatforms()
}

func (p Provider) Detect(_ context.Context, workspace coredetect.Workspace) provider.DetectionResult {
	root := workspace.Root()
	djangoMigrations := djangoMigrationsPresent(root)
	alembic := common.Exists(filepath.Join(root, "alembic.ini")) || common.Exists(filepath.Join(root, "migrations", "env.py"))
	detected := djangoMigrations || alembic || common.HasDependency(root, "alembic") || common.HasDependency(root, "flask-migrate")
	facts := []coredetect.ProjectFact{
		common.Fact(ID, "python_migrations_detected", detected, engine.SensitivityRepoMetadata),
		common.Fact(ID, "python_alembic_config_present", alembic, engine.SensitivityRepoMetadata),
		common.Fact(ID, "python_django_migrations_present", djangoMigrations, engine.SensitivityRepoMetadata),
	}
	return provider.DetectionResult{ProviderID: p.ID(), Detected: detected, Facts: facts}
}

func (Provider) Checks(_ context.Context, cfg config.Config, _ coredetect.Facts) []checks.Check {
	return []checks.Check{
		migrationsDetectedCheck(cfg),
		alembicConfigCheck(cfg),
		djangoMigrationsCheck(cfg),
		statusCommandAvailableCheck(cfg),
	}
}

func (Provider) Fixers(_ context.Context, _ config.Config, facts coredetect.Facts) []fixers.Fixer {
	return []fixers.Fixer{fixers.FuncFixer{
		FixerID:      "python.migrations.status",
		FixerName:    "Inspect Python migration status",
		FixerRisk:    engine.FixRiskRepoCommandRequiresConsent,
		RequiredCaps: []capability.Capability{capability.ProcessExecRepoCommand},
		PlanFunc: func(context.Context, engine.CheckResult, coredetect.Facts) engine.FixPlanItem {
			argv := []string{}
			if facts.Bool("python_django_migrations_present") {
				argv = []string{"python", "manage.py", "showmigrations", "--plan"}
			} else if facts.Bool("python_alembic_config_present") {
				argv = []string{"alembic", "current"}
			}
			if len(argv) == 0 {
				return engine.FixPlanItem{}
			}
			return engine.FixPlanItem{
				ID:      "python.migrations.status",
				Risk:    engine.FixRiskRepoCommandRequiresConsent,
				Preview: "inspect migration status only after explicit consent; DevDoctor never runs mutating migrations automatically",
				Commands: []engine.CommandPreview{{
					Argv:            argv,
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

func migrationsDetectedCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.migrations.detected", engine.SeverityInfo)
	return migrationBoolCheck(cfg, "python.migrations.detected", "migrations_detected", "Python migration tooling was detected", "Python migration tooling was not detected", severity, func(root string) bool {
		return djangoMigrationsPresent(root) || common.Exists(filepath.Join(root, "alembic.ini")) || common.HasDependency(root, "alembic") || common.HasDependency(root, "flask-migrate")
	})
}

func alembicConfigCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.alembic.config_present", engine.SeverityWarning)
	return migrationBoolCheck(cfg, "python.alembic.config_present", "alembic_config_present", "Alembic configuration is present", "Alembic configuration is not present", severity, func(root string) bool {
		return common.Exists(filepath.Join(root, "alembic.ini")) || common.Exists(filepath.Join(root, "migrations", "env.py"))
	})
}

func djangoMigrationsCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.django.migrations.present", engine.SeverityWarning)
	return migrationBoolCheck(cfg, "python.django.migrations.present", "django_migrations_present", "Django migrations are present", "Django migrations are not present", severity, djangoMigrationsPresent)
}

func statusCommandAvailableCheck(cfg config.Config) checks.Check {
	severity := common.SeverityFor(cfg, "python.migrations.status_command.available", engine.SeverityWarning)
	return migrationBoolCheck(cfg, "python.migrations.status_command.available", "migrations_status_command_available", "migration status command plan is available", "migration status command plan is not available", severity, func(root string) bool {
		return common.Exists(filepath.Join(root, "manage.py")) && djangoMigrationsPresent(root) ||
			common.Exists(filepath.Join(root, "alembic.ini"))
	})
}

func migrationBoolCheck(_ config.Config, id string, evidenceKey string, passMessage string, failMessage string, severity engine.Severity, detector func(string) bool) checks.Check {
	return checks.FuncCheck{
		CheckID:       id,
		CheckName:     id,
		CheckCategory: "python",
		CheckSeverity: severity,
		RequiredCaps:  []capability.Capability{capability.FilesystemRead},
		RunFunc: func(_ context.Context, runtime checks.Runtime, _ coredetect.Facts) engine.CheckResult {
			present := detector(runtime.Root())
			status := engine.StatusPass
			message := passMessage
			if !present {
				status = engine.StatusNotApplicable
				message = failMessage
			}
			return engine.CheckResult{
				ID:           id,
				ProviderID:   ID,
				ProviderType: string(provider.TypeMigration),
				Capabilities: []string{string(capability.FilesystemRead)},
				Category:     "python",
				Status:       status,
				Severity:     severity,
				Message:      message,
				Evidence:     []engine.Evidence{common.Evidence(evidenceKey, present, engine.SensitivityRepoMetadata)},
			}
		},
	}
}

func djangoMigrationsPresent(root string) bool {
	found := false
	_ = filepath.WalkDir(root, func(path string, entry os.DirEntry, err error) error {
		if err != nil || found {
			return nil
		}
		if entry.IsDir() {
			switch entry.Name() {
			case ".git", "node_modules", ".venv", "venv", "__pycache__":
				return filepath.SkipDir
			case "migrations":
				if common.Exists(filepath.Join(path, "__init__.py")) {
					found = true
					return filepath.SkipDir
				}
			}
		}
		return nil
	})
	return found
}
