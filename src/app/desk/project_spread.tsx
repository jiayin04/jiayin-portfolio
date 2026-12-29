"use client";

import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ExternalLink, Github, Sparkles, X } from "lucide-react";
import type { ProjectInterface } from "../models/interface";
import { BOOK_COLORS } from "./chapters";

/**
 * The storybook. Once a book has flown off the shelf it opens here as a
 * proper hardback: the cover swings open, the left page holds a taped
 * polaroid and a handwritten title, the right page tells the story with a
 * drop cap and rubber-stamped tags. Turning to another project flips a real
 * page (with content on both sides) around the spine.
 */

const INK = "#2b2236";
const PAPER = "#fbf6ea";

// Fine paper grain, generated once as an inline SVG.
const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .35  0 0 0 0 .27  0 0 0 0 .18  0 0 0 .09 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

const paperStyle = (side: "left" | "right"): CSSProperties => ({
  backgroundColor: side === "left" ? PAPER : "#f8f1e1",
  backgroundImage: `${GRAIN}, radial-gradient(ellipse at ${side === "left" ? "100%" : "0%"} 50%, rgba(120,90,60,0.22), transparent 55%), radial-gradient(ellipse at 50% 120%, rgba(160,120,80,0.12), transparent 60%)`,
  color: INK,
});

const year = (p: ProjectInterface) => (p.created_at ? new Date(p.created_at).getFullYear() : "");

/* ------------------------------------------------------------------ */
/* Page faces                                                          */
/* ------------------------------------------------------------------ */

function LeftPage({ project, index, count }: { project: ProjectInterface; index: number; count: number }) {
  const palette = BOOK_COLORS[index % BOOK_COLORS.length];
  return (
    <div className="relative flex h-full flex-col overflow-hidden p-8 pr-10" style={paperStyle("left")}>
      <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.3em] opacity-50">
        <span>Chapter {String(index + 1).padStart(2, "0")}</span>
        <span>
          {index + 1} / {count}
        </span>
      </div>

      {/* taped polaroid */}
      <motion.div
        className="group relative mx-auto mt-6 w-[86%] bg-white p-3 pb-12 shadow-[0_12px_30px_-10px_rgba(40,20,10,0.45)]"
        initial={{ rotate: -6, y: 20, opacity: 0 }}
        animate={{ rotate: index % 2 ? 2.5 : -2.5, y: 0, opacity: 1 }}
        whileHover={{ rotate: 0, scale: 1.03, y: -4 }}
        transition={{ type: "spring", stiffness: 160, damping: 16, delay: 0.15 }}
        data-cursor="book"
        data-cursor-color={palette.cover}
      >
        <span
          className="absolute -top-3 left-6 h-6 w-20 -rotate-6 opacity-80"
          style={{ background: `repeating-linear-gradient(45deg, ${palette.cover}cc 0 6px, ${palette.cover}88 6px 12px)` }}
        />
        <span className="absolute -top-3 right-6 h-6 w-16 rotate-6 bg-amber-100/80" />
        <div className="aspect-[4/3] overflow-hidden bg-[#eee6d6]">
          {project.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={project.image}
              alt={project.title}
              className="h-full w-full object-cover sepia-[0.15] transition-all duration-500 group-hover:scale-105 group-hover:sepia-0"
            />
          ) : (
            <div
              className="flex h-full w-full items-center justify-center font-[family-name:var(--font-playfairdisplay)] text-7xl italic"
              style={{ background: `linear-gradient(135deg, ${palette.cover}, ${PAPER})`, color: palette.ink }}
            >
              {project.title.slice(0, 1)}
            </div>
          )}
        </div>
        <p className="absolute bottom-3 left-0 right-0 text-center font-[family-name:var(--font-playfairdisplay)] text-sm italic opacity-70">
          {project.title} {year(project) && `· ${year(project)}`}
        </p>
      </motion.div>

      <div className="mt-auto">
        <h2 className="font-[family-name:var(--font-playfairdisplay)] text-[2rem] font-bold italic leading-tight">{project.title}</h2>
        {/* hand drawn underline */}
        <svg viewBox="0 0 300 14" className="mt-1 h-3 w-56" fill="none">
          <motion.path
            d="M2 9 C 60 2, 120 13, 180 6 S 270 4, 298 8"
            stroke={palette.cover}
            strokeWidth="3"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.9, delay: 0.5, ease: "easeInOut" }}
          />
        </svg>
      </div>

      {/* year stamp */}
      {year(project) && (
        <motion.div
          className="absolute bottom-8 right-8 flex h-16 w-16 flex-col items-center justify-center rounded-full border-[3px] border-double text-[10px] font-bold uppercase leading-tight tracking-widest"
          style={{ borderColor: `${palette.cover}`, color: palette.cover }}
          initial={{ scale: 1.8, rotate: -30, opacity: 0 }}
          animate={{ scale: 1, rotate: -14, opacity: 0.85 }}
          transition={{ type: "spring", stiffness: 300, damping: 14, delay: 0.7 }}
        >
          <span>Est.</span>
          <span className="text-sm">{year(project)}</span>
        </motion.div>
      )}
      <span className="pointer-events-none absolute bottom-3 left-0 right-0 text-center text-[10px] opacity-40">{index * 2 + 1}</span>
    </div>
  );
}

const STAMP_INKS = ["#7c3aed", "#c2410c", "#1d4ed8", "#15803d", "#be185d"];

function RightPage({
  project,
  index,
  count,
  onTurn,
  onClose,
}: {
  project: ProjectInterface;
  index: number;
  count: number;
  onTurn?: (to: number) => void;
  onClose?: () => void;
}) {
  const palette = BOOK_COLORS[index % BOOK_COLORS.length];
  const text = project.description?.trim() ?? "";
  const first = text.slice(0, 1);
  const rest = text.slice(1);
  return (
    <div
      className="relative flex h-full flex-col overflow-hidden p-8 pl-10"
      style={{
        ...paperStyle("right"),
        backgroundImage: `${paperStyle("right").backgroundImage}, repeating-linear-gradient(transparent 0 27px, rgba(110,130,190,0.13) 27px 28px)`,
      }}
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-[0.3em] opacity-50">The story</span>
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Put the book back"
            data-cursor="pointer"
            data-cursor-color={palette.cover}
            className="rounded-full p-1.5 transition-all hover:rotate-90 hover:bg-black/10"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <div className="mt-5 min-h-0 flex-1 overflow-y-auto pr-1 [scrollbar-width:thin]">
        <motion.p
          className="whitespace-pre-line text-[15px] leading-[28px]"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.25 }}
        >
          {first && (
            <span
              className="float-left mr-2 mt-1 font-[family-name:var(--font-playfairdisplay)] text-[3.6rem] font-bold leading-[0.8]"
              style={{ color: palette.cover, textShadow: `2px 2px 0 ${palette.ink}22` }}
            >
              {first}
            </span>
          )}
          {rest}
        </motion.p>

        {project.tags?.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-3">
            {project.tags.map((t, i) => {
              const ink = STAMP_INKS[i % STAMP_INKS.length];
              return (
                <motion.span
                  key={t}
                  className="cursor-default rounded-sm border-2 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-[0.15em]"
                  style={{ color: ink, borderColor: ink, mixBlendMode: "multiply" }}
                  initial={{ scale: 2, opacity: 0, rotate: 0 }}
                  animate={{ scale: 1, opacity: 0.85, rotate: ((i * 37) % 9) - 4 }}
                  whileHover={{ scale: 1.12, rotate: 0, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 420, damping: 15, delay: 0.45 + i * 0.08 }}
                >
                  {t}
                </motion.span>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-3 pt-5">
        {project.project_link && (
          <a
            href={project.project_link}
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="code"
            data-cursor-color="#fb923c"
            className="group flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg"
            style={{ background: INK }}
          >
            <Github size={15} className="transition-transform group-hover:-rotate-12" /> Read the code
            <ExternalLink size={13} className="opacity-60" />
          </a>
        )}
        {project.demo_link && (
          <a
            href={project.demo_link}
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="star"
            data-cursor-color={palette.cover}
            className="group flex items-center gap-2 rounded-md border-2 px-4 py-2 text-sm font-semibold transition-all hover:-translate-y-0.5"
            style={{ borderColor: INK }}
            onMouseEnter={(e) => (e.currentTarget.style.background = palette.cover)}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            <Sparkles size={15} className="transition-transform group-hover:rotate-45" /> {/youtu\.?be/.test(project.demo_link) ? "Watch the demo" : "Try it live"}
          </a>
        )}
      </div>

      {onTurn && (
        <div className="mt-4 flex items-center justify-between text-xs">
          <button
            disabled={index === 0}
            onClick={() => onTurn(index - 1)}
            data-cursor="book"
            data-cursor-color={palette.cover}
            className="flex items-center gap-1 opacity-60 transition-opacity hover:opacity-100 disabled:opacity-20"
          >
            <ArrowLeft size={14} /> Previous
          </button>
          <span className="opacity-40">{index * 2 + 2}</span>
          <button
            disabled={index >= count - 1}
            onClick={() => onTurn(index + 1)}
            data-cursor="book"
            data-cursor-color={palette.cover}
            className="flex items-center gap-1 opacity-60 transition-opacity hover:opacity-100 disabled:opacity-20"
          >
            Turn the page <ArrowRight size={14} />
          </button>
        </div>
      )}

      {/* dog-eared corner: hover to peek, click to turn */}
      {onTurn && index < count - 1 && (
        <button
          aria-label="Turn the page"
          onClick={() => onTurn(index + 1)}
          data-cursor="book"
          data-cursor-color={palette.cover}
          className="group absolute bottom-0 right-0 h-16 w-16"
        >
          <span
            className="absolute bottom-0 right-0 h-6 w-6 transition-all duration-300 ease-out group-hover:h-14 group-hover:w-14"
            style={{
              background: `linear-gradient(135deg, #e9dfc8 0%, #d8ccb0 48%, transparent 50%)`,
              transform: "rotate(180deg)",
              filter: "drop-shadow(-3px -3px 4px rgba(0,0,0,0.18))",
            }}
          />
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The book                                                            */
/* ------------------------------------------------------------------ */

interface Flip {
  id: number;
  dir: 1 | -1;
  from: number;
  to: number;
}

function Face({ children, back = false }: { children: ReactNode; back?: boolean }) {
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", transform: back ? "rotateY(180deg)" : undefined }}
    >
      {children}
    </div>
  );
}

function Storybook({
  projects,
  start,
  onClose,
  onIndex,
}: {
  projects: ProjectInterface[];
  start: number;
  onClose: () => void;
  onIndex: (i: number) => void;
}) {
  const count = projects.length;
  const [left, setLeft] = useState(start);
  const [right, setRight] = useState(start);
  const [flip, setFlip] = useState<Flip | null>(null);
  const [coverOpen, setCoverOpen] = useState(false);
  const palette = BOOK_COLORS[right % BOOK_COLORS.length];

  const turn = useCallback(
    (to: number) => {
      if (flip || to < 0 || to >= count || to === right) return;
      const dir = to > right ? 1 : -1;
      // The page lifts off one side, so that side shows the new project straight away.
      if (dir === 1) setRight(to);
      else setLeft(to);
      setFlip({ id: Date.now(), dir, from: dir === 1 ? right : left, to });
      onIndex(to);
    },
    [flip, count, right, left, onIndex]
  );

  const landed = () => {
    if (!flip) return;
    if (flip.dir === 1) setLeft(flip.to);
    else setRight(flip.to);
    setFlip(null);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") turn(right + 1);
      if (e.key === "ArrowLeft") turn(right - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [turn, right, onClose]);

  // Page-stack thickness on each side shows how far through the shelf you are.
  const done = count > 1 ? right / (count - 1) : 0;
  const edge = (w: number, side: "left" | "right"): CSSProperties => ({
    width: Math.max(3, w),
    [side]: -Math.max(3, w) + 2,
    background: `repeating-linear-gradient(90deg, #efe6d2 0 1px, #d9ccb0 1px 2px)`,
    boxShadow: side === "left" ? "-2px 0 4px rgba(0,0,0,0.25)" : "2px 0 4px rgba(0,0,0,0.25)",
  });

  return (
    <motion.div
      onClick={(e) => e.stopPropagation()}
      className="relative h-[min(80vh,640px)] w-[min(92vw,1100px)]"
      style={{ transformStyle: "preserve-3d" }}
      initial={{ rotateX: 28, scale: 0.55, y: 60, opacity: 0 }}
      animate={{ rotateX: 0, scale: 1, y: 0, opacity: 1 }}
      exit={{ rotateX: 24, scale: 0.6, y: 40, opacity: 0, transition: { duration: 0.3 } }}
      transition={{ delay: 0.75, type: "spring", stiffness: 110, damping: 17 }}
      onAnimationComplete={() => setCoverOpen(true)}
    >
      {/* hardback cover peeking around the pages */}
      <div
        className="absolute -inset-3 rounded-xl"
        style={{
          background: `radial-gradient(ellipse at 30% 20%, ${palette.cover}, ${palette.ink} 140%)`,
          boxShadow: "0 40px 80px -20px rgba(0,0,0,0.7), inset 0 0 0 2px rgba(255,255,255,0.08)",
          transition: "background 0.6s",
        }}
      />
      {/* page edges */}
      <div className="absolute inset-y-1 rounded-l-sm" style={edge(12 * done + 2, "left")} />
      <div className="absolute inset-y-1 rounded-r-sm" style={edge(12 * (1 - done) + 2, "right")} />

      {/* bookmark ribbon */}
      <motion.div
        className="absolute -bottom-10 left-[calc(50%+14px)] z-30 h-24 w-4 origin-top"
        style={{ background: `linear-gradient(${palette.cover}, ${palette.ink})`, clipPath: "polygon(0 0,100% 0,100% 100%,50% 82%,0 100%)" }}
        animate={{ rotate: [2, -3, 2] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="relative flex h-full" style={{ transformStyle: "preserve-3d", perspective: 4200 }}>
        <section className="relative w-1/2 overflow-hidden rounded-l-md">
          <LeftPage key={left} project={projects[left]} index={left} count={count} />
        </section>
        <section className="relative w-1/2 overflow-hidden rounded-r-md">
          <RightPage key={right} project={projects[right]} index={right} count={count} onTurn={turn} onClose={onClose} />
        </section>

        {/* the turning leaf: old page on the front, new page on the back */}
        {flip && (
          <motion.div
            key={flip.id}
            className="absolute inset-y-0 w-1/2"
            style={{
              left: flip.dir === 1 ? "50%" : 0,
              transformOrigin: flip.dir === 1 ? "left center" : "right center",
              transformStyle: "preserve-3d",
              zIndex: 20,
            }}
            initial={{ rotateY: 0 }}
            animate={{ rotateY: flip.dir === 1 ? -180 : 180 }}
            transition={{ duration: 0.85, ease: [0.45, 0.05, 0.25, 1] }}
            onAnimationComplete={landed}
          >
            <Face>
              {flip.dir === 1 ? (
                <RightPage project={projects[flip.from]} index={flip.from} count={count} />
              ) : (
                <LeftPage project={projects[flip.from]} index={flip.from} count={count} />
              )}
              <motion.div
                className="pointer-events-none absolute inset-0"
                style={{ background: `linear-gradient(${flip.dir === 1 ? 90 : 270}deg, rgba(0,0,0,0.35), transparent 60%)` }}
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.9, 0] }}
                transition={{ duration: 0.85 }}
              />
            </Face>
            <Face back>
              {flip.dir === 1 ? (
                <LeftPage project={projects[flip.to]} index={flip.to} count={count} />
              ) : (
                <RightPage project={projects[flip.to]} index={flip.to} count={count} />
              )}
              <motion.div
                className="pointer-events-none absolute inset-0"
                style={{ background: `linear-gradient(${flip.dir === 1 ? 270 : 90}deg, rgba(0,0,0,0.3), transparent 60%)` }}
                initial={{ opacity: 1 }}
                animate={{ opacity: 0 }}
                transition={{ duration: 0.85 }}
              />
            </Face>
          </motion.div>
        )}

        {/* front cover swinging open on arrival */}
        {!coverOpen && (
          <div
            className="absolute inset-y-[-12px] right-[-12px] w-[calc(50%+12px)] rounded-r-xl"
            style={{ transformOrigin: "left center", transformStyle: "preserve-3d", zIndex: 25 }}
          >
            <div
              className="absolute inset-0 flex flex-col items-center justify-center rounded-r-xl"
              style={{
                background: `radial-gradient(ellipse at 30% 20%, ${palette.cover}, ${palette.ink} 140%)`,
                color: "#f5e6b8",
                backfaceVisibility: "hidden",
              }}
            >
              <div className="absolute inset-5 rounded-lg border border-[#f5e6b8]/50" />
              <p className="font-[family-name:var(--font-playfairdisplay)] text-3xl italic">{projects[right].title}</p>
            </div>
          </div>
        )}
        <AnimatePresence>
          {coverOpen && (
            <motion.div
              key="cover"
              className="absolute inset-y-[-12px] right-[-12px] w-[calc(50%+12px)] rounded-r-xl"
              style={{ transformOrigin: "left center", transformStyle: "preserve-3d", zIndex: 25 }}
              initial={{ rotateY: 0 }}
              animate={{ rotateY: -178, opacity: [1, 1, 0] }}
              transition={{ duration: 1, ease: [0.5, 0, 0.2, 1], opacity: { times: [0, 0.85, 1], duration: 1 } }}
            >
              <div
                className="absolute inset-0 flex flex-col items-center justify-center rounded-r-xl"
                style={{
                  background: `radial-gradient(ellipse at 30% 20%, ${palette.cover}, ${palette.ink} 140%)`,
                  color: "#f5e6b8",
                  backfaceVisibility: "hidden",
                }}
              >
                <div className="absolute inset-5 rounded-lg border border-[#f5e6b8]/50" />
                <p className="font-[family-name:var(--font-playfairdisplay)] text-3xl italic">{projects[right].title}</p>
              </div>
              {/* marbled endpaper on the inside of the cover */}
              <div
                className="absolute inset-0 rounded-l-xl"
                style={{
                  transform: "rotateY(180deg)",
                  backfaceVisibility: "hidden",
                  background: `radial-gradient(circle at 20% 30%, ${palette.cover}aa, transparent 35%), radial-gradient(circle at 70% 60%, #f5e6b8aa, transparent 40%), radial-gradient(circle at 40% 85%, ${palette.ink}aa, transparent 35%), ${PAPER}`,
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* spine crease */}
        <div className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-10 -translate-x-1/2 bg-gradient-to-r from-transparent via-black/20 to-transparent" />
      </div>
    </motion.div>
  );
}

export default function ProjectSpread({
  projects,
  index,
  onClose,
  onIndex,
}: {
  projects: ProjectInterface[];
  index: number | null;
  onClose: () => void;
  onIndex: (i: number) => void;
}) {
  const open = index !== null && !!projects[index];

  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="spread-backdrop"
          className="fixed inset-0 z-[55] flex items-center justify-center"
          style={{ perspective: 4200, background: "radial-gradient(ellipse at center, rgba(13,9,24,0.45), rgba(13,9,24,0.85))" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.3 } }}
          transition={{ delay: 0.7, duration: 0.35 }}
          onClick={onClose}
        >
          <Storybook projects={projects} start={index!} onClose={onClose} onIndex={onIndex} />
          <p className="pointer-events-none absolute bottom-5 left-0 right-0 text-center text-xs text-white/50">
            ← → to turn pages · Esc to put the book back
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
