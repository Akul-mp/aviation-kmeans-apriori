import React, { useRef, useState } from "react";
import { motion } from "framer-motion";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "accent";
  size?: "sm" | "md" | "lg";
  magnetic?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  magnetic = false,
  className = "",
  children,
  ...rest
}: ButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const variants = {
    primary:
      "bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold shadow-lg shadow-sky-500/20",
    accent:
      "bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold shadow-md shadow-sky-500/20",
    secondary:
      "bg-white/80 dark:bg-white/[0.06] hover:bg-white dark:hover:bg-white/[0.11] text-slate-900 dark:text-ink-dark border border-slate-200 dark:border-white/10 backdrop-blur-md",
    ghost:
      "bg-transparent hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-700 dark:text-slate-300",
  };

  const sizes = {
    sm: "px-3 py-1.5 text-xs rounded-xl gap-1.5",
    md: "px-4 py-2 text-xs rounded-xl gap-2",
    lg: "px-6 py-3 text-sm rounded-full gap-2",
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!magnetic || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.16;
    setOffset({ x: dx, y: dy });
  };

  const handleMouseLeave = () => {
    if (magnetic) setOffset({ x: 0, y: 0 });
  };

  return (
    <motion.button
      ref={ref}
      animate={magnetic ? { x: offset.x, y: offset.y } : undefined}
      transition={{ type: "spring", stiffness: 320, damping: 20 }}
      whileTap={{ scale: 0.97 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`inline-flex items-center justify-center transition-all disabled:opacity-50 disabled:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${variants[variant]} ${sizes[size]} ${className}`}
      {...(rest as Record<string, unknown>)}
    >
      {children}
    </motion.button>
  );
}
