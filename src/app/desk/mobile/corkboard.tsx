"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { ExternalLink, X } from "lucide-react";
import type { ExperienceInterface } from "../../models/interface";
import { dateLabel, isCurrentRole } from "../use_portfolio_data";
import { closeOverlay, INK, Overlay, paper, Photo, Reveal, SmoothHeight, useSwap } from "./shared";
import s from "./mobile_room.module.css";

const CORK: CSSProperties = {
  backgroundColor: "#b78a58",
  backgroundImage:
    "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='c'><feTurbulence type='fractalNoise' baseFrequency='.55' numOctaves='2' seed='4'/><feColorMatrix values='0 0 0 0 .3  0 0 0 0 .18  0 0 0 0 .08  0 0 0 .55 0'/></filter><rect width='100%' height='100%' filter='url(%23c)'/></svg>\")",
};

/** Paper colour and tape label per kind of moment, in the order the filters appear. */
const KINDS: Record<string, { tape: string; card: string; label: string }> = {
  Job: { tape: "#d6e2ec", card: "#fdfcf7", label: "Jobs" },
  Leadership: { tape: "#dfe6cf", card: "#f3f5e6", label: "Leadership" },
  Certification: { tape: "#e6dcf0", card: "#fffaf0", label: "Certifications" },
  Competition: { tape: "#f1dcae", card: "#fffaf0", label: "Competitions" },
  Event: { tape: "#f4e8a6", card: "#f8efbd", label: "Events" },
};
const FIRST = 6;

export default function Corkboard({ experiences }: { experiences: ExperienceInterface[] }) {
  const [picked, setPicked] = useState("All");
  // the old notes come down before the new ones go up
  const [filter, clearing] = useSwap(picked);
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<ExperienceInterface | null>(null);

  // Current roles stay on top; everything else is newest first.
  const list = useMemo(
    () =>
      experiences
        .filter((e) => filter === "All" || e.category === filter)
        .sort((a, b) => Number(isCurrentRole(b)) - Number(isCurrentRole(a)) || new Date(b.from_date).getTime() - new Date(a.from_date).getTime()),
    [experiences, filter],
  );
  const shown = all ? list : list.slice(0, FIRST);
  const noteId = (e: ExperienceInterface) => experiences.indexOf(e);
  const present = Object.keys(KINDS).filter((k) => experiences.some((e) => e.category === k));

  return (
    <div className="mx-auto mt-10 max-w-[560px] px-3">
      <div className="rounded-md border-[12px] border-[var(--wood)] pb-9 shadow-[0_30px_50px_-20px_rgba(0,0,0,0.6)]" style={CORK}>
        <div className={`${s.scrollX} px-4 py-5`} role="group" aria-label="Filter the corkboard">
          <div className="flex w-max gap-2.5">
            {["All", ...present].map((k, i) => {
              const c = KINDS[k]?.tape ?? "#fff0a8";
              const on = picked === k;
              return (
                <button
                  key={k}
                  aria-pressed={on}
                  onClick={(ev) => {
                    if (k === picked) return;
                    setPicked(k);
                    setAll(false);
                    ev.currentTarget.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
                  }}
                  className={`${s.tape} min-h-11 px-4 text-[13px] font-bold text-[#3b2a1a]`}
                  style={{
                    background: `repeating-linear-gradient(45deg, ${c} 0 8px, ${c}d9 8px 16px)`,
                    transform: on ? "translate3d(0, -3px, 0) scale(1.06)" : `rotate(${i % 2 ? 1.2 : -1.2}deg)`,
                    boxShadow: `inset 0 ${on ? -4 : 0}px 0 #7a1d2c`,
                    clipPath: "polygon(3% 0,97% 4%,100% 50%,97% 100%,2% 96%,0 50%)",
                  }}
                >
                  {KINDS[k]?.label ?? "All"}
                </button>
              );
            })}
          </div>
        </div>

        <SmoothHeight>
          <ol className={`${s.swap} ${clearing ? s.swapOut : ""} relative mt-2 space-y-7 pb-3 pl-11 pr-4`}>
            {/* the red string is the time axis, as on the wall */}
            <span aria-hidden className="absolute bottom-2 left-[21px] top-0 w-[2.5px] rounded-full bg-[#c81e3c] shadow-[1px_1px_2px_rgba(0,0,0,0.35)]" />
            {shown.map((e, i) => {
              const y = new Date(e.from_date).getFullYear();
              const prev = i ? new Date(shown[i - 1].from_date).getFullYear() : null;
              const pinnedNow = isCurrentRole(e);
              const label = pinnedNow ? "Now" : y !== prev || (i > 0 && isCurrentRole(shown[i - 1])) ? String(y) : null;
              return (
                <li key={`${filter}-${e.title}-${String(e.from_date)}`} className="relative">
                  {label && (
                    <span className={`${s.hand} relative -ml-9 mb-4 inline-block -rotate-3 rounded-sm bg-[#fdf3d8] px-2.5 py-0.5 text-lg font-bold text-[#7a1d2c] shadow-md`}>
                      {label}
                    </span>
                  )}
                  <Reveal className="relative" delay={(i % FIRST) * 60}>
                    <span aria-hidden className="absolute -left-[29px] top-[27px] h-[2px] w-9 bg-[#c81e3c]/80" />
                    <Card e={e} id={noteId(e)} out={open === e} tilt={(((i * 53) % 5) - 2) * 0.55} onOpen={() => setOpen(e)} />
                  </Reveal>
                </li>
              );
            })}
          </ol>
        </SmoothHeight>

        <SmoothHeight show={list.length > shown.length}>
          <div className="pt-6 text-center">
            <button onClick={() => setAll(true)} className="min-h-11 rounded-full bg-[#2b2236] px-6 text-sm font-semibold text-[#fdf3d8]">
              Show the rest
            </button>
          </div>
        </SmoothHeight>
      </div>
      {open && <Detail e={open} id={noteId(open)} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Card({ e, id, out, tilt, onOpen }: { e: ExperienceInterface; id: number; out: boolean; tilt: number; onOpen: () => void }) {
  const kind = KINDS[e.category];
  const style: CSSProperties = { ...paper(kind?.card ?? "#fbf6ea"), transform: `rotate(${tilt}deg)` };
  if (e.category === "Job")
    style.backgroundImage = `linear-gradient(transparent 20px, #e58a8a 20px 21px, transparent 21px), repeating-linear-gradient(transparent 0 23px, rgba(96,140,200,0.2) 23px 24px)`;
  const framed = e.category === "Certification" || e.category === "Competition";
  return (
    <button
      onClick={onOpen}
      data-note={id}
      className={`${s.noteCard} ${out ? s.out : ""} relative flex w-full items-start gap-3 p-4 pt-6 text-left shadow-[0_10px_18px_-8px_rgba(40,20,0,0.65)] ${framed ? "border-[5px] border-double border-[#d4a24c]" : ""}`}
      style={style}
    >
      <span
        aria-hidden
        className="absolute left-4 top-0 h-4 w-4 -translate-y-1/2 rounded-full"
        style={{ background: "radial-gradient(circle at 35% 30%, #fda4af, #be123c 70%)", boxShadow: "0 3px 4px rgba(0,0,0,0.45)" }}
      />
      <span className="min-w-0 flex-1">
        <span className={`${s.hand} block text-[21px] leading-tight`}>{e.title}</span>
        {e.organization && <span className="mt-1 block text-sm opacity-80">{e.organization}</span>}
        <span className="mt-2 block text-[13px] font-semibold opacity-75">{dateLabel(e)}</span>
      </span>
      {e.image && (
        <span className="relative mt-1 block shrink-0 rotate-3 bg-white p-1 pb-3 shadow-md">
          <span className="relative block h-16 w-16 overflow-hidden">
            <Photo src={e.image} alt="" sizes="64px" className="object-cover" />
          </span>
        </span>
      )}
    </button>
  );
}

function Detail({ e, id, onClose }: { e: ExperienceInterface; id: number; onClose: () => void }) {
  return (
    <Overlay label={e.title} from={`[data-note="${id}"]`} fit="width" onClose={onClose}>
      <div
        data-panel
        className={`nice-scroll relative max-h-[calc(100dvh-40px)] w-[min(calc(100vw-28px),480px)] overflow-y-auto overscroll-contain p-5 pb-7 shadow-2xl`}
        style={paper("#fdf8ee")}
      >
        <div className="flex items-center justify-between">
          <p className="text-[13px] font-semibold opacity-75">{dateLabel(e)}</p>
          <button onClick={() => closeOverlay()} aria-label="Pin it back" className="-mr-2 -mt-2 flex h-11 w-11 items-center justify-center rounded-full active:bg-black/10">
            <X size={20} />
          </button>
        </div>
        {e.image && (
          <div className="mx-auto mb-6 mt-2 w-[94%] -rotate-1 bg-white p-2 pb-7 shadow-lg">
            <div className="relative aspect-[4/3] overflow-hidden bg-[#eee6d6]">
              <Photo src={e.image} alt={e.title} sizes="(max-width: 520px) 85vw, 420px" className="object-cover" />
            </div>
          </div>
        )}
        <h3 className={`${s.hand} text-[1.7rem] leading-tight`}>{e.title}</h3>
        {e.organization && <p className="mt-1 text-sm font-semibold opacity-75">{e.organization}</p>}
        <p className="mt-4 whitespace-pre-line text-base leading-[1.7]">{e.desc || "A moment worth pinning up."}</p>
        {e.proof_link && (
          <a
            href={e.proof_link}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold text-[#fdf3d8]"
            style={{ background: INK }}
          >
            {e.category === "Certification" ? "See the credential" : "Take a closer look"} <ExternalLink size={14} />
          </a>
        )}
      </div>
    </Overlay>
  );
}
