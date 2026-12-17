"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, CodeXml, Heart, Lightbulb, Pin, Send, Sparkles } from "lucide-react";
import type { CursorKind } from "./chapters";

/* ------------------------------------------------------------------ */
/* Tiny global store so both the DOM and the 3D scene can set the      */
/* cursor without sharing React context across renderers.              */
/* ------------------------------------------------------------------ */

type SceneCursor = { kind: CursorKind; color: string } | null;
let sceneCursor: SceneCursor = null;
const listeners = new Set<() => void>();

export const setSceneCursor = (next: SceneCursor) => {
  sceneCursor = next;
  listeners.forEach((l) => l());
};

const PALETTE = ["#a78bfa", "#fb923c", "#60a5fa", "#f472b6", "#34d399"];

const ICONS: Partial<Record<CursorKind, typeof Sparkles>> = {
  star: Sparkles,
  lamp: Lightbulb,
  frame: Heart,
  code: CodeXml,
  book: BookOpen,
  pin: Pin,
  plane: Send,
};

interface Ripple {
  id: number;
  x: number;
  y: number;
  color: string;
}

/**
 * Custom cursor: a dot plus a lagging ring. The ring grows and changes
 * colour over links/buttons, swaps to an icon over objects in the room,
 * and every click leaves a coloured ripple.
 *
 * Elements can opt in with data-cursor="book" data-cursor-color="#60a5fa".
 * Only runs on devices with a fine pointer (mouse / trackpad).
 */
export default function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [kind, setKind] = useState<CursorKind>("default");
  const [color, setColor] = useState(PALETTE[0]);
  const [pressed, setPressed] = useState(false);
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const domCursor = useRef<{ kind: CursorKind; color: string }>({ kind: "default", color: PALETTE[0] });
  const overCanvas = useRef(false);
  const clickCount = useRef(0);

  useEffect(() => {
    const mq = window.matchMedia("(pointer: fine)");
    const update = () => setEnabled(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    document.documentElement.classList.add("custom-cursor");

    const mouse = { x: -100, y: -100 };
    const ring = { x: -100, y: -100 };
    let raf = 0;

    const resolve = () => {
      const src = overCanvas.current && sceneCursor ? sceneCursor : domCursor.current;
      setKind(src.kind);
      setColor(src.color);
    };
    listeners.add(resolve);

    const onMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };

    const onOver = (e: MouseEvent) => {
      const el = e.target as HTMLElement | null;
      overCanvas.current = el?.tagName === "CANVAS";
      const tagged = el?.closest<HTMLElement>("[data-cursor]");
      if (tagged) {
        domCursor.current = {
          kind: (tagged.dataset.cursor as CursorKind) || "pointer",
          color: tagged.dataset.cursorColor || PALETTE[0],
        };
      } else if (el?.closest("input, textarea, [contenteditable='true']")) {
        domCursor.current = { kind: "text", color: PALETTE[2] };
      } else if (el?.closest("a, button, [role='button'], label, select, summary")) {
        const interactive = el.closest("a, button, [role='button'], label, select, summary") as HTMLElement;
        // Give each interactive element its own stable accent colour.
        const seed = (interactive.textContent || interactive.tagName).length;
        domCursor.current = { kind: "pointer", color: PALETTE[seed % PALETTE.length] };
      } else {
        domCursor.current = { kind: "default", color: PALETTE[0] };
      }
      resolve();
    };

    const onDown = (e: MouseEvent) => {
      setPressed(true);
      const src = overCanvas.current && sceneCursor ? sceneCursor : domCursor.current;
      const c = src.kind === "default" ? PALETTE[clickCount.current++ % PALETTE.length] : src.color;
      const id = Date.now() + Math.random();
      setRipples((r) => [...r, { id, x: e.clientX, y: e.clientY, color: c }]);
      window.setTimeout(() => setRipples((r) => r.filter((x) => x.id !== id)), 700);
    };
    const onUp = () => setPressed(false);
    const onLeave = () => {
      mouse.x = -100;
      mouse.y = -100;
    };

    const tick = () => {
      ring.x += (mouse.x - ring.x) * 0.2;
      ring.y += (mouse.y - ring.y) * 0.2;
      if (dotRef.current) dotRef.current.style.transform = `translate3d(${mouse.x}px, ${mouse.y}px, 0)`;
      if (ringRef.current) ringRef.current.style.transform = `translate3d(${ring.x}px, ${ring.y}px, 0)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseover", onOver);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    document.addEventListener("mouseleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      listeners.delete(resolve);
      document.documentElement.classList.remove("custom-cursor");
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseover", onOver);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  const Icon = ICONS[kind];
  const ringSize = kind === "default" ? 34 : kind === "text" ? 4 : kind === "pointer" ? 52 : 58;
  const ringHeight = kind === "text" ? 26 : ringSize;

  return (
    <div className="pointer-events-none fixed inset-0 z-[100000]" aria-hidden>
      {ripples.map((r) => (
        <span
          key={r.id}
          className="cursor-ripple"
          style={{ left: r.x, top: r.y, borderColor: r.color, boxShadow: `0 0 24px ${r.color}` }}
        />
      ))}

      <div ref={ringRef} className="fixed left-0 top-0">
        <div
          className="flex items-center justify-center rounded-full border-2 transition-all duration-200 ease-out"
          style={{
            width: ringSize,
            height: ringHeight,
            marginLeft: -ringSize / 2,
            marginTop: -ringHeight / 2,
            borderColor: color,
            borderRadius: kind === "text" ? 2 : 9999,
            background: kind === "default" || kind === "text" ? "transparent" : `${color}26`,
            boxShadow: kind === "default" ? "none" : `0 0 18px ${color}66`,
            transform: `scale(${pressed ? 0.8 : 1})`,
          }}
        >
          {Icon && <Icon size={22} color={color} strokeWidth={2.25} />}
        </div>
      </div>

      <div ref={dotRef} className="fixed left-0 top-0">
        <div
          className="rounded-full transition-[width,height,background] duration-150"
          style={{
            width: Icon ? 0 : 7,
            height: Icon ? 0 : 7,
            marginLeft: -3.5,
            marginTop: -3.5,
            background: color,
          }}
        />
      </div>
    </div>
  );
}
