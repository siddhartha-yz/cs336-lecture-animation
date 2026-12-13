#!/usr/bin/env node
/**
 * Runtime Hard Gate for True 3B1B Studio:
 *  1. TypeScript strict typecheck (tsc --noEmit) on project + core
 *  2. 60fps Frame-Clock & Hard-Cut Verification (0 unexpected hard cuts, y <= 890, tex bounds/write/palette)
 *  3. 0.25s Full-Film g.tex / g.text Bounding-Box Collision X-Ray (HARD FAIL on sustained distinct-label overlap)
 *  4. Native Skia Pixel Gate:
 *     - y = 890..1080 subtitle band spotless #000000 (0 non-black px)
 *     - Question pre-hold (880..1040, 770..885) timer zone spotless #000000
 *     - 60-frame static-shimmer = 0 (px(delta >= 8) = 0) on cotton-paper plates & settled question holds
 */
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STUDIO_ROOT = path.resolve(__dirname, '..');
const require = createRequire(path.join(STUDIO_ROOT, 'package.json'));
const {build} = require('esbuild');
const canvasPkg = require('@napi-rs/canvas');
const {createCanvas, GlobalFonts, Path2D} = canvasPkg;

if (!globalThis.Path2D && Path2D) globalThis.Path2D = Path2D;
globalThis.__skiaCreateCanvas = createCanvas;

const projectDir = path.resolve(process.argv[2] || '');
if (!projectDir || !fs.existsSync(projectDir)) {
  console.error('Usage: check_runtime.mjs <project_dir>');
  process.exit(2);
}

// Register bundled studio fonts
const fontDir = path.join(STUDIO_ROOT, 'assets', 'fonts');
const fontMap = [
  ['Film Latin', 'lmroman12-regular.otf'],
  ['Film Latin', 'lmroman12-bold.otf'],
  ['Film Mono', 'mono.ttf'],
  ['Film Symbol', 'symbols-mono.woff'],
  ['Film Globe', 'emoji-mono.woff'],
];
for (const [fam, file] of fontMap) {
  const fp = path.join(fontDir, file);
  if (fs.existsSync(fp)) GlobalFonts.registerFromPath(fp, fam);
}

// 1. Strict TypeScript check on project acts + studio core
const tmpDir = path.join(projectDir, '.cache');
fs.mkdirSync(tmpDir, {recursive: true});
const tsConfigPath = path.join(tmpDir, 'tsconfig.check.json');
fs.writeFileSync(
  tsConfigPath,
  JSON.stringify(
    {
      extends: path.join(STUDIO_ROOT, 'tsconfig.json'),
      include: [
        path.join(STUDIO_ROOT, 'core/**/*.ts'),
        path.join(projectDir, 'acts/**/*.ts'),
      ],
    },
    null,
    2,
  ),
);
const tscBin = path.join(STUDIO_ROOT, 'node_modules', '.bin', 'tsc');
const tscRes = spawnSync(tscBin, ['-p', tsConfigPath, '--noEmit'], {encoding: 'utf8'});
if (tscRes.status !== 0) {
  console.error('TYPECHECK FAILED:\n' + (tscRes.stdout || '') + (tscRes.stderr || ''));
  process.exit(1);
}
console.log('[1/4] TypeScript strict check: PASS');

// 2. Bundle project runtime via esbuild
const entryTs = path.join(tmpDir, 'check-entry.ts');
const outCjs = path.join(tmpDir, 'check-runtime.cjs');
fs.writeFileSync(
  entryTs,
  `
  export * from ${JSON.stringify(path.join(STUDIO_ROOT, 'core', 'index.ts'))};
  export * as proj from ${JSON.stringify(path.join(projectDir, 'acts', 'index.ts'))};
`,
);
await build({
  entryPoints: [entryTs],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile: outCjs,
  logLevel: 'silent',
});

const mod = require(outCjs);
const {
  PALETTE: P,
  PAPER_EDGE,
  PAPER_INK,
  ART_BOTTOM,
  W,
  H,
  compileTex,
  texBounds,
  pictureFrames,
  paint,
  getHardSwitchesForScene,
  createStoryRuntime,
  proj,
} = mod;

const runtime = createStoryRuntime(proj.actCuts, proj.actPainters);
const palette = new Set(Object.values(P));
const paperPalette = new Set([...Object.values(P), ...Object.values(PAPER_INK)]);
const rawMathSub = /[A-Za-zΑ-Ωα-ω\u2032]_(?:[A-Za-z0-9Α-Ωα-ω]|\()/u;
const rawMathSup = /\^(?:[A-Za-z0-9Α-Ωα-ω\-\u2212+]|\()/u;
const hanRe = /\p{Script=Han}/u;

// Verify locked frame alignment against voice-manifest.json
const manifest = JSON.parse(fs.readFileSync(path.join(projectDir, 'intake', 'voice-manifest.json'), 'utf8'));
const manifestById = Object.fromEntries(manifest.cues.map(c => [c.id, c]));

const errors = [];
let totalScenes = 0;
let totalFrames = 0;
const paperScenes = [];
const questionScenes = [];
const allShots = [];

for (let actIdx = 0; actIdx < runtime.actCuts.length; actIdx++) {
  const act = actIdx + 1;
  const cut = runtime.actCuts[actIdx];
  const table = runtime.actRows[actIdx];
  const painter = runtime.actPainters[act];

  for (const shot of cut.scenes) {
    totalScenes++;
    const mc = manifestById[shot.id];
    if (!mc) {
      errors.push(`[CLOCK] Act ${act} ${shot.id}: missing from intake/voice-manifest.json`);
      continue;
    }
    if (shot.frames !== mc.frames || (shot.holdFrames ?? 0) !== (mc.holdFrames ?? 0)) {
      errors.push(
        `[CLOCK] Act ${act} ${shot.id}: cut.json frames=${shot.frames}/hold=${shot.holdFrames ?? 0} != manifest ${mc.frames}/${mc.holdFrames ?? 0}`,
      );
    }
    const len = pictureFrames(shot);
    totalFrames += len;
    allShots.push({act, shot, table, len});

    // Hard-cut check
    const cuts = getHardSwitchesForScene(painter, shot, table, true, act);
    if (cuts.length > 0) {
      errors.push(`[HARD-CUT] Act ${act} ${shot.id}: unexpected hard switches at frames ${cuts.join(', ')}`);
    }

    // Frame-level geometry, palette, tex, timer & bounds check (sample every 5f + boundaries + hold)
    const sampleSet = new Set([0, 1, Math.max(0, shot.frames - 1), Math.max(0, len - 1)]);
    for (let f = 0; f < len; f += 5) sampleSet.add(f);
    if (shot.kind === 'question') {
      sampleSet.add(shot.frames);
      sampleSet.add(Math.min(len - 1, shot.frames + 60));
      questionScenes.push({act, shot, table, len});
    }

    let isPaper = false;
    const texHalfStart = new Map();
    for (const f of [...sampleSet].sort((a, b) => a - b)) {
      const where = `Act ${act} ${shot.id}+${f}`;
      const ps = runtime.posesFor(shot, f, table, true, act);
      let timers = 0;
      const seenHalf = new Set();
      for (const {marks, camera: c} of ps) {
        const scale = c?.scale ?? 1;
        const dx = c ? c.dx + (1 - scale) * c.pivot[0] : 0;
        const dy = c ? c.dy + (1 - scale) * c.pivot[1] : 0;
        let onPaper = false;
        for (const m of marks) {
          if (m.kind === 'rect' && m.material === 'paper') {
            onPaper = true;
            if (f >= 45) isPaper = true;
          }
          const allowed = onPaper ? paperPalette : palette;
          if (!Number.isFinite(m.a) || m.a < 0 || m.a > 1) errors.push(`[ALPHA] ${where}: invalid opacity ${m.a}`);
          if (m.kind === 'arc' && m.timer) timers++;
          if (m.a <= 0) continue;
          if ('color' in m && !allowed.has(m.color)) errors.push(`[PALETTE] ${where}: non-palette ink ${m.color}`);
          if (m.kind === 'text') {
            if (hanRe.test(m.value)) errors.push(`[V4-NO-CJK] ${where}: CJK text "${m.value}"`);
            if (m.size < (m.role === 'source' ? 18 : 20)) errors.push(`[SIZE] ${where}: undersized text ${m.size}`);
            if (m.font !== 'mono' && m.role !== 'source' && (rawMathSub.test(m.value) || rawMathSup.test(m.value))) {
              errors.push(`[TEX-RAW] ${where}: raw ASCII math in g.text "${m.value}" (use g.tex)`);
            }
            const bot = dy + (m.y + m.size * 0.63) * scale;
            if (bot > ART_BOTTOM) errors.push(`[BOUNDS] ${where}: text "${m.value}" exceeds y=${ART_BOTTOM} (${bot.toFixed(1)})`);
          }
          if (m.kind === 'tex') {
            if (hanRe.test(m.latex)) errors.push(`[TEX-CJK] ${where}: CJK in g.tex`);
            if (m.write > 0.01 && m.write < 0.99) {
              if (f === 0) errors.push(`[TEX-WRITE-FLOOR] ${where}: tex starts half-written at f=0`);
              seenHalf.add(m.latex);
              if (!texHalfStart.has(m.latex)) texHalfStart.set(m.latex, f);
              else if (f - texHalfStart.get(m.latex) > 155) {
                errors.push(`[TEX-STALL] ${where}: tex stalled half-written >2.5s: ${m.latex.slice(0, 40)}`);
              }
            }
            const compiled = compileTex(m.latex);
            if (!compiled.glyphs.length) errors.push(`[TEX-EMPTY] ${where}: empty tex glyphs ${m.latex}`);
            const [tx0, ty0, tx1, ty1] = texBounds(m.latex, m.x, m.y, m.size, m.align);
            if (dx + tx0 * scale < 24 || dx + tx1 * scale > W - 24 || dy + ty0 * scale < 0 || dy + ty1 * scale > ART_BOTTOM) {
              errors.push(
                `[BOUNDS] ${where}: tex out of safe bounds [${(dx+tx0*scale).toFixed(0)},${(dy+ty0*scale).toFixed(0)}..${(dx+tx1*scale).toFixed(0)},${(dy+ty1*scale).toFixed(0)}]: ${m.latex.slice(0, 40)}`,
              );
            }
          }
        }
      }
      for (const k of [...texHalfStart.keys()]) if (!seenHalf.has(k)) texHalfStart.delete(k);
      const inHold = shot.kind === 'question' && f >= shot.frames;
      if (timers !== (inHold ? 1 : 0)) {
        errors.push(`[TIMER] ${where}: expected ${inHold ? 1 : 0} countdown timer(s), got ${timers}`);
      }
    }
    if (isPaper) paperScenes.push({act, shot, table, len});
  }
}

if (errors.length) {
  console.error(`[2/4] Frame/Hard-Cut/Bounds check FAILED (${errors.length} errors):`);
  for (const e of errors.slice(0, 25)) console.error('  -', e);
  process.exit(1);
}
console.log(`[2/4] Frame-clock, hard-cuts & bounds check: PASS (${totalScenes} scenes, ${totalFrames} frames)`);

// 3. 0.25s Full-Film g.tex / g.text Bounding-Box Collision X-Ray
const measureCv = createCanvas(64, 64);
const mCtx = measureCv.getContext('2d');
const collisionHits = new Map();
let globalAcc = 0;

for (const {act, shot, table, len} of allShots) {
  for (let f = 30; f < len; f += 15) {
    const ps = runtime.posesFor(shot, f, table, true, act);
    const boxes = [];
    for (const {marks, camera: c} of ps) {
      const scale = c?.scale ?? 1;
      const dx = c ? c.dx + (1 - scale) * c.pivot[0] : 0;
      const dy = c ? c.dy + (1 - scale) * c.pivot[1] : 0;
      for (const m of marks) {
        if (m.a < 0.25) continue;
        if (m.kind === 'tex' && m.write > 0.05) {
          const [tx0, ty0, tx1, ty1] = texBounds(m.latex, m.x, m.y, m.size, m.align);
          boxes.push({
            label: m.latex.replace(/\\textcolor\{[^}]+\}/g, '').trim(),
            x0: dx + tx0 * scale,
            y0: dy + ty0 * scale,
            x1: dx + tx1 * scale,
            y1: dy + ty1 * scale,
          });
        } else if (m.kind === 'text' && m.value?.trim()) {
          const fam = m.font === 'mono' ? '"Film Mono", monospace' : '"Film Latin", serif';
          mCtx.font = `${m.weight ?? 400} ${m.size}px ${fam}`;
          const w = mCtx.measureText(m.value).width;
          const h = m.size * 0.90;
          const x0 = m.align === 'right' ? m.x - w : m.align === 'left' ? m.x : m.x - w / 2;
          boxes.push({
            label: m.value.trim(),
            x0: dx + x0 * scale,
            y0: dy + (m.y - h * 0.50) * scale,
            x1: dx + (x0 + w) * scale,
            y1: dy + (m.y + h * 0.48) * scale,
          });
        }
      }
    }
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const A = boxes[i];
        const B = boxes[j];
        if (A.label === B.label) continue;
        const ox = Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0);
        const oy = Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0);
        if (ox > 4 && oy > 4) {
          const areaA = Math.max(1, (A.x1 - A.x0) * (A.y1 - A.y0));
          const areaB = Math.max(1, (B.x1 - B.x0) * (B.y1 - B.y0));
          const frac = (ox * oy) / Math.min(areaA, areaB);
          if (frac >= 0.08) {
            const pair = A.label < B.label ? `${A.label} || ${B.label}` : `${B.label} || ${A.label}`;
            const key = `${act}|${shot.id}|${pair}`;
            const prev = collisionHits.get(key);
            if (!prev) {
              collisionHits.set(key, {
                act,
                scene: shot.id,
                firstF: f,
                lastF: f,
                count: 1,
                maxFrac: frac,
                globalSec: (globalAcc + f) / 60,
                a: A.label.slice(0, 42),
                b: B.label.slice(0, 42),
              });
            } else {
              prev.lastF = f;
              prev.count++;
              prev.maxFrac = Math.max(prev.maxFrac, frac);
            }
          }
        }
      }
    }
  }
  globalAcc += len;
}

// Fail on any sustained overlap (>= 2 samples = >= 0.50s) or severe single-sample overlap (>= 35%)
const realOverlaps = [...collisionHits.values()].filter(h => h.count >= 2 || h.maxFrac >= 0.35);
if (realOverlaps.length) {
  console.error(`[3/4] 0.25s Collision X-Ray FAILED (${realOverlaps.length} overlap(s)):`);
  for (const h of realOverlaps) {
    const mm = String(Math.floor(h.globalSec / 60)).padStart(2, '0');
    const ss = (h.globalSec % 60).toFixed(1).padStart(4, '0');
    console.error(
      `  - Act ${h.act} ${h.scene} @ ${mm}:${ss} (f=${h.firstF}..${h.lastF}, ${(h.maxFrac * 100).toFixed(0)}%): "${h.a}" <-> "${h.b}"`,
    );
  }
  process.exit(1);
}
console.log('[3/4] 0.25s Full-Film Collision X-Ray: PASS (0 overlaps)');

// 4. Native Skia Pixel Gate: subtitle band clearance, question timer clearance & 60f static shimmer
const cv = createCanvas(W, H);
const ctx = cv.getContext('2d');
const pixelErrors = [];

function renderFrameRgba(act, shot, table, f) {
  const ps = runtime.posesFor(shot, f, table, true, act);
  paint(ctx, ps, W, H);
  // Copy only once into Uint8Array from zero-copy Skia buffer when comparing two frames
  return Uint8Array.from(cv.data());
}

function countNonBlack(rgba, x0, y0, x1, y1, thresh = 12) {
  let bad = 0;
  for (let y = y0; y < y1; y++) {
    let rowOff = (y * W + x0) * 4;
    for (let x = x0; x < x1; x++) {
      if (rgba[rowOff] > thresh || rgba[rowOff + 1] > thresh || rgba[rowOff + 2] > thresh) bad++;
      rowOff += 4;
    }
  }
  return bad;
}

function maxPixelDiff(a, b, excludeBox = null) {
  let maxD = 0;
  let countGe8 = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (excludeBox && x >= excludeBox[0] && x <= excludeBox[2] && y >= excludeBox[1] && y <= excludeBox[3]) {
        continue;
      }
      const idx = (y * W + x) * 4;
      const d = Math.max(Math.abs(a[idx] - b[idx]), Math.abs(a[idx + 1] - b[idx + 1]), Math.abs(a[idx + 2] - b[idx + 2]));
      if (d > maxD) maxD = d;
      if (d >= 8) countGe8++;
    }
  }
  return {maxD, countGe8};
}

// Check subtitle band y=892..1080 on settled frame of EVERY scene
for (const {act, shot, table} of allShots) {
  const fProbe = Math.max(0, shot.frames - 45);
  const rgba = renderFrameRgba(act, shot, table, fProbe);
  const subBad = countNonBlack(rgba, 0, 892, W, H, 12);
  if (subBad > 0) {
    pixelErrors.push(`[SUBTITLE-BAND] Act ${act} ${shot.id}+${fProbe}: ${subBad} non-black px inside y=892..1080`);
  }
}

// Check question pre-hold timer clearance (880..1040, 770..885) + 60f hold static shimmer
for (const {act, shot, table, len} of questionScenes) {
  const fPre = Math.max(0, shot.frames - 1);
  const preRgba = renderFrameRgba(act, shot, table, fPre);
  const timerBad = countNonBlack(preRgba, 880, 770, 1040, 885, 12);
  if (timerBad > 0) {
    pixelErrors.push(`[TIMER-CLEARANCE] Act ${act} ${shot.id}+${fPre}: ${timerBad} non-black px inside timer zone (880..1040, 770..885)`);
  }
  if (len >= shot.frames + 90) {
    const h1 = renderFrameRgba(act, shot, table, shot.frames + 15);
    const h2 = renderFrameRgba(act, shot, table, shot.frames + 75);
    const {maxD, countGe8} = maxPixelDiff(h1, h2, [880, 765, 1040, 890]);
    if (countGe8 > 0) {
      pixelErrors.push(`[STATIC-SHIMMER] Act ${act} ${shot.id} question hold: ${countGe8} px shifted (maxDelta=${maxD})`);
    }
  }
}

// Check 60-frame static shimmer on cotton-paper plates (last settled window)
for (const {act, shot, table} of paperScenes) {
  const f2 = Math.max(60, shot.frames - 40);
  const f1 = Math.max(0, f2 - 60);
  const r1 = renderFrameRgba(act, shot, table, f1);
  const r2 = renderFrameRgba(act, shot, table, f2);
  const {maxD, countGe8} = maxPixelDiff(r1, r2);
  if (countGe8 > 0) {
    pixelErrors.push(`[STATIC-SHIMMER] Act ${act} ${shot.id} cotton-paper plate (f=${f1}..${f2}): ${countGe8} px shifted (maxDelta=${maxD})`);
  }
}

if (pixelErrors.length) {
  console.error(`[4/4] Native Skia Pixel Gate FAILED (${pixelErrors.length} error(s)):`);
  for (const e of pixelErrors) console.error('  -', e);
  process.exit(1);
}
console.log(
  `[4/4] Native Skia Pixel Gate: PASS (${allShots.length} scenes subtitle-band spotless, ${questionScenes.length} question hold(s) spotless, ${paperScenes.length} paper plate(s) 60f shimmer=0)`,
);
