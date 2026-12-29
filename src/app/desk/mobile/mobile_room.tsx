"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useTheme } from "next-themes";
import { Armchair, ChevronDown, Menu, Moon, Sun, X } from "lucide-react";
import { CHAPTERS } from "../chapters";
import { usePortfolioData } from "../use_portfolio_data";
import Corkboard from "./corkboard";
import { Letter, Postcard } from "./letters";
import { calm, Heading, Reveal, SmoothHeight } from "./shared";
import Shelf from "./shelf";
import SkillSky from "./sky";
import s from "./mobile_room.module.css";

/**
 * The Dreamer's Desk for phones, and for anyone whose device can't or shouldn't run 3D.
 * Same room, theme and copy, but the backdrops are still pictures of the real 3D room
 * (public/mobile) and the books, sky and corkboard are plain HTML and CSS.
 */

const ROLES = ["a software developer", "a problem solver", "an innovator"];
const LINKS = [
  ["home", "Home"],
  ["about", "About"],
  ["projects", "Projects"],
  ["skills", "Skills"],
  ["experience", "Experience"],
  ["connect", "Contact"],
] as const;
const STARS = [
  [27, 21, 0],
  [38, 30, 1.2],
  [58, 18, 0.6],
  [84, 26, 2],
  [33, 41, 2.6],
  [75, 43, 1.6],
];

const chapter = (id: string) => CHAPTERS.find((c) => c.id === id)!;
const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

/** Picture that changes with the theme, fetched before the switch so it never pops in late. */
const ready = (src: string) => {
  const img = new Image();
  img.src = src;
  return Promise.race([img.decode().catch(() => {}), new Promise((r) => window.setTimeout(r, 900))]);
};

/** The new light spreads across the room from the button that was tapped. */
async function changeLight(at: DOMRect, to: "morning" | "night", apply: () => void) {
  if (!document.startViewTransition || calm()) return apply();
  const wide = window.innerWidth >= window.innerHeight;
  await ready(`/mobile/hero-${to}${wide ? "-wide" : ""}.webp`);
  const style = document.createElement("style");
  style.textContent = "::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}";
  document.head.append(style);
  const x = at.left + at.width / 2;
  const y = at.top + at.height / 2;
  const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const change = document.startViewTransition(() => flushSync(apply));
  change.ready
    .then(() =>
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
        { duration: 750, easing: "cubic-bezier(0.4, 0, 0.2, 1)", pseudoElement: "::view-transition-new(root)" },
      ),
    )
    .catch(() => {});
  change.finished.finally(() => style.remove());
}

function TopBar({ dark }: { dark: boolean }) {
  const { setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > window.innerHeight * 0.7);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <nav className="fixed inset-x-0 top-0 z-50" aria-label="Main">
      <div
        className={`flex items-center justify-between px-4 py-2 transition-colors duration-300 ${solid || open ? "bg-[var(--wall)] shadow-[0_6px_18px_-10px_rgba(0,0,0,0.5)]" : ""}`}
      >
        <button onClick={() => goTo("home")} aria-label="Back to the top" className={`${s.hand} min-h-11 px-2 text-2xl font-bold`}>
          KJY
        </button>
        <div className="flex">
          <button
            onClick={(e) => changeLight(e.currentTarget.getBoundingClientRect(), dark ? "morning" : "night", () => setTheme(dark ? "light" : "dark"))}
            aria-label={dark ? "Switch to morning" : "Switch to night"}
            className="flex h-11 w-11 items-center justify-center"
          >
            {dark ? <Moon size={20} /> : <Sun size={20} />}
          </button>
          <button onClick={() => setOpen((v) => !v)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} className="flex h-11 w-11 items-center justify-center">
            <span key={String(open)} className={s.turnIn}>
              {open ? <X size={22} /> : <Menu size={22} />}
            </span>
          </button>
        </div>
      </div>
      <div className={`${s.menuShade} ${open ? s.menuShadeOn : ""}`} onClick={() => setOpen(false)} />
      <SmoothHeight show={open}>
        <ul className="bg-[var(--wall)] px-6 pb-6 pt-2">
          {LINKS.map(([id, label], i) => (
            <li key={id} className={s.arrive} style={{ animationDelay: `${60 + i * 45}ms` }}>
              <button
                onClick={() => {
                  setOpen(false);
                  goTo(id);
                }}
                className={`${s.hand} min-h-12 w-full text-left text-2xl`}
              >
                {label}
              </button>
            </li>
          ))}
        </ul>
      </SmoothHeight>
    </nav>
  );
}

function Roles() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setI((n) => (n + 1) % ROLES.length), 2600);
    return () => window.clearInterval(t);
  }, []);
  // All three share one grid cell, so the box is always as wide as the longest and nothing shifts.
  return (
    <span className="inline-grid overflow-hidden font-semibold text-[var(--accent)]">
      {ROLES.map((r, n) => (
        <span key={r} aria-hidden={n !== i} className={`${s.role} ${n === i ? s.roleOn : n === (i + ROLES.length - 1) % ROLES.length ? s.roleGone : ""}`}>
          {r}
        </span>
      ))}
    </span>
  );
}

function Hero({ dark }: { dark: boolean }) {
  const [lampOn, setLampOn] = useState(true);
  const [touchedLamp, setTouchedLamp] = useState(false);
  const [offLoaded, setOffLoaded] = useState(false);
  const [wish, setWish] = useState(0);
  const time = dark ? "night" : "morning";

  return (
    <section id="home" className={s.hero} style={{ scrollMarginTop: 0 }}>
      <div className={s.heroStage}>
        <picture key={time}>
          <source media="(min-aspect-ratio: 1/1)" srcSet={`/mobile/hero-${time}-wide.webp`} />
          <img src={`/mobile/hero-${time}.webp`} alt="My room: a desk with a lamp and a laptop, under a big window" fetchPriority="high" />
        </picture>
        {dark && touchedLamp && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="/mobile/hero-night-lamp-off.webp"
            alt=""
            onLoad={() => requestAnimationFrame(() => setOffLoaded(true))}
            className={`${s.heroSpot} ${s.lampOff} ${lampOn || !offLoaded ? "" : s.lampOffOn}`}
          />
        )}
        {dark && STARS.map(([x, y, d]) => <span key={x} aria-hidden className={`${s.star} ${s.heroSpot}`} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />)}
        {wish > 0 && dark && <span key={wish} aria-hidden className={`${s.wish} ${s.heroSpot}`} style={{ left: `${26 + (wish % 3) * 10}%`, top: `${18 + (wish % 2) * 7}%` }} />}
      </div>
      <div className={s.heroShade} />
      {dark && (
        <div className={s.heroStage} style={{ pointerEvents: "none" }}>
          <button
            aria-label="Make a wish on a shooting star"
            onClick={() => setWish((n) => n + 1)}
            className={`${s.heroSpot} pointer-events-auto absolute`}
            style={{ left: "22%", top: "15%", width: "78%", height: "31%" }}
          />
          <button
            aria-label={lampOn ? "Switch the lamp off" : "Switch the lamp on"}
            onClick={() => {
              setTouchedLamp(true);
              setLampOn((v) => !v);
            }}
            className={`${s.heroSpot} pointer-events-auto absolute`}
            style={{ left: "10%", top: "46.5%", width: "34%", height: "16%" }}
          />
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto max-w-[1100px] px-6 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <p className="text-base font-medium text-[var(--soft)]">Hi, I&apos;m</p>
        <h1 className={`${s.hand} mt-1 whitespace-nowrap text-[clamp(3rem,16.4vw,6.5rem)] font-bold leading-[0.95] tracking-tight`}>Kok Jia Yin</h1>
        <p className="mt-4 flex items-baseline gap-2 text-lg">
          <span className="text-[var(--soft)]">I&apos;m</span>
          <Roles />
        </p>
        <p className={`${s.hand} mt-1 text-base text-[var(--soft)]`}>Work hard, dream big.</p>
        <div className="pointer-events-auto mt-6 flex items-center gap-4 whitespace-nowrap max-[359px]:gap-3">
          <button
            onClick={() => goTo("connect")}
            className="min-h-12 rounded-full bg-[var(--cta-bg)] px-6 max-[359px]:px-5 text-[15px] font-semibold text-[var(--cta-ink)] transition-transform active:scale-95"
          >
            Let&apos;s connect
          </button>
          <button onClick={() => goTo("about")} className="flex min-h-12 items-center gap-1.5 text-[15px]">
            Explore my room <ChevronDown size={17} />
          </button>
        </div>
      </div>
    </section>
  );
}

// Stars leaving the jar: x/y drift in px, size, delay.
const SPARKS = Array.from({ length: 22 }, (_, i) => {
  const a = (i / 22) * Math.PI * 2 + (i % 3) * 0.4;
  const far = 90 + ((i * 47) % 80);
  return { x: Math.round(Math.cos(a) * far), y: Math.round(Math.sin(a) * far * 0.8 - 70), size: 4 + (i % 3) * 2, delay: (i * 23) % 220 };
});

function Burst() {
  return (
    <div aria-hidden className={s.burst}>
      {SPARKS.map((p, i) => (
        <span key={i} className={s.spark} style={{ width: p.size, height: p.size, animationDelay: `${p.delay}ms`, ["--x" as string]: `${p.x}px`, ["--y" as string]: `${p.y}px` }} />
      ))}
    </div>
  );
}

function Still({ name, dark, alt }: { name: "jar" | "desk"; dark: boolean; alt: string }) {
  return (
    <Reveal className="mx-auto max-w-[560px]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/mobile/${name}-${dark ? "night" : "morning"}.webp`} alt={alt} width={840} height={name === "jar" ? 680 : 600} loading="lazy" className={s.still} />
    </Reveal>
  );
}

export default function MobileRoom({ onEnterRoom }: { onEnterRoom?: () => void }) {
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme !== "light";
  const data = usePortfolioData();
  const [jarOpen, setJarOpen] = useState(false);
  const [pops, setPops] = useState(0);
  const jar = useRef<HTMLDivElement>(null);
  const touchedJar = useRef(false);
  const glide = useRef(0);

  const toggleJar = () => {
    touchedJar.current = true;
    window.clearTimeout(glide.current);
    setJarOpen(!jarOpen);
    if (jarOpen) return;
    setPops((n) => n + 1);
    // let the stars leave the jar first, then follow them down
    glide.current = window.setTimeout(() => jar.current && window.scrollTo({ top: window.scrollY + jar.current.getBoundingClientRect().bottom - 150, behavior: "smooth" }), 650);
  };

  // The jar pops by itself once someone pauses on it, so the tech stack is never scrolled past unseen.
  // Rushing by (the menu gliding to another section) doesn't count.
  useEffect(() => {
    const el = jar.current;
    if (!el) return;
    let wait = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        window.clearTimeout(wait);
        if (touchedJar.current) return io.disconnect();
        if (!entry.isIntersecting) return;
        wait = window.setTimeout(() => {
          io.disconnect();
          if (touchedJar.current) return;
          touchedJar.current = true;
          setJarOpen(true);
          setPops((n) => n + 1);
        }, 280);
      },
      { threshold: 0.45 },
    );
    io.observe(el);
    return () => {
      window.clearTimeout(wait);
      io.disconnect();
    };
  }, []);

  return (
    <div className={`${s.room} ${dark ? "" : s.morning} min-h-screen font-sans`}>
      <TopBar dark={dark} />
      <main>
        <Hero dark={dark} />

        <section id="about" className="pt-20" style={{ scrollMarginTop: 0 }}>
          <Heading eyebrow="01 · A letter" title={chapter("about").title} />
          <Reveal>
            <Letter />
          </Reveal>
        </section>

        <section id="projects" className="pt-28" style={{ scrollMarginTop: 0 }}>
          <Heading
            eyebrow={chapter("projects").eyebrow}
            title={chapter("projects").title}
            blurb="Every book on this shelf is something I built. Tap one to pull it out and read it."
          />
          <Shelf projects={data.projects} />
        </section>

        <section id="skills" className="pt-28" style={{ scrollMarginTop: 0 }}>
          <Heading eyebrow={chapter("skills").eyebrow} title={chapter("skills").title} blurb="I keep everything I've learned in a jar. Give it a second and see what flies out." />
          <div ref={jar} className="relative mt-4">
            <div key={pops} className={pops ? s.pop : ""}>
              <Still name="jar" dark={dark} alt="A glass jar full of glowing stars on my desk" />
            </div>
            {pops > 0 && <Burst key={`b${pops}`} />}
            <div className="relative -mt-6 text-center">
              <button
                onClick={toggleJar}
                aria-expanded={jarOpen}
                className="min-h-12 rounded-full bg-[var(--cta-bg)] px-7 text-[15px] font-semibold text-[var(--cta-ink)] transition-transform active:scale-95"
              >
                {jarOpen ? "Put the stars back" : "Uncork the jar"}
              </button>
            </div>
          </div>
          <SmoothHeight show={jarOpen} className={`${s.skyFold} ${jarOpen ? s.skyOpen : ""}`}>
            <SkillSky skills={data.skills} />
          </SmoothHeight>
        </section>

        <section id="experience" className="pt-28" style={{ scrollMarginTop: 0 }}>
          <Heading eyebrow={chapter("experience").eyebrow} title={chapter("experience").title} blurb="Jobs, roles, certificates and competitions. Tap a note to read more." />
          <Corkboard experiences={data.experiences} />
        </section>

        <section id="connect" className="pt-28" style={{ scrollMarginTop: 0 }}>
          <Heading eyebrow={chapter("connect").eyebrow} title={chapter("connect").title} blurb={chapter("connect").blurb} />
          <Still name="desk" dark={dark} alt="A paper plane waiting on my desk under the lamp" />
          <Reveal>
            <Postcard />
          </Reveal>
        </section>
      </main>
      <footer className="px-6 pb-10 pt-16 text-center text-[13px] text-[var(--soft)]">© {new Date().getFullYear()} Kok Jia Yin · Built with 💜</footer>

      {onEnterRoom && (
        <button
          onClick={onEnterRoom}
          className="fixed bottom-5 right-5 z-30 flex min-h-11 items-center gap-2 rounded-full bg-[var(--cta-bg)] px-5 text-sm font-semibold text-[var(--cta-ink)] shadow-lg"
        >
          <Armchair size={16} /> Enter my room
        </button>
      )}
    </div>
  );
}
