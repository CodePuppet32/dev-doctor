export type MarketingIconName =
  | "activity"
  | "alert"
  | "arrow"
  | "audit"
  | "check"
  | "cloudOff"
  | "code"
  | "dashboard"
  | "database"
  | "docker"
  | "env"
  | "git"
  | "key"
  | "lock"
  | "node"
  | "python"
  | "shield"
  | "terminal"
  | "users"
  | "workflow";

const iconPaths: Record<MarketingIconName, string[]> = {
  activity: ["M4 12h4l2-6 4 12 2-6h4"],
  alert: ["M12 4 3.5 19h17L12 4Z", "M12 9v4", "M12 16h.01"],
  arrow: ["M5 12h14", "M13 6l6 6-6 6"],
  audit: ["M8 5h8", "M7 9h10", "M7 13h6", "M7 17h4", "M5 3h14v18H5z"],
  check: ["M20 6 9 17l-5-5"],
  cloudOff: ["M4 17h11", "M20 17h-1", "M7 7.8A6 6 0 0 1 18 12", "M3 3l18 18"],
  code: ["M9 18 3 12l6-6", "M15 6l6 6-6 6"],
  dashboard: ["M4 13h7V4H4z", "M13 20h7V4h-7z", "M4 20h7v-5H4z"],
  database: [
    "M5 7c0-2 14-2 14 0s-14 2-14 0Z",
    "M5 7v10c0 2 14 2 14 0V7",
    "M5 12c0 2 14 2 14 0",
  ],
  docker: [
    "M4 14h16l-2 4H8l-4-4Z",
    "M7 10h3v3H7z",
    "M11 10h3v3h-3z",
    "M11 6h3v3h-3z",
    "M15 10h3v3h-3z",
  ],
  env: ["M5 4h14v16H5z", "M8 8h8", "M8 12h5", "M8 16h8"],
  git: ["M7 7h10v10H7z", "M7 7 4 4", "M17 7l3-3", "M17 17l3 3", "M9 9h6v6H9z"],
  key: [
    "M14 8a4 4 0 1 0-2.6 3.8L4 19v2h3l1-1h2v-2h2l2.2-2.2A4 4 0 0 0 14 8Z",
    "M16 6h.01",
  ],
  lock: ["M7 10h10v10H7z", "M9 10V8a3 3 0 0 1 6 0v2", "M12 14v3"],
  node: [
    "M12 3 20 7.5v9L12 21l-8-4.5v-9L12 3Z",
    "M9 10v4",
    "M15 10v4",
    "M9 14h6",
  ],
  python: [
    "M8 12h8a4 4 0 0 0 0-8h-4a4 4 0 0 0-4 4v8",
    "M16 12H8a4 4 0 0 0 0 8h4a4 4 0 0 0 4-4V8",
    "M11 7h.01",
    "M13 17h.01",
  ],
  shield: ["M12 3 19 6v6c0 5-3 8-7 9-4-1-7-4-7-9V6l7-3Z", "M9 12l2 2 4-5"],
  terminal: ["M5 7l5 5-5 5", "M12 17h7"],
  users: [
    "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
    "M17 12a3 3 0 1 0 0-6",
    "M3 20a6 6 0 0 1 12 0",
    "M14 20a5 5 0 0 1 7 0",
  ],
  workflow: ["M5 6h6v6H5z", "M13 12h6v6h-6z", "M11 9h4v3"],
};

export function MarketingIcon({
  name,
  className = "",
}: {
  name: MarketingIconName;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      {iconPaths[name].map((d) => (
        <path d={d} key={d} />
      ))}
    </svg>
  );
}
