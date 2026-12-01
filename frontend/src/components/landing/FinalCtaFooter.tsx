import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { Button } from "../ui/Button";
import { Section } from "../ui/Section";
import { BrandLogo } from "../ui/BrandLogo";

export function FinalCtaFooter() {
  return (
    <>
      <Section className="pt-8 pb-24">
        <div className="relative overflow-hidden rounded-[2rem] border border-slate-200 dark:border-white/10 bg-white dark:bg-surface-dark p-10 sm:p-16 text-center">
          <div
            className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[620px] h-[280px] rounded-full opacity-25 blur-3xl"
            style={{
              background:
                "linear-gradient(120deg, #38BDF8 0%, #22D3EE 50%, #0284C7 100%)",
            }}
          />
          <div className="relative z-10 max-w-2xl mx-auto space-y-6">
            <h2 className="font-display font-semibold text-4xl sm:text-5xl text-slate-900 dark:text-white tracking-tight">
              Ready to explore the airspace?
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
              Launch the interactive dashboard to run 50K&ndash;300K flights, inspect K-Means
              clusters, filter rules, or test custom departures.
            </p>
            <div className="flex flex-wrap justify-center gap-4 pt-2">
              <Link to="/app">
                <Button variant="primary" size="lg" magnetic>
                  <span>Launch App</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link to="/app/about">
                <Button variant="secondary" size="lg">
                  <span>Read How It Works</span>
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </Section>

      <footer className="border-t border-slate-200/80 dark:border-white/[0.08] py-10 px-4 sm:px-6 text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="sm" showWordmark={false} />
            <span className="font-semibold text-slate-900 dark:text-white">
              SkyPulse · Aviation K-Means &amp; Apriori
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <Link to="/app" className="hover:text-slate-900 dark:hover:text-white">
              Dashboard
            </Link>
            <Link to="/app/clustering" className="hover:text-slate-900 dark:hover:text-white">
              Clustering
            </Link>
            <Link to="/app/rules" className="hover:text-slate-900 dark:hover:text-white">
              Rules Explorer
            </Link>
            <Link to="/app/simulator" className="hover:text-slate-900 dark:hover:text-white">
              Simulator
            </Link>
          </div>

          <div className="font-mono text-[11px]">
            React &middot; TypeScript &middot; FastAPI &middot; scikit-learn &middot; NumPy Apriori
          </div>
        </div>
      </footer>
    </>
  );
}
