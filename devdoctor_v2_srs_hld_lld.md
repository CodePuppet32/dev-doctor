# DevDoctor v2 - Revised SRS, HLD, and LLD

Status: Revised architecture draft
Product: DevDoctor
Positioning: One command to verify and fix every developer's local setup.
Architecture style: Local-first CLI with optional SaaS control plane

---

## 0. What changed in v2

This version keeps the original product direction but hardens the design in the areas that matter most for developer trust, B2B SaaS readiness, and long-term extensibility.

Major changes:

1. Stronger trust model for local execution.
2. Repo-defined commands are no longer treated as automatically safe.
3. Fixer safety model expanded beyond simple safe/unsafe categories.
4. Telemetry is redesigned around data minimization, not just redaction.
5. Multi-tenancy uses both application-layer authorization and database-layer enforcement.
6. PostgreSQL row-level security is part of the default serious SaaS design.
7. Config schema has stricter versioning, capability negotiation, and extension rules.
8. Plugin and rule-pack architecture is capability based.
9. Release security is a first-class area: signed binaries, checksums, SBOMs, and provenance.
10. OAuth device flow is the preferred CLI login pattern.
11. Docker Compose support is abstracted under a broader service runtime layer.
12. Privacy defaults avoid developer surveillance.
13. Analytics are action-oriented, not just passive dashboards.
14. MVP is narrowed around Node + Docker Compose setup health.

---

## 1. Product summary

DevDoctor is a developer productivity tool that detects, explains, and safely remediates local development environment problems.

A developer runs:

```bash
devdoctor check
```

DevDoctor returns a local report:

```text
DevDoctor Report - payments-api

PASS  Git remote detected
PASS  Docker is running
PASS  Node version 20.11.1
FAIL  pnpm version mismatch
      Expected: 9.x
      Found: 8.15.4
      Suggested fix: corepack prepare pnpm@9 --activate

FAIL  Missing env key: DATABASE_URL
      Suggested fix: copy .env.example to .env and fill DATABASE_URL

WARN  Port 5432 is already in use
      Suggested fix: inspect process using port 5432
```

The SaaS layer aggregates sanitized results so teams can see recurring blockers, broken repo setup, onboarding friction, stale config, and setup quality trends.

The guiding principle:

```text
The CLI must be useful and trustworthy even if the SaaS layer is unavailable.
```

---

## 2. SRS - Software Requirements Specification

### 2.1 Purpose

DevDoctor shall help engineering teams reduce time lost to broken local development environments by providing:

1. Local setup validation.
2. Safe or consent-based remediation.
3. Repo-local, reviewable configuration.
4. Optional team analytics and integrations.
5. Privacy-preserving telemetry.
6. Actionable recommendations for repo owners and DevEx teams.

### 2.2 Scope

#### In scope for v1 beta

| Area         | Scope                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------- |
| CLI          | init, check, setup, fix, doctor, login, sync, ci validate                                         |
| Local checks | Runtime versions, package managers, env keys, Docker Compose, ports, Postgres, Redis, Git hooks   |
| Config       | Versioned `.devdoctor.yml` with JSON Schema validation                                            |
| Fixes        | Dry-run fix plans, safe local writes, explicit confirmation for repo commands and network actions |
| Telemetry    | Sanitized structured evidence only, local-only mode, org policy controls                          |
| SaaS         | Orgs, projects, check-run ingestion, dashboard, top failures, time-to-green                       |
| GitHub       | GitHub App for repo sync, config validation, Checks API summaries                                 |
| Security     | Secret blocking, signed CLI releases, RBAC, RLS, audit logs                                       |

#### Deferred from v1

```text
AI features
Remote shell execution on developer machines
Arbitrary marketplace plugins
Kubernetes-first support
Full MDM/device management
Self-hosted enterprise deployment
Full enterprise SSO/SCIM
Complex data warehouse
Issue auto-remediation PRs
```

### 2.3 Personas

#### Developer

Needs fast local answers:

```text
What is broken?
Why is it broken?
Can DevDoctor fix it safely?
What must I do manually?
```

#### New hire

Needs guided onboarding:

```text
Clone repo.
Run one command.
Reach a known-good local setup.
```

#### Engineering manager

Needs aggregate visibility without surveillance:

```text
Which repos cause onboarding friction?
Which checks fail most often?
Is setup improving or degrading?
```

#### Platform or DevEx engineer

Needs standardization:

```text
Define checks.
Validate repo configs in PRs.
Track setup health.
Create reusable rule packs later.
```

#### Agency owner

Needs repeatable setup across client repos:

```text
Standardize handoff.
Reduce setup support.
Track client project health.
```

---

## 3. Functional requirements

### FR-001: Project initialization

The CLI shall generate an initial `.devdoctor.yml`.

Command:

```bash
devdoctor init
```

Options:

```bash
devdoctor init --stack node
devdoctor init --stack python
devdoctor init --profile backend
devdoctor init --non-interactive
devdoctor init --overwrite
```

The CLI shall detect:

```text
package.json
pnpm-lock.yaml, package-lock.json, yarn.lock
Docker Compose files
.env.example
Common ports
Postgres/Redis services
Migration tooling hints
Git hooks
Node version files: .nvmrc, .node-version, package.json engines
```

Acceptance criteria:

```text
Given a Node + Docker Compose repo,
when devdoctor init is run,
then a valid .devdoctor.yml is generated with runtime, package manager, services, env keys, and checks.
```

### FR-002: Local checks

The CLI shall run configured checks locally.

Command:

```bash
devdoctor check
```

Options:

```bash
devdoctor check --json
devdoctor check --category docker
devdoctor check --profile backend
devdoctor check --no-upload
devdoctor check --strict
```

Required behavior:

```text
Runs offline.
Does not require login.
Does not upload if upload is disabled or unavailable.
Returns stable exit codes.
Shows manual remediation when fix is unsafe or unavailable.
```

### FR-003: Consent-aware fixes

The CLI shall apply fixes only under the appropriate safety policy.

Command:

```bash
devdoctor fix
```

Options:

```bash
devdoctor fix --dry-run
devdoctor fix --yes
devdoctor fix env.required
devdoctor fix docker.postgres
devdoctor fix --risk local_write_non_destructive
```

The CLI shall display a fix plan before applying any action that changes local state.

Example:

```text
Fix plan: docker.compose.up.postgres
Risk: service_start_requires_consent
Command: docker compose up -d postgres
Network: possible
Writes: docker_state
Rollback: partial

Apply this fix? [y/N]
```

### FR-004: One-command setup

The CLI shall run a guided setup plan.

Command:

```bash
devdoctor setup
```

Setup phases:

```text
1. Load and validate config.
2. Check local capabilities.
3. Run read-only checks.
4. Present fix plan.
5. Apply safe fixes automatically if allowed.
6. Request consent for repo commands, installs, service starts, and migrations.
7. Run smoke checks.
8. Produce final local report.
9. Upload sanitized structured evidence only if enabled.
```

### FR-005: Config validation

DevDoctor shall validate `.devdoctor.yml` using a published JSON Schema.

Rules:

| Condition                           | Behavior                                   |
| ----------------------------------- | ------------------------------------------ |
| Missing version                     | Warning during beta, error after v1 stable |
| Unknown top-level field             | Error                                      |
| Unknown field under `x-*` namespace | Allowed                                    |
| Unknown check ID                    | Error                                      |
| Unsupported platform block          | Skip with reason                           |
| Unsupported capability              | Warning or error based on required flag    |
| Literal secret value in config      | Error                                      |

### FR-006: Structured command definitions

Commands shall prefer argv arrays over shell strings.

Preferred:

```yaml
commands:
  install:
    argv: ["pnpm", "install"]
    cwd: "."
    requires_network: true
    approval: first_run
```

Shell execution must be explicit:

```yaml
commands:
  legacy_check:
    shell: true
    script: "stripe whoami"
    approval: every_run
```

### FR-007: SaaS ingestion

The CLI may upload sanitized check results.

The ingestion API shall:

```text
Authenticate user or CI token.
Authorize org and project access.
Reject blocked sensitive fields.
Deduplicate run uploads using run_id.
Store raw sanitized runs.
Update aggregate tables asynchronously.
Return quickly.
```

### FR-008: Dashboard

The dashboard shall show aggregate setup health.

Default views:

```text
Org health overview
Project health
Top recurring failures
Time-to-green
First-run success rate
Failure trend by project
Failure trend by check
Config freshness
Recommended actions
```

The default dashboard shall not show named individual developers unless the organization explicitly enables named visibility and users are notified.

### FR-009: GitHub integration

The GitHub App shall support:

```text
Repo discovery
Config validation on PRs
GitHub Check Runs for validation summaries
Minimal PR comments only when useful
Webhook verification
Webhook deduplication
Fork PR safety handling
Repo rename/transfer/delete handling
```

### FR-010: Slack integration

Slack is deferred until dashboard recommendations are useful.

When implemented, Slack shall support:

```text
Weekly setup health digest
Recurring blocker alerts
Repo owner notifications
No individual developer callouts by default
```

### FR-011: Rule packs

v1 supports built-in rules and repo-defined custom checks.

Future versions shall support signed org rule packs and sandboxed third-party rule packs.

### FR-012: Audit logs

The SaaS shall record:

```text
User login
CLI token creation/revocation
Org member invite/removal
Role changes
Project creation/deletion
GitHub App install/uninstall
Slack App install/uninstall
Telemetry policy changes
Billing changes
Config sync events
API token creation/revocation
```

---

## 4. Non-functional requirements

### NFR-001: Local-first availability

```text
The CLI must run without internet.
The CLI must run without authentication.
Upload failure must not fail local checks.
SaaS outage must not block setup.
```

### NFR-002: Performance

```text
devdoctor check should complete under 10 seconds for typical repos.
devdoctor setup may take longer because it runs install/service/migration commands.
The ingestion API should acknowledge accepted payloads under 300 ms in normal conditions.
Dashboard pages should load under 2 seconds for normal orgs.
```

### NFR-003: Security

```text
No remote shell execution on developer machines.
No secret values uploaded.
Repo commands require consent.
Signed CLI releases.
Least-privilege GitHub App permissions.
Encrypted integration tokens.
RBAC plus database-layer tenant isolation.
Audit logs for security-sensitive actions.
```

### NFR-004: Privacy

```text
Local-only mode is always available.
Team-level aggregate analytics by default.
Named developer visibility disabled by default.
Env key upload configurable by org policy.
Raw command output blocked by default.
Machine and username identifiers hashed or omitted by default.
```

### NFR-005: Compatibility

v1 beta targets:

```text
macOS
Linux
Windows via WSL
Node.js
npm, pnpm, yarn
Docker Compose
PostgreSQL
Redis
GitHub
```

Medium-term compatibility:

```text
Dev Containers
asdf
mise
nvm/fnm
pyenv
Poetry/uv
Nix flakes
direnv
Podman/Colima-compatible service runtimes
Cloud dev environments
```

---

## 5. Core architectural decisions

### ADR-001: Local-first architecture

Decision:

```text
DevDoctor shall keep local checks, local reports, and fix planning inside the CLI.
The SaaS layer shall be optional and used for aggregation, integrations, admin policies, billing, and analytics.
```

Rationale:

```text
Developers must trust the tool.
The most important value must work when network/auth/cloud is unavailable.
Bottom-up adoption is easier with a useful local CLI.
```

### ADR-002: No remote execution

Decision:

```text
DevDoctor cloud shall never send arbitrary commands to developer machines for automatic execution.
```

Allowed:

```text
The cloud may provide signed rule metadata.
The CLI may execute built-in checks.
The CLI may execute repo-defined commands only with local consent policy.
The CLI may execute org rule packs only if signed and allowed by org policy.
```

### ADR-003: Repo config is a trust boundary

Decision:

```text
.devdoctor.yml from a cloned repo is treated as untrusted until validated locally.
Repo-defined commands require consent according to risk class.
```

### ADR-004: Data minimization over redaction

Decision:

```text
DevDoctor shall collect structured evidence, not raw output, whenever possible.
Redaction is a backup control, not the main privacy mechanism.
```

### ADR-005: Defense-in-depth tenancy

Decision:

```text
Every tenant-owned table includes org_id.
Application authorization is mandatory.
PostgreSQL RLS is enabled for tenant-owned tables in production.
```

---

## 6. Trust and execution model

### 6.1 Execution sources

| Execution source           | Example                | Default trust level                           |
| -------------------------- | ---------------------- | --------------------------------------------- |
| Built-in read-only check   | node --version         | Trusted, signed with CLI                      |
| Built-in local write fixer | Create missing folder  | Trusted with dry-run                          |
| Repo-defined command       | pnpm install           | Untrusted until approved                      |
| Repo-defined custom check  | stripe whoami          | Untrusted until approved                      |
| Org rule pack              | Company policy check   | Trusted only if signed and installed by admin |
| Marketplace/plugin rule    | Third-party rule       | Untrusted, sandbox required                   |
| Cloud-supplied command     | Remote command payload | Disabled by default                           |

### 6.2 Fix risk classes

The original simple categories are replaced with more precise classes.

```text
read_only
local_write_non_destructive
repo_command_requires_consent
network_or_install_requires_consent
service_start_requires_consent
global_machine_change_requires_consent
destructive_requires_typed_confirmation
manual_only
unsupported
```

Examples:

| Action                                      | Risk class                              | Auto-apply default                  |
| ------------------------------------------- | --------------------------------------- | ----------------------------------- |
| Check Node version                          | read_only                               | Yes                                 |
| Create missing local folder                 | local_write_non_destructive             | Yes, after dry-run display in setup |
| Copy .env.example to .env without overwrite | local_write_non_destructive             | Yes if policy allows                |
| Run pnpm install                            | network_or_install_requires_consent     | No                                  |
| Run npm install                             | network_or_install_requires_consent     | No                                  |
| Start Docker Compose service                | service_start_requires_consent          | No                                  |
| Enable Corepack globally                    | global_machine_change_requires_consent  | No                                  |
| Run migrations                              | repo_command_requires_consent           | No                                  |
| Kill unknown process on port                | destructive_requires_typed_confirmation | No                                  |
| Reset database volume                       | destructive_requires_typed_confirmation | No                                  |

### 6.3 Consent model

Consent levels:

```text
never
first_run
each_repo
each_command
every_run
admin_policy
```

Example:

```yaml
commands:
  install:
    argv: ["pnpm", "install"]
    requires_network: true
    risk: network_or_install_requires_consent
    approval: first_run
```

---

## 7. Config schema

### 7.1 Example `.devdoctor.yml`

```yaml
version: 1

project:
  name: payments-api
  owner: platform
  repo: github.com/acme/payments-api

requires:
  devdoctor: ">=0.3.0"
  capabilities:
    - runtime.node
    - package_manager.pnpm
    - service_runtime.docker_compose
    - env.required
    - database.postgres

profiles:
  backend:
    default: true
    checks:
      - node.version
      - package_manager.version
      - env.required
      - docker.running
      - services.postgres.healthy
      - services.redis.healthy
      - migrations.current

platforms:
  darwin:
    notes: "Use Docker Desktop or Colima."
  linux:
    notes: "Use Docker Engine or compatible runtime."
  windows_wsl:
    notes: "Run inside WSL."

runtime:
  node:
    version: "20.x"
    required: true

package_manager:
  pnpm:
    version: "9.x"
    required: true

service_runtimes:
  default:
    type: docker_compose
    compose_file: docker-compose.yml

services:
  postgres:
    runtime: default
    service: postgres
    port: 5432
    healthcheck:
      command:
        argv: ["pg_isready", "-h", "localhost", "-p", "5432"]
      timeout_seconds: 5

  redis:
    runtime: default
    service: redis
    port: 6379

env:
  files:
    - .env
  example_file: .env.example
  upload_key_names: false
  required:
    - DATABASE_URL
    - REDIS_URL
    - STRIPE_SECRET_KEY
  secret_patterns:
    - "*SECRET*"
    - "*TOKEN*"
    - "*PASSWORD*"
    - "*PRIVATE_KEY*"

commands:
  install:
    argv: ["pnpm", "install"]
    cwd: "."
    requires_network: true
    risk: network_or_install_requires_consent
    approval: first_run

  migrate:
    argv: ["pnpm", "prisma", "migrate", "dev"]
    cwd: "."
    risk: repo_command_requires_consent
    approval: every_run

  smoke:
    argv: ["pnpm", "test:smoke"]
    cwd: "."
    risk: repo_command_requires_consent
    approval: first_run

checks:
  - id: node.version
    severity: error
  - id: package_manager.version
    severity: error
  - id: docker.running
    severity: error
  - id: services.postgres.healthy
    severity: error
  - id: services.redis.healthy
    severity: warning
  - id: env.required
    severity: error
  - id: migrations.current
    severity: warning
  - id: git.hooks_installed
    severity: warning

custom_checks:
  - id: stripe.cli.logged_in
    name: Stripe CLI login
    command:
      argv: ["stripe", "whoami"]
    expected_exit_code: 0
    severity: warning
    risk: repo_command_requires_consent
    approval: first_run
    fix:
      manual: "Run stripe login."

reporting:
  upload_results: true
  upload_machine_id_hash: false
  upload_username_hash: false
  upload_env_key_names: false
  upload_raw_output: false

x-acme:
  team: platform
```

### 7.2 Schema evolution rules

```text
Configs are versioned.
A published JSON Schema is the source of truth.
Unknown top-level fields are errors.
Extension fields must use x-*.
Capabilities are explicitly declared.
The CLI validates local config before execution.
CI and SaaS validation use the same schema package.
```

### 7.3 Capability negotiation

Each CLI build advertises capabilities:

```json
{
  "cliVersion": "0.3.0",
  "capabilities": [
    "runtime.node",
    "package_manager.pnpm",
    "service_runtime.docker_compose",
    "env.required",
    "database.postgres"
  ]
}
```

If the config requires an unsupported capability, the CLI fails with exit code 6.

---

## 8. High-Level Design

### 8.1 System context

```mermaid
flowchart LR
    Dev[Developer Machine] --> CLI[DevDoctor CLI]
    CLI --> Repo[Local Repo]
    CLI --> Runtime[Local Runtime / Docker / DB / Ports]
    CLI --> Upload[Sanitized Upload]
    Upload --> API[DevDoctor API]

    Dashboard[Dashboard Web App] --> API
    API --> DB[(PostgreSQL + RLS)]
    API --> Redis[(Redis Queue/Cache)]
    API --> Obj[(Object Storage for sanitized artifacts)]

    GitHub[GitHub App] --> Webhook[Webhook Receiver]
    Webhook --> Redis
    Redis --> Workers[Worker Service]
    Workers --> GitHub
    Workers --> Slack[Slack App]
    Workers --> DB
```

### 8.2 Component responsibilities

| Component           | Responsibility                                                              |
| ------------------- | --------------------------------------------------------------------------- |
| CLI                 | Local detection, checks, fix plans, consent, local output, sanitized upload |
| Config parser       | Load and validate `.devdoctor.yml` using JSON Schema                        |
| Rule engine         | Execute built-in and custom checks using dependency graph                   |
| Fix engine          | Create and apply risk-classified fix plans                                  |
| Scrubber/classifier | Block secrets and classify fields before upload                             |
| API service         | Auth, orgs, projects, ingestion, dashboard queries, policies, billing       |
| Webhook service     | Verify and enqueue GitHub/Stripe webhooks                                   |
| Worker service      | Process async jobs, aggregate analytics, send integrations                  |
| Dashboard           | Org/project health, metrics, recommendations, admin settings                |
| PostgreSQL          | Primary multi-tenant data store with RLS                                    |
| Redis               | Queues, caching, rate limits                                                |
| Object storage      | Sanitized artifacts only, optional and retention-controlled                 |
| GitHub App          | Repo sync, config validation, Check Runs                                    |
| Slack App           | Digests and alerts, later phase                                             |

### 8.3 Deployment architecture

```mermaid
flowchart TB
    Internet[Internet] --> CDN[CDN]
    CDN --> Web[Next.js Dashboard]

    Internet --> LB[Load Balancer]
    LB --> API[API Service]
    LB --> WH[Webhook Service]

    API --> PG[(Managed PostgreSQL)]
    API --> Redis[(Managed Redis)]
    API --> S3[(Object Storage)]
    API --> KMS[KMS / Secrets Manager]

    WH --> Redis
    Redis --> Worker[Worker Pool]
    Worker --> PG
    Worker --> GitHub[GitHub API]
    Worker --> Slack[Slack API]

    API --> OTel[OpenTelemetry Collector]
    WH --> OTel
    Worker --> OTel
```

### 8.4 Recommended tech stack

| Layer          | Recommended choice                                           |
| -------------- | ------------------------------------------------------------ |
| CLI            | Go                                                           |
| Web app        | Next.js + TypeScript                                         |
| API            | Fastify or NestJS + TypeScript                               |
| Database       | PostgreSQL                                                   |
| ORM/query      | Prisma or Drizzle, with explicit SQL for RLS-sensitive paths |
| Queue          | Redis + BullMQ for MVP                                       |
| Auth           | OAuth provider or custom auth with OAuth device flow for CLI |
| Billing        | Stripe                                                       |
| Object storage | S3-compatible storage                                        |
| Observability  | OpenTelemetry                                                |
| API contract   | OpenAPI 3.1                                                  |
| Config schema  | JSON Schema                                                  |
| Deployment     | Managed platform for MVP, cloud provider later               |

---

## 9. Key data flows

### 9.1 Local check run

```mermaid
sequenceDiagram
    participant Dev as Developer
    participant CLI as CLI
    participant Repo as Local Repo
    participant Runtime as Local Runtime
    participant API as SaaS API
    participant DB as PostgreSQL

    Dev->>CLI: devdoctor check
    CLI->>Repo: Read .devdoctor.yml
    CLI->>CLI: Validate schema and capabilities
    CLI->>Runtime: Run read-only checks
    CLI->>CLI: Classify evidence fields
    CLI->>CLI: Block sensitive data
    CLI-->>Dev: Show local report
    CLI->>API: Upload sanitized structured evidence if enabled
    API->>API: AuthZ + payload policy checks
    API->>DB: Store run and results
    API-->>CLI: Ack
```

### 9.2 Setup with consent-aware fix plan

```mermaid
sequenceDiagram
    participant Dev as Developer
    participant CLI as CLI
    participant Engine as Rule Engine
    participant Fix as Fix Engine
    participant Machine as Local Machine

    Dev->>CLI: devdoctor setup
    CLI->>Engine: Run prerequisite checks
    Engine-->>CLI: Failed checks
    CLI->>Fix: Build fix plan
    Fix-->>CLI: Risk-classified plan
    CLI-->>Dev: Display plan and ask consent where required
    Dev->>CLI: Approve selected fixes
    CLI->>Machine: Apply approved fixes
    CLI->>Engine: Re-run checks
    CLI-->>Dev: Final report
```

### 9.3 GitHub PR validation

```mermaid
sequenceDiagram
    participant GH as GitHub
    participant WH as Webhook Service
    participant Q as Queue
    participant W as Worker
    participant API as API
    participant DB as PostgreSQL

    GH->>WH: pull_request webhook
    WH->>WH: Verify signature
    WH->>WH: Deduplicate delivery ID
    WH->>Q: Enqueue job
    W->>GH: Fetch changed config files
    W->>API: Validate .devdoctor.yml
    API->>DB: Store validation result
    W->>GH: Publish Check Run summary
```

---

## 10. Low-Level Design - CLI

### 10.1 Go module structure

```text
cli/
  cmd/
    devdoctor/
      main.go

  internal/
    app/
      commands/
        init.go
        check.go
        setup.go
        fix.go
        doctor.go
        login.go
        sync.go
        ci.go

    config/
      loader.go
      schema.go
      validator.go
      capabilities.go
      migrate.go

    detect/
      project.go
      node.go
      package_manager.go
      docker_compose.go
      service_runtime.go
      database.go
      git.go
      env.go
      platform.go

    engine/
      check_engine.go
      dependency_graph.go
      rule_registry.go
      result.go
      status.go
      severity.go

    checks/
      runtime/
      package_manager/
      service_runtime/
      ports/
      database/
      migrations/
      env/
      git/
      filesystem/
      custom/

    fixers/
      planner.go
      safety.go
      consent.go
      env_file/
      service_runtime/
      package_manager/
      git_hooks/
      migrations/

    execution/
      command.go
      runner.go
      sandbox.go
      approval_store.go

    telemetry/
      client.go
      classifier.go
      scrubber.go
      policy.go
      offline_queue.go
      payload.go

    auth/
      device_flow.go
      token_store.go
      context.go

    output/
      terminal.go
      json.go
      markdown.go
      github.go
```

### 10.2 CLI commands

```bash
devdoctor init
devdoctor check
devdoctor setup
devdoctor fix
devdoctor doctor
devdoctor login
devdoctor logout
devdoctor sync
devdoctor ci validate
```

### 10.3 Exit codes

| Code | Meaning                                    |
| ---: | ------------------------------------------ |
|    0 | All required checks passed                 |
|    1 | One or more required checks failed         |
|    2 | DevDoctor internal/runtime error           |
|    3 | Invalid config                             |
|    4 | Local checks completed, upload/auth failed |
|    5 | Unsafe fix refused or cancelled            |
|    6 | Unsupported platform or capability         |

### 10.4 Status and severity

Statuses:

```text
pass
fail
skip
error
not_applicable
```

Severities:

```text
info
warning
error
critical
```

Do not use `warn` as a status. A warning is represented as:

```json
{
  "status": "fail",
  "severity": "warning"
}
```

### 10.5 Check interface

```go
type Check interface {
    ID() string
    Name() string
    Category() Category
    RequiredCapabilities() []Capability
    Run(ctx context.Context, env RuntimeEnv, cfg Config) CheckResult
    SuggestedFix(ctx context.Context, result CheckResult) *FixPlan
}
```

### 10.6 Check result model

```go
type CheckResult struct {
    ID           string
    Name         string
    Category     string
    Status       Status
    Severity     Severity
    Message      SafeString
    Evidence     []EvidenceField
    FixAvailable bool
    FixPlanID    string
    DurationMs   int64
}
```

### 10.7 Evidence field model

```go
type EvidenceField struct {
    Key         string
    Value       any
    Sensitivity SensitivityClass
    Uploadable  bool
}
```

Sensitivity classes:

```text
public_metadata
repo_metadata
local_machine_metadata
developer_identifier
sensitive_key_name
secret_value
raw_output
blocked
```

The upload builder must reject:

```text
secret_value
raw_output unless org policy explicitly allows it
blocked
```

### 10.8 Command execution model

```go
type CommandSpec struct {
    Argv            []string
    Shell           bool
    Script          string
    Cwd             string
    EnvAllowlist    []string
    RequiresNetwork bool
    Risk            FixRisk
    Approval        ApprovalPolicy
    TimeoutSeconds  int
}
```

Rules:

```text
Prefer argv over shell.
Shell execution must be explicit.
Do not interpolate untrusted strings into shell commands.
Limit environment variables passed to child processes.
Use timeouts.
Capture output locally, but upload only structured evidence.
```

---

## 11. Rule engine design

### 11.1 Dependency graph

Example dependencies:

```text
docker.running
  -> service_runtime.docker_compose.available
    -> services.postgres.running
      -> database.postgres.reachable
        -> migrations.current
```

The engine shall:

```text
Build a dependency graph.
Skip dependent checks if prerequisite checks fail.
Run independent read-only checks concurrently.
Limit concurrency.
Preserve deterministic terminal output order.
```

### 11.2 Built-in check examples

#### Node version check

```text
Input: runtime.node.version
Action: run node --version
Output: actual version and version match result
Uploadable: version number, pass/fail, duration
```

#### Env required check

```text
Input: env.required
Action: read env file keys only
Output: missing key names if policy allows key upload
Never upload values.
```

#### Docker Compose service health

```text
Input: service runtime and service name
Action: inspect service state and run explicit healthcheck if configured
Output: service status, port, health status
Do not upload container logs by default.
```

#### Port check

```text
Input: required port
Action: check if port is available
Output: port number and occupied flag
Do not upload process name by default.
```

---

## 12. Fix engine design

### 12.1 Fix interfaces

```go
type Fixer interface {
    ID() string
    Risk() FixRisk
    Plan(ctx context.Context, result CheckResult) (FixPlan, error)
    Apply(ctx context.Context, plan FixPlan) (FixResult, error)
}
```

### 12.2 Fix plan model

```go
type FixPlan struct {
    ID                string
    Description       string
    Risk              FixRisk
    RequiresConsent   bool
    RequiresNetwork   bool
    Writes            []WriteTarget
    GlobalStateChange bool
    RollbackSupport   RollbackSupport
    Preview           []CommandPreview
    Steps             []FixStep
}
```

Rollback support:

```text
full
partial
none
not_applicable
```

### 12.3 Fix examples

#### Copy `.env.example` to `.env`

```json
{
  "id": "env.copy_example",
  "risk": "local_write_non_destructive",
  "writes": ["repo_file:.env"],
  "rollback_support": "full",
  "requires_consent": false,
  "preview": ["copy .env.example -> .env if .env does not exist"]
}
```

#### Run package install

```json
{
  "id": "package_manager.install",
  "risk": "network_or_install_requires_consent",
  "writes": ["repo_dependencies", "package_manager_cache"],
  "requires_network": true,
  "rollback_support": "none",
  "requires_consent": true,
  "preview": ["pnpm install"]
}
```

#### Start Postgres service

```json
{
  "id": "docker.compose.up.postgres",
  "risk": "service_start_requires_consent",
  "writes": ["docker_state"],
  "requires_network": true,
  "rollback_support": "partial",
  "requires_consent": true,
  "preview": ["docker compose up -d postgres"]
}
```

---

## 13. Telemetry and data minimization

### 13.1 Data collection principle

```text
Do not collect sensitive data, then redact it.
Instead, generate structured low-risk evidence and block sensitive fields before upload.
```

### 13.2 Upload payload example

```json
{
  "schemaVersion": 1,
  "runId": "run_01H...",
  "projectSlug": "payments-api",
  "repo": {
    "provider": "github",
    "owner": "acme",
    "name": "payments-api",
    "branch": "main",
    "commitSha": "abc123"
  },
  "environment": {
    "os": "darwin",
    "arch": "arm64",
    "machineIdHash": null,
    "usernameHash": null
  },
  "run": {
    "type": "check",
    "startedAt": "2026-05-18T10:00:00Z",
    "durationMs": 4210,
    "cliVersion": "0.3.0",
    "uploadMode": "structured_minimal"
  },
  "summary": {
    "status": "fail",
    "passed": 8,
    "failed": 2,
    "warnings": 1,
    "errors": 0
  },
  "results": [
    {
      "id": "env.required",
      "category": "env",
      "severity": "error",
      "status": "fail",
      "evidence": {
        "envFilePresent": true,
        "valuesRead": false,
        "missingKeyCount": 1
      },
      "durationMs": 33
    }
  ]
}
```

### 13.3 Data never uploaded by default

```text
.env values
Secret values
Private keys
Access tokens
Raw command output
Home directory paths
Shell history
Full process list
Container logs
Database URLs
Named developer identity
Machine hostname
```

### 13.4 Configurable uploads

Org policy may allow or disable:

```text
Env key names
Username hash
Machine hash
Raw command output snippets
Process names for port conflicts
Detailed OS version
```

Default policy is minimal.

---

## 14. Backend service design

### 14.1 Services

```text
api-service
webhook-service
worker-service
dashboard-web
```

### 14.2 API responsibilities

```text
Authentication
Authorization
Organizations
Projects
Policies
Check run ingestion
Dashboard queries
Config validation
Billing
Audit logs
API tokens
```

### 14.3 Webhook responsibilities

```text
Verify signatures.
Deduplicate delivery IDs.
Persist event envelopes.
Enqueue processing jobs.
Return quickly.
```

### 14.4 Worker responsibilities

```text
Process GitHub events.
Sync repository metadata.
Publish GitHub Check Runs.
Aggregate dashboard metrics.
Send Slack alerts later.
Apply retention policies.
Process billing webhooks if separated.
```

---

## 15. API design

Use REST for v1 with OpenAPI documentation.

### 15.1 Authentication

```http
POST /v1/auth/device/start
POST /v1/auth/device/complete
POST /v1/auth/logout
GET  /v1/auth/context
```

### 15.2 Organization-scoped project routes

Prefer org-scoped routes:

```http
GET    /v1/orgs/{orgId}/projects
POST   /v1/orgs/{orgId}/projects
GET    /v1/orgs/{orgId}/projects/{projectId}
PATCH  /v1/orgs/{orgId}/projects/{projectId}
DELETE /v1/orgs/{orgId}/projects/{projectId}
```

### 15.3 Check runs

```http
POST /v1/orgs/{orgId}/projects/{projectId}/check-runs
GET  /v1/orgs/{orgId}/projects/{projectId}/check-runs
GET  /v1/orgs/{orgId}/projects/{projectId}/check-runs/{runId}
```

### 15.4 Metrics

```http
GET /v1/orgs/{orgId}/metrics/overview
GET /v1/orgs/{orgId}/projects/{projectId}/metrics
GET /v1/orgs/{orgId}/projects/{projectId}/recommendations
```

### 15.5 Config

```http
POST /v1/orgs/{orgId}/projects/{projectId}/config/validate
GET  /v1/orgs/{orgId}/projects/{projectId}/config/latest
POST /v1/orgs/{orgId}/projects/{projectId}/config/sync
```

### 15.6 Policies

```http
GET   /v1/orgs/{orgId}/policies/telemetry
PATCH /v1/orgs/{orgId}/policies/telemetry
GET   /v1/orgs/{orgId}/policies/fixers
PATCH /v1/orgs/{orgId}/policies/fixers
```

### 15.7 Integrations

```http
GET  /v1/orgs/{orgId}/integrations
POST /v1/orgs/{orgId}/integrations/github
POST /v1/orgs/{orgId}/integrations/slack
```

---

## 16. Database design

### 16.1 Tenant tables

Every tenant-owned table includes `org_id`.

```sql
create table organizations (
  id uuid primary key,
  name text not null,
  slug text unique not null,
  plan text not null,
  region text,
  data_retention_days integer not null default 180,
  telemetry_policy jsonb not null default '{}',
  privacy_policy jsonb not null default '{}',
  sso_required boolean not null default false,
  created_at timestamptz not null,
  updated_at timestamptz not null
);

create table users (
  id uuid primary key,
  email text unique not null,
  name text,
  created_at timestamptz not null
);

create table memberships (
  id uuid primary key,
  org_id uuid not null references organizations(id),
  user_id uuid not null references users(id),
  role text not null,
  created_at timestamptz not null,
  unique (org_id, user_id)
);

create table projects (
  id uuid primary key,
  org_id uuid not null references organizations(id),
  name text not null,
  slug text not null,
  repo_provider text,
  repo_owner text,
  repo_name text,
  default_branch text,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  unique (org_id, slug)
);
```

### 16.2 Check run tables

```sql
create table check_runs (
  id uuid primary key,
  org_id uuid not null references organizations(id),
  project_id uuid not null references projects(id),
  run_id text not null,
  run_type text not null,
  status text not null,
  branch text,
  commit_sha text,
  cli_version text,
  os text,
  arch text,
  machine_id_hash text,
  username_hash text,
  started_at timestamptz not null,
  completed_at timestamptz,
  duration_ms integer,
  created_at timestamptz not null,
  unique (org_id, project_id, run_id)
);

create table check_results (
  id uuid primary key,
  org_id uuid not null references organizations(id),
  project_id uuid not null references projects(id),
  run_id uuid not null references check_runs(id),
  check_id text not null,
  category text not null,
  severity text not null,
  status text not null,
  evidence jsonb not null default '{}',
  fix_available boolean not null default false,
  fix_plan_id text,
  duration_ms integer,
  created_at timestamptz not null
);
```

Indexes:

```sql
create index idx_check_runs_org_project_created on check_runs(org_id, project_id, created_at desc);
create index idx_check_results_org_project_check on check_results(org_id, project_id, check_id, created_at desc);
create index idx_check_results_org_status on check_results(org_id, status, created_at desc);
```

### 16.3 Aggregates

```sql
create table project_check_daily_rollups (
  id uuid primary key,
  org_id uuid not null references organizations(id),
  project_id uuid not null references projects(id),
  day date not null,
  check_id text not null,
  total_runs integer not null,
  failed_runs integer not null,
  warning_runs integer not null,
  passing_runs integer not null,
  p50_duration_ms integer,
  p95_duration_ms integer,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  unique (org_id, project_id, day, check_id)
);
```

### 16.4 RLS strategy

Production shall enable RLS on tenant-owned tables.

Request flow:

```text
1. API authenticates user.
2. API resolves org_id and role.
3. API sets DB session context for current org/user.
4. DB RLS policies restrict rows to current org.
5. Application still performs role checks.
```

Example policy shape:

```sql
alter table projects enable row level security;

create policy tenant_isolation_projects
on projects
using (org_id = current_setting('app.current_org_id')::uuid);
```

---

## 17. Authorization model

Roles:

| Role       | Permissions                                              |
| ---------- | -------------------------------------------------------- |
| Owner      | Billing, delete org, manage admins, set privacy policies |
| Admin      | Manage members, integrations, projects, org policies     |
| Maintainer | Manage project configs and checks                        |
| Developer  | Upload runs, view project health                         |
| Viewer     | Read-only access                                         |

Every request resolves:

```text
user_id
org_id
role
project scope
policy context
```

Service accounts and CI tokens are separate principals with explicit scopes.

---

## 18. Authentication and tokens

### 18.1 CLI login

Use OAuth 2.0 Device Authorization Grant or browser-based localhost callback.

CLI flow:

```text
1. devdoctor login
2. CLI requests device code.
3. User opens browser and authorizes.
4. CLI receives token.
5. Token stored in OS keychain when available.
6. CLI displays current auth context.
```

### 18.2 Token types

| Token type                | Purpose                                |
| ------------------------- | -------------------------------------- |
| User CLI token            | Developer local uploads and API access |
| CI project token          | Non-interactive CI validation/upload   |
| GitHub installation token | GitHub API access through GitHub App   |
| Slack bot token           | Slack messages                         |
| Internal service token    | Service-to-service calls               |

Token requirements:

```text
Refresh token rotation.
Revocation support.
Per-org/project scopes.
No plaintext storage when OS keychain exists.
Separate CI and user token models.
```

---

## 19. GitHub integration design

### 19.1 Permissions

Start minimal:

```text
Repository metadata: read
Contents: read
Pull requests: read/write only if comments are enabled
Checks: read/write
Issues: write only if recurring issue automation is enabled later
```

### 19.2 Events

```text
pull_request
push
repository
installation
installation_repositories
```

### 19.3 Edge cases

Handle:

```text
Forked PRs
Private repos
Monorepos with multiple .devdoctor.yml files
Renamed repos
Transferred repos
Deleted repos
Default branch changes
Rate limiting
Webhook redelivery
Webhook signature verification
GitHub outages
```

### 19.4 PR output rules

```text
Prefer Check Runs over noisy comments.
Comment only when config changes or validation blocks merge.
Group errors into concise summaries.
Never post secrets or raw command output.
```

---

## 20. Service runtime abstraction

Do not hardcode the internal model to Docker only.

Interface:

```go
type ServiceRuntime interface {
    ID() string
    Detect(ctx context.Context, cfg Config) RuntimeDetection
    IsAvailable(ctx context.Context) CheckResult
    ServiceStatus(ctx context.Context, service string) ServiceStatus
    StartServicePlan(service string) FixPlan
}
```

v1 implementation:

```text
docker_compose
```

Future implementations:

```text
devcontainer
podman_compose
colima
local_process
cloud_dev_env
kubernetes_dev_namespace
```

Positioning:

```text
Dev Containers, Docker Compose, Nix, mise, asdf, and similar tools define or install environments.
DevDoctor verifies that the environment actually works for this repo, on this machine, for this developer.
```

---

## 21. Observability and reliability

### 21.1 Observability

Instrument with traces, metrics, and structured logs.

Track:

```text
Ingestion accepted/rejected counts
Payload rejection reasons
Redaction/blocking events
Upload payload sizes
Check duration by category
Fix success/failure by fixer
Webhook processing latency
Worker retry counts
Queue depth
Dashboard query latency
Tenant authorization denials
CLI crash reports, opt-in only
```

Do not log raw payloads by default.

### 21.2 Reliability patterns

```text
Webhook signature verification
Webhook event deduplication
Idempotent worker jobs
Dead-letter queues
Retry with exponential backoff
Poison message handling
Per-org API rate limits
GitHub/Slack rate-limit handling
Backpressure on ingestion
Request IDs everywhere
```

### 21.3 Idempotency

CLI generates:

```text
run_id: generated once per local run
attempt_id: generated once per upload attempt
idempotency_key: org_id + project_id + run_id
```

Webhook jobs use:

```text
provider_delivery_id + event_type + repository_id
```

---

## 22. Analytics and recommendations

### 22.1 Metrics

```text
Setup success rate
First-run success rate
Median time-to-green
P95 time-to-green
Most common failed checks
Failure trend by project
Failure trend by OS
Config freshness
Recurring blocker count
Fix success rate
```

### 22.2 Time-to-green definition

Default definition:

```text
For a project and anonymized machine hash, time-to-green is the duration from the first failed setup/check run in a session to the first subsequent passing required-check run within 24 hours.
```

If machine hash is disabled:

```text
Use aggregate session IDs generated locally and uploaded without developer identity.
```

### 22.3 Recommendations

Dashboards must be actionable.

Example:

```text
Detected: 12 failed env.required checks in payments-api this week.
Likely cause: .env.example does not include DATABASE_URL.
Recommended action: Add DATABASE_URL placeholder and setup note to .env.example.
Owner: platform team.
Impact target: improve first-run success from 57% to 80%+.
```

Future closed-loop actions:

```text
Open GitHub issue.
Open PR for config/doc update.
Notify repo owner.
Track whether failure rate improves.
```

---

## 23. Privacy model

### 23.1 Defaults

```text
Aggregate analytics by default.
No named developer views by default.
No raw output upload by default.
No env value upload ever.
Env key name upload disabled by default for stricter privacy.
Local-only mode available.
```

### 23.2 Admin policy page

The SaaS shall clearly show:

```text
What is collected.
What is never collected.
What is optional.
What admins can see.
Retention duration.
How to disable upload.
How to revoke CLI tokens.
```

### 23.3 Anti-surveillance guardrails

```text
Avoid productivity rankings by developer.
Avoid individual failure leaderboards.
Avoid hidden machine monitoring.
Show developers what will be uploaded before upload when requested.
```

---

## 24. Supply-chain security

### 24.1 CLI release integrity

Required:

```text
Signed CLI binaries.
Checksums.
SBOMs.
Provenance attestations.
Protected release workflow.
Separate stable, beta, and nightly channels.
Signature verification for auto-update.
Dependency vulnerability scanning.
Pinned GitHub Action versions.
```

### 24.2 Rule-pack integrity

Future signed rule packs require:

```text
Publisher identity.
Signature.
Capability manifest.
Uploadable field manifest.
Version constraints.
Revocation support.
Admin approval.
```

---

## 25. Enterprise readiness placeholders

Do not build all of this in v1, but reserve data model and architecture space for:

```text
SAML/OIDC SSO
SCIM provisioning
Data retention policy per org
Data residency region per org
Audit log export
Legal hold/export
Project-level RBAC
Service accounts
IP allowlisting
Enterprise policy templates
Private deployment later
```

---

## 26. MVP plan

### 26.1 Sharpened beta wedge

MVP positioning:

```text
Make Node + Docker Compose repos setup-clean for new developers.
```

### 26.2 Beta features

Build first:

```text
1. Go CLI.
2. devdoctor init/check/setup/fix.
3. .devdoctor.yml JSON Schema validation.
4. Node version checks.
5. npm/pnpm/yarn checks.
6. Docker Compose runtime checks.
7. Env key checks without value upload.
8. Port checks.
9. Postgres and Redis health checks.
10. Consent-aware fix plans with dry-run.
11. Stable JSON output.
12. Minimal SaaS ingestion.
13. Project dashboard with top failures and trends.
14. Basic time-to-green.
15. GitHub App config validation.
```

Defer:

```text
Slack digest.
Issue automation.
Marketplace plugins.
Enterprise SSO.
Self-hosting.
Kubernetes.
AI features.
```

### 26.3 Phase roadmap

#### Phase 1: Local CLI alpha

```text
No account required.
Works in one repo.
Can initialize config.
Can run checks.
Can produce JSON.
Can show dry-run fixes.
```

#### Phase 2: SaaS beta

```text
Auth.
Organizations.
Projects.
Check-run upload.
Dashboard.
Top failures.
Basic recommendations.
```

#### Phase 3: GitHub workflow

```text
GitHub App.
PR config validation.
Check Runs.
Repo sync.
```

#### Phase 4: Team workflow

```text
Slack digest.
Owner routing.
Recurring blocker detection.
Issue creation.
```

#### Phase 5: Extensibility

```text
Signed org rule packs.
Policy-as-code.
Sandboxed plugins.
Dev Containers.
Nix/mise/asdf support.
```

---

## 27. Test strategy

### 27.1 CLI tests

```text
Golden tests for .devdoctor.yml parsing.
JSON Schema validation tests.
Cross-platform command tests.
Secret canary redaction/blocking tests.
Fix dry-run snapshot tests.
Consent policy tests.
Command execution safety tests.
Dependency graph tests.
Exit code tests.
```

### 27.2 Backend tests

```text
API contract tests from OpenAPI.
Tenant isolation tests.
RLS policy tests.
Role authorization tests.
Ingestion payload rejection tests.
Webhook replay/idempotency tests.
Worker retry tests.
Migration tests.
Dashboard metric correctness tests.
Audit log tests.
```

### 27.3 Security tests

```text
Secret value canaries.
Command injection attempts.
Malicious config fixtures.
Cross-tenant access attempts.
Webhook signature failures.
Token revocation tests.
Dependency scanning.
Release signing verification.
```

---

## 28. Final architecture recommendation

Build DevDoctor as:

```text
Go CLI
  + local-first rule engine
  + structured config parser
  + consent-aware fix engine
  + service runtime abstraction
  + privacy-preserving upload builder
  + offline mode

TypeScript SaaS
  + Next.js dashboard
  + API service
  + webhook service
  + worker service

PostgreSQL
  + org_id on tenant tables
  + RLS enabled in production
  + raw sanitized runs
  + aggregate rollups

Redis
  + queues
  + rate limiting
  + caching

GitHub App
  + repo sync
  + PR config validation
  + Check Runs

Future Slack App
  + digests
  + recurring blocker alerts

Security foundation
  + signed releases
  + data minimization
  + no remote execution
  + strict trust boundaries
  + audit logs
```

The strongest product story is not just: "Here is a dashboard of failures."

The stronger story is:

```text
DevDoctor finds repeated local setup blockers, explains the root cause, recommends the repo/config/doc change, and tracks whether the fix improved onboarding.
```

That makes it a developer-experience platform rather than only a helpful CLI.
