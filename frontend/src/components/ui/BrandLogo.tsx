import React from "react";

export function BrandLogo({
  size = "md",
  showWordmark = true,
}: {
  size?: "sm" | "md";
  showWordmark?: boolean;
}) {
  const dim = size === "sm" ? 26 : 32;

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className="inline-flex items-center justify-center rounded-xl bg-slate-900 dark:bg-[#0D1628] border border-slate-800 dark:border-sky-400/25 shadow-sm shrink-0"
        style={{ width: dim, height: dim }}
      >
        <svg
          width={size === "sm" ? 16 : 20}
          height={size === "sm" ? 16 : 20}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          {/* Horizon radar arc */}
          <path
            d="M3.5 16.5C7 10.5 13 7.5 20.5 7.5"
            stroke="#38BDF8"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeOpacity="0.65"
          />
          {/* Geometric swept wing vector */}
          <path
            d="M5 17.5L19.5 6.5L14.5 17.5L11.5 14L5 17.5Z"
            fill="#F8FAFC"
          />
          {/* Telemetry beacon dot */}
          <circle cx="19.5" cy="6.5" r="2" fill="#38BDF8" />
        </svg>
      </span>
      {showWordmark && (
        <span className="font-display font-semibold text-base tracking-tight text-slate-900 dark:text-white">
          SkyPulse
        </span>
      )}
    </span>
  );
}
