"use client";

import { useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import CustomCursor from "./desk/cursor";

/**
 * What shows for the moment before either version is ready: just the room's background, in the
 * right theme (next-themes sets .dark on <html> before the first paint). No words or pictures,
 * so a phone never sees a piece of the 3D room's opening, or the other way round.
 */
function Blank() {
  return (
    <div className="boot-veil fixed inset-0">
      <style>{`
        .boot-veil { background: radial-gradient(ellipse at 50% 45%, #fff6e8 0%, #f6e7d3 60%, #efdcc4 100%) }
        .dark .boot-veil { background: radial-gradient(ellipse at 50% 45%, #1b1433 0%, #0b0818 60%, #07050f 100%) }
      `}</style>
    </div>
  );
}

// Loaded separately, so phones never download the 3D room's code (and the 3D room skips the phone page).
const DeskExperience = dynamic(() => import("./desk/desk_experience"), { ssr: false, loading: Blank });
const MobileRoom = dynamic(() => import("./desk/mobile/mobile_room"), { ssr: false, loading: Blank });

type View = "room" | "phone";

// The room needs a laptop-sized window, a mouse or trackpad, and a visitor who is fine with motion.
const LAPTOP = "(min-width: 1024px) and (pointer: fine) and (not (prefers-reduced-motion: reduce))";

let webgl: boolean | null = null;
function hasWebgl() {
  if (webgl === null) {
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2");
      webgl = !!gl;
      gl?.getExtension("WEBGL_lose_context")?.loseContext(); // only a test, so hand the memory straight back
    } catch {
      webgl = false;
    }
  }
  return webgl;
}

function currentView(): View {
  // Add ?room to the URL to force the 3D room (handy for testing on any device).
  const forced = new URLSearchParams(window.location.search).has("room");
  return (forced || window.matchMedia(LAPTOP).matches) && hasWebgl() ? "room" : "phone";
}

// Fires only when the answer changes: resizing past the limit, or switching to a phone in device view.
function onViewChange(update: () => void) {
  const query = window.matchMedia(LAPTOP);
  const changed = () => {
    window.scrollTo({ top: 0, behavior: "instant" });
    update();
  };
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
}

export default function Home() {
  // null while the server renders, then always the version that fits the screen right now.
  const view = useSyncExternalStore<View | null>(onViewChange, currentView, () => null);

  return (
    <>
      <CustomCursor />
      {view === null && <Blank />}
      {view === "room" && <DeskExperience onQuickView={() => {}} />}
      {view === "phone" && <MobileRoom />}
    </>
  );
}
