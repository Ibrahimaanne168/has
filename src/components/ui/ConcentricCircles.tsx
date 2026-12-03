import React from "react";

interface ConcentricCirclesProps {
  className?: string;
}

/**
 * Motif signature HAS : cercles fins concentriques en haut à droite des bandeaux marine
 * (traits blancs à 10 % et un cercle orange à 40 %).
 */
export function ConcentricCircles({ className = "" }: ConcentricCirclesProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 360 360"
      fill="none"
      className={`pointer-events-none select-none ${className}`}
    >
      <circle
        cx="265"
        cy="85"
        r="78"
        stroke="rgba(255, 255, 255, 0.10)"
        strokeWidth="1.2"
      />
      <circle
        cx="265"
        cy="85"
        r="128"
        stroke="rgba(224, 81, 27, 0.40)"
        strokeWidth="1.4"
      />
      <circle
        cx="265"
        cy="85"
        r="182"
        stroke="rgba(255, 255, 255, 0.10)"
        strokeWidth="1.2"
      />
      <circle
        cx="265"
        cy="85"
        r="242"
        stroke="rgba(255, 255, 255, 0.06)"
        strokeWidth="1"
      />
    </svg>
  );
}
