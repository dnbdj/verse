import { useId } from "react";

/** The Suno mark: a warm sun, drawn locally so no remote image is fetched. */
export function SunoMark({ size = 16 }: { size?: number }) {
  // The mark appears in the sidebar and on the Suno card at the same time, so each
  // copy needs its own gradient id.
  const gradientId = `suno-sun-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  // Rays are short and thick on purpose: at the sidebar's 11px they have to
  // survive antialiasing as separate spokes rather than fading into a smudge.
  const rays = Array.from({ length: 8 }, (_, index) => {
    const angle = (index * Math.PI) / 4;
    const round = (value: number) => Math.round(value * 100) / 100;
    return {
      x1: round(12 + Math.cos(angle) * 7.1),
      y1: round(12 + Math.sin(angle) * 7.1),
      x2: round(12 + Math.cos(angle) * 10.3),
      y2: round(12 + Math.sin(angle) * 10.3),
    };
  });

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <defs>
        <linearGradient id={gradientId} x1="4" y1="4" x2="20" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffc061" />
          <stop offset="1" stopColor="#ff8a3d" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="5.3" fill={`url(#${gradientId})`} />
      {rays.map((ray, index) => (
        <line
          key={index}
          x1={ray.x1}
          y1={ray.y1}
          x2={ray.x2}
          y2={ray.y2}
          stroke={`url(#${gradientId})`}
          strokeWidth="3"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}
