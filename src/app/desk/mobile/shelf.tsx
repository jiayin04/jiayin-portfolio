"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ExternalLink, Github, Sparkles, X } from "lucide-react";
import type { ProjectInterface } from "../../models/interface";
import { BOOK_COLORS } from "../chapters";
import { closeOverlay, INK, Overlay, paper, Photo, Reveal } from "./shared";
import s from "./mobile_room.module.css";

const PER_ROW = 5;
const HEIGHTS = [186, 166, 176, 158, 192, 170, 182];
const STAMP_INKS = ["#5b3fa8", "#a8471f", "#1f4f96", "#1f6b3f", "#8a3a5c"];

/** Spines are narrow, so "Decentralized Prediction Market: Veritas" is shelved as "Veritas". */
const spineName = (title: string) =>
  title
    .split(/:\s+|\s+—\s+/)
    .pop()!
    .trim();
const year = (p: ProjectInterface) => (p.created_at ? new Date(p.created_at).getFullYear() : "");

const isGithubUrl = (value: string) => {
  try {
    const host = new URL(value).hostname.toLowerCase();
    return host === "github.com" || host.endsWith(".github.com");
  } catch {
    return false;
  }
};
const isVideo = (url: string) => /(^|\.)(youtube\.com|youtu\.be)(\/|$)/.test(url.replace(/^https?:\/\//, ""));

export default function Shelf({ projects }: { projects: ProjectInterface[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const rows: number[][] = [];
  projects.forEach((_, i) => (i % PER_ROW ? rows[rows.length - 1].push(i) : rows.push([i])));

  return (
    <div className="mx-auto mt-10 max-w-[520px] px-3">
      <div className={s.shelfCase}>
        {rows.length === 0 && <div className={s.shelfRow} aria-hidden />}
        {rows.map((row, r) => (
          <div key={r} className={s.shelfRow}>
            {row.map((i, n) => {
              const pal = BOOK_COLORS[i % BOOK_COLORS.length];
              const name = spineName(projects[i].title);
              return (
                <Reveal key={projects[i].title + i} delay={n * 70} className="flex min-w-0 max-w-[66px] flex-1 items-end">
                  <button
                    onClick={() => setOpen(i)}
                    aria-label={`Open ${projects[i].title}`}
                    data-book={i}
                    className={`${s.book} ${open === i ? s.out : ""} py-2`}
                    style={{ height: HEIGHTS[(i * 3) % HEIGHTS.length], background: pal.cover, color: pal.ink }}
                  >
                    <span className="block h-[3px] w-full border-y border-current opacity-40" />
                    <span className="mt-1.5 text-[11px] font-semibold tabular-nums opacity-75">{String(i + 1).padStart(2, "0")}</span>
                    <span className={`${s.hand} ${s.bookTitle} mb-1.5 mt-2.5 font-bold ${name.length > 16 ? "text-[14px]" : "text-[18px]"}`}>{name}</span>
                    <span className="block h-[3px] w-full border-y border-current opacity-40" />
                  </button>
                </Reveal>
              );
            })}
            {row.length < PER_ROW && (
              <div className={s.stack} aria-hidden>
                {["#26315c", "#6b3a2a", "#234a3a"].slice(0, PER_ROW - row.length + 1).map((c, k) => (
                  <span
                    key={c}
                    className="block h-4 rounded-[2px]"
                    style={{ width: `${64 + k * 10}%`, maxWidth: 110 + k * 12, background: `linear-gradient(to right, ${c} 82%, #e9dfc8 82%)` }}
                  />
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      {open !== null && projects[open] && <Storybook projects={projects} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </div>
  );
}

const TURN_MS = 620;

function Storybook({ projects, index, onIndex, onClose }: { projects: ProjectInterface[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  // While a page turns, the old project stays on the page until it has gone over.
  const [leaf, setLeaf] = useState<{ from: number; dir: 1 | -1 } | null>(null);
  const pal = BOOK_COLORS[index % BOOK_COLORS.length];

  useEffect(() => {
    if (!leaf) return;
    const t = window.setTimeout(() => {
      setLeaf(null);
      // the button that was tapped left with the old page
      if (!document.activeElement || document.activeElement === document.body) document.querySelector<HTMLElement>("[role=dialog]")?.focus({ preventScroll: true });
    }, TURN_MS);
    return () => window.clearTimeout(t);
  }, [leaf]);

  const turn = (d: 1 | -1) => {
    const to = index + d;
    if (leaf || to < 0 || to >= projects.length) return;
    setLeaf({ from: index, dir: d });
    onIndex(to);
  };
  // Forwards, the old page lifts off the new one. Backwards, the new page comes down over the old one.
  const pages = !leaf ? [index] : leaf.dir === 1 ? [index, leaf.from] : [leaf.from, index];

  return (
    <Overlay label={projects[index].title} from={`[data-book="${index}"]`} fit="height" exitDelay={260} onClose={onClose}>
      <div data-panel className={s.hardback} style={{ backgroundColor: pal.cover }}>
        <div className={s.pages}>
          {pages.map((i, n) => (
            <div key={i} inert={leaf !== null && i === leaf.from} className={`${s.page} ${leaf && n === 1 ? (leaf.dir === 1 ? s.leafOver : s.leafBack) : ""}`}>
              <Page project={projects[i]} index={i} count={projects.length} onTurn={turn} />
            </div>
          ))}
        </div>
        <div className={s.cover} aria-hidden style={{ background: `radial-gradient(ellipse at 30% 20%, ${pal.cover}, ${pal.ink} 170%)`, color: pal.ink }}>
          <span className="absolute inset-5 rounded-lg border border-current opacity-40" />
          <span className={`${s.hand} px-10 text-center text-4xl font-bold`}>{spineName(projects[index].title)}</span>
        </div>
      </div>
    </Overlay>
  );
}

function Page({ project, index, count, onTurn }: { project: ProjectInterface; index: number; count: number; onTurn: (d: 1 | -1) => void }) {
  const touch = useRef<{ x: number; y: number } | null>(null);
  const pal = BOOK_COLORS[index % BOOK_COLORS.length];
  const text = project.description?.trim() ?? "";
  return (
    <article
      className="flex h-full flex-col overflow-hidden rounded-[2px_8px_8px_2px]"
      style={paper()}
      onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
      onTouchEnd={(e) => {
        const from = touch.current;
        touch.current = null;
        if (!from) return;
        const dx = e.changedTouches[0].clientX - from.x;
        const dy = e.changedTouches[0].clientY - from.y;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.8) onTurn(dx < 0 ? 1 : -1);
      }}
    >
      <header className="flex shrink-0 items-center justify-between pl-5 pr-2 pt-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.22em] opacity-65">
          Book {index + 1} of {count}
        </span>
        <button onClick={() => closeOverlay()} aria-label="Put the book back" className="flex h-11 w-11 items-center justify-center rounded-full active:bg-black/10">
          <X size={20} />
        </button>
      </header>

      <div className="nice-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6 pt-3">
        <div className="relative mx-auto w-[92%] bg-white p-2.5 pb-9 shadow-[0_10px_24px_-10px_rgba(40,20,10,0.5)]" style={{ transform: `rotate(${index % 2 ? 1.6 : -1.6}deg)` }}>
          <span
            className="absolute -top-2.5 left-5 z-10 h-5 w-16 -rotate-6"
            style={{ background: `repeating-linear-gradient(45deg, ${pal.cover}dd 0 6px, ${pal.cover}99 6px 12px)` }}
          />
          <div className="relative aspect-[4/3] overflow-hidden bg-[#eee6d6]">
            {project.image ? (
              <Photo src={project.image} alt={`Screenshot of ${project.title}`} sizes="(max-width: 520px) 85vw, 420px" className="object-cover" />
            ) : (
              <div
                className={`${s.hand} flex h-full w-full items-center justify-center text-7xl`}
                style={{ background: `linear-gradient(135deg, ${pal.cover}, #fbf6ea)`, color: "#2b2236" }}
              >
                {spineName(project.title).slice(0, 1)}
              </div>
            )}
          </div>
          <p className={`${s.hand} absolute inset-x-3 bottom-2 truncate text-center text-sm opacity-75`}>
            {spineName(project.title)} {year(project) && `· ${year(project)}`}
          </p>
        </div>

        <h3 className={`${s.hand} mt-7 text-[1.7rem] font-bold leading-tight`}>{project.title}</h3>
        <svg viewBox="0 0 300 14" className="mt-1 h-3 w-44" fill="none" aria-hidden>
          <path d="M2 9 C 60 2, 120 13, 180 6 S 270 4, 298 8" stroke={pal.cover} strokeWidth="4" strokeLinecap="round" />
        </svg>
        <p className="mt-4 whitespace-pre-line text-base leading-[1.75]">{text}</p>

        {project.tags?.length > 0 && (
          <ul className="mt-6 flex flex-wrap gap-2.5" aria-label="Built with">
            {project.tags.map((t, i) => {
              const c = STAMP_INKS[i % STAMP_INKS.length];
              return (
                <li
                  key={t}
                  className="rounded-sm border-2 px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.1em]"
                  style={{ color: c, borderColor: c, transform: `rotate(${((i * 37) % 5) - 2}deg)` }}
                >
                  {t}
                </li>
              );
            })}
          </ul>
        )}

        {(project.project_link || project.demo_link) && (
          <div className="mt-7 flex flex-wrap gap-3">
            {project.project_link && (
              <a
                href={project.project_link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center gap-2 rounded-md px-4 text-sm font-semibold text-white"
                style={{ background: INK }}
              >
                {isGithubUrl(project.project_link) ? (
                  <>
                    <Github size={16} /> Read the code
                  </>
                ) : (
                  <>
                    <ExternalLink size={16} /> Open the project
                  </>
                )}
              </a>
            )}
            {project.demo_link && (
              <a
                href={project.demo_link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center gap-2 rounded-md border-2 px-4 text-sm font-semibold"
                style={{ borderColor: INK }}
              >
                <Sparkles size={16} /> {isVideo(project.demo_link) ? "Watch the demo" : "Try it live"}
              </a>
            )}
          </div>
        )}
      </div>

      <footer className="flex shrink-0 items-center justify-between border-t border-black/10 px-2 text-sm font-medium">
        <button disabled={index === 0} onClick={() => onTurn(-1)} className="flex min-h-12 items-center gap-1.5 px-3 disabled:opacity-25">
          <ArrowLeft size={16} /> Previous
        </button>
        <button disabled={index === count - 1} onClick={() => onTurn(1)} className="flex min-h-12 items-center gap-1.5 px-3 disabled:opacity-25">
          Next book <ArrowRight size={16} />
        </button>
      </footer>
    </article>
  );
}
