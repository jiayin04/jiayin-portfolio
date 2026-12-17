"use client";

import { useRef, type ReactNode } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

/**
 * 2.5D tilt: the card leans towards the mouse (or finger) with a soft
 * glare. Used in quick view and on phones, where the full 3D room is
 * swapped for something lighter.
 */
export default function Tilt({
  children,
  className,
  max = 12,
  glare = "#c4b5fd",
}: {
  children: ReactNode;
  className?: string;
  max?: number;
  glare?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);
  const sx = useSpring(x, { stiffness: 150, damping: 15 });
  const sy = useSpring(y, { stiffness: 150, damping: 15 });
  const rotateY = useTransform(sx, [0, 1], [-max, max]);
  const rotateX = useTransform(sy, [0, 1], [max, -max]);
  const glareBg = useTransform<number, string>(
    [sx, sy],
    ([gx, gy]) => `radial-gradient(circle at ${gx * 100}% ${gy * 100}%, ${glare}55, transparent 60%)`
  );

  const move = (clientX: number, clientY: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    x.set((clientX - r.left) / r.width);
    y.set((clientY - r.top) / r.height);
  };
  const reset = () => {
    x.set(0.5);
    y.set(0.5);
  };

  return (
    <motion.div
      ref={ref}
      onPointerMove={(e) => move(e.clientX, e.clientY)}
      onPointerLeave={reset}
      onTouchEnd={reset}
      style={{ rotateX, rotateY, transformPerspective: 900, transformStyle: "preserve-3d" }}
      className={`relative ${className ?? ""}`}
    >
      {children}
      <motion.div className="pointer-events-none absolute inset-0 rounded-[inherit]" style={{ background: glareBg }} />
    </motion.div>
  );
}
