export interface AuditEvent {
  orgId: string;
  actorId: string;
  action: string;
  targetId?: string;
}

export function buildAuditEvent(event: AuditEvent): AuditEvent {
  return event;
}
