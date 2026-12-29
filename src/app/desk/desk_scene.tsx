"use client";

/* eslint-disable react-hooks/immutability -- react-three-fiber mutates three.js objects (camera, uniforms, textures) every frame by design. */

import { memo, Suspense, useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor, Sparkles } from "@react-three/drei";
import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { CHAPTERS, REVEAL_AT, type ObjectId } from "./chapters";
import Interactive from "./interactive";
import { setSceneCursor } from "./cursor";
import Bookshelf, { ShelfLight } from "./bookshelf";
import { shake, StarJar } from "./star_jar";
import { Outdoors, SKY_CAM, SkillSky, skyView } from "./sky";
import type { PortfolioData } from "./use_portfolio_data";
import {
  Chair,
  Corkboard,
  Desk,
  DESK_TOP,
  FairyLights,
  FloorPlant,
  GalaxyWindow,
  Lamp,
  Laptop,
  Mug,
  PALETTES,
  MailHint,
  PaperPlane,
  PhotoFrame,
  photoLoads,
  PlanetMobile,
  Room,
  Rug,
  WALL_Z,
  WallClock,
} from "./room_objects";

if (typeof window !== "undefined") RectAreaLightUniformsLib.init();

export const JAR_POS: [number, number, number] = [1.18, DESK_TOP, -2.18];

export interface DeskSceneProps {
  /** Scroll position measured in chapters (0 = first chapter, 1.5 = halfway between 2nd and 3rd). */
  progress: MutableRefObject<number>;
  revealed: number;
  chapter: number;
  dark: boolean;
  lampOn: boolean;
  wish: number;
  planeFlights: number;
  jarOpen: boolean;
  /** Which skill category the star-trail sky shows. */
  skyCat: number;
  /** Skill highlighted from the legend. */
  skyFocus: string | null;
  openBook: number | null;
  fontsReady: boolean;
  data: PortfolioData;
  onSelect: (id: ObjectId) => void;
  onOpenBook: (i: number) => void;
  /** Stop rendering while a full-screen overlay covers the room. */
  paused: boolean;
  /** Called once the room has drawn its first few frames, so the loading veil can lift. */
  onReady?: () => void;
}

const smooth = (t: number) => t * t * (3 - 2 * t);

function CameraRig({ progress }: { progress: MutableRefObject<number> }) {
  const { camera } = useThree();
  const look = useRef(new THREE.Vector3(...CHAPTERS[0].target));
  const v = useMemo(() => ({ pos: new THREE.Vector3(), tgt: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3() }), []);

  useFrame((state, dt) => {
    const last = CHAPTERS.length - 1;
    const p = Math.min(Math.max(progress.current, 0), last);
    const i = Math.min(Math.floor(p), last - 1);
    const f = smooth(p - i);
    const A = CHAPTERS[i];
    const B = CHAPTERS[i + 1];

    v.pos.lerpVectors(v.a.set(...A.camera), v.b.set(...B.camera), f);
    v.tgt.lerpVectors(v.a.set(...A.target), v.b.set(...B.target), f);
    // Pull back a little mid-transition so moves feel like a dolly, not a cut.
    v.pos.z += Math.sin(f * Math.PI) * 0.35;
    v.pos.y += Math.sin(f * Math.PI) * 0.12;

    // Following the skill stars out of the window: glide through the opening,
    // keep looking at the window first, then tilt up to the sky.
    const sv = skyView.current;
    if (sv > 0.001) {
      const sp = smooth(Math.min(1, sv));
      const st = smooth(Math.min(1, Math.max(0, (sv - 0.25) / 0.75)));
      v.pos.lerp(v.a.set(...SKY_CAM.pos), sp);
      v.tgt.lerp(v.b.set(0.4, 1.85, -6), Math.min(1, sp * 1.6) * (1 - st)).lerp(v.a.set(...SKY_CAM.target), st);
    }

    // Parallax under the mouse + any shake from the jar popping.
    v.pos.x += state.pointer.x * 0.08;
    v.pos.y += state.pointer.y * 0.04;
    shake.current = Math.max(0, shake.current - dt * 2.2);
    const s = shake.current * shake.current * 0.03;
    const t = state.clock.elapsedTime;
    v.pos.x += Math.sin(t * 47) * s;
    v.pos.y += Math.cos(t * 39) * s;

    const k = 1 - Math.exp(-dt * 3.2);
    camera.position.lerp(v.pos, k);
    look.current.lerp(v.tgt, k);
    camera.lookAt(look.current);
  });
  return null;
}

function Lighting({ revealed, dark, dim }: { revealed: number; dark: boolean; dim: boolean }) {
  const ambient = useRef<THREE.AmbientLight>(null);
  const moon = useRef<THREE.DirectionalLight>(null);
  const share = revealed / (CHAPTERS.length - 1);
  const moonTarget = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0.2, 0, -0.8);
    return o;
  }, []);

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-dt * 1.5);
    // "dim" = planetarium mode while the skill stars are out
    const base = (dark ? 0.08 + share * 0.22 : 0.42 + share * 0.15) * (dim ? 0.3 : 1);
    if (ambient.current) ambient.current.intensity += (base - ambient.current.intensity) * k;
    if (moon.current) moon.current.intensity += ((dark ? 0.9 + share * 0.6 : 4.2) * (dim ? 0.25 : 1) - moon.current.intensity) * k;
  });

  // Kept as one element: drei re-renders the whole reflection cube whenever these children
  // change identity, which used to happen on every scroll step.
  const reflections = useMemo(
    () => (
      <Environment resolution={256} frames={1} environmentIntensity={dark ? 0.35 : 0.8}>
        <Lightformer form="rect" intensity={dark ? 1.5 : 3} color={dark ? "#8fa0ff" : "#ffffff"} position={[0.4, 2, -2.8]} scale={[1.6, 1.4, 1]} />
        <Lightformer form="ring" intensity={4} color="#ffc98a" position={[-0.4, 1.5, -2]} scale={0.6} />
        <Lightformer form="rect" intensity={1} color={dark ? "#c4b5fd" : "#ffe2c4"} position={[3, 2, 2]} scale={[3, 2, 1]} target={[0, 1, -2]} />
        <Lightformer form="rect" intensity={0.6} color="#f2b880" position={[-3, 1, 1]} scale={[2, 2, 1]} target={[0, 1, -2]} />
      </Environment>
    ),
    [dark]
  );

  return (
    <>
      <ambientLight ref={ambient} intensity={0.05} color={dark ? "#9d8cff" : "#ffeedd"} />
      <primitive object={moonTarget} />
      <directionalLight
        ref={moon}
        // night: moonlight from the room side. morning: the sun outside, so it only gets in through the window
        position={dark ? [0.5, 3.6, 1.8] : [-1.4, 4.6, -8]}
        target={moonTarget}
        color={dark ? "#9fb0ff" : "#ffd29a"}
        intensity={0}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0008}
        shadow-normalBias={0.035}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-2}
        shadow-camera-near={0.5}
        shadow-camera-far={16}
      />
      {/* morning only: soft warm bounce light from the room so the walls aren't flat */}
      {!dark && <directionalLight position={[2, 3, 4]} intensity={0.55} color="#ffe9d2" />}
      {!dark && <hemisphereLight args={["#dbe9ff", "#c48d5c", 0.35]} />}
      {/* soft reflections for metal, glass and lacquer */}
      {reflections}
    </>
  );
}

// memo: the composer rebuilds all of its passes on every re-render, so only let it when these two change.
const Effects = memo(function Effects({ high, dark }: { high: boolean; dark: boolean }) {
  // daylight scenes are bright everywhere, so bloom and vignette are toned down or the room looks hazy
  const bloom = dark ? { luminanceThreshold: 0.95, intensity: 0.9 } : { luminanceThreshold: 1.1, intensity: 0.35 };
  const vig = dark ? 0.55 : 0.28;
  // Two fixed composers rather than conditional children, which the composer dislikes.
  if (high)
    return (
      <EffectComposer multisampling={0} enableNormalPass={false}>
        <N8AO aoRadius={0.35} intensity={2.2} distanceFalloff={0.6} quality="performance" halfRes />
        <Bloom mipmapBlur luminanceThreshold={bloom.luminanceThreshold} luminanceSmoothing={0.2} intensity={bloom.intensity} radius={0.75} />
        <ToneMapping mode={ToneMappingMode.AGX} />
        <Vignette offset={0.25} darkness={vig} />
        <SMAA />
      </EffectComposer>
    );
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom mipmapBlur luminanceThreshold={bloom.luminanceThreshold} luminanceSmoothing={0.2} intensity={bloom.intensity} radius={0.75} />
      <ToneMapping mode={ToneMappingMode.AGX} />
      <Vignette offset={0.25} darkness={vig} />
      <SMAA />
    </EffectComposer>
  );
});

/**
 * Morning sunbeam: a soft shaft of light from the window down across the desk,
 * with a little dust drifting in it. Light mode only.
 */
const BEAM_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const BEAM_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uAlpha;
  void main() {
    // uv.y: 1 at the window, 0 at the far end. uv.x wraps round the shaft.
    float along = smoothstep(0.0, 0.55, vUv.y) * (1.0 - smoothstep(0.9, 1.0, vUv.y));
    float side = sin(vUv.x * 3.14159 * 4.0);
    float a = along * (0.55 + 0.45 * side * side) * uAlpha;
    gl_FragColor = vec4(vec3(1.0, 0.86, 0.62) * a, a);
  }
`;
function SunBeam() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: BEAM_VERT,
        fragmentShader: BEAM_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: { uAlpha: { value: 0.11 } },
      }),
    []
  );
  // from the window glass towards where the sun patch lands in front of the desk
  const { pos, quat, len } = useMemo(() => {
    const a = new THREE.Vector3(0.4, 1.85, WALL_Z + 0.05);
    const dir = new THREE.Vector3(0.2, 0, -0.8).sub(new THREE.Vector3(-1.4, 4.6, -8)).normalize();
    const len = 3.2;
    const mid = a.clone().addScaledVector(dir, len / 2);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
    return { pos: mid, quat: q, len };
  }, []);
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <group>
      <mesh position={pos} quaternion={quat} material={mat} renderOrder={3}>
        <cylinderGeometry args={[0.62, 0.95, len, 4, 1, true, Math.PI / 4]} />
      </mesh>
      <Sparkles count={45} scale={[1.2, 1.6, 1.6]} position={[0.45, 1.3, -2.3]} size={1.6} speed={0.15} opacity={0.55} color="#fff1d6" noise={0.6} />
    </group>
  );
}

const pause = (ms = 0) => new Promise<void>((r) => setTimeout(r, ms));

/** Every texture a material will need, including the ones held in custom shader uniforms. */
function texturesOf(scene: THREE.Scene) {
  const found = new Set<THREE.Texture>();
  const add = (v: unknown) => {
    const t = v as THREE.Texture | null;
    // render targets (the reflection cube) live on the GPU already
    if (t && t.isTexture && !(t as THREE.Texture & { isRenderTargetTexture?: boolean }).isRenderTargetTexture && t.image) found.add(t);
  };
  scene.traverse((o) => {
    const m = (o as THREE.Mesh).material;
    if (!m) return;
    for (const mat of Array.isArray(m) ? m : [m]) {
      Object.values(mat).forEach(add);
      const u = (mat as THREE.ShaderMaterial).uniforms;
      if (u) Object.values(u).forEach((x) => add(x?.value));
    }
  });
  return found;
}

/**
 * Gets the whole room onto the graphics card while the splash is still up, so nothing
 * is left to stutter once it lifts or the first time you scroll somewhere new:
 * 1. compile every shader in the background, 2. upload textures one at a time,
 * 3. draw everything once off-screen, including what the first view can't see.
 * Nothing is drawn to the page meanwhile (the splash covers it anyway).
 */
function Warmup({ go, onDone }: { go: boolean; onDone: () => void }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  // A positive priority takes drawing over from react-three-fiber; doing nothing skips it.
  useFrame(() => {}, 1);

  useEffect(() => {
    if (!go) return;
    let alive = true;
    // Same kind of target the effects draw into. Shaders compiled for the page itself are a
    // different variant and would all be compiled a second time on the first real frame.
    const target = new THREE.WebGLRenderTarget(64, 36, { type: THREE.HalfFloatType });
    const into = <T,>(fn: () => T) => {
      const before = gl.getRenderTarget();
      gl.setRenderTarget(target);
      try {
        return fn();
      } finally {
        gl.setRenderTarget(before);
      }
    };
    (async () => {
      for (let i = 0; alive && photoLoads.pending > 0 && i < 40; i++) await pause(50);
      await pause(32); // let the last photo reach the board
      if (!alive) return;
      await into(() => gl.compileAsync(scene, camera));
      for (const t of texturesOf(scene)) {
        if (!alive) return;
        gl.initTexture(t);
        await pause();
      }
      if (!alive) return;
      const culled: THREE.Object3D[] = [];
      const hidden: THREE.Object3D[] = [];
      scene.traverse((o) => {
        if (o.frustumCulled) culled.push(o);
        if (!o.visible) hidden.push(o);
      });
      culled.forEach((o) => (o.frustumCulled = false));
      hidden.forEach((o) => (o.visible = true));
      try {
        into(() => gl.render(scene, camera));
      } finally {
        culled.forEach((o) => (o.frustumCulled = true));
        hidden.forEach((o) => (o.visible = false));
      }
    })()
      .catch((err) => console.warn("Room warm-up skipped:", err))
      .finally(() => {
        target.dispose();
        if (alive) onDone();
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, when the room is complete
  }, [go, gl, scene, camera]);
  return null;
}

/** Lifts the splash once real frames are coming through steadily (or after 1.5 s on slow machines). */
function Steady({ onReady }: { onReady: () => void }) {
  const s = useRef({ frames: 0, calm: 0, time: 0, done: false });
  useFrame((_, dt) => {
    const c = s.current;
    if (c.done) return;
    c.frames++;
    c.time += dt;
    c.calm = dt < 0.04 ? c.calm + 1 : 0;
    if ((c.frames > 6 && c.calm >= 4) || (c.frames > 3 && c.time > 1.5)) {
      c.done = true;
      onReady();
    }
  });
  return null;
}

/** Tells the scene that everything beside it has mounted (nothing is still loading its image). */
function Mounted({ onMounted }: { onMounted: () => void }) {
  useEffect(() => onMounted(), [onMounted]);
  return null;
}

/** Mounts the room in steps, a frame apart, so building it is never one long freeze. */
function Stager({ onStage }: { onStage: (n: number) => void }) {
  const stage = useRef(0);
  useFrame(() => {
    if (stage.current < LAST_STAGE) onStage(++stage.current);
  });
  return null;
}
const LAST_STAGE = 4;

export default function DeskScene({
  progress,
  revealed,
  chapter,
  dark,
  lampOn,
  wish,
  planeFlights,
  jarOpen,
  skyCat,
  skyFocus,
  openBook,
  fontsReady,
  data,
  onSelect,
  onOpenBook,
  paused,
  onReady,
}: DeskSceneProps) {
  const p = dark ? PALETTES.dark : PALETTES.light;
  // Sharp enough on most screens without rendering 2-4x the pixels on high-DPI laptops.
  const [maxDpr] = useState(() => (typeof window === "undefined" ? 1.25 : Math.min(window.devicePixelRatio || 1, 1.25)));
  const [dpr, setDpr] = useState(maxDpr);
  // Ambient occlusion is the priciest pass, so it is opt-in with ?hq.
  const [high] = useState(() => typeof window !== "undefined" && window.location.search.includes("hq"));
  const [stage, setStage] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [waited, setWaited] = useState(false);
  const [warm, setWarm] = useState(false);
  const [ready, setReady] = useState(false);
  const declines = useRef(0);
  const markMounted = useCallback(() => setMounted(true), []);
  // Don't hold the splash for a slow connection: after 4 s, books and notes may arrive later.
  useEffect(() => {
    const t = window.setTimeout(() => setWaited(true), 4000);
    return () => window.clearTimeout(t);
  }, []);
  const complete = mounted && ((data.loaded && fontsReady) || waited);
  const focusedObject = CHAPTERS[chapter]?.object;
  const shown = (id: ObjectId) => revealed >= REVEAL_AT[id];
  const common = (id: ObjectId) => ({ id, revealed: shown(id), focused: focusedObject === id, onSelect });

  return (
    <Canvas
      // While an overlay covers the room, keep animating (toggling frameloop would reset the clock)
      // but render far fewer pixels.
      dpr={paused ? 0.4 : dpr}
      shadows
      camera={{ fov: 42, near: 0.05, far: 40, position: CHAPTERS[0].camera }}
      gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
      onPointerMissed={() => setSceneCursor(null)}
    >
      {/* Starts after the splash (loading frames say nothing about speed). Each change of resolution
          costs a hitch, so a machine that has struggled twice stays on the lighter setting. */}
      {ready && (
        <PerformanceMonitor
          onDecline={() => {
            declines.current++;
            setDpr(Math.min(maxDpr, 0.85));
          }}
          onIncline={() => declines.current < 2 && setDpr(maxDpr)}
        />
      )}
      <color attach="background" args={[p.bg]} />
      <fog attach="fog" args={[p.bg, 7, 16]} />
      <CameraRig progress={progress} />
      {stage < LAST_STAGE && <Stager onStage={setStage} />}
      <Lighting revealed={revealed} dark={dark} dim={jarOpen} />

      <Suspense fallback={null}>
        <Room p={p} />
        <Rug p={p} />
        <Desk p={p} />
        {stage >= 1 && (
          <>
            <Chair p={p} />
            <FairyLights dark={dark} />
            <PlanetMobile />
            <WallClock />
          </>
        )}

        <Interactive {...common("window")} position={[0.4, 1.85, WALL_Z + 0.02]} glowAt={[0, 0, 0.5]} tilt={false}>
          <GalaxyWindow p={p} dark={dark} brightness={Math.min(1, 0.4 + revealed * 0.12)} wish={wish} open={jarOpen} />
        </Interactive>

        <Interactive {...common("lamp")} position={[-0.45, DESK_TOP, -2.72]} glowAt={[0.25, 0.4, 0.2]}>
          <Lamp on={(dark ? lampOn : !lampOn) && !jarOpen} />
        </Interactive>

        <Interactive {...common("laptop")} position={[0.3, DESK_TOP, -2.45]} glowAt={[0, 0.3, 0.2]}>
          <Laptop />
        </Interactive>

        <group position={[0.88, DESK_TOP, -2.12]}>
          <Mug />
        </group>

        <Interactive {...common("frame")} position={[1.28, DESK_TOP, -2.68]} rotation={[0, -0.35, 0]} glowAt={[0, 0.25, 0.25]}>
          <PhotoFrame />
        </Interactive>

        <Interactive {...common("jar")} position={JAR_POS} glowAt={[0, 0.15, 0.2]}>
          <StarJar open={jarOpen} />
        </Interactive>

        <Interactive {...common("plane")} position={[-0.3, DESK_TOP, -2.05]} glowAt={[0, 0.1, 0.2]}>
          <PaperPlane p={p} flying={planeFlights} focused={focusedObject === "plane"} />
          <MailHint show={shown("plane") && (focusedObject === "plane" || chapter === CHAPTERS.length - 1)} />
        </Interactive>

        <group position={[-2.55, 0, WALL_Z + 0.23]}>
          <ShelfLight revealed={shown("bookshelf")} />
        </group>
        {stage >= 2 && (
          <>
        <Interactive {...common("corkboard")} position={[2.62, 1.82, WALL_Z + 0.03]} glowAt={[0, 0, 0.5]} tilt={false}>
          <Corkboard experiences={data.experiences} revealed={shown("corkboard")} fontsReady={fontsReady} />
        </Interactive>

        <group position={[-2.55, 0, WALL_Z + 0.23]}>
          <Bookshelf dark={dark} projects={data.projects} revealed={shown("bookshelf")} openIndex={openBook} fontsReady={fontsReady} onOpen={onOpenBook} />
        </group>
          </>
        )}
        {stage >= 3 && !dark && <SunBeam />}
        {stage >= 3 && <Outdoors />}
        {stage >= 4 && <SkillSky skills={data.skills} active={jarOpen} jarWorld={JAR_POS} category={skyCat} focus={skyFocus} />}
        {stage >= LAST_STAGE && <Mounted onMounted={markMounted} />}

        <FloorPlant visible={revealed >= CHAPTERS.length - 1} />

      </Suspense>

      {warm ? <Effects high={high} dark={dark} /> : <Warmup go={complete} onDone={() => setWarm(true)} />}
      {warm && !ready && (
        <Steady
          onReady={() => {
            setReady(true);
            onReady?.();
          }}
        />
      )}
    </Canvas>
  );
}
