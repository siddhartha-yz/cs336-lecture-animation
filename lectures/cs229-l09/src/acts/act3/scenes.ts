// Stanford CS229 L09 · Act 3 (General Modular Backpropagation, Memory & Systems Dependencies)
// TRUE 3Blue1Brown v4 Pure-English Gold Standard:
//   1) ZERO Chinese/CJK characters anywhere on canvas (including cotton-paper plate s06).
//   2) ZERO idle camera oscillation or idle sine wobble -> 60-frame static-shimmer = 0 on settled windows.
//   3) ZERO PPT headers, ZERO bottom banners, ZERO bilingualAnchor(), ZERO g.glass(), ZERO raw ASCII math.
//   4) Museum-grade 300gsm archival cotton-paper Figure 7.5 plate on s06 + 3D HBM activation stack on s07.
import {
  drawGrid3D,
  drawSurfaces3D,
  makeCam3D,
  type Cam3D,
  type Surface3DSpec,
  type Vec3,
} from '../../cinema3d';
import {
  crossfade,
  cueFrame,
  drawGlowDot,
  drawRing,
  offAt,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  ATOMIC_GATES,
  HBM_SLABS,
  MACRO_CLUSTERS,
  MICRO_NODES,
  MLP_BLOCKS,
  PIPELINE_BLOCKS,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Shared Pure-Geometry Helpers (100% PALETTE / PAPER_INK compliant, 0 shimmer)
// ---------------------------------------------------------------------------

/** Draws an iconic crisp vector glyph inside a neural-network module card. */
function drawModuleInterior(
  g: Stage,
  kind: 'mm' | 'sigma' | 'conv' | 'ln' | 'loss',
  cx: number,
  cy: number,
  w: number,
  h: number,
  color: string,
  a: number,
): void {
  if (a <= 0.01) return;
  const subA = a * 0.42;
  if (kind === 'mm') {
    const gw = w * 0.48;
    const gh = h * 0.34;
    const x0 = cx - gw * 0.5;
    const y0 = cy - gh * 0.5;
    for (let i = 0; i <= 4; i++) {
      const gx = mix(x0, x0 + gw, i / 4);
      g.line([gx, y0, gx, y0 + gh], color, 1.0, subA);
    }
    for (let j = 0; j <= 3; j++) {
      const gy = mix(y0, y0 + gh, j / 3);
      g.line([x0, gy, x0 + gw, gy], color, 1.0, subA);
    }
  } else if (kind === 'sigma') {
    const pts: Point[] = [];
    const spanX = w * 0.54;
    const spanY = h * 0.28;
    for (let i = 0; i <= 28; i++) {
      const u = i / 28;
      const z = mix(-4.5, 4.5, u);
      const s = 1 / (1 + Math.exp(-z));
      pts.push([cx + (u - 0.5) * spanX, cy + (0.5 - s) * spanY]);
    }
    g.path(pts, color, 2.0, a * 0.55, false, false, 4);
  } else if (kind === 'conv') {
    const s = Math.min(w, h) * 0.26;
    const x0 = cx - s * 1.15;
    const y0 = cy - s * 0.55;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        g.rect([x0 + c * (s * 0.38), y0 + r * (s * 0.38), s * 0.34, s * 0.34], color, 1.1, subA);
      }
    }
    const rx = cx + s * 0.35;
    const ry = cy - s * 0.18;
    g.line([x0 + s * 1.14, y0 + s * 0.55, rx, ry + s * 0.18], P.gold, 1.3, a * 0.45, true);
    g.rect([rx + 4, ry, s * 0.42, s * 0.42], P.gold, 1.5, a * 0.55);
  } else if (kind === 'ln') {
    const bars = [0.42, 0.78, 1.0, 0.78, 0.42];
    const bw = (w * 0.44) / bars.length;
    const bx0 = cx - (bw * bars.length) * 0.5;
    const baseY = cy + h * 0.16;
    for (let i = 0; i < bars.length; i++) {
      const bh = h * 0.28 * bars[i];
      g.data([bx0 + i * bw + 3, baseY - bh, bw - 6, bh], color, subA * 0.85);
    }
    g.line([bx0 - 6, baseY, bx0 + bw * bars.length + 6, baseY], color, 1.2, subA);
  } else if (kind === 'loss') {
    const pts: Point[] = [];
    const spanX = w * 0.54;
    const spanY = h * 0.26;
    for (let i = 0; i <= 26; i++) {
      const u = i / 26;
      const z = mix(-1, 1, u);
      pts.push([cx + z * spanX * 0.5, cy + spanY * 0.5 - z * z * spanY]);
    }
    g.path(pts, color, 2.0, a * 0.58, false, false, 4);
    g.dot(cx, cy + spanY * 0.5, 3.5, P.gold, a * 0.72);
  }
}

/** Smooth vector pillar representing an activation vector u^{[i]} or input x. */
function drawVectorPillar(
  g: Stage,
  cx: number,
  cy: number,
  w: number,
  h: number,
  cells: number,
  color: string,
  a: number,
  glow = 6,
  main = true,
): void {
  if (a <= 0.01) return;
  const x0 = cx - w * 0.5;
  const y0 = cy - h * 0.5;
  g.gradRect([x0, y0, w, h], color, P.bg, {dir: 'y', line: color, st: 2.0, a: a * 0.9, glow, main});
  for (let i = 1; i < cells; i++) {
    const yy = mix(y0, y0 + h, i / cells);
    g.line([x0 + 3, yy, x0 + w - 3, yy], color, 1.0, a * 0.55);
  }
}

/** Finite traveling pulse dot along a straight segment [x0,y0] -> [x1,y1] during progress u in (0,1). */
function drawTravelPulse(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  u: number,
  color: string,
  a = 1,
): void {
  if (u <= 0.01 || u >= 0.99 || a <= 0.01) return;
  const env = Math.sin(u * Math.PI);
  const px = mix(x0, x1, u);
  const py = mix(y0, y1, u);
  drawGlowDot(g, px, py, 6.5, color, {a: a * env, glow: 14});
}

/** Draws a subtle cornered mathematical bracket underneath a horizontal span. */
function drawUnderBrace(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  drop: number,
  color: string,
  a: number,
  main = false,
): void {
  if (a <= 0.01) return;
  const xm = (x0 + x1) * 0.5;
  g.path(
    [
      [x0, y],
      [x0, y + drop],
      [xm - 10, y + drop],
      [xm, y + drop + 10],
      [xm + 10, y + drop],
      [x1, y + drop],
      [x1, y],
    ],
    color,
    2.0,
    a,
    main,
  );
}

/** Draws a dashed rectangle outline cleanly with 4 dashed lines. */
function drawDashedBox(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  st: number,
  a: number,
  main = false,
): void {
  if (a <= 0.01) return;
  g.rect([x, y, w, h], color, st, a, main, true);
}

/** Helper to project & collect a 3D translucent slab (6 faces, painter-sorted via drawSurfaces3D). */
function makeSlabSurfaces(
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  color: string,
  color2: string,
  wireColor: string,
  a: number,
): Surface3DSpec[] {
  if (a <= 0.01) return [];
  const opts = {nu: 3, nv: 3, color, color2, wireColor, wireSt: 1.0, a, shadeStrength: 0.44, main: true};
  return [
    // Top face
    {fn: (u, v): Vec3 => [u, v, z1], uRange: [x0, x1], vRange: [y0, y1], opts: {...opts, a: a * 0.92}},
    // Bottom face
    {fn: (u, v): Vec3 => [u, v, z0], uRange: [x0, x1], vRange: [y0, y1], opts: {...opts, a: a * 0.45}},
    // Front face (y = y0)
    {fn: (u, v): Vec3 => [u, y0, v], uRange: [x0, x1], vRange: [z0, z1], opts: {...opts, a: a * 0.78}},
    // Back face (y = y1)
    {fn: (u, v): Vec3 => [u, y1, v], uRange: [x0, x1], vRange: [z0, z1], opts: {...opts, a: a * 0.52}},
    // Left face (x = x0)
    {fn: (u, v): Vec3 => [x0, u, v], uRange: [y0, y1], vRange: [z0, z1], opts: {...opts, a: a * 0.62}},
    // Right face (x = x1)
    {fn: (u, v): Vec3 => [x1, u, v], uRange: [y0, y1], vRange: [z0, z1], opts: {...opts, a: a * 0.82}},
  ];
}

// ===========================================================================
// S01 (Film #21): compositional_loss_pipeline (2992f)
// Horizontal glowing modular pipeline x -> MM -> sigma -> Conv2D -> LN -> Loss(y) -> J
// ===========================================================================
const s01_compositional_loss_pipeline: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const tMod = on(b, 'modular', 42);
  const tMM = on(b, 'mm', 36);
  const tSig = on(b, 'sigma', 36);
  const tConv = on(b, 'conv', 36);
  const tLN = on(b, 'focus', 36);
  const tLoss = on(b, 'lossMod', 40);
  const tJ = on(b, 'scalarJ', 40);
  const wEq = on(b, 'eq764', 54);
  const tFoot = on(b, 'footnote6', 44);

  // Subtle locked camera settle during first 40f (exact identity thereafter -> 0 shimmer)
  const settle = ease(clamp(b.frame / 40));
  if (settle < 0.9999) {
    g.camera(mix(1.02, 1.0, settle), 0, mix(-6, 0, settle), [960, 460]);
  }

  // Top Hero Equation 7.64 (y = 148)
  if (wEq > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{J} = \\textcolor{${P.coral}}{M_{k}}\\Bigl(\\textcolor{${P.purple}}{M_{k-1}}\\bigl(\\cdots \\textcolor{${P.cyan}}{M_{1}}(\\textcolor{${P.lightCyan}}{x})\\bigr)\\Bigr)`,
      960,
      148,
      44,
      'formula',
      {a: clamp(wEq * 2.2), write: wEq},
    );
  } else {
    // Sparse pure-English top anchor before Eq 7.64 (strictly mutually exclusive via offAt)
    const preA = intro * offAt(b, cueFrame(b, 'eq764') - 38, 28);
    if (preA > 0.005) {
      safeText(g, 'Modular Composition', 960, 148, 30, 'anchor', {color: P.gloss, a: preA * 0.88});
    }
  }

  // Pipeline vertical layout
  const pipeY = 485;
  const boxH = 166;
  const boxTop = pipeY - boxH * 0.5;

  // Input vector x (x = 132)
  drawVectorPillar(g, 132, pipeY, 44, 152, 5, P.lightCyan, intro, 10, true);
  g.tex(`\\textcolor{${P.lightCyan}}{x}`, 132, pipeY + 114, 34, 'formula', {a: intro});

  // Standby guide spine spanning x = 162..1720 so spatial horizon is immediately clear
  g.line([162, pipeY, 1690, pipeY], P.axis, 1.8, intro * 0.28, false, false, true);

  const actMap = [
    Math.max(intro * 0.28, tMod * 0.5, tMM),
    Math.max(intro * 0.28, tMod * 0.5, tSig),
    Math.max(intro * 0.28, tMod * 0.5, tConv),
    Math.max(intro * 0.28, tMod * 0.5, tLN),
    Math.max(intro * 0.24, tMod * 0.42, tLoss),
  ];

  // Connector arrow from x to M1
  const c0 = Math.max(intro * 0.45, tMM);
  g.line([162, pipeY, 245, pipeY], P.lightCyan, 2.8, c0, true, false, false, 6 * tMM);
  drawTravelPulse(g, 162, pipeY, 245, pipeY, on(b, 'mm', 28), P.lightCyan, 1);

  for (let i = 0; i < PIPELINE_BLOCKS.length; i++) {
    const blk = PIPELINE_BLOCKS[i];
    const a = actMap[i];
    const lit = i === 0 ? tMM : i === 1 ? tSig : i === 2 ? tConv : i === 3 ? tLN : tLoss;
    const cx = blk.x + blk.w * 0.5;

    // Sculpted gradient module card (zero g.glass)
    g.gradRect([blk.x, boxTop, blk.w, boxH], blk.c1, blk.c2, {
      dir: 'y',
      line: blk.c1,
      st: mix(1.5, 2.6, lit),
      a: a * 0.88,
      glow: 10 * lit,
      main: true,
    });
    // Subtle dark inner veil for razor-crisp formula legibility
    g.data([blk.x + 6, boxTop + 6, blk.w - 12, boxH - 12], P.bg, a * 0.72);
    // Crisp interior mathematical glyph (positioned in lower half of card)
    drawModuleInterior(g, blk.id, cx, boxTop + 118, blk.w, boxH, blk.c1, a * 0.9);
    // Module name in upper half
    g.tex(`\\textcolor{${P.white}}{${blk.tex}}`, cx, boxTop + 44, 30, 'formula', {a});
    // Module index M_{i} cleanly below block
    g.tex(`\\textcolor{${blk.c1}}{${blk.subTex}}`, cx, boxTop + boxH + 34, 26, 'formula', {a: Math.max(a * 0.8, wEq)});

    // Inter-module arrow
    if (i < PIPELINE_BLOCKS.length - 1) {
      const next = PIPELINE_BLOCKS[i + 1];
      const nextLit = i === 0 ? tSig : i === 1 ? tConv : i === 2 ? tLN : tLoss;
      const xStart = blk.x + blk.w + 8;
      const xEnd = next.x - 10;
      g.line([xStart, pipeY, xEnd, pipeY], blk.c1, 2.6, Math.max(a * 0.5, nextLit), true, false, false, 6 * nextLit);
      const pulseCue = i === 0 ? 'sigma' : i === 1 ? 'conv' : i === 2 ? 'focus' : 'lossMod';
      drawTravelPulse(g, xStart, pipeY, xEnd, pipeY, on(b, pulseCue, 28), blk.c1, 1);
    }
  }

  // Constant target label y injected into final Loss module M_{k} (and folded inside at footnote6!)
  const lossBlk = PIPELINE_BLOCKS[4];
  const lossCx = lossBlk.x + lossBlk.w * 0.5;
  const yStartY = 274;
  const yNodeY = mix(yStartY, boxTop - 30, tFoot);
  const yBranchA = Math.max(intro * 0.22, tLoss);
  if (yBranchA > 0.01) {
    // Dashed vertical injection stem from y down to M_{k}
    g.line([lossCx, yNodeY + 24, lossCx, boxTop - 8], P.gold, 2.2, yBranchA * (1 - tFoot * 0.55), true, true, true);
    drawRing(g, lossCx, yNodeY, 22, P.gold, {st: 2.2, a: yBranchA, glow: 8 * tFoot});
    g.tex(`\\textcolor{${P.gold}}{y}`, lossCx, yNodeY, 28, 'formula', {a: yBranchA});
    safeText(g, 'Label', lossCx + 42, yNodeY, 20, 'gloss', {
      color: P.gold,
      a: yBranchA * (1 - tFoot),
      align: 'left',
    });
  }
  // Footnote 6 dotted enclosure folding y into M_{k}
  if (tFoot > 0.01) {
    drawDashedBox(g, lossBlk.x - 16, boxTop - 62, lossBlk.w + 32, boxH + 78, P.gold, 2.0, tFoot * 0.85, true);
    safeText(g, 'Loss as Module', lossCx, boxTop - 82, 22, 'anchor', {color: P.gold, a: tFoot});
  }

  // Output arrow -> radiant Scalar Loss J
  const jX = 1735;
  const jA = Math.max(intro * 0.3, tLoss * 0.65, tJ);
  g.line([lossBlk.x + lossBlk.w + 10, pipeY, jX - 50, pipeY], P.coral, 3.0, jA, true, false, false, 8 * tJ);
  drawTravelPulse(g, lossBlk.x + lossBlk.w + 10, pipeY, jX - 50, pipeY, on(b, 'scalarJ', 30), P.gold, 1);

  drawRing(g, jX, pipeY, 42, P.gold, {st: 3.0, a: jA, glow: 14 * tJ, main: true});
  drawRing(g, jX, pipeY, 52, P.coral, {st: 1.4, a: tJ * 0.55, glow: 6});
  g.dot(jX, pipeY, 38, P.bg, jA);
  g.tex(`\\textcolor{${P.gold}}{J}`, jX, pipeY, 38, 'formula', {a: jA});
  safeText(g, 'Scalar', jX, pipeY + 78, 22, 'gloss', {color: P.gold, a: tJ * 0.92});

  // Clean bottom architectural brace spanning network modules (guarantees balanced 50% vertical proportion at both stableFrames)
  const braceA = Math.max(intro * 0.45, tMod);
  drawUnderBrace(g, 255, 1265, 672, 18, P.cyan, braceA * 0.72, true);
  safeText(g, 'Network Modules', 760, 722, 22, 'gloss', {color: P.lightCyan, a: braceA * 0.88});

  const lossBraceA = tLoss;
  if (lossBraceA > 0.01) {
    drawUnderBrace(g, 1335, 1560, 672, 18, P.coral, lossBraceA * 0.82, true);
    safeText(g, 'Loss Module', 1448, 722, 22, 'gloss', {color: P.coral, a: lossBraceA * 0.92});
  }
};

// ===========================================================================
// S02 (Film #22): parameterized_vs_fixed_modules (2766f)
// Concrete binary MLP chain MM_{W1,b1} -> sigma -> MM_{W2,b2} -> ... -> MM_{Wr,br} -> l_logistic
// with golden theta^{[i]} parameter sockets below and theta^{[i]} = empty set for fixed sigma
// ===========================================================================
const s02_parameterized_vs_fixed_modules: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const tMlp = on(b, 'mlp', 36);
  const tM1 = on(b, 'm1', 34);
  const tM2 = on(b, 'm2', 34);
  const tM3 = on(b, 'focus', 34);
  const tMkm1 = on(b, 'mkm1', 36);
  const tMk = on(b, 'mk', 36);
  const tTheta = on(b, 'theta', 42);
  const tEmpty = on(b, 'empty', 40);

  // Top unified notation equation (appears cleanly at theta, before that sparse MLP label)
  const preA = intro * offAt(b, cueFrame(b, 'theta') - 36, 26);
  if (preA > 0.005) {
    safeText(g, 'Binary Classification MLP', 960, 128, 30, 'anchor', {color: P.gloss, a: preA * 0.9});
  }
  const wTop = on(b, 'theta', 50);
  if (wTop > 0.005) {
    g.tex(
      `M_{i}\\bigl(\\textcolor{${P.cyan}}{u^{[i-1]}};\\,\\textcolor{${P.gold}}{\\theta^{[i]}}\\bigr), \\qquad \\textcolor{${P.gloss}}{\\theta^{[i]} = \\varnothing}\\text{ for fixed ops}`,
      960,
      128,
      36,
      'formula',
      {a: clamp(wTop * 2.2), write: wTop},
    );
  }

  const chainY = 390;
  const boxH = 136;
  const boxTop = chainY - boxH * 0.5;
  const paramY = 678;

  // Input x
  drawVectorPillar(g, 114, chainY, 40, 134, 4, P.lightCyan, intro, 8, true);
  g.tex(`\\textcolor{${P.lightCyan}}{x}`, 114, chainY + 98, 32, 'formula', {a: intro});
  g.line([142, chainY, 196, chainY], P.lightCyan, 2.5, Math.max(intro * 0.5, tM1), true);

  const lits = [tM1, tM2, tM3, tMkm1, tMk];

  for (let i = 0; i < MLP_BLOCKS.length; i++) {
    const blk = MLP_BLOCKS[i];
    const lit = lits[i];
    const a = Math.max(intro * 0.25, tMlp * 0.42, lit);
    const cx = blk.x + blk.w * 0.5;

    // Module index M_{i} cleanly above block
    g.tex(`\\textcolor{${blk.c1}}{${blk.idxTex}}`, cx, boxTop - 32, 26, 'formula', {a});

    // Sculpted module box
    g.gradRect([blk.x, boxTop, blk.w, boxH], blk.c1, blk.c2, {
      dir: 'y',
      line: blk.c1,
      st: mix(1.4, 2.6, lit),
      a: a * 0.9,
      glow: 10 * lit,
      main: true,
    });
    g.data([blk.x + 5, boxTop + 5, blk.w - 10, boxH - 10], P.bg, a * 0.78);
    g.tex(`\\textcolor{${P.white}}{${blk.modTex}}`, cx, chainY, blk.hasParam ? 28 : 34, 'formula', {a});

    // Inter-module connectors (ellipsis between M3 and Mk-1)
    if (i < MLP_BLOCKS.length - 1) {
      const next = MLP_BLOCKS[i + 1];
      if (i === 2) {
        const midX = (blk.x + blk.w + next.x) * 0.5;
        g.line([blk.x + blk.w + 8, chainY, midX - 28, chainY], P.cyan, 2.2, Math.max(a * 0.45, tMkm1));
        for (const dx of [-14, 0, 14]) {
          g.dot(midX + dx, chainY, 3.6, P.lightCyan, Math.max(a * 0.45, tMkm1));
        }
        g.line([midX + 28, chainY, next.x - 10, chainY], P.cyan, 2.2, Math.max(a * 0.45, tMkm1), true);
      } else {
        const nextLit = lits[i + 1];
        g.line(
          [blk.x + blk.w + 8, chainY, next.x - 10, chainY],
          blk.c1,
          2.5,
          Math.max(a * 0.5, nextLit),
          true,
        );
      }
    }

    // Parameter socket & vertical stem beneath each module
    const pA = blk.hasParam
      ? Math.max(intro * 0.22, lit * 0.72, tTheta)
      : Math.max(intro * 0.16, lit * 0.45, tTheta * 0.75, tEmpty);
    const stemCol = blk.hasParam ? P.gold : P.gloss;

    if (blk.hasParam) {
      // Solid golden upward parameter stem into module bottom
      g.line([cx, paramY - 56, cx, boxTop + boxH + 10], P.gold, 2.6, pA, true, true, false, 8 * tTheta);
      // Glowing gold parameter pill box
      const pw = 214;
      const ph = 72;
      g.gradRect([cx - pw * 0.5, paramY - ph * 0.5, pw, ph], P.gold, P.orange, {
        dir: 'y',
        line: P.gold,
        st: mix(1.4, 2.4, tTheta),
        a: pA * 0.9,
        glow: 10 * tTheta,
        main: true,
      });
      g.data([cx - pw * 0.5 + 4, paramY - ph * 0.5 + 4, pw - 8, ph - 8], P.bg, pA * 0.84);
      g.tex(`\\textcolor{${P.gold}}{${blk.paramTex}}`, cx, paramY, 21, 'formula', {a: pA});
    } else {
      // Dashed silver-gray empty socket for fixed operations (sigma and logistic loss)
      const hiEmpty = Math.max(tEmpty, 0);
      g.line([cx, paramY - 46, cx, boxTop + boxH + 10], stemCol, 2.0, pA * 0.75, true, true, true);
      drawDashedBox(g, cx - 78, paramY - 34, 156, 68, P.gloss, 1.8, pA * 0.85, true);
      // Subtle highlight ring around sigma's empty set when spoken
      if (i === 1 && hiEmpty > 0.01) {
        g.rect([cx - 84, paramY - 40, 168, 80], P.green, 2.2, hiEmpty * 0.85, false, true, 6);
      }
      g.tex(`\\textcolor{${i === 1 && hiEmpty > 0.5 ? P.green : P.gloss}}{${blk.paramTex}}`, cx, paramY, 23, 'formula', {
        a: pA,
      });
    }
  }

  // Constant target y above M_{k}
  const mkBlk = MLP_BLOCKS[4];
  const mkCx = mkBlk.x + mkBlk.w * 0.5;
  const yA = Math.max(intro * 0.25, tMk);
  g.line([mkCx, 240, mkCx, boxTop - 54], P.gold, 2.0, yA * 0.85, true, false, true);
  g.tex(`\\textcolor{${P.gold}}{y}`, mkCx, 218, 26, 'formula', {a: yA});

  // Output scalar J
  const jX = 1720;
  const jA = Math.max(intro * 0.3, tMk);
  g.line([mkBlk.x + mkBlk.w + 10, chainY, jX - 44, chainY], P.coral, 2.8, jA, true);
  drawRing(g, jX, chainY, 38, P.gold, {st: 2.8, a: jA, glow: 12 * tMk, main: true});
  g.dot(jX, chainY, 34, P.bg, jA);
  g.tex(`\\textcolor{${P.gold}}{J}`, jX, chainY, 36, 'formula', {a: jA});

  // Bottom sparse legends (strictly <= 2 words, well above y = 890)
  const legA = Math.max(intro * 0.35, tTheta);
  drawGlowDot(g, 640, 796, 6, P.gold, {a: legA, glow: 6});
  safeText(g, 'Parameters', 658, 796, 22, 'anchor', {color: P.gold, a: legA, align: 'left'});
  drawRing(g, 1130, 796, 7, P.green, {st: 2.0, a: Math.max(legA * 0.7, tEmpty), glow: 4});
  safeText(g, 'Fixed Modules', 1148, 796, 22, 'anchor', {
    color: P.green,
    a: Math.max(legA * 0.7, tEmpty),
    align: 'left',
  });
};

// ===========================================================================
// S03 (Film #23): forward_pass_activations (2692f)
// Vertical bottom-up forward flow (pre-staging Fig. 7.5) + Left Activation Cache + Right Eq. (F)
// ===========================================================================
const s03_forward_pass_activations: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const tTwo = on(b, 'twoPass', 36);
  const wEqF = on(b, 'eqF', 52);
  const tAct = on(b, 'activations', 38);
  const tU0 = on(b, 'u0', 36);
  const tU1 = on(b, 'u1', 36);
  const tU2 = on(b, 'u2', 36);
  const tUk = on(b, 'uk', 40);
  const tSave = on(b, 'saveMem', 44);

  // Left Column: Activation Cache Bank (x = 160..470, y = 185..811)
  const cacheX = 160;
  const cacheW = 310;
  const cacheTop = 185;
  const cacheH = 626;
  const cacheA = Math.max(intro * 0.32, tAct * 0.75, tSave);

  g.rect([cacheX, cacheTop, cacheW, cacheH], P.cyan, mix(1.4, 2.8, tSave), cacheA * 0.78, true, false, 12 * tSave);
  g.data([cacheX + 4, cacheTop + 4, cacheW - 8, cacheH - 8], P.bg, cacheA * 0.85);
  safeText(g, 'Activation Cache', cacheX + cacheW * 0.5, 148, 24, 'anchor', {
    color: tSave > 0.5 ? P.gold : P.lightCyan,
    a: cacheA,
  });

  // Center Column: Vertical Bottom-Up Forward Tower (cx = 795)
  const colX = 795;
  safeText(g, 'Forward Pass', colX, 74, 26, 'anchor', {color: P.cyan, a: Math.max(intro * 0.8, tTwo)});

  // Vertical coordinates from bottom u0 up to top J = u^k
  const yU0 = 768;
  const yM1 = 668;
  const yU1 = 580;
  const yM2 = 486;
  const yU2 = 398;
  const yDots = 342;
  const yUkm1 = 292;
  const yMk = 212;
  const yJ = 132;

  const drawCacheSlot = (y: number, tex: string, act: number, savedPulse: number) => {
    const sx = cacheX + 26;
    const sw = cacheW - 52;
    const sh = 50;
    const sy = y - sh * 0.5;
    // Empty slot outline
    g.rect([sx, sy, sw, sh], P.axis, 1.2, cacheA * 0.45);
    if (act > 0.01) {
      // Filled glowing cyan activation bar
      const fillW = sw * act;
      g.gradRect([sx, sy, fillW, sh], P.cyan, P.blue, {
        dir: 'x',
        line: P.lightCyan,
        st: 1.6,
        a: act * 0.88,
        glow: 8 * Math.max(savedPulse, tSave * 0.7),
        main: false,
      });
      g.data([sx + 4, sy + 4, Math.max(0, fillW - 8), sh - 8], P.bg, act * 0.72);
      g.tex(`\\textcolor{${P.lightCyan}}{${tex}}`, cacheX + cacheW * 0.5, y, 24, 'formula', {a: act});
      // Horizontal bezier thread from center activation node leftward into cache slot
      g.bezier([colX - 88, y], [colX - 180, y], [cacheX + cacheW + 70, y], [cacheX + cacheW + 10, y], P.lightCyan, {
        st: 2.0,
        a: act * 0.75,
        t: act,
        arrow: true,
        dashed: true,
        glow: 4 * tSave,
      });
    }
  };

  // u^[0] = x node (bottom)
  const a0 = Math.max(intro * 0.42, tU0);
  g.gradRect([colX - 84, yU0 - 26, 168, 52], P.lightCyan, P.blue, {
    dir: 'x',
    line: P.lightCyan,
    st: 2.0,
    a: a0 * 0.9,
    glow: 10 * tU0,
    main: true,
  });
  g.data([colX - 80, yU0 - 22, 160, 44], P.bg, a0 * 0.8);
  g.tex(`\\textcolor{${P.lightCyan}}{u^{[0]} = x}`, colX, yU0, 26, 'formula', {a: a0});
  drawCacheSlot(yU0, 'u^{[0]}', tU0, on(b, 'u0', 30));

  // Upward arrow u0 -> M1 -> u1
  const a1 = Math.max(intro * 0.35, tU1);
  g.line([colX, yU0 - 30, colX, yM1 + 36], P.cyan, 2.6, a1, true);
  drawTravelPulse(g, colX, yU0 - 30, colX, yM1 + 36, on(b, 'u1', 26), P.cyan, 1);

  // Module M_{1}
  g.gradRect([colX - 96, yM1 - 30, 192, 60], P.cyan, P.blue, {
    dir: 'x',
    line: P.cyan,
    st: 2.2,
    a: a1 * 0.9,
    glow: 8 * tU1,
    main: true,
  });
  g.data([colX - 91, yM1 - 25, 182, 50], P.bg, a1 * 0.78);
  g.tex(`\\textcolor{${P.white}}{M_{1}}`, colX, yM1, 28, 'formula', {a: a1});

  g.line([colX, yM1 - 34, colX, yU1 + 26], P.cyan, 2.6, a1, true);
  // Activation u^[1]
  g.rect([colX - 66, yU1 - 22, 132, 44], P.lightCyan, 1.8, a1 * 0.9, false, false, 6 * tU1);
  g.tex(`\\textcolor{${P.lightCyan}}{u^{[1]}}`, colX, yU1, 26, 'formula', {a: a1});
  drawCacheSlot(yU1, 'u^{[1]}', tU1, on(b, 'u1', 30));

  // Upward arrow u1 -> M2 -> u2
  const a2 = Math.max(intro * 0.32, tU2);
  g.line([colX, yU1 - 26, colX, yM2 + 36], P.green, 2.6, a2, true);
  drawTravelPulse(g, colX, yU1 - 26, colX, yM2 + 36, on(b, 'u2', 26), P.green, 1);

  // Module M_{2}
  g.gradRect([colX - 96, yM2 - 30, 192, 60], P.green, P.cyan, {
    dir: 'x',
    line: P.green,
    st: 2.2,
    a: a2 * 0.9,
    glow: 8 * tU2,
    main: true,
  });
  g.data([colX - 91, yM2 - 25, 182, 50], P.bg, a2 * 0.78);
  g.tex(`\\textcolor{${P.white}}{M_{2}}`, colX, yM2, 28, 'formula', {a: a2});

  g.line([colX, yM2 - 34, colX, yU2 + 26], P.green, 2.6, a2, true);
  // Activation u^[2]
  g.rect([colX - 66, yU2 - 22, 132, 44], P.lightCyan, 1.8, a2 * 0.9, false, false, 6 * tU2);
  g.tex(`\\textcolor{${P.lightCyan}}{u^{[2]}}`, colX, yU2, 26, 'formula', {a: a2});
  drawCacheSlot(yU2, 'u^{[2]}', tU2, on(b, 'u2', 30));

  // Ellipsis climbing to u^[k-1] -> M_{k} -> J
  const ak = Math.max(intro * 0.3, tUk);
  for (const dy of [-12, 0, 12]) {
    g.dot(colX, yDots + dy, 3.2, P.lightCyan, ak * 0.8);
  }
  g.rect([colX - 72, yUkm1 - 22, 144, 44], P.lightCyan, 1.8, ak * 0.9, false, false, 6 * tUk);
  g.tex(`\\textcolor{${P.lightCyan}}{u^{[k-1]}}`, colX, yUkm1, 25, 'formula', {a: ak});
  drawCacheSlot(yUkm1, 'u^{[k-1]}', tUk, on(b, 'uk', 30));

  g.line([colX, yUkm1 - 26, colX, yMk + 34], P.coral, 2.6, ak, true);
  // Module M_{k} (Loss)
  g.gradRect([colX - 96, yMk - 28, 192, 56], P.coral, P.orange, {
    dir: 'x',
    line: P.coral,
    st: 2.2,
    a: ak * 0.9,
    glow: 10 * tUk,
    main: true,
  });
  g.data([colX - 91, yMk - 23, 182, 46], P.bg, ak * 0.78);
  g.tex(`\\textcolor{${P.white}}{M_{k}}`, colX, yMk, 28, 'formula', {a: ak});

  g.line([colX, yMk - 32, colX, yJ + 28], P.gold, 2.8, ak, true);
  // Top scalar loss J = u^[k]
  g.gradRect([colX - 92, yJ - 24, 184, 48], P.gold, P.orange, {
    dir: 'x',
    line: P.gold,
    st: 2.2,
    a: ak * 0.92,
    glow: 12 * tUk,
    main: true,
  });
  g.data([colX - 88, yJ - 20, 176, 40], P.bg, ak * 0.84);
  g.tex(`\\textcolor{${P.gold}}{J = u^{[k]}}`, colX, yJ, 27, 'formula', {a: ak});

  // Right Column: Equation (F) Display (x = 1130..1790, y = 210..735)
  const eqX = 1460;
  // Subtle luminous left accent bar (main: true for balanced horizontal composition)
  const barA = Math.max(intro * 0.35, wEqF);
  g.line([1125, 225, 1125, 650], P.cyan, 3.0, barA * 0.7, false, true);
  g.line([1790, 225, 1790, 650], P.cyan, 1.0, barA * 0.16, false, true);

  if (wEqF > 0.005) {
    safeText(g, 'Equation (F)', eqX, 240, 26, 'anchor', {color: P.lightCyan, a: clamp(wEqF * 1.8)});
    g.tex(
      `\\begin{aligned} \\textcolor{${P.lightCyan}}{u^{[0]}} &= x \\\\[10pt] \\textcolor{${P.cyan}}{u^{[i]}} &= M_{i}\\!\\left(\\textcolor{${P.cyan}}{u^{[i-1]}}\\right), \\quad i = 1,\\dots,k \\\\[10pt] \\textcolor{${P.gold}}{J} &= \\textcolor{${P.gold}}{u^{[k]}} \\end{aligned}`,
      eqX,
      435,
      36,
      'formula',
      {a: clamp(wEqF * 2.2), write: wEqF},
    );
  }

  // Highlight bar gliding cleanly across active Eq. (F) lines without shimmer
  const lineIdx = mix(0, 1, tU1) + mix(0, 1, tUk);
  const hlY = mix(348, 520, lineIdx / 2);
  const hlA = tU0 * (1 - tSave * 0.55);
  if (hlA > 0.01) {
    g.line([1145, hlY - 22, 1145, hlY + 22], P.gold, 4.5, hlA * 0.9, false, false, false, 8);
  }

  // Bottom-right memory badge at saveMem
  if (tSave > 0.01) {
    g.rect([1165, 655, 590, 88], P.gold, 2.0, tSave * 0.85, true, false, 8);
    g.tex(
      `\\text{Cache: } \\textcolor{${P.lightCyan}}{u^{[0]},\\; u^{[1]},\\; \\dots,\\; u^{[k-1]}}`,
      eqX,
      699,
      28,
      'formula',
      {a: tSave},
    );
  }
};

// ===========================================================================
// S04 (Film #24): backward_activation_chain (2637f)
// Left dimmed forward column + Middle descending backward activation gradient tower
// + Markovian lasso (outer f, inner g = M_{i}) + Right Eq. (B1)
// ===========================================================================
const s04_backward_activation_chain: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const tSweep = on(b, 'sweepDown', 36);
  const tSeed = on(b, 'seed', 36);
  const tMk = on(b, 'mkDeriv', 38);
  const tStep = on(b, 'stepDown', 38);
  const tF = on(b, 'markovF', 42);
  const tG = on(b, 'markovG', 40);
  const wB1 = on(b, 'eqB1', 54);
  const tU0 = on(b, 'toU0', 42);

  // Left Column: Forward Reference Spine (cx = 275, continuity from s03)
  const fX = 275;
  const fDim = mix(0.78, 0.55, tStep);
  safeText(g, 'Forward', fX, 82, 23, 'gloss', {color: P.lightCyan, a: intro * 0.78});

  const yTop = 138;
  const yMk = 226;
  const yUkm1 = 314;
  const yUi = 414;
  const yMi = 516;
  const yUim1 = 620;
  const yBot = 768;

  // Forward blocks (J, M_{k}, u^{k-1}, u^i, M_{i}, u^{i-1}, u^0)
  g.gradRect([fX - 64, yTop - 22, 128, 44], P.gold, P.orange, {
    dir: 'x',
    line: P.gold,
    st: 1.8,
    a: intro * 0.85,
    main: true,
  });
  g.data([fX - 60, yTop - 18, 120, 36], P.bg, intro * 0.8);
  g.tex(`\\textcolor{${P.gold}}{J}`, fX, yTop, 28, 'formula', {a: intro * 0.92});

  g.line([fX, yMk - 24, fX, yTop + 26], P.coral, 2.0, intro * fDim, true);
  g.rect([fX - 66, yMk - 24, 132, 48], P.coral, 1.8, intro * fDim, true);
  g.tex(`\\textcolor{${P.white}}{M_{k}}`, fX, yMk, 24, 'formula', {a: intro * fDim});

  g.line([fX, yUkm1 - 20, fX, yMk + 28], P.cyan, 1.8, intro * fDim, true);
  g.tex(`\\textcolor{${P.lightCyan}}{u^{[k-1]}}`, fX, yUkm1, 24, 'formula', {a: intro * fDim});

  // Ellipsis between u^i and u^{k-1}
  for (const dy of [-10, 0, 10]) g.dot(fX, (yUkm1 + yUi) * 0.5 + dy, 2.6, P.lightCyan, intro * fDim);

  g.tex(`\\textcolor{${P.lightCyan}}{u^{[i]}}`, fX, yUi, 25, 'formula', {a: intro * Math.max(fDim, tG)});
  g.line([fX, yMi - 28, fX, yUi + 22], P.cyan, 2.2, intro * Math.max(fDim, tG), true);

  // Focus module M_{i} (glows bright cyan when markovG activates!)
  g.gradRect([fX - 72, yMi - 28, 144, 56], P.cyan, P.blue, {
    dir: 'x',
    line: P.cyan,
    st: mix(1.8, 3.0, tG),
    a: intro * mix(fDim, 0.96, tG),
    glow: 12 * tG,
    main: true,
  });
  g.data([fX - 67, yMi - 23, 134, 46], P.bg, intro * 0.8);
  g.tex(`\\textcolor{${P.white}}{M_{i}}`, fX, yMi, 26, 'formula', {a: intro * mix(fDim, 1, tG)});

  g.line([fX, yUim1 - 22, fX, yMi + 32], P.cyan, 2.2, intro * Math.max(fDim, tG), true);
  // Highlighted cached activation u^{[i-1]}
  g.rect([fX - 64, yUim1 - 22, 128, 44], P.lightCyan, mix(1.4, 2.6, tStep), intro * Math.max(fDim, tStep), false, false, 8 * tStep);
  g.tex(`\\textcolor{${P.lightCyan}}{u^{[i-1]}}`, fX, yUim1, 25, 'formula', {a: intro * Math.max(fDim, tStep)});

  for (const dy of [-10, 0, 10]) g.dot(fX, (yUim1 + yBot) * 0.5 + dy, 2.6, P.lightCyan, intro * fDim);
  g.rect([fX - 58, yBot - 22, 116, 44], P.lightCyan, 1.5, intro * fDim, true);
  g.tex(`\\textcolor{${P.lightCyan}}{u^{[0]}}`, fX, yBot, 24, 'formula', {a: intro * fDim});

  // Markovian Abstraction Lassos on Left Column (f encloses everything above M_{i}; g wraps M_{i})
  if (tF > 0.01) {
    drawDashedBox(g, fX - 102, 102, 204, 344, P.purple, 2.4, tF * 0.92, false);
    g.tex(`\\textcolor{${P.purple}}{f}`, fX - 126, 265, 36, 'formula', {a: tF});
  }
  if (tG > 0.01) {
    drawDashedBox(g, fX - 96, yMi - 44, 192, 88, P.gold, 2.4, tG * 0.95, false);
    g.tex(`\\textcolor{${P.gold}}{g}`, fX - 126, yMi, 36, 'formula', {a: tG});
  }

  // Middle Column: Descending Backward Activation Gradient Chain (cx = 765)
  const bX = 765;
  safeText(g, 'Activation Gradients', bX, 82, 24, 'anchor', {color: P.orange, a: Math.max(intro * 0.6, tSweep)});

  // Horizontal link J -> seed (partial J / partial J = 1)
  const aSeed = Math.max(intro * 0.35, tSeed);
  g.line([fX + 70, yTop, bX - 110, yTop], P.gold, 2.4, aSeed, true, false, false, 8 * tSeed);
  g.gradRect([bX - 104, yTop - 36, 208, 72], P.gold, P.orange, {
    dir: 'x',
    line: P.gold,
    st: 2.2,
    a: aSeed * 0.92,
    glow: 12 * tSeed,
    main: true,
  });
  g.data([bX - 99, yTop - 31, 198, 62], P.bg, aSeed * 0.84);
  g.tex(`\\textcolor{${P.gold}}{\\frac{\\partial J}{\\partial J} = 1}`, bX, yTop, 22, 'formula', {a: aSeed});

  // Downward arrow -> B[M_{k}, u^{k-1}] -> partial J / partial u^{k-1}
  const aMk = Math.max(intro * 0.3, tMk);
  g.line([bX, yTop + 40, bX, yMk - 28], P.orange, 2.6, aMk, true);
  g.gradRect([bX - 122, yMk - 24, 244, 48], P.coral, P.orange, {
    dir: 'x',
    line: P.coral,
    st: 2.0,
    a: aMk * 0.9,
    glow: 8 * tMk,
    main: true,
  });
  g.data([bX - 117, yMk - 19, 234, 38], P.bg, aMk * 0.82);
  g.tex(`\\textcolor{${P.white}}{B[M_{k},\\, u^{[k-1]}]}`, bX, yMk, 23, 'formula', {a: aMk});

  g.line([bX, yMk + 28, bX, yUkm1 - 32], P.orange, 2.6, aMk, true);
  g.tex(`\\textcolor{${P.orange}}{\\frac{\\partial J}{\\partial u^{[k-1]}}}`, bX, yUkm1, 22, 'formula', {a: aMk});

  // Dashed descent to partial J / partial u^i
  const aStep = Math.max(intro * 0.28, tStep);
  for (const dy of [-9, 0, 9]) g.dot(bX, (yUkm1 + yUi) * 0.5 + dy, 2.6, P.orange, aStep * 0.85);
  g.tex(`\\textcolor{${P.gold}}{\\frac{\\partial J}{\\partial u^{[i]}}}`, bX, yUi, 23, 'formula', {a: aStep});

  // Downward arrow -> Focus operator B[M_{i}, u^{i-1}]
  g.line([bX, yUi + 34, bX, yMi - 34], P.orange, 3.0, aStep, true, false, false, 6 * tStep);
  g.gradRect([bX - 134, yMi - 30, 268, 60], P.orange, P.coral, {
    dir: 'x',
    line: P.gold,
    st: mix(1.8, 2.8, wB1),
    a: aStep * 0.94,
    glow: 12 * Math.max(tStep, wB1),
    main: true,
  });
  g.data([bX - 129, yMi - 25, 258, 50], P.bg, aStep * 0.82);
  g.tex(`\\textcolor{${P.white}}{B[M_{i},\\, u^{[i-1]}]}`, bX, yMi, 25, 'formula', {a: aStep});

  // Horizontal cyan operating-point beam from cached u^{[i-1]} into B[M_{i}, u^{[i-1]}]
  g.bezier([fX + 70, yUim1], [fX + 200, yUim1], [bX - 240, yMi], [bX - 142, yMi], P.cyan, {
    st: 2.2,
    a: aStep * 0.88,
    t: aStep,
    arrow: true,
    dashed: true,
    glow: 6 * tStep,
  });

  // Downward arrow -> partial J / partial u^{i-1}
  g.line([bX, yMi + 34, bX, yUim1 - 34], P.coral, 3.0, aStep, true);
  g.tex(`\\textcolor{${P.coral}}{\\frac{\\partial J}{\\partial u^{[i-1]}}}`, bX, yUim1, 23, 'formula', {a: aStep});

  // Final sweep down to partial J / partial u^0
  const aEnd = Math.max(intro * 0.2, tU0);
  for (const dy of [-9, 0, 9]) g.dot(bX, (yUim1 + yBot) * 0.5 + dy, 2.6, P.coral, aEnd * 0.85);
  g.gradRect([bX - 98, yBot - 36, 196, 72], P.coral, P.orange, {
    dir: 'x',
    line: P.coral,
    st: 2.0,
    a: aEnd * 0.9,
    glow: 10 * tU0,
    main: true,
  });
  g.data([bX - 93, yBot - 31, 186, 62], P.bg, aEnd * 0.84);
  g.tex(`\\textcolor{${P.coral}}{\\frac{\\partial J}{\\partial u^{[0]}}}`, bX, yBot, 23, 'formula', {a: aEnd});

  // Right Column: Markovian Reduction + Eq. (B1) (x = 1090..1820)
  const rX = 1455;
  g.line([1095, 195, 1095, 725], P.orange, 2.6, Math.max(intro * 0.3, tF, wB1) * 0.65, false, true);
  g.line([1810, 195, 1810, 725], P.orange, 1.0, Math.max(intro * 0.16, wB1 * 0.2), false, true);

  // Markovian outer f / inner g equation (y = 265)
  const wFG = on(b, 'markovF', 46);
  if (wFG > 0.005) {
    safeText(g, 'Markovian View', rX, 200, 24, 'anchor', {color: P.purple, a: clamp(wFG * 1.8)});
    g.tex(
      `\\textcolor{${P.gold}}{J} = \\textcolor{${P.purple}}{f}\\!\\Bigl(\\textcolor{${P.cyan}}{g}\\bigl(u^{[i-1]}\\bigr)\\Bigr)`,
      rX,
      270,
      38,
      'formula',
      {a: clamp(wFG * 2.2), write: wFG},
    );
  }

  // Hero Equation (B1) (y = 475)
  if (wB1 > 0.005) {
    safeText(g, 'Eq. (B1)', rX, 392, 26, 'anchor', {color: P.gold, a: clamp(wB1 * 1.8)});
    g.tex(
      `\\textcolor{${P.coral}}{\\frac{\\partial J}{\\partial u^{[i-1]}}} = B\\!\\left[\\textcolor{${P.cyan}}{M_{i}},\\,\\textcolor{${P.lightCyan}}{u^{[i-1]}}\\right]\\!\\left(\\textcolor{${P.gold}}{\\frac{\\partial J}{\\partial u^{[i]}}}\\right)`,
      rX,
      478,
      36,
      'formula',
      {a: clamp(wB1 * 2.2), write: wB1},
    );
  }

  // Bottom sweep summary (y = 665, appears at toU0)
  if (tU0 > 0.01) {
    g.tex(
      `\\textcolor{${P.gold}}{1} \\;\\longrightarrow\\; \\textcolor{${P.orange}}{\\frac{\\partial J}{\\partial u^{[k-1]}}} \\;\\longrightarrow\\; \\cdots \\;\\longrightarrow\\; \\textcolor{${P.coral}}{\\frac{\\partial J}{\\partial u^{[0]}}}`,
      rX,
      668,
      30,
      'formula',
      {a: tU0},
    );
  }
};

// ===========================================================================
// S05 (Film #25): parameters_as_second_inputs (2499f)
// Zoomed single parameterized module M_{i} taking symmetric two tensor inputs (u^{i-1}, theta^i)
// + right-side dual backward fork culminating in Eq. (B2)
// ===========================================================================
const s05_parameters_as_second_inputs: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const tU0 = on(b, 'u0Only', 36);
  const tNeed = on(b, 'needTheta', 38);
  const tTwo = on(b, 'focus', 40);
  const tAct = on(b, 'actIn', 36);
  const tPar = on(b, 'paramIn', 36);
  const tFix = on(b, 'holdFixed', 42);
  const wB2 = on(b, 'eqB2', 52);

  // Top Equation Band (y = 128) — strictly mutually exclusive phaseSwap between gap and Eq. (B2)!
  const swapT = onAt(b, cueFrame(b, 'eqB2') - 64, 54);
  const [gapOut, b2In] = phaseSwap(swapT);
  const gapA = Math.max(intro * 0.45, tU0, tNeed) * gapOut;
  if (gapA > 0.005) {
    g.tex(
      `\\textcolor{${P.coral}}{\\frac{\\partial J}{\\partial u^{[0]}}} = \\frac{\\partial J}{\\partial x} \\quad\\neq\\quad \\textcolor{${P.gold}}{\\frac{\\partial J}{\\partial \\theta^{[i]}}}`,
      960,
      128,
      38,
      'formula',
      {a: gapA},
    );
  }
  if (b2In > 0.005 && wB2 > 0.005) {
    g.tex(
      `\\text{(B2)} \\quad \\textcolor{${P.gold}}{\\frac{\\partial J}{\\partial \\theta^{[i]}}} = B\\!\\left[\\textcolor{${P.cyan}}{M_{i}},\\,\\textcolor{${P.gold}}{\\theta^{[i]}}\\right]\\!\\left(\\textcolor{${P.orange}}{\\frac{\\partial J}{\\partial u^{[i]}}}\\right)`,
      960,
      128,
      38,
      'formula',
      {a: b2In * clamp(wB2 * 2.2), write: wB2},
    );
  }

  // Subtle vertical divider separating Forward Dual-Input Module (left) & Backward Fork (right)
  g.line([960, 220, 960, 770], P.axis, 1.4, intro * 0.45, false, false, true);

  // --- LEFT STAGE: Single Parameterized Module M_{i} with Two Symmetric Tensor Inputs ---
  const mCx = 530;
  const mCy = 485;
  const mW = 264;
  const mH = 142;

  safeText(g, 'Two Tensor Inputs', mCx, 224, 24, 'anchor', {color: P.lightCyan, a: Math.max(intro * 0.6, tTwo)});

  // Output u^{[i]} above M_{i}
  g.line([mCx, mCy - mH * 0.5 - 6, mCx, 326], P.cyan, 3.0, intro, true);
  g.rect([mCx - 66, 266, 132, 52], P.lightCyan, 2.0, intro * 0.9, true);
  g.tex(`\\textcolor{${P.lightCyan}}{u^{[i]}}`, mCx, 292, 30, 'formula', {a: intro});

  // Hero Module M_{i}
  g.gradRect([mCx - mW * 0.5, mCy - mH * 0.5, mW, mH], P.cyan, P.blue, {
    dir: 'y',
    line: P.cyan,
    st: 2.8,
    a: intro * 0.92,
    glow: 12 * tTwo,
    main: true,
  });
  g.data([mCx - mW * 0.5 + 6, mCy - mH * 0.5 + 6, mW - 12, mH - 12], P.bg, intro * 0.8);
  drawModuleInterior(g, 'mm', mCx, mCy + 28, mW, mH, P.cyan, intro * 0.65);
  g.tex(`\\textcolor{${P.white}}{M_{i}}`, mCx, mCy - 24, 38, 'formula', {a: intro});

  // Input 1 (bottom-left): Activation u^{[i-1]} (dims softly + shows "Fixed" lock bracket at holdFixed)
  const uInX = 335;
  const inY = 716;
  const uLit = Math.max(intro * 0.6, tAct) * mix(1.0, 0.52, tFix);
  g.bezier([uInX, inY - 40], [uInX, mCy + 115], [mCx - 68, mCy + 115], [mCx - 68, mCy + mH * 0.5 + 10], P.cyan, {
    st: 2.8,
    a: uLit,
    t: Math.max(intro * 0.7, tAct),
    arrow: true,
    glow: 6 * tAct * (1 - tFix),
  });
  g.gradRect([uInX - 88, inY - 34, 176, 68], P.cyan, P.blue, {
    dir: 'x',
    line: P.lightCyan,
    st: 2.0,
    a: uLit * 0.9,
    main: true,
  });
  g.data([uInX - 83, inY - 29, 166, 58], P.bg, uLit * 0.84);
  g.tex(`\\textcolor{${P.lightCyan}}{u^{[i-1]}}`, uInX, inY, 29, 'formula', {a: uLit});
  if (tFix > 0.01) {
    drawDashedBox(g, uInX - 98, inY - 44, 196, 88, P.gloss, 2.0, tFix * 0.85);
    safeText(g, 'Held Fixed', uInX, inY + 68, 22, 'gloss', {color: P.gloss, a: tFix});
  }

  // Input 2 (bottom-right): Parameter Tensor theta^{[i]} (illuminates gold as differentiated input z!)
  const pInX = 725;
  const pLit = Math.max(intro * 0.45, tNeed * 0.75, tPar, tFix);
  g.bezier([pInX, inY - 40], [pInX, mCy + 115], [mCx + 68, mCy + 115], [mCx + 68, mCy + mH * 0.5 + 10], P.gold, {
    st: 3.0,
    a: pLit,
    t: Math.max(intro * 0.5, tPar),
    arrow: true,
    glow: 10 * tFix,
  });
  g.gradRect([pInX - 88, inY - 34, 176, 68], P.gold, P.orange, {
    dir: 'x',
    line: P.gold,
    st: mix(2.0, 3.0, tFix),
    a: pLit * 0.94,
    glow: 14 * tFix,
    main: true,
  });
  g.data([pInX - 83, inY - 29, 166, 58], P.bg, pLit * 0.84);
  g.tex(`\\textcolor{${P.gold}}{\\theta^{[i]}}`, pInX, inY, 30, 'formula', {a: pLit});
  if (tFix > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{z = \\theta^{[i]}}`, pInX, inY + 72, 26, 'formula', {a: tFix});
  }

  // --- RIGHT STAGE: Symmetric Dual Backward Operator Fork ---
  const rTopX = 1410;
  const bLeftX = 1190;
  const bRightX = 1620;
  const rA = Math.max(intro * 0.42, tTwo * 0.85, tFix);

  safeText(g, 'Eq. (B2)', rTopX, 224, 24, 'anchor', {color: P.gold, a: Math.max(rA * 0.65, wB2)});

  // Upstream gradient node partial J / partial u^{[i]}
  g.gradRect([rTopX - 94, 256, 188, 76], P.orange, P.coral, {
    dir: 'x',
    line: P.orange,
    st: 2.2,
    a: rA * 0.92,
    glow: 10 * wB2,
    main: true,
  });
  g.data([rTopX - 89, 261, 178, 66], P.bg, rA * 0.84);
  g.tex(`\\textcolor{${P.orange}}{\\frac{\\partial J}{\\partial u^{[i]}}}`, rTopX, 294, 24, 'formula', {a: rA});

  // Left fork: B[M_{i}, u^{i-1}] (existing activation gradient, dimmed gently when focusing on theta^i)
  const blA = rA * mix(0.88, 0.48, tFix);
  g.bezier([rTopX - 36, 336], [rTopX - 36, 392], [bLeftX, 392], [bLeftX, 438], P.coral, {
    st: 2.4,
    a: blA,
    t: rA,
    arrow: true,
  });
  g.gradRect([bLeftX - 112, 448, 224, 74], P.coral, P.orange, {
    dir: 'x',
    line: P.coral,
    st: 1.8,
    a: blA * 0.85,
    main: true,
  });
  g.data([bLeftX - 107, 453, 214, 64], P.bg, blA * 0.82);
  g.tex(`\\textcolor{${P.white}}{B[M_{i},\\, u^{[i-1]}]}`, bLeftX, 485, 24, 'formula', {a: blA});
  g.line([bLeftX, 526, bLeftX, 668], P.coral, 2.4, blA, true);
  g.tex(`\\textcolor{${P.coral}}{\\frac{\\partial J}{\\partial u^{[i-1]}}}`, bLeftX, 714, 26, 'formula', {a: blA});

  // Right fork: B[M_{i}, theta^i] -> partial J / partial theta^i (Hero Spotlight!)
  const brA = Math.max(intro * 0.3, tTwo * 0.7, tFix, wB2);
  g.bezier([rTopX + 36, 336], [rTopX + 36, 392], [bRightX, 392], [bRightX, 438], P.gold, {
    st: 3.0,
    a: brA,
    t: brA,
    arrow: true,
    glow: 10 * wB2,
  });
  g.gradRect([bRightX - 116, 448, 232, 74], P.gold, P.green, {
    dir: 'x',
    line: P.gold,
    st: mix(2.0, 3.0, wB2),
    a: brA * 0.94,
    glow: 14 * wB2,
    main: true,
  });
  g.data([bRightX - 111, 453, 222, 64], P.bg, brA * 0.82);
  g.tex(`\\textcolor{${P.white}}{B[M_{i},\\, \\theta^{[i]}]}`, bRightX, 485, 25, 'formula', {a: brA});
  g.line([bRightX, 526, bRightX, 666], P.gold, 3.0, brA, true, false, false, 8 * wB2);

  // Output parameter gradient box
  g.gradRect([bRightX - 96, 676, 192, 76], P.gold, P.green, {
    dir: 'x',
    line: P.gold,
    st: 2.6,
    a: brA * 0.95,
    glow: 14 * wB2,
    main: true,
  });
  g.data([bRightX - 91, 681, 182, 66], P.bg, brA * 0.84);
  g.tex(`\\textcolor{${P.gold}}{\\frac{\\partial J}{\\partial \\theta^{[i]}}}`, bRightX, 714, 29, 'formula', {a: brA});
};

// ===========================================================================
// S06 (Film #26): modular_backprop_equations (2470f)
// MUSEUM-GRADE 300gsm ARCHIVAL COTTON-PAPER PLATE #2 (ZERO CJK!)
// Faithful 3-column Figure 7.5 blueprint + Eqs. (F), (B1), (B2)
// ===========================================================================
const s06_modular_backprop_equations: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const tFig = on(b, 'fig75', 38);
  const tLeft = on(b, 'leftCol', 46);
  const tMid = on(b, 'midCol', 46);
  const tDesc = on(b, 'focus', 44);
  const tRight = on(b, 'rightCol', 46);

  // Smooth finite intro settle (identity after 44f -> 0 shimmer)
  const settle = ease(clamp(b.frame / 44));
  if (settle < 0.9999) {
    g.camera(mix(1.015, 1.0, settle), 0, mix(-6, 0, settle), [960, 466]);
  }

  // 300gsm Arches archival cotton rag sheet:
  // w = 1700 / 1920 = 88.5% (<= 92%), h = 756 / 890 = 84.9% (<= 86%), bottom y = 844 << 890!
  const px = 110;
  const py = 88;
  const pw = 1700;
  const ph = 756;
  g.paper([px, py, pw, ph], intro, 22909);

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;
  const colF = PAPER_INK.prussian;
  const colB1 = PAPER_INK.vermilion;
  const colB2 = PAPER_INK.emerald;
  const colDep = PAPER_INK.ochre;

  // --- Archival Masthead & Hand-Ruled Double Booktabs Rule ---
  safeText(g, 'Figure 7.5 — Modular Backpropagation Blueprint', 960, 124, 28, 'anchor', {
    color: ink,
    a: Math.max(intro * 0.85, tFig),
    weight: 700,
  });
  g.booktabsRule(160, 1760, 152, ruleInk, {
    a: intro * 0.86,
    t: ease(clamp(b.frame / 44)),
    double: true,
    seed: 901,
  });

  // --- Three Aligned Header Equations Strip (y = 198) ---
  const eqY = 198;
  const c1X = 395;
  const c2X = 960;
  const c3X = 1525;

  const wF = on(b, 'leftCol', 48);
  const wB1 = on(b, 'midCol', 48);
  const wB2 = on(b, 'rightCol', 48);

  // Subtle watercolor washes behind each column equation
  if (tLeft > 0.01) {
    g.watercolor([175, 166, 440, 64], PAPER_INK.prussianWash, {
      a: tLeft * 0.42,
      t: tLeft,
      style: 'wash',
      seed: 907,
      pooling: 0.75,
    });
  }
  if (wF > 0.005) {
    g.tex(
      `\\text{(F)}\\;\\; \\textcolor{${colF}}{u^{[l]}} = M_{l}\\bigl(u^{[l-1]}\\bigr)`,
      c1X,
      eqY,
      25,
      'formula',
      {color: ink, a: clamp(wF * 2.2), write: wF, ink: 'fountain'},
    );
  }

  if (tMid > 0.01) {
    g.watercolor([690, 166, 540, 64], PAPER_INK.vermilionWash, {
      a: tMid * 0.36,
      t: tMid,
      style: 'wash',
      seed: 911,
      pooling: 0.78,
    });
  }
  if (wB1 > 0.005) {
    g.tex(
      `\\text{(B1)}\\;\\; \\textcolor{${colB1}}{\\frac{\\partial J}{\\partial u^{[l-1]}}} = B[M_{l}, u^{[l-1]}]\\!\\left(\\frac{\\partial J}{\\partial u^{[l]}}\\right)`,
      c2X,
      eqY,
      22,
      'formula',
      {color: ink, a: clamp(wB1 * 2.2), write: wB1, ink: 'fountain'},
    );
  }

  if (tRight > 0.01) {
    g.watercolor([1265, 166, 515, 64], PAPER_INK.emeraldWash, {
      a: tRight * 0.38,
      t: tRight,
      style: 'wash',
      seed: 919,
      pooling: 0.78,
    });
  }
  if (wB2 > 0.005) {
    g.tex(
      `\\text{(B2)}\\;\\; \\textcolor{${colB2}}{\\frac{\\partial J}{\\partial \\theta^{[l]}}} = B[M_{l}, \\theta^{[l]}]\\!\\left(\\frac{\\partial J}{\\partial u^{[l]}}\\right)`,
      c3X,
      eqY,
      22,
      'formula',
      {color: ink, a: clamp(wB2 * 2.2), write: wB2, ink: 'fountain'},
    );
  }

  // Single booktabs divider under equations strip
  g.booktabsRule(160, 1760, 244, ruleInk, {
    a: intro * 0.62,
    t: ease(clamp((b.frame - 16) / 48)),
    double: false,
    seed: 923,
  });

  // Hand-drawn vertical column dividers
  g.inkLine([655, 258, 655, 796], ruleInk, {st: 1.1, a: intro * 0.45, t: intro, wobble: 0.4, wetTip: false, seed: 929});
  g.inkLine([1245, 258, 1245, 796], ruleInk, {st: 1.1, a: intro * 0.45, t: intro, wobble: 0.4, wetTip: false, seed: 937});

  // Column vertical lane coordinates (aligned horizontally by layer!)
  const yTop = 286; // J = u^k  |  dJ/du^k = 1
  const yL3 = 368; // M_{k}      |  B[M_{k}, u^{k-1}]  |  B[M_{k}, theta^k] -> dJ/dtheta^k
  const yU2 = 446; // u^{k-1}  |  dJ/du^{k-1}
  const yDots = 496; // ...
  const yUl = 544; // u^l      |  dJ/du^l
  const yL2 = 618; // M_{l}      |  B[M_{l}, u^{l-1}]  |  B[M_{l}, theta^l] -> dJ/dtheta^l
  const yU1 = 696; // u^{l-1}  |  dJ/du^{l-1}
  const yBot = 768; // u^0 = x  |  dJ/du^0

  // Helper for archival hand-inked box on cotton paper
  const drawPaperBox = (cx: number, cy: number, w: number, h: number, col: string, wash: string, a: number, seed: number) => {
    if (a <= 0.01) return;
    g.watercolor([cx - w * 0.5, cy - h * 0.5, w, h], wash, {
      a: a * 0.34,
      t: a,
      style: 'wash',
      seed,
      pooling: 0.72,
    });
    const x0 = cx - w * 0.5;
    const y0 = cy - h * 0.5;
    g.inkLine([x0, y0, x0 + w, y0], col, {st: 1.8, a: a * 0.9, wobble: 0.4, wetTip: false, seed: seed + 1});
    g.inkLine([x0 + w, y0, x0 + w, y0 + h], col, {st: 1.8, a: a * 0.9, wobble: 0.4, wetTip: false, seed: seed + 2});
    g.inkLine([x0 + w, y0 + h, x0, y0 + h], col, {st: 1.8, a: a * 0.9, wobble: 0.4, wetTip: false, seed: seed + 3});
    g.inkLine([x0, y0 + h, x0, y0], col, {st: 1.8, a: a * 0.9, wobble: 0.4, wetTip: false, seed: seed + 4});
  };

  // --- LEFT COLUMN: Forward Pass (Prussian Blue, bottom -> top) ---
  const aL = Math.max(intro * 0.35, tLeft);

  // u^0 = x (bottom)
  g.tex(`\\textcolor{${colF}}{u^{[0]} = x}`, c1X, yBot, 23, 'formula', {a: aL, ink: 'fountain'});
  g.inkLine([c1X, yBot - 22, c1X, yU1 + 22], colF, {st: 2.0, a: aL * 0.88, t: aL, arrow: true, seed: 941});
  g.tex(`\\textcolor{${colF}}{u^{[l-1]}}`, c1X, yU1, 23, 'formula', {a: aL, ink: 'fountain'});
  g.inkLine([c1X, yU1 - 22, c1X, yL2 + 24], colF, {st: 2.0, a: aL * 0.88, t: aL, arrow: true, seed: 947});

  drawPaperBox(c1X, yL2, 118, 42, colF, PAPER_INK.prussianWash, aL, 953);
  g.tex(`\\textcolor{${ink}}{M_{l}}`, c1X, yL2, 23, 'formula', {a: aL, ink: 'fountain'});
  g.inkLine([c1X, yL2 - 23, c1X, yUl + 22], colF, {st: 2.0, a: aL * 0.88, t: aL, arrow: true, seed: 967});
  g.tex(`\\textcolor{${colF}}{u^{[l]}}`, c1X, yUl, 23, 'formula', {a: aL, ink: 'fountain'});

  // Vertical ellipsis
  for (const dy of [-8, 0, 8]) g.dot(c1X, yDots + dy, 2.2, colF, aL * 0.78);

  g.tex(`\\textcolor{${colF}}{u^{[k-1]}}`, c1X, yU2, 23, 'formula', {a: aL, ink: 'fountain'});
  g.inkLine([c1X, yU2 - 22, c1X, yL3 + 24], colF, {st: 2.0, a: aL * 0.88, t: aL, arrow: true, seed: 971});

  drawPaperBox(c1X, yL3, 118, 42, colF, PAPER_INK.prussianWash, aL, 977);
  g.tex(`\\textcolor{${ink}}{M_{k}}`, c1X, yL3, 23, 'formula', {a: aL, ink: 'fountain'});
  g.inkLine([c1X, yL3 - 23, c1X, yTop + 24], colF, {st: 2.2, a: aL * 0.9, t: aL, arrow: true, seed: 983});

  // Top J = u^k with ochre wash
  g.watercolor([c1X - 66, yTop - 22, 132, 44], PAPER_INK.goldWash, {
    a: aL * 0.52,
    t: aL,
    style: 'wash',
    seed: 991,
    pooling: 0.8,
  });
  g.tex(`\\textcolor{${ink}}{J = u^{[k]}}`, c1X, yTop, 24, 'formula', {a: aL, ink: 'fountain'});

  // --- MIDDLE COLUMN: Activation Gradients (Vermilion Red, top -> bottom) ---
  const aM = Math.max(intro * 0.2, tMid, tDesc);
  if (aM > 0.01) {
    // Horizontal seed bridge across top: J -> dJ/du^k = 1
    g.inkLine([c1X + 74, yTop, c2X - 96, yTop], colDep, {st: 2.2, a: aM * 0.9, t: aM, arrow: true, seed: 997});
    g.watercolor([c2X - 88, yTop - 26, 176, 52], PAPER_INK.ochreWash, {
      a: aM * 0.44,
      t: aM,
      style: 'wash',
      seed: 1009,
    });
    g.tex(`\\textcolor{${colB1}}{\\frac{\\partial J}{\\partial u^{[k]}} = 1}`, c2X, yTop, 20, 'formula', {
      a: aM,
      ink: 'fountain',
    });

    // Descend through B[M_{k}, u^{k-1}]
    g.inkLine([c2X, yTop + 28, c2X, yL3 - 24], colB1, {st: 2.2, a: aM * 0.9, t: aM, arrow: true, seed: 1013});
    drawPaperBox(c2X, yL3, 212, 42, colB1, PAPER_INK.vermilionWash, aM, 1019);
    g.tex(`\\textcolor{${ink}}{B[M_{k},\\, u^{[k-1]}]}`, c2X, yL3, 21, 'formula', {a: aM, ink: 'fountain'});
    g.inkLine([c2X, yL3 + 23, c2X, yU2 - 28], colB1, {st: 2.2, a: aM * 0.9, t: aM, arrow: true, seed: 1021});
    g.tex(`\\textcolor{${colB1}}{\\frac{\\partial J}{\\partial u^{[k-1]}}}`, c2X, yU2, 20, 'formula', {
      a: aM,
      ink: 'fountain',
    });

    for (const dy of [-7, 0, 7]) g.dot(c2X, yDots + dy, 2.0, colB1, aM * 0.78);

    // Descend through B[M_{l}, u^{l-1}]
    g.tex(`\\textcolor{${colB1}}{\\frac{\\partial J}{\\partial u^{[l]}}}`, c2X, yUl, 20, 'formula', {
      a: aM,
      ink: 'fountain',
    });
    g.inkLine([c2X, yUl + 28, c2X, yL2 - 24], colB1, {st: 2.2, a: aM * 0.9, t: aM, arrow: true, seed: 1031});
    drawPaperBox(c2X, yL2, 212, 42, colB1, PAPER_INK.vermilionWash, aM, 1033);
    g.tex(`\\textcolor{${ink}}{B[M_{l},\\, u^{[l-1]}]}`, c2X, yL2, 21, 'formula', {a: aM, ink: 'fountain'});
    g.inkLine([c2X, yL2 + 23, c2X, yU1 - 28], colB1, {st: 2.2, a: aM * 0.9, t: aM, arrow: true, seed: 1039});
    g.tex(`\\textcolor{${colB1}}{\\frac{\\partial J}{\\partial u^{[l-1]}}}`, c2X, yU1, 20, 'formula', {
      a: aM,
      ink: 'fountain',
    });

    // Descend to dJ/du^0
    g.inkLine([c2X, yU1 + 29, c2X, yBot - 28], colB1, {st: 2.0, a: aM * 0.85, t: aM, arrow: true, dashed: true, seed: 1049});
    g.tex(`\\textcolor{${colB1}}{\\frac{\\partial J}{\\partial u^{[0]}}}`, c2X, yBot, 20, 'formula', {
      a: aM,
      ink: 'fountain',
    });

    // Dashed ochre cached-activation dependency arrows from Left Column -> Middle Column
    g.inkBezier([c1X + 44, yU2 - 4], [580, yU2 - 22], [720, yL3 + 12], [c2X - 112, yL3 + 6], colDep, {
      st: 1.8,
      a: aM * 0.85,
      t: aM,
      arrow: true,
      dashed: true,
      seed: 1051,
    });
    g.inkBezier([c1X + 44, yU1 - 4], [580, yU1 - 22], [720, yL2 + 12], [c2X - 112, yL2 + 6], colDep, {
      st: 1.8,
      a: aM * 0.85,
      t: aM,
      arrow: true,
      dashed: true,
      seed: 1061,
    });
  }

  // --- RIGHT COLUMN: Horizontal Parameter Gradient Branches (Botanical Emerald) ---
  const aR = Math.max(intro * 0.14, tRight);
  if (aR > 0.01) {
    const bBoxX = 1438;
    const outX = 1692;

    // Layer k parameter branch (from dJ/du^k -> B[M_{k}, theta^k] -> dJ/dtheta^k)
    g.inkBezier([c2X + 94, yTop + 4], [1165, yTop + 14], [1235, yL3 - 10], [bBoxX - 96, yL3], colB2, {
      st: 2.2,
      a: aR * 0.92,
      t: aR,
      arrow: true,
      seed: 1063,
    });
    drawPaperBox(bBoxX, yL3, 182, 42, colB2, PAPER_INK.emeraldWash, aR, 1069);
    g.tex(`\\textcolor{${ink}}{B[M_{k},\\, \\theta^{[k]}]}`, bBoxX, yL3, 21, 'formula', {a: aR, ink: 'fountain'});
    g.inkLine([bBoxX + 96, yL3, outX - 42, yL3], colB2, {st: 2.2, a: aR * 0.92, t: aR, arrow: true, seed: 1087});
    g.tex(`\\textcolor{${colB2}}{\\frac{\\partial J}{\\partial \\theta^{[k]}}}`, outX, yL3, 22, 'formula', {
      a: aR,
      ink: 'fountain',
    });

    // Layer l parameter branch (from dJ/du^l -> B[M_{l}, theta^l] -> dJ/dtheta^l)
    g.inkBezier([c2X + 46, yUl + 4], [1160, yUl + 12], [1235, yL2 - 12], [bBoxX - 96, yL2], colB2, {
      st: 2.2,
      a: aR * 0.92,
      t: aR,
      arrow: true,
      seed: 1091,
    });
    drawPaperBox(bBoxX, yL2, 182, 42, colB2, PAPER_INK.emeraldWash, aR, 1093);
    g.tex(`\\textcolor{${ink}}{B[M_{l},\\, \\theta^{[l]}]}`, bBoxX, yL2, 21, 'formula', {a: aR, ink: 'fountain'});
    g.inkLine([bBoxX + 96, yL2, outX - 42, yL2], colB2, {st: 2.2, a: aR * 0.92, t: aR, arrow: true, seed: 1097});
    g.tex(`\\textcolor{${colB2}}{\\frac{\\partial J}{\\partial \\theta^{[l]}}}`, outX, yL2, 22, 'formula', {
      a: aR,
      ink: 'fountain',
    });

    // Cached activation u^{[l-1]} long dashed ochre arc routed cleanly BELOW middle fraction (zero text overlap!)
    g.inkBezier([c1X + 44, yU1 + 10], [720, yU1 + 52], [1185, yU1 + 44], [bBoxX - 24, yL2 + 26], colDep, {
      st: 1.7,
      a: aR * 0.85,
      t: aR,
      arrow: true,
      dashed: true,
      seed: 1103,
    });
    // Cached activation u^{[k-1]} long dashed ochre arc routed cleanly through the mid-gap yDots (zero text overlap!)
    g.inkBezier([c1X + 44, yU2 + 10], [720, yDots + 8], [1185, yDots - 2], [bBoxX - 24, yL3 + 26], colDep, {
      st: 1.7,
      a: aR * 0.82,
      t: aR,
      arrow: true,
      dashed: true,
      seed: 1109,
    });

    safeText(g, 'Cached u Dependency', 1485, 766, 20, 'gloss', {color: colDep, a: aR * 0.88});
  }

  // Bottom archival citation (right-aligned, inside cotton paper at y = 822)
  safeText(g, 'Ma & Ng, CS229 Notes, §7.4.2, Fig. 7.5, pp. 104–106', 1756, 822, 18, 'source', {
    color: sepia,
    a: intro * 0.88,
    align: 'right',
  });
};

// ===========================================================================
// S07 (Film #27): activation_memory_question (1943f + 180f hold, kind = "question")
// 3D cinema3d.ts GPU HBM Activation Stack + Forward-Done vs Backward-Needed Tension
// CRITICAL: Keep (960, 831) [y = 770..889] 100% clear for 3.0s #FFD43B countdown ring!
// ===========================================================================
const s07_activation_memory_question: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const tHoriz = on(b, 'horizArrows', 36);
  const tM2 = on(b, 'm2u2', 36);
  const tNever = on(b, 'neverReads', 42);
  const tGpu = on(b, 'focus', 40);
  const tDom = on(b, 'dominates', 42);
  const tWhy = on(b, 'whyFail', 44);

  // Top Prompt Band (y = 104) — clean concise math question settled well before speechEnd (1943f)!
  const preA = intro * offAt(b, cueFrame(b, 'whyFail') - 38, 26);
  if (preA > 0.005) {
    safeText(g, 'Activation Cache & GPU Memory', 960, 102, 28, 'anchor', {color: P.lightCyan, a: preA * 0.9});
  }
  if (tWhy > 0.005) {
    g.tex(
      `\\text{Discard } \\textcolor{${P.cyan}}{u^{[i-1]}} \\text{ in forward} \\;\\Longrightarrow\\; \\text{Why does } \\textcolor{${P.gold}}{\\text{backward}} \\text{ fail?}`,
      960,
      102,
      34,
      'formula',
      {a: clamp(tWhy * 2.2), write: tWhy},
    );
  }

  // --- Far-Left Vertical GPU HBM Capacity Meter (x = 135..220, y = 210..700) ---
  const barX = 152;
  const barW = 54;
  const barTop = 220;
  const barH = 470;
  const fillFrac = mix(0.24, 0.88, ease(clamp(tM2 * 0.45 + tGpu * 0.35 + tDom * 0.2)));
  const fillH = barH * fillFrac;

  g.rect([barX, barTop, barW, barH], P.gloss, 2.0, intro * 0.82, true);
  // Dual-layer smooth color crossfade (cyan -> coral-orange as memory fills!)
  const [cyanW, coralW] = crossfade(tDom);
  g.gradRect([barX + 4, barTop + barH - fillH, barW - 8, fillH], P.cyan, P.blue, {
    dir: 'y',
    line: P.lightCyan,
    st: 1.2,
    a: intro * cyanW * 0.9,
    main: false,
  });
  g.gradRect([barX + 4, barTop + barH - fillH, barW - 8, fillH], P.coral, P.orange, {
    dir: 'y',
    line: P.gold,
    st: 1.4,
    a: intro * coralW * 0.94,
    glow: 12 * tDom,
    main: false,
  });
  safeText(g, 'GPU HBM', barX + barW * 0.5, 190, 21, 'anchor', {color: tDom > 0.5 ? P.coral : P.lightCyan, a: intro});
  safeText(g, `${Math.round(fillFrac * 100)}%`, barX + barW * 0.5, 722, 23, 'number', {
    color: tDom > 0.5 ? P.gold : P.lightCyan,
    a: intro,
  });

  // --- Center-Left 3D Stacked Translucent Activation Slabs (cinema3d.ts, locked 0-shimmer cam!) ---
  const cam: Cam3D = makeCam3D({
    yaw: -0.58,
    pitch: 0.32,
    dist: 6.4,
    cx: 660,
    cy: 565,
    scale: 800,
    target: [0, 0, 1.05],
  });

  drawGrid3D(g, cam, {
    xRange: [-1.45, 1.45],
    yRange: [-1.1, 1.1],
    z: -0.05,
    stepX: 0.58,
    stepY: 0.55,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.28,
    borderAlpha: intro * 0.65,
    main: true,
  });

  // Collect all 5 stacked 3D activation slabs into one unified painter-sorted drawSurfaces3D call
  const surfaces: Surface3DSpec[] = [];
  for (let i = 0; i < HBM_SLABS.length; i++) {
    const slab = HBM_SLABS[i];
    const appear =
      i === 0
        ? intro
        : i === 1
          ? Math.max(intro * 0.35, tM2)
          : Math.max(intro * 0.25, tGpu * clamp((i - 0.5) / 3.5 + 0.55));
    // Bottom slab u^{[1]} crossfades to dimmed amber-ghost at neverReads / whyFail to show "discard?"
    const isDiscardedTarget = i === 0;
    const dimFactor = isDiscardedTarget ? mix(0.84, 0.28, tNever) : 0.76;
    const col1 = isDiscardedTarget && tNever > 0.5 ? P.orange : P.cyan;
    const col2 = isDiscardedTarget && tNever > 0.5 ? P.coral : P.blue;
    const wCol = isDiscardedTarget ? (tWhy > 0.5 ? P.gold : P.lightCyan) : P.lightCyan;
    surfaces.push(...makeSlabSurfaces(-1.05, 1.05, -0.78, 0.78, slab.z0, slab.z1, col1, col2, wCol, appear * dimFactor));
  }
  drawSurfaces3D(g, cam, surfaces);

  // Project crisp 2D LaTeX labels on the left front edge of each 3D slab
  for (let i = 0; i < HBM_SLABS.length; i++) {
    const slab = HBM_SLABS[i];
    const pLab = cam.project([-1.32, -0.5, (slab.z0 + slab.z1) * 0.5]);
    const aLab = i === 0 ? intro : i === 1 ? Math.max(intro * 0.4, tM2) : Math.max(intro * 0.3, tGpu);
    if (pLab.visible && aLab > 0.05) {
      g.tex(`\\textcolor{${i === 0 && tNever > 0.5 ? P.gold : P.lightCyan}}{${slab.tex}}`, pLab.x - 42, pLab.y, 24, 'formula', {
        a: aLab,
        align: 'right',
      });
    }
  }

  // "Forward Done" tag on u^{[1]} slab when neverReads arrives
  if (tNever > 0.01) {
    const pU1 = cam.project([1.15, -0.45, 0.23]);
    if (pU1.visible) {
      safeText(g, 'Unused by M3..Mk', pU1.x + 58, pU1.y + 34, 20, 'gloss', {
        color: P.orange,
        a: tNever * 0.9,
        align: 'left',
      });
    }
  }

  // --- Right Stage: Backward Dependency Schematic + Golden Question Emblem (x = 1230..1760, y = 200..710) ---
  const rX = 1485;
  const rA = Math.max(intro * 0.4, tHoriz, tWhy);

  safeText(g, 'Backward Pass', rX, 192, 24, 'anchor', {color: P.orange, a: rA * 0.9});

  // Top gradient node
  g.gradRect([rX - 92, 232, 184, 76], P.orange, P.coral, {
    dir: 'x',
    line: P.orange,
    st: 2.0,
    a: rA * 0.9,
    main: true,
  });
  g.data([rX - 87, 237, 174, 66], P.bg, rA * 0.84);
  g.tex(`\\textcolor{${P.orange}}{\\frac{\\partial J}{\\partial u^{[i]}}}`, rX, 270, 23, 'formula', {a: rA});

  g.line([rX, 312, rX, 396], P.orange, 2.6, rA, true);

  // Backward operators waiting for u^{[i-1]}
  g.gradRect([rX - 155, 404, 310, 74], P.coral, P.orange, {
    dir: 'x',
    line: P.gold,
    st: mix(1.8, 2.8, tWhy),
    a: rA * 0.92,
    glow: 12 * tWhy,
    main: true,
  });
  g.data([rX - 150, 409, 300, 64], P.bg, rA * 0.84);
  g.tex(`\\textcolor{${P.white}}{B[M_{i},\\, u^{[i-1]}] \\;\\&\\; B[M_{i},\\, \\theta^{[i]}]}`, rX, 441, 22, 'formula', {
    a: rA,
  });

  // Dramatic horizontal dashed dependency arrows pointing from 3D u^{[1]} slab rightward into B[M_{i}]
  const pSlabEdge = cam.project([1.08, 0.25, 0.25]);
  if (pSlabEdge.visible && rA > 0.01) {
    g.bezier(
      [pSlabEdge.x + 12, pSlabEdge.y],
      [1045, pSlabEdge.y - 25],
      [1140, 441 + 20],
      [rX - 165, 441],
      tWhy > 0.5 ? P.gold : P.cyan,
      {
        st: 2.8,
        a: rA * 0.92,
        t: rA,
        arrow: true,
        dashed: true,
        glow: 10 * tWhy,
      },
    );
  }

  // Downward stalled output & Glowing Question Ring (strictly y <= 705 so (960, 831) stays 100% clear!)
  g.line([rX, 484, rX, 566], P.gold, 2.4, Math.max(rA * 0.45, tWhy), true, false, true);
  if (tWhy > 0.01) {
    drawRing(g, rX, 628, 52, P.gold, {st: 3.2, a: tWhy, glow: 16, main: true});
    drawRing(g, rX, 628, 62, P.coral, {st: 1.4, a: tWhy * 0.55});
    g.dot(rX, 628, 48, P.bg, tWhy);
    g.tex(`\\textcolor{${P.gold}}{?}`, rX, 628, 52, 'question', {a: tWhy});
    safeText(g, 'Missing Operating Point', rX, 718, 22, 'gloss', {color: P.gold, a: tWhy * 0.9});
  }
};

// ===========================================================================
// S08 (Film #28): interleaving_and_memory_release (2445f)
// Live answer & systems scheduling: dual golden Jacobian beams from u^{i-1},
// serial activation chain vs parallel parameter branches, immediate memory free, GPU comm
// ===========================================================================
const s08_interleaving_and_memory_release: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const tDep = on(b, 'depend', 40);
  const tJac = on(b, 'jacobian', 40);
  const wSys = on(b, 'focus', 52);
  const tPar = on(b, 'seqVsPar', 44);
  const tFree = on(b, 'memFreed', 44);
  const tGpu = on(b, 'gpuComm', 42);

  // Top Dependency Equation (y = 108)
  const preA = intro * offAt(b, cueFrame(b, 'focus') - 38, 26);
  if (preA > 0.005) {
    safeText(g, 'Jacobian Operating Point', 960, 108, 28, 'anchor', {color: P.gold, a: preA * 0.92});
  }
  if (wSys > 0.005) {
    g.tex(
      `\\textcolor{${P.green}}{\\frac{\\partial J}{\\partial \\theta^{[i]}}} = B\\!\\left[M_{i},\\,\\theta^{[i]}\\right]\\!\\Bigl(\\textcolor{${P.orange}}{\\frac{\\partial J}{\\partial u^{[i]}}},\\;\\textcolor{${P.cyan}}{u^{[i-1]}}\\Bigr)`,
      960,
      108,
      36,
      'formula',
      {a: clamp(wSys * 2.2), write: wSys},
    );
  }

  // Four vertical lanes:
  // 1) Cache (cx = 260) | 2) Serial Activation Chain (cx = 745) | 3) Parallel Param Branches (cx = 1290) | 4) GPU All-Reduce (cx = 1715)
  const cX = 255;
  const sX = 755;
  const pX = 1285;
  const gX = 1720;

  const yRow3 = 315; // Layer 3 (finished -> freed!)
  const yRow2 = 525; // Layer 2 (active focus layer i!)
  const yRow1 = 720; // Layer 1 (queued below)

  safeText(g, 'Activation Cache', cX, 198, 22, 'anchor', {color: P.lightCyan, a: intro * 0.9});
  safeText(g, 'Serial Chain', sX, 198, 22, 'anchor', {color: P.orange, a: Math.max(intro * 0.7, tPar)});
  safeText(g, 'Parallel Branch', pX, 198, 22, 'anchor', {color: P.green, a: Math.max(intro * 0.65, tPar)});
  safeText(g, 'GPU Sync', gX, 198, 22, 'anchor', {color: P.cyan, a: Math.max(intro * 0.25, tGpu)});

  // --- LANE 1: Cached Activations u^{[2]} (freed at tFree), u^{[1]} (active), u^{[0]} ---
  // Top block u^{[2]} dissolves smoothly into Memory Freed (100% clean phase-out, zero ghost!)
  const freedKeep = 1 - tFree;
  if (freedKeep > 0.005) {
    g.gradRect([cX - 92, yRow3 - 38, 184, 76], P.cyan, P.blue, {
      dir: 'x',
      line: P.lightCyan,
      st: 2.0,
      a: intro * freedKeep * 0.9,
      main: true,
    });
    g.data([cX - 87, yRow3 - 33, 174, 66], P.bg, intro * freedKeep * 0.8);
    g.tex(`\\textcolor{${P.lightCyan}}{u^{[i]}}`, cX, yRow3, 28, 'formula', {a: intro * freedKeep});
  }
  if (tFree > 0.01) {
    drawDashedBox(g, cX - 92, yRow3 - 38, 184, 76, P.green, 2.0, tFree * 0.9, true);
    safeText(g, 'Memory Freed', cX, yRow3, 22, 'anchor', {color: P.green, a: tFree});
  }

  // Middle active block u^{[i-1]} — glows bright cyan-gold as Jacobian operating point!
  g.gradRect([cX - 98, yRow2 - 40, 196, 80], P.cyan, P.lightCyan, {
    dir: 'x',
    line: P.gold,
    st: mix(2.0, 3.0, Math.max(tDep, tJac)),
    a: intro * 0.95,
    glow: 14 * Math.max(tDep, tJac),
    main: true,
  });
  g.data([cX - 93, yRow2 - 35, 186, 70], P.bg, intro * 0.8);
  g.tex(`\\textcolor{${P.lightCyan}}{u^{[i-1]}}`, cX, yRow2, 30, 'formula', {a: intro});

  // Bottom waiting block u^{[i-2]}
  g.gradRect([cX - 92, yRow1 - 38, 184, 76], P.cyan, P.blue, {
    dir: 'x',
    line: P.blue,
    st: 1.8,
    a: intro * 0.72,
    main: true,
  });
  g.data([cX - 87, yRow1 - 33, 174, 66], P.bg, intro * 0.8);
  g.tex(`\\textcolor{${P.lightCyan}}{u^{[i-2]}}`, cX, yRow1, 27, 'formula', {a: intro * 0.8});

  // --- LANE 2: Serial Activation Gradient Spine ---
  // Top finished node dJ/du^{i}
  g.gradRect([sX - 104, yRow3 - 40, 208, 80], P.orange, P.coral, {
    dir: 'x',
    line: P.orange,
    st: 2.0,
    a: intro * 0.88,
    main: true,
  });
  g.data([sX - 99, yRow3 - 35, 198, 70], P.bg, intro * 0.82);
  g.tex(`\\textcolor{${P.orange}}{\\frac{\\partial J}{\\partial u^{[i]}}}`, sX, yRow3, 23, 'formula', {a: intro});

  // Serial arrow down -> B[M_{i}, u^{i-1}]
  g.line([sX, yRow3 + 44, sX, yRow2 - 44], P.orange, 3.0, intro, true);
  g.gradRect([sX - 122, yRow2 - 38, 244, 76], P.coral, P.orange, {
    dir: 'x',
    line: P.gold,
    st: 2.4,
    a: intro * 0.94,
    glow: 12 * tDep,
    main: true,
  });
  g.data([sX - 117, yRow2 - 33, 234, 66], P.bg, intro * 0.82);
  g.tex(`\\textcolor{${P.white}}{B[M_{i},\\, u^{[i-1]}]}`, sX, yRow2, 25, 'formula', {a: intro});

  // Serial arrow down -> dJ/du^{i-1}
  g.line([sX, yRow2 + 42, sX, yRow1 - 44], P.coral, 3.0, Math.max(intro * 0.7, tPar), true);
  g.gradRect([sX - 104, yRow1 - 40, 208, 80], P.coral, P.orange, {
    dir: 'x',
    line: P.coral,
    st: 2.0,
    a: Math.max(intro * 0.7, tPar) * 0.9,
    main: true,
  });
  g.data([sX - 99, yRow1 - 35, 198, 70], P.bg, Math.max(intro * 0.7, tPar) * 0.82);
  g.tex(`\\textcolor{${P.coral}}{\\frac{\\partial J}{\\partial u^{[i-1]}}}`, sX, yRow1, 23, 'formula', {
    a: Math.max(intro * 0.7, tPar),
  });

  // --- Dual Golden Operating-Point Beams from u^{[i-1]} into BOTH B[M_{i}, u^{i-1}] & B[M_{i}, theta^i]! ---
  const beamA = Math.max(intro * 0.45, tDep);
  // Beam 1: u^{[i-1]} -> Middle B[M_{i}, u^{i-1}]
  g.line([cX + 104, yRow2, sX - 130, yRow2], P.gold, 3.0, beamA, true, false, false, 10 * tDep);
  // Beam 2: u^{[i-1]} arching cleanly over/under -> Right B[M_{i}, theta^i]
  g.bezier([cX + 104, yRow2 - 18], [520, yRow2 - 110], [990, yRow2 - 110], [pX - 142, yRow2 - 10], P.gold, {
    st: 2.8,
    a: beamA * 0.94,
    t: beamA,
    arrow: true,
    glow: 10 * tDep,
  });

  // --- LANE 3: Independent Parallel Parameter Gradient Branches ---
  const parA = Math.max(intro * 0.5, tDep * 0.85, tPar);

  // Layer i+1 finished branch at top (yRow3)
  g.gradRect([pX - 134, yRow3 - 40, 268, 80], P.green, P.cyan, {
    dir: 'x',
    line: P.green,
    st: 2.0,
    a: parA * 0.88,
    glow: 8 * tGpu,
    main: true,
  });
  g.data([pX - 129, yRow3 - 35, 258, 70], P.bg, parA * 0.82);
  g.tex(`\\textcolor{${P.green}}{\\frac{\\partial J}{\\partial \\theta^{[i+1]}}}`, pX, yRow3, 23, 'formula', {a: parA});

  // Layer i active parallel branch (yRow2): fed from dJ/du^i + u^{i-1}, NEVER from lower layers!
  g.bezier([sX + 110, yRow3], [1005, yRow3], [1045, yRow2], [pX - 142, yRow2 + 8], P.green, {
    st: 2.8,
    a: parA,
    t: parA,
    arrow: true,
    glow: 8 * tPar,
  });
  g.gradRect([pX - 134, yRow2 - 42, 268, 84], P.green, P.gold, {
    dir: 'x',
    line: P.green,
    st: 2.6,
    a: parA * 0.94,
    glow: 12 * tPar,
    main: true,
  });
  g.data([pX - 129, yRow2 - 37, 258, 74], P.bg, parA * 0.82);
  g.tex(`\\textcolor{${P.white}}{B[M_{i},\\, \\theta^{[i]}] \\;\\to\\; \\frac{\\partial J}{\\partial \\theta^{[i]}}}`, pX, yRow2, 20, 'formula', {
    a: parA,
  });

  // Layer i-1 independent branch below (yRow1)
  g.bezier([sX + 110, yRow1], [1025, yRow1], [1065, yRow1], [pX - 142, yRow1], P.green, {
    st: 2.2,
    a: parA * 0.72,
    t: tPar,
    arrow: true,
    dashed: true,
  });
  g.rect([pX - 134, yRow1 - 40, 268, 80], P.green, 1.8, parA * 0.78, true, true);
  g.tex(`\\textcolor{${P.green}}{\\frac{\\partial J}{\\partial \\theta^{[i-1]}}}`, pX, yRow1, 23, 'formula', {
    a: parA * 0.82,
  });

  // --- LANE 4: Far-Right Multi-GPU All-Reduce Communication Fabric ---
  const gpuA = Math.max(intro * 0.22, tGpu);
  g.line([gX, 260, gX, 760], P.cyan, 2.4, gpuA * 0.75, false, true);

  const gpuYs = [yRow3, yRow2, yRow1];
  for (let k = 0; k < gpuYs.length; k++) {
    const gy = gpuYs[k];
    g.gradRect([gX - 74, gy - 28, 148, 56], P.blue, P.cyan, {
      dir: 'x',
      line: P.cyan,
      st: 2.0,
      a: gpuA * 0.9,
      glow: 10 * tGpu,
      main: true,
    });
    g.data([gX - 69, gy - 23, 138, 46], P.bg, gpuA * 0.82);
    safeText(g, `GPU ${k}`, gX, gy, 22, 'anchor', {color: P.lightCyan, a: gpuA});
  }
  // Streaming finished gradient packet from top finished layer across to GPU bus!
  if (tGpu > 0.01) {
    g.bezier([pX + 140, yRow3], [1500, yRow3], [1560, yRow3], [gX - 82, yRow3], P.green, {
      st: 3.0,
      a: tGpu,
      t: tGpu,
      arrow: true,
      glow: 12,
    });
    g.bezier([pX + 140, yRow2], [1500, yRow2], [1560, yRow2], [gX - 82, yRow2], P.gold, {
      st: 2.4,
      a: tGpu * 0.85,
      t: tGpu,
      arrow: true,
      dashed: true,
    });
  }
};

// ===========================================================================
// S09 (Film #29): module_granularity_theorem_proof (2481f)
// Zoom into a module -> shatters into atomic gates (+, -, x, /, ReLU)
// paired 1-to-1 with O(1) golden backward gates -> proves Theorem 7.4.1 O(N)!
// ===========================================================================
const s09_module_granularity_theorem_proof: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const tSmall = on(b, 'smallFast', 40);
  const tAtom = on(b, 'atomic', 48);
  const tDiv = on(b, 'focus', 38);
  const tO1 = on(b, 'o1Cost', 44);
  const tCirc = on(b, 'circuitN', 42);
  const wProof = on(b, 'proofON', 52);

  // Top Band (y = 128): Mutually exclusive phaseSwap from early O(1) note to Theorem 7.4.1 proof
  const swapT = onAt(b, cueFrame(b, 'proofON') - 60, 50);
  const [earlyOut, proofIn] = phaseSwap(swapT);
  const earlyA = Math.max(intro * 0.65, tSmall, tAtom) * earlyOut;
  if (earlyA > 0.005) {
    safeText(g, 'Atomic Granularity', 960, 128, 28, 'anchor', {color: P.lightCyan, a: earlyA * 0.92});
  }
  if (proofIn > 0.005 && wProof > 0.005) {
    g.tex(
      `\\text{Theorem 7.4.1:} \\quad \\textcolor{${P.cyan}}{N} \\cdot \\textcolor{${P.gold}}{O(1)} = \\textcolor{${P.green}}{O(N)}`,
      960,
      128,
      42,
      'formula',
      {a: proofIn * clamp(wProof * 2.2), write: wProof},
    );
  }

  // Outer macro-module shell fades smoothly outward as atomic gates crystallize inside (0 hard cuts!)
  const shellA = intro * (1 - tAtom * 0.72);
  if (shellA > 0.01) {
    g.rect([190, 232, 1540, 488], P.cyan, 2.2, shellA * 0.82, true, tAtom > 0.3);
    const titleShellA = intro * (1 - tAtom);
    if (titleShellA > 0.01) {
      g.tex(`\\textcolor{${P.cyan}}{M_{i}}`, 960, 476, 68, 'formula', {a: titleShellA * 0.85});
    }
  }

  // Row 1 (y = 340): 5 Atomic Forward Gates (+, -, x, /, ReLU)
  const gateW = 190;
  const gateH = 112;
  const fwdA = Math.max(intro * 0.18, tSmall * 0.55, tAtom);

  // Row 2 (y = 608): 5 Paired Golden Backward Gates (O(1) each)
  const backY = 608;
  const bwdA = Math.max(intro * 0.14, tO1);

  for (let i = 0; i < ATOMIC_GATES.length; i++) {
    const gt = ATOMIC_GATES[i];
    const stagger = i < 3 ? fwdA : Math.max(fwdA * 0.85, tDiv);

    // Forward atomic gate
    g.gradRect([gt.x - gateW * 0.5, gt.y - gateH * 0.5, gateW, gateH], gt.col, P.blue, {
      dir: 'y',
      line: gt.col,
      st: 2.2,
      a: stagger * 0.92,
      glow: 10 * Math.max(tAtom, tDiv),
      main: true,
    });
    g.data([gt.x - gateW * 0.5 + 5, gt.y - gateH * 0.5 + 5, gateW - 10, gateH - 10], P.bg, stagger * 0.82);
    g.tex(`\\textcolor{${P.white}}{${gt.sym}}`, gt.x, gt.y - 10, 34, 'formula', {a: stagger});
    g.tex(`\\textcolor{${P.lightCyan}}{O(1)}`, gt.x, gt.y + 32, 22, 'formula', {a: Math.max(stagger * 0.65, tO1)});

    // Forward directed edges between gates
    if (i < ATOMIC_GATES.length - 1) {
      const next = ATOMIC_GATES[i + 1];
      g.line([gt.x + gateW * 0.5 + 8, gt.y, next.x - gateW * 0.5 - 10, next.y], P.cyan, 2.4, stagger * 0.85, true);
    }

    // 1-to-1 vertical pairing tether & backward gate below
    const pairY = mix(gt.y + 40, backY, tO1);
    if (bwdA > 0.01) {
      g.line([gt.x, gt.y + gateH * 0.5 + 6, gt.x, pairY - gateH * 0.5 - 8], P.gold, 2.2, bwdA * 0.88, true, true, true);
      g.gradRect([gt.x - gateW * 0.5, pairY - gateH * 0.5, gateW, gateH], P.gold, P.orange, {
        dir: 'y',
        line: P.gold,
        st: 2.2,
        a: bwdA * 0.92,
        glow: 10 * tCirc,
        main: true,
      });
      g.data([gt.x - gateW * 0.5 + 5, pairY - gateH * 0.5 + 5, gateW - 10, gateH - 10], P.bg, bwdA * 0.82);
      g.tex(`\\textcolor{${P.gold}}{B[${gt.sym}]}`, gt.x, pairY - 12, 26, 'formula', {a: bwdA});
      g.tex(`\\textcolor{${P.green}}{O(1)}`, gt.x, pairY + 30, 23, 'formula', {a: bwdA});

      // Reverse backward flow arrows (right -> left!)
      if (i > 0) {
        const prev = ATOMIC_GATES[i - 1];
        g.line(
          [gt.x - gateW * 0.5 - 8, pairY, prev.x + gateW * 0.5 + 10, pairY],
          P.gold,
          2.4,
          bwdA * 0.85,
          true,
        );
      }
    }
  }

  // Bottom circuit size brace (spans full width & anchors height >= 48% on both stableFrames)
  const braceA = Math.max(intro * 0.4, tAtom * 0.7, tCirc);
  drawUnderBrace(g, 215, 1705, 704, 18, tCirc > 0.5 ? P.green : P.cyan, braceA * 0.85, true);
  g.tex(
    `\\textcolor{${P.cyan}}{N\\text{ forward gates}} \\quad\\longleftrightarrow\\quad \\textcolor{${P.gold}}{N\\text{ backward gates}}`,
    960,
    768,
    29,
    'formula',
    {a: Math.max(braceA * 0.55, tCirc)},
  );
};

// ===========================================================================
// S10 (Film #30): macro_module_engineering (2748f)
// 64 shimmering micro-atomic gates smoothly coalesce into 4 sculpted macro modules
// (MM, sigma, Conv2D, LN) + tailored analytic backward operator dock -> O(N) & HW Efficiency!
// ===========================================================================
const s10_macro_module_engineering: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const tOver = on(b, 'overhead', 38);
  const tCoarse = on(b, 'coarser', 66);
  const tMM = on(b, 'mm', 34);
  const tSig = on(b, 'sigma', 34);
  const tConv = on(b, 'focus', 34);
  const tLN = on(b, 'ln', 34);
  const tTail = on(b, 'tailored', 42);
  const wMatch = on(b, 'matchRuntime', 52);
  const tBound = on(b, 'boundAndMod', 40);

  // Top Band (y = 128): phaseSwap cleanly from Graph Overhead warning to Asymptotic Runtime Match Eq!
  const swapT = onAt(b, cueFrame(b, 'matchRuntime') - 64, 52);
  const [overOut, matchIn] = phaseSwap(swapT);
  const earlyTitleA = Math.max(intro * 0.7, tOver) * overOut;
  if (earlyTitleA > 0.005) {
    const [ovW, maW] = crossfade(tCoarse);
    safeText(g, 'Graph Scheduling Overhead', 960, 128, 28, 'anchor', {color: P.coral, a: earlyTitleA * ovW});
    safeText(g, 'Macro Modules', 960, 128, 28, 'anchor', {color: P.lightCyan, a: earlyTitleA * maW});
  }
  if (matchIn > 0.005 && wMatch > 0.005) {
    g.tex(
      `\\mathrm{Time}\\!\\left(\\textcolor{${P.gold}}{B[M_{i}]}\\right) = \\Theta\\!\\left(\\mathrm{Time}\\!\\left(\\textcolor{${P.cyan}}{M_{i}}\\right)\\right)`,
      960,
      128,
      40,
      'formula',
      {a: matchIn * clamp(wMatch * 2.2), write: wMatch},
    );
  }

  const macroY = 365;
  const macroH = 186;
  const macroTop = macroY - macroH * 0.5;
  const dockY = 642;

  // --- Phase 1 -> 2: 64 Micro Atomic Gates smoothly gliding into the 4 Macro Cluster Centers! ---
  const microA = intro * (1 - ease(clamp((tCoarse - 0.55) / 0.45)));
  if (microA > 0.01) {
    // Spiderweb overhead connections (fade out first as coarsening begins)
    const wireA = microA * (1 - clamp(tCoarse * 1.4)) * 0.36;
    if (wireA > 0.005) {
      for (let i = 0; i < MICRO_NODES.length; i++) {
        const n = MICRO_NODES[i];
        if (i % 16 < 15) {
          const r = MICRO_NODES[i + 1];
          g.line([n.sx, n.sy, r.sx, r.sy], P.coral, 1.0, wireA);
        }
        if (i + 16 < MICRO_NODES.length) {
          const d = MICRO_NODES[i + 16];
          g.line([n.sx, n.sy, d.sx, d.sy], P.axis, 1.0, wireA * 0.8);
        }
      }
    }
    // 64 micro nodes coalesce smoothly into each macro module center
    for (let i = 0; i < MICRO_NODES.length; i++) {
      const n = MICRO_NODES[i];
      const cl = MACRO_CLUSTERS[n.cluster];
      const tx = cl.x + cl.w * 0.5;
      const ty = macroY;
      const px = mix(n.sx, tx, tCoarse);
      const py = mix(n.sy, ty, tCoarse);
      g.dot(px, py, mix(9.5, 4.0, tCoarse), tOver > 0.4 && tCoarse < 0.3 ? P.coral : cl.c1, microA * 0.85, i % 8 === 0);
    }
  }

  // --- Phase 2: 4 Sculpted Macro Modules (MM, sigma, Conv2D, LN) ---
  const cLits = [tMM, tSig, tConv, tLN];
  const macroBase = ease(clamp((tCoarse - 0.3) / 0.7));

  for (let i = 0; i < MACRO_CLUSTERS.length; i++) {
    const cl = MACRO_CLUSTERS[i];
    const lit = cLits[i];
    const a = Math.max(macroBase * 0.86, lit);
    const cx = cl.x + cl.w * 0.5;

    if (a > 0.01) {
      g.gradRect([cl.x, macroTop, cl.w, macroH], cl.c1, cl.c2, {
        dir: 'y',
        line: cl.c1,
        st: mix(1.8, 2.8, lit),
        a: a * 0.92,
        glow: 12 * lit,
        main: true,
      });
      g.data([cl.x + 6, macroTop + 6, cl.w - 12, macroH - 12], P.bg, a * 0.76);
      drawModuleInterior(g, cl.id, cx, macroTop + 128, cl.w, macroH, cl.c1, a * 0.88);
      g.tex(`\\textcolor{${P.white}}{${cl.tex}}`, cx, macroTop + 48, 36, 'formula', {a});
      safeText(g, cl.label, cx, macroTop - 26, 21, 'gloss', {color: cl.c1, a: a * 0.9});

      if (i < MACRO_CLUSTERS.length - 1) {
        const next = MACRO_CLUSTERS[i + 1];
        g.line([cl.x + cl.w + 10, macroY, next.x - 12, macroY], cl.c1, 2.8, a * 0.88, true);
      }
    }

    // --- Phase 3: Tailored Analytic Backward Operator Dock beneath each Macro Module ---
    const dockA = Math.max(macroBase * 0.24, tTail);
    if (dockA > 0.01) {
      g.line([cx, macroTop + macroH + 8, cx, dockY - 54], P.gold, 2.4, dockA * 0.9, true, true);
      g.gradRect([cl.x + 20, dockY - 48, cl.w - 40, 96], P.gold, P.green, {
        dir: 'x',
        line: P.gold,
        st: mix(1.6, 2.6, Math.max(tTail, wMatch)),
        a: dockA * 0.92,
        glow: 10 * Math.max(wMatch, tBound),
        main: true,
      });
      g.data([cl.x + 25, dockY - 43, cl.w - 50, 86], P.bg, dockA * 0.84);
      g.tex(`\\textcolor{${P.gold}}{${cl.backTex}}`, cx, dockY - 14, 27, 'formula', {a: dockA});
      g.tex(`\\textcolor{${P.green}}{${cl.costTex}}`, cx, dockY + 24, 22, 'formula', {
        a: Math.max(dockA * 0.55, wMatch),
      });
    }
  }

  // Bottom architectural summary tags (well above y = 890)
  const footA = Math.max(macroBase * 0.4, tBound);
  if (footA > 0.01) {
    drawUnderBrace(g, 165, 1755, 722, 16, P.green, footA * 0.8, true);
    safeText(g, 'O(N) Bound & Hardware Efficiency', 960, 774, 24, 'anchor', {color: P.green, a: footA});
  }
};

// ===========================================================================
// Exported Act 3 Scene Table & Painter
// ===========================================================================
const scenes: Record<string, Draw> = {
  compositional_loss_pipeline: s01_compositional_loss_pipeline,
  parameterized_vs_fixed_modules: s02_parameterized_vs_fixed_modules,
  forward_pass_activations: s03_forward_pass_activations,
  backward_activation_chain: s04_backward_activation_chain,
  parameters_as_second_inputs: s05_parameters_as_second_inputs,
  modular_backprop_equations: s06_modular_backprop_equations,
  activation_memory_question: s07_activation_memory_question,
  interleaving_and_memory_release: s08_interleaving_and_memory_release,
  module_granularity_theorem_proof: s09_module_granularity_theorem_proof,
  macro_module_engineering: s10_macro_module_engineering,
};

export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
