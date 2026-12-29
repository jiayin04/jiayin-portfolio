"use client";

/* eslint-disable react-hooks/immutability -- react-three-fiber mutates three.js objects (camera, uniforms, textures) every frame by design. */

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Html, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { ProjectInterface } from "../models/interface";
import { BOOK_COLORS, CHAPTERS } from "./chapters";

// Books are always read from the bookshelf spot, even if the camera is still travelling there.
const READ_CAM = (() => {
  const c = CHAPTERS.find((x) => x.id === "projects")!;
  const pos = new THREE.Vector3(...c.camera);
  const dir = new THREE.Vector3(...c.target).sub(pos).normalize();
  return { pos, dir };
})();
import { setSceneCursor } from "./cursor";
import { coverTexture, pageEdgeTexture, spineTexture, woodTexture } from "./textures";

const damp = (c: number, t: number, s: number, dt: number) => c + (t - c) * (1 - Math.exp(-s * dt));

function seeded(i: number) {
  const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return x - Math.floor(x);
}

/* ------------------------------------------------------------------ */
/* A proper hardcover: two boards, a spine, and a recessed page block. */
/* Spine faces +z. Origin is the centre of the book.                   */
/* ------------------------------------------------------------------ */

interface BookProps {
  w: number;
  h: number;
  d: number;
  color: string;
  spine?: THREE.Texture;
  cover?: THREE.Texture;
  openRef?: { current: number };
}

const BOARD = 0.007;

export function Book({ w, h, d, color, spine, cover, openRef }: BookProps) {
  const hinge = useRef<THREE.Group>(null);
  const pages = useMemo(() => pageEdgeTexture(), []);
  useFrame(() => {
    if (hinge.current && openRef) hinge.current.rotation.y = -openRef.current * 2.5;
  });
  const boardMat = <meshStandardMaterial color={color} roughness={0.62} metalness={0.02} />;
  return (
    <group>
      {/* back board */}
      <RoundedBox args={[BOARD, h, d]} radius={0.002} smoothness={2} position={[-w / 2 + BOARD / 2, 0, 0]} castShadow receiveShadow>
        {boardMat}
      </RoundedBox>
      {/* page block */}
      <mesh position={[0, 0, -0.003]} castShadow>
        <boxGeometry args={[w - BOARD * 2 - 0.002, h - 0.014, d - BOARD - 0.008]} />
        <meshStandardMaterial map={pages} color="#f4ecdc" roughness={0.95} />
      </mesh>
      {/* spine */}
      <RoundedBox args={[w, h, BOARD * 1.4]} radius={0.003} smoothness={2} position={[0, 0, d / 2 - BOARD * 0.7]} castShadow>
        {boardMat}
      </RoundedBox>
      {spine && (
        <mesh position={[0, 0, d / 2 + 0.0008]}>
          <planeGeometry args={[w * 0.98, h * 0.985]} />
          <meshStandardMaterial map={spine} roughness={0.55} metalness={0.05} />
        </mesh>
      )}
      {/* front board on a hinge at the spine */}
      <group ref={hinge} position={[w / 2 - BOARD / 2, 0, d / 2 - BOARD]}>
        <RoundedBox args={[BOARD, h, d - BOARD]} radius={0.002} smoothness={2} position={[0, 0, -(d - BOARD) / 2]} castShadow>
          {boardMat}
        </RoundedBox>
        {cover && (
          <mesh position={[BOARD / 2 + 0.0008, 0, -(d - BOARD) / 2]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[(d - BOARD) * 0.97, h * 0.97]} />
            <meshStandardMaterial map={cover} roughness={0.55} />
          </mesh>
        )}
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* One project book: hover to peek, click to pull out and open.        */
/* ------------------------------------------------------------------ */

interface ProjectBookProps {
  index: number;
  project: ProjectInterface;
  x: number;
  baseY: number;
  w: number;
  h: number;
  lean: number;
  revealed: boolean;
  isOpen: boolean;
  fontsReady: boolean;
  onOpen: (i: number) => void;
}

const D = 0.3;

function ProjectBook({ index, project, x, baseY, w, h, lean, revealed, isOpen, fontsReady, onOpen }: ProjectBookProps) {
  const group = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const hover = useRef(0);
  const fly = useRef(0);
  const open = useRef(0);
  const drop = useRef(0);
  const revealStart = useRef(-1);
  const palette = BOOK_COLORS[index % BOOK_COLORS.length];
  const number = String(index + 1).padStart(2, "0");

  const spine = useMemo(
    () =>
      fontsReady
        ? spineTexture({ key: `p${index}`, color: palette.cover, ink: palette.ink, number, title: project.title, subtitle: project.tags?.[0] })
        : undefined,
    [fontsReady, index, palette, number, project]
  );
  const cover = useMemo(
    () => (fontsReady ? coverTexture({ key: `p${index}`, color: palette.cover, ink: palette.ink, number, title: project.title }) : undefined),
    [fontsReady, index, palette, number, project]
  );

  // Scratch objects for the fly-to-camera maths.
  const tmp = useMemo(
    () => ({
      home: new THREE.Vector3(),
      homeQ: new THREE.Quaternion(),
      target: new THREE.Vector3(),
      targetQ: new THREE.Quaternion(),
      dir: new THREE.Vector3(),
      parentQ: new THREE.Quaternion(),
      pre: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2),
      lean: new THREE.Quaternion(),
      zAxis: new THREE.Vector3(0, 0, 1),
      look: new THREE.Object3D(),
    }),
    []
  );

  useFrame((state, dt) => {
    const g = group.current;
    if (!g || !g.parent) return;

    // Books drop onto the shelf one by one the first time the shelf appears.
    if (revealed && revealStart.current < 0) revealStart.current = state.clock.elapsedTime;
    const since = state.clock.elapsedTime - revealStart.current - index * 0.07;
    drop.current = revealed && since > 0 ? damp(drop.current, 1, 7, dt) : revealed ? drop.current : 0;

    hover.current = damp(hover.current, hovered && !isOpen ? 1 : 0, 10, dt);
    fly.current = damp(fly.current, isOpen ? 1 : 0, isOpen ? 4.5 : 6, dt);
    const openTarget = isOpen && fly.current > 0.85 ? 1 : 0;
    open.current = damp(open.current, openTarget, 5, dt);

    // Resting pose on the shelf (+ hover lift).
    tmp.home.set(x, baseY + h / 2 + hover.current * 0.035 + (1 - drop.current) * 0.5, hover.current * 0.07);
    tmp.lean.setFromAxisAngle(tmp.zAxis, lean * (1 - hover.current));
    tmp.homeQ.copy(tmp.lean);

    // Reading pose: hovering in front of the camera, cover facing you.
    tmp.target.copy(READ_CAM.pos).addScaledVector(READ_CAM.dir, 0.95);
    tmp.target.y -= 0.02;
    // Object-style lookAt: make +z face the camera, then turn so the cover (+x) faces it.
    tmp.look.position.copy(tmp.target);
    tmp.look.lookAt(READ_CAM.pos);
    g.parent.worldToLocal(tmp.target);
    g.parent.getWorldQuaternion(tmp.parentQ);
    tmp.targetQ.copy(tmp.parentQ).invert().multiply(tmp.look.quaternion).multiply(tmp.pre);

    const f = fly.current;
    const arc = Math.sin(f * Math.PI) * 0.12; // a little upward arc on the way out
    g.position.lerpVectors(tmp.home, tmp.target, f);
    g.position.y += arc;
    g.quaternion.slerpQuaternions(tmp.homeQ, tmp.targetQ, f);
    g.scale.setScalar(Math.max(0.001, drop.current) * (1 + f * 0.1));
  });

  useEffect(() => {
    if (isOpen) setHovered(false);
  }, [isOpen]);

  const over = (e: ThreeEvent<PointerEvent>) => {
    if (!revealed) return;
    e.stopPropagation();
    setHovered(true);
    setSceneCursor({ kind: "book", color: palette.cover });
  };
  const out = () => {
    setHovered(false);
    setSceneCursor(null);
  };
  const click = (e: ThreeEvent<MouseEvent>) => {
    if (!revealed) return;
    e.stopPropagation();
    onOpen(index);
  };

  return (
    <group ref={group} onPointerOver={over} onPointerOut={out} onClick={click}>
      <Book w={w} h={h} d={D} color={palette.cover} spine={spine} cover={cover} openRef={open} />
      {hovered && !isOpen && (
        <Html position={[0, h / 2 + 0.06, 0.1]} center zIndexRange={[40, 0]} style={{ pointerEvents: "none" }}>
          <div className="w-56 -translate-y-1/2 overflow-hidden rounded-2xl border border-white/10 bg-[#1b1428]/95 text-white shadow-2xl backdrop-blur-md">
            {project.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={project.image} alt="" className="h-28 w-full object-cover" />
            ) : (
              <div className="h-16 w-full" style={{ background: `linear-gradient(135deg, ${palette.cover}, #2a2140)` }} />
            )}
            <div className="p-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: palette.cover }}>
                Book {number}
              </p>
              <p className="mt-1 text-sm font-semibold leading-snug">{project.title}</p>
              <p className="mt-1 text-[11px] opacity-60">Click to pull it out</p>
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Decorative props                                                    */
/* ------------------------------------------------------------------ */

const LEATHER = ["#4b2e3f", "#2f3557", "#5a3a2a", "#3d2b52", "#2e4a42", "#6b4a3a", "#1f2a44"];

/**
 * Background books are one box each with shared materials (spine colour on the
 * front, page colour on top). Full Book models for ~80 props meant hundreds of
 * rounded-box geometries and shadow casters, which made the first load stutter.
 */
const decoBox = new THREE.BoxGeometry(1, 1, 1);
const decoMats = new Map<string, THREE.Material[]>();
function decoMaterials(color: string) {
  let m = decoMats.get(color);
  if (!m) {
    const leather = new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.02 });
    const pages = new THREE.MeshStandardMaterial({ color: "#d9ccb2", roughness: 0.95 });
    // +x, -x, +y (top), -y, +z (spine), -z
    m = [leather, leather, pages, pages, leather, leather];
    decoMats.set(color, m);
  }
  return m;
}
const giltPlane = new THREE.PlaneGeometry(1, 1);
const giltMat = new THREE.MeshStandardMaterial({ color: "#c9a45c", metalness: 0.8, roughness: 0.35 });
function DecoBook({ w, h, d, color }: { w: number; h: number; d: number; color: string }) {
  return <mesh geometry={decoBox} material={decoMaterials(color)} scale={[w, h, d]} />;
}

function DecoRow({ y, from, to, seed, maxH }: { y: number; from: number; to: number; seed: number; maxH: number }) {
  const books = useMemo(() => {
    const out: { x: number; w: number; h: number; c: string; lean: number }[] = [];
    let x = from;
    let n = seed;
    while (x < to) {
      const w = 0.045 + seeded(n) * 0.04;
      const h = maxH * (0.7 + seeded(n + 3) * 0.28);
      if (x + w > to) break;
      out.push({ x: x + w / 2, w, h, c: LEATHER[n % LEATHER.length], lean: 0 });
      x += w + 0.003;
      n++;
    }
    if (out.length > 2 && seeded(seed + 99) > 0.3) out[out.length - 1].lean = 0.16;
    return out;
  }, [from, to, seed, maxH]);
  return (
    <>
      {books.map((b, i) => (
        <group key={i} position={[b.x + (b.lean ? 0.03 : 0), y + b.h / 2, 0]} rotation={[0, 0, -b.lean]}>
          <DecoBook w={b.w} h={b.h} d={0.26} color={b.c} />
          {/* gilt bands on old leather spines */}
          {[0.38, 0.33, -0.36].map((t, j) => (
            <mesh key={j} position={[0, b.h * t, 0.1305]} geometry={giltPlane} material={giltMat} scale={[b.w * 0.9, 0.006, 1]} />
          ))}
        </group>
      ))}
    </>
  );
}

function BookStack({ position, count, seed }: { position: [number, number, number]; count: number; seed: number }) {
  let y = 0;
  return (
    <group position={position}>
      {Array.from({ length: count }).map((_, i) => {
        const h = 0.035 + seeded(seed + i) * 0.02;
        const w = 0.24 + seeded(seed + i + 7) * 0.06;
        const el = (
          <group key={i} position={[0, y + h / 2, 0]} rotation={[0, (seeded(seed + i + 3) - 0.5) * 0.3, Math.PI / 2]}>
            <DecoBook w={h} h={w} d={0.18} color={LEATHER[(seed + i) % LEATHER.length]} />
          </group>
        );
        y += h;
        return el;
      })}
    </group>
  );
}

function Trophy({ position }: { position: [number, number, number] }) {
  const pts = useMemo(
    () =>
      [
        [0.0, 0],
        [0.05, 0],
        [0.05, 0.012],
        [0.02, 0.02],
        [0.012, 0.06],
        [0.012, 0.08],
        [0.03, 0.09],
        [0.05, 0.12],
        [0.055, 0.16],
        [0.0, 0.16],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
    []
  );
  return (
    <group position={position}>
      <mesh castShadow>
        <latheGeometry args={[pts, 40]} />
        <meshStandardMaterial color="#e8b84a" metalness={1} roughness={0.22} envMapIntensity={1.5} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.058, 0.125, 0]} rotation={[0, 0, s * 0.2]}>
          <torusGeometry args={[0.02, 0.005, 8, 20, Math.PI]} />
          <meshStandardMaterial color="#e8b84a" metalness={1} roughness={0.22} />
        </mesh>
      ))}
    </group>
  );
}

function Globe({ position }: { position: [number, number, number] }) {
  const ball = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (ball.current) ball.current.rotation.y += dt * 0.3;
  });
  return (
    <group position={position}>
      <mesh position={[0, 0.01, 0]}>
        <cylinderGeometry args={[0.05, 0.06, 0.02, 32]} />
        <meshStandardMaterial color="#3b2a1e" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.07, 0]}>
        <cylinderGeometry args={[0.006, 0.006, 0.1, 8]} />
        <meshStandardMaterial color="#c9a45c" metalness={0.9} roughness={0.3} />
      </mesh>
      <group position={[0, 0.15, 0]} rotation={[0, 0, 0.41]}>
        <mesh ref={ball} castShadow>
          <icosahedronGeometry args={[0.08, 4]} />
          <meshStandardMaterial color="#6fa8dc" roughness={0.45} flatShading />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.092, 0.004, 8, 48]} />
          <meshStandardMaterial color="#c9a45c" metalness={0.9} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}

function Vase({ position }: { position: [number, number, number] }) {
  const pts = useMemo(
    () =>
      [
        [0, 0],
        [0.05, 0],
        [0.07, 0.05],
        [0.06, 0.13],
        [0.025, 0.2],
        [0.03, 0.23],
        [0.0, 0.23],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
    []
  );
  return (
    <group position={position}>
      <mesh castShadow>
        <latheGeometry args={[pts, 40]} />
        <meshPhysicalMaterial color="#2f3b5c" roughness={0.25} clearcoat={1} clearcoatRoughness={0.15} />
      </mesh>
      {[-0.4, 0, 0.35].map((r, i) => (
        <mesh key={i} position={[Math.sin(r) * 0.06, 0.32, 0]} rotation={[0, 0, -r]}>
          <cylinderGeometry args={[0.002, 0.003, 0.22, 6]} />
          <meshStandardMaterial color="#6b4f2a" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* The bookshelf itself                                                */
/* ------------------------------------------------------------------ */

const WIDTH = 1.9;
const HEIGHT = 2.35;
const DEPTH = 0.42;
const SHELVES = [0.1, 0.56, 1.02, 1.64, 2.27];

/**
 * The warm LED under the project shelf. Lives outside Bookshelf and is mounted from
 * the very first frame: adding a light later forces every material in the scene to
 * recompile its shader, which was a big part of the load-time stutter.
 */
export function ShelfLight({ revealed }: { revealed: boolean }) {
  return (
    <spotLight
      position={[0, SHELVES[3] - 0.03, DEPTH / 2]}
      angle={1.1}
      penumbra={0.9}
      intensity={revealed ? 7 : 0}
      distance={1.4}
      decay={1.5}
      color="#ffcf9a"
      target-position={[0, SHELVES[2], 0]}
    />
  );
}

export default function Bookshelf({
  projects,
  revealed,
  openIndex,
  fontsReady,
  onOpen,
  dark = true,
}: {
  dark?: boolean;
  projects: ProjectInterface[];
  revealed: boolean;
  openIndex: number | null;
  fontsReady: boolean;
  onOpen: (i: number) => void;
}) {
  // walnut at night, warmer oak in the morning room
  const wood = useMemo(() => woodTexture(dark ? "#5b3a26" : "#9a6a44", 3, [1, 2]), [dark]);
  const woodDark = useMemo(() => woodTexture(dark ? "#3a2418" : "#7a5233", 5, [2, 2]), [dark]);
  // Thin edges get a plain colour: squeezing the whole grain texture into a 3cm edge
  // made it shimmer and "blink" as the camera moved.
  const mats = useMemo(() => {
    const grain = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.5 });
    const edge = new THREE.MeshStandardMaterial({ color: dark ? "#4a2f1f" : "#835a39", roughness: 0.55 });
    return { board: [edge, edge, grain, grain, edge, edge], side: [grain, grain, edge, edge, edge, edge], lip: edge };
  }, [wood, dark]);
  useEffect(() => () => [mats.board[0], mats.board[2]].forEach((m) => m.dispose()), [mats]);

  // Lay project books along the eye-level shelf.
  const layout = useMemo(() => {
    const inner = WIDTH - 0.12;
    const out: { x: number; w: number; h: number; lean: number }[] = [];
    let x = -inner / 2 + 0.02;
    // Every project gets a book. Once the shelf is full, all the books slim down a little to make room.
    const natural = projects.map((_, i) => 0.075 + seeded(i + 21) * 0.03);
    const room = inner - 0.04 - projects.length * 0.006;
    const squeeze = Math.min(1, room / Math.max(0.001, natural.reduce((a, b) => a + b, 0)));
    projects.forEach((_, i) => {
      const w = natural[i] * squeeze;
      const h = 0.44 + seeded(i + 41) * 0.1;
      out.push({ x: x + w / 2, w, h, lean: 0 });
      x += w + 0.006;
    });
    if (out.length && x < inner / 2 - 0.15) {
      const last = out[out.length - 1];
      last.lean = -0.14;
      last.x += 0.035;
    }
    return { books: out, end: x };
  }, [projects]);

  const shelfTop = (i: number) => SHELVES[i] + 0.015;

  return (
    <group>
      {/* carcass */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[(s * WIDTH) / 2, HEIGHT / 2, 0]} material={mats.side} castShadow receiveShadow>
          <boxGeometry args={[0.05, HEIGHT, DEPTH]} />
        </mesh>
      ))}
      {/* no shadows on the back panel: the moon grazes it and leaves flickering stripes (shadow acne) */}
      <mesh position={[0, HEIGHT / 2, -DEPTH / 2 + 0.01]}>
        <boxGeometry args={[WIDTH, HEIGHT, 0.02]} />
        <meshStandardMaterial map={woodDark} roughness={0.7} />
      </mesh>
      {SHELVES.map((y, i) => (
        <mesh key={i} position={[0, y, 0.005]} material={mats.board} castShadow receiveShadow>
          <boxGeometry args={[WIDTH - 0.051, 0.03, DEPTH - 0.012]} />
        </mesh>
      ))}
      {/* crown + plinth */}
      <RoundedBox args={[WIDTH + 0.12, 0.07, DEPTH + 0.08]} radius={0.01} position={[0, HEIGHT + 0.03, 0.02]} castShadow>
        <meshStandardMaterial map={wood} roughness={0.5} />
      </RoundedBox>
      <mesh position={[0, 0.04, 0.02]}>
        <boxGeometry args={[WIDTH + 0.04, 0.08, DEPTH]} />
        <meshStandardMaterial map={woodDark} roughness={0.6} />
      </mesh>

      {/* warm LED strip under the project shelf */}
      <mesh position={[0, SHELVES[3] - 0.017, DEPTH / 2 - 0.05]}>
        <boxGeometry args={[WIDTH - 0.12, 0.004, 0.008]} />
        <meshBasicMaterial color={[1.3, 0.95, 0.55]} toneMapped={false} />
      </mesh>
      {/* front lip hides the strip from eye level */}
      <mesh position={[0, SHELVES[3] - 0.012, DEPTH / 2 + 0.002]} material={mats.lip}>
        <boxGeometry args={[WIDTH - 0.06, 0.03, 0.012]} />
      </mesh>
      {/* its LED light is ShelfLight, mounted with the room from the first frame */}

      {/* eye-level shelf: the projects */}
      <group position={[0, 0, 0.03]}>
        {projects.map((p, i) => {
          const b = layout.books[i];
          return (
            <ProjectBook
              key={`${p.title}-${i}`}
              index={i}
              project={p}
              x={b.x}
              baseY={shelfTop(2)}
              w={b.w}
              h={b.h}
              lean={b.lean}
              revealed={revealed}
              isOpen={openIndex === i}
              fontsReady={fontsReady}
              onOpen={onOpen}
            />
          );
        })}
        {layout.end < WIDTH / 2 - 0.3 && <BookStack position={[WIDTH / 2 - 0.22, shelfTop(2), 0]} count={3} seed={4} />}
      </group>

      {/* other shelves: old leather books and keepsakes */}
      <DecoRow y={shelfTop(0)} from={-0.9} to={0.2} seed={1} maxH={0.4} />
      <BookStack position={[0.55, shelfTop(0), 0]} count={6} seed={9} />
      <DecoRow y={shelfTop(1)} from={-0.88} to={0.5} seed={20} maxH={0.4} />
      <Globe position={[0.72, shelfTop(1), 0]} />
      <DecoRow y={shelfTop(3)} from={-0.3} to={0.88} seed={40} maxH={0.55} />
      <Trophy position={[-0.68, shelfTop(3), 0]} />
      <BookStack position={[-0.42, shelfTop(3), 0]} count={3} seed={30} />
      <Vase position={[0.6, HEIGHT + 0.065, 0]} />
    </group>
  );
}
