package providers

import (
	"context"

	"github.com/devdoctor/devdoctor/cli/internal/core/detect"
	"github.com/devdoctor/devdoctor/cli/internal/core/provider"
	"github.com/devdoctor/devdoctor/cli/internal/providers/docker_compose"
	"github.com/devdoctor/devdoctor/cli/internal/providers/env_files"
	"github.com/devdoctor/devdoctor/cli/internal/providers/git"
	"github.com/devdoctor/devdoctor/cli/internal/providers/node"
	"github.com/devdoctor/devdoctor/cli/internal/providers/package_managers"
	"github.com/devdoctor/devdoctor/cli/internal/providers/postgres"
	python_environment "github.com/devdoctor/devdoctor/cli/internal/providers/python/environment"
	python_frameworks "github.com/devdoctor/devdoctor/cli/internal/providers/python/frameworks"
	python_migrations "github.com/devdoctor/devdoctor/cli/internal/providers/python/migrations"
	python_package_manager "github.com/devdoctor/devdoctor/cli/internal/providers/python/package_manager"
	python_pyproject "github.com/devdoctor/devdoctor/cli/internal/providers/python/pyproject"
	python_quality "github.com/devdoctor/devdoctor/cli/internal/providers/python/quality"
	python_runtime "github.com/devdoctor/devdoctor/cli/internal/providers/python/runtime"
	python_workspace "github.com/devdoctor/devdoctor/cli/internal/providers/python/workspace"
	"github.com/devdoctor/devdoctor/cli/internal/providers/redis"
)

func NewBuiltinRegistry() *provider.Registry {
	registry := provider.NewRegistry()
	mustRegister(registry, node.New())
	mustRegister(registry, package_managers.New())
	mustRegister(registry, docker_compose.New())
	mustRegister(registry, env_files.New())
	mustRegister(registry, postgres.New())
	mustRegister(registry, redis.New())
	mustRegister(registry, git.New())
	mustRegister(registry, python_runtime.New())
	mustRegister(registry, python_environment.New())
	mustRegister(registry, python_package_manager.New())
	mustRegister(registry, python_pyproject.New())
	mustRegister(registry, python_quality.New())
	mustRegister(registry, python_frameworks.New())
	mustRegister(registry, python_migrations.New())
	mustRegister(registry, python_workspace.New())
	return registry
}

func DetectFacts(ctx context.Context, root string, registry *provider.Registry, enabled []string) (detect.Facts, []string) {
	facts := detect.NewFacts()
	errors := []string{}
	selected, err := registry.EnabledProviders(enabled)
	if err != nil {
		return facts, []string{err.Error()}
	}
	workspace := detect.Workspace{RepoRoot: root, ProfileRoot: root}
	for _, item := range selected {
		result := item.Detect(ctx, workspace)
		for _, fact := range result.Facts {
			facts.Add(fact)
		}
		errors = append(errors, result.Errors...)
	}
	return facts, errors
}

func mustRegister(registry *provider.Registry, provider provider.Provider) {
	if err := registry.Register(provider); err != nil {
		panic(err)
	}
}
