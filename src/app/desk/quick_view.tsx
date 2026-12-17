"use client";

import { useEffect, useState } from "react";
import { Armchair } from "lucide-react";
import Footer from "../components/footer";
import HomePage from "../pages/home";
import About from "../pages/about";
import Project from "../pages/project";
import Skills from "../pages/skills";
import Experience from "../pages/experience";

/**
 * The classic one-page layout (plus 2.5D tilt touches). Shown on phones,
 * when 3D isn't available, or when a visitor picks "Quick view".
 */
export default function QuickView({ onEnterRoom }: { onEnterRoom?: () => void }) {
  const [showBackground, setShowBackground] = useState(true);

  useEffect(() => {
    const handleScroll = () => setShowBackground(window.scrollY <= window.innerHeight * 0.8);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="relative flex flex-col font-sans min-h-screen overflow-x-hidden">
      {showBackground && (
        <div className="absolute inset-0 bg-cover bg-center bg-no-repeat backgroundImage z-[-1]">
          <div className="absolute inset-0 backdrop-blur-xl"></div>
        </div>
      )}

      <section id="home" className="relative flex flex-col gap-8 row-start-2 items-center sm:items-start flex-grow z-10 pt-18 md:pt-35 justify-center ">
        <HomePage />
      </section>
      <section id="about">
        <About />
      </section>
      <section id="projects">
        <Project />
      </section>
      <section id="skills">
        <Skills />
      </section>
      <section id="experience">
        <Experience />
      </section>

      <Footer />

      {onEnterRoom && (
        <button
          onClick={onEnterRoom}
          data-cursor="star"
          data-cursor-color="#c4b5fd"
          className="fixed bottom-5 right-5 z-30 flex items-center gap-2 rounded-full border border-violet-300/40 bg-violet-500/80 px-4 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-md transition-colors duration-200 hover:bg-amber-300 hover:text-black"
        >
          <Armchair size={14} /> Enter my room
        </button>
      )}
    </div>
  );
}
