"use client";

import { useEffect, useState } from "react";
import Navbar from "./components/navbar";
import DeskExperience from "./desk/desk_experience";
import QuickView from "./desk/quick_view";
import CustomCursor from "./desk/cursor";

type View = "room" | "quick";
const STORAGE_KEY = "portfolio-view";

function canShowRoom() {
  if (typeof window === "undefined") return false;
  const bigScreen = window.matchMedia("(min-width: 1024px) and (pointer: fine)").matches;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let webgl = false;
  try {
    const canvas = document.createElement("canvas");
    webgl = !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    webgl = false;
  }
  // Add ?room to the URL to force the 3D room (handy for testing on any device).
  const forced = new URLSearchParams(window.location.search).has("room");
  return webgl && (forced || (bigScreen && !reducedMotion));
}

export default function Home() {
  const [capable, setCapable] = useState(false);
  const [view, setView] = useState<View | null>(null);

  useEffect(() => {
    // Browser-only checks (WebGL, pointer, localStorage) can only run after hydration.
    /* eslint-disable react-hooks/set-state-in-effect */
    const ok = canShowRoom();
    setCapable(ok);
    const saved = window.localStorage.getItem(STORAGE_KEY) as View | null;
    setView(ok ? saved ?? "room" : "quick");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const switchTo = (next: View) => {
    window.localStorage.setItem(STORAGE_KEY, next);
    window.scrollTo({ top: 0 });
    setView(next);
  };

  return (
    <>
      <CustomCursor />
      {/* the room has its own quieter menu */}
      {view !== "room" && (
        <div className={view === "quick" ? "mb-22" : undefined}>
          <Navbar />
        </div>
      )}

      {view === null && (
        <div className="fixed inset-0 flex items-center justify-center bg-[#120d1f] text-violet-200">
          <p className="animate-pulse font-[family-name:var(--font-playfairdisplay)] text-xl">Switching on the lamp…</p>
        </div>
      )}
      {view === "room" && <DeskExperience onQuickView={() => switchTo("quick")} />}
      {view === "quick" && <QuickView onEnterRoom={capable ? () => switchTo("room") : undefined} />}
    </>
  );
}
