export interface GitHubWebhookJob {
  deliveryId: string;
  event: string;
  receivedAt: string;
}

export function buildGitHubWebhookJob(input: {
  deliveryId: string;
  event: string;
}): GitHubWebhookJob {
  return {
    deliveryId: input.deliveryId,
    event: input.event,
    receivedAt: new Date().toISOString(),
  };
}
