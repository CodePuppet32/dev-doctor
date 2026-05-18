export function StackBadges({ stacks }: { stacks: string[] }) {
  if (stacks.length === 0) {
    return <p className="muted">No stack tags yet.</p>;
  }
  return (
    <div className="badge-row" aria-label="Detected stack">
      {stacks.map((stack) => (
        <span className="stack-badge" key={stack}>
          {stack}
        </span>
      ))}
    </div>
  );
}
