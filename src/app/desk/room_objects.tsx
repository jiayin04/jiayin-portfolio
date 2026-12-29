"use client";

/* eslint-disable react-hooks/immutability -- react-three-fiber mutates three.js objects (camera, uniforms, textures) every frame by design. */

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, RoundedBox, useTexture } from "@react-three/drei";
import { Mail } from "lucide-react";
import * as THREE from "three";
import type { ExperienceInterface } from "../models/interface";
import { useHoverAmount } from "./interactive";
import { corkTexture, daySkyTexture, floorTexture, noteTexture, plasterTexture, rugTexture, woodTexture } from "./textures";

export interface Palette {
  bg: string;
  wall: string;
  wainscot: string;
  trim: string;
  floor: string;
  desk: string;
  rug: [string, string];
  frame: string;
  paper: string;
  curtain: string;
  /** Morning sun comes in through the window (light mode). */
  sun: boolean;
}

export const PALETTES: Record<"dark" | "light", Palette> = {
  dark: {
    bg: "#0d0918",
    wall: "#4a3a66",
    wainscot: "#3a2d52",
    trim: "#d8cbe8",
    floor: "#6b4a35",
    desk: "#7a5236",
    rug: ["#5b4791", "#f2b880"],
    frame: "#ece4f6",
    paper: "#fbf7ef",
    curtain: "#8c6fc4",
    sun: false,
  },
  // Golden-hour morning: the same room with the sun coming up.
  light: {
    bg: "#f4e6d4",
    wall: "#f2e2cb",
    wainscot: "#e3c9a6",
    trim: "#fff8ee",
    floor: "#c48d5c",
    desk: "#c99462",
    rug: ["#e8b48c", "#8fb0c4"],
    frame: "#fff8ee",
    paper: "#fffdf8",
    curtain: "#f6dcc0",
    sun: true,
  },
};

const damp = (c: number, t: number, s: number, dt: number) => c + (t - c) * (1 - Math.exp(-s * dt));
export const WINDOW_POS: [number, number] = [0.4, 1.85];
export const WALL_Z = -3;
export const DESK_TOP = 0.78;

/* ------------------------------------------------------------------ */
/* Room shell: plank floor, plaster walls, wainscoting and trim        */
/* ------------------------------------------------------------------ */

export function Room({ p }: { p: Palette }) {
  const floor = useMemo(() => floorTexture(p.floor), [p.floor]);
  const plaster = useMemo(() => plasterTexture(p.wall), [p.wall]);
  const plasterLow = useMemo(() => plasterTexture(p.wainscot), [p.wainscot]);
  const trim = <meshStandardMaterial color={p.trim} roughness={0.45} />;

  const wallGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-6, -2.25);
    shape.lineTo(6, -2.25);
    shape.lineTo(6, 2.25);
    shape.lineTo(-6, 2.25);
    shape.closePath();
    const hole = new THREE.Path();
    const [hx0, hx1, hy0, hy1] = [WINDOW_POS[0] - 0.79, WINDOW_POS[0] + 0.79, WINDOW_POS[1] - 0.7 - 2.25, WINDOW_POS[1] + 0.7 - 2.25];
    hole.moveTo(hx0, hy0);
    hole.lineTo(hx0, hy1);
    hole.lineTo(hx1, hy1);
    hole.lineTo(hx1, hy0);
    hole.closePath();
    shape.holes.push(hole);
    const g = new THREE.ShapeGeometry(shape);
    // match the plane's 0..1 UVs so the plaster texture keeps its scale
    const pos = g.attributes.position;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uv[i * 2] = (pos.getX(i) + 6) / 12;
      uv[i * 2 + 1] = (pos.getY(i) + 2.25) / 4.5;
    }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    return g;
  }, []);

  const panels = useMemo(() => {
    const out: number[] = [];
    for (let x = -1.35; x < 3.6; x += 0.62) out.push(x);
    return out;
  }, []);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[12, 10]} />
        <meshStandardMaterial map={floor} roughness={0.55} metalness={0} />
      </mesh>
      {/* back wall, with a real opening behind the window */}
      <mesh position={[0, 2.25, WALL_Z]} geometry={wallGeo} receiveShadow castShadow={p.sun}>
        <meshStandardMaterial map={plaster} roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.45, WALL_Z + 0.005]} receiveShadow>
        <planeGeometry args={[12, 0.9]} />
        <meshStandardMaterial map={plasterLow} roughness={0.85} />
      </mesh>
      {/* raised panels on the wainscoting (skipped behind the bookshelf) */}
      {panels.map((x) => (
        <RoundedBox key={x} args={[0.5, 0.5, 0.015]} radius={0.004} position={[x, 0.45, WALL_Z + 0.012]} receiveShadow>
          <meshStandardMaterial color={p.wainscot} roughness={0.8} />
        </RoundedBox>
      ))}
      {/* chair rail, broken around the bookshelf: running it through the shelf's back panel made a flickering stripe */}
      {[
        [-6, -3.53],
        [-1.57, 6],
      ].map(([a, b]) => (
        <mesh key={a} position={[(a + b) / 2, 0.9, WALL_Z + 0.02]} castShadow>
          <boxGeometry args={[b - a, 0.04, 0.04]} />
          {trim}
        </mesh>
      ))}
      <mesh position={[0, 0.06, WALL_Z + 0.015]}>
        <boxGeometry args={[12, 0.12, 0.03]} />
        {trim}
      </mesh>
      {/* left wall */}
      <group position={[-3.6, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 2.25, 0]} receiveShadow>
          <planeGeometry args={[10, 4.5]} />
          <meshStandardMaterial map={plaster} roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.45, 0.005]}>
          <planeGeometry args={[10, 0.9]} />
          <meshStandardMaterial map={plasterLow} roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.9, 0.02]}>
          <boxGeometry args={[10, 0.04, 0.04]} />
          {trim}
        </mesh>
        <mesh position={[0, 0.06, 0.015]}>
          <boxGeometry args={[10, 0.12, 0.03]} />
          {trim}
        </mesh>
      </group>
    </group>
  );
}

export function Rug({ p }: { p: Palette }) {
  const tex = useMemo(() => rugTexture(p.rug[0], p.rug[1]), [p.rug]);
  return (
    <mesh position={[0.3, 0.004, -1.55]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.35, 1, 1]} receiveShadow>
      <circleGeometry args={[1.15, 64]} />
      <meshStandardMaterial map={tex} roughness={1} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* Desk + chair                                                        */
/* ------------------------------------------------------------------ */

export function Desk({ p }: { p: Palette }) {
  const wood = useMemo(() => woodTexture(p.desk, 9, [2, 1]), [p.desk]);
  const mat = <meshStandardMaterial map={wood} roughness={0.42} metalness={0.02} />;
  const legs: [number, number][] = [
    [-1.02, -0.42],
    [1.02, -0.42],
    [-1.02, 0.42],
    [1.02, 0.42],
  ];
  return (
    <group position={[0.4, 0, -2.45]}>
      <RoundedBox args={[2.2, 0.05, 1.0]} radius={0.012} smoothness={3} position={[0, DESK_TOP - 0.025, 0]} castShadow receiveShadow>
        {mat}
      </RoundedBox>
      {legs.map(([x, z], i) => (
        <mesh key={i} position={[x, (DESK_TOP - 0.05) / 2, z]} castShadow>
          <cylinderGeometry args={[0.028, 0.02, DESK_TOP - 0.05, 16]} />
          {mat}
        </mesh>
      ))}
      {/* drawer unit */}
      <RoundedBox args={[0.5, 0.16, 0.9]} radius={0.01} position={[0.7, DESK_TOP - 0.13, 0]} castShadow>
        {mat}
      </RoundedBox>
      <mesh position={[0.7, DESK_TOP - 0.13, 0.452]}>
        <boxGeometry args={[0.46, 0.12, 0.005]} />
        <meshStandardMaterial map={wood} roughness={0.5} color="#e9dccf" />
      </mesh>
      <mesh position={[0.7, DESK_TOP - 0.13, 0.465]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.02, 16]} />
        <meshStandardMaterial color="#d6b26a" metalness={1} roughness={0.25} />
      </mesh>
    </group>
  );
}

export function Chair({ p }: { p: Palette }) {
  const wood = useMemo(() => woodTexture(p.desk, 13, [1, 1]), [p.desk]);
  const mat = <meshStandardMaterial map={wood} roughness={0.45} />;
  return (
    <group position={[0.3, 0, -1.65]} rotation={[0, 0.12, 0]}>
      <RoundedBox args={[0.46, 0.05, 0.44]} radius={0.02} position={[0, 0.47, 0]} castShadow receiveShadow>
        {mat}
      </RoundedBox>
      <RoundedBox args={[0.42, 0.06, 0.4]} radius={0.03} position={[0, 0.52, 0]} castShadow>
        <meshStandardMaterial color="#a98bd6" roughness={0.95} />
      </RoundedBox>
      {[
        [-0.2, -0.18],
        [0.2, -0.18],
        [-0.2, 0.18],
        [0.2, 0.18],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.235, z]} rotation={[z * 0.15, 0, -x * 0.12]} castShadow>
          <cylinderGeometry args={[0.018, 0.014, 0.47, 12]} />
          {mat}
        </mesh>
      ))}
      {[-0.19, 0.19].map((x) => (
        <mesh key={x} position={[x, 0.76, 0.2]} castShadow>
          <cylinderGeometry args={[0.016, 0.016, 0.5, 12]} />
          {mat}
        </mesh>
      ))}
      <RoundedBox args={[0.46, 0.14, 0.03]} radius={0.012} position={[0, 0.94, 0.2]} castShadow>
        {mat}
      </RoundedBox>
      {[-0.08, 0, 0.08].map((x) => (
        <mesh key={x} position={[x, 0.76, 0.2]}>
          <cylinderGeometry args={[0.008, 0.008, 0.3, 8]} />
          {mat}
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Window with galaxy view, curtains and a shooting star               */
/* ------------------------------------------------------------------ */

function Curtain({ p, side }: { p: Palette; side: 1 | -1 }) {
  const mesh = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.42, 1.95, 48, 24);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const gather = 1 - (y + 0.975) / 1.95; // more folds at the bottom
      pos.setZ(i, Math.sin(x * 48) * (0.018 + gather * 0.012) + Math.sin(x * 17 + 1) * 0.01);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  useFrame((state) => {
    if (mesh.current) mesh.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.6 + side) * 0.025;
  });
  return (
    <mesh ref={mesh} geometry={geo} position={[side * 1.02, -0.12, 0.14]} castShadow>
      <meshPhysicalMaterial color={p.curtain} roughness={0.85} sheen={1} sheenColor="#ffffff" sheenRoughness={0.6} side={THREE.DoubleSide} />
    </mesh>
  );
}

export function GalaxyWindow({ p, dark, brightness, wish, open = false }: { p: Palette; dark: boolean; brightness: number; wish: number; open?: boolean }) {
  const night = useTexture("/galaxy_room.jpg");
  const tex = useMemo(() => (dark ? night : daySkyTexture()), [dark, night]);
  useLayoutEffect(() => {
    // set once before the first upload; flagging needsUpdate again would re-send the image
    if (tex.colorSpace !== THREE.SRGBColorSpace) {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
    }
  }, [tex]);

  // Two casement sashes, each showing its half of the picture. The split is done in the
  // geometry's UVs so the (large) image is uploaded to the GPU once, not once per sash.
  const halfGeos = useMemo(
    () =>
      [0, 0.5].map((off) => {
        const g = new THREE.PlaneGeometry(0.78, 1.36);
        const uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setX(i, off + uv.getX(i) * 0.5);
        return g;
      }),
    []
  );
  useEffect(() => () => halfGeos.forEach((g) => g.dispose()), [halfGeos]);
  const glassL = useRef<THREE.MeshBasicMaterial>(null);
  const glassR = useRef<THREE.MeshBasicMaterial>(null);
  const sashL = useRef<THREE.Group>(null);
  const sashR = useRef<THREE.Group>(null);
  const openT = useRef(0);
  const star = useRef<THREE.Group>(null);
  const wishStart = useRef(-10);
  const lastWish = useRef(wish);
  const b = useRef(brightness);
  const trim = <meshStandardMaterial color={p.frame} roughness={0.4} />;

  useFrame((state, dt) => {
    b.current = damp(b.current, brightness, 2, dt);
    glassL.current?.color.setScalar(0.45 + b.current * 1.0);
    glassR.current?.color.setScalar(0.45 + b.current * 1.0);
    // swing outwards with a little overshoot
    openT.current = damp(openT.current, open ? 1 : 0, open ? 2.6 : 3.5, dt);
    const a = openT.current * 1.85;
    if (sashL.current) sashL.current.rotation.y = a;
    if (sashR.current) sashR.current.rotation.y = -a;

    if (wish !== lastWish.current) {
      lastWish.current = wish;
      wishStart.current = state.clock.elapsedTime;
    }
    const t = (state.clock.elapsedTime - wishStart.current) / 1.3;
    if (star.current) {
      const visible = t >= 0 && t <= 1;
      star.current.visible = visible;
      if (visible) {
        star.current.position.set(-0.65 + t * 1.3, 0.55 - t * 0.75, 0.03);
        star.current.scale.setScalar(Math.sin(t * Math.PI));
      }
    }
  });

  return (
    <group>
      {/* left sash hinged on its outer edge */}
      <group ref={sashL} position={[-0.78, 0, 0.01]}>
        <mesh position={[0.39, 0, 0]} geometry={halfGeos[0]}>
          <meshBasicMaterial ref={glassL} map={tex} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
        {[
          [0.39, 0.05, 0.78, 0.04],
          [0.76, 0, 0.03, 1.36],
        ].map(([x, y, w, h], i) => (
          <mesh key={i} position={[x, y, 0.025]} castShadow>
            <boxGeometry args={[w, h, 0.04]} />
            {trim}
          </mesh>
        ))}
      </group>
      <group ref={sashR} position={[0.78, 0, 0.01]}>
        <mesh position={[-0.39, 0, 0]} geometry={halfGeos[1]}>
          <meshBasicMaterial ref={glassR} map={tex} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
        {[
          [-0.39, 0.05, 0.78, 0.04],
          [-0.76, 0, 0.03, 1.36],
        ].map(([x, y, w, h], i) => (
          <mesh key={i} position={[x, y, 0.025]} castShadow>
            <boxGeometry args={[w, h, 0.04]} />
            {trim}
          </mesh>
        ))}
      </group>
      {/* the window reveal: a little depth so the opening reads as a real hole */}
      {[
        [0, 0.7, 1.6, 0.02, 0],
        [0, -0.7, 1.6, 0.02, 0],
        [-0.79, 0, 0.02, 1.42, 1],
        [0.79, 0, 0.02, 1.42, 1],
      ].map(([x, y, w, h], i) => (
        <mesh key={`j${i}`} position={[x, y, -0.1]}>
          <boxGeometry args={[w, h, 0.22]} />
          {trim}
        </mesh>
      ))}
      <group ref={star} visible={false} rotation={[0, 0, -0.52]}>
        <mesh>
          <planeGeometry args={[0.5, 0.012]} />
          <meshBasicMaterial color={[4, 3.6, 2.4]} toneMapped={false} transparent opacity={0.9} />
        </mesh>
        <mesh position={[0.25, 0, 0]}>
          <circleGeometry args={[0.014, 16]} />
          <meshBasicMaterial color={[6, 5, 3]} toneMapped={false} />
        </mesh>
      </group>
      {/* frame */}
      {[
        [0, 0.72, 1.7, 0.08],
        [0, -0.72, 1.7, 0.08],
        [-0.81, 0, 0.08, 1.52],
        [0.81, 0, 0.08, 1.52],
      ].map(([x, y, w, h], i) => (
        <RoundedBox key={i} args={[w, h, 0.07]} radius={0.01} position={[x, y, 0.04]} castShadow>
          {trim}
        </RoundedBox>
      ))}
      <RoundedBox args={[1.95, 0.05, 0.2]} radius={0.01} position={[0, -0.78, 0.09]} castShadow receiveShadow>
        {trim}
      </RoundedBox>
      {/* curtain rod */}
      <mesh position={[0, 0.92, 0.16]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.012, 0.012, 2.5, 12]} />
        <meshStandardMaterial color="#d6b26a" metalness={1} roughness={0.3} />
      </mesh>
      {[-1.25, 1.25].map((x) => (
        <mesh key={x} position={[x, 0.92, 0.16]}>
          <sphereGeometry args={[0.03, 16, 16]} />
          <meshStandardMaterial color="#d6b26a" metalness={1} roughness={0.3} />
        </mesh>
      ))}
      <Curtain p={p} side={-1} />
      <Curtain p={p} side={1} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Desk lamp with a real warm spotlight                                */
/* ------------------------------------------------------------------ */

export function Lamp({ on }: { on: boolean }) {
  const spot = useRef<THREE.SpotLight>(null);
  const bulb = useRef<THREE.MeshBasicMaterial>(null);
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, 1, 0);
    return o;
  }, []);
  const level = useRef(on ? 1 : 0);
  const base = useMemo(
    () => [
      [0, 0],
      [0.11, 0],
      [0.115, 0.01],
      [0.1, 0.03],
      [0.03, 0.045],
      [0.0, 0.05],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    []
  );
  const shade = useMemo(
    () => [
      [0.02, 0],
      [0.04, 0.01],
      [0.09, 0.08],
      [0.12, 0.15],
      [0.115, 0.152],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    []
  );

  useFrame((_, dt) => {
    level.current = damp(level.current, on ? 1 : 0, 6, dt);
    const l = level.current;
    if (spot.current) spot.current.intensity = l * 14;
    if (bulb.current) bulb.current.color.setRGB(0.4 + l * 5, 0.35 + l * 4, 0.25 + l * 2.4);
  });

  const brass = <meshStandardMaterial color="#d9b062" metalness={1} roughness={0.28} />;
  return (
    <group>
      <mesh castShadow>
        <latheGeometry args={[base, 48]} />
        {brass}
      </mesh>
      <mesh position={[0.0, 0.25, 0]} rotation={[0, 0, -0.18]} castShadow>
        <cylinderGeometry args={[0.012, 0.012, 0.42, 12]} />
        {brass}
      </mesh>
      <mesh position={[0.04, 0.46, 0]}>
        <sphereGeometry args={[0.022, 16, 16]} />
        {brass}
      </mesh>
      <mesh position={[0.17, 0.5, 0]} rotation={[0, 0, -1.35]} castShadow>
        <cylinderGeometry args={[0.011, 0.011, 0.27, 12]} />
        {brass}
      </mesh>
      <group position={[0.3, 0.52, 0]} rotation={[2.3, 0, -0.25]}>
        <mesh castShadow>
          <latheGeometry args={[shade, 48]} />
          <meshStandardMaterial color="#2f2a4a" metalness={0.3} roughness={0.4} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.07, 0]}>
          <sphereGeometry args={[0.035, 16, 16]} />
          <meshBasicMaterial ref={bulb} toneMapped={false} />
        </mesh>
        <primitive object={target} />
        <spotLight
          ref={spot}
          position={[0, 0.06, 0]}
          target={target}
          angle={0.85}
          penumbra={0.75}
          distance={5}
          decay={1.6}
          color="#ffc98a"
          castShadow
          shadow-mapSize={[512, 512]}
          shadow-bias={-0.0004}
          shadow-radius={4}
        />
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Photo frame                                                         */
/* ------------------------------------------------------------------ */

export function PhotoFrame() {
  const tex = useTexture("/profilePic.jpg");
  useLayoutEffect(() => {
    if (tex.colorSpace === THREE.SRGBColorSpace) return;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
  }, [tex]);
  const wood = useMemo(() => woodTexture("#e7c9d8", 21), []);
  return (
    <group rotation={[-0.1, 0, 0]}>
      <RoundedBox args={[0.3, 0.38, 0.025]} radius={0.008} position={[0, 0.2, 0]} castShadow>
        <meshStandardMaterial map={wood} roughness={0.5} />
      </RoundedBox>
      <mesh position={[0, 0.2, 0.0128]}>
        <planeGeometry args={[0.25, 0.33]} />
        <meshStandardMaterial color="#fbf7ef" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.205, 0.013]} userData={{ keepEmissive: true }}>
        <planeGeometry args={[0.21, 0.28]} />
        <meshStandardMaterial map={tex} roughness={0.8} envMapIntensity={0.2} />
      </mesh>
      <mesh position={[0, 0.12, -0.06]} rotation={[0.45, 0, 0]}>
        <boxGeometry args={[0.05, 0.24, 0.012]} />
        <meshStandardMaterial color="#3b2a1e" roughness={0.6} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Laptop with a living code editor                                    */
/* ------------------------------------------------------------------ */

const CODE_LINES = [
  { w: 0.1, c: "#fb923c", i: 0 },
  { w: 0.2, c: "#818cf8", i: 0.03 },
  { w: 0.16, c: "#c084fc", i: 0.06 },
  { w: 0.24, c: "#818cf8", i: 0.06 },
  { w: 0.12, c: "#34d399", i: 0.09 },
  { w: 0.18, c: "#fb923c", i: 0.06 },
  { w: 0.08, c: "#818cf8", i: 0.03 },
  { w: 0.06, c: "#fb923c", i: 0 },
];

export function Laptop() {
  const lines = useRef<(THREE.Mesh | null)[]>([]);
  const caret = useRef<THREE.Mesh>(null);
  const hover = useHoverAmount();
  const lid = useRef<THREE.Group>(null);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    // Lines "type" themselves out, then loop.
    const cycle = (t * 0.9) % (CODE_LINES.length + 3);
    lines.current.forEach((m, i) => {
      if (!m) return;
      const k = THREE.MathUtils.clamp(cycle - i, 0, 1);
      m.scale.x = Math.max(0.001, k);
      m.position.x = -0.2 + CODE_LINES[i].i + (CODE_LINES[i].w * k) / 2;
    });
    if (caret.current) {
      const li = Math.min(CODE_LINES.length - 1, Math.floor(cycle));
      const k = THREE.MathUtils.clamp(cycle - li, 0, 1);
      caret.current.position.set(-0.2 + CODE_LINES[li].i + CODE_LINES[li].w * k + 0.008, 0.31 - li * 0.034, 0.0115);
      caret.current.visible = Math.sin(t * 8) > 0;
    }
    if (lid.current) lid.current.rotation.x = damp(lid.current.rotation.x, -0.32 - hover.current * 0.1, 6, dt);
  });

  return (
    <group>
      <RoundedBox args={[0.52, 0.018, 0.36]} radius={0.006} position={[0, 0.009, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#c7c3d4" metalness={0.75} roughness={0.32} />
      </RoundedBox>
      <mesh position={[0, 0.0185, -0.03]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.46, 0.18]} />
        <meshStandardMaterial color="#26223a" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.0185, 0.11]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.16, 0.09]} />
        <meshStandardMaterial color="#b4b0c4" metalness={0.6} roughness={0.35} />
      </mesh>
      <group ref={lid} position={[0, 0.018, -0.175]} rotation={[-0.32, 0, 0]}>
        <RoundedBox args={[0.52, 0.34, 0.01]} radius={0.006} position={[0, 0.17, 0]} castShadow>
          <meshStandardMaterial color="#c7c3d4" metalness={0.75} roughness={0.32} />
        </RoundedBox>
        <mesh position={[0, 0.17, 0.0055]}>
          <planeGeometry args={[0.49, 0.31]} />
          <meshBasicMaterial color={[0.06, 0.05, 0.12]} toneMapped={false} />
        </mesh>
        {CODE_LINES.map((l, i) => (
          <mesh
            key={i}
            ref={(el) => {
              lines.current[i] = el;
            }}
            position={[-0.2 + l.i + l.w / 2, 0.31 - i * 0.034, 0.006]}
          >
            <planeGeometry args={[l.w, 0.012]} />
            <meshBasicMaterial color={new THREE.Color(l.c).multiplyScalar(1.6)} toneMapped={false} />
          </mesh>
        ))}
        <mesh ref={caret}>
          <planeGeometry args={[0.005, 0.02]} />
          <meshBasicMaterial color={[3, 3, 3]} toneMapped={false} />
        </mesh>
        {/* screen glow onto the desk */}
        <rectAreaLight position={[0, 0.17, 0.02]} width={0.45} height={0.28} intensity={2.5} color="#8b7cff" rotation={[0, 0, 0]} />
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Mug with steam                                                      */
/* ------------------------------------------------------------------ */

export function Mug() {
  const steam = useRef<(THREE.Sprite | null)[]>([]);
  const puff = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }, []);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    steam.current.forEach((m, i) => {
      if (!m) return;
      const k = (t * 0.35 + i / 4) % 1;
      m.position.set(Math.sin(t * 1.3 + i * 2) * 0.015 * k, 0.13 + k * 0.2, 0);
      m.scale.setScalar(0.05 + k * 0.09);
      (m.material as THREE.SpriteMaterial).opacity = Math.sin(k * Math.PI) * 0.22;
    });
  });
  return (
    <group>
      <mesh position={[0, 0.055, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.04, 0.11, 32, 1, true]} />
        <meshPhysicalMaterial color="#f5d0e0" roughness={0.25} clearcoat={1} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.002, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.004, 32]} />
        <meshStandardMaterial color="#f5d0e0" />
      </mesh>
      <mesh position={[0, 0.095, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.043, 32]} />
        <meshStandardMaterial color="#5a3420" roughness={0.2} />
      </mesh>
      <mesh position={[0.052, 0.058, 0]}>
        <torusGeometry args={[0.024, 0.007, 12, 24]} />
        <meshPhysicalMaterial color="#f5d0e0" roughness={0.25} clearcoat={1} />
      </mesh>
      {Array.from({ length: 4 }).map((_, i) => (
        <sprite
          key={i}
          ref={(el) => {
            steam.current[i] = el;
          }}
        >
          <spriteMaterial map={puff} transparent opacity={0} depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Corkboard with your real timeline on sticky notes                   */
/* ------------------------------------------------------------------ */

const NOTE_COLORS = ["#f4e8a6", "#d6e2ec", "#f1dcae", "#e8e0cc", "#dfe6cf", "#f6edc4"];
const NOTE_SLOTS: { pos: [number, number]; rot: number }[] = [
  { pos: [-0.38, 0.2], rot: 0.06 },
  { pos: [0.02, 0.22], rot: -0.07 },
  { pos: [0.4, 0.18], rot: 0.09 },
  { pos: [-0.33, -0.18], rot: -0.05 },
  { pos: [0.08, -0.2], rot: 0.04 },
  { pos: [0.43, -0.17], rot: -0.08 },
];

/** How many corkboard photos are still on their way; the splash waits for them. */
export const photoLoads = { pending: 0 };

/**
 * Loads a remote photo as a texture without suspending; null until it arrives (or if it fails).
 * The print is only a few centimetres wide in the room, so it is shrunk to 512px, and decoding
 * happens off the main thread instead of freezing a frame per photo.
 */
function usePhoto(url?: string) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    if (!url) return;
    let alive = true;
    let made: THREE.Texture | null = null;
    photoLoads.pending++;
    (async () => {
      const res = await fetch(url);
      if (!res.ok) return;
      const bmp = await createImageBitmap(await res.blob(), { resizeWidth: 512, resizeQuality: "high", imageOrientation: "flipY" });
      if (!alive) return bmp.close();
      const t = new THREE.Texture(bmp);
      t.flipY = false; // already flipped while decoding
      t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      made = t;
      setTex(t);
    })()
      .catch(() => undefined)
      .finally(() => photoLoads.pending--);
    return () => {
      alive = false;
      made?.dispose();
    };
  }, [url]);
  return url ? tex : null;
}

function PinnedPhoto({ url, rot }: { url: string; rot: number }) {
  const tex = usePhoto(url);
  if (!tex) return null;
  const img = tex.image as { width: number; height: number } | undefined;
  const aspect = img ? img.width / img.height : 1.2;
  const w = 0.15;
  const h = Math.min(0.14, w / aspect);
  return (
    <group position={[0.1, -0.05, 0.006]} rotation={[0, 0, -rot * 2.5]}>
      <mesh castShadow>
        <planeGeometry args={[w + 0.02, h + 0.045]} />
        <meshStandardMaterial color="#fbf8f1" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.0125, 0.001]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={tex} roughness={0.7} />
      </mesh>
      <mesh position={[0, (h + 0.045) / 2 - 0.004, 0.002]} rotation={[0, 0, 0.1]}>
        <planeGeometry args={[0.06, 0.018]} />
        <meshStandardMaterial color="#f4e3a1" transparent opacity={0.85} roughness={0.9} />
      </mesh>
    </group>
  );
}

export function Corkboard({ experiences, revealed, fontsReady }: { experiences: ExperienceInterface[]; revealed: boolean; fontsReady: boolean }) {
  const cork = useMemo(() => corkTexture(), []);
  const wood = useMemo(() => woodTexture("#6b4630", 17), []);
  const hover = useHoverAmount();
  const refs = useRef<(THREE.Group | null)[]>([]);
  const pinT = useRef(-1);

  const notes = useMemo(() => {
    const src = experiences.slice(0, 6);
    return NOTE_SLOTS.map((slot, i) => {
      const e = src[i];
      const meta = e
        ? `${e.category ?? ""} · ${new Date(e.from_date).toLocaleString("default", { month: "short", year: "numeric" })}`
        : "";
      return { ...slot, color: NOTE_COLORS[i], title: e?.title ?? "", meta, image: e?.image };
    });
  }, [experiences]);

  const textures = useMemo(
    () =>
      fontsReady
        ? notes.map((n, i) => (n.title ? noteTexture({ key: `n${i}`, color: n.color, title: n.title, meta: n.meta }) : null))
        : notes.map(() => null),
    [notes, fontsReady]
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (revealed && pinT.current < 0) pinT.current = t;
    refs.current.forEach((g, i) => {
      if (!g) return;
      // notes get pinned one by one, then flutter when hovered
      const k = pinT.current < 0 ? 0 : THREE.MathUtils.clamp((t - pinT.current - 0.3 - i * 0.15) / 0.35, 0, 1);
      const pop = k < 1 ? 1 - Math.pow(1 - k, 3) : 1;
      g.scale.setScalar(Math.max(0.001, pop));
      g.rotation.z = notes[i].rot + hover.current * Math.sin(t * 6 + i) * 0.06 + (1 - pop) * 0.6;
    });
  });

  return (
    <group>
      <RoundedBox args={[1.3, 0.95, 0.05]} radius={0.015} castShadow>
        <meshStandardMaterial map={wood} roughness={0.5} />
      </RoundedBox>
      <mesh position={[0, 0, 0.026]} receiveShadow>
        <planeGeometry args={[1.18, 0.83]} />
        <meshStandardMaterial map={cork} roughness={1} />
      </mesh>
      {/* string linking the milestones */}
      <mesh position={[0.02, 0.02, 0.028]} rotation={[0, 0, -0.05]}>
        <boxGeometry args={[0.9, 0.004, 0.002]} />
        <meshStandardMaterial color="#e5484d" roughness={0.6} />
      </mesh>
      {notes.map((n, i) => (
        <group
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          position={[n.pos[0], n.pos[1], 0.03]}
        >
          <mesh position={[0, -0.11, 0.002]} castShadow>
            <planeGeometry args={[0.28, 0.245]} />
            <meshStandardMaterial color={textures[i] ? "#ffffff" : n.color} map={textures[i] ?? undefined} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0, 0.012]} castShadow>
            <sphereGeometry args={[0.014, 16, 16]} />
            <meshPhysicalMaterial color={["#e5484d", "#3e63dd", "#30a46c", "#f5a524", "#8e4ec6", "#e93d82"][i]} roughness={0.2} clearcoat={1} />
          </mesh>
          {n.image && <PinnedPhoto url={n.image} rot={n.rot} />}
        </group>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Paper plane that takes off when clicked                             */
/* ------------------------------------------------------------------ */

/** Ruled letter paper with a few handwritten lines, folded into the plane. */
function letterTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fbf6ea";
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(96,130,200,0.35)";
  g.lineWidth = 2;
  for (let y = 30; y < 256; y += 22) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(256, y);
    g.stroke();
  }
  g.strokeStyle = "rgba(60,40,90,0.75)";
  g.lineWidth = 2.5;
  // scribbled "handwriting"
  for (let row = 0; row < 8; row++) {
    const y = 24 + row * 22;
    let x = 14 + (row === 0 ? 0 : 0);
    const end = 200 + ((row * 37) % 45);
    g.beginPath();
    g.moveTo(x, y);
    while (x < end) {
      x += 4;
      g.lineTo(x, y - 4 - Math.abs(Math.sin(x * 0.7 + row)) * 7);
      x += 4;
      g.lineTo(x, y - 1);
    }
    g.stroke();
  }
  g.fillStyle = "#e11d48";
  g.font = "bold 40px serif";
  g.fillText("♥", 196, 236);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function PaperPlane({ p, flying, focused = false }: { p: Palette; flying: number; focused?: boolean }) {
  const letter = useMemo(() => letterTexture(), []);
  const geo = useMemo(() => {
    const N = [0, 0, -0.18];
    const L = [-0.12, 0.015, 0.1];
    const R = [0.12, 0.015, 0.1];
    const C = [0, 0, 0.1];
    const K = [0, -0.045, 0.1];
    const v = [...N, ...C, ...L, ...N, ...R, ...C, ...N, ...K, ...C, ...N, ...C, ...K];
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    // flat projection of the letter onto the wings
    const uv: number[] = [];
    for (let i = 0; i < v.length; i += 3) uv.push((v[i] + 0.13) / 0.26, (v[i + 2] + 0.19) / 0.3);
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  }, []);
  const g = useRef<THREE.Group>(null);
  const lift = useRef(0);
  const start = useRef(-10);
  const last = useRef(flying);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (flying !== last.current) {
      last.current = flying;
      start.current = t;
    }
    const k = (t - start.current) / 2.2;
    if (!g.current) return;
    if (k >= 0 && k < 1) {
      // loop up, swoop toward the window, fade, then land again
      const e = k;
      g.current.position.set(Math.sin(e * Math.PI) * 0.5 + e * 0.6, Math.sin(e * Math.PI) * 0.9 + 0.05, -e * 0.7);
      g.current.rotation.set(-0.3 * Math.cos(e * Math.PI), e * 2.4, Math.sin(e * Math.PI * 2) * 0.6);
      g.current.scale.setScalar(k > 0.85 ? (1 - k) / 0.15 : 1);
    } else {
      // when it's your turn to write, it takes off and circles, begging to be sent
      lift.current += ((focused ? 1 : 0) - lift.current) * 0.04;
      const L = lift.current;
      const bob = Math.sin(t * 2) * 0.008;
      const a = t * 0.9;
      g.current.position.set(Math.sin(a) * 0.09 * L, 0.03 + bob + L * (0.16 + Math.sin(t * 1.7) * 0.02), Math.cos(a) * 0.05 * L);
      g.current.rotation.set(0.05, -0.5 + L * Math.cos(a) * 0.5, 0.04 + Math.sin(t * 1.5) * 0.02 + L * Math.sin(a) * 0.3);
      g.current.scale.setScalar(k >= 1 && k < 1.3 ? (k - 1) / 0.3 : 1);
    }
  });
  return (
    <group ref={g}>
      <mesh geometry={geo} castShadow>
        <meshStandardMaterial color={p.paper} map={letter} roughness={0.75} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Ambient set dressing                                                */
/* ------------------------------------------------------------------ */

export function FloorPlant({ visible }: { visible: boolean }) {
  const g = useRef<THREE.Group>(null);
  const leaves = useMemo(() => {
    const out: { pos: [number, number, number]; rot: [number, number, number]; s: number }[] = [];
    for (let i = 0; i < 14; i++) {
      const a = i * 2.39;
      const tilt = 0.4 + (i % 3) * 0.25;
      out.push({ pos: [Math.cos(a) * 0.05, 0.42 + (i % 5) * 0.06, Math.sin(a) * 0.05], rot: [Math.sin(a) * tilt, a, Math.cos(a) * tilt], s: 0.8 + (i % 4) * 0.12 });
    }
    return out;
  }, []);
  useFrame((state, dt) => {
    if (!g.current) return;
    g.current.scale.setScalar(damp(g.current.scale.x, visible ? 1 : 0.001, 4, dt));
    g.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.4) * 0.03;
  });
  return (
    <group ref={g} position={[2.1, 0, -2.6]} scale={0.001}>
      <mesh position={[0, 0.17, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.11, 0.34, 32]} />
        <meshPhysicalMaterial color="#e9d5c3" roughness={0.6} clearcoat={0.4} />
      </mesh>
      <mesh position={[0, 0.335, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.14, 24]} />
        <meshStandardMaterial color="#3b2a1e" roughness={1} />
      </mesh>
      {leaves.map((l, i) => (
        <group key={i} position={l.pos} rotation={l.rot} scale={l.s}>
          <mesh position={[0, 0.16, 0]} scale={[0.09, 0.2, 0.015]} castShadow>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color={i % 2 ? "#3f9b6b" : "#2f7d56"} roughness={0.55} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Warm fairy lights strung along the wall. */
export function FairyLights({ dark }: { dark: boolean }) {
  const bulbs = useMemo(() => {
    const out: THREE.Vector3[] = [];
    const a = new THREE.Vector3(-1.45, 2.78, WALL_Z + 0.06);
    const b = new THREE.Vector3(3.4, 2.78, WALL_Z + 0.06);
    const n = 30;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const p = a.clone().lerp(b, t);
      p.y -= Math.sin(t * Math.PI * 3) ** 2 * 0.16; // three gentle swags
      out.push(p);
    }
    return out;
  }, []);
  const wire = useMemo(() => new THREE.CatmullRomCurve3(bulbs), [bulbs]);
  const mats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    mats.current.forEach((m, i) => {
      if (!m) return;
      const k = 0.65 + 0.35 * Math.sin(t * 1.8 + i * 1.3);
      const warm = i % 3 !== 0;
      const s = (dark ? 4 : 0.85) * k; // bulbs stay off in daylight
      m.color.setRGB(warm ? s : s * 0.75, warm ? s * 0.72 : s * 0.62, warm ? s * 0.38 : s);
    });
  });
  return (
    <group>
      <mesh>
        <tubeGeometry args={[wire, 160, 0.003, 6, false]} />
        <meshStandardMaterial color="#2a2238" roughness={0.6} />
      </mesh>
      {bulbs.map((b, i) => (
        <mesh key={i} position={[b.x, b.y - 0.012, b.z]}>
          <sphereGeometry args={[0.011, 12, 12]} />
          <meshBasicMaterial
            ref={(el) => {
              mats.current[i] = el;
            }}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/** A hanging mobile of little planets, a nod to the galaxy. */
export function PlanetMobile() {
  const bar = useRef<THREE.Group>(null);
  const subs = useRef<(THREE.Group | null)[]>([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (bar.current) bar.current.rotation.y = t * 0.15;
    subs.current.forEach((g, i) => {
      if (g) g.rotation.z = Math.sin(t * 0.9 + i) * 0.05;
    });
  });
  const planets = [
    { x: -0.3, len: 0.35, r: 0.07, color: "#f2a65a", ring: true },
    { x: 0.05, len: 0.55, r: 0.05, color: "#b9a3e3", ring: false },
    { x: 0.32, len: 0.25, r: 0.045, color: "#7fb3ea", ring: false },
  ];
  return (
    <group position={[-1.05, 3.3, -2.15]}>
      <mesh position={[0, -0.25, 0]}>
        <cylinderGeometry args={[0.002, 0.002, 0.5, 4]} />
        <meshBasicMaterial color="#999" />
      </mesh>
      <group ref={bar} position={[0, -0.5, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.005, 0.005, 0.75, 8]} />
          <meshStandardMaterial color="#d6b26a" metalness={1} roughness={0.3} />
        </mesh>
        {planets.map((pl, i) => (
          <group
            key={i}
            ref={(el) => {
              subs.current[i] = el;
            }}
            position={[pl.x, 0, 0]}
          >
            <mesh position={[0, -pl.len / 2, 0]}>
              <cylinderGeometry args={[0.0015, 0.0015, pl.len, 4]} />
              <meshBasicMaterial color="#bbb" />
            </mesh>
            <mesh position={[0, -pl.len - pl.r, 0]} castShadow>
              <sphereGeometry args={[pl.r, 32, 32]} />
              <meshPhysicalMaterial color={pl.color} roughness={0.35} clearcoat={0.6} />
            </mesh>
            {pl.ring && (
              <mesh position={[0, -pl.len - pl.r, 0]} rotation={[1.2, 0.2, 0]}>
                <torusGeometry args={[pl.r * 1.6, 0.006, 8, 48]} />
                <meshStandardMaterial color="#f7e2b8" metalness={0.4} roughness={0.4} />
              </mesh>
            )}
          </group>
        ))}
      </group>
    </group>
  );
}

/** Wall clock that shows the visitor's real time. */
export function WallClock() {
  const hour = useRef<THREE.Mesh>(null);
  const minute = useRef<THREE.Mesh>(null);
  const second = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const d = new Date();
    const s = d.getSeconds() + d.getMilliseconds() / 1000;
    const m = d.getMinutes() + s / 60;
    const h = (d.getHours() % 12) + m / 60;
    if (hour.current) hour.current.rotation.z = -(h / 12) * Math.PI * 2;
    if (minute.current) minute.current.rotation.z = -(m / 60) * Math.PI * 2;
    if (second.current) second.current.rotation.z = -(s / 60) * Math.PI * 2;
  });
  const hand = (len: number, w: number, color: string, ref: React.RefObject<THREE.Mesh | null>, z: number) => (
    <mesh ref={ref} position={[0, 0, z]}>
      <shapeGeometry args={[new THREE.Shape().moveTo(-w / 2, -0.02).lineTo(w / 2, -0.02).lineTo(w / 4, len).lineTo(-w / 4, len).closePath()]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
  return (
    <group position={[1.65, 2.42, WALL_Z + 0.02]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.17, 0.17, 0.035, 48]} />
        <meshStandardMaterial color="#d6b26a" metalness={1} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.018]}>
        <circleGeometry args={[0.15, 48]} />
        <meshStandardMaterial color="#fbf7ef" roughness={0.8} />
      </mesh>
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.sin(a) * 0.125, Math.cos(a) * 0.125, 0.019]} rotation={[0, 0, -a]}>
            <planeGeometry args={[0.006, i % 3 === 0 ? 0.025 : 0.012]} />
            <meshBasicMaterial color="#2a2238" />
          </mesh>
        );
      })}
      {hand(0.07, 0.012, "#2a2238", hour, 0.02)}
      {hand(0.11, 0.008, "#2a2238", minute, 0.021)}
      {hand(0.12, 0.003, "#e5484d", second, 0.022)}
    </group>
  );
}

/** An envelope beside the plane and a little note so nobody misses that this is how to message me. */
export function MailHint({ show }: { show: boolean }) {
  return (
    <group>
      <group position={[0.17, 0.004, 0.03]} rotation={[0, 0.35, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.16, 0.006, 0.105]} />
          <meshStandardMaterial color="#f3e7cf" roughness={0.85} />
        </mesh>
        {/* flap */}
        <mesh position={[0, 0.0035, -0.012]} rotation={[-Math.PI / 2, 0, Math.PI]}>
          <circleGeometry args={[0.085, 3, Math.PI / 2]} />
          <meshStandardMaterial color="#e9dcc0" roughness={0.85} side={THREE.DoubleSide} />
        </mesh>
        {/* wax seal */}
        <mesh position={[0, 0.006, 0.01]}>
          <cylinderGeometry args={[0.013, 0.014, 0.004, 20]} />
          <meshStandardMaterial color="#be123c" roughness={0.35} />
        </mesh>
      </group>
      {show && (
        <Html position={[0.02, 0.32, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
          <div className="animate-bounce whitespace-nowrap">
            <div className="flex items-center gap-1.5 rounded-full border border-violet-300/50 bg-[#120d1f]/85 px-3 py-1.5 text-xs font-semibold text-white shadow-[0_0_24px_rgba(167,139,250,0.45)]">
              <Mail size={13} className="text-violet-300" /> Click to send me a message
            </div>
            <div className="mx-auto h-2 w-2 -translate-y-1 rotate-45 border-b border-r border-violet-300/50 bg-[#120d1f]/85" />
          </div>
        </Html>
      )}
    </group>
  );
}
