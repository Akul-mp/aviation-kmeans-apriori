import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  SlidersHorizontal,
  Play,
  Layers,
  TableProperties,
  PlaneTakeoff,
  ArrowRight,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  BookOpen,
} from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";

const HOW_TO_STEPS = [
  {
    step: 1,
    title: "Choose the data size",
    description:
      "Open Advanced settings to select 10K–300K simulated flights or upload your own CSV.",
    icon: SlidersHorizontal,
  },
  {
    step: 2,
    title: "Click Run Pipeline",
    description:
      "The backend groups flights into operational regimes and mines delay rules automatically.",
    icon: Play,
  },
  {
    step: 3,
    title: "Explore flight groups",
    description:
      "Open K-Means Clustering to see calm routes, peak hubs, and storm disruptions separated.",
    icon: Layers,
  },
  {
    step: 4,
    title: "Check the rules",
    description:
      "Use Rules Explorer to inspect exact weather, hub, and cascade triggers behind delays.",
    icon: TableProperties,
  },
  {
    step: 5,
    title: "Try the simulator",
    description:
      "Test any custom departure in Flight Risk Simulator to score delay risk live.",
    icon: PlaneTakeoff,
  },
];

const GLOSSARY = [
  {
    term: "Cluster (Flight Group)",
    meaning:
      "A group of flights sharing similar operating conditions—distance, hour, weather, congestion, taxi time, and inbound delay.",
  },
  {
    term: "Silhouette Score",
    meaning:
      "Measures how cleanly flight groups are separated (-1 to 1). Higher scores mean tighter, clearer clusters.",
  },
  {
    term: "Support",
    meaning:
      "How frequently a rule's conditions and delay outcome occur together across a flight group.",
  },
  {
    term: "Confidence",
    meaning:
      "The likelihood of a delay once the rule's conditions occur—for example, 80% means 4 out of 5 matching flights delay.",
  },
  {
    term: "Lift",
    meaning:
      "Risk multiplier over random chance. A 3.5x lift means delays are 3.5 times more likely under those conditions.",
  },
];

const FAQS = [
  {
    q: "Why run K-Means clustering before Apriori rule mining?",
    a: "When all flights are combined, calm flights dilute rare severe-weather and hub-congestion patterns below support thresholds. Grouping flights first lets Apriori surface high-confidence rules inside each regime.",
  },
  {
    q: "Can I use my own CSV file?",
    a: "Yes. Click Upload CSV in the top bar and upload any CSV containing the required flight columns (carrier, hub, month, dow, hour, distance, weather, congestion, prior_delay, taxi_out, dep_delay).",
  },
  {
    q: "How are On-Time, Minor, and Major delays defined?",
    a: "Departures within 14 minutes are On-Time, 15 to 60 minutes are Minor delays, and over 60 minutes are Major delays.",
  },
];

export function AboutPage() {
  const navigate = useNavigate();
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div className="space-y-8">
      <Card className="p-6 sm:p-8 bg-gradient-to-br from-sky-500/10 via-transparent to-cyan-500/10 border-sky-400/20">
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/15 text-sky-500 dark:text-sky-300 text-xs font-semibold">
            <BookOpen className="w-3.5 h-3.5" />
            <span>About &amp; How to Use</span>
          </span>
          <h2 className="font-display font-semibold text-3xl sm:text-4xl text-slate-900 dark:text-white tracking-tight">
            Turning raw flight telemetry into clear delay intelligence.
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            SkyPulse groups hundreds of thousands of flights into distinct operational situations
            using <strong>K-Means clustering</strong>, discovers hidden delay patterns inside each
            group using a custom <strong>bitwise Apriori</strong> engine, and powers a real-time{" "}
            <strong>Flight Risk Simulator</strong>.
          </p>
          <div className="pt-2">
            <Button variant="primary" size="lg" magnetic onClick={() => navigate("/app")}>
              <span>Start now</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </Card>

      <div>
        <h3 className="text-lg font-display font-semibold text-slate-900 dark:text-white mb-4">
          5-Step Workflow
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {HOW_TO_STEPS.map((s) => {
            const Icon = s.icon;
            return (
              <Card key={s.step} interactive className="p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="w-7 h-7 rounded-full bg-sky-500/15 text-sky-500 text-xs font-bold flex items-center justify-center">
                      {s.step}
                    </span>
                    <Icon className="w-4 h-4 text-sky-400" />
                  </div>
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {s.title}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                    {s.description}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4">
          <h3 className="text-lg font-display font-semibold text-slate-900 dark:text-white">
            Glossary
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {GLOSSARY.map((g) => (
              <Card key={g.term} className="p-4">
                <div className="text-sm font-semibold text-sky-500 dark:text-sky-400">
                  {g.term}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  {g.meaning}
                </p>
              </Card>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <h3 className="text-lg font-display font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-sky-400" />
            <span>FAQ</span>
          </h3>
          <div className="space-y-2.5">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <Card key={item.q} className="overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-4 py-3.5 flex items-center justify-between text-left gap-3"
                  >
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      {item.q}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 pt-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-white/[0.06]">
                      {item.a}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
