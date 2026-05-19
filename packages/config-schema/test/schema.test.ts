import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { parseAndValidateConfig } from "../src/index.js";

const here = dirname(fileURLToPath(import.meta.url));
const example = readFileSync(
  join(here, "../src/examples/devdoctor.example.yml"),
  "utf8",
);

describe("config schema", () => {
  it("accepts the bundled valid example", () => {
    expect(parseAndValidateConfig(example).project.name).toBe("payments-api");
  });

  it("rejects unknown top-level fields", () => {
    expect(() => parseAndValidateConfig("version: 1\nwat: true\n")).toThrow(
      /unknown top-level field: wat/,
    );
  });

  it("allows x-* top-level extensions", () => {
    expect(
      parseAndValidateConfig(
        "version: 1\nproject:\n  name: demo\nx-team:\n  owner: platform\n",
      ).project.name,
    ).toBe("demo");
  });

  it("rejects unknown check ids", () => {
    expect(() =>
      parseAndValidateConfig(
        "version: 1\nproject:\n  name: demo\nchecks:\n  - id: nope\n    severity: error\n",
      ),
    ).toThrow();
  });

  it("rejects unknown provider ids", () => {
    expect(() =>
      parseAndValidateConfig(
        "version: 1\nproject:\n  name: demo\nproviders:\n  enabled:\n    - nope\n",
      ),
    ).toThrow();
  });

  it("accepts a Python provider config", () => {
    const cfg = parseAndValidateConfig(`
version: 1
project:
  name: python-api
providers:
  enabled:
    - python_runtime
    - python_environment
    - python_package_manager
    - pyproject
rule_packs:
  - id: devdoctor.python
    version: "0.1.x"
    source: builtin
runtime:
  python:
    version: ">=3.11,<3.13"
    sources:
      - pyproject_requires_python
      - python_version_file
    required: true
python:
  environment:
    manager: auto
    path: ".venv"
    require_active: true
  package_manager:
    preferred: uv
    allowed:
      - uv
      - poetry
      - pip
      - pip_tools
  quality:
    lint:
      tool: ruff
      command:
        argv: ["uv", "run", "ruff", "check", "."]
        risk: repo_command_requires_consent
checks:
  - id: python.runtime.available
    severity: error
  - id: python.pyproject.valid
    severity: error
reporting:
  upload_dependency_names: false
`);
    expect(cfg.providers.enabled).toContain("python_runtime");
    expect(cfg.python.package_manager.preferred).toBe("uv");
  });

  it("rejects unknown Python check ids", () => {
    expect(() =>
      parseAndValidateConfig(
        "version: 1\nproject:\n  name: demo\nchecks:\n  - id: python.nope\n    severity: error\n",
      ),
    ).toThrow();
  });

  it("rejects rule packs without versions", () => {
    expect(() =>
      parseAndValidateConfig(
        "version: 1\nproject:\n  name: demo\nrule_packs:\n  - id: devdoctor.node\n    source: builtin\n",
      ),
    ).toThrow();
  });

  it("requires explicit shell mode for shell scripts", () => {
    expect(() =>
      parseAndValidateConfig(
        "version: 1\nproject:\n  name: demo\ncommands:\n  bad:\n    command:\n      script: echo hi\n    risk: repo_command_requires_consent\n",
      ),
    ).toThrow(/either argv or explicit shell/);
  });

  it("rejects unknown command approval modes", () => {
    expect(() =>
      parseAndValidateConfig(`
version: 1
project:
  name: demo
commands:
  install:
    command:
      argv: ["pnpm", "install"]
    risk: repo_command_requires_consent
    approval: sometimes
`),
    ).toThrow();
  });

  it("accepts the same command approval modes as the Go validator", () => {
    for (const mode of [
      "not_required",
      "first_run",
      "always",
      "typed",
      "manual_only",
      "every_run",
      "never",
    ]) {
      expect(
        parseAndValidateConfig(`
version: 1
project:
  name: demo
commands:
  install:
    command:
      argv: ["pnpm", "install"]
    risk: repo_command_requires_consent
    approval: ${mode}
`).commands.install?.approval,
      ).toBe(mode);
    }
  });
});
