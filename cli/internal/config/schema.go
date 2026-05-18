package config

type Config struct {
	Version        int                      `json:"version" yaml:"version"`
	Project        ProjectConfig            `json:"project" yaml:"project"`
	Requires       RequiresConfig           `json:"requires" yaml:"requires"`
	Providers      ProvidersConfig          `json:"providers" yaml:"providers"`
	RulePacks      []RulePackRef            `json:"rule_packs" yaml:"rule_packs"`
	Profiles       map[string]ProfileConfig `json:"profiles" yaml:"profiles"`
	Runtime        RuntimeConfig            `json:"runtime" yaml:"runtime"`
	PackageManager PackageManagerConfig     `json:"package_manager" yaml:"package_manager"`
	Python         PythonConfig             `json:"python" yaml:"python"`
	Services       map[string]ServiceConfig `json:"services" yaml:"services"`
	Env            EnvConfig                `json:"env" yaml:"env"`
	Commands       map[string]CommandConfig `json:"commands" yaml:"commands"`
	Checks         []CheckConfig            `json:"checks" yaml:"checks"`
	Reporting      ReportingConfig          `json:"reporting" yaml:"reporting"`
}

type ProjectConfig struct {
	Name  string `json:"name" yaml:"name"`
	Owner string `json:"owner,omitempty" yaml:"owner,omitempty"`
}

type RequiresConfig struct {
	DevDoctor    string   `json:"devdoctor,omitempty" yaml:"devdoctor,omitempty"`
	Capabilities []string `json:"capabilities" yaml:"capabilities"`
}

type ProvidersConfig struct {
	Enabled []string `json:"enabled" yaml:"enabled"`
}

type RulePackRef struct {
	ID      string `json:"id" yaml:"id"`
	Version string `json:"version" yaml:"version"`
	Source  string `json:"source" yaml:"source"`
}

type ProfileConfig struct {
	Root      string        `json:"root" yaml:"root"`
	Providers []string      `json:"providers" yaml:"providers"`
	Checks    []CheckConfig `json:"checks" yaml:"checks"`
}

type RuntimeConfig struct {
	Node   NodeRuntimeConfig   `json:"node" yaml:"node"`
	Python PythonRuntimeConfig `json:"python" yaml:"python"`
}

type NodeRuntimeConfig struct {
	Version  string   `json:"version,omitempty" yaml:"version,omitempty"`
	Required bool     `json:"required" yaml:"required"`
	Sources  []string `json:"sources,omitempty" yaml:"sources,omitempty"`
}

type PythonRuntimeConfig struct {
	Version  string   `json:"version,omitempty" yaml:"version,omitempty"`
	Required bool     `json:"required" yaml:"required"`
	Sources  []string `json:"sources,omitempty" yaml:"sources,omitempty"`
}

type PackageManagerConfig struct {
	Name      string `json:"name,omitempty" yaml:"name,omitempty"`
	Preferred string `json:"preferred,omitempty" yaml:"preferred,omitempty"`
	Version   string `json:"version,omitempty" yaml:"version,omitempty"`
	Required  bool   `json:"required" yaml:"required"`
}

type PythonConfig struct {
	Environment      PythonEnvironmentConfig      `json:"environment" yaml:"environment"`
	PackageManager   PythonPackageManagerConfig   `json:"package_manager" yaml:"package_manager"`
	DependencyGroups PythonDependencyGroupsConfig `json:"dependency_groups" yaml:"dependency_groups"`
	Quality          PythonQualityConfig          `json:"quality" yaml:"quality"`
	Frameworks       PythonFrameworksConfig       `json:"frameworks" yaml:"frameworks"`
}

type PythonEnvironmentConfig struct {
	Manager       string `json:"manager,omitempty" yaml:"manager,omitempty"`
	Path          string `json:"path,omitempty" yaml:"path,omitempty"`
	RequireActive bool   `json:"require_active" yaml:"require_active"`
}

type PythonPackageManagerConfig struct {
	Preferred string   `json:"preferred,omitempty" yaml:"preferred,omitempty"`
	Allowed   []string `json:"allowed" yaml:"allowed"`
}

type PythonDependencyGroupsConfig struct {
	Include []string `json:"include" yaml:"include"`
}

type PythonQualityConfig struct {
	Lint      PythonQualityToolConfig `json:"lint" yaml:"lint"`
	Test      PythonQualityToolConfig `json:"test" yaml:"test"`
	Typecheck PythonQualityToolConfig `json:"typecheck" yaml:"typecheck"`
}

type PythonQualityToolConfig struct {
	Tool    string                   `json:"tool,omitempty" yaml:"tool,omitempty"`
	Command PythonQualityCommandSpec `json:"command" yaml:"command"`
}

type PythonQualityCommandSpec struct {
	Argv   []string `json:"argv,omitempty" yaml:"argv,omitempty"`
	Shell  bool     `json:"shell,omitempty" yaml:"shell,omitempty"`
	Script string   `json:"script,omitempty" yaml:"script,omitempty"`
	Risk   string   `json:"risk,omitempty" yaml:"risk,omitempty"`
}

type PythonFrameworksConfig struct {
	Detect []string `json:"detect" yaml:"detect"`
}

type ServiceConfig struct {
	Runtime     string             `json:"runtime" yaml:"runtime"`
	Provider    string             `json:"provider,omitempty" yaml:"provider,omitempty"`
	ComposeFile string             `json:"compose_file,omitempty" yaml:"compose_file,omitempty"`
	Service     string             `json:"service,omitempty" yaml:"service,omitempty"`
	Port        int                `json:"port,omitempty" yaml:"port,omitempty"`
	Healthcheck *HealthcheckConfig `json:"healthcheck,omitempty" yaml:"healthcheck,omitempty"`
}

type HealthcheckConfig struct {
	Command        CommandSpec `json:"command" yaml:"command"`
	TimeoutSeconds int         `json:"timeout_seconds,omitempty" yaml:"timeout_seconds,omitempty"`
}

type EnvConfig struct {
	Files          []string `json:"files" yaml:"files"`
	ExampleFile    string   `json:"example_file,omitempty" yaml:"example_file,omitempty"`
	Required       []string `json:"required" yaml:"required"`
	UploadKeyNames bool     `json:"upload_key_names" yaml:"upload_key_names"`
}

type CommandConfig struct {
	Command         CommandSpec `json:"command" yaml:"command"`
	CWD             string      `json:"cwd" yaml:"cwd"`
	RequiresNetwork bool        `json:"requires_network" yaml:"requires_network"`
	Risk            string      `json:"risk" yaml:"risk"`
	Approval        string      `json:"approval" yaml:"approval"`
}

type CommandSpec struct {
	Argv   []string `json:"argv,omitempty" yaml:"argv,omitempty"`
	Shell  bool     `json:"shell,omitempty" yaml:"shell,omitempty"`
	Script string   `json:"script,omitempty" yaml:"script,omitempty"`
}

type CheckConfig struct {
	ID       string `json:"id" yaml:"id"`
	Severity string `json:"severity" yaml:"severity"`
}

type ReportingConfig struct {
	UploadResults         bool   `json:"upload_results" yaml:"upload_results"`
	UploadMachineName     bool   `json:"upload_machine_name" yaml:"upload_machine_name"`
	UploadUsername        bool   `json:"upload_username" yaml:"upload_username"`
	UploadEnvKeyNames     bool   `json:"upload_env_key_names" yaml:"upload_env_key_names"`
	UploadDependencyNames bool   `json:"upload_dependency_names" yaml:"upload_dependency_names"`
	APIURL                string `json:"api_url,omitempty" yaml:"api_url,omitempty"`
	OrgID                 string `json:"org_id,omitempty" yaml:"org_id,omitempty"`
	ProjectID             string `json:"project_id,omitempty" yaml:"project_id,omitempty"`
	ProjectSlug           string `json:"project_slug,omitempty" yaml:"project_slug,omitempty"`
}
