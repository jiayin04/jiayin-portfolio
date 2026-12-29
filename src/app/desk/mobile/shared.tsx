"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import s from "./mobile_room.module.css";

export const INK = "#2b2236";
const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .35  0 0 0 0 .27  0 0 0 0 .18  0 0 0 .09 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

/** Same paper as the letter, notes and book pages in the 3D room. */
export const paper = (tint = "#fbf6ea"): CSSProperties => ({
  backgroundColor: tint,
  backgroundImage: `${GRAIN}, radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.6), transparent 60%)`,
  color: INK,
});

/** Fades its content up the first time it scrolls into view. */
export function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setOn(true);
        io.disconnect();
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`${s.reveal} ${on ? s.revealed : ""} ${className}`} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>
      {children}
    </div>
  );
}

export function Heading({ eyebrow, title, blurb }: { eyebrow: string; title: string; blurb?: string }) {
  return (
    <Reveal className="px-6 text-center">
      <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[var(--accent)]">{eyebrow}</p>
      <h2 className={`${s.hand} mt-2 text-balance text-4xl`}>{title}</h2>
      {blurb && <p className="mx-auto mt-3 max-w-[34ch] text-balance text-[15px] leading-relaxed text-[var(--soft)]">{blurb}</p>}
    </Reveal>
  );
}

/** Resized by Next when the host is allowed, so phones never download the full-size screenshot. */
export function Photo({ src, alt, sizes, className }: { src: string; alt: string; sizes: string; className?: string }) {
  const optimised = src.startsWith("/") || /^https:\/\/[a-z0-9]+\.supabase\.co\//.test(src);
  if (optimised) return <Image src={src} alt={alt} fill sizes={sizes} className={className} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" className={`absolute inset-0 h-full w-full ${className ?? ""}`} />;
}

export const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * Glides to its new height whenever its content grows, shrinks, appears or goes,
 * so nothing below it jumps. With show={false} it folds away, then unmounts.
 */
export function SmoothHeight({ show = true, children, className = "" }: { show?: boolean; children: ReactNode; className?: string }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(show);
  const [initial] = useState(show ? undefined : { height: 0 });
  if (show && !mounted) setMounted(true);

  useEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    if (!show) {
      o.style.height = "0px";
      const t = window.setTimeout(() => setMounted(false), 560);
      return () => window.clearTimeout(t);
    }
    const ro = new ResizeObserver(() => (o.style.height = `${i.offsetHeight}px`));
    ro.observe(i);
    return () => ro.disconnect();
  }, [show, mounted]);

  return (
    <div ref={outer} className={`${s.smooth} ${show ? "" : s.folding} ${className}`} style={initial}>
      {mounted && (
        <div ref={inner} className="flow-root">
          {children}
        </div>
      )}
    </div>
  );
}

/**
 * Lets the old content fade away before the new content takes its place.
 * Returns the value to show now, and whether it is on its way out.
 */
export function useSwap<T>(value: T, ms = 190): [T, boolean] {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (value === shown) return;
    const t = window.setTimeout(() => setShown(value), ms);
    return () => window.clearTimeout(t);
  }, [value, shown, ms]);
  return [shown, value !== shown];
}

/** Closing goes through history, so the entry an Overlay adds never lingers. */
export function closeOverlay() {
  if (window.history.state?.roomOverlay) window.history.back();
  else window.dispatchEvent(new PopStateEvent("popstate"));
}

/**
 * Full-screen layer for an opened book or note. The element marked data-panel flies out
 * of the thing that was tapped (`from`) and back into it on closing. Locks the page behind
 * it, and closes on Escape, on a tap outside, and on the phone's own back button.
 */
export function Overlay({
  label,
  from,
  fit,
  exitDelay = 0,
  onClose,
  children,
}: {
  label: string;
  /** CSS selector of the element it came from. */
  from: string;
  /** Which side of the panel is matched to that element. */
  fit: "width" | "height";
  /** Time for something to happen before it flies back, such as the cover closing. */
  exitDelay?: number;
  onClose: () => void;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [leaving, setLeaving] = useState(false);
  const latest = useRef({ onClose, from, fit, exitDelay });
  useEffect(() => {
    latest.current = { onClose, from, fit, exitDelay };
  });

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    const prev = html.style.overflow;
    const panel = box.current?.querySelector<HTMLElement>("[data-panel]");
    let timer = 0;
    let gone = false;
    html.style.overflow = "hidden";
    if (!window.history.state?.roomOverlay) window.history.pushState({ ...window.history.state, roomOverlay: true }, "");

    const source = () => document.querySelector<HTMLElement>(latest.current.from);
    // Where the panel sits when it is still "in" the shelf or on the board.
    const home = (): Keyframe => {
      const src = source()?.getBoundingClientRect();
      if (calm() || !panel) return { opacity: 0 };
      const w = panel.offsetWidth;
      const h = panel.offsetHeight;
      if (!src || src.bottom < 0 || src.top > window.innerHeight) return { transform: "translate3d(0, 60px, 0) scale(0.7)", opacity: 0 };
      const scale = latest.current.fit === "width" ? src.width / w : src.height / h;
      // the panel is centred on the screen, so its centre is the screen's centre
      const at = panel.parentElement!.getBoundingClientRect();
      const dx = src.left + src.width / 2 - (at.left + at.width / 2);
      const dy = (latest.current.fit === "width" ? src.top + (h * scale) / 2 : src.top + src.height / 2) - (at.top + at.height / 2);
      const transform = `translate3d(${dx}px, ${dy}px, 0) scale(${scale})`;
      if (latest.current.fit === "height") return { transform };
      // a note is only as tall as its card at first, and unrolls as it comes closer
      return { transform, clipPath: `inset(-60px -60px ${Math.max(0, h - src.height / scale)}px -60px)` };
    };
    const rest: Keyframe = { transform: "none", opacity: 1, clipPath: "inset(-60px)" };
    const enter = panel?.animate([home(), rest], { duration: calm() ? 200 : 520, easing: EASE });

    const leave = () => {
      if (gone) return;
      gone = true;
      setLeaving(true);
      timer = window.setTimeout(
        () => {
          const end = home();
          const card = latest.current.fit === "width" && end.clipPath ? source() : null;
          // the card is back underneath while the note thins out over it
          if (card) card.style.opacity = "1";
          const out = panel?.animate(card ? [rest, { ...end, opacity: 1, offset: 0.7 }, { ...end, opacity: 0 }] : [rest, end], {
            duration: calm() ? 160 : 380,
            easing: "cubic-bezier(0.5, 0, 0.2, 1)",
            fill: "forwards",
          });
          if (out) out.onfinish = () => latest.current.onClose();
          else latest.current.onClose();
        },
        calm() ? 0 : latest.current.exitDelay,
      );
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return closeOverlay();
      if (e.key !== "Tab" || !box.current) return;
      const items = box.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href]");
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === box.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && at === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("popstate", leave);
    window.addEventListener("keydown", onKey);
    box.current?.focus({ preventScroll: true });
    return () => {
      enter?.cancel();
      source()?.style.removeProperty("opacity");
      window.clearTimeout(timer);
      html.style.overflow = prev;
      window.removeEventListener("popstate", leave);
      window.removeEventListener("keydown", onKey);
      before?.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div
      ref={box}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      data-leaving={leaving || undefined}
      className={`${s.overlay} font-sans`}
      style={{ outline: "none" }}
    >
      <div className={s.backdrop} onClick={closeOverlay} />
      {children}
    </div>,
    document.body,
  );
}
