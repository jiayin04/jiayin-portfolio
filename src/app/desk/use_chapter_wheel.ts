import { useEffect, type RefObject } from "react";

/**
 * One scroll gesture = one spot in the room.
 *
 * Left to the browser, how far a scroll travels depends on how hard you flick, so spots
 * got passed over or you stopped halfway between two. This takes over the wheel/trackpad
 * and moves exactly one chapter at a time, ignoring the trackpad's leftover glide.
 */
export function useChapterWheel(count: number, goTo: (i: number) => void, off: RefObject<boolean>) {
  useEffect(() => {
    let sum = 0; // distance scrolled in this gesture
    let peak = 0; // strongest event since the last step: glide fades below it, a fresh scroll doesn't
    let lastWheel = 0;
    let lastScroll = 0;
    let lockedUntil = 0;

    const onScroll = () => {
      lastScroll = performance.now();
    };
    const onWheel = (e: WheelEvent) => {
      // Zooming, sideways scrolling, and open books/letters keep their normal behaviour.
      if (off.current || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();

      const now = e.timeStamp; // when you scrolled, even if the page was busy and handled it late
      const d = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
      const paused = now - lastWheel > 150;
      lastWheel = now;
      if (paused) peak = 0;
      const fresh = Math.abs(d) >= peak * 0.8;
      peak = Math.max(peak, Math.abs(d));

      if (now < lockedUntil || now - lastScroll < 120) {
        sum = 0;
        return;
      }
      if (paused || Math.sign(d) !== Math.sign(sum)) sum = 0;
      if (!fresh) return;
      sum += d;
      if (Math.abs(sum) < 30) return;

      const here = Math.round(window.scrollY / window.innerHeight);
      const next = Math.min(count - 1, Math.max(0, here + Math.sign(sum)));
      sum = 0;
      if (next === here) return;
      lockedUntil = now + 800; // long enough for the camera to arrive
      goTo(next);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onWheel);
    };
  }, [count, goTo, off]);
}
