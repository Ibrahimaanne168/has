import React from "react";

interface ConcentricCirclesProps {
  className?: string;
  variant?: "corner" | "center";
}

/**
 * Motif signature HAS : cercles fins concentriques sur les fonds marine
 * (traits blancs à 8-10 % et un cercle orange à 40 %).
 */
export function ConcentricCircles({
  className = "",
  variant = "corner",
}: ConcentricCirclesProps) {
  const cx = variant === "center" ? 180 : 265;
  const cy = variant === "center" ? 180 : 85;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 360 360"
      fill="none"
      overflow="visible"
      className={`pointer-events-none select-none overflow-visible ${className}`}
    >
      <circle
        cx={cx}
        cy={cy}
        r="78"
        stroke="rgba(255, 255, 255, 0.10)"
        strokeWidth="1.2"
      />
      <circle
        cx={cx}
        cy={cy}
        r="128"
        stroke="rgba(224, 81, 27, 0.40)"
        strokeWidth="1.4"
      />
      <circle
        cx={cx}
        cy={cy}
        r="182"
        stroke="rgba(255, 255, 255, 0.10)"
        strokeWidth="1.2"
      />
      <circle
        cx={cx}
        cy={cy}
        r="242"
        stroke="rgba(255, 255, 255, 0.06)"
        strokeWidth="1"
      />
    </svg>
  );
}
