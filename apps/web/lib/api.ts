export interface Project {
  id: string;
  name: string;
  slug: string;
}

export interface CheckRun {
  id: string;
  run_id: string;
  run_type: string;
  status: string;
  profile_name?: string | null;
  summary: Record<string, number>;
  stack_tags: string[];
  providers: Array<{ id?: string }>;
  created_at: string;
  started_at: string;
  completed_at: string;
  duration_ms?: number | null;
  results?: CheckResult[];
}

export interface CheckResult {
  id: string;
  check_id: string;
  provider_id?: string | null;
  category: string;
  status: string;
  severity: string;
  message: string;
  fix_available: boolean;
  fix_risk?: string | null;
  evidence: Array<{ key?: string; sensitivity?: string }>;
}

export interface TopFailure {
  checkId: string;
  providerId?: string | null;
  category?: string | null;
  severity: string;
  count: number;
  recommendation: string;
}

export interface Health {
  score: number | null;
  status: "healthy" | "warning" | "failing" | "unknown";
  label: string;
  recentRuns: CheckRun[];
  topFailures: TopFailure[];
  stackTags: string[];
}

export interface OrgDashboard {
  totalProjects: number;
  projectsWithRecentFailures: number;
  averageSetupHealth: number | null;
  topFailures: TopFailure[];
  recentRuns: CheckRun[];
}

const baseUrl = (
  process.env.DEVDOCTOR_API_URL ?? "http://localhost:4000"
).replace(/\/$/, "");

export async function apiGet<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${baseUrl}${path}`, { cache: "no-store" });
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export function apiBaseUrl(): string {
  return baseUrl;
}
