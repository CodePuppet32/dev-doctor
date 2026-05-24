export interface DigestFailure {
  checkId: string;
  message: string;
  count: number;
  projectName?: string;
}

export interface DigestProject {
  name: string;
  healthScore: number | null;
  status: "healthy" | "warning" | "failing" | "unknown";
  dashboardUrl?: string;
  trend?: "improving" | "worsening" | "stable";
}

export interface SlackDigestInput {
  orgName: string;
  projectName?: string;
  dashboardUrl?: string;
  averageHealth: number | null;
  totalProjects: number;
  projectsWithRecentFailures: number;
  topFailures: DigestFailure[];
  projects: DigestProject[];
}

export interface SlackDigestContent {
  text: string;
  blocks: Array<Record<string, unknown>>;
}

const privacyFooter =
  "Privacy: aggregate setup health only. No developer names, machine identifiers, raw evidence, env values, tokens, or DSNs are included.";

export function generateSlackDigestContent(
  input: SlackDigestInput,
): SlackDigestContent {
  const scope = input.projectName
    ? `${input.orgName} / ${input.projectName}`
    : input.orgName;
  const health =
    input.averageHealth === null
      ? "No recent data"
      : `${input.averageHealth}/100`;
  const summary = `${scope} setup health: ${health}. ${input.projectsWithRecentFailures}/${input.totalProjects} projects have recent failures.`;
  const blocks: Array<Record<string, unknown>> = [
    section(`*DevDoctor setup digest*\n${summary}`),
  ];

  if (input.dashboardUrl) {
    blocks.push(section(`<${input.dashboardUrl}|Open DevDoctor dashboard>`));
  }

  if (input.topFailures.length > 0) {
    blocks.push(
      section(`*Top recurring failures*\n${formatFailures(input.topFailures)}`),
    );
  } else {
    blocks.push(
      section(
        "*Top recurring failures*\nNo recurring failures in the current window.",
      ),
    );
  }

  const worsening = input.projects.filter(
    (project) => project.trend === "worsening",
  );
  const improving = input.projects.filter(
    (project) => project.trend === "improving",
  );
  if (worsening.length > 0) {
    blocks.push(
      section(`*New or worsening failures*\n${formatProjects(worsening)}`),
    );
  }
  if (improving.length > 0) {
    blocks.push(section(`*Improving projects*\n${formatProjects(improving)}`));
  }

  blocks.push(section(privacyFooter));

  return {
    text: summary,
    blocks,
  };
}

function section(text: string): Record<string, unknown> {
  return {
    type: "section",
    text: {
      type: "mrkdwn",
      text,
    },
  };
}

function formatFailures(failures: DigestFailure[]): string {
  return failures
    .slice(0, 5)
    .map((failure) => {
      const project = failure.projectName ? `${failure.projectName}: ` : "";
      return `- ${project}${failure.checkId} (${failure.count}) - ${failure.message}`;
    })
    .join("\n");
}

function formatProjects(projects: DigestProject[]): string {
  return projects
    .slice(0, 5)
    .map((project) => {
      const score =
        project.healthScore === null
          ? "no score"
          : `${project.healthScore}/100`;
      const link = project.dashboardUrl
        ? `<${project.dashboardUrl}|${project.name}>`
        : project.name;
      return `- ${link}: ${score} ${project.status}`;
    })
    .join("\n");
}
