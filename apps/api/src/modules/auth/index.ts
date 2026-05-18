export interface AuthPlaceholder {
  supports: ["oauth_device_flow", "ci_project_tokens", "service_tokens"];
}

export const authPlaceholder: AuthPlaceholder = {
  supports: ["oauth_device_flow", "ci_project_tokens", "service_tokens"],
};
