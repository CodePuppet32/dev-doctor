const providers = [
  "",
  "node",
  "docker_compose",
  "env_files",
  "postgres",
  "redis",
  "git",
  "python_runtime",
  "python_environment",
  "python_package_manager",
  "python_quality",
  "python_framework",
  "python_migrations",
  "python_workspace",
];

const statuses = ["", "pass", "fail", "skip", "error", "not_applicable"];
const severities = ["", "info", "warning", "error", "critical"];
const runTypes = ["", "check", "setup", "ci_validate"];

export interface RunFilterValues {
  provider_id?: string;
  status?: string;
  severity?: string;
  run_type?: string;
  profile?: string;
  branch?: string;
  from?: string;
  to?: string;
}

export function RunFilters({ values }: { values: RunFilterValues }) {
  return (
    <form className="filter-form" aria-label="Run filters" method="get">
      <label>
        Provider
        <select name="provider_id" defaultValue={values.provider_id ?? ""}>
          {providers.map((provider) => (
            <option key={provider || "all"} value={provider}>
              {provider || "All providers"}
            </option>
          ))}
        </select>
      </label>
      <label>
        Status
        <select name="status" defaultValue={values.status ?? ""}>
          {statuses.map((status) => (
            <option key={status || "all"} value={status}>
              {status || "Any status"}
            </option>
          ))}
        </select>
      </label>
      <label>
        Severity
        <select name="severity" defaultValue={values.severity ?? ""}>
          {severities.map((severity) => (
            <option key={severity || "all"} value={severity}>
              {severity || "Any severity"}
            </option>
          ))}
        </select>
      </label>
      <label>
        Run type
        <select name="run_type" defaultValue={values.run_type ?? ""}>
          {runTypes.map((runType) => (
            <option key={runType || "all"} value={runType}>
              {runType || "Any type"}
            </option>
          ))}
        </select>
      </label>
      <label>
        Profile
        <input
          name="profile"
          placeholder="default"
          defaultValue={values.profile ?? ""}
        />
      </label>
      <label>
        Branch
        <input name="branch" defaultValue={values.branch ?? ""} />
      </label>
      <label>
        From
        <input name="from" type="date" defaultValue={dateInput(values.from)} />
      </label>
      <label>
        To
        <input name="to" type="date" defaultValue={dateInput(values.to)} />
      </label>
      <button type="submit">Apply</button>
    </form>
  );
}

function dateInput(value?: string): string {
  return value?.slice(0, 10) ?? "";
}
