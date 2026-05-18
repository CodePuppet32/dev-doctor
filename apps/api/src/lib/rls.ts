export interface TenantScopedEntity {
  org_id: string;
}

export function assertOrgScoped<T extends TenantScopedEntity>(
  entity: T,
  orgId: string,
): T {
  if (entity.org_id !== orgId) {
    throw new Error("tenant scope mismatch");
  }
  return entity;
}

export function requireOrgId(orgId: string | undefined): string {
  if (!orgId) {
    throw new Error("org_id is required for tenant-owned access");
  }
  return orgId;
}
