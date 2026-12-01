import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle({
  darkMode,
  onToggle,
}: {
  darkMode: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={darkMode ? "Switch to light theme" : "Switch to dark theme"}
      title={darkMode ? "Switch to light theme" : "Switch to dark theme"}
      className="relative w-10 h-10 rounded-xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/[0.05] hover:bg-slate-100 dark:hover:bg-white/[0.1] flex items-center justify-center text-slate-700 dark:text-slate-200 transition-colors overflow-hidden"
    >
      <AnimatePresence mode="wait" initial={false}>
        {darkMode ? (
          <motion.span
            key="moon"
            initial={{ rotate: -60, scale: 0.5, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: 60, scale: 0.5, opacity: 0 }}
            transition={{ duration: 0.22 }}
          >
            <Sun className="w-4 h-4 text-amber-300" />
          </motion.span>
        ) : (
          <motion.span
            key="sun"
            initial={{ rotate: 60, scale: 0.5, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: -60, scale: 0.5, opacity: 0 }}
            transition={{ duration: 0.22 }}
          >
            <Moon className="w-4 h-4 text-sky-600" />
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
