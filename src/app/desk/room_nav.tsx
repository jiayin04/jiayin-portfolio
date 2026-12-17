"use client";

import { motion } from "framer-motion";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { CHAPTERS } from "./chapters";

const LINKS: { id: string; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "projects", label: "Projects" },
  { id: "skills", label: "Skills" },
  { id: "experience", label: "Experience" },
  { id: "connect", label: "Contact" },
];

/**
 * The menu for the room: no bar, no pills. Just a monogram, quiet
 * letter-spaced links and a small star that glides under the room you're in.
 */
export default function RoomNav({ chapter, onGo }: { chapter: number; onGo: (i: number) => void }) {
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme !== "light";
  const currentId = CHAPTERS[chapter]?.id;

  return (
    <nav className="pointer-events-none fixed inset-x-0 top-0 z-50 flex items-center justify-between px-6 py-5 md:px-10">
      {/* soft fade so the links stay readable over the bright window */}
      <div className={`absolute inset-x-0 top-0 -z-10 h-28 bg-gradient-to-b to-transparent ${dark ? "from-[#07050f]/70" : "from-[#f4e6d4]/85"}`} />

      <button
        onClick={() => onGo(0)}
        data-cursor="pointer"
        data-cursor-color="#c4b5fd"
        className={`pointer-events-auto flex items-baseline gap-2 ${dark ? "text-white" : "text-[#241c38]"}`}
      >
        <span className="font-[family-name:var(--font-playfairdisplay)] text-2xl font-bold italic">KJY</span>
      </button>

      <ul className="pointer-events-auto hidden items-center gap-1 md:flex">
        {LINKS.map((l) => {
          const i = CHAPTERS.findIndex((c) => c.id === l.id);
          const active = currentId === l.id;
          return (
            <li key={l.id}>
              <button
                onClick={() => onGo(i)}
                data-cursor="pointer"
                data-cursor-color={CHAPTERS[i]?.color ?? "#c4b5fd"}
                className={`relative px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.22em] transition-colors duration-300 ${
                  dark ? (active ? "text-white" : "text-white/45 hover:text-white/85") : active ? "text-[#241c38]" : "text-[#241c38]/50 hover:text-[#241c38]"
                }`}
              >
                {l.label}
                {active && (
                  <motion.span
                    layoutId="room-nav-star"
                    className={`absolute -bottom-1 left-1/2 block -translate-x-1/2 text-[10px] leading-none ${dark ? "text-amber-200 drop-shadow-[0_0_6px_rgba(253,230,138,0.9)]" : "text-[#c2672f]"}`}
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  >
                    ✦
                  </motion.span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      <button
        onClick={() => setTheme(dark ? "light" : "dark")}
        aria-label="Toggle theme"
        data-cursor="lamp"
        data-cursor-color="#fde68a"
        className={`pointer-events-auto rounded-full p-2 transition-all duration-300 hover:rotate-12 ${dark ? "text-white/70 hover:text-amber-200" : "text-[#241c38]/70 hover:text-[#c2672f]"}`}
      >
        {dark ? <Moon size={18} /> : <Sun size={18} />}
      </button>
    </nav>
  );
}
