"use client";

/* eslint-disable react-hooks/immutability -- react-three-fiber mutates three.js objects (camera, uniforms, textures) every frame by design. */

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const damp = (c: number, t: number, s: number, dt: number) => c + (t - c) * (1 - Math.exp(-s * dt));

/** Shared with the camera rig: how much the room shakes right now. */
export const shake = { current: 0 };


function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/* ------------------------------------------------------------------ */
/* The jar on the desk                                                 */
/* ------------------------------------------------------------------ */

export function StarJar({ open }: { open: boolean }) {
  const cork = useRef<THREE.Group>(null);
  const corkT = useRef(0);
  const lastOpen = useRef(open);
  const flashT = useRef(0);

  const profile = useMemo(
    () =>
      [
        [0.0, 0.0],
        [0.075, 0.0],
        [0.09, 0.015],
        [0.095, 0.05],
        [0.095, 0.17],
        [0.08, 0.205],
        [0.055, 0.22],
        [0.055, 0.245],
        [0.06, 0.25],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
    []
  );

  const fireflies = useMemo(() => {
    const r = rng(77);
    const n = 70;
    const pos = new Float32Array(n * 3);
    const phase = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2;
      const rad = Math.sqrt(r()) * 0.07;
      pos.set([Math.cos(a) * rad, 0.03 + r() * 0.15, Math.sin(a) * rad], i * 3);
      phase[i] = r() * 100;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
    return g;
  }, []);
  const fireMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        uniforms: { uTime: { value: 0 }, uLevel: { value: 1 } },
        vertexShader: /* glsl */ `
          attribute float aPhase; uniform float uTime; uniform float uLevel; varying float vA;
          void main(){
            vec3 p = position;
            p.x += sin(uTime*0.8+aPhase)*0.012; p.z += cos(uTime*0.7+aPhase)*0.012; p.y += sin(uTime*0.5+aPhase*2.)*0.015;
            vec4 mv = modelViewMatrix*vec4(p,1.);
            gl_Position = projectionMatrix*mv;
            vA = (0.55+0.45*sin(uTime*3.+aPhase*7.))*uLevel;
            gl_PointSize = 9.0 * (1.0/-mv.z);
          }`,
        fragmentShader: /* glsl */ `
          varying float vA;
          void main(){ float d = length(gl_PointCoord-.5); float a = 1. - smoothstep(0.,.5,d);
            gl_FragColor = vec4(vec3(2.2,1.9,1.2)*a, a*vA); }`,
      }),
    []
  );

  useFrame((state, dt) => {
    fireMat.uniforms.uTime.value = state.clock.elapsedTime;
    fireMat.uniforms.uLevel.value = damp(fireMat.uniforms.uLevel.value, open ? 0.15 : 1, 3, dt);
    if (open !== lastOpen.current) {
      lastOpen.current = open;
      if (open) {
        flashT.current = 1;
        shake.current = 1;
      }
    }
    flashT.current = damp(flashT.current, 0, 3, dt);

    corkT.current = damp(corkT.current, open ? 1 : 0, open ? 3 : 5, dt);
    if (cork.current) {
      const t = corkT.current;
      // pop up and over, landing on the desk beside the jar
      cork.current.position.set(t * 0.16, 0.255 + Math.sin(t * Math.PI) * 0.35 - t * 0.255 + t * 0.025, t * 0.05);
      cork.current.rotation.set(t * Math.PI * 3.5, 0, t * Math.PI * 0.5);
    }
  });

  return (
    <group>
      <mesh castShadow>
        <latheGeometry args={[profile, 48]} />
        <meshPhysicalMaterial
          color="#dde8ff"
          opacity={0.22}
          roughness={0.04}
          metalness={0.1}
          depthWrite={false}
          clearcoat={1}
          clearcoatRoughness={0.05}
          envMapIntensity={1.2}
          transparent
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* twine around the neck */}
      <mesh position={[0, 0.232, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.058, 0.005, 8, 32]} />
        <meshStandardMaterial color="#b08860" roughness={1} />
      </mesh>
      <group ref={cork} position={[0, 0.255, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.052, 0.046, 0.05, 24]} />
          <meshStandardMaterial color="#c49a6c" roughness={0.95} />
        </mesh>
      </group>
      <points geometry={fireflies} material={fireMat} />
    </group>
  );
}
