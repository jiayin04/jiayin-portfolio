"use client";

import { useEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Download, ExternalLink, Send, Sparkles, X } from "lucide-react";
import { FaEnvelope, FaGithub, FaLinkedin, FaSpinner } from "react-icons/fa";
import { supabase } from "@/lib/supabase";
import { useNotification } from "../context/notification_context";
import type { ExperienceInterface } from "../models/interface";
import type { ProfileInfo } from "../models/type";
import { iconComponents } from "../utils/icons";
import { BOOK_COLORS, CHAPTERS, type PanelKey } from "./chapters";
import { dateLabel, isCurrentRole, type PortfolioData } from "./use_portfolio_data";

/**
 * Close-up views of the objects in the room. Instead of a generic side
 * drawer, each one zooms into the thing you clicked: a handwritten letter
 * (about), the corkboard with its red string (experience), a postcard
 * (connect), the library card catalogue (projects) and jar labels (skills).
 */

const noopSubscribe = () => () => {};
const INK = "#2b2236";
const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .35  0 0 0 0 .27  0 0 0 0 .18  0 0 0 .09 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";
const paper = (tint = "#fbf6ea"): CSSProperties => ({
  backgroundColor: tint,
  backgroundImage: `${GRAIN}, radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.6), transparent 60%), radial-gradient(ellipse at 50% 110%, rgba(150,110,70,0.18), transparent 60%)`,
  color: INK,
});
const hand = "font-[family-name:var(--font-playfairdisplay)] italic";

/* ------------------------------------------------------------------ */
/* About: a letter                                                     */
/* ------------------------------------------------------------------ */

function LetterView() {
  const [resumeURL, setResumeURL] = useState<string | null>(null);
  const [stamped, setStamped] = useState(0);

  useEffect(() => {
    supabase.storage
      .from("resume")
      .createSignedUrl("Resume - KOK JIA YIN.pdf", 60)
      .then(({ data, error }) => {
        if (error) console.error("Error fetching signed URL:", error.message);
        else setResumeURL(data.signedUrl);
      });
  }, []);

  // Fetch the file and save it in place. A plain link to the signed URL opened a new
  // tab instead (the download attribute is ignored across origins).
  const download = async () => {
    if (!resumeURL) return;
    setStamped((n) => n + 1);
    try {
      const res = await fetch(resumeURL);
      if (!res.ok) throw new Error(String(res.status));
      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = "Kok Jia Yin_Resume.pdf";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch {
      window.open(resumeURL, "_blank", "noopener");
    }
  };

  const lines = [
    "Dear visitor,",
    "I am Jia Yin, a software engineering student who loves building applications. From untangling complex problems to dreaming up new ideas, coding is where I feel most at home.",
    "I believe in continuous learning, collaboration, and using technology to make a real impact. Curiosity got me started, and the drive to push boundaries keeps me going.",
    "Thanks for stepping into my room. Look around, open a few books, and don't forget to send me a paper plane.",
  ];

  return (
    <div className="relative mx-auto w-[min(92vw,760px)]">
      {/* envelope behind */}
      <div className="absolute -bottom-6 left-6 right-6 top-10 -rotate-2 rounded-md bg-[#d9c7a3] shadow-2xl" />
      <div className="relative max-h-[76vh] rotate-[0.6deg] overflow-y-auto rounded-sm p-10 pb-12 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)] md:p-14" style={paper()}>
        {/* taped polaroid */}
        <motion.div
          className="relative float-right mb-4 ml-6 w-36 bg-white p-2 pb-8 shadow-lg md:w-44"
          initial={{ rotate: 14, y: -30, opacity: 0 }}
          animate={{ rotate: 5, y: 0, opacity: 1 }}
          whileHover={{ rotate: 0, scale: 1.05 }}
          transition={{ type: "spring", stiffness: 150, damping: 14, delay: 0.25 }}
          data-cursor="frame"
          data-cursor-color="#f9a8d4"
        >
          <span className="absolute -top-3 left-1/2 h-6 w-16 -translate-x-1/2 rotate-3 bg-violet-200/80" />
          <Image src="/profilePic.jpg" alt="Kok Jia Yin" width={200} height={200} className="aspect-square w-full object-cover" />
          <p className={`absolute bottom-2 left-0 right-0 text-center text-xs ${hand} opacity-70`}>me, probably coding</p>
        </motion.div>

        {lines.map((l, i) => (
          <motion.p
            key={i}
            className={i === 0 ? `${hand} mb-5 text-3xl` : "mb-4 text-[16px] leading-[1.9]"}
            initial={{ opacity: 0, x: -10, filter: "blur(4px)" }}
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            transition={{ delay: 0.35 + i * 0.25, duration: 0.6 }}
          >
            {l}
          </motion.p>
        ))}

        <div className="clear-both mt-8 flex items-end justify-between gap-6">
          <div>
            <p className={`${hand} text-lg opacity-70`}>Work hard, dream big,</p>
            <p className={`${hand} text-4xl`}>Jia Yin</p>
            <svg viewBox="0 0 220 20" className="h-4 w-48" fill="none">
              <motion.path
                d="M3 12 C 40 2, 70 18, 110 9 S 180 3, 217 10"
                stroke="#a78bfa"
                strokeWidth="2.5"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 1.5, duration: 1 }}
              />
            </svg>
          </div>

          {/* wax seal = resume download */}
          <motion.button
            onClick={download}
            disabled={!resumeURL}
            data-cursor="pointer"
            data-cursor-color="#e11d48"
            aria-label="Download my resume"
            className="relative flex h-28 w-28 shrink-0 flex-col items-center justify-center text-[#ffe4e6] disabled:opacity-60"
            style={{
              background: "radial-gradient(circle at 35% 30%, #f43f5e, #9f1239 70%)",
              boxShadow: "inset -6px -8px 14px rgba(0,0,0,0.35), inset 4px 4px 8px rgba(255,255,255,0.25), 0 10px 20px -6px rgba(120,0,30,0.6)",
              borderRadius: "48% 52% 50% 50% / 50% 46% 54% 50%",
            }}
            key={stamped}
            initial={stamped ? { scale: 0.82, rotate: -8 } : { scale: 0, rotate: -40 }}
            animate={{ scale: 1, rotate: -8 }}
            whileHover={{ scale: 1.08, rotate: 0 }}
            // Springs take two keyframes only: a [1, 0.85, 1] spring here threw and froze the close animation.
            transition={{ type: "spring", stiffness: 260, damping: 13, delay: stamped ? 0 : 1.2 }}
          >
            <span className={`${hand} text-3xl font-bold leading-none`}>JY</span>
            <span className="mt-1 flex items-center gap-1 text-[9px] font-semibold uppercase tracking-widest opacity-90">
              <Download size={10} /> Resume
            </span>
          </motion.button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Experience: the corkboard, with a red string through time          */
/* ------------------------------------------------------------------ */

// Calm, paper-like tints that sit with the room's wood, navy and lamp light.
const NOTE_TINT: Record<string, string> = { Job: "#d6e2ec", Leadership: "#d9e0c6", Certification: "#ead9c0", Competition: "#f1dcae", Event: "#f4e8a6", General: "#dfe6cf" };
const FILTERS = ["All", "Job", "Leadership", "Competition", "Event", "Certification"] as const;
const CORK: CSSProperties = {
  backgroundColor: "#b78a58",
  backgroundImage:
    "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='c'><feTurbulence type='fractalNoise' baseFrequency='.55' numOctaves='2' seed='4'/><feColorMatrix values='0 0 0 0 .3  0 0 0 0 .18  0 0 0 0 .08  0 0 0 .55 0'/></filter><rect width='100%' height='100%' filter='url(%23c)'/></svg>\"), radial-gradient(ellipse at 50% 40%, rgba(255,220,170,0.25), transparent 70%)",
};

const CAT_ICON: Record<string, string> = { Job: "💼", Leadership: "⭐", Certification: "📜", Competition: "🏆", Event: "🎟️", General: "📌" };

/** The photo, if there is one, as a taped polaroid. */
function Polaroid({ src, alt, tilt }: { src?: string; alt: string; tilt: number }) {
  if (!src) return null;
  return (
    <div className="relative mx-auto mb-3 w-[88%] bg-white p-1.5 pb-4 shadow-[0_6px_14px_-4px_rgba(0,0,0,0.5)]" style={{ transform: `rotate(${tilt}deg)` }}>
      <span className="absolute -top-2 left-1/2 h-4 w-12 -translate-x-1/2 -rotate-3 bg-amber-100/80" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} loading="lazy" className="aspect-[16/10] w-full object-cover" />
    </div>
  );
}

/** One milestone. The look depends on what kind of moment it was. */
function Milestone({ e, i, onOpen }: { e: ExperienceInterface; i: number; onOpen: () => void }) {
  const tint = NOTE_TINT[e.category] ?? "#fff0a8";
  const tilt = ((i * 53) % 7) - 3;
  const base = "relative w-[210px] cursor-pointer text-left shadow-[0_12px_22px_-8px_rgba(40,20,0,0.6)]";
  const body = (
    <>
      <Polaroid src={e.image} alt={e.title} tilt={-tilt} />
      <p className={`${hand} text-[19px] leading-tight`}>{e.title}</p>
      <p className="mt-0.5 text-xs font-medium opacity-70">{e.organization}</p>
      <p className="mt-2 text-[11px] font-bold uppercase tracking-wider opacity-60">
        {dateLabel(e)}
      </p>
    </>
  );

  let card;
  if (e.category === "Job") {
    // a typed index card
    card = (
      <div
        className={`${base} p-4 pt-6`}
        style={{ ...paper("#fdfcf7"), backgroundImage: `${paper("#fdfcf7").backgroundImage}, linear-gradient(transparent 18px, #f87171 18px 19px, transparent 19px), repeating-linear-gradient(transparent 0 23px, rgba(96,165,250,0.25) 23px 24px)` }}
      >
        <span className="absolute right-3 top-1 font-mono text-[10px] uppercase tracking-widest text-blue-700/70">Work</span>
        {body}
      </div>
    );
  } else if (e.category === "Competition") {
    // a certificate with a rosette
    card = (
      <div className={`${base} border-[6px] border-double p-4 pt-6`} style={{ ...paper("#fffaf0"), borderColor: "#d4a24c" }}>
        <span
          className="absolute -right-4 -top-5 flex h-12 w-12 items-center justify-center rounded-full text-xl shadow-md"
          style={{ background: "radial-gradient(circle,#fde68a 40%,#f59e0b 41% 60%,#d97706 61%)" }}
        >
          🏆
        </span>
        {body}
      </div>
    );
  } else if (e.category === "Leadership") {
    // a name badge on a lanyard clip
    card = (
      <div className={`${base} overflow-hidden rounded-lg p-4 pt-9`} style={paper("#fdfcf4")}>
        <span className="absolute inset-x-0 top-0 flex h-6 items-end justify-center bg-[#4f6245] pb-0.5 text-[10px] font-bold uppercase tracking-[0.3em] text-[#fdf3d8]">
          {isCurrentRole(e) ? "Current role" : "Role"}
        </span>
        {body}
      </div>
    );
  } else if (e.category === "Certification") {
    // a framed certificate with a wax seal
    card = (
      <div className={`${base} border border-[#b08d57] p-4 pb-9 pt-6`} style={{ ...paper("#fffaf0"), outline: "1px solid #b08d57", outlineOffset: -7 }}>
        <span className="mb-2 block text-center text-[10px] font-bold uppercase tracking-[0.3em] text-[#8a6a35]">Certified</span>
        {body}
        <span
          className="absolute bottom-2 right-3 flex h-9 w-9 items-center justify-center rounded-full text-sm text-[#fdf3d8] shadow-md"
          style={{ background: "radial-gradient(circle at 35% 30%, #a63a4a, #7a1d2c 70%)" }}
        >
          ✓
        </span>
      </div>
    );
  } else if (e.category === "Event") {
    // a ticket stub with punched notches
    card = (
      <div
        className={`${base} p-4 pt-5`}
        style={{
          ...paper(tint),
          WebkitMask: "radial-gradient(circle 9px at 0 70%, transparent 98%, #000) , radial-gradient(circle 9px at 100% 70%, transparent 98%, #000)",
          WebkitMaskComposite: "source-in",
          maskComposite: "intersect",
          mask: "radial-gradient(circle 9px at 0 70%, transparent 98%, #000), radial-gradient(circle 9px at 100% 70%, transparent 98%, #000)",
        }}
      >
        <span className="mb-2 block border-b border-dashed border-black/25 pb-1 text-[10px] font-black uppercase tracking-[0.3em] opacity-60">Admit one · Event</span>
        {body}
      </div>
    );
  } else {
    card = (
      <div className={`${base} p-4 pt-6`} style={{ ...paper(tint), clipPath: "polygon(0 0,100% 0,100% 90%,88% 100%,0 100%)" }}>
        {body}
      </div>
    );
  }

  return (
    <motion.button
      onClick={onOpen}
      data-cursor="pin"
      data-cursor-color={tint}
      className="relative block"
      initial={{ opacity: 0, y: i % 2 ? 40 : -40, rotate: tilt * 3 }}
      animate={{ opacity: 1, y: 0, rotate: tilt }}
      whileHover={{ rotate: 0, scale: 1.05, zIndex: 20 }}
      transition={{ type: "spring", stiffness: 180, damping: 16, delay: 0.3 + i * 0.07 }}
    >
      <span
        className="absolute left-1/2 top-0 z-20 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ background: "radial-gradient(circle at 35% 30%, #fda4af, #be123c 70%)", boxShadow: "0 3px 4px rgba(0,0,0,0.45)" }}
      />
      {card}
    </motion.button>
  );
}

function MilestoneDetail({ e, onClose }: { e: ExperienceInterface; onClose: () => void }) {
  return (
    <motion.div
      className="absolute inset-0 z-40 flex items-center justify-center bg-[#2a1a0e]/70 p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        onClick={(ev) => ev.stopPropagation()}
        className="relative flex max-h-full w-[min(90%,760px)] flex-col gap-6 overflow-y-auto p-7 shadow-2xl md:flex-row"
        style={paper("#fdf8ee")}
        initial={{ scale: 0.7, rotate: -4, y: 40 }}
        animate={{ scale: 1, rotate: 0, y: 0 }}
        exit={{ scale: 0.8, opacity: 0 }}
        transition={{ type: "spring", stiffness: 200, damping: 18 }}
      >
        {e.image && (
          <div className="shrink-0 rotate-[-2deg] bg-white p-2 pb-8 shadow-lg md:w-[45%]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={e.image} alt={e.title} className="w-full object-cover" />
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="text-[10px] font-bold uppercase tracking-[0.3em] opacity-60">
            {CAT_ICON[e.category] ?? "📌"} {e.category} · {dateLabel(e)}
          </p>
          <p className={`${hand} mt-2 text-3xl leading-tight`}>{e.title}</p>
          <p className="mt-1 text-sm font-semibold opacity-70">{e.organization}</p>
          <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed">{e.desc || "A moment worth pinning up."}</p>
          <div className="mt-auto flex items-center gap-3 pt-6">
            {e.proof_link && (
              <a
                href={e.proof_link}
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="pointer"
                data-cursor-color="#e9b949"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#2b2236] bg-[#2b2236] px-4 py-2 text-sm font-semibold text-[#fdf3d8] transition-colors duration-200 hover:border-[#c99a3c] hover:bg-[#f3d98f] hover:text-[#2b2236]"
              >
                Take a closer look <ExternalLink size={13} />
              </a>
            )}
            <button onClick={onClose} className="text-sm opacity-60 transition-opacity hover:opacity-100">
              Pin it back
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function CorkboardView({
  experiences,
  onClose,
  eyebrow,
  accent,
}: {
  experiences: ExperienceInterface[];
  onClose: () => void;
  eyebrow?: string;
  accent: string;
}) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [open, setOpen] = useState<ExperienceInterface | null>(null);
  const [fit, setFit] = useState(1);
  const scroller = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  // oldest on the left, newest on the right
  const list = useMemo(
    () =>
      (filter === "All" ? experiences : experiences.filter((e) => e.category === filter))
        .slice()
        .sort((a, b) => new Date(a.from_date).getTime() - new Date(b.from_date).getTime()),
    [experiences, filter]
  );
  const STEP = 165;
  const width = Math.max(900, list.length * STEP + 260);
  const years = useMemo(() => {
    const out: { year: number; x: number }[] = [];
    list.forEach((e, i) => {
      const y = new Date(e.from_date).getFullYear();
      if (!out.length || out[out.length - 1].year !== y) out.push({ year: y, x: 70 + i * STEP });
    });
    return out;
  }, [list]);

  // The whole wall shrinks to fit the screen height, so no card above or below the string is ever cut off.
  useEffect(() => {
    const el = scroller.current;
    const tr = track.current;
    if (!el || !tr) return;
    const measure = () => {
      let tallest = 0;
      tr.querySelectorAll<HTMLElement>("[data-ms]").forEach((n) => (tallest = Math.max(tallest, n.offsetHeight)));
      const need = 2 * (Math.max(tallest, 240) + 34 + 28);
      setFit(Math.max(0.55, Math.min(1, el.clientHeight / need)));
    };
    // Wheel scrolls sideways, eased over a few frames instead of jumping 100px a notch.
    let target = el.scrollLeft;
    let raf = 0;
    const step = () => {
      const d = target - el.scrollLeft;
      if (Math.abs(d) < 0.5) {
        el.scrollLeft = target;
        raf = 0;
        return;
      }
      el.scrollLeft += d * 0.18;
      raf = requestAnimationFrame(step);
    };
    const onWheel = (ev: WheelEvent) => {
      if (Math.abs(ev.deltaY) <= Math.abs(ev.deltaX)) {
        target = el.scrollLeft;
        return;
      }
      ev.preventDefault();
      if (!raf) target = el.scrollLeft;
      target = Math.max(0, Math.min(el.scrollWidth - el.clientWidth, target + ev.deltaY * (ev.deltaMode === 1 ? 32 : 1)));
      if (!raf) raf = requestAnimationFrame(step);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    tr.querySelectorAll<HTMLElement>("[data-ms]").forEach((n) => ro.observe(n));
    return () => {
      ro.disconnect();
      el.removeEventListener("wheel", onWheel);
      cancelAnimationFrame(raf);
    };
  }, [list]);

  return (
    <div className="fixed inset-0 flex flex-col" style={CORK}>
      {/* soft vignette so the wall feels lit by the desk lamp */}
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(40,22,8,0.55))" }} />

      <header className="relative z-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 pt-5 md:px-10 md:pt-6">
        <div className="text-[#2a1a0e]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#7a1d2c]">{eyebrow}</p>
          <p className={`${hand} text-3xl md:text-4xl`}>{TITLES.experience}</p>
        </div>
        {/* washi tape filters */}
        <div className="order-3 flex w-full flex-wrap items-center justify-center gap-3 md:order-2 md:w-auto">
          {FILTERS.map((f, i) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              data-cursor="pointer"
              data-cursor-color={NOTE_TINT[f] ?? "#fff0a8"}
              className="px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-[#3b2a1a] shadow-sm transition-transform duration-200"
              style={{
                background: `repeating-linear-gradient(45deg, ${NOTE_TINT[f] ?? "#fff0a8"} 0 8px, ${NOTE_TINT[f] ?? "#fff0a8"}cc 8px 16px)`,
                transform: `rotate(${(i % 2 ? 1 : -1) * 2}deg) scale(${filter === f ? 1.12 : 1})`,
                opacity: filter === f ? 1 : 0.7,
                clipPath: "polygon(3% 0,97% 4%,100% 50%,97% 100%,2% 96%,0 50%)",
              }}
            >
              {f !== "All" && <span className="mr-1">{CAT_ICON[f]}</span>}
              {f}
            </button>
          ))}
        </div>
        <button
          onClick={onClose}
          aria-label="Close"
          data-cursor="pointer"
          data-cursor-color={accent}
          className="order-2 rounded-full border border-[#2a1a0e]/30 bg-[#fdf3d8]/70 p-2.5 text-[#2a1a0e] shadow-md transition-all duration-300 hover:rotate-90 hover:bg-[#7a1d2c] hover:text-white md:order-3"
        >
          <X size={20} />
        </button>
      </header>
      <p className="relative z-10 mt-2 text-center text-[11px] text-[#2a1a0e]/70">Oldest on the left, newest on the right · scroll sideways · click a pin to read more</p>

      <div
        ref={scroller}
        className="nice-scroll relative z-10 min-h-0 flex-1 overflow-x-auto overflow-y-hidden"
      >
        {/* sizer keeps the scroll width right while the track is scaled */}
        <div className="relative mx-auto h-full" style={{ width: width * fit + 40 }}>
          <div
            ref={track}
            className="absolute left-5 top-0"
            style={{ width, height: `${100 / fit}%`, transform: `scale(${fit})`, transformOrigin: "0 0", willChange: "transform" }}
          >
            {/* the red string = the time axis */}
            <motion.div
              key={filter}
              className="absolute left-6 right-6 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-[#c81e3c] shadow-[0_2px_2px_rgba(0,0,0,0.35)]"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              style={{ transformOrigin: "left" }}
              transition={{ duration: 1.1, ease: "easeInOut" }}
            />
            {/* year tags tied to the string */}
            {years.map((y, i) => (
              <motion.div
                key={`${filter}-${y.year}`}
                className="absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
                style={{ left: y.x + 105 }}
                initial={{ scale: 0, rotate: -30 }}
                animate={{ scale: 1, rotate: i % 2 ? 6 : -6 }}
                transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.5 + i * 0.1 }}
              >
                <span className="block rounded-sm bg-[#fdf3d8] px-3 py-1 font-[family-name:var(--font-playfairdisplay)] text-xl font-bold italic text-[#7a1d2c] shadow-md">
                  {y.year}
                </span>
              </motion.div>
            ))}
            {/* milestones hang above and below the string, each tied to it by a thread */}
            {list.map((e, i) => {
              const above = i % 2 === 0;
              return (
                <div
                  key={`${e.title}-${String(e.from_date)}`}
                  data-ms
                  className="absolute"
                  style={{ left: 70 + i * STEP, ...(above ? { bottom: "calc(50% + 34px)" } : { top: "calc(50% + 34px)" }) }}
                >
                  <span
                    className="absolute left-1/2 w-px bg-[#c81e3c]/70"
                    style={above ? { top: "100%", height: 34 } : { bottom: "100%", height: 34 }}
                  />
                  <Milestone e={e} i={i} onOpen={() => setOpen(e)} />
                </div>
              );
            })}
            {list.length === 0 && <p className={`${hand} absolute inset-x-0 top-[40%] text-center text-2xl text-[#3b2a1a]`}>Nothing pinned here yet.</p>}
          </div>
        </div>
      </div>
      <AnimatePresence>{open && <MilestoneDetail e={open} onClose={() => setOpen(null)} />}</AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Connect: a postcard                                                 */
/* ------------------------------------------------------------------ */

type FormState = { email: string; message: string; error: string | null; sending: boolean; sent: boolean };
type FormAction =
  | { type: "field"; key: "email" | "message"; value: string }
  | { type: "error"; value: string | null }
  | { type: "sending" }
  | { type: "sent" };
const formReducer = (s: FormState, a: FormAction): FormState => {
  switch (a.type) {
    case "field":
      return { ...s, [a.key]: a.value, error: null };
    case "error":
      return { ...s, error: a.value, sending: false };
    case "sending":
      return { ...s, sending: true };
    case "sent":
      return { email: "", message: "", error: null, sending: false, sent: true };
  }
};

const LINKS = [
  { key: "github", label: "GitHub", Icon: FaGithub, color: "#a78bfa" },
  { key: "linkedin", label: "LinkedIn", Icon: FaLinkedin, color: "#60a5fa" },
  { key: "email", label: "Email", Icon: FaEnvelope, color: "#fb923c" },
] as const;

function PostcardView() {
  const [profile, setProfile] = useState<ProfileInfo | null>(null);
  const [s, dispatch] = useReducer(formReducer, { email: "", message: "", error: null, sending: false, sent: false });
  const { showNotification } = useNotification();

  useEffect(() => {
    supabase
      .from("profile_info")
      .select("email, github, linkedin")
      .single()
      .then(({ data, error }) => {
        if (error) console.error("Error fetching profile info: ", error.message);
        else setProfile(data);
      });
  }, []);

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email)) return dispatch({ type: "error", value: "That email doesn't look quite right." });
    if (!s.message.trim()) return dispatch({ type: "error", value: "Write a little something first." });
    dispatch({ type: "sending" });
    const { error } = await supabase.from("messages").insert([{ email: s.email, message: s.message }]);
    if (error) {
      showNotification("Error sending message. Please try again later!", "error");
      return dispatch({ type: "error", value: "The plane didn't take off. Try again?" });
    }
    showNotification("Message sent successfully!", "success");
    dispatch({ type: "sent" });
  };

  const line =
    "w-full border-0 border-b border-dashed border-[#2b2236]/30 bg-transparent px-1 py-2 text-[15px] outline-none transition-colors placeholder:text-[#2b2236]/40 focus:border-violet-500";

  return (
    <AnimatePresence mode="wait">
      {s.sent ? (
        <motion.div key="thanks" className="py-10 text-center text-white" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}>
          <motion.div initial={{ x: -200, y: 80, rotate: -20 }} animate={{ x: 0, y: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 60 }}>
            <Send size={56} className="mx-auto text-amber-200" />
          </motion.div>
          <p className={`${hand} mt-6 text-4xl`}>Your postcard is on its way!</p>
          <p className="mt-2 opacity-70">Thanks for reaching out. I&apos;ll write back soon.</p>
        </motion.div>
      ) : (
        <motion.div
          key="card"
          className="relative mx-auto grid w-[min(94vw,900px)] grid-cols-1 gap-8 rounded-md p-8 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.75)] md:grid-cols-2 md:p-10"
          style={paper("#fdf8ee")}
          exit={{ x: 900, y: -300, rotate: 25, scale: 0.4, opacity: 0, transition: { duration: 0.8, ease: [0.5, 0, 0.75, 0] } }}
        >
          {/* air-mail border */}
          <div
            className="pointer-events-none absolute inset-0 rounded-md"
            style={{
              padding: 8,
              background: "repeating-linear-gradient(135deg,#dc2626 0 14px,transparent 14px 28px,#2563eb 28px 42px,transparent 42px 56px)",
              WebkitMask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
              mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
              opacity: 0.8,
            }}
          />
          <form onSubmit={submit} className="relative flex flex-col gap-4 md:border-r md:border-[#2b2236]/15 md:pr-8">
            <p className={`${hand} text-3xl`}>Hello Jia Yin,</p>
            <textarea
              rows={6}
              placeholder="Write me something: an idea, an internship, or just hi…"
              value={s.message}
              onChange={(e) => dispatch({ type: "field", key: "message", value: e.target.value })}
              className={`${line} resize-none leading-[32px]`}
              style={{ backgroundImage: "repeating-linear-gradient(transparent 0 31px, rgba(43,34,54,0.12) 31px 32px)", borderBottom: 0 }}
            />
            <input
              placeholder="your@email.com"
              value={s.email}
              onChange={(e) => dispatch({ type: "field", key: "email", value: e.target.value })}
              className={line}
            />
            {s.error && <p className="text-sm text-rose-600">{s.error}</p>}
            <button
              type="submit"
              disabled={s.sending}
              data-cursor="plane"
              data-cursor-color="#fcd34d"
              className="group mt-2 flex items-center justify-center gap-2 self-start rounded-full bg-[#2b2236] px-6 py-3 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-amber-300 hover:text-black disabled:opacity-60"
            >
              {s.sending ? (
                <>
                  Folding the plane <FaSpinner className="animate-spin" />
                </>
              ) : (
                <>
                  Send it flying <Send size={15} className="transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
                </>
              )}
            </button>
          </form>

          <div className="relative flex flex-col">
            {/* stamp + postmark */}
            <div className="flex justify-end">
              <motion.div
                className="relative h-28 w-24 rotate-3 bg-white p-1.5 shadow-md"
                style={{ outline: "5px dotted #fdf8ee", outlineOffset: -3 }}
                whileHover={{ rotate: -4, scale: 1.08 }}
              >
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-violet-500 via-indigo-600 to-sky-500 text-white">
                  <Send size={30} />
                  <span className="mt-1 text-[8px] font-bold uppercase tracking-widest">Dream Big</span>
                </div>
              </motion.div>
              <div className="absolute right-16 top-8 flex h-20 w-20 -rotate-12 items-center justify-center rounded-full border-2 border-[#2b2236]/40 text-center text-[8px] font-bold uppercase leading-tight tracking-widest text-[#2b2236]/50">
                The
                <br />
                Dreamer&apos;s
                <br />
                Desk
              </div>
            </div>

            <div className="mt-10 space-y-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.3em] opacity-50">Or find me at</p>
              {LINKS.map(({ key, label, Icon, color }) => {
                const value = profile?.[key];
                if (!value) return null;
                return (
                  <a
                    key={key}
                    href={key === "email" ? `mailto:${value}` : value}
                    target={key === "email" ? undefined : "_blank"}
                    rel="noopener noreferrer"
                    data-cursor="pointer"
                    data-cursor-color={color}
                    className="group flex items-center gap-3 border-b border-dashed border-[#2b2236]/25 pb-2 transition-all hover:translate-x-1"
                    style={{ ["--c" as string]: color }}
                  >
                    <Icon className="text-xl transition-colors group-hover:text-[var(--c)]" />
                    <span className={`${hand} text-lg`}>{label}</span>
                    <ExternalLink size={13} className="ml-auto opacity-0 transition-opacity group-hover:opacity-60" />
                  </a>
                );
              })}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */
/* Lists: card catalogue and jar labels                                */
/* ------------------------------------------------------------------ */

function CatalogueView({ data, onOpenBook }: { data: PortfolioData; onOpenBook: (i: number) => void }) {
  return (
    <div className="mx-auto w-[min(94vw,1000px)] rounded-xl p-4 shadow-2xl" style={{ background: "linear-gradient(135deg,#6b4226,#3f2614)" }}>
      <div className="grid max-h-[72vh] grid-cols-1 gap-5 overflow-y-auto rounded-md bg-[#2a1a0e]/60 p-6 sm:grid-cols-2 lg:grid-cols-3">
        {data.projects.map((p, i) => {
          const pal = BOOK_COLORS[i % BOOK_COLORS.length];
          return (
            <motion.button
              key={p.title + i}
              onClick={() => onOpenBook(i)}
              data-cursor="book"
              data-cursor-color={pal.cover}
              className="relative flex h-44 flex-col rounded-sm p-4 pt-5 text-left shadow-[0_8px_14px_-6px_rgba(0,0,0,0.6)]"
              style={paper("#fdf8ec")}
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              whileHover={{ y: -10, rotate: -1.5 }}
              transition={{ type: "spring", stiffness: 220, damping: 18, delay: i * 0.04 }}
            >
              <span className="absolute left-0 right-0 top-2 h-px bg-rose-400/70" />
              <span className="absolute bottom-2 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-[#2a1a0e]/70" />
              <div className="flex items-baseline justify-between font-mono text-[10px] uppercase tracking-widest opacity-60">
                <span>No. {String(i + 1).padStart(3, "0")}</span>
                <span>{p.created_at ? new Date(p.created_at).getFullYear() : ""}</span>
              </div>
              <p className="mt-2 font-mono text-base font-bold leading-snug">{p.title}</p>
              <p className="mt-1 line-clamp-2 font-mono text-[11px] opacity-70">{p.description}</p>
              <div className="mt-auto flex flex-wrap gap-1 pb-4">
                {p.tags?.slice(0, 3).map((t) => (
                  <span key={t} className="rounded-sm px-1.5 text-[10px] font-semibold" style={{ background: `${pal.cover}55` }}>
                    {t}
                  </span>
                ))}
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

const LABEL_COLORS = ["#c4b5fd", "#fdba74", "#93c5fd", "#86efac", "#f9a8d4", "#fde68a", "#67e8f9"];

function JarLabelsView({ data }: { data: PortfolioData }) {
  const groups = useMemo(() => {
    const m = new Map<string, PortfolioData["skills"]>();
    data.skills.forEach((s) => {
      if (!m.has(s.category)) m.set(s.category, []);
      m.get(s.category)!.push(s);
    });
    return [...m.entries()];
  }, [data.skills]);

  return (
    <div className="mx-auto max-h-[78vh] w-[min(94vw,1000px)] space-y-8 overflow-y-auto px-2 py-2">
      {groups.map(([cat, items], gi) => {
        const color = LABEL_COLORS[gi % LABEL_COLORS.length];
        return (
          <div key={cat}>
            <p className="mb-3 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.3em]" style={{ color }}>
              <span className="h-px w-8" style={{ background: color }} /> {cat}
            </p>
            <div className="flex flex-wrap gap-3">
              {items.map((s, i) => {
                const Icon = iconComponents[s.icon_name as keyof typeof iconComponents] ?? Sparkles;
                return (
                  <motion.div
                    key={s.name}
                    title={s.description}
                    className="group flex items-center gap-2 rounded-lg border-[3px] border-double px-3 py-2 shadow-md"
                    style={{ ...paper("#fdf8ec"), borderColor: color }}
                    initial={{ scale: 0, rotate: -20 }}
                    animate={{ scale: 1, rotate: ((i * 29) % 7) - 3 }}
                    whileHover={{ scale: 1.1, rotate: 0, y: -4 }}
                    transition={{ type: "spring", stiffness: 300, damping: 15, delay: gi * 0.08 + i * 0.03 }}
                    data-cursor="star"
                    data-cursor-color={color}
                  >
                    <Icon size={16} className="transition-transform group-hover:rotate-12" />
                    <span className={`${hand} text-[15px] font-semibold`}>{s.name}</span>
                  </motion.div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shell                                                               */
/* ------------------------------------------------------------------ */

const TITLES: Record<PanelKey, string> = {
  about: "A letter from me",
  experience: "Everything I've pinned up",
  connect: "Send me a postcard",
  projects: "The card catalogue",
  skills: "Every star in the jar",
};

export default function SectionPanel({
  open,
  onClose,
  data,
  onOpenBook,
}: {
  open: PanelKey | null;
  onClose: () => void;
  data: PortfolioData;
  onOpenBook: (i: number) => void;
}) {
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      html.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!mounted) return null;
  const chapter = CHAPTERS.find((c) => (c.action?.type === "panel" && c.action.panel === open) || c.listPanel === open);
  const accent = chapter?.color ?? "#a78bfa";

  return createPortal(
    <AnimatePresence>
      {open === "experience" ? (
        <motion.div
          key="corkwall"
          className="fixed inset-0 z-[60]"
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.03, transition: { duration: 0.3 } }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          role="dialog"
          aria-modal="true"
          aria-label={TITLES[open]}
        >
          <CorkboardView experiences={data.experiences} onClose={onClose} eyebrow={chapter?.eyebrow} accent={accent} />
        </motion.div>
      ) : open && (
        <motion.div
          key="backdrop"
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center overflow-hidden px-3 py-6"
          style={{ background: "radial-gradient(ellipse at center, rgba(13,9,24,0.55), rgba(13,9,24,0.92))", perspective: 1800 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { delay: 0.1 } }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={TITLES[open]}
        >
          <motion.div
            key={open}
            onClick={(e) => e.stopPropagation()}
            initial={{ scale: 0.6, rotateX: 25, y: 120, opacity: 0 }}
            animate={{ scale: 1, rotateX: 0, y: 0, opacity: 1 }}
            exit={{ scale: 0.7, rotateX: -15, y: 80, opacity: 0, transition: { duration: 0.3 } }}
            transition={{ type: "spring", stiffness: 120, damping: 18 }}
            className="relative"
          >
            <div className="mb-5 flex items-end justify-between gap-6 px-2 text-white">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.3em]" style={{ color: accent }}>
                  {chapter?.eyebrow}
                </p>
                <p className={`${hand} text-3xl md:text-4xl`}>{TITLES[open]}</p>
              </div>
              <button
                onClick={onClose}
                aria-label="Close"
                data-cursor="pointer"
                data-cursor-color={accent}
                className="rounded-full border border-white/25 p-2.5 transition-all duration-300 hover:rotate-90 hover:text-black"
                onMouseEnter={(e) => (e.currentTarget.style.background = accent)}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
              >
                <X size={20} />
              </button>
            </div>
            {open === "about" && <LetterView />}
            {open === "connect" && <PostcardView />}
            {open === "projects" && (
              <CatalogueView
                data={data}
                onOpenBook={(i) => {
                  onClose();
                  onOpenBook(i);
                }}
              />
            )}
            {open === "skills" && <JarLabelsView data={data} />}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
