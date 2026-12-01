import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { ThemeToggle } from "../ui/Toggle";
import { Button } from "../ui/Button";
import { BrandLogo } from "../ui/BrandLogo";

const LINKS = [
  { label: "Features", href: "#features" },
  { label: "How it Works", href: "#how-it-works" },
  { label: "Demo", href: "#demo" },
  { label: "About", href: "/app/about", isRoute: true },
];

export function LandingNavbar() {
  const { darkMode, toggleDarkMode } = useApp();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleAnchor = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!href.startsWith("#")) return;
    e.preventDefault();
    setMobileOpen(false);
    const el = document.querySelector(href);
    el?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <>
      <div className="fixed top-4 left-0 right-0 z-40 px-4 flex justify-center pointer-events-none">
        <motion.nav
          animate={{
            width: scrolled ? "min(860px, 100%)" : "min(1120px, 100%)",
            paddingLeft: scrolled ? "16px" : "22px",
            paddingRight: scrolled ? "16px" : "22px",
          }}
          transition={{ type: "spring", stiffness: 260, damping: 28 }}
          className={`pointer-events-auto flex items-center justify-between py-2.5 rounded-full border transition-colors duration-300 ${
            scrolled
              ? "bg-white/80 dark:bg-surface-dark/80 backdrop-blur-xl border-slate-200/80 dark:border-white/12 shadow-xl shadow-slate-950/15"
              : "bg-white/55 dark:bg-white/[0.04] backdrop-blur-md border-slate-200/60 dark:border-white/[0.08]"
          }`}
        >
          {/* Logo */}
          <Link to="/">
            <BrandLogo size="md" />
          </Link>

          {/* Desktop Links */}
          <div className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-600 dark:text-slate-300">
            {LINKS.map((l) =>
              l.isRoute ? (
                <Link
                  key={l.label}
                  to={l.href}
                  className="hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  {l.label}
                </Link>
              ) : (
                <a
                  key={l.label}
                  href={l.href}
                  onClick={(e) => handleAnchor(e, l.href)}
                  className="hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  {l.label}
                </a>
              )
            )}
          </div>

          {/* Right CTAs */}
          <div className="flex items-center gap-2">
            <ThemeToggle darkMode={darkMode} onToggle={toggleDarkMode} />
            <Link to="/app" className="hidden sm:inline-flex">
              <Button variant="primary" size="sm" magnetic className="rounded-full px-4 py-2">
                <span>Launch App</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="md:hidden p-2 rounded-full border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </motion.nav>
      </div>

      {/* Full-Screen Animated Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-50 bg-white/95 dark:bg-canvas-dark/95 backdrop-blur-2xl flex flex-col justify-between p-6 md:hidden"
          >
            <div className="flex items-center justify-between">
              <span className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                SkyPulse
              </span>
              <button
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="p-2.5 rounded-full border border-slate-200 dark:border-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col gap-5">
              {LINKS.map((l, idx) =>
                l.isRoute ? (
                  <motion.div
                    key={l.label}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * idx }}
                  >
                    <Link
                      to={l.href}
                      onClick={() => setMobileOpen(false)}
                      className="text-3xl font-display font-semibold text-slate-900 dark:text-white"
                    >
                      {l.label}
                    </Link>
                  </motion.div>
                ) : (
                  <motion.a
                    key={l.label}
                    href={l.href}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * idx }}
                    onClick={(e) => handleAnchor(e, l.href)}
                    className="text-3xl font-display font-semibold text-slate-900 dark:text-white"
                  >
                    {l.label}
                  </motion.a>
                )
              )}
            </div>

            <Link to="/app" onClick={() => setMobileOpen(false)}>
              <Button variant="primary" size="lg" className="w-full justify-center">
                <span>Launch App</span>
                <ArrowUpRight className="w-4 h-4" />
              </Button>
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
