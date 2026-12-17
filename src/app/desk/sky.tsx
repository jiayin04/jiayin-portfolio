"use client";

/* eslint-disable react-hooks/immutability -- react-three-fiber mutates three.js objects (camera, uniforms, textures) every frame by design. */

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Html, useTexture } from "@react-three/drei";
import { Sparkles } from "lucide-react";
import * as THREE from "three";
import { iconComponents } from "../utils/icons";
import { setSceneCursor } from "./cursor";
import { WALL_Z } from "./room_objects";
import { skillCategories, type SkillItem } from "./use_portfolio_data";
import { SKY_COLORS } from "./chapters";

/**
 * The world outside the window.
 *
 * - Outdoors: a real night sky behind the back wall (gradient dome with the
 *   galaxy photo blended in, a slowly turning star field as if the Earth
 *   were spinning, dark hills with a few lit windows).
 * - SkillSky: when the jar is uncorked the window swings open, the stars
 *   stream out through it, the camera follows them outside and tilts up,
 *   and every skill category becomes its own constellation with its own
 *   sky of star trails.
 */

/** Where the camera floats once it has followed the stars outside. */
export const SKY_CAM = { pos: [0.45, 1.95, -4.6] as const, target: [0.45, 9.2, -24] as const };
/** 0 = in the room, 1 = outside under the sky. Written here, read by the camera rig. */
export const skyView = { current: 0 };

const SKY_CENTER = new THREE.Vector3(0.4, 1.6, -3.6);
const CATEGORY_COLORS = SKY_COLORS;
const damp = (c: number, t: number, s: number, dt: number) => c + (t - c) * (1 - Math.exp(-s * dt));

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/* ------------------------------------------------------------------ */
/* Outdoors                                                            */
/* ------------------------------------------------------------------ */

const DOME_VERT = /* glsl */ `
  varying vec3 vWorld;
  void main(){ vec4 w = modelMatrix*vec4(position,1.); vWorld = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;
const DOME_FRAG = /* glsl */ `
  uniform sampler2D uMap; uniform vec3 uCenter; uniform float uWallZ;
  varying vec3 vWorld;
  void main(){
    if (vWorld.z > uWallZ - 0.12) discard;          // only ever seen through the window
    vec3 d = normalize(vWorld - uCenter);
    float el = asin(clamp(d.y, -1., 1.));
    float az = atan(d.x, -d.z);
    vec3 horizon = vec3(.20,.12,.38);
    vec3 zenith = vec3(.015,.012,.05);
    vec3 col = mix(horizon, zenith, smoothstep(-.02, 1.1, el));
    // the galaxy photo, wrapped onto the patch of sky you see from the room
    vec2 uv = vec2(az / 2.2 + .5, el / 1.25 + .3);
    float patchMask = smoothstep(0., .18, uv.x) * (1. - smoothstep(.82, 1., uv.x)) * smoothstep(0., .12, uv.y) * (1. - smoothstep(.85, 1., uv.y));
    col = mix(col, texture2D(uMap, uv).rgb * 1.05, patchMask * .9);
    // a faint Milky Way band arching across the sky
    float band = exp(-pow(dot(d, normalize(vec3(.55, .35, .75))), 2.) * 26.);
    float clump = .55 + .45 * sin(az * 7. + el * 5.) * sin(az * 3.1 - el * 9.);
    col += vec3(.16, .12, .26) * band * clump * smoothstep(-.05, .3, el);
    col *= smoothstep(-.12, .02, el) * .7 + .3;      // darker below the horizon
    gl_FragColor = vec4(col, 1.);
  }`;

const STAR_VERT = /* glsl */ `
  attribute float aSize; attribute float aPhase; uniform float uTime; uniform float uPR; uniform float uWallZ;
  varying float vA; varying float vHide;
  void main(){
    vec4 w = modelMatrix*vec4(position,1.);
    vHide = step(uWallZ - 0.12, w.z);
    vec4 mv = viewMatrix*w;
    gl_Position = projectionMatrix*mv;
    vA = .55 + .45*sin(uTime*(1.2+aPhase*.3) + aPhase*20.);
    gl_PointSize = aSize * uPR;
  }`;
const STAR_FRAG = /* glsl */ `
  varying float vA; varying float vHide;
  void main(){
    if (vHide > .5) discard;
    float d = length(gl_PointCoord - .5);
    float a = 1. - smoothstep(0., .5, d); a *= a;
    gl_FragColor = vec4(vec3(1., .96, .9) * 1.4 * a, a * vA);
  }`;

export function Outdoors() {
  const map = useTexture("/galaxy_room.jpg");
  const dpr = useThree((s) => s.viewport.dpr);
  const field = useRef<THREE.Group>(null);

  useEffect(() => {
    if (map.colorSpace !== THREE.SRGBColorSpace) {
      map.colorSpace = THREE.SRGBColorSpace;
      map.needsUpdate = true;
    }
  }, [map]);

  const domeMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: DOME_VERT,
        fragmentShader: DOME_FRAG,
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: { uMap: { value: null }, uCenter: { value: SKY_CENTER }, uWallZ: { value: WALL_Z } },
      }),
    []
  );
  domeMat.uniforms.uMap.value = map;

  const stars = useMemo(() => {
    const r = rng(9);
    const n = 2600;
    const pos = new Float32Array(n * 3);
    const size = new Float32Array(n);
    const phase = new Float32Array(n);
    const v = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      // a full sphere: the field turns, so stars rise over the hills
      v.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1);
      if (v.lengthSq() > 1 || v.lengthSq() < 0.01) {
        i--;
        continue;
      }
      v.normalize().multiplyScalar(50);
      pos.set([v.x, v.y, v.z], i * 3);
      const bright = r();
      size[i] = bright > 0.985 ? 4.5 : bright > 0.9 ? 2.6 : 1.4;
      phase[i] = r();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    g.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
    return g;
  }, []);
  const starMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: STAR_VERT,
        fragmentShader: STAR_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        uniforms: { uTime: { value: 0 }, uPR: { value: 1 }, uWallZ: { value: WALL_Z } },
      }),
    []
  );

  // The celestial pole sits up and to the left; everything wheels around it.
  const pole = useMemo(() => new THREE.Vector3(-0.35, 0.75, -0.55).normalize(), []);
  useFrame((state, dt) => {
    starMat.uniforms.uTime.value = state.clock.elapsedTime;
    starMat.uniforms.uPR.value = dpr;
    field.current?.rotateOnWorldAxis(pole, dt * (0.012 + skyView.current * 0.02));
  });

  return (
    <group>
      <mesh position={SKY_CENTER} material={domeMat} renderOrder={-10} frustumCulled={false}>
        <sphereGeometry args={[60, 48, 24]} />
      </mesh>
      <group ref={field} position={SKY_CENTER}>
        <points geometry={stars} material={starMat} frustumCulled={false} />
      </group>
      {/* rolling hills on the horizon, with a few lit windows */}
      {[
        [-26, -21, -48, 24],
        [6, -26, -55, 29],
        [34, -22, -46, 25],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[r, 40, 20]} />
          <meshBasicMaterial color="#0c0718" fog={false} />
        </mesh>
      ))}
      {[
        [-14, 1.1, -38],
        [-12.6, 1.3, -38.5],
        [9, 0.7, -32],
        [19, 1.6, -36],
        [20.2, 1.4, -36.2],
      ].map(([x, y, z], i) => (
        <mesh key={`w${i}`} position={[x, y, z]}>
          <planeGeometry args={[0.35, 0.28]} />
          <meshBasicMaterial color={[3, 2.2, 1.1]} toneMapped={false} fog={false} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Skills: out of the jar, through the window, into a sky of star trails */
/* ------------------------------------------------------------------ */


/* Burst particles: jar -> out of the window -> swept onto the trail rings, then they melt into the trails. */
const P_VERT = /* glsl */ `
  attribute vec3 aBurst; attribute vec3 aTarget; attribute vec3 aColor; attribute float aDelay; attribute float aSize;
  uniform float uBurst; uniform float uForm; uniform float uTime; uniform float uPR;
  varying vec3 vColor; varying float vAlpha;
  float io(float t){ return t<.5 ? 4.*t*t*t : 1.-pow(-2.*t+2.,3.)/2.; }
  void main(){
    float b = clamp((uBurst - aDelay*0.3)/0.7, 0., 1.);
    float f = clamp((uForm - aDelay*0.4)/0.6, 0., 1.);
    vec3 p = mix(position, aBurst, 1.-pow(1.-b, 3.));
    float s = sin(f*3.14159);
    p = mix(p, aTarget, io(f)) + vec3(sin(aDelay*50.+uTime), cos(aDelay*40.+uTime), sin(aDelay*30.)) * s * 0.5;
    vec4 mv = modelViewMatrix*vec4(p,1.);
    gl_Position = projectionMatrix*mv;
    gl_PointSize = aSize * uPR * (1. + s);
    vColor = aColor;
    vAlpha = smoothstep(0., .04, b) * (1. - smoothstep(.7, 1., uForm));
  }`;
const P_FRAG = /* glsl */ `
  varying vec3 vColor; varying float vAlpha;
  void main(){
    float d = length(gl_PointCoord - .5);
    float a = 1. - smoothstep(0., .5, d); a *= a;
    gl_FragColor = vec4(vColor * 1.6 * a, a * vAlpha);
  }`;

/* Background star trails, like a long-exposure photo around the pole. */
const TRAIL_VERT = /* glsl */ `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const TRAIL_FRAG = /* glsl */ `
  uniform float uTime; uniform float uSpin; uniform float uAlpha;
  varying vec2 vP;
  float h(float n){ return fract(sin(n*91.345)*47453.5453); }
  void main(){
    float r = length(vP);
    float th = atan(vP.y, vP.x);
    float w = 0.085;
    float id = floor(r / w);
    float f = fract(r / w);
    float on = step(.42, h(id));
    float a0 = h(id + 3.1) * 6.2832 + uSpin + uTime * 0.03;
    float len = .35 + h(id + 7.7) * 1.9;
    float d = mod(th - a0, 6.2832);
    float arc = 1. - step(len, d);
    float head = d / len;
    float line = 1. - smoothstep(.0, .32, abs(f - .5));
    float tint = h(id + 1.3);
    vec3 col = tint < .6 ? vec3(.85,.9,1.) : tint < .82 ? vec3(.6,.75,1.) : vec3(1.,.8,.55);
    float bright = .25 + h(id + 4.4) * .75;
    float fade = (1. - smoothstep(9., 19., r)) * smoothstep(.15, 1.2, r);
    float a = on * arc * line * (.12 + .88 * head) * bright * fade * uAlpha;
    gl_FragColor = vec4(col * a * .9, a);
  }`;

/* One skill's own trail arc: brightest at the star, fading behind it. */
const ARC_VERT = /* glsl */ `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const ARC_FRAG = /* glsl */ `
  uniform vec3 uColor; uniform float uLen; uniform float uAlpha; uniform float uHot;
  varying vec2 vP;
  void main(){
    float t = (atan(vP.y, vP.x) + uLen) / uLen;
    float a = pow(clamp(t, 0., 1.), 1.8) * uAlpha * (0.75 + uHot * .6);
    gl_FragColor = vec4(mix(uColor, vec3(1.), t * t * .6) * a * 1.6, a);
  }`;
const GLOW_FRAG = /* glsl */ `
  uniform vec3 uColor; uniform float uAlpha; uniform float uHot;
  varying vec2 vP;
  void main(){
    float d = length(vP) / .3;
    float core = 1. - smoothstep(.0, .18, d);
    float halo = exp(-d * d * 5.) * .55;
    float a = (core + halo) * uAlpha * (1. + uHot * .5);
    gl_FragColor = vec4(mix(uColor, vec3(1.), core) * a * 2., a);
  }`;

type IconKey = keyof typeof iconComponents;
const ARC_LEN = 1.7;
/** Orbits slow almost to a stop while you're reading a skill, so labels are easy to follow. */
const orbitSpeed = { current: 1 };

interface Orbit {
  skill: SkillItem;
  r: number;
  a0: number;
  w: number;
}

function SkillOrbit({
  o,
  color,
  fade,
  hot,
  labelRef,
  onHover,
}: {
  o: Orbit;
  color: string;
  fade: { current: number };
  hot: boolean;
  labelRef: (el: HTMLDivElement | null) => void;
  onHover: (on: boolean) => void;
}) {
  const g = useRef<THREE.Group>(null);
  // start already some way round, so the trails look like a long exposure from the first frame
  const angle = useRef(o.w * 30);
  const arcMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: ARC_VERT,
        fragmentShader: ARC_FRAG,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        uniforms: { uColor: { value: new THREE.Color(color) }, uLen: { value: ARC_LEN }, uAlpha: { value: 0 }, uHot: { value: 0 } },
      }),
    [color]
  );
  const glowMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: ARC_VERT,
        fragmentShader: GLOW_FRAG,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        uniforms: { uColor: { value: new THREE.Color(color) }, uAlpha: { value: 0 }, uHot: { value: 0 } },
      }),
    [color]
  );
  useEffect(
    () => () => {
      arcMat.dispose();
      glowMat.dispose();
    },
    [arcMat, glowMat]
  );

  useFrame((_, dt) => {
    // every skill wheels round the pole at its own pace
    angle.current += Math.min(dt, 0.05) * o.w * orbitSpeed.current;
    if (g.current) g.current.rotation.z = o.a0 + angle.current;
    arcMat.uniforms.uAlpha.value = fade.current;
    glowMat.uniforms.uAlpha.value = fade.current;
    arcMat.uniforms.uHot.value = hot ? 1 : 0;
    glowMat.uniforms.uHot.value = hot ? 1 : 0;
  });

  const Icon = iconComponents[o.skill.icon_name as IconKey] ?? Sparkles;
  return (
    <group ref={g}>
      <mesh material={arcMat} renderOrder={4}>
        <ringGeometry args={[o.r - 0.03, o.r + 0.03, 96, 1, -ARC_LEN, ARC_LEN]} />
      </mesh>
      <mesh position={[o.r, 0, 0]} material={glowMat} renderOrder={5}>
        <planeGeometry args={[0.6, 0.6]} />
      </mesh>
      <Html position={[o.r, 0, 0]} zIndexRange={[30, 0]}>
        <div className="-translate-x-1/2 -translate-y-[10px]">
          <div
            ref={labelRef}
            onMouseEnter={() => onHover(true)}
            onMouseLeave={() => onHover(false)}
            data-cursor="star"
            data-cursor-color={color}
            className="group relative flex select-none flex-col items-center"
            style={{ opacity: 0 }}
          >
            <span className="block h-5 w-5 rounded-full" />
            <span
              className="mt-1 flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium transition-all duration-200 group-hover:scale-110"
              style={{ borderColor: `${color}66`, background: hot ? color : "rgba(10,7,22,0.72)", color: hot ? "#000" : "#fff" }}
            >
              <Icon size={11} style={{ color: hot ? "#000" : color }} />
              {o.skill.name}
            </span>
            {hot && o.skill.description && (
              <span
                className="pointer-events-none absolute top-full mt-2 w-56 rounded-xl border bg-[#0d0918]/95 p-3 text-left text-xs leading-relaxed text-white/85 shadow-2xl"
                style={{ borderColor: `${color}80`, boxShadow: `0 0 24px ${color}40` }}
              >
                {o.skill.description}
              </span>
            )}
          </div>
        </div>
      </Html>
    </group>
  );
}

export function SkillSky({
  skills,
  active,
  jarWorld,
  category,
  focus = null,
}: {
  skills: SkillItem[];
  active: boolean;
  jarWorld: [number, number, number];
  /** Which category the sky is showing; changing it turns the sky 180°. */
  category: number;
  /** Skill name picked in the legend, lit up in the sky. */
  focus?: string | null;
}) {
  const dpr = useThree((s) => s.viewport.dpr);
  const cats = useMemo(() => skillCategories(skills), [skills]);
  const [shown, setShown] = useState(0);
  const [hover, setHover] = useState(-1);
  const labelEls = useRef<(HTMLDivElement | null)[]>([]);
  const catLabel = useRef<HTMLDivElement | null>(null);
  const fade = useRef(0);
  const turn = useRef({ from: 0, to: 0, t: 1, base: 0 });
  const spin = useRef<THREE.Group>(null);

  const frame = useMemo(() => {
    const cam = new THREE.Vector3(...SKY_CAM.pos);
    const fwd = new THREE.Vector3(...SKY_CAM.target).sub(cam).normalize();
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(right, fwd).normalize();
    const pole = cam.clone().addScaledVector(fwd, 22).addScaledVector(up, 1.2);
    const quat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, fwd.clone().negate()));
    return { pole, quat, right, up, fwd };
  }, []);

  const orbits = useMemo(() => {
    const list = cats[shown]?.skills ?? [];
    const n = list.length;
    const r0 = 2.3;
    const r1 = Math.min(8.2, r0 + Math.max(1, n - 1) * 0.75);
    return list.map((skill, i): Orbit => ({
      skill,
      r: n > 1 ? r0 + (i * (r1 - r0)) / (n - 1) : 4,
      a0: i * 2.39996 + shown * 0.7, // golden angle keeps neighbours apart
      w: 0.045 + ((i * 37) % 11) * 0.007,
    }));
  }, [cats, shown]);

  // Burst particles fly from the jar, out of the window, onto the trail rings.
  const burstGeo = useMemo(() => {
    const r = rng(4321);
    const jar = new THREE.Vector3(...jarWorld).add(new THREE.Vector3(0, 0.15, 0));
    const n = 900;
    const start = new Float32Array(n * 3);
    const burst = new Float32Array(n * 3);
    const target = new Float32Array(n * 3);
    const color = new Float32Array(n * 3);
    const delay = new Float32Array(n);
    const size = new Float32Array(n);
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      start.set([jar.x + (r() - 0.5) * 0.08, jar.y + (r() - 0.5) * 0.12, jar.z + (r() - 0.5) * 0.08], i * 3);
      burst.set([0.4 + (r() - 0.5) * 1.3, 1.85 + (r() - 0.5) * 1.0, WALL_Z - 0.6 - r() * 1.4], i * 3);
      const rad = 1 + r() * 9;
      const a = r() * Math.PI * 2;
      const t = frame.pole.clone().addScaledVector(frame.right, Math.cos(a) * rad).addScaledVector(frame.up, Math.sin(a) * rad);
      target.set([t.x, t.y, t.z], i * 3);
      c.set(CATEGORY_COLORS[i % CATEGORY_COLORS.length]).lerp(new THREE.Color("#ffffff"), r() * 0.5);
      color.set([c.r, c.g, c.b], i * 3);
      delay[i] = r();
      size[i] = 2 + r() * 4;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(start, 3));
    g.setAttribute("aBurst", new THREE.BufferAttribute(burst, 3));
    g.setAttribute("aTarget", new THREE.BufferAttribute(target, 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(color, 3));
    g.setAttribute("aDelay", new THREE.BufferAttribute(delay, 1));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    return g;
  }, [jarWorld, frame]);
  useEffect(() => () => burstGeo.dispose(), [burstGeo]);

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: P_VERT,
        fragmentShader: P_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        uniforms: { uBurst: { value: 0 }, uForm: { value: 0 }, uTime: { value: 0 }, uPR: { value: 1 } },
      }),
    []
  );
  const trailMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: TRAIL_VERT,
        fragmentShader: TRAIL_FRAG,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        uniforms: { uTime: { value: 0 }, uSpin: { value: 0 }, uAlpha: { value: 0 } },
      }),
    []
  );

  const tl = useRef({ burst: 0, form: 0 });
  useFrame((state, dt) => {
    const u = mat.uniforms;
    u.uTime.value = state.clock.elapsedTime;
    u.uPR.value = dpr;
    const t = tl.current;
    if (active) {
      t.burst = Math.min(1, t.burst + dt / 1.3);
      if (t.burst > 0.55) t.form = Math.min(1, t.form + dt / 2.4);
    } else {
      t.form = Math.max(0, t.form - dt / 1.2);
      if (t.form < 0.3) t.burst = Math.max(0, t.burst - dt / 1.0);
    }
    u.uBurst.value = t.burst;
    u.uForm.value = t.form;
    skyView.current = damp(skyView.current, active && t.burst > 0.35 ? 1 : 0, active ? 1.1 : 1.6, dt);

    // Turning to another category: the whole sky swings 180°, skills fade out and back in.
    orbitSpeed.current = damp(orbitSpeed.current, hover >= 0 || focus ? 0.12 : 1, 3, dt);
    const tr = turn.current;
    const want = cats.length ? ((category % cats.length) + cats.length) % cats.length : 0;
    if (tr.t >= 1 && want !== tr.to) {
      tr.from = tr.to;
      tr.to = want;
      tr.t = 0;
    }
    let catAlpha = 1;
    if (tr.t < 1) {
      tr.t = Math.min(1, tr.t + dt / 1.6);
      if (tr.t >= 0.5 && shown !== tr.to) setShown(tr.to);
      catAlpha = tr.t < 0.5 ? 1 - tr.t * 2 : tr.t * 2 - 1;
      if (tr.t >= 1) tr.base += Math.PI;
    }
    const e = tr.t < 1 ? (tr.t < 0.5 ? 4 * tr.t ** 3 : 1 - Math.pow(-2 * tr.t + 2, 3) / 2) : 0;
    const spinAngle = tr.base + e * Math.PI;
    if (spin.current) spin.current.rotation.z = spinAngle;

    const vis = THREE.MathUtils.smoothstep(t.form, 0.55, 1) * THREE.MathUtils.smoothstep(skyView.current, 0.6, 0.98);
    trailMat.uniforms.uTime.value = state.clock.elapsedTime;
    trailMat.uniforms.uSpin.value = spinAngle;
    trailMat.uniforms.uAlpha.value = vis;
    fade.current = vis * catAlpha;

    const labelAlpha = fade.current * THREE.MathUtils.smoothstep(vis, 0.6, 1);
    labelEls.current.forEach((el) => {
      if (!el) return;
      el.style.opacity = String(labelAlpha);
      el.style.pointerEvents = labelAlpha > 0.3 ? "auto" : "none";
    });
    if (catLabel.current) catLabel.current.style.opacity = String(labelAlpha);
  });

  const color = CATEGORY_COLORS[shown % CATEGORY_COLORS.length];
  const cat = cats[shown];

  return (
    <group>
      <points geometry={burstGeo} material={mat} frustumCulled={false} renderOrder={2} />
      <group position={frame.pole} quaternion={frame.quat}>
        <mesh material={trailMat} renderOrder={1}>
          <planeGeometry args={[40, 40]} />
        </mesh>
        <group ref={spin}>
          {orbits.map((o, i) => (
            <SkillOrbit
              key={`${shown}-${o.skill.name}`}
              o={o}
              color={color}
              fade={fade}
              hot={hover === i || focus === o.skill.name}
              labelRef={(el) => {
                labelEls.current[i] = el;
              }}
              onHover={(on) => {
                setHover(on ? i : -1);
                setSceneCursor(on ? { kind: "star", color } : null);
              }}
            />
          ))}
        </group>
        {/* the pole star, with the category written under it */}
        <mesh renderOrder={5}>
          <circleGeometry args={[0.09, 24]} />
          <meshBasicMaterial color={[3, 2.8, 2.2]} toneMapped={false} transparent opacity={1} />
        </mesh>
        {cat && (
          <Html position={[0, -0.55, 0]} center zIndexRange={[25, 0]} style={{ pointerEvents: "none" }}>
            <div ref={catLabel} className="select-none whitespace-nowrap text-center" style={{ opacity: 0 }}>
              <p className="text-[12px] font-bold uppercase tracking-[0.35em]" style={{ color, textShadow: `0 0 14px ${color}aa` }}>
                {cat.name}
              </p>
              <p className="mt-0.5 text-[9px] uppercase tracking-[0.3em] text-white/45">
                {shown + 1} / {cats.length} · around the pole star
              </p>
            </div>
          </Html>
        )}
      </group>
    </group>
  );
}
