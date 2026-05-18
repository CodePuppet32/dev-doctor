export function orgPath(orgId: string): string {
  return `/orgs/${encodeURIComponent(orgId)}`;
}
