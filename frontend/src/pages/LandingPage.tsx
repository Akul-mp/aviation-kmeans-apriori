import React, { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { LandingNavbar } from "../components/landing/LandingNavbar";
import { HeroSection } from "../components/landing/HeroSection";
import { AnimatedCounters } from "../components/landing/AnimatedCounters";
import { HowItWorksStory } from "../components/landing/HowItWorksStory";
import { FeaturesBento } from "../components/landing/FeaturesBento";
import { LiveDemoTeaser } from "../components/landing/LiveDemoTeaser";
import { WhyClusterWise } from "../components/landing/WhyClusterWise";
import { FinalCtaFooter } from "../components/landing/FinalCtaFooter";

gsap.registerPlugin(ScrollTrigger);

export default function LandingPage() {
  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      duration: 1.1,
      smoothWheel: true,
    });

    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#07090F] text-slate-900 dark:text-[#F4F6FA] transition-colors">
      <LandingNavbar />
      <main>
        <HeroSection />
        <AnimatedCounters />
        <HowItWorksStory />
        <FeaturesBento />
        <LiveDemoTeaser />
        <WhyClusterWise />
        <FinalCtaFooter />
      </main>
    </div>
  );
}
