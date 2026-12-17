"use client";

import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { OBJECT_STYLE, type ObjectId } from "./chapters";
import { setSceneCursor } from "./cursor";

/** 0..1, how "hovered" the parent object currently is (smoothed). */
export const HoverAmount = createContext<{ current: number }>({ current: 0 });
export const useHoverAmount = () => useContext(HoverAmount);

interface InteractiveProps {
  id: ObjectId;
  revealed: boolean;
  focused: boolean;
  position?: [number, number, number];
  rotation?: [number, number, number];
  /** Where the coloured glow light sits, in the object's local space. */
  glowAt?: [number, number, number];
  /** Wall-mounted things should not tilt, or they dip into the wall. */
  tilt?: boolean;
  onSelect: (id: ObjectId) => void;
  children: ReactNode;
}

const damp = (current: number, target: number, speed: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-speed * dt));

/**
 * Wraps one object in the room. Handles:
 * - progressive reveal (pops in the first time its chapter is reached)
 * - hover glow in the object's own colour + a coloured light spill
 * - a slight tilt towards the mouse
 * - cursor swap and click
 */
export default function Interactive({
  id,
  revealed,
  focused,
  position,
  rotation,
  tilt = true,
  onSelect,
  children,
}: InteractiveProps) {
  const { color, cursor } = OBJECT_STYLE[id];
  const inner = useRef<THREE.Group>(null);
  const materials = useRef<THREE.MeshStandardMaterial[] | null>(null);
  const hoverAmount = useRef(0);
  const scale = useRef(revealed ? 1 : 0.001);
  const [hovered, setHovered] = useState(false);
  const glowColor = useMemo(() => new THREE.Color(color), [color]);


  useFrame((state, dt) => {
    const g = inner.current;
    if (!g) return;

    if (!materials.current) {
      const list: THREE.MeshStandardMaterial[] = [];
      g.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh && !mesh.userData.keepEmissive) {
          const m = mesh.material as THREE.MeshStandardMaterial;
          if (m && m.isMeshStandardMaterial) list.push(m);
        }
      });
      materials.current = list;
    }

    hoverAmount.current = damp(hoverAmount.current, hovered && revealed ? 1 : 0, 8, dt);
    const h = hoverAmount.current;

    // Pop-in with a little overshoot, then settle.
    const targetScale = revealed ? 1 + h * 0.05 : 0.001;
    const prev = scale.current;
    scale.current = damp(scale.current, targetScale, revealed && prev < 0.95 ? 5 : 10, dt);
    const overshoot = revealed && prev < 0.98 ? Math.sin(scale.current * Math.PI) * 0.12 : 0;
    g.scale.setScalar(Math.max(0.001, scale.current + overshoot));

    // Tilt toward the mouse while hovered.
    const tiltK = tilt ? 1 : 0;
    g.rotation.y = damp(g.rotation.y, tiltK * h * state.pointer.x * 0.14, 6, dt);
    g.rotation.x = damp(g.rotation.x, tiltK * h * -state.pointer.y * 0.06, 6, dt);

    // Glow: strong on hover, gentle pulse when it is the focused chapter.
    const pulse = focused ? 0.05 + Math.sin(state.clock.elapsedTime * 2.2) * 0.03 : 0;
    const glow = Math.max(h * 0.3, pulse);
    for (const m of materials.current) {
      m.emissive.copy(glowColor).multiplyScalar(glow);
    }
  });

  const over = (e: ThreeEvent<PointerEvent>) => {
    if (!revealed) return;
    e.stopPropagation();
    setHovered(true);
    setSceneCursor({ kind: cursor, color });
  };
  const out = () => {
    setHovered(false);
    setSceneCursor(null);
  };
  const click = (e: ThreeEvent<MouseEvent>) => {
    if (!revealed) return;
    e.stopPropagation();
    onSelect(id);
  };

  return (
    <group position={position} rotation={rotation}>
      <group ref={inner} onPointerOver={over} onPointerOut={out} onClick={click}>
        <HoverAmount.Provider value={hoverAmount}>{children}</HoverAmount.Provider>
      </group>
    </group>
  );
}
