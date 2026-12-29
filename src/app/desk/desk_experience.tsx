"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { preload } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useTheme } from "next-themes";
import { ChevronDown, List, Sparkles, Zap } from "lucide-react";
import { iconComponents } from "../utils/icons";
import { CHAPTERS, SKY_COLORS, OBJECT_STYLE, PANEL_FOR_OBJECT, REVEAL_AT, type ObjectId, type PanelKey } from "./chapters";
import SectionPanel from "./section_panel";
import RoomNav from "./room_nav";
import ProjectSpread from "./project_spread";
import { skillCategories, usePortfolioData } from "./use_portfolio_data";
import { useChapterWheel } from "./use_chapter_wheel";

const loadScene = () => import("./desk_scene");
const DeskScene = dynamic(loadScene, { ssr: false });

const scrollToChapter = (i: number) => window.scrollTo({ top: i * window.innerHeight, behavior: "smooth" });
const SKILLS = CHAPTERS.findIndex((c) => c.id === "skills");
const PROJECTS = CHAPTERS.findIndex((c) => c.id === "projects");

const ROLES = ["a software developer", "a problem solver", "an innovator"];

/**
 * The roles swap in place, inside a box as wide as the longest one, so nothing
 * around them moves (the old typewriter pushed the slogan back and forth).
 */
function RoleFlip({ dark }: { dark: boolean }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setI((n) => (n + 1) % ROLES.length), 2600);
    return () => window.clearInterval(t);
  }, []);
  const longest = ROLES.reduce((a, b) => (b.length > a.length ? b : a));
  return (
    <span className="relative inline-grid overflow-hidden align-baseline">
      {/* invisible sizer keeps the width fixed */}
      <span className="invisible col-start-1 row-start-1 font-semibold">{longest}</span>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={ROLES[i]}
          className={`col-start-1 row-start-1 font-semibold ${dark ? "text-violet-200" : "text-[#b4572e]"}`}
          initial={{ y: "70%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "-70%", opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          {ROLES[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/*
 * Opening screen. Night: a little desk lamp clicks on and its light spills out.
 * Morning: the sun rises over a hill.
 *
 * Every moving part is a CSS animation of opacity or transform only. Those run on the
 * browser's compositor thread, so they stay smooth even while the main thread is busy
 * building the 3D room (JS-driven animation froze during those moments).
 */
const SPLASH_CSS = `
@keyframes sp-flicker { 0%,40% { opacity: .12 } 48% { opacity: 1 } 54% { opacity: .35 } 62%,100% { opacity: 1 } }
@keyframes sp-pool { 0%,40% { opacity: 0 } 48% { opacity: .9 } 54% { opacity: .3 } 62%,100% { opacity: 1 } }
@keyframes sp-rise { from { transform: translate3d(0, 46px, 0) } to { transform: translate3d(0, 0, 0) } }
@keyframes sp-spin { to { transform: rotate(360deg) } }
@keyframes sp-in { from { opacity: 0; transform: translate3d(0, 8px, 0) } to { opacity: 1; transform: none } }
@keyframes sp-bar { from { transform: translate3d(-100%, 0, 0) } to { transform: translate3d(300%, 0, 0) } }
@keyframes sp-breathe { 0%,100% { opacity: .75 } 50% { opacity: 1 } }
.sp-flicker { animation: sp-flicker 1.4s ease-out both, sp-breathe 2.6s ease-in-out 1.4s infinite; will-change: opacity }
.sp-pool { animation: sp-pool 1.4s ease-out both; will-change: opacity }
.sp-rise { animation: sp-rise 1.5s cubic-bezier(.22,1,.36,1) both; will-change: transform }
.sp-spin { animation: sp-spin 18s linear infinite; will-change: transform }
.sp-in { animation: sp-in .7s ease-out .25s both }
.sp-bar { animation: sp-bar 1.3s ease-in-out infinite; will-change: transform }
`;

function Splash({ dark }: { dark: boolean }) {
  const ink = dark ? "#f6e7c8" : "#241c38";
  const glow = dark ? "#fcd58a" : "#f6a85b";
  return (
    <motion.div
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center"
      style={{
        background: dark
          ? "radial-gradient(ellipse at 50% 45%, #1b1433 0%, #0b0818 60%, #07050f 100%)"
          : "radial-gradient(ellipse at 50% 45%, #fff6e8 0%, #f6e7d3 60%, #efdcc4 100%)",
      }}
      // opacity and scale only, so the hand-off is composited too
      exit={{ opacity: 0, scale: 1.04, transition: { duration: 0.8, ease: "easeOut" } }}
    >
      <style>{SPLASH_CSS}</style>
      <div className="relative h-32 w-40">
        {dark ? (
          <>
            {/* light cone + pool: a blurred-looking gradient, faded in by CSS */}
            <div
              className="sp-pool absolute"
              style={{
                left: 58,
                top: 62,
                width: 96,
                height: 62,
                background: `radial-gradient(ellipse 60% 100% at 50% 0%, ${glow}55, ${glow}22 55%, transparent 75%)`,
                clipPath: "polygon(30% 0, 70% 0, 100% 100%, 0 100%)",
              }}
            />
            <div
              className="sp-pool absolute rounded-[50%]"
              style={{ left: 58, top: 111, width: 96, height: 14, background: `radial-gradient(ellipse at center, ${glow}66, transparent 70%)` }}
            />
            <svg viewBox="0 0 160 128" className="absolute inset-0 h-full w-full" fill="none" stroke={ink} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M40 120 h34" />
              <path d="M57 120 L57 112 L48 70 L80 40" />
              <circle cx="48" cy="70" r="3" />
              <path d="M80 40 L106 42 L126 62 L86 62 Z" fill="#0b0818" />
            </svg>
            {/* the bulb */}
            <div
              className="sp-flicker absolute rounded-full"
              style={{ left: 100, top: 58, width: 12, height: 12, background: glow, boxShadow: `0 0 18px 6px ${glow}99` }}
            />
          </>
        ) : (
          <>
            {/* the sun sits in a box clipped at the hill line, so it rises from behind it */}
            <div className="absolute inset-0 overflow-hidden" style={{ clipPath: "path('M0 0 L160 0 L160 90 Q120 104 80 92 Q40 80 0 96 Z')" }}>
              <div className="sp-rise absolute" style={{ left: 48, top: 48, width: 64, height: 64 }}>
                <div className="absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle, ${glow} 0 26%, ${glow}44 27% 40%, transparent 41%)` }} />
                <svg viewBox="0 0 64 64" className="sp-spin absolute inset-0 h-full w-full">
                  {Array.from({ length: 10 }).map((_, i) => {
                    const a = (i / 10) * Math.PI * 2;
                    return (
                      <line
                        key={i}
                        x1={32 + Math.cos(a) * 23}
                        y1={32 + Math.sin(a) * 23}
                        x2={32 + Math.cos(a) * 30}
                        y2={32 + Math.sin(a) * 30}
                        stroke={glow}
                        strokeWidth="2.4"
                        strokeLinecap="round"
                      />
                    );
                  })}
                </svg>
              </div>
            </div>
            <svg viewBox="0 0 160 128" className="absolute inset-0 h-full w-full" fill="none">
              <path d="M0 96 Q40 80 80 92 T160 90" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </>
        )}
      </div>
      <p className="sp-in mt-6 font-[family-name:var(--font-playfairdisplay)] text-3xl font-bold italic md:text-4xl" style={{ color: ink }}>
        Kok Jia Yin
      </p>
      <div className="mt-5 h-px w-28 overflow-hidden rounded-full" style={{ background: `${ink}22` }}>
        <div className="sp-bar h-full w-1/3 rounded-full" style={{ background: glow }} />
      </div>
      <p className="mt-3 text-[10px] uppercase tracking-[0.35em]" style={{ color: ink, opacity: 0.45 }}>
        {dark ? "switching on the lamp" : "good morning"}
      </p>
    </motion.div>
  );
}

function useFontsReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    document.fonts.ready.then(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);
  return ready;
}

export default function DeskExperience({ onQuickView }: { onQuickView: () => void }) {
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme !== "light";
  const data = usePortfolioData();
  const fontsReady = useFontsReady();
  const progress = useRef(0);
  const [chapter, setChapter] = useState(0);
  const [revealed, setRevealed] = useState(0);
  const [panel, setPanel] = useState<PanelKey | null>(null);
  const [lampOn, setLampOn] = useState(true);
  const [wish, setWish] = useState(0);
  const [planeFlights, setPlaneFlights] = useState(0);
  const [jarOpen, setJarOpen] = useState(false);
  const [skyCat, setSkyCat] = useState(0);
  const [roomReady, setRoomReady] = useState(false);
  const [skyFocus, setSkyFocus] = useState<string | null>(null);
  const markReady = useCallback(() => setRoomReady(true), []);
  const [splashMin, setSplashMin] = useState(false);
  // Start the 3D room only after the splash has painted, so its first heavy frame
  // doesn't hold the splash back from appearing.
  const [sceneOn, setSceneOn] = useState(false);
  useEffect(() => {
    // Fetch the room's code and its biggest picture side by side, not one after the other.
    loadScene();
    preload("/galaxy_room.jpg", { as: "image", crossOrigin: "anonymous" });
    let r2 = 0;
    const r1 = requestAnimationFrame(() => (r2 = requestAnimationFrame(() => setSceneOn(true))));
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
    };
  }, []);
  useEffect(() => {
    const t = window.setTimeout(() => setSplashMin(true), 1600);
    return () => window.clearTimeout(t);
  }, []);
  // Never keep the veil up forever, even if the 3D view is slow to start.
  useEffect(() => {
    const t = window.setTimeout(markReady, 12000);
    return () => window.clearTimeout(t);
  }, [markReady]);
  const [openBook, setOpenBook] = useState<number | null>(null);
  const [settled, setSettled] = useState(true);
  const [bookCovering, setBookCovering] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    html.style.scrollSnapType = "y proximity";
    html.classList.add("room-mode");
    const onScroll = () => {
      const p = window.scrollY / window.innerHeight;
      progress.current = p;
      const n = Math.min(CHAPTERS.length - 1, Math.max(0, Math.round(p)));
      setChapter(n);
      // Captions only show once you stop between two spots, so they never block the view mid-move.
      setSettled(Math.abs(p - n) < 0.06);
      setRevealed((r) => Math.max(r, Math.min(CHAPTERS.length - 1, Math.floor(p + 0.45))));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      html.style.scrollSnapType = "";
      html.classList.remove("room-mode");
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const skyCats = skillCategories(data.skills);
  const toggleJar = useCallback(() => {
    setSkyCat(0);
    setJarOpen((v) => !v);
  }, []);
  // The sky turns to the next category on its own every 11 s; picking one restarts the wait.
  useEffect(() => {
    if (!jarOpen || skyCats.length < 2 || skyFocus) return;
    const id = window.setTimeout(() => setSkyCat((c) => (c + 1) % skyCats.length), 11000);
    return () => window.clearTimeout(id);
  }, [jarOpen, skyCat, skyCats.length, skyFocus]);

  // Stars fly back into the jar, and books go back on the shelf, when you move on.
  useEffect(() => {
    if (chapter !== SKILLS) setJarOpen(false);
    if (chapter !== PROJECTS && chapter !== CHAPTERS.length - 1) setOpenBook(null);
  }, [chapter]);

  useEffect(() => {
    if (openBook === null) return;
    const t = window.setTimeout(() => setBookCovering(true), 1300);
    return () => {
      window.clearTimeout(t);
      setBookCovering(false);
    };
  }, [openBook === null]); // eslint-disable-line react-hooks/exhaustive-deps

  const sendPlane = useCallback(() => {
    setPlaneFlights((n) => n + 1);
    window.setTimeout(() => setPanel("connect"), 1300);
  }, []);

  // Travel to the skills stop first, then uncork the jar on arrival (or forget it if you go elsewhere).
  const jarWait = useRef(0);
  const visitJar = useCallback(() => {
    window.clearInterval(jarWait.current);
    scrollToChapter(SKILLS);
    const started = performance.now();
    jarWait.current = window.setInterval(() => {
      const waited = performance.now() - started;
      const there = Math.abs(progress.current - SKILLS) < 0.02;
      if (there && waited > 700) {
        setSkyCat(0);
        setJarOpen(true);
      } else if (waited < 4000) return;
      window.clearInterval(jarWait.current);
    }, 100);
  }, []);
  useEffect(() => () => window.clearInterval(jarWait.current), []);

  const goTo = (id: ObjectId) => {
    const idx = CHAPTERS.findIndex((c) => c.object === id);
    if (idx !== -1 && idx !== chapter && chapter !== CHAPTERS.length - 1) scrollToChapter(idx);
  };

  const onSelect = useCallback(
    (id: ObjectId) => {
      if (id === "lamp") return setLampOn((v) => !v);
      if (id === "window") return setWish((w) => w + 1);
      if (id === "jar") return chapter === SKILLS ? toggleJar() : visitJar();
      if (id === "plane") return sendPlane();
      const key = PANEL_FOR_OBJECT[id];
      if (!key) return;
      goTo(id);
      setPanel(key);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chapter, sendPlane]
  );

  const onOpenBook = useCallback(
    (i: number) => {
      if (chapter === PROJECTS) return setOpenBook(i);
      // Travel to the shelf first, then pull the book out once we're there.
      scrollToChapter(PROJECTS);
      window.setTimeout(() => setOpenBook(i), 1100);
    },
    [chapter]
  );

  const current = CHAPTERS[chapter];
  const runAction = () => {
    const a = current.action;
    if (!a) return;
    if (a.type === "panel") return a.panel === "connect" ? sendPlane() : setPanel(a.panel);
    if (a.type === "burst") return toggleJar();
    if (a.type === "openBook") return data.projects.length ? setOpenBook(0) : setPanel("projects");
  };

  const closePanel = useCallback(() => setPanel(null), []);
  const closeBook = useCallback(() => setOpenBook(null), []);
  const ctaLabel = current.action?.type === "burst" && jarOpen ? "Put the stars back" : current.cta;
  // The skills stop keeps its card while the sky is open (it holds "Put the stars back"); no other stop does.
  const hideCard = openBook !== null || panel !== null || (jarOpen && chapter !== SKILLS);

  // Scrolling moves one stop at a time, except while a book or close-up is open.
  const wheelOff = useRef(false);
  useEffect(() => {
    wheelOff.current = openBook !== null || panel !== null;
  }, [openBook, panel]);
  useChapterWheel(CHAPTERS.length, scrollToChapter, wheelOff);

  return (
    <>
      <AnimatePresence>{!(roomReady && splashMin) && <Splash key="splash" dark={dark} />}</AnimatePresence>
      <RoomNav chapter={chapter} onGo={scrollToChapter} />
      <div className="fixed inset-0 z-0">
        {sceneOn && (
        <DeskScene
          progress={progress}
          revealed={revealed}
          chapter={chapter}
          dark={dark}
          lampOn={lampOn}
          wish={wish}
          planeFlights={planeFlights}
          jarOpen={jarOpen}
          skyCat={skyCat}
          skyFocus={skyFocus}
          openBook={openBook}
          fontsReady={fontsReady}
          data={data}
          onSelect={onSelect}
          onOpenBook={onOpenBook}
          paused={panel !== null || bookCovering}
          onReady={markReady}
        />
        )}
      </div>

      {/* Invisible scroll track: one screen per chapter. Ids keep the navbar working. */}
      <div className="pointer-events-none relative z-10">
        {CHAPTERS.map((c) => (
          <section key={c.id} id={c.id} className="h-screen snap-start" style={{ scrollMarginTop: 0 }} aria-label={c.title} />
        ))}
      </div>

      {/* Morning haze: in light mode a soft wash of window light behind your name keeps it readable without a box */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[15] transition-opacity duration-700"
        style={{
          opacity: !dark && chapter === 0 && !hideCard ? 1 : 0,
          background:
            "radial-gradient(ellipse 75% 70% at 0% 88%, rgba(251,243,230,0.94) 0%, rgba(251,243,230,0.8) 35%, rgba(251,243,230,0.35) 60%, rgba(251,243,230,0) 78%)",
        }}
      />
      {/* Chapter card */}
      <div className={`pointer-events-none fixed inset-0 z-20 flex items-end ${chapter === 0 ? "p-6 md:p-12" : "justify-center pb-7"}`}>
        <AnimatePresence mode="wait">
          {hideCard ? null : chapter === 0 ? (
            <motion.div
              key="hero"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.7 }}
              className={`pointer-events-auto mb-[5vh] max-w-3xl ${dark ? "text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.7)]" : "text-[#241c38]"}`}
            >
              <p className="text-sm font-medium tracking-wide opacity-70 md:text-base">Hi, I&apos;m</p>
              <h1 className="mt-1 font-[family-name:var(--font-playfairdisplay)] text-6xl font-bold leading-[0.95] tracking-tight md:text-8xl lg:text-[7.5rem]">
                Kok Jia Yin
              </h1>
              <p className="mt-5 flex items-baseline gap-2 text-lg opacity-90 md:text-2xl">
                <span className="opacity-60">I&apos;m</span>
                <RoleFlip dark={dark} />
              </p>
              <p className="mt-2 font-[family-name:var(--font-playfairdisplay)] text-base italic opacity-60 md:text-lg">Work hard, dream big.</p>
              <div className="mt-8 flex flex-wrap items-center gap-5">
                <button
                  onClick={sendPlane}
                  data-cursor="plane"
                  data-cursor-color={OBJECT_STYLE.plane.color}
                  className={`rounded-full border px-6 py-2.5 text-sm font-semibold tracking-wide backdrop-blur-md transition-all duration-300 active:scale-95 ${dark ? "border-amber-100/50 bg-amber-50/10 text-amber-50 hover:border-amber-200 hover:bg-amber-100 hover:text-[#2a1a0e] hover:shadow-[0_0_28px_rgba(253,230,138,0.45)]" : "border-[#241c38] bg-[#241c38] text-[#fdf3e4] hover:border-[#b4572e] hover:bg-[#b4572e] hover:shadow-[0_8px_24px_rgba(180,87,46,0.3)]"}`}
                >
                  Let&apos;s connect
                </button>
                <button
                  onClick={() => scrollToChapter(1)}
                  className={`flex items-center gap-1.5 text-sm opacity-70 transition-all hover:opacity-100 ${dark ? "hover:text-amber-200" : "hover:text-[#b4572e]"}`}
                >
                  Explore my room <ChevronDown className="animate-bounce" size={16} />
                </button>
              </div>
            </motion.div>
          ) : settled ? (
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10, transition: { duration: 0.15 } }}
              transition={{ duration: 0.35, delay: 0.15 }}
              className={`pointer-events-none mx-auto flex flex-col items-center text-center ${dark ? "text-white" : "rounded-2xl bg-[#fbf3e6]/80 px-6 pb-3 pt-2.5 text-[#241c38] shadow-[0_12px_30px_-12px_rgba(120,80,40,0.35)] backdrop-blur-md"}`}
            >
              <p className={`text-[10px] font-semibold uppercase tracking-[0.35em] ${dark ? "drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]" : "drop-shadow-[0_1px_6px_rgba(255,244,228,1)]"}`} style={{ color: dark ? current.color : "#8a4a2a" }}>
                {current.eyebrow}
              </p>
              <h2 className={`mt-1 font-[family-name:var(--font-playfairdisplay)] text-2xl italic md:text-3xl ${dark ? "drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]" : "drop-shadow-[0_1px_10px_rgba(255,244,228,1)]"}`}>
                {current.title}
              </h2>

              {(current.action || current.listPanel) && (
                <div className="pointer-events-auto mt-3 flex items-center gap-2">
                  {current.action && (
                    <button
                      onClick={runAction}
                      data-cursor={current.object ? OBJECT_STYLE[current.object].cursor : "pointer"}
                      data-cursor-color={current.color}
                      className="rounded-full px-4 py-1.5 text-xs font-semibold text-black transition-transform duration-200 hover:scale-105 active:scale-95"
                      style={dark ? { background: current.color, boxShadow: `0 6px 20px ${current.color}55` } : { background: "#241c38", color: "#fdf3e4", boxShadow: "0 6px 18px rgba(36,28,56,0.25)" }}
                    >
                      {ctaLabel}
                    </button>
                  )}
                  {current.listPanel && (
                    <button
                      onClick={() => setPanel(current.listPanel!)}
                      data-cursor="pointer"
                      data-cursor-color={current.color}
                      className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${dark ? "bg-black/30 text-white/80 hover:bg-black/60 hover:text-white" : "bg-white/55 text-[#241c38]/80 hover:bg-white/90 hover:text-[#241c38]"}`}
                    >
                      <List size={13} /> List
                    </button>
                  )}
                </div>
              )}

              {chapter === CHAPTERS.length - 1 && (
                <div className="pointer-events-auto mt-3 flex flex-wrap justify-center gap-2">
                  {(["frame", "bookshelf", "jar", "corkboard", "plane"] as ObjectId[]).map((id) => (
                    <button
                      key={id}
                      onClick={() => {
                        if (id === "bookshelf") return scrollToChapter(PROJECTS);
                        onSelect(id);
                      }}
                      data-cursor={OBJECT_STYLE[id].cursor}
                      data-cursor-color={OBJECT_STYLE[id].color}
                      className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-colors duration-200 hover:text-black ${dark ? "bg-black/30 text-white" : "bg-white/60 text-[#241c38]"}`}
                      style={{ borderColor: OBJECT_STYLE[id].color }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = OBJECT_STYLE[id].color)}
                      onMouseLeave={(e) => (e.currentTarget.style.background = "")}
                    >
                      {OBJECT_STYLE[id].label}
                    </button>
                  ))}
                  <p className="w-full text-[10px] opacity-60">© {new Date().getFullYear()} Kok Jia Yin · Built with 💜</p>
                </div>
              )}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* Chapter rail: quiet ticks, the current one longer and lit */}
      <nav aria-label="Room chapters" className="fixed right-6 top-1/2 z-[55] hidden -translate-y-1/2 flex-col items-end gap-3.5 md:flex">
        {CHAPTERS.map((c, i) => {
          const locked = c.object ? revealed < REVEAL_AT[c.object] : revealed < i;
          const active = i === chapter;
          return (
            <button
              key={c.id}
              onClick={() => scrollToChapter(i)}
              data-cursor="pointer"
              data-cursor-color="#e9e3ff"
              aria-label={c.title}
              className="group relative flex h-4 w-12 items-center justify-end"
            >
              <span className="pointer-events-none absolute right-8 whitespace-nowrap rounded-full bg-[#0b0818]/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.25em] text-white opacity-0 shadow-lg backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100">
                {c.title}
              </span>
              <span
                className="block h-px rounded-full transition-all duration-500"
                style={{
                  width: active ? 26 : 12,
                  background: dark
                    ? active ? "#fff" : locked ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.45)"
                    : active ? "#241c38" : locked ? "rgba(36,28,56,0.2)" : "rgba(36,28,56,0.5)",
                  boxShadow: active && dark ? "0 0 8px rgba(255,255,255,0.8)" : "none",
                }}
              />
            </button>
          );
        })}
      </nav>

      {/* Star chart: a calm, readable list of the skills circling in the sky right now */}
      <AnimatePresence mode="wait">
        {jarOpen && skyCats[skyCat] && (
          <motion.aside
            key={`legend-${skyCat}`}
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0, transition: { duration: 0.5, delay: 0.9 } }}
            exit={{ opacity: 0, x: -16, transition: { duration: 0.25 } }}
            className="fixed left-6 top-1/2 z-30 hidden w-64 -translate-y-1/2 rounded-2xl border border-white/10 bg-[#0b1024]/65 p-5 text-white shadow-2xl backdrop-blur-md md:block lg:left-10"
            onMouseLeave={() => setSkyFocus(null)}
          >
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/45">
              Star chart · {skyCat + 1}/{skyCats.length}
            </p>
            <p className="mt-1 flex items-center gap-2 font-[family-name:var(--font-playfairdisplay)] text-2xl italic">
              <span className="block h-2 w-2 rounded-full" style={{ background: SKY_COLORS[skyCat % SKY_COLORS.length], boxShadow: `0 0 10px ${SKY_COLORS[skyCat % SKY_COLORS.length]}` }} />
              {skyCats[skyCat].name}
            </p>
            <ul className="mt-4 space-y-0.5">
              {skyCats[skyCat].skills.map((sk) => {
                const Icon = iconComponents[sk.icon_name as keyof typeof iconComponents] ?? Sparkles;
                const on = skyFocus === sk.name;
                const c = SKY_COLORS[skyCat % SKY_COLORS.length];
                return (
                  <li
                    key={sk.name}
                    onMouseEnter={() => setSkyFocus(sk.name)}
                    data-cursor="star"
                    data-cursor-color={c}
                    className="cursor-default rounded-lg px-2.5 py-1.5 transition-colors duration-200"
                    style={{ background: on ? `${c}22` : "transparent" }}
                  >
                    <span className="flex items-center gap-2.5 text-sm" style={{ color: on ? "#fff" : "rgba(255,255,255,0.78)" }}>
                      <Icon size={14} style={{ color: c }} />
                      {sk.name}
                    </span>
                    {on && sk.description && <span className="mt-1 block pl-6 text-[11px] leading-relaxed text-white/55">{sk.description}</span>}
                  </li>
                );
              })}
            </ul>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Star-trail categories: each pick turns the sky half a circle */}
      <AnimatePresence>
        {jarOpen && skyCats.length > 1 && (
          <motion.div
            key="skycats"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="fixed inset-x-0 bottom-36 z-30 flex justify-center px-4"
          >
            <div className="nice-scroll flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/10 bg-[#0b1024]/60 px-1.5 py-1 backdrop-blur-md">
              {skyCats.map((c, i) => (
                <button
                  key={c.name}
                  onClick={() => {
                    setSkyFocus(null);
                    setSkyCat(i);
                  }}
                  data-cursor="pointer"
                  data-cursor-color={SKY_COLORS[i % SKY_COLORS.length]}
                  className={`shrink-0 rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] transition-colors duration-300 ${
                    i === skyCat ? "bg-white/15 text-white" : "text-white/45 hover:text-white/85"
                  }`}
                >
                  <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle" style={{ background: SKY_COLORS[i % SKY_COLORS.length] }} />
                  {c.name}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick view switch for people in a hurry */}
      {/* <button
        onClick={onQuickView}
        data-cursor="pointer"
        data-cursor-color="#fcd34d"
        className={`fixed bottom-6 right-6 z-30 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.25em] transition-colors duration-200 ${dark ? "text-white/50 hover:text-amber-200" : "text-[#241c38]/55 hover:text-[#b4572e]"}`}
      >
        <Zap size={12} /> Quick view
      </button> */}

      <ProjectSpread projects={data.projects} index={openBook} onClose={closeBook} onIndex={setOpenBook} />
      <SectionPanel open={panel} onClose={closePanel} data={data} onOpenBook={onOpenBook} />
    </>
  );
}
