"use client";

import { useRef, useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { iconComponents } from "../../utils/icons";
import { SKY_COLORS } from "../chapters";
import { skillCategories, type SkillItem } from "../use_portfolio_data";
import { calm, useSwap } from "./shared";
import s from "./mobile_room.module.css";

const seeded = (i: number) => {
  const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return x - Math.floor(x);
};
const round = (n: number) => Math.round(n * 100) / 100;

// Long-exposure star trails: each is one dash on a circle around the pole star.
const TRAILS = Array.from({ length: 38 }, (_, i) => {
  const r = 128 + i * 10.5 + seeded(i) * 8;
  return {
    r: round(r),
    len: round(0.08 + seeded(i + 90) * 0.3),
    start: round(seeded(i + 200) * 360),
    w: round(0.8 + seeded(i + 300) * 1.4),
    a: round(0.25 + seeded(i + 400) * 0.55),
    lit: i % 4 === 1,
  };
});

// Little stars falling through the dusk at the top and the dawn at the bottom: x %, delay s, duration s, size px.
const FALLING = Array.from({ length: 8 }, (_, i) => ({
  x: Math.round(8 + ((i * 37) % 86)),
  delay: round(-i * 0.9 - seeded(i + 500)),
  time: round(5 + seeded(i + 600) * 3),
  size: 2 + (i % 3),
}));

function Falling({ className }: { className: string }) {
  return (
    <div aria-hidden className={`${s.falling} ${className}`}>
      {FALLING.map((f) => (
        <span key={f.x} style={{ left: `${f.x}%`, width: f.size, height: f.size, animationDelay: `${f.delay}s`, animationDuration: `${f.time}s` }} />
      ))}
    </div>
  );
}

/** The sky's colours (dusk at the top, dawn at the bottom) are painted by .skyFold, so they stretch with it. */
export default function SkillSky({ skills }: { skills: SkillItem[] }) {
  const cats = skillCategories(skills);
  const [cat, setCat] = useState(0);
  const [turns, setTurns] = useState(0);
  const [focus, setFocus] = useState<string | null>(null);
  const [shownCat, clearing] = useSwap(cat, 260);
  const tabs = useRef<HTMLDivElement>(null);
  const current = cats[shownCat];
  const shownColor = SKY_COLORS[shownCat % SKY_COLORS.length];
  const color = SKY_COLORS[cat % SKY_COLORS.length];
  const next = cats[(shownCat + 1) % cats.length];

  const turnTo = (i: number) => {
    if (i === cat) return;
    setCat(i);
    setTurns((n) => n + 1);
    setFocus(null);
    const row = tabs.current;
    const tab = row?.querySelectorAll<HTMLElement>("button")[i];
    if (!row || !tab) return;
    const by = tab.getBoundingClientRect().left + tab.offsetWidth / 2 - (row.getBoundingClientRect().left + row.offsetWidth / 2);
    row.scrollBy({ left: by, behavior: calm() ? "auto" : "smooth" });
  };

  const openStar = (name: string, el: HTMLElement) => {
    // slide the bubble sideways just enough to stay on the screen
    const at = el.getBoundingClientRect();
    const mid = at.left + at.width / 2;
    const half = 110 + 14;
    const dx = Math.max(half - mid, 0) + Math.min(document.documentElement.clientWidth - half - mid, 0);
    el.parentElement!.style.setProperty("--dx", `${Math.round(dx)}px`);
    setFocus(focus === name ? null : name);
  };

  return (
    <div className={s.sky}>
      {SKY_COLORS.map((c, i) => (
        <div key={c} aria-hidden className={s.skyGlow} style={{ color: c, opacity: i === cat % SKY_COLORS.length ? 1 : 0 }} />
      ))}
      <div className={s.trailsFade} aria-hidden>
        <div className={s.trailsTurn} style={{ transform: `rotate(${turns * 180}deg)` }}>
          <svg viewBox="-550 -550 1100 1100" className={s.trails} fill="none" strokeLinecap="round">
            {TRAILS.map((t) => (
              <circle
                key={t.r}
                r={t.r}
                pathLength={1}
                strokeDasharray={`${t.len} 1`}
                transform={`rotate(${t.start})`}
                stroke={t.lit ? color : "#d9d6e8"}
                strokeWidth={t.w}
                opacity={t.a}
                style={{ transition: "stroke 1.2s" }}
              />
            ))}
          </svg>
        </div>
      </div>
      <Falling className={s.dusk} />
      <Falling className={s.dawn} />

      {current ? (
        <div className="relative mx-auto max-w-[560px]">
          <div ref={tabs} className={`${s.scrollX} ${s.tabs} px-6`}>
            <div className="mx-auto flex w-max gap-1" role="group" aria-label="Skill categories">
              {cats.map((c, i) => (
                <button
                  key={c.name}
                  aria-pressed={i === cat}
                  onClick={() => turnTo(i)}
                  className={`flex min-h-11 shrink-0 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium transition-colors duration-500 ${i === cat ? "bg-white/15 text-white" : "text-white/75"}`}
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: SKY_COLORS[i % SKY_COLORS.length] }} />
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div className={`${s.swap} ${clearing ? s.scatter : ""}`}>
            <p key={`title-${current.name}`} className={`${s.hand} ${s.arrive} mt-7 text-center text-3xl`}>
              {current.name}
            </p>
            <p className="mt-1 text-center text-[13px] text-white/70">{current.skills.length} stars. Tap one to read it.</p>

            <ul key={current.name} className="mt-6 flex flex-wrap justify-center px-3">
              {current.skills.map((sk, i) => {
                const Icon = iconComponents[sk.icon_name as keyof typeof iconComponents] ?? Sparkles;
                const on = focus === sk.name;
                return (
                  <li key={sk.name} className={`${s.fly} ${s.skill}`} style={{ animationDelay: `${120 + Math.min(i, 26) * 28}ms`, zIndex: on ? 2 : undefined, ["--c" as string]: shownColor }}>
                    <div className={`${s.skillDrop} ${focus && !on ? s.skillDim : ""}`} style={{ top: Math.round(seeded(i + 700) * 14) }}>
                      <button aria-expanded={on} onClick={(e) => openStar(sk.name, e.currentTarget)} className={`${s.skillStar} ${on ? s.skillOn : ""}`}>
                        <span className={s.skillIcon}>
                          <Icon size={19} />
                        </span>
                        <span className="text-balance text-xs font-medium leading-tight">{sk.name}</span>
                      </button>
                      {sk.description && <p className={`${s.skillNote} ${on ? s.skillNoteOn : ""}`}>{sk.description}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
            {cats.length > 1 && (
              <div className="mt-7 text-center">
                <button
                  onClick={() => {
                    const to = (shownCat + 1) % cats.length;
                    turnTo(to);
                    const top = tabs.current?.getBoundingClientRect().top ?? 0;
                    window.scrollTo({ top: window.scrollY + top - 84, behavior: calm() ? "auto" : "smooth" });
                  }}
                  className="inline-flex min-h-11 items-center gap-2 px-4 text-[13px] font-medium text-white/80"
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: SKY_COLORS[((shownCat + 1) % cats.length) % SKY_COLORS.length] }} />
                  Next: {next.name}
                  <ArrowRight size={15} />
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <p className="relative text-center text-white/70">Looking for the stars…</p>
      )}
    </div>
  );
}
