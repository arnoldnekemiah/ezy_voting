const COLORS = ["#f5b301", "#dc3545", "#16a34a", "#ffffff", "#fcc93a"];

/** Deterministic pseudo-random burst (pure render, no Math.random). */
const PIECES = Array.from({ length: 70 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453;
  const r1 = a - Math.floor(a);
  const b = Math.sin(i * 78.233) * 12345.6789;
  const r2 = b - Math.floor(b);
  return {
    dx: `${Math.round((r1 - 0.5) * 420)}px`,
    dy: `${Math.round(260 + r2 * 340)}px`,
    rot: `${Math.round(360 + r1 * 720)}deg`,
    delay: `${Math.round(r2 * 250)}ms`,
    color: COLORS[i % COLORS.length],
    w: 6 + Math.round(r1 * 6),
    h: 8 + Math.round(r2 * 8),
    round: i % 3 === 0,
  };
});

export function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-1/4 z-50 flex justify-center">
      <div className="relative h-0 w-0">
        {PIECES.map((p, i) => (
          <span
            key={i}
            className="absolute animate-confetti"
            style={
              {
                width: p.w,
                height: p.h,
                background: p.color,
                borderRadius: p.round ? "9999px" : "2px",
                animationDelay: p.delay,
                "--dx": p.dx,
                "--dy": p.dy,
                "--rot": p.rot,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
