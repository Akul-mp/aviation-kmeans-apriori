import React, { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowUpRight, ArrowDown } from "lucide-react";
import { Button } from "../ui/Button";

const MARQUEE_ITEMS = [
  "K-Means Clustering",
  "Bitwise Apriori",
  "Lift & Confidence",
  "Silhouette Score",
  "100K+ Flights",
  "PCA Projection",
  "Hidden Pattern Discovery",
  "Live Risk Simulator",
];

export function HeroSection() {
  const [mouse, setMouse] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setMouse({ x: nx, y: ny });
  };

  return (
    <section
      onMouseMove={handleMouseMove}
      className="relative min-h-[92vh] pt-32 pb-12 overflow-hidden flex flex-col justify-between bg-grain"
    >
      {/* Stratospheric Sky Ambient Glow Ribbon */}
      <div
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[1080px] h-[520px] rounded-full opacity-22 dark:opacity-22 blur-3xl transition-transform duration-500 ease-out"
        style={{
          transform: `translate(calc(-50% + ${mouse.x * 32}px), ${mouse.y * 22}px)`,
          background:
            "linear-gradient(120deg, rgba(56,189,248,0.5) 0%, rgba(45,212,191,0.38) 52%, rgba(2,132,199,0.45) 100%)",
        }}
      />

      {/* Animated Curved Flight-Path & Parallax Clouds SVG (framed cleanly behind/around copy) */}
      <div
        className="pointer-events-none absolute inset-x-0 top-16 bottom-20 flex items-center justify-center opacity-50 dark:opacity-75"
        style={{
          transform: `translate(${mouse.x * -16}px, ${mouse.y * -10}px)`,
          transition: "transform 400ms ease-out",
        }}
      >
        <svg
          viewBox="0 0 1200 520"
          className="w-full max-w-6xl h-auto"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="flightRibbon" x1="60" y1="450" x2="1140" y2="60" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0284C7" stopOpacity="0.25" />
              <stop offset="55%" stopColor="#38BDF8" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#2DD4BF" stopOpacity="0.85" />
            </linearGradient>
          </defs>

          {/* Parallax Clouds placed near outer edges */}
          <motion.g
            animate={{ x: [0, 20, 0] }}
            transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
            opacity="0.2"
          >
            <path
              d="M90 365h140a20 20 0 0 0 0-40 28 28 0 0 0-52-10 22 22 0 0 0-40 12 18 18 0 0 0-48 38Z"
              fill="currentColor"
              className="text-sky-400"
            />
            <path
              d="M910 135h155a22 22 0 0 0 0-44 30 30 0 0 0-56-10 24 24 0 0 0-44 12 20 20 0 0 0-55 42Z"
              fill="currentColor"
              className="text-cyan-400"
            />
          </motion.g>

          {/* Sweeping lower-to-upper-right horizon arc that frames rather than crosses the headline */}
          <path
            id="hero-flight-arc"
            d="M 40 445 C 320 475, 860 390, 1155 72"
            stroke="url(#flightRibbon)"
            strokeWidth="2.5"
            strokeDasharray="7 7"
            strokeLinecap="round"
          />

          {/* Cluster Nodes along arc */}
          <circle cx="190" cy="456" r="5" fill="#38BDF8" fillOpacity="0.75" />
          <circle cx="720" cy="396" r="5" fill="#22D3EE" fillOpacity="0.75" />
          <circle cx="1055" cy="180" r="5.5" fill="#2DD4BF" fillOpacity="0.85" />

          {/* Airplane animated smoothly along path */}
          <g>
            <animateMotion
              dur="12s"
              repeatCount="indefinite"
              rotate="auto"
              path="M 40 445 C 320 475, 860 390, 1155 72"
            />
            <path
              d="M -15 -5 L 15 0 L -15 5 L -9 0 Z"
              fill="#0EA5E9"
              stroke="#FFFFFF"
              strokeWidth="1.2"
            />
          </g>
        </svg>
      </div>

      {/* Main Editorial Copy */}
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 text-center my-auto pt-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-slate-200 dark:border-white/15 bg-white/85 dark:bg-white/[0.06] backdrop-blur-md text-xs font-medium text-slate-700 dark:text-slate-200 mb-6 shadow-sm"
        >
          <span className="w-2 h-2 rounded-full bg-sky-400" />
          <span>Big Data Flight Intelligence &middot; K-Means + Bitwise Apriori</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, clipPath: "inset(0 0 100% 0)", y: 24 }}
          animate={{ opacity: 1, clipPath: "inset(0 0 0% 0)", y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="font-display font-semibold text-5xl sm:text-7xl lg:text-[5.25rem] leading-[1.03] tracking-tight text-slate-900 dark:text-white"
        >
          Predict delays{" "}
          <span className="italic bg-gradient-to-r from-sky-400 via-cyan-300 to-teal-300 bg-clip-text text-transparent">
            before
          </span>{" "}
          they happen.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.18 }}
          className="mt-6 text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed"
        >
          Segment 100,000+ flights into operational regimes with K-Means clustering, uncover hidden
          weather and congestion triggers with cluster-wise Apriori, and score delay risk live.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-9 flex flex-wrap items-center justify-center gap-4"
        >
          <Link to="/app">
            <Button variant="primary" size="lg" magnetic>
              <span>Launch App</span>
              <ArrowUpRight className="w-4 h-4" />
            </Button>
          </Link>
          <a
            href="#how-it-works"
            onClick={(e) => {
              e.preventDefault();
              document.querySelector("#how-it-works")?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            <Button variant="secondary" size="lg" magnetic>
              <span>See how it works</span>
              <ArrowDown className="w-4 h-4" />
            </Button>
          </a>
        </motion.div>
      </div>

      {/* Scrolling Keyword Marquee */}
      <div className="relative z-10 mt-14 border-y border-slate-200/80 dark:border-white/[0.08] bg-white/60 dark:bg-white/[0.03] backdrop-blur-sm py-3.5 overflow-hidden">
        <div className="animate-marquee flex items-center gap-10 text-xs sm:text-sm font-medium tracking-wide text-slate-600 dark:text-slate-400 uppercase">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span key={idx} className="flex items-center gap-10 whitespace-nowrap">
              <span>{item}</span>
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
