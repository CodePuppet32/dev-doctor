export function AnimatedBackground() {
  return (
    <div aria-hidden="true" className="animated-background">
      <div className="background-grid" />
      <div className="background-scanline" />
      <div className="background-waves">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}
