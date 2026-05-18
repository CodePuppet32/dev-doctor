package provider

type ProviderType string

const (
	TypeLanguageRuntime ProviderType = "language_runtime"
	TypePackageManager  ProviderType = "package_manager"
	TypeToolVersion     ProviderType = "tool_version"
	TypeServiceRuntime  ProviderType = "service_runtime"
	TypeDatabase        ProviderType = "database"
	TypeEnvironment     ProviderType = "environment"
	TypeRepo            ProviderType = "repo"
	TypeCI              ProviderType = "ci"
	TypeMigration       ProviderType = "migration"
	TypeTest            ProviderType = "test"
)
