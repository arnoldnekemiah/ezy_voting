/**
 * Pure-CSS snowfall. Flake positions come from a fixed formula (not Math.random)
 * so server and client render identically. Hidden for prefers-reduced-motion.
 */
const FLAKES = Array.from({ length: 36 }, (_, i) => {
  const seed = (i * 9301 + 49297) % 233280;
  const r = seed / 233280;
  return {
    left: `${(i * 37 + r * 13) % 100}%`,
    size: 3 + ((i * 7) % 5),
    duration: 9 + ((i * 13) % 12),
    delay: -((i * 17) % 20),
    drift: `${((i * 29) % 60) - 30}px`,
    opacity: 0.35 + ((i * 11) % 50) / 100,
  };
});

export function Snowfall() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {FLAKES.map((f, i) => (
        <span
          key={i}
          className="snowflake absolute top-0 rounded-full bg-white animate-snow"
          style={
            {
              left: f.left,
              width: f.size,
              height: f.size,
              opacity: f.opacity,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              "--drift": f.drift,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
