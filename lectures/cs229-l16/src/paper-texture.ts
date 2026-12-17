// Museum-grade, 100% deterministic (zero 60fps flicker), fast-cached archival cotton paper,
// watercolor brush wash, and fountain-pen ink rendering primitives for Skia & Browser Canvas 2D.
import {clamp, ease, mix, type Bounds, type Point} from './stage';

// ---------------------------------------------------------------------------
// Archival Fountain-Pen & Watercolor Ink Palette (designed for 300gsm warm cotton rag)
// ---------------------------------------------------------------------------
export const PAPER_INK = Object.freeze({
  // Deep archival fountain-pen inks (high contrast on #F4EFE2 cotton paper)
  carbon: '#1E1B17',    // Warm iron-gall / carbon fountain-pen black
  sepia: '#5B5246',     // Warm scholarly sepia / slate for secondary glosses & citations
  faintRule: '#8C7F6B', // Archival booktabs hairline & grid ink
  prussian: '#165E83',  // Deep Prussian blue ink
  vermilion: '#B03A2E', // Archival cinnabar / vermilion red ink
  ochre: '#B3571E',     // Burnt sienna / terracotta ochre ink
  emerald: '#1F6E56',   // Botanical viridian / emerald ink
  iris: '#5E3E8C',      // Deep iris violet ink

  // Luminous translucent watercolor washes (composited with 'multiply' over cotton grain)
  prussianWash: '#4CA6C8',
  ochreWash: '#E5944E',
  vermilionWash: '#DD6E66',
  emeraldWash: '#48A889',
  irisWash: '#8E6FC7',
  goldWash: '#E2BA50',
} as const);

// ---------------------------------------------------------------------------
// Deterministic Seeded PRNG & 2D Value Noise (zero Math.random(), zero flicker)
// ---------------------------------------------------------------------------
function hashU32(x: number): number {
  let h = x | 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gridNoise2D(ix: number, iy: number, seed: number): number {
  const h = hashU32((ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0);
  return (h & 0xffffff) / 0x1000000;
}

function smoothNoise2D(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = gridNoise2D(ix, iy, seed);
  const b = gridNoise2D(ix + 1, iy, seed);
  const c = gridNoise2D(ix, iy + 1, seed);
  const d = gridNoise2D(ix + 1, iy + 1, seed);
  return mix(mix(a, b, ux), mix(c, d, ux), uy);
}

function fbm2D(x: number, y: number, seed: number): number {
  return (
    0.58 * smoothNoise2D(x, y, seed) +
    0.28 * smoothNoise2D(x * 2.13 + 17.3, y * 2.13 + 9.1, seed + 101) +
    0.14 * smoothNoise2D(x * 4.37 + 41.7, y * 4.37 + 23.5, seed + 211)
  );
}

// ---------------------------------------------------------------------------
// Universal Offscreen Canvas Factory (works in both @napi-rs/canvas Skia & Browser)
// ---------------------------------------------------------------------------
export type OffscreenCanvasLike = {
  width: number;
  height: number;
  getContext(type: '2d'): CanvasRenderingContext2D;
};

/** Resolve black ink to warm carbon fountain-pen ink when painting on archival paper. */
export function resolvePaperInkColor(ink: string, onPaper: boolean): string {
  if (!onPaper) return ink;
  const upper = ink.trim().toUpperCase();
  if (upper === '#000000' || upper === '#000') return PAPER_INK.carbon;
  return ink;
}

export function createOffscreenCanvas(w: number, h: number): OffscreenCanvasLike | null {
  const g = globalThis as Record<string, unknown>;
  if (typeof g.__skiaCreateCanvas === 'function') {
    return (g.__skiaCreateCanvas as (w: number, h: number) => OffscreenCanvasLike)(w, h);
  }
  if (typeof process !== 'undefined' && process.versions?.node) {
    try {
      // eslint-disable-next-line no-eval
      const req = (0, eval)('require') as NodeRequire;
      const mod = req('@napi-rs/canvas') as {createCanvas?: (w: number, h: number) => OffscreenCanvasLike};
      if (typeof mod?.createCanvas === 'function') {
        g.__skiaCreateCanvas = mod.createCanvas;
        return mod.createCanvas(w, h);
      }
    } catch {
      // Fallback to browser canvas below
    }
  }
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c as unknown as OffscreenCanvasLike;
  }
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(w, h) as unknown as OffscreenCanvasLike;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Cached 300gsm Arches / Fabriano Archival Cotton Rag Sheet (with baked shadow!)
// ---------------------------------------------------------------------------
const SHADOW_PAD = 64;

type CachedPaperSheet = {
  /** Full padded plate (w + 2*SHADOW_PAD by h + 2*SHADOW_PAD): warm desk glow + 2-tier drop shadow + 300gsm cotton sheet */
  plate: CanvasImageSource;
  /** Compact 256x256 seamless micro-tooth tile for ultra-fast ink-absorption texture pass */
  toothTile: CanvasImageSource;
  w: number;
  h: number;
  pad: number;
};

const paperCache = new Map<string, CachedPaperSheet>();
let sharedToothTile: CanvasImageSource | null = null;

function getSharedToothTile(seed = 22905): CanvasImageSource | null {
  if (sharedToothTile) return sharedToothTile;
  const sz = 256;
  const tc = createOffscreenCanvas(sz, sz);
  if (!tc) return null;
  const tctx = tc.getContext('2d');
  const tImg = tctx.createImageData(sz, sz);
  const td = tImg.data;
  for (let y = 0; y < sz; y++) {
    for (let x = 0; x < sz; x++) {
      const h1 = hashU32((x * 374761393 + y * 668265263 + seed) | 0);
      const fine = ((h1 & 0x3ff) / 1023) - 0.5;
      const h2 = hashU32(((x >> 1) * 2246822519 + (y >> 1) * 3266489917 + seed + 79) | 0);
      const tooth2 = ((h2 & 0x3ff) / 1023) - 0.5;
      const crest = tooth2 * 0.62 + fine * 0.38;
      const idx = (y * sz + x) * 4;
      if (crest > 0.14) {
        td[idx] = 246;
        td[idx + 1] = 240;
        td[idx + 2] = 226;
        td[idx + 3] = Math.min(32, Math.round((crest - 0.14) * 52));
      } else {
        td[idx + 3] = 0;
      }
    }
  }
  tctx.putImageData(tImg, 0, 0);
  sharedToothTile = tc as unknown as CanvasImageSource;
  return sharedToothTile;
}

function buildPaperSheet(w: number, h: number, seed = 22905): CachedPaperSheet | null {
  const cw = Math.max(16, Math.round(w));
  const ch = Math.max(16, Math.round(h));
  const sheetCanvas = createOffscreenCanvas(cw, ch);
  const plateCanvas = createOffscreenCanvas(cw + SHADOW_PAD * 2, ch + SHADOW_PAD * 2);
  const toothTile = getSharedToothTile(seed);
  if (!sheetCanvas || !plateCanvas || !toothTile) return null;

  const sctx = sheetCanvas.getContext('2d');

  // 1. Pixel-accurate multi-scale cotton paper substrate (computed ONCE per card size!)
  const sImg = sctx.createImageData(cw, ch);
  const sd = sImg.data;

  // Precompute coarse 4x4 grid of macro warm-cloud fBM for blazing-fast one-time init (~12ms!)
  const step = 4;
  const gw = Math.ceil(cw / step) + 2;
  const gh = Math.ceil(ch / step) + 2;
  const cloudGrid = new Float32Array(gw * gh);
  const toothMidGrid = new Float32Array(gw * gh);
  for (let gy = 0; gy < gh; gy++) {
    for (let gx = 0; gx < gw; gx++) {
      const px = gx * step;
      const py = gy * step;
      // Macro organic cotton clouding (wavelength ~260px)
      cloudGrid[gy * gw + gx] = fbm2D(px / 260, py / 260, seed);
      // Medium cold/hot-press felt dimple texture (wavelength ~14px)
      toothMidGrid[gy * gw + gx] = smoothNoise2D(px / 14, py / 14, seed + 503);
    }
  }

  // Base warm archival rag cream: #F4EFE2 -> (244, 239, 226)
  const invW = 1 / cw;
  const invH = 1 / ch;

  for (let y = 0; y < ch; y++) {
    const gy0 = y >> 2;
    const fy = (y & 3) * 0.25;
    const ny = y * invH;
    const edgeY = Math.min(y, ch - 1 - y);
    const vigY = edgeY < 110 ? 1 - edgeY / 110 : 0;
    const rowOff = y * cw;
    const gRow0 = gy0 * gw;
    const gRow1 = (gy0 + 1) * gw;
    const laidWave = Math.sin(y * 0.42) * 0.48;

    for (let x = 0; x < cw; x++) {
      const gx0 = x >> 2;
      const fx = (x & 3) * 0.25;
      const nx = x * invW;

      const c00 = cloudGrid[gRow0 + gx0];
      const c10 = cloudGrid[gRow0 + gx0 + 1];
      const c01 = cloudGrid[gRow1 + gx0];
      const c11 = cloudGrid[gRow1 + gx0 + 1];
      const cloud = mix(mix(c00, c10, fx), mix(c01, c11, fx), fy) - 0.5;

      const m00 = toothMidGrid[gRow0 + gx0];
      const m10 = toothMidGrid[gRow0 + gx0 + 1];
      const m01 = toothMidGrid[gRow1 + gx0];
      const m11 = toothMidGrid[gRow1 + gx0 + 1];
      const felt = mix(mix(m00, m10, fx), mix(m01, m11, fx), fy) - 0.5;

      const h1 = hashU32((x * 374761393 + y * 668265263 + seed) | 0);
      const fine = (h1 & 0x3ff) / 1023 - 0.5;
      const h2 = hashU32(((x >> 1) * 2246822519 + (y >> 1) * 3266489917 + seed + 79) | 0);
      const tooth2 = (h2 & 0x3ff) / 1023 - 0.5;

      const dxLight = nx - 0.34;
      const dyLight = ny - 0.22;
      const lightFalloff = Math.sqrt(dxLight * dxLight * 0.85 + dyLight * dyLight * 1.15);
      const studioLight = (0.36 - lightFalloff) * 7.2;

      const edgeX = Math.min(x, cw - 1 - x);
      const vigX = edgeX < 120 ? 1 - edgeX / 120 : 0;
      const edgeVig = Math.max(vigX * vigX, vigY * vigY) * 10.5;

      const delta =
        cloud * 11.5 +
        felt * 4.8 +
        tooth2 * 3.8 +
        fine * 2.6 +
        laidWave +
        studioLight -
        edgeVig;

      const warmShift = edgeVig * 0.22 + (cloud < 0 ? -cloud * 3.0 : 0);
      const r = Math.max(0, Math.min(255, Math.round(245.5 + delta)));
      const g = Math.max(0, Math.min(255, Math.round(240.2 + delta - warmShift * 0.45)));
      const b = Math.max(0, Math.min(255, Math.round(227.5 + delta - warmShift * 1.15)));

      const idx = (rowOff + x) * 4;
      sd[idx] = r;
      sd[idx + 1] = g;
      sd[idx + 2] = b;
      sd[idx + 3] = 255;
    }
  }
  sctx.putImageData(sImg, 0, 0);

  // 2. Delicate embedded cotton & linen rag pulp fibers (seeded, zero flicker)
  const rng = mulberry32(seed + 9187);
  const fiberCount = Math.round((cw * ch) / 3100);
  sctx.save();
  sctx.lineCap = 'round';
  for (let i = 0; i < fiberCount; i++) {
    const x0 = rng() * cw;
    const y0 = rng() * ch;
    const len = 4.5 + rng() * 11.5;
    const ang = rng() * Math.PI * 2;
    const bend = (rng() - 0.5) * 4.2;
    const x2 = x0 + Math.cos(ang) * len;
    const y2 = y0 + Math.sin(ang) * len;
    const xm = (x0 + x2) * 0.5 - Math.sin(ang) * bend;
    const ym = (y0 + y2) * 0.5 + Math.cos(ang) * bend;

    const kind = rng();
    if (kind < 0.58) {
      sctx.strokeStyle = `rgba(176, 158, 130, ${(0.035 + rng() * 0.048).toFixed(3)})`;
    } else if (kind < 0.84) {
      sctx.strokeStyle = `rgba(255, 253, 246, ${(0.055 + rng() * 0.065).toFixed(3)})`;
    } else {
      sctx.strokeStyle = `rgba(138, 120, 96, ${(0.038 + rng() * 0.045).toFixed(3)})`;
    }
    sctx.lineWidth = 0.55 + rng() * 0.55;
    sctx.beginPath();
    sctx.moveTo(x0, y0);
    sctx.quadraticCurveTo(xm, ym, x2, y2);
    sctx.stroke();
  }

  const speckCount = Math.round((cw * ch) / 26000);
  for (let i = 0; i < speckCount; i++) {
    const sx = rng() * cw;
    const sy = rng() * ch;
    const sr = 0.5 + rng() * 0.75;
    sctx.fillStyle = `rgba(132, 115, 92, ${(0.045 + rng() * 0.055).toFixed(3)})`;
    sctx.beginPath();
    sctx.arc(sx, sy, sr, 0, Math.PI * 2);
    sctx.fill();
  }
  sctx.restore();

  // 3. Subtle warm archival inset plate border (refined monograph craftsmanship)
  sctx.save();
  const inset1 = 15;
  const inset2 = 20;
  sctx.strokeStyle = 'rgba(134, 118, 94, 0.22)';
  sctx.lineWidth = 1.0;
  sctx.strokeRect(inset1 + 0.5, inset1 + 0.5, cw - inset1 * 2 - 1, ch - inset1 * 2 - 1);

  sctx.strokeStyle = 'rgba(134, 118, 94, 0.10)';
  sctx.lineWidth = 0.75;
  sctx.strokeRect(inset2 + 0.5, inset2 + 0.5, cw - inset2 * 2 - 1, ch - inset2 * 2 - 1);

  const tick = 6;
  sctx.strokeStyle = 'rgba(122, 105, 82, 0.30)';
  sctx.lineWidth = 1.0;
  const corners: [number, number, number, number][] = [
    [inset1, inset1, 1, 1],
    [cw - inset1, inset1, -1, 1],
    [inset1, ch - inset1, 1, -1],
    [cw - inset1, ch - inset1, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    sctx.beginPath();
    sctx.moveTo(cx, cy + dy * tick);
    sctx.lineTo(cx, cy);
    sctx.lineTo(cx + dx * tick, cy);
    sctx.stroke();
  }

  // 4. Physical 300gsm sheet bevel & thickness rim
  sctx.strokeStyle = 'rgba(255, 253, 247, 0.82)';
  sctx.lineWidth = 1.6;
  sctx.beginPath();
  sctx.moveTo(1, ch - 2);
  sctx.lineTo(1, 1);
  sctx.lineTo(cw - 2, 1);
  sctx.stroke();

  sctx.strokeStyle = 'rgba(156, 140, 116, 0.58)';
  sctx.lineWidth = 1.8;
  sctx.beginPath();
  sctx.moveTo(cw - 1, 2);
  sctx.lineTo(cw - 1, ch - 1);
  sctx.lineTo(2, ch - 1);
  sctx.stroke();

  const botGrad = sctx.createLinearGradient(0, ch - 9, 0, ch);
  botGrad.addColorStop(0, 'rgba(148, 130, 104, 0)');
  botGrad.addColorStop(1, 'rgba(132, 114, 88, 0.18)');
  sctx.fillStyle = botGrad;
  sctx.fillRect(0, ch - 9, cw, 9);
  sctx.restore();

  // 5. Pre-bake the 2-tier physical drop-shadow & subtle warm desk halo ONCE into plateCanvas!
  // This eliminates ~20ms/frame of live CPU Gaussian blur on 1.2M pixels!
  const pctx = plateCanvas.getContext('2d');
  const pw = cw + SHADOW_PAD * 2;
  const ph = ch + SHADOW_PAD * 2;

  // Soft warm ambient halo right around the sheet edges (strictly contained inside SHADOW_PAD)
  const halo = pctx.createRadialGradient(pw * 0.5, ph * 0.5, Math.min(cw, ch) * 0.25, pw * 0.5, ph * 0.5, Math.max(pw, ph) * 0.56);
  halo.addColorStop(0, 'rgba(54, 46, 36, 0.28)');
  halo.addColorStop(0.75, 'rgba(30, 25, 20, 0.12)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  pctx.fillStyle = halo;
  pctx.fillRect(0, 0, pw, ph);

  // Two-tier physical studio drop shadow baked once
  pctx.save();
  pctx.shadowColor = 'rgba(0, 0, 0, 0.84)';
  pctx.shadowBlur = 32;
  pctx.shadowOffsetX = 0;
  pctx.shadowOffsetY = 14;
  pctx.fillStyle = '#E8DFCE';
  pctx.fillRect(SHADOW_PAD + 1, SHADOW_PAD + 1, cw - 2, ch - 2);

  // Contact shadow + 3px physical stacked-cotton-sheet bottom lip
  pctx.shadowColor = 'rgba(0, 0, 0, 0.62)';
  pctx.shadowBlur = 8;
  pctx.shadowOffsetY = 3;
  pctx.fillStyle = '#C9BEA8';
  pctx.fillRect(SHADOW_PAD + 1, SHADOW_PAD + ch - 1, cw - 2, 3.2);
  pctx.restore();

  // Composite the 300gsm cotton rag sheet cleanly into the center of the padded plate
  pctx.drawImage(sheetCanvas as unknown as CanvasImageSource, SHADOW_PAD, SHADOW_PAD);

  return {
    plate: plateCanvas as unknown as CanvasImageSource,
    toothTile,
    w: cw,
    h: ch,
    pad: SHADOW_PAD,
  };
}

export function getPaperSheet(w: number, h: number, seed = 22905): CachedPaperSheet | null {
  const key = `${Math.round(w)}x${Math.round(h)}:${seed}`;
  let hit = paperCache.get(key);
  if (!hit) {
    hit = buildPaperSheet(w, h, seed) ?? undefined;
    if (hit) {
      if (paperCache.size > 16) paperCache.clear();
      paperCache.set(key, hit);
    }
  }
  return hit ?? null;
}

// ---------------------------------------------------------------------------
// Paint Physical Archival Cotton Paper Card on Dark Velvet Desk (~0.5ms/frame!)
// ---------------------------------------------------------------------------
export function paintPaperSheet(
  g: CanvasRenderingContext2D,
  box: Bounds,
  alpha: number,
  seed = 22905,
): CachedPaperSheet | null {
  const a = clamp(alpha);
  if (a <= 0) return null;
  const [x, y, w, h] = box;
  const cached = getPaperSheet(w, h, seed);

  g.save();
  // Clip strictly above y=882 so bottom subtitle band y=890..1080 remains 100% pure #000000
  g.beginPath();
  g.rect(0, 0, 1920, 882);
  g.clip();

  g.globalAlpha = a;
  if (cached) {
    g.drawImage(
      cached.plate,
      x - cached.pad,
      y - cached.pad,
      w + cached.pad * 2,
      h + cached.pad * 2,
    );
  } else {
    g.fillStyle = '#F4EFE2';
    g.fillRect(x, y, w, h);
  }
  g.restore();
  return cached;
}

const toothPatternCache = new WeakMap<CanvasRenderingContext2D, CanvasPattern | null>();

/**
 * Ultra-fast tiled micro-tooth ink-absorption pass over the painted paper region:
 * lets microscopic cotton rag crests catch whisper-soft light across dark ink & washes.
 */
export function paintPaperToothOverlay(
  g: CanvasRenderingContext2D,
  box: Bounds,
  cached: CachedPaperSheet | null,
  alpha: number,
): void {
  if (!cached || alpha <= 0) return;
  const [x, y, w, h] = box;
  let pat = toothPatternCache.get(g);
  if (pat === undefined) {
    pat = g.createPattern(cached.toothTile, 'repeat');
    toothPatternCache.set(g, pat);
  }
  if (!pat) return;
  g.save();
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = clamp(alpha) * 0.24;
  g.translate(x, y);
  g.fillStyle = pat;
  g.fillRect(0, 0, w, h);
  g.restore();
}

// ---------------------------------------------------------------------------
// Watercolor / Calligraphy Highlighter Brush Wash (100% deterministic, multiply)
// ---------------------------------------------------------------------------
export type WatercolorOpts = {
  box: Bounds;
  color: string;
  a: number;
  t: number;
  seed?: number;
  style?: 'wash' | 'underline' | 'bar';
  pooling?: number;
};

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  const n = parseInt(clean.slice(0, 6), 16);
  if (!Number.isFinite(n)) return [76, 166, 200];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbaStr(rgb: [number, number, number], a: number): string {
  return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${clamp(a).toFixed(4)})`;
}

function darkenRgb(rgb: [number, number, number], factor: number): [number, number, number] {
  return [
    Math.round(rgb[0] * factor),
    Math.round(rgb[1] * factor),
    Math.round(rgb[2] * factor),
  ];
}

function buildOrganicRibbonPath(
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  ampY: number,
  ampX: number,
  vertical = false,
): Point[] {
  const rng = mulberry32(seed);
  const p1 = rng() * Math.PI * 2;
  const p2 = rng() * Math.PI * 2;
  const p3 = rng() * Math.PI * 2;
  const p4 = rng() * Math.PI * 2;
  const steps = Math.max(10, Math.min(28, Math.round((vertical ? h : w) / 18)));
  const top: Point[] = [];
  const bot: Point[] = [];

  if (!vertical) {
    for (let i = 0; i <= steps; i++) {
      const s = i / steps;
      const taper = Math.sin(s * Math.PI);
      const endPinch = 1 - 0.12 * Math.pow(Math.abs(2 * s - 1), 3);
      const px = x + w * s + (s === 0 || s === 1 ? (rng() - 0.5) * ampX : 0);
      const wyTop = (Math.sin(s * 5.2 + p1) * 0.62 + Math.sin(s * 11.7 + p2) * 0.38) * ampY * (0.45 + 0.55 * taper);
      const wyBot = (Math.sin(s * 4.9 + p3) * 0.62 + Math.sin(s * 10.9 + p4) * 0.38) * ampY * (0.45 + 0.55 * taper);
      const halfH = h * 0.5 * endPinch;
      const cy = y + h * 0.5;
      top.push([px, cy - halfH + wyTop]);
      bot.push([px, cy + halfH + wyBot]);
    }
  } else {
    for (let i = 0; i <= steps; i++) {
      const s = i / steps;
      const taper = Math.sin(s * Math.PI);
      const endPinch = 1 - 0.24 * Math.pow(Math.abs(2 * s - 1), 3);
      const py = y + h * s;
      const wxL = (Math.sin(s * 5.4 + p1) * 0.65 + Math.sin(s * 12.1 + p2) * 0.35) * ampY * (0.4 + 0.6 * taper);
      const wxR = (Math.sin(s * 4.7 + p3) * 0.65 + Math.sin(s * 11.3 + p4) * 0.35) * ampY * (0.4 + 0.6 * taper);
      const halfW = w * 0.5 * endPinch;
      const cx = x + w * 0.5;
      top.push([cx - halfW + wxL, py]);
      bot.push([cx + halfW + wxR, py]);
    }
  }
  return [...top, ...bot.reverse()];
}

function traceSmoothClosed(g: CanvasRenderingContext2D, pts: Point[]): void {
  if (pts.length < 3) return;
  const n = pts.length;
  g.beginPath();
  const startX = (pts[n - 1][0] + pts[0][0]) * 0.5;
  const startY = (pts[n - 1][1] + pts[0][1]) * 0.5;
  g.moveTo(startX, startY);
  for (let i = 0; i < n; i++) {
    const cur = pts[i];
    const next = pts[(i + 1) % n];
    g.quadraticCurveTo(cur[0], cur[1], (cur[0] + next[0]) * 0.5, (cur[1] + next[1]) * 0.5);
  }
  g.closePath();
}

export function paintWatercolor(g: CanvasRenderingContext2D, opts: WatercolorOpts): void {
  const a = clamp(opts.a);
  const t = clamp(opts.t);
  if (a <= 0.002 || t <= 0.004) return;

  const [x, y, w, h] = opts.box;
  const style = opts.style ?? 'wash';
  const seed = opts.seed ?? Math.round(x * 13 + y * 31 + w * 7 + h * 17);
  const pooling = opts.pooling ?? 1;
  const rgb = parseHexRgb(opts.color);
  const edgeRgb = darkenRgb(rgb, 0.72);
  const vertical = style === 'bar';

  g.save();
  g.globalCompositeOperation = 'multiply';

  // Smooth curved brush-tip sweep clip when animating (0 < t < 1)
  if (t < 0.998) {
    g.beginPath();
    if (!vertical) {
      const sweepX = x - 8 + (w + 16) * t;
      const curveBulge = Math.min(18, h * 0.28);
      g.moveTo(x - 16, y - 16);
      g.lineTo(sweepX, y - 16);
      g.quadraticCurveTo(sweepX + curveBulge, y + h * 0.5, sweepX - curveBulge * 0.35, y + h + 16);
      g.lineTo(x - 16, y + h + 16);
    } else {
      const sweepY = y - 8 + (h + 16) * t;
      const curveBulge = Math.min(14, w * 0.6);
      g.moveTo(x - 16, y - 16);
      g.lineTo(x + w + 16, y - 16);
      g.lineTo(x + w + 16, sweepY);
      g.quadraticCurveTo(x + w * 0.5, sweepY + curveBulge, x - 16, sweepY - curveBulge * 0.3);
    }
    g.closePath();
    g.clip();
  }

  if (style === 'underline') {
    // Organic watercolor/brush-pen tapered underline (3 layered passes + pigment end-pooling)
    const amp = Math.max(1.0, Math.min(2.4, h * 0.26));
    const passes = [
      {dy: 0.4, dh: h * 1.25, al: 0.13, s: seed + 11},
      {dy: -0.3, dh: h * 0.92, al: 0.24, s: seed + 29},
      {dy: 0.2, dh: h * 0.62, al: 0.26, s: seed + 47},
    ];
    for (const p of passes) {
      const pts = buildOrganicRibbonPath(x, y + p.dy, w, p.dh, p.s, amp, 2.2, false);
      traceSmoothClosed(g, pts);
      const grad = g.createLinearGradient(x, y, x + w, y);
      grad.addColorStop(0, rgbaStr(edgeRgb, a * p.al * (1 + 0.38 * pooling)));
      grad.addColorStop(0.14, rgbaStr(rgb, a * p.al));
      grad.addColorStop(0.55, rgbaStr(rgb, a * p.al * 0.92));
      grad.addColorStop(0.88, rgbaStr(rgb, a * p.al * 1.05));
      grad.addColorStop(1, rgbaStr(edgeRgb, a * p.al * (1 + 0.45 * pooling)));
      g.fillStyle = grad;
      g.fill();
    }
  } else if (style === 'bar') {
    // Vertical watercolor calligraphic accent bar with tapered bristle ends & wet pooling
    const amp = Math.max(0.7, Math.min(1.6, w * 0.2));
    const passes = [
      {dx: -0.5, dw: w * 1.28, al: 0.15, s: seed + 13},
      {dx: 0.2, dw: w * 0.96, al: 0.34, s: seed + 37},
      {dx: -0.1, dw: w * 0.68, al: 0.36, s: seed + 71},
    ];
    for (const p of passes) {
      const pts = buildOrganicRibbonPath(x + p.dx, y, p.dw, h, p.s, amp, 1.5, true);
      traceSmoothClosed(g, pts);
      const grad = g.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, rgbaStr(edgeRgb, a * p.al * (1 + 0.42 * pooling)));
      grad.addColorStop(0.16, rgbaStr(rgb, a * p.al));
      grad.addColorStop(0.5, rgbaStr(rgb, a * p.al * 0.88));
      grad.addColorStop(0.84, rgbaStr(rgb, a * p.al * 1.04));
      grad.addColorStop(1, rgbaStr(edgeRgb, a * p.al * (1 + 0.45 * pooling)));
      g.fillStyle = grad;
      g.fill();
    }
    // Delicate capillary drying rim along the vertical brush edge
    const rimPts = buildOrganicRibbonPath(x, y, w * 0.95, h, seed + 37, amp, 1.2, true);
    traceSmoothClosed(g, rimPts);
    g.strokeStyle = rgbaStr(edgeRgb, a * 0.24 * pooling);
    g.lineWidth = 1.1;
    g.stroke();
  } else {
    // 'wash': Translucent multi-pass watercolor highlighter band behind formulas or callouts
    const ampY = Math.max(1.6, Math.min(4.2, h * 0.055));
    // Outer feathered pigment bleed halo
    const bleedPts = buildOrganicRibbonPath(x - 4, y - 3, w + 8, h + 6, seed + 5, ampY * 1.2, 4, false);
    traceSmoothClosed(g, bleedPts);
    g.fillStyle = rgbaStr(rgb, a * 0.065);
    g.fill();

    // Three layered organic brush passes with subtle pressure variation & horizontal pooling
    const passes = [
      {dx: -1.5, dy: -1.2, dw: 3, dh: 2.2, al: 0.135, s: seed + 17},
      {dx: 1.0, dy: 0.9, dw: -2, dh: -1.5, al: 0.115, s: seed + 41},
      {dx: 0, dy: -0.4, dw: -4, dh: -4.0, al: 0.085, s: seed + 83},
    ];
    for (const p of passes) {
      const pts = buildOrganicRibbonPath(
        x + p.dx, y + p.dy, w + p.dw, h + p.dh, p.s, ampY, 3.2, false,
      );
      traceSmoothClosed(g, pts);
      const grad = g.createLinearGradient(x, y, x + w, y + h * 0.25);
      grad.addColorStop(0, rgbaStr(edgeRgb, a * p.al * (1 + 0.36 * pooling)));
      grad.addColorStop(0.12, rgbaStr(rgb, a * p.al * 0.95));
      grad.addColorStop(0.48, rgbaStr(rgb, a * p.al * 0.82));
      grad.addColorStop(0.86, rgbaStr(rgb, a * p.al * 0.98));
      grad.addColorStop(1, rgbaStr(edgeRgb, a * p.al * (1 + 0.42 * pooling)));
      g.fillStyle = grad;
      g.fill();
    }

    // Authentic capillary watercolor drying edge (subtle denser pigment ring at boundary)
    const rimPts = buildOrganicRibbonPath(x, y, w, h, seed + 17, ampY, 2.8, false);
    traceSmoothClosed(g, rimPts);
    g.strokeStyle = rgbaStr(edgeRgb, a * 0.20 * pooling);
    g.lineWidth = 1.4;
    g.stroke();
  }

  // Subtle fleeting wet-wash leading bead during active brush sweep (0.04 < t < 0.96)
  if (t > 0.04 && t < 0.96) {
    const wetA = Math.sin(t * Math.PI) * a * 0.28;
    if (!vertical) {
      const wx = x + w * t;
      const wg = g.createRadialGradient(wx, y + h * 0.5, 1, wx, y + h * 0.5, Math.max(12, h * 0.55));
      wg.addColorStop(0, rgbaStr(edgeRgb, wetA));
      wg.addColorStop(1, rgbaStr(rgb, 0));
      g.fillStyle = wg;
      g.fillRect(wx - h, y - 6, h * 2, h + 12);
    } else {
      const wy = y + h * t;
      const wg = g.createRadialGradient(x + w * 0.5, wy, 1, x + w * 0.5, wy, Math.max(10, w * 2.2));
      wg.addColorStop(0, rgbaStr(edgeRgb, wetA));
      wg.addColorStop(1, rgbaStr(rgb, 0));
      g.fillStyle = wg;
      g.fillRect(x - 14, wy - 14, w + 28, 28);
    }
  }

  g.restore();
}

// ---------------------------------------------------------------------------
// Hand-Drafted Fountain-Pen Ink Lines, Curves & Calligraphic Arrowheads
// ---------------------------------------------------------------------------
function drawCalligraphicArrowhead(
  g: CanvasRenderingContext2D,
  tipX: number,
  tipY: number,
  angle: number,
  size: number,
  color: string,
  alpha: number,
): void {
  const len = size;
  const spread = 0.44;
  const back = len * 0.72;
  const xL = tipX - len * Math.cos(angle - spread);
  const yL = tipY - len * Math.sin(angle - spread);
  const xR = tipX - len * Math.cos(angle + spread);
  const yR = tipY - len * Math.sin(angle + spread);
  const xMid = tipX - back * Math.cos(angle);
  const yMid = tipY - back * Math.sin(angle);

  g.save();
  g.globalAlpha = alpha;
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(tipX, tipY);
  g.quadraticCurveTo(
    tipX - len * 0.45 * Math.cos(angle - spread * 0.65),
    tipY - len * 0.45 * Math.sin(angle - spread * 0.65),
    xL,
    yL,
  );
  g.quadraticCurveTo(xMid, yMid, xR, yR);
  g.quadraticCurveTo(
    tipX - len * 0.45 * Math.cos(angle + spread * 0.65),
    tipY - len * 0.45 * Math.sin(angle + spread * 0.65),
    tipX,
    tipY,
  );
  g.closePath();
  g.fill();
  g.restore();
}

export function drawWetInkGlint(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  inkColor: string,
  intensity: number,
  radius = 7,
): void {
  const k = clamp(intensity);
  if (k <= 0.01) return;
  const rgb = parseHexRgb(inkColor);
  g.save();
  // Soft wet-ink pooling halo (multiply)
  g.globalCompositeOperation = 'multiply';
  const pool = g.createRadialGradient(x, y, 0.5, x, y, radius * 1.45);
  pool.addColorStop(0, rgbaStr(rgb, k * 0.30));
  pool.addColorStop(1, rgbaStr(rgb, 0));
  g.fillStyle = pool;
  g.beginPath();
  g.arc(x, y, radius * 1.45, 0, Math.PI * 2);
  g.fill();

  // Fleeting warm specular reflection on wet liquid ink at the moving nib tip
  g.globalCompositeOperation = 'source-over';
  const sheen = g.createRadialGradient(x - 0.8, y - 0.8, 0.2, x, y, radius * 0.85);
  sheen.addColorStop(0, `rgba(255, 252, 242, ${(k * 0.72).toFixed(3)})`);
  sheen.addColorStop(0.45, `rgba(255, 245, 218, ${(k * 0.30).toFixed(3)})`);
  sheen.addColorStop(1, 'rgba(255, 245, 218, 0)');
  g.fillStyle = sheen;
  g.beginPath();
  g.arc(x, y, radius * 0.85, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

export type InkLineOpts = {
  dots: [number, number, number, number];
  color: string;
  st: number;
  a: number;
  t?: number;
  arrow?: boolean;
  dashed?: boolean;
  seed?: number;
  wobble?: number;
  wetTip?: boolean;
};

export function paintInkLine(g: CanvasRenderingContext2D, opts: InkLineOpts): void {
  const a = clamp(opts.a);
  const t = clamp(opts.t ?? 1);
  if (a <= 0.002 || t <= 0.004) return;
  const [x0, y0, x1, y1] = opts.dots;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 1) return;

  const seed = opts.seed ?? Math.round(x0 * 7 + y0 * 19 + x1 * 11 + y1 * 29);
  const rng = mulberry32(seed);
  const p1 = rng() * Math.PI * 2;
  const p2 = rng() * Math.PI * 2;
  const wobble = opts.wobble ?? 0.65;
  const nx = -dy / len;
  const ny = dx / len;
  const steps = Math.max(8, Math.min(48, Math.round(len / 18)));
  const maxStep = steps * t;

  const pts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const s = Math.min(t, i / steps);
    const env = Math.sin(s * Math.PI);
    const disp = (Math.sin(s * 6.3 + p1) * 0.65 + Math.sin(s * 14.1 + p2) * 0.35) * wobble * env;
    pts.push([x0 + dx * s + nx * disp, y0 + dy * s + ny * disp]);
    if (i >= maxStep) break;
  }
  if (pts.length < 2) return;

  g.save();
  g.globalCompositeOperation = 'multiply';
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.setLineDash(opts.dashed ? [11, 8] : []);

  // Subtle ink-bleed feather under-pass
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.strokeStyle = opts.color;
  g.globalAlpha = a * 0.16;
  g.lineWidth = opts.st * 1.45;
  g.stroke();

  // Crisp core fountain-pen ink pass
  g.globalAlpha = a * 0.96;
  g.lineWidth = opts.st;
  g.stroke();
  g.setLineDash([]);

  const tip = pts[pts.length - 1];
  const prev = pts[Math.max(0, pts.length - 2)];
  if (opts.arrow && t > 0.12) {
    const ang = Math.atan2(tip[1] - prev[1], tip[0] - prev[0]);
    const headScale = Math.min(1, (t - 0.12) / 0.2);
    drawCalligraphicArrowhead(g, tip[0], tip[1], ang, (11.5 + opts.st * 1.6) * headScale, opts.color, a * 0.98);
  }
  g.restore();

  if (opts.wetTip !== false && t > 0.03 && t < 0.97) {
    drawWetInkGlint(g, tip[0], tip[1], opts.color, Math.sin(t * Math.PI) * a, 5.5 + opts.st);
  }
}

export type InkBezierOpts = {
  p0: Point;
  c1: Point;
  c2: Point;
  p1: Point;
  color: string;
  st: number;
  a: number;
  t?: number;
  arrow?: boolean;
  dashed?: boolean;
  seed?: number;
  wobble?: number;
  wetTip?: boolean;
};

export function paintInkBezier(g: CanvasRenderingContext2D, opts: InkBezierOpts): void {
  const a = clamp(opts.a);
  const t = clamp(opts.t ?? 1);
  if (a <= 0.002 || t <= 0.004) return;
  const {p0, c1, c2, p1} = opts;
  const seed = opts.seed ?? Math.round(p0[0] * 11 + p0[1] * 23 + p1[0] * 7 + p1[1] * 31);
  const rng = mulberry32(seed);
  const ph1 = rng() * Math.PI * 2;
  const ph2 = rng() * Math.PI * 2;
  const wobble = opts.wobble ?? 1.05;
  const steps = 44;

  const evalCubic = (u: number): [number, number, number, number] => {
    const v = 1 - u;
    const x = v * v * v * p0[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * p1[0];
    const y = v * v * v * p0[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * p1[1];
    const tx = 3 * v * v * (c1[0] - p0[0]) + 6 * v * u * (c2[0] - c1[0]) + 3 * u * u * (p1[0] - c2[0]);
    const ty = 3 * v * v * (c1[1] - p0[1]) + 6 * v * u * (c2[1] - c1[1]) + 3 * u * u * (p1[1] - c2[1]);
    return [x, y, tx, ty];
  };

  const pts: Point[] = [];
  let lastAng = 0;
  for (let i = 0; i <= steps; i++) {
    const u = Math.min(t, (i / steps) * t);
    const [bx, by, tx, ty] = evalCubic(u);
    const tl = Math.hypot(tx, ty) || 1;
    const nx = -ty / tl;
    const ny = tx / tl;
    const env = Math.sin(u * Math.PI);
    const disp = (Math.sin(u * 7.5 + ph1) * 0.65 + Math.sin(u * 15.3 + ph2) * 0.35) * wobble * env;
    pts.push([bx + nx * disp, by + ny * disp]);
    lastAng = Math.atan2(ty, tx);
  }
  if (pts.length < 2) return;

  g.save();
  g.globalCompositeOperation = 'multiply';
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.setLineDash(opts.dashed ? [12, 8] : []);

  // Soft ink absorption halo pass
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.strokeStyle = opts.color;
  g.globalAlpha = a * 0.16;
  g.lineWidth = opts.st * 1.48;
  g.stroke();

  // Crisp core calligraphic ink stroke
  g.globalAlpha = a * 0.96;
  g.lineWidth = opts.st;
  g.stroke();
  g.setLineDash([]);

  const tip = pts[pts.length - 1];
  if (opts.arrow && t > 0.12) {
    const headScale = Math.min(1, (t - 0.12) / 0.22);
    drawCalligraphicArrowhead(g, tip[0], tip[1], lastAng, (13 + opts.st * 1.8) * headScale, opts.color, a * 0.98);
  }
  g.restore();

  if (opts.wetTip !== false && t > 0.03 && t < 0.97) {
    drawWetInkGlint(g, tip[0], tip[1], opts.color, Math.sin(t * Math.PI) * a, 6 + opts.st);
  }
}

/**
 * Hand-drawn scholarly double booktabs rule (classic archival treatise horizontal separator:
 * crisp primary ink rule + whisper-thin companion hairline with subtle nib wobble).
 */
export function paintBooktabsRule(
  g: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  y: number,
  color: string,
  a: number,
  t = 1,
  double = true,
  seed = 101,
): void {
  paintInkLine(g, {
    dots: [x0, y, x1, y],
    color,
    st: double ? 2.1 : 1.6,
    a,
    t,
    wobble: 0.42,
    seed,
    wetTip: true,
  });
  if (double) {
    paintInkLine(g, {
      dots: [x0 + 2, y + 4.2, x1 - 2, y + 4.2],
      color,
      st: 0.78,
      a: a * 0.56,
      t: clamp((t - 0.06) / 0.94),
      wobble: 0.35,
      seed: seed + 17,
      wetTip: false,
    });
  }
}
