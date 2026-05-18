# Rule Pack Manifest

Rule packs bundle providers, checks, fixers, capabilities, supported platforms, and signature metadata.

## Schema

```yaml
id: devdoctor.node
name: Node.js Provider
version: 0.1.0
publisher: devdoctor
source: builtin
signature:
  required: false
providers:
  - node
  - package_managers
capabilities:
  - process.exec.read_only
  - filesystem.read
  - filesystem.write_local_non_destructive
checks:
  - node.version
  - package_manager.detected
  - package_manager.version
fixers:
  - package_manager.install_deps
supported_platforms:
  - os: darwin
  - os: linux
  - os: windows_wsl
```

## Validation

Manifest validation rejects:

- unknown capabilities
- unknown provider IDs
- unknown check IDs
- unknown fixer IDs
- missing version
- missing publisher
- missing supported platforms

## Versioning

Built-in rule packs follow the CLI release version. Config references may use compatible ranges such as `0.1.x`. Future org-defined and third-party packs should use semantic versions and signed release metadata.

## Signatures

Signature fields are present but signing is not implemented yet. Built-in manifests currently set `signature.required: false` because trust comes from the signed CLI artifact. Org-defined and third-party packs must require signatures before they are allowed to affect execution.

## Built-In Packs

Current built-ins:

- `devdoctor.node`
- `devdoctor.docker_compose`
- `devdoctor.env_files`
- `devdoctor.postgres`
- `devdoctor.redis`
- `devdoctor.git`
