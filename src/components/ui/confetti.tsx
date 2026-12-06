"use client";

import { useMemo } from "react";

const COLORS = ["#203fbe", "#13a38a", "#f5b700", "#4d8bff", "#ff6b6b", "#0b1f66"];

/** A short burst of confetti over its parent (which must be position: relative). Off for reduced motion. */
export function Confetti({ pieces = 36 }: { pieces?: number }) {
  const bits = useMemo(
    () =>
      Array.from({ length: pieces }, (_, i) => {
        const r = (n: number) => {
          const x = Math.sin(i * 9301 + n * 49297) * 233280;
          return x - Math.floor(x);
        };
        return {
          left: `${r(1) * 100}%`,
          color: COLORS[i % COLORS.length],
          delay: `${r(2) * 0.25}s`,
          dur: `${1.1 + r(3) * 0.9}s`,
          drift: `${(r(4) - 0.5) * 140}px`,
          spin: `${(r(5) > 0.5 ? 1 : -1) * (360 + r(6) * 540)}deg`,
          w: 6 + Math.round(r(7) * 4),
          round: r(8) > 0.7,
        };
      }),
    [pieces],
  );
  return (
    <div aria-hidden="true" className="confetti pointer-events-none absolute inset-0 overflow-hidden">
      {bits.map((b, i) => (
        <span
          key={i}
          style={
            {
              left: b.left,
              background: b.color,
              width: b.w,
              height: b.round ? b.w : b.w * 1.6,
              borderRadius: b.round ? 999 : 2,
              animationDelay: b.delay,
              animationDuration: b.dur,
              "--drift": b.drift,
              "--spin": b.spin,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
