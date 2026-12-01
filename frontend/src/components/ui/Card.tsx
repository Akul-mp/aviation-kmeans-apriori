import React, { useState } from "react";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
  glow?: boolean;
}

export function Card({
  children,
  className = "",
  interactive = false,
  glow = false,
}: CardProps) {
  const [coords, setCoords] = useState({ x: 50, y: 50, active: false });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!glow) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setCoords({ x, y, active: true });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={() => glow && setCoords((c) => ({ ...c, active: false }))}
      className={`relative overflow-hidden rounded-card bg-white dark:bg-surface-dark border border-slate-200/80 dark:border-white/[0.08] shadow-sm ${
        interactive
          ? "transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:border-sky-300/60 dark:hover:border-sky-400/30"
          : ""
      } ${className}`}
    >
      {glow && coords.active && (
        <div
          className="pointer-events-none absolute inset-0 opacity-60 transition-opacity duration-300"
          style={{
            background: `radial-gradient(280px circle at ${coords.x}% ${coords.y}%, rgba(56, 189, 248, 0.12), transparent 70%)`,
          }}
        />
      )}
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

export function ChartCard({
  title,
  subtitle,
  right,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={`p-6 flex flex-col ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white tracking-tight">
            {title}
          </h3>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
          )}
        </div>
        {right && <div>{right}</div>}
      </div>
      <div className="flex-1 min-h-0">{children}</div>
    </Card>
  );
}
