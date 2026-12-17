"use client";

import * as THREE from "three";

/*
 * Procedural canvas textures, so the room looks crafted without shipping
 * large image files. Everything is cached by key.
 */

const cache = new Map<string, THREE.Texture>();

function seeded(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function make(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const hit = cache.get(key);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  draw(ctx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  cache.set(key, tex);
  return tex;
}

function shade(hex: string, amt: number) {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.min(1, Math.max(0, hsl.l + amt)));
  return `#${c.getHexString()}`;
}

/** Long wood grain. */
export function woodTexture(base: string, seed = 1, repeat: [number, number] = [1, 1]) {
  return make(`wood-${base}-${seed}-${repeat}`, 512, 512, (ctx) => {
    const rnd = seeded(seed * 977);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 140; i++) {
      const y = rnd() * 512;
      const amp = 2 + rnd() * 6;
      const freq = 0.005 + rnd() * 0.02;
      ctx.strokeStyle = shade(base, (rnd() - 0.6) * 0.12);
      ctx.globalAlpha = 0.25 + rnd() * 0.45;
      ctx.lineWidth = 0.6 + rnd() * 2.2;
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 8) ctx.lineTo(x, y + Math.sin(x * freq + i) * amp);
      ctx.stroke();
    }
    // knots
    for (let k = 0; k < 3; k++) {
      const x = rnd() * 512;
      const y = rnd() * 512;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 10 + rnd() * 10);
      g.addColorStop(0, shade(base, -0.18));
      g.addColorStop(1, "transparent");
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }, repeat);
}

/** Floor planks with seams. */
export function floorTexture(base: string) {
  return make(`floor-${base}`, 1024, 1024, (ctx) => {
    const rnd = seeded(42);
    const plankH = 128;
    for (let row = 0; row < 1024 / plankH; row++) {
      let x = -rnd() * 400;
      while (x < 1024) {
        const len = 300 + rnd() * 400;
        ctx.fillStyle = shade(base, (rnd() - 0.5) * 0.06);
        ctx.fillRect(x, row * plankH, len, plankH);
        for (let i = 0; i < 18; i++) {
          const y = row * plankH + rnd() * plankH;
          ctx.strokeStyle = shade(base, (rnd() - 0.6) * 0.1);
          ctx.globalAlpha = 0.3;
          ctx.lineWidth = 1 + rnd() * 1.5;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.bezierCurveTo(x + len * 0.3, y + (rnd() - 0.5) * 8, x + len * 0.6, y + (rnd() - 0.5) * 8, x + len, y);
          ctx.stroke();
        }
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = shade(base, -0.2);
        ctx.fillRect(x, row * plankH, 2, plankH);
        ctx.globalAlpha = 1;
        x += len;
      }
      ctx.fillStyle = shade(base, -0.22);
      ctx.fillRect(0, row * plankH, 1024, 2);
    }
  }, [3, 3]);
}

/** Soft plaster noise for walls. */
export function plasterTexture(base: string) {
  return make(`plaster-${base}`, 256, 256, (ctx) => {
    const rnd = seeded(7);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    const img = ctx.getImageData(0, 0, 256, 256);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (rnd() - 0.5) * 10;
      img.data[i] += n;
      img.data[i + 1] += n;
      img.data[i + 2] += n;
    }
    ctx.putImageData(img, 0, 0);
  }, [6, 3]);
}

export function corkTexture() {
  return make("cork", 512, 512, (ctx) => {
    const rnd = seeded(3);
    ctx.fillStyle = "#c08a55";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = rnd() > 0.5 ? "#8a5a30" : "#e0b07a";
      ctx.globalAlpha = 0.25 + rnd() * 0.5;
      const s = 1 + rnd() * 3;
      ctx.fillRect(rnd() * 512, rnd() * 512, s, s);
    }
    ctx.globalAlpha = 1;
  });
}

export function rugTexture(a: string, b: string) {
  return make(`rug-${a}-${b}`, 512, 512, (ctx) => {
    ctx.fillStyle = a;
    ctx.fillRect(0, 0, 512, 512);
    const c = 256;
    for (let r = 250; r > 10; r -= 22) {
      ctx.strokeStyle = r % 88 === 52 ? b : shade(a, 0.04);
      ctx.globalAlpha = r % 88 === 52 ? 0.7 : 0.5;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(c, c, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    const rnd = seeded(11);
    for (let i = 0; i < 4000; i++) {
      ctx.fillStyle = rnd() > 0.5 ? shade(a, 0.08) : shade(a, -0.08);
      ctx.globalAlpha = 0.4;
      ctx.fillRect(rnd() * 512, rnd() * 512, 2, 2);
    }
    ctx.globalAlpha = 1;
  });
}

/** Paper page edges seen on the top of a book. */
export function pageEdgeTexture() {
  return make("pages", 64, 256, (ctx) => {
    ctx.fillStyle = "#f4ecdc";
    ctx.fillRect(0, 0, 64, 256);
    for (let x = 0; x < 64; x += 2) {
      ctx.fillStyle = x % 4 ? "#ece2cd" : "#f6efe0";
      ctx.fillRect(x, 0, 1, 256);
    }
  });
}

export function fontFamily(varName: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  const v = getComputedStyle(document.body).getPropertyValue(varName).trim();
  return v || fallback;
}

/** A labelled book spine: number, vertical title, small subtitle, gilt bands. */
export function spineTexture(opts: { key: string; color: string; ink: string; number: string; title: string; subtitle?: string }) {
  const { key, color, ink, number, title, subtitle } = opts;
  return make(`spine-${key}-${color}-${title}`, 160, 1024, (ctx) => {
    const serif = fontFamily("--font-playfairdisplay", "Georgia, serif");
    const sans = fontFamily("--font-inter", "Arial, sans-serif");
    const g = ctx.createLinearGradient(0, 0, 160, 0);
    g.addColorStop(0, shade(color, -0.1));
    g.addColorStop(0.18, shade(color, 0.04));
    g.addColorStop(0.5, color);
    g.addColorStop(0.85, shade(color, 0.03));
    g.addColorStop(1, shade(color, -0.12));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 160, 1024);

    // cloth texture
    const rnd = seeded(title.length * 31 + 5);
    for (let i = 0; i < 2500; i++) {
      ctx.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
      ctx.fillRect(rnd() * 160, rnd() * 1024, 2, 2);
    }

    ctx.fillStyle = "#c9a45c";
    ctx.globalAlpha = 0.9;
    [60, 72, 952, 964].forEach((y) => ctx.fillRect(14, y, 132, y % 2 ? 3 : 6));
    ctx.globalAlpha = 1;

    ctx.fillStyle = "#c9a45c";
    ctx.font = `600 38px ${sans}`;
    ctx.textAlign = "center";
    ctx.fillText(number, 80, 140);

    ctx.save();
    ctx.translate(80, 560);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = ink;
    let size = 64;
    ctx.font = `700 ${size}px ${serif}`;
    while (ctx.measureText(title).width > 700 && size > 26) {
      size -= 2;
      ctx.font = `700 ${size}px ${serif}`;
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(title, 0, subtitle ? -14 : 0);
    if (subtitle) {
      ctx.font = `500 26px ${sans}`;
      ctx.globalAlpha = 0.7;
      ctx.fillText(subtitle, 0, 38);
    }
    ctx.restore();
  });
}

/** Front cover with a framed title, shown when a book is pulled out. */
export function coverTexture(opts: { key: string; color: string; ink: string; number: string; title: string }) {
  const { key, color, ink, number, title } = opts;
  return make(`cover-${key}-${color}-${title}`, 512, 768, (ctx) => {
    const serif = fontFamily("--font-playfairdisplay", "Georgia, serif");
    const sans = fontFamily("--font-inter", "Arial, sans-serif");
    const g = ctx.createLinearGradient(0, 0, 512, 768);
    g.addColorStop(0, shade(color, 0.05));
    g.addColorStop(1, shade(color, -0.08));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 768);
    const rnd = seeded(title.length * 17 + 3);
    for (let i = 0; i < 6000; i++) {
      ctx.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.05)";
      ctx.fillRect(rnd() * 512, rnd() * 768, 2, 2);
    }
    ctx.strokeStyle = "#c9a45c";
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, 440, 696);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(48, 48, 416, 672);
    ctx.fillStyle = "#c9a45c";
    ctx.font = `600 30px ${sans}`;
    ctx.textAlign = "center";
    ctx.fillText(number, 256, 130);
    ctx.fillStyle = ink;
    let size = 64;
    ctx.font = `700 ${size}px ${serif}`;
    const words = title.split(" ");
    const lines: string[] = [];
    let line = "";
    for (const w of words) {
      const t = line ? `${line} ${w}` : w;
      if (ctx.measureText(t).width > 360 && line) {
        lines.push(line);
        line = w;
      } else line = t;
    }
    lines.push(line);
    if (lines.length > 3) size = 48;
    ctx.font = `700 ${size}px ${serif}`;
    const startY = 384 - ((lines.length - 1) * size * 1.15) / 2;
    lines.forEach((l, i) => ctx.fillText(l, 256, startY + i * size * 1.15));
    ctx.beginPath();
    ctx.arc(256, 620, 10, 0, Math.PI * 2);
    ctx.fillStyle = "#c9a45c";
    ctx.fill();
  });
}

/** Text drawn onto a transparent canvas (labels in the sky). */
export function labelTexture(text: string, opts: { size?: number; color?: string; weight?: number; serif?: boolean } = {}) {
  const { size = 48, color = "#ffffff", weight = 600, serif = false } = opts;
  const family = serif ? fontFamily("--font-playfairdisplay", "Georgia, serif") : fontFamily("--font-inter", "Arial, sans-serif");
  const key = `label-${text}-${size}-${color}-${weight}-${serif}`;
  const probe = document.createElement("canvas").getContext("2d")!;
  probe.font = `${weight} ${size}px ${family}`;
  const w = Math.ceil(probe.measureText(text).width + size);
  const h = Math.ceil(size * 1.6);
  const tex = make(key, w, h, (ctx) => {
    ctx.font = `${weight} ${size}px ${family}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = color;
    ctx.shadowBlur = size * 0.35;
    ctx.fillStyle = color;
    ctx.fillText(text, w / 2, h / 2);
  });
  return { tex, aspect: w / h };
}

/** A sticky note with real text on it. */
export function noteTexture(opts: { key: string; color: string; title: string; meta: string }) {
  return make(`note-${opts.key}-${opts.title}`, 320, 280, (ctx) => {
    const sans = fontFamily("--font-inter", "Arial, sans-serif");
    ctx.fillStyle = opts.color;
    ctx.fillRect(0, 0, 320, 280);
    const g = ctx.createLinearGradient(0, 0, 0, 280);
    g.addColorStop(0, "rgba(255,255,255,0.25)");
    g.addColorStop(1, "rgba(0,0,0,0.08)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 320, 280);
    ctx.fillStyle = "#2a2140";
    ctx.font = `600 22px ${sans}`;
    ctx.globalAlpha = 0.55;
    ctx.fillText(opts.meta, 22, 52);
    ctx.globalAlpha = 1;
    ctx.font = `700 30px ${sans}`;
    const words = opts.title.split(" ");
    let line = "";
    let y = 100;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 276 && line) {
        ctx.fillText(line, 22, y);
        line = w;
        y += 38;
        if (y > 250) break;
      } else line = test;
    }
    if (y <= 250) ctx.fillText(line, 22, y);
  });
}

export function clearTextureCache() {
  cache.forEach((t) => t.dispose());
  cache.clear();
}

/** A clear morning sky with a few soft clouds, for the window in light mode. */
export function daySkyTexture() {
  return make("daysky", 1024, 512, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, "#7fb2e5");
    g.addColorStop(0.55, "#b5d4ef");
    g.addColorStop(0.85, "#f6dcc0");
    g.addColorStop(1, "#f9cf9f");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 512);
    // sun glow low on the right
    const sun = ctx.createRadialGradient(780, 360, 10, 780, 360, 320);
    sun.addColorStop(0, "rgba(255,244,214,0.95)");
    sun.addColorStop(0.15, "rgba(255,226,178,0.55)");
    sun.addColorStop(1, "rgba(255,220,170,0)");
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, 1024, 512);
    const rnd = seeded(77);
    // puffy clouds: clusters of soft circles, lit from below-right
    for (let c = 0; c < 7; c++) {
      const cx = rnd() * 1024;
      const cy = 70 + rnd() * 230;
      const scale = 0.6 + rnd() * 0.9;
      for (let i = 0; i < 14; i++) {
        const x = cx + (rnd() - 0.5) * 190 * scale;
        const y = cy + (rnd() - 0.5) * 34 * scale;
        const r = (22 + rnd() * 34) * scale;
        const cg = ctx.createRadialGradient(x, y, 0, x, y, r);
        cg.addColorStop(0, "rgba(255,252,246,0.75)");
        cg.addColorStop(0.6, "rgba(255,246,236,0.35)");
        cg.addColorStop(1, "rgba(255,240,230,0)");
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // distant hills
    ctx.fillStyle = "#9bbf9a";
    ctx.beginPath();
    ctx.moveTo(0, 512);
    for (let x = 0; x <= 1024; x += 16) ctx.lineTo(x, 455 + Math.sin(x * 0.006) * 18 + Math.sin(x * 0.021) * 7);
    ctx.lineTo(1024, 512);
    ctx.fill();
    ctx.fillStyle = "#7fa881";
    ctx.beginPath();
    ctx.moveTo(0, 512);
    for (let x = 0; x <= 1024; x += 16) ctx.lineTo(x, 480 + Math.sin(x * 0.009 + 2) * 14);
    ctx.lineTo(1024, 512);
    ctx.fill();
  });
}
