// CS229 Spring 2026 Lecture 13 — Act 6 (s51..s60):
// Systems Truth of LoRA, Multi-Tenant Serving & Synthesis.
// True 3B1B v4 Gold Standard: 100% pure English canvas, zero CJK, zero camera jitter,
// zero text clutter, Cotton-Paper Archival Plate #3 in s54.
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  offAt,
  onAt,
  safeText,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

// Helper: draw a crisp subtle dimension bracket (vertical or horizontal)
function drawDimBracketV(
  g: Stage,
  x: number,
  y0: number,
  y1: number,
  dir: -1 | 1,
  color: string,
  a: number,
  hook = 12,
  st = 2,
): void {
  if (a <= 0 || Math.abs(y1 - y0) < 4) return;
  g.path(
    [
      [x + dir * hook, y0],
      [x, y0],
      [x, y1],
      [x + dir * hook, y1],
    ],
    color,
    st,
    a,
    false,
    false,
  );
}

function drawDimBracketH(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  dir: -1 | 1,
  color: string,
  a: number,
  hook = 12,
  st = 2,
): void {
  if (a <= 0 || Math.abs(x1 - x0) < 4) return;
  g.path(
    [
      [x0, y + dir * hook],
      [x0, y],
      [x1, y],
      [x1, y + dir * hook],
    ],
    color,
    st,
    a,
    false,
    false,
  );
}

// Helper: draw a clean miniature GPU die icon
function drawGpuChip(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  borderColor: string,
  a: number,
  main = true,
): void {
  if (a <= 0) return;
  g.rect([x, y, w, h], borderColor, 2.2, a, main);
  // Subtle top & bottom connector pins
  const pins = 5;
  for (let i = 0; i < pins; i++) {
    const px = mix(x + w * 0.16, x + w * 0.84, i / (pins - 1));
    g.line([px, y - 9, px, y], borderColor, 2, a * 0.65);
    g.line([px, y + h, px, y + h + 9], borderColor, 2, a * 0.65);
  }
}

// Helper: draw an isometric-style 3D wireframe + shaded slab via cinema3d
function drawSlab3D(
  g: Stage,
  cam: ReturnType<typeof makeCam3D>,
  cx: number,
  cy: number,
  z0: number,
  z1: number,
  hx: number,
  hy: number,
  topCol: string,
  sideCol: string,
  edgeCol: string,
  a: number,
  main = true,
): void {
  if (a <= 0) return;
  const p = (v: Vec3): Point => {
    const pr = cam.project(v);
    return [pr.x, pr.y];
  };
  const b00 = p([cx - hx, cy - hy, z0]);
  const b10 = p([cx + hx, cy - hy, z0]);
  const b11 = p([cx + hx, cy + hy, z0]);
  const b01 = p([cx - hx, cy + hy, z0]);
  const t00 = p([cx - hx, cy - hy, z1]);
  const t10 = p([cx + hx, cy - hy, z1]);
  const t11 = p([cx + hx, cy + hy, z1]);
  const t01 = p([cx - hx, cy + hy, z1]);

  // Front-facing side quads (for yaw ~ -0.58, camera views from -x, -y, +z)
  g.poly([b00, b01, t01, t00], {fill: sideCol, line: edgeCol, st: 1.4, a: a * 0.62, fillAlpha: 0.56, main});
  g.poly([b00, b10, t10, t00], {fill: sideCol, line: edgeCol, st: 1.4, a: a * 0.78, fillAlpha: 0.68, main});
  // Top face
  g.poly([t00, t10, t11, t01], {fill: topCol, line: edgeCol, st: 1.8, a: a * 0.94, fillAlpha: 0.84, main});
}

// ============================================================================
// s51: LoRA Forward & Backward Compute Truth
// frames=2736, stableFrames=[1280, 2326]
// ============================================================================
function s51(g: Stage, b: Clock): void {
  const intro = onAt(b, 12, 36);
  const eqWrite = onAt(b, 650, 56); // finishes 706 (<< 1280)
  const fwdIn = onAt(b, 580, 42);
  const w0Bar = onAt(b, 710, 48);
  const baBar = onAt(b, 920, 40);
  const bottlePulse = onAt(b, 1230, 44) * offAt(b, 1620, 40);
  const bwdIn = onAt(b, 1580, 44);
  const wtGradIn = onAt(b, 1970, 44);
  const wtShrink = onAt(b, 2060, 54);
  const actGradIn = onAt(b, 2240, 48);
  const actPulse = onAt(b, 2430, 48);
  const flopsCompare = onAt(b, 2560, 46);

  // Master forward formula at top center (y = 104)
  if (eqWrite > 0) {
    g.tex(`h = \\textcolor{${P.cyan}}{W_0 x} + \\textcolor{${P.gold}}{\\frac{\\alpha}{r} B A x}`, 690, 104, 40, 'formula', {
      a: onAt(b, 640, 24),
      write: eqWrite,
    });
  }

  // ---- UPPER TRACK: FORWARD PASS (y = 200..415) ----
  const fA = mix(0.28, 1, fwdIn) * intro;
  safeText(g, 'Forward Pass', 120, 194, 24, 'anchor', {color: P.lightCyan, a: fA, align: 'left', weight: 700});

  // Input node x
  drawGlowDot(g, 148, 312, 16, P.white, {a: fA, glow: 8, coreRatio: 0.45, main: true});
  g.tex('x', 148, 354, 28, 'formula', {color: P.white, a: fA});

  // Output node h
  drawGlowDot(g, 1218, 312, 16, P.white, {a: fA, glow: 8, coreRatio: 0.45, main: true});
  g.tex('h', 1218, 354, 28, 'formula', {color: P.white, a: fA});

  // Beams from x to dense W_0 and low-rank B A
  g.bezier([164, 304], [202, 270], [225, 270], [262, 270], P.cyan, {st: 2.8, a: fA * 0.9, t: clamp(0.2 + 0.8 * w0Bar), arrow: true});
  g.bezier([164, 322], [202, 366], [225, 366], [262, 366], P.gold, {st: 2.4, a: fA * (0.25 + 0.75 * baBar), t: clamp(0.2 + 0.8 * baBar), arrow: true});

  // Giant Dense Bar: W_0 x (proportional 880px width)
  const w0W = mix(140, 860, ease(w0Bar));
  g.gradRect([268, 224, w0W, 92], P.blue, P.cyan, {
    dir: 'x',
    line: P.lightCyan,
    st: 2,
    a: fA * (0.35 + 0.65 * w0Bar),
    glow: mix(4, 16, bottlePulse),
    main: true,
  });
  if (bottlePulse > 0.01) {
    g.rect([268, 224, w0W, 92], P.coral, 3.2, bottlePulse * 0.85, false, false, 14);
  }
  if (w0Bar > 0.5) {
    const la = ease((w0Bar - 0.5) / 0.5);
    g.tex('W_0 x', 698, 266, 32, 'formula', {color: P.white, a: la});
    safeText(g, 'Dense Bottleneck', 698, 300, 20, 'gloss', {color: P.white, a: la * 0.86});
  }
  // Connect W_0 bar to h
  g.bezier([1134, 270], [1168, 270], [1182, 296], [1202, 306], P.cyan, {st: 2.8, a: fA * w0Bar, arrow: true});

  // Tiny Low-Rank Bar: B A x (true tiny proportional width = 56px)
  const baW = mix(12, 58, ease(baBar));
  g.gradRect([268, 344, baW, 44], P.orange, P.gold, {
    dir: 'x',
    line: P.gold,
    st: 1.8,
    a: fA * (0.22 + 0.78 * baBar),
    glow: 8 * baBar,
    main: true,
  });
  if (baBar > 0.4) {
    const la = ease((baBar - 0.4) / 0.6);
    g.tex('B A x', 356, 408, 26, 'formula', {color: P.gold, a: la, align: 'left'});
    safeText(g, 'Cheap', 452, 408, 21, 'gloss', {color: P.gold, a: la * 0.88, align: 'left'});
  }
  // Thin gold continuation wire from B A x to h
  g.bezier([328, 366], [860, 366], [1155, 366], [1202, 320], P.gold, {st: 2.0, a: fA * baBar * 0.78, dashed: true, arrow: true});

  // Horizontal separator between Forward and Backward
  g.line([115, 440, 1255, 440], P.axis, 1.2, intro * 0.45, false, false, true);

  // ---- LOWER TRACK: BACKWARD PASS (y = 472..786) ----
  const bA = mix(0.18, 1, bwdIn) * intro;
  safeText(g, 'Backward Pass', 120, 478, 24, 'anchor', {color: P.purple, a: bA, align: 'left', weight: 700});

  // Incoming upstream gradient node delta h on right
  drawGlowDot(g, 1218, 636, 16, P.purple, {a: bA, glow: 10, coreRatio: 0.42, main: true});
  g.tex('\\delta h', 1218, 678, 28, 'formula', {color: P.purple, a: bA});

  // Right-to-left split arrows from delta h
  g.bezier([1202, 624], [1174, 558], [1158, 558], [1134, 558], P.gold, {st: 2.4, a: bA * (0.3 + 0.7 * wtGradIn), arrow: true});
  g.bezier([1202, 646], [1174, 686], [1158, 686], [1134, 686], P.coral, {st: 2.8, a: bA * (0.3 + 0.7 * actGradIn), arrow: true});

  // Branch 1: Weight Gradients (ghost full dense outline collapses to tiny A, B bar!)
  g.rect([268, 534, 860, 48], P.axis, 1.6, bA * (0.35 + 0.45 * wtGradIn), false, true);
  const gradW = mix(860, 62, ease(wtShrink));
  const [fullGradA, loraGradA] = crossfade(wtShrink);
  if (fullGradA > 0.01) {
    g.gradRect([1128 - gradW, 534, gradW, 48], P.purple, P.magenta, {
      dir: 'x',
      line: P.purple,
      st: 1.5,
      a: bA * wtGradIn * fullGradA * 0.85,
      main: false,
    });
  }
  if (loraGradA > 0.01) {
    g.gradRect([1128 - gradW, 534, gradW, 48], P.orange, P.gold, {
      dir: 'x',
      line: P.gold,
      st: 1.8,
      a: bA * wtGradIn * loraGradA,
      glow: 10 * loraGradA,
      main: true,
    });
  }
  if (wtGradIn > 0.3) {
    g.tex('\\nabla_{A,B}', 1020, 558, 26, 'formula', {color: P.gold, a: bA * ease(wtShrink), align: 'right'});
    safeText(g, 'Weight Grad Shrinks', 284, 558, 21, 'gloss', {color: P.gold, a: bA * ease(wtShrink) * 0.9, align: 'left'});
  }

  // Branch 2: Activation Gradients (giant dense W_0^T remains full width 860px!)
  const actW = mix(120, 860, ease(actGradIn));
  const [actBlueA, actCoralA] = crossfade(actPulse);
  if (actBlueA > 0.01) {
    g.gradRect([1128 - actW, 640, actW, 92], P.cyan, P.blue, {
      dir: 'x',
      line: P.lightCyan,
      st: 2,
      a: bA * (0.25 + 0.75 * actGradIn) * actBlueA,
      main: true,
    });
  }
  if (actCoralA > 0.01) {
    g.gradRect([1128 - actW, 640, actW, 92], P.coral, P.orange, {
      dir: 'x',
      line: P.coral,
      st: 2.4,
      a: bA * actGradIn * actCoralA,
      glow: 14 * actCoralA,
      main: true,
    });
  }
  if (actGradIn > 0.45) {
    const la = ease((actGradIn - 0.45) / 0.55);
    g.tex('W_0^{\\top} \\delta h', 698, 680, 32, 'formula', {color: P.white, a: la});
    safeText(g, 'Activation Grad Bottleneck', 698, 714, 20, 'gloss', {color: P.white, a: la * 0.88});
  }
  // Outgoing arrow to earlier layer delta x
  g.line([262, 686, 174, 686], P.coral, 2.8, bA * actGradIn, true, false);
  drawGlowDot(g, 148, 686, 15, P.coral, {a: bA * actGradIn, glow: 8, coreRatio: 0.42});
  g.tex('\\delta x', 148, 728, 28, 'formula', {color: P.coral, a: bA * actGradIn});

  // ---- RIGHT PANEL: TOTAL TRAINING FLOPs COMPARISON (x = 1350..1830) ----
  const rA = intro;
  g.line([1315, 165, 1315, 815], P.axis, 1.4, rA * 0.45);
  safeText(g, 'Total FLOPs', 1590, 194, 25, 'anchor', {color: P.white, a: rA, weight: 700});

  const baseY = 768;
  g.line([1365, baseY, 1815, baseY], P.gloss, 2, rA * 0.85, false, true);

  // Full FT column (x = 1415..1555, w = 140)
  const ftX = 1415;
  const colW = 140;
  const hFwd = 168;
  const hAct = 168;
  const hWt = 112;
  const ftGrow = onAt(b, 140, 50);
  const fH = hFwd * ftGrow;
  const aH = hAct * ftGrow;
  const wH = hWt * ftGrow;

  g.gradRect([ftX, baseY - fH, colW, fH], P.blue, P.cyan, {dir: 'y', line: P.lightCyan, st: 1.5, a: rA, main: true});
  g.gradRect([ftX, baseY - fH - aH, colW, aH], P.blue, P.coral, {dir: 'y', line: P.coral, st: 1.5, a: rA * 0.92, main: true});
  g.gradRect([ftX, baseY - fH - aH - wH, colW, wH], P.purple, P.magenta, {dir: 'y', line: P.purple, st: 1.5, a: rA * 0.92, main: true});

  if (ftGrow > 0.7) {
    const ta = ease((ftGrow - 0.7) / 0.3);
    safeText(g, 'Fwd', ftX + colW / 2, baseY - hFwd / 2, 20, 'gloss', {color: P.white, a: ta});
    safeText(g, 'Act', ftX + colW / 2, baseY - hFwd - hAct / 2, 20, 'gloss', {color: P.white, a: ta});
    safeText(g, 'Wt', ftX + colW / 2, baseY - hFwd - hAct - hWt / 2, 20, 'gloss', {color: P.white, a: ta});
  }
  safeText(g, 'Full FT', ftX + colW / 2, baseY + 34, 24, 'anchor', {color: P.gloss, a: rA});

  // LoRA column (x = 1625..1765, w = 140)
  const lrX = 1625;
  const lrFwdGrow = onAt(b, 740, 44);
  const lrActGrow = onAt(b, 2280, 48);
  const lrWtGrow = onAt(b, 2090, 40);
  const lfH = hFwd * lrFwdGrow;
  const laH = hAct * lrActGrow;
  const lwH = 22 * lrWtGrow;

  if (lfH > 1) {
    g.gradRect([lrX, baseY - lfH, colW, lfH], P.blue, P.cyan, {dir: 'y', line: P.lightCyan, st: 1.5, a: rA, main: true});
  }
  if (laH > 1) {
    g.gradRect([lrX, baseY - lfH - laH, colW, laH], P.blue, P.coral, {dir: 'y', line: P.coral, st: 1.5, a: rA * 0.92, main: true});
  }
  if (lwH > 1) {
    g.gradRect([lrX, baseY - lfH - laH - lwH, colW, lwH], P.orange, P.gold, {dir: 'y', line: P.gold, st: 1.5, a: rA, glow: 8, main: true});
  }
  // Subtle outline for LoRA column before backward enters
  g.rect([lrX, baseY - (hFwd + hAct + 22), colW, hFwd + hAct + 22], P.axis, 1.3, rA * (1 - lrActGrow * 0.65), false, true);
  safeText(g, 'LoRA', lrX + colW / 2, baseY + 34, 24, 'anchor', {color: P.gold, a: rA, weight: 700});

  // Dashed top comparison line & minimal savings callout
  if (flopsCompare > 0) {
    const topFT = baseY - (hFwd + hAct + hWt);
    const topLR = baseY - (hFwd + hAct + 22);
    g.line([ftX, topFT, lrX + colW + 14, topFT], P.gloss, 1.6, flopsCompare * 0.7, false, false, true);
    drawDimBracketV(g, lrX + colW + 20, topFT, topLR, -1, P.gold, flopsCompare, 8, 2.2);
    safeText(g, 'Barely Shrinks', 1590, topFT - 34, 23, 'anchor', {color: P.gold, a: flopsCompare, weight: 700});
  }
}

// ============================================================================
// s52: Optimizer States & Activations GPU Memory Audit
// frames=2465, stableFrames=[1155, 2095]
// ============================================================================
function s52(g: Stage, b: Clock): void {
  const intro = onAt(b, 20, 36);
  const w0In = onAt(b, 560, 48);
  const actIn = onAt(b, 930, 50);
  const gradIn = onAt(b, 1430, 44);
  const optIn = onAt(b, 1500, 56);
  const multIn = onAt(b, 1890, 40);
  const freezeCollapse = onAt(b, 2060, 66);

  const floorY = 788;
  const topY = 128;

  // Left vertical GPU VRAM scale rail (ensures rich architectural framing from f=20)
  g.line([180, floorY, 180, topY], P.gloss, 2.2, intro * 0.85, true, true);
  g.line([180, floorY, 1345, floorY], P.gloss, 2.2, intro * 0.85, false, true);
  safeText(g, 'GPU Memory', 180, 96, 25, 'anchor', {color: P.white, a: intro, weight: 700});

  // Subtle horizontal tick lines
  for (let k = 1; k <= 4; k++) {
    const ty = mix(floorY, topY + 20, k / 4);
    g.line([172, ty, 186, ty], P.gloss, 1.6, intro * 0.7);
    g.line([188, ty, 1330, ty], P.axis, 1, intro * 0.16, false, false, true);
  }

  // Two Memory Towers
  const ftX = 310;
  const lrX = 875;
  const colW = 335;

  // Faint ghost memory chassis outlines for both towers (present from intro for scale reference)
  g.rect([ftX, topY + 20, colW, floorY - (topY + 20)], P.axis, 1.4, intro * 0.32, true, true);
  g.rect([lrX, topY + 20, colW, floorY - (topY + 20)], P.axis, 1.4, intro * 0.32, true, true);

  safeText(g, 'Full Finetuning', ftX + colW / 2, floorY + 38, 27, 'anchor', {color: P.white, a: intro, weight: 700});
  safeText(g, 'LoRA', lrX + colW / 2, floorY + 38, 27, 'anchor', {color: P.gold, a: intro, weight: 700});

  // Layer 1: Base Weights W_0 (identical on both)
  const hW0 = 110 * w0In;
  if (hW0 > 1) {
    g.gradRect([ftX, floorY - hW0, colW, hW0], P.blue, P.cyan, {dir: 'x', line: P.lightCyan, st: 1.8, a: intro, main: true});
    g.gradRect([lrX, floorY - hW0, colW, hW0], P.blue, P.cyan, {dir: 'x', line: P.lightCyan, st: 1.8, a: intro, main: true});
    if (w0In > 0.55) {
      const la = ease((w0In - 0.55) / 0.45);
      g.tex('W_0', ftX + colW / 2, floorY - hW0 / 2, 30, 'formula', {color: P.white, a: la});
      g.tex('W_0', lrX + colW / 2, floorY - hW0 / 2, 30, 'formula', {color: P.white, a: la});
      // Equality bridge between towers
      g.line([ftX + colW + 14, floorY - hW0 / 2, lrX - 14, floorY - hW0 / 2], P.lightCyan, 1.8, la * 0.7, false, false, true);
      safeText(g, 'Same', (ftX + colW + lrX) / 2, floorY - hW0 / 2 - 22, 20, 'gloss', {color: P.lightCyan, a: la});
    }
  }

  // Layer 2: Activations (identical on both)
  const yActBase = floorY - hW0;
  const hAct = 162 * actIn;
  if (hAct > 1) {
    g.gradRect([ftX, yActBase - hAct, colW, hAct], P.purple, P.magenta, {dir: 'x', line: P.purple, st: 1.8, a: intro, main: true});
    g.gradRect([lrX, yActBase - hAct, colW, hAct], P.purple, P.magenta, {dir: 'x', line: P.purple, st: 1.8, a: intro, main: true});
    // Subtle layer-activation stripes inside both
    for (let s = 1; s <= 3; s++) {
      const sy = yActBase - (hAct * s) / 4;
      g.line([ftX + 12, sy, ftX + colW - 12, sy], P.white, 1, intro * actIn * 0.22);
      g.line([lrX + 12, sy, lrX + colW - 12, sy], P.white, 1, intro * actIn * 0.22);
    }
    if (actIn > 0.55) {
      const la = ease((actIn - 0.55) / 0.45);
      safeText(g, 'Activations', ftX + colW / 2, yActBase - hAct / 2, 24, 'anchor', {color: P.white, a: la});
      safeText(g, 'Activations', lrX + colW / 2, yActBase - hAct / 2, 24, 'anchor', {color: P.white, a: la});
      g.line([ftX + colW + 14, yActBase - hAct / 2, lrX - 14, yActBase - hAct / 2], P.purple, 1.8, la * 0.7, false, false, true);
      safeText(g, 'Same', (ftX + colW + lrX) / 2, yActBase - hAct / 2 - 22, 20, 'gloss', {color: P.purple, a: la});
    }
  }

  // Layer 3: Gradients (full in FT; collapses to sliver in LoRA)
  const yGradBase = yActBase - hAct;
  const hGradFT = 80 * gradIn;
  const hGradLR = mix(80, 9, ease(freezeCollapse)) * gradIn;
  if (hGradFT > 1) {
    g.gradRect([ftX, yGradBase - hGradFT, colW, hGradFT], P.orange, P.coral, {dir: 'x', line: P.orange, st: 1.6, a: intro, main: true});
    if (gradIn > 0.5) {
      safeText(g, 'Gradients', ftX + colW / 2, yGradBase - hGradFT / 2, 23, 'anchor', {color: P.white, a: ease((gradIn - 0.5) / 0.5)});
    }
  }

  // Layer 4: Adam Optimizer States (huge in FT; collapses to razor-thin gold cap in LoRA)
  const yOptBaseFT = yGradBase - hGradFT;
  const hOptFT = 288 * optIn;
  if (hOptFT > 1) {
    g.gradRect([ftX, yOptBaseFT - hOptFT, colW, hOptFT], P.coral, P.orange, {dir: 'y', line: P.coral, st: 2, a: intro, main: true});
    // Sub-bands: Momentum (m), Variance (v), Master FP32
    const band1 = yOptBaseFT - hOptFT * 0.34;
    const band2 = yOptBaseFT - hOptFT * 0.67;
    g.line([ftX + 10, band1, ftX + colW - 10, band1], P.white, 1.2, optIn * 0.4, false, false, true);
    g.line([ftX + 10, band2, ftX + colW - 10, band2], P.white, 1.2, optIn * 0.4, false, false, true);
    if (optIn > 0.6) {
      const la = ease((optIn - 0.6) / 0.4);
      safeText(g, 'Adam States', ftX + colW / 2, yOptBaseFT - hOptFT * 0.83, 24, 'anchor', {color: P.white, a: la, weight: 700});
      safeText(g, 'Momentum m', ftX + colW / 2, yOptBaseFT - hOptFT * 0.50, 21, 'gloss', {color: P.white, a: la * 0.9});
      safeText(g, 'Variance v', ftX + colW / 2, yOptBaseFT - hOptFT * 0.17, 21, 'gloss', {color: P.white, a: la * 0.9});
    }
  }

  // Left bracket on Full FT tower showing 6-12x multiple
  if (multIn > 0 && hOptFT > 20) {
    drawDimBracketV(g, ftX - 24, yOptBaseFT - hOptFT, yGradBase, 1, P.coral, multIn, 12, 2.4);
    g.tex('6\\text{-}12\\times', ftX - 36, (yOptBaseFT - hOptFT + yGradBase) / 2, 26, 'formula', {
      color: P.coral,
      a: multIn,
      align: 'right',
    });
  }

  // Right Tower (LoRA): Gradients + Adam States smoothly collapse into golden A,B cap!
  const hOptLR = mix(288, 15, ease(freezeCollapse)) * optIn;
  const [lrPreA, lrPostA] = crossfade(freezeCollapse);
  if (hGradLR + hOptLR > 1) {
    if (lrPreA > 0.01) {
      g.gradRect([lrX, yGradBase - hGradLR - hOptLR, colW, hGradLR + hOptLR], P.coral, P.orange, {
        dir: 'y',
        line: P.coral,
        st: 1.6,
        a: intro * lrPreA * 0.55,
        main: false,
      });
    }
    if (lrPostA > 0.01) {
      g.gradRect([lrX, yGradBase - hGradLR - hOptLR, colW, hGradLR + hOptLR], P.orange, P.gold, {
        dir: 'x',
        line: P.gold,
        st: 2.2,
        a: intro * lrPostA,
        glow: 14 * lrPostA,
        main: true,
      });
    }
  }

  // Freed Memory Bracket on Right Tower after collapse
  if (freezeCollapse > 0.45) {
    const sa = ease((freezeCollapse - 0.45) / 0.55);
    const ftTop = yOptBaseFT - hOptFT;
    const lrTop = yGradBase - hGradLR - hOptLR;
    g.line([ftX + colW + 10, ftTop, lrX + colW + 18, ftTop], P.green, 1.6, sa * 0.75, false, false, true);
    drawDimBracketV(g, lrX + colW + 24, ftTop, lrTop - 8, -1, P.green, sa, 12, 2.6);
    safeText(g, 'Saved VRAM', lrX + colW + 44, (ftTop + lrTop) / 2 - 14, 24, 'anchor', {
      color: P.green,
      a: sa,
      align: 'left',
      weight: 700,
    });
    g.tex('\\text{No } W_0 \\text{ States}', lrX + colW + 44, (ftTop + lrTop) / 2 + 24, 23, 'formula', {
      color: P.green,
      a: sa * 0.9,
      align: 'left',
    });

    // Callout to the tiny golden A, B cap
    g.line([lrX + colW + 84, lrTop + 12, lrX + colW + 10, lrTop + 12], P.gold, 2.2, sa, true);
    g.tex('A, B \\text{ only}', lrX + colW + 96, lrTop + 12, 26, 'formula', {
      color: P.gold,
      a: sa,
      align: 'left',
    });
  }

  // Right-Side Clean Legend Ledger (x = 1435..1845)
  const legX = 1440;
  const rows: readonly {lbl: string; latex: string; t: number; col: string}[] = [
    {lbl: 'Base Weights', latex: 'W_0', t: w0In, col: P.cyan},
    {lbl: 'Activations', latex: '\\text{Cached}', t: actIn, col: P.purple},
    {lbl: 'Gradients', latex: '\\nabla', t: gradIn, col: P.orange},
    {lbl: 'Adam States', latex: 'm, v', t: optIn, col: P.coral},
  ];
  rows.forEach(({lbl, latex, t, col}, idx) => {
    const ry = 215 + idx * 145;
    const ra = intro * (0.25 + 0.75 * t);
    g.data([legX, ry - 14, 22, 28], col, ra);
    safeText(g, lbl, legX + 38, ry - 2, 24, 'anchor', {color: P.white, a: ra, align: 'left', weight: 700});
    g.tex(latex, legX + 38, ry + 34, 23, 'formula', {color: col, a: ra * 0.9, align: 'left'});
  });
}

// ============================================================================
// s53: FSDP Multi-GPU Sharding Caveat vs Tight Single-GPU Budget
// frames=2856, stableFrames=[1345, 2428]
// ============================================================================
function s53(g: Stage, b: Clock): void {
  const intro = onAt(b, 18, 36);
  const fsdpIn = onAt(b, 310, 46);
  const shardFlow = onAt(b, 680, 72);
  const domIn = onAt(b, 1140, 44);
  const loraShaveLeft = onAt(b, 1560, 56);
  const rightFocus = onAt(b, 1860, 52);
  const shaveTen = onAt(b, 2380, 60);
  const oneGpuWin = onAt(b, 2620, 44);

  // Subtle vertical divider between Left (Multi-GPU FSDP) & Right (Single-GPU Budget)
  g.line([1045, 96, 1045, 830], P.axis, 1.5, intro * 0.55);

  // ---- LEFT HALF: MULTI-GPU FSDP SHARDING (x = 85..1005) ----
  const lA = intro;
  safeText(g, 'Multi-GPU FSDP', 540, 96, 28, 'anchor', {color: P.lightCyan, a: lA, weight: 700});

  // Top unified optimizer/gradient pool before sharding (x = 240..840, y = 142..226)
  const poolX = 240;
  const poolW = 600;
  const poolY = 144;
  const poolH = 74;
  g.gradRect([poolX, poolY, poolW, poolH], P.orange, P.coral, {
    dir: 'x',
    line: P.coral,
    st: 2,
    a: lA * (0.35 + 0.65 * fsdpIn),
    main: true,
  });
  safeText(g, 'Gradients + Adam States', 540, poolY + 37, 23, 'anchor', {
    color: P.white,
    a: lA * (0.45 + 0.55 * fsdpIn),
    weight: 700,
  });

  // 4 Sharded partition dividers on the top pool
  for (let i = 1; i < 4; i++) {
    const sx = poolX + (poolW * i) / 4;
    g.line([sx, poolY, sx, poolY + poolH], P.white, 2, lA * shardFlow * 0.85, false, false, true);
  }

  // 4 GPU Chips arranged across x = 100..990, y = 376..788
  const gpuW = 196;
  const gpuH = 406;
  const gpuY = 382;
  const gpuXs = [100, 328, 556, 784];

  gpuXs.forEach((gx, idx) => {
    const s0 = poolX + (poolW * idx) / 4;
    const s1 = poolX + (poolW * (idx + 1)) / 4;
    // Flowing shard ribbon from top pool into each GPU
    if (shardFlow > 0.01) {
      g.zoomRibbon([s0 + 6, s1 - 6, poolY + poolH + 4], [gx + 18, gx + gpuW - 18, gpuY - 12], P.coral, {
        fill2: P.orange,
        line: P.coral,
        st: 1.5,
        a: lA * shardFlow * (1 - loraShaveLeft * 0.55),
        fillAlpha: 0.24,
        t: shardFlow,
        main: false,
      });
    }

    drawGpuChip(g, gx, gpuY, gpuW, gpuH, P.gloss, lA * (0.4 + 0.6 * fsdpIn), true);
    safeText(g, `GPU ${idx + 1}`, gx + gpuW / 2, gpuY + gpuH + 34, 21, 'number', {color: P.gloss, a: lA});

    // Inside each GPU (bottom-up): Weights + Activations + 1/4 Sharded Optimizer
    const innerX = gx + 14;
    const innerW = gpuW - 28;
    const floor = gpuY + gpuH - 12;

    const hW = 114 * (0.45 + 0.55 * domIn);
    const hA = 166 * (0.45 + 0.55 * domIn);
    const hShard = mix(54, 11, ease(loraShaveLeft)) * shardFlow;

    g.gradRect([innerX, floor - hW, innerW, hW], P.blue, P.cyan, {dir: 'x', line: P.lightCyan, st: 1.2, a: lA * 0.92, main: true});
    g.gradRect([innerX, floor - hW - hA, innerW, hA], P.purple, P.magenta, {dir: 'x', line: P.purple, st: 1.2, a: lA * 0.92, main: true});

    if (hShard > 1) {
      const [preA, postA] = crossfade(loraShaveLeft);
      if (preA > 0.01) {
        g.gradRect([innerX, floor - hW - hA - hShard, innerW, hShard], P.orange, P.coral, {
          dir: 'x',
          line: P.coral,
          st: 1.4,
          a: lA * preA,
          main: false,
        });
      }
      if (postA > 0.01) {
        g.gradRect([innerX, floor - hW - hA - hShard, innerW, hShard], P.orange, P.gold, {
          dir: 'x',
          line: P.gold,
          st: 1.6,
          a: lA * postA,
          glow: 8 * postA,
          main: false,
        });
      }
    }

    if (idx === 0) {
      safeText(g, 'Weights', innerX + innerW / 2, floor - hW / 2, 20, 'gloss', {color: P.white, a: lA * 0.92});
      safeText(g, 'Activations', innerX + innerW / 2, floor - hW - hA / 2, 20, 'gloss', {color: P.white, a: lA * 0.92});
    }
    if (shardFlow > 0.65 && loraShaveLeft < 0.7) {
      g.tex('\\tfrac{1}{4}', innerX + innerW / 2, floor - hW - hA - hShard / 2, 22, 'formula', {
        color: P.white,
        a: lA * ease((shardFlow - 0.65) / 0.35) * (1 - loraShaveLeft),
      });
    }
  });

  if (loraShaveLeft > 0.45) {
    const ma = ease((loraShaveLeft - 0.45) / 0.55);
    safeText(g, 'Modest Per-GPU Gain', 540, 300, 24, 'anchor', {color: P.gold, a: ma, weight: 700});
  }

  // ---- RIGHT HALF: TIGHT SINGLE-GPU BUDGET (x = 1095..1845) ----
  const rA = intro * mix(0.32, 1, rightFocus);
  safeText(g, 'Tight Single-GPU Budget', 1475, 96, 28, 'anchor', {color: P.gold, a: rA, weight: 700});

  const rFloor = 788;
  const redlineY = 312; // 100% single-GPU VRAM limit

  // Redline 100% VRAM capacity ceiling
  g.line([1095, redlineY, 1840, redlineY], P.coral, 2.8, rA, false, true, true, 8 * rightFocus);
  safeText(g, '100% VRAM', 1702, redlineY - 24, 21, 'anchor', {color: P.coral, a: rA, align: 'left', weight: 700});
  safeText(g, '1-GPU Limit', 1702, redlineY + 26, 20, 'gloss', {color: P.coral, a: rA * 0.9, align: 'left'});

  // Floor line
  g.line([1105, rFloor, 1835, rFloor], P.gloss, 2, rA * 0.85, false, true);

  // Left Bar (Full FT: 108% -> Spills over -> Needs 2 GPUs)
  const b1X = 1142;
  const bW = 200;
  const hFull = 516; // 788 - 516 = 272 (40px above 312 redline!)
  g.gradRect([b1X, rFloor - 180, bW, 180], P.blue, P.cyan, {dir: 'x', line: P.lightCyan, st: 1.5, a: rA * 0.9, main: true});
  g.gradRect([b1X, rFloor - 405, bW, 225], P.purple, P.magenta, {dir: 'x', line: P.purple, st: 1.5, a: rA * 0.9, main: true});
  g.gradRect([b1X, rFloor - hFull, bW, hFull - 405], P.orange, P.coral, {dir: 'y', line: P.coral, st: 2.2, a: rA, glow: 10 * rightFocus, main: true});
  safeText(g, 'Full FT', b1X + bW / 2, rFloor + 34, 24, 'anchor', {color: P.coral, a: rA, weight: 700});
  safeText(g, 'Needs 2 GPUs', b1X + bW / 2, rFloor - hFull - 28, 22, 'anchor', {color: P.coral, a: rA, weight: 700});

  // Right Bar (LoRA: starts at 108%, shaves 10% at f=2380 -> lands cleanly at 94% below redline!)
  const b2X = 1465;
  const hLoRA = mix(516, 428, ease(shaveTen)); // lands at y = 360 (48px below 312 redline!)
  g.gradRect([b2X, rFloor - 180, bW, 180], P.blue, P.cyan, {dir: 'x', line: P.lightCyan, st: 1.5, a: rA * 0.9, main: true});
  g.gradRect([b2X, rFloor - 405, bW, 225], P.purple, P.magenta, {dir: 'x', line: P.purple, st: 1.5, a: rA * 0.9, main: true});
  const [ovA, fitA] = crossfade(shaveTen);
  if (ovA > 0.01) {
    g.gradRect([b2X, rFloor - hLoRA, bW, Math.max(8, hLoRA - 405)], P.orange, P.coral, {
      dir: 'y',
      line: P.coral,
      st: 2,
      a: rA * ovA,
      main: false,
    });
  }
  if (fitA > 0.01) {
    g.gradRect([b2X, rFloor - hLoRA, bW, Math.max(8, hLoRA - 405)], P.green, P.gold, {
      dir: 'x',
      line: P.gold,
      st: 2.2,
      a: rA * fitA,
      glow: 12 * fitA,
      main: true,
    });
  }
  safeText(g, 'LoRA', b2X + bW / 2, rFloor + 34, 24, 'anchor', {color: P.gold, a: rA, weight: 700});

  // Shaved -10% callout arrow & 2 -> 1 GPU victory badge
  if (shaveTen > 0.3) {
    const sa = ease((shaveTen - 0.3) / 0.7);
    g.rect([b2X, rFloor - 516, bW, 88], P.gold, 1.8, sa * 0.65, false, true);
    g.line([b2X + bW / 2, rFloor - 506, b2X + bW / 2, rFloor - 436], P.gold, 3, sa, true, false, false, 8);
    safeText(g, '-10% Peak', b2X + bW / 2, rFloor - 538, 23, 'number', {color: P.gold, a: sa, weight: 700});
  }
  if (oneGpuWin > 0) {
    g.tex('2 \\to 1 \\text{ GPU}', b2X + bW / 2, 206, 30, 'formula', {
      color: P.green,
      a: oneGpuWin,
      glow: 10,
    });
  }
}

// ============================================================================
// s54: 300gsm ARCHIVAL COTTON-PAPER DERIVATION PLATE #3 — LoRA Specification
// frames=2551, stableFrames=[1191, 2168]
// 100% Pure English + LaTeX, ZERO CJK!
// ============================================================================
function s54(g: Stage, b: Clock): void {
  const plateA = onAt(b, 12, 42);
  const headerT = onAt(b, 50, 48);
  const basePathIn = onAt(b, 470, 54);
  const dimWrite = onAt(b, 770, 54); // completes 824 (<< 1191)
  const bypassIn = onAt(b, 900, 56);
  const facWrite = onAt(b, 980, 54); // completes 1034 (<< 1191)
  const masterWrite = onAt(b, 1320, 58); // completes 1378 (between 1191 & 2168)
  const tableFrame = onAt(b, 1520, 42);
  const row1In = onAt(b, 1572, 44);
  const row2In = onAt(b, 1764, 44);
  const row3In = onAt(b, 1986, 48);
  const countWrite = onAt(b, 2310, 52); // completes 2362 (>> 2168)

  // MUST emit g.paper() FIRST so check-act-frames allows PAPER_INK on all subsequent marks!
  // Dimensions: 1620 x 745 -> 84.4% width, 83.7% height, y = 92..837 (<= 875 safe!)
  g.paper([150, 92, 1620, 745], plateA, 54);

  // Archival Title Bar inside the plate
  g.text('LoRA: Low-Rank Adaptation Specification', 208, 138, 30, 'anchor', {
    color: PAPER_INK.carbon,
    a: plateA,
    align: 'left',
    weight: 700,
  });
  g.text('Archival Plate III', 1712, 138, 21, 'source', {
    color: PAPER_INK.sepia,
    a: plateA * 0.9,
    align: 'right',
  });
  g.booktabsRule(206, 1714, 164, PAPER_INK.faintRule, {a: plateA, t: headerT, double: true, seed: 541});

  // ---- UPPER LEFT: FOUNTAIN-PEN ARCHITECTURE DIAGRAM (x = 215..925, y = 196..482) ----
  const dA = plateA * (0.28 + 0.72 * basePathIn);

  // Input x node at (258, 342)
  g.dot(258, 342, 7, PAPER_INK.carbon, dA);
  g.tex('x', 228, 342, 28, 'formula', {color: PAPER_INK.carbon, a: dA, ink: 'fountain'});

  // Upper Frozen W_0 branch
  g.inkBezier([266, 336], [308, 272], [340, 272], [384, 272], PAPER_INK.prussian, {
    st: 2.4,
    a: dA,
    t: clamp(0.2 + 0.8 * basePathIn),
    arrow: true,
    seed: 542,
  });

  // Frozen W_0 matrix block (watercolor wash + hand-inked border)
  const wBox: [number, number, number, number] = [392, 208, 210, 128];
  g.watercolor(wBox, PAPER_INK.prussianWash, {a: dA * 0.72, t: clamp(0.2 + 0.8 * basePathIn), style: 'wash', seed: 543});
  g.inkLine([wBox[0], wBox[1], wBox[0] + wBox[2], wBox[1]], PAPER_INK.prussian, {st: 2.2, a: dA, seed: 544});
  g.inkLine([wBox[0] + wBox[2], wBox[1], wBox[0] + wBox[2], wBox[1] + wBox[3]], PAPER_INK.prussian, {st: 2.2, a: dA, seed: 545});
  g.inkLine([wBox[0] + wBox[2], wBox[1] + wBox[3], wBox[0], wBox[1] + wBox[3]], PAPER_INK.prussian, {st: 2.2, a: dA, seed: 546});
  g.inkLine([wBox[0], wBox[1] + wBox[3], wBox[0], wBox[1]], PAPER_INK.prussian, {st: 2.2, a: dA, seed: 547});

  g.tex('W_0', 497, 260, 34, 'formula', {color: PAPER_INK.prussian, a: dA, ink: 'fountain'});
  g.text('Frozen', 497, 304, 20, 'gloss', {color: PAPER_INK.sepia, a: dA * 0.9});

  // Arrow from W_0 to summation node (812, 342)
  g.inkBezier([606, 272], [696, 272], [750, 294], [790, 326], PAPER_INK.prussian, {
    st: 2.4,
    a: dA,
    t: clamp(0.2 + 0.8 * basePathIn),
    arrow: true,
    seed: 548,
  });

  // Lower Low-Rank Bypass: A -> B -> (alpha / r)
  const bpA = plateA * (0.2 + 0.8 * bypassIn);
  g.inkBezier([266, 348], [308, 418], [338, 418], [374, 418], PAPER_INK.ochre, {
    st: 2.4,
    a: bpA,
    t: clamp(0.15 + 0.85 * bypassIn),
    arrow: true,
    seed: 549,
  });

  // Matrix A (r x d_in, wide-thin bottleneck)
  const aBox: [number, number, number, number] = [382, 394, 118, 48];
  g.watercolor(aBox, PAPER_INK.ochreWash, {a: bpA * 0.78, t: clamp(0.15 + 0.85 * bypassIn), style: 'wash', seed: 550});
  g.rect(aBox, PAPER_INK.ochre, 2.0, bpA);
  g.tex('A', 441, 418, 28, 'formula', {color: PAPER_INK.ochre, a: bpA, ink: 'fountain'});
  g.tex('r \\times d_{\\mathrm{in}}', 441, 462, 20, 'formula', {color: PAPER_INK.sepia, a: bpA, ink: 'fountain'});

  // Arrow A -> B
  g.inkLine([504, 418, 554, 418], PAPER_INK.ochre, {st: 2.2, a: bpA, arrow: true, seed: 551});

  // Matrix B (d_out x r, tall-narrow)
  const bBox: [number, number, number, number] = [562, 376, 62, 84];
  g.watercolor(bBox, PAPER_INK.vermilionWash, {a: bpA * 0.78, t: clamp(0.15 + 0.85 * bypassIn), style: 'wash', seed: 552});
  g.rect(bBox, PAPER_INK.vermilion, 2.0, bpA);
  g.tex('B', 593, 418, 28, 'formula', {color: PAPER_INK.vermilion, a: bpA, ink: 'fountain'});
  g.tex('d_{\\mathrm{out}} \\times r', 593, 476, 20, 'formula', {color: PAPER_INK.sepia, a: bpA, ink: 'fountain'});

  // Arrow B -> sum with scaling alpha / r
  g.inkBezier([628, 418], [712, 418], [754, 392], [790, 358], PAPER_INK.vermilion, {
    st: 2.4,
    a: bpA,
    t: clamp(0.15 + 0.85 * bypassIn),
    arrow: true,
    seed: 553,
  });
  g.tex('\\frac{\\alpha}{r}', 700, 354, 25, 'formula', {color: PAPER_INK.ochre, a: bpA, ink: 'fountain'});

  // Summation node (+) and output h
  drawRing(g, 812, 342, 20, PAPER_INK.carbon, {st: 2.2, a: dA, glow: 0});
  g.tex('+', 812, 342, 26, 'formula', {color: PAPER_INK.carbon, a: dA, ink: 'fountain'});
  g.inkLine([834, 342, 888, 342], PAPER_INK.carbon, {st: 2.4, a: dA, arrow: true, seed: 554});
  g.tex('h', 910, 342, 30, 'formula', {color: PAPER_INK.carbon, a: dA, ink: 'fountain'});

  // ---- UPPER RIGHT: MASTER DERIVATION EQUATIONS (x = 975..1715, y = 200..478) ----
  // Soft gold watercolor wash behind master equation
  g.watercolor([976, 212, 728, 96], PAPER_INK.goldWash, {
    a: plateA * onAt(b, 1300, 36) * 0.42,
    t: onAt(b, 1300, 42),
    style: 'wash',
    seed: 555,
  });

  if (masterWrite > 0) {
    g.tex(`h = \\textcolor{${PAPER_INK.prussian}}{W_0} x + \\textcolor{${PAPER_INK.ochre}}{\\frac{\\alpha}{r}} \\textcolor{${PAPER_INK.vermilion}}{B} \\textcolor{${PAPER_INK.ochre}}{A} x`, 1340, 260, 40, 'formula', {
      color: PAPER_INK.carbon,
      a: plateA,
      write: masterWrite,
      ink: 'fountain',
    });
  }

  if (facWrite > 0) {
    g.tex(`\\Delta W = \\textcolor{${PAPER_INK.vermilion}}{B}\\textcolor{${PAPER_INK.ochre}}{A}, \\quad r \\ll \\min(d_{\\mathrm{out}}, d_{\\mathrm{in}})`, 1340, 362, 29, 'formula', {
      color: PAPER_INK.carbon,
      a: plateA,
      write: facWrite,
      ink: 'fountain',
    });
  }

  if (dimWrite > 0) {
    g.tex(`W_0 \\in \\mathbb{R}^{d_{\\mathrm{out}} \\times d_{\\mathrm{in}}},\\; B \\in \\mathbb{R}^{d_{\\mathrm{out}} \\times r},\\; A \\in \\mathbb{R}^{r \\times d_{\\mathrm{in}}}`, 1340, 438, 24, 'formula', {
      color: PAPER_INK.sepia,
      a: plateA,
      write: dimWrite,
      ink: 'fountain',
    });
  }

  // ---- LOWER ZONE: ARCHIVAL BOOKTABS SPECIFICATION TABLE (y = 516..768) ----
  const tA = plateA * (0.25 + 0.75 * tableFrame);
  g.booktabsRule(206, 1714, 514, PAPER_INK.carbon, {a: tA, t: clamp(0.2 + 0.8 * tableFrame), double: false, seed: 560});

  // Table Headers
  g.text('Parameter', 224, 544, 21, 'anchor', {color: PAPER_INK.sepia, a: tA, align: 'left', weight: 700});
  g.text('Role in Adaptation', 550, 544, 21, 'anchor', {color: PAPER_INK.sepia, a: tA, align: 'left', weight: 700});
  g.text('Mathematical Specification', 1125, 544, 21, 'anchor', {color: PAPER_INK.sepia, a: tA, align: 'left', weight: 700});
  g.booktabsRule(206, 1714, 568, PAPER_INK.faintRule, {a: tA, t: clamp(0.2 + 0.8 * tableFrame), double: false, seed: 561});

  // Row 1: Rank r
  const r1A = plateA * (0.18 + 0.82 * row1In);
  g.text('Rank', 224, 608, 22, 'anchor', {color: PAPER_INK.carbon, a: r1A, align: 'left', weight: 700});
  g.tex('r', 310, 608, 26, 'formula', {color: PAPER_INK.ochre, a: r1A, align: 'left', ink: 'fountain'});
  g.text('Controls update subspace dimension', 550, 608, 22, 'gloss', {color: PAPER_INK.carbon, a: r1A, align: 'left'});
  g.tex('\\mathrm{rank}(\\Delta W) \\le r \\ll \\min(d_{\\mathrm{out}}, d_{\\mathrm{in}})', 1125, 608, 24, 'formula', {
    color: PAPER_INK.prussian,
    a: r1A,
    align: 'left',
    ink: 'fountain',
  });

  // Row 2: Scale alpha / r
  const r2A = plateA * (0.18 + 0.82 * row2In);
  g.text('Scale', 224, 666, 22, 'anchor', {color: PAPER_INK.carbon, a: r2A, align: 'left', weight: 700});
  g.tex('\\alpha / r', 310, 666, 25, 'formula', {color: PAPER_INK.ochre, a: r2A, align: 'left', ink: 'fountain'});
  g.text('Scales update magnitude relative to base', 550, 666, 22, 'gloss', {color: PAPER_INK.carbon, a: r2A, align: 'left'});
  g.tex('\\text{Stabilizes step size across } r', 1125, 666, 23, 'formula', {
    color: PAPER_INK.ochre,
    a: r2A,
    align: 'left',
    ink: 'fountain',
  });

  // Row 3: Zero Init & Parameter Savings
  const r3A = plateA * (0.18 + 0.82 * row3In);
  g.text('Init & Size', 224, 724, 22, 'anchor', {color: PAPER_INK.carbon, a: r3A, align: 'left', weight: 700});
  g.tex('B = 0', 354, 724, 25, 'formula', {color: PAPER_INK.vermilion, a: r3A, align: 'left', ink: 'fountain'});
  g.text('Exact start at pretrained weights', 550, 724, 22, 'gloss', {color: PAPER_INK.carbon, a: r3A, align: 'left'});
  if (countWrite > 0) {
    g.tex('r(d_{\\mathrm{out}} + d_{\\mathrm{in}}) \\ll d_{\\mathrm{out}} d_{\\mathrm{in}}', 1125, 724, 25, 'formula', {
      color: PAPER_INK.emerald,
      a: r3A,
      align: 'left',
      write: countWrite,
      ink: 'fountain',
    });
  } else {
    g.tex('\\Delta W_{\\mathrm{init}} = 0', 1125, 724, 24, 'formula', {
      color: PAPER_INK.vermilion,
      a: r3A,
      align: 'left',
      ink: 'fountain',
    });
  }

  g.booktabsRule(206, 1714, 764, PAPER_INK.carbon, {a: tA, t: clamp(0.2 + 0.8 * tableFrame), double: false, seed: 562});

  // Scholarly citation footer (bottom-right of plate, pure English)
  g.text('Hu et al. 2022 · Ma & Ng, CS229 Notes, Ch. 15.2, pp. 194-195', 1712, 804, 19, 'source', {
    color: PAPER_INK.sepia,
    a: plateA * 0.92,
    align: 'right',
  });
}

// ============================================================================
// s55: Multi-Tenant Serving — The True Killer Application of LoRA
// frames=2692, stableFrames=[1252, 2288]
// ============================================================================
function s55(g: Stage, b: Clock): void {
  const intro = onAt(b, 18, 40);
  const killerIn = onAt(b, 850, 46);
  const fullStackIn = onAt(b, 1440, 68);
  const explodePulse = onAt(b, 1760, 48);
  const loraHubIn = onAt(b, 1920, 60);
  const adaptersIn = onAt(b, 2320, 56);

  // Subtle vertical stage divider
  g.line([925, 92, 925, 832], P.axis, 1.4, intro * 0.5);

  // ---- LEFT HALF: FULL FINETUNING MEMORY EXPLOSION (3D Slabs) ----
  const lA = intro * (0.35 + 0.65 * fullStackIn);
  safeText(g, 'Full Finetuning', 465, 96, 28, 'anchor', {color: P.coral, a: intro, weight: 700});

  const camL = makeCam3D({yaw: -0.58, pitch: 0.48, dist: 6.5, cx: 465, cy: 432, scale: 750});
  drawGrid3D(g, camL, {
    xRange: [-2.2, 2.2],
    yRange: [-1.8, 1.8],
    z: -0.95,
    stepX: 1.1,
    stepY: 0.9,
    color: P.axis,
    borderColor: P.coral,
    a: lA * 0.28,
    borderAlpha: lA * 0.55,
    main: true,
  });

  // 6 giant heavy monolithic copies W_1..W_k painted in strict back-to-front depth order
  const slabPos: readonly {sx: number; sy: number; latex: string; order: number}[] = [
    {sx: 1.25, sy: 0.85, latex: 'W_3', order: 2},
    {sx: 0.0, sy: 0.85, latex: 'W_2', order: 1},
    {sx: 1.25, sy: -0.75, latex: 'W_k', order: 5},
    {sx: -1.25, sy: 0.85, latex: 'W_1', order: 0},
    {sx: 0.0, sy: -0.75, latex: 'W_5', order: 4},
    {sx: -1.25, sy: -0.75, latex: 'W_4', order: 3},
  ];
  slabPos.forEach(({sx, sy, latex, order}) => {
    const tSlab = onAt(b, 1430 + order * 52, 44);
    const sa = intro * (order === 0 ? 0.5 + 0.5 * tSlab : tSlab);
    if (sa <= 0.01) return;
    const h = mix(0.25, 1.18, ease(order === 0 ? Math.max(0.45, tSlab) : tSlab));
    drawSlab3D(g, camL, sx, sy, -0.92, -0.92 + h, 0.46, 0.46, P.coral, P.orange, P.white, sa * 0.9, true);
    const topProj = camL.project([sx, sy, -0.92 + h + 0.06]);
    g.tex(latex, topProj.x, topProj.y, 24, 'formula', {color: P.white, a: sa});
  });

  if (explodePulse > 0) {
    safeText(g, 'k Full Copies Explode VRAM', 465, 818, 25, 'anchor', {
      color: P.coral,
      a: explodePulse,
      weight: 700,
    });
  }

  // ---- RIGHT HALF: LORA MULTI-TENANT CONSTELLATION (3D Shared Core + Adapter Ring) ----
  const rA = intro * (0.4 + 0.6 * Math.max(killerIn, loraHubIn));
  safeText(g, 'Multi-Tenant LoRA', 1425, 96, 28, 'anchor', {color: P.gold, a: intro, weight: 700});

  const camR = makeCam3D({yaw: -0.52, pitch: 0.46, dist: 6.4, cx: 1425, cy: 432, scale: 785});

  // Translucent 3D base floor halo
  drawGrid3D(g, camR, {
    xRange: [-2.1, 2.1],
    yRange: [-2.1, 2.1],
    z: -0.78,
    stepX: 1.05,
    stepY: 1.05,
    color: P.blue,
    borderColor: P.cyan,
    a: rA * 0.22,
    borderAlpha: rA * 0.5,
    main: true,
  });

  // Monumental 3D Cylindrical Shared Base Core W_0 at center
  const coreH = mix(0.4, 1.42, ease(Math.max(0.4, loraHubIn)));
  drawSurface3D(
    g,
    camR,
    (u, v) => [0.64 * Math.cos(u), 0.64 * Math.sin(u), mix(-0.76, -0.76 + coreH, v)],
    [0, Math.PI * 2],
    [0, 1],
    {
      nu: 24,
      nv: 6,
      color: P.cyan,
      color2: P.blue,
      wireColor: P.lightCyan,
      wireSt: 0.7,
      a: rA * 0.82,
      shadeStrength: 0.5,
      main: true,
    },
  );
  // Top glowing cap of W_0 cylinder
  const capPts: Point[] = [];
  for (let i = 0; i <= 28; i++) {
    const th = (i / 28) * Math.PI * 2;
    const pr = camR.project([0.64 * Math.cos(th), 0.64 * Math.sin(th), -0.76 + coreH]);
    capPts.push([pr.x, pr.y]);
  }
  g.poly(capPts, {fill: P.lightCyan, line: P.white, st: 2, a: rA * 0.9, fillAlpha: 0.62, glow: 14 * loraHubIn, main: true});

  const coreLabel = camR.project([0, 0, -0.76 + coreH * 0.56]);
  g.tex('W_0', coreLabel.x, coreLabel.y, 40, 'formula', {color: P.white, a: rA, glow: 12});

  // Orbiting Constellation of 10 Lightweight Tenant Adapters (A_k, B_k)
  const orbitR = 1.78;
  const orbitZ = 0.08;
  const orbitRing: Vec3[] = [];
  for (let i = 0; i <= 48; i++) {
    const th = (i / 48) * Math.PI * 2;
    orbitRing.push([orbitR * Math.cos(th), orbitR * Math.sin(th), orbitZ]);
  }
  drawCurve3D(g, camR, orbitRing, P.gold, {st: 1.8, a: rA * (0.25 + 0.55 * adaptersIn), dashed: true});

  const numAdapters = 10;
  const hubPr = camR.project([0, 0, orbitZ]);
  for (let k = 0; k < numAdapters; k++) {
    const th = (k / numAdapters) * Math.PI * 2 - 0.35;
    const ax3: Vec3 = [orbitR * Math.cos(th), orbitR * Math.sin(th), orbitZ];
    const ap = camR.project(ax3);
    const nodeA = intro * (0.2 + 0.8 * onAt(b, 2040 + k * 28, 36));
    const col = k % 3 === 0 ? P.gold : k % 3 === 1 ? P.green : P.lightCyan;

    // Light filament to shared base core
    g.line([ap.x, ap.y, hubPr.x, hubPr.y], col, 1.5, nodeA * 0.48);
    // Tiny adapter jewel
    drawGlowDot(g, ap.x, ap.y, 11, col, {a: nodeA, glow: 10, coreRatio: 0.45, main: true});
    if (k === 0) {
      g.tex('(A_1, B_1)', ap.x + 18, ap.y + 4, 21, 'formula', {color: P.gold, a: nodeA, align: 'left'});
    } else if (k === 3) {
      g.tex('(A_2, B_2)', ap.x - 16, ap.y - 24, 21, 'formula', {color: P.gold, a: nodeA, align: 'right'});
    } else if (k === 7) {
      g.tex('(A_k, B_k)', ap.x - 10, ap.y + 34, 21, 'formula', {color: P.green, a: nodeA, align: 'center'});
    }
  }

  // Clean bottom anchor summary
  if (loraHubIn > 0.3) {
    const la = ease((loraHubIn - 0.3) / 0.7);
    safeText(g, 'One Shared Base + k Tiny Adapters', 1425, 818, 25, 'anchor', {
      color: P.gold,
      a: la,
      weight: 700,
    });
  }
}

// ============================================================================
// s56: 1,000 Customized Users Memory Math & GPU Utilization Waveform
// frames=2696, stableFrames=[1258, 2292]
// ============================================================================
function s56(g: Stage, b: Clock): void {
  const intro = onAt(b, 16, 36);
  const baseIn = onAt(b, 240, 44);
  const adapterIn = onAt(b, 520, 44);
  const thousandLoRA = onAt(b, 920, 56);
  const mathWrite = onAt(b, 1320, 54); // completes 1374 (between 1258 & 2292)
  const fullBlowup = onAt(b, 1620, 62);
  const idleWaveIn = onAt(b, 1980, 52);
  const pooledWaveIn = onAt(b, 2320, 58);

  // ---- UPPER ZONE: 1,000 USERS MEMORY SCALE RULER (y = 95..455) ----
  safeText(g, '1,000 Customized Models', 960, 88, 28, 'anchor', {color: P.white, a: intro, weight: 700});

  // Track 1: 1,000 x Full Base Models (massive off-scale coral bar)
  const t1Y = 152;
  const fullA = intro * (0.35 + 0.65 * fullBlowup);
  safeText(g, 'Full FT', 100, t1Y + 34, 24, 'anchor', {color: P.coral, a: fullA, align: 'left', weight: 700});

  const fullW = mix(340, 1465, ease(Math.max(0.3, fullBlowup)));
  g.gradRect([315, t1Y, fullW, 68], P.orange, P.coral, {
    dir: 'x',
    line: P.coral,
    st: 2,
    a: fullA,
    glow: 10 * fullBlowup,
    main: true,
  });
  // Periodic copy ticks along the huge bar
  const ticks = 18;
  for (let i = 1; i < ticks; i++) {
    const tx = 315 + (fullW * i) / ticks;
    g.line([tx, t1Y + 6, tx, t1Y + 62], P.white, 1.1, fullA * 0.28);
  }
  g.tex('1{,}000 \\times W_0 \\;\\text{(Orders of Magnitude Larger)}', 345, t1Y + 34, 26, 'formula', {
    color: P.white,
    a: fullA,
    align: 'left',
  });
  // Continuation arrows at right edge indicating off-screen scale
  g.line([1790, t1Y + 34, 1848, t1Y + 34], P.coral, 3.2, fullA, true, false, false, 8);

  // Track 2: 1 Shared W_0 + 1,000 x 10M Adapters = W_0 + 10B (fits in 1 cluster!)
  const t2Y = 282;
  const lrA = intro * (0.4 + 0.6 * Math.max(baseIn, thousandLoRA));
  safeText(g, 'Shared LoRA', 100, t2Y + 34, 24, 'anchor', {color: P.gold, a: lrA, align: 'left', weight: 700});

  const baseW = 240 * (0.4 + 0.6 * baseIn);
  const adaptW = 54 * (0.2 + 0.8 * Math.max(adapterIn, thousandLoRA));
  g.gradRect([315, t2Y, baseW, 68], P.blue, P.cyan, {dir: 'x', line: P.lightCyan, st: 2, a: lrA, main: true});
  g.tex('1 \\times W_0', 315 + baseW / 2, t2Y + 34, 26, 'formula', {color: P.white, a: lrA});

  g.gradRect([315 + baseW + 4, t2Y, adaptW, 68], P.orange, P.gold, {
    dir: 'x',
    line: P.gold,
    st: 2,
    a: lrA * (0.3 + 0.7 * adapterIn),
    glow: 12 * thousandLoRA,
    main: true,
  });

  // Emerald single-cluster containment bracket under Track 2
  drawDimBracketH(g, 315, 315 + baseW + adaptW + 6, t2Y + 86, -1, P.green, lrA * thousandLoRA, 10, 2.4);
  safeText(g, 'Single Cluster', 315 + (baseW + adaptW) / 2, t2Y + 114, 22, 'anchor', {
    color: P.green,
    a: lrA * thousandLoRA,
    weight: 700,
  });

  // Clean Arithmetic Equation to the right of the compact LoRA bar
  if (mathWrite > 0) {
    g.tex(`\\textcolor{${P.cyan}}{1 \\times W_0} + 1{,}000 \\times \\textcolor{${P.gold}}{10\\text{M}} = \\textcolor{${P.cyan}}{W_0} + \\textcolor{${P.gold}}{10\\text{B}}`, 680, t2Y + 34, 34, 'formula', {
      a: lrA,
      align: 'left',
      write: mathWrite,
    });
  }

  // Horizontal divider separating Memory Math from Utilization Waveforms
  g.line([100, 444, 1820, 444], P.axis, 1.4, intro * 0.5);

  // ---- LOWER ZONE: DEDICATED IDLE VS POOLED HIGH GPU UTILIZATION (y = 480..835) ----
  const axLeft = createAxes2D({x0: 145, y0: 790, x1: 875, y1: 540, xRange: [0, 10], yRange: [0, 100]});
  const axRight = createAxes2D({x0: 1055, y0: 790, x1: 1795, y1: 540, xRange: [0, 10], yRange: [0, 100]});

  const leftWaveA = intro * (0.35 + 0.65 * idleWaveIn);
  const rightWaveA = intro * (0.35 + 0.65 * pooledWaveIn);

  safeText(g, 'Dedicated Copies: Mostly Idle', 510, 496, 25, 'anchor', {color: P.coral, a: leftWaveA, weight: 700});
  safeText(g, 'Shared Base: High GPU Utilization', 1425, 496, 25, 'anchor', {color: P.green, a: rightWaveA, weight: 700});

  drawAxes2D(g, axLeft, {
    a: leftWaveA,
    xTicks: [0, 5, 10],
    yTicks: [0, 50, 100],
    xFmt: v => `${v}s`,
    yFmt: v => `${v}%`,
    gridAlpha: 0.14,
  });
  drawAxes2D(g, axRight, {
    a: rightWaveA,
    xTicks: [0, 5, 10],
    yTicks: [0, 50, 100],
    xFmt: v => `${v}s`,
    yFmt: v => `${v}%`,
    gridAlpha: 0.14,
  });

  // Sparse intermittent single-user burst waveform
  const sparseFn = (x: number): number =>
    4 +
    44 * Math.exp(-(((x - 1.6) / 0.24) ** 2)) +
    36 * Math.exp(-(((x - 5.3) / 0.20) ** 2)) +
    40 * Math.exp(-(((x - 8.4) / 0.25) ** 2));

  // Pooled 1,000-tenant high utilization waveform
  const pooledFn = (x: number): number =>
    84 +
    6 * Math.sin(x * 1.9) +
    4.5 * Math.cos(x * 3.7) +
    3 * Math.sin(x * 6.1);

  drawCurve2D(g, axLeft, sparseFn, {
    color: P.coral,
    st: 3.4,
    a: leftWaveA,
    t: clamp(0.25 + 0.75 * idleWaveIn),
    glow: 10,
    steps: 120,
  });
  if (idleWaveIn > 0.5) {
    safeText(g, '~8% Avg Util', 510, 622, 23, 'number', {color: P.coral, a: ease((idleWaveIn - 0.5) / 0.5), weight: 700});
  }

  // Filled luminous green area under pooled utilization curve
  const pT = clamp(0.25 + 0.75 * pooledWaveIn);
  const polyPts: Point[] = [[axRight.px(0), axRight.py(0)]];
  const xEndR = mix(0, 10, pT);
  for (let i = 0; i <= 72; i++) {
    const xv = mix(0, xEndR, i / 72);
    polyPts.push([axRight.px(xv), axRight.py(pooledFn(xv))]);
  }
  polyPts.push([axRight.px(xEndR), axRight.py(0)]);
  g.poly(polyPts, {fill: P.green, fill2: P.cyan, a: rightWaveA * 0.28, fillAlpha: 0.9, main: false});

  drawCurve2D(g, axRight, pooledFn, {
    color: P.green,
    st: 3.6,
    a: rightWaveA,
    t: pT,
    glow: 12,
    steps: 120,
  });
  if (pooledWaveIn > 0.55) {
    safeText(g, '~86% Util · Low Latency', 1425, 678, 23, 'anchor', {
      color: P.green,
      a: ease((pooledWaveIn - 0.55) / 0.45),
      weight: 700,
    });
  }
}

// ============================================================================
// s57: Instant Adapter Swapping, Fast CPU->GPU Stream & Multi-Tenant Training
// frames=2599, stableFrames=[1218, 2209]
// ============================================================================
function s57(g: Stage, b: Clock): void {
  const intro = onAt(b, 16, 36);
  const preloadIn = onAt(b, 460, 48);
  const u1Route = onAt(b, 770, 48);
  const swapToU2 = onAt(b, 1230, 48); // crosses between User 1 & User 2 (after 1218!)
  const zeroDelayIn = onAt(b, 1450, 38);
  const cpuStreamIn = onAt(b, 1620, 56);
  const streamProgress = onAt(b, 1710, 120);
  const trainBatchIn = onAt(b, 2110, 54);

  // ---- LEFT/CENTER STAGE: GPU HBM HOT-SWAP ENGINE (x = 95..1210, y = 108..552) ----
  g.rect([95, 112, 1115, 438], P.cyan, 2.2, intro * 0.85, true);
  safeText(g, 'GPU HBM · Resident Inference Engine', 124, 144, 23, 'anchor', {
    color: P.lightCyan,
    a: intro,
    align: 'left',
    weight: 700,
  });

  // Resident Shared Base Model W_0
  g.gradRect([305, 224, 345, 200], P.blue, P.cyan, {
    dir: 'x',
    line: P.white,
    st: 2.2,
    a: intro * 0.94,
    glow: 12,
    main: true,
  });
  g.tex('W_0', 478, 306, 46, 'formula', {color: P.white, a: intro});
  safeText(g, 'Resident Base', 478, 364, 21, 'gloss', {color: P.white, a: intro * 0.88});

  // Preloaded Active Adapter Slots on the right side of GPU HBM
  const slotX = 815;
  const slotW = 295;
  const slotH = 66;
  const slotYs = [174, 260, 346, 432];
  const slotLabels: readonly {latex: string}[] = [
    {latex: '(A_1, B_1)'},
    {latex: '(A_2, B_2)'},
    {latex: '(A_3, B_3)'},
    {latex: '(A_k, B_k)'},
  ];

  const [u1A, u2A] = crossfade(swapToU2);

  slotYs.forEach((sy, idx) => {
    const isU1 = idx === 0;
    const isU2 = idx === 1;
    const isCold = idx === 3;
    const activeGlow = isU1 ? u1Route * u1A : isU2 ? u2A : isCold ? streamProgress : 0;
    const borderCol = isU1 ? P.gold : isU2 ? P.green : isCold ? P.magenta : P.axis;
    const fillCol = isU1 ? P.gold : isU2 ? P.green : isCold ? P.magenta : P.blue;
    const slotAlpha = isCold
      ? intro * (0.25 + 0.75 * streamProgress)
      : intro * (0.35 + 0.65 * preloadIn);

    g.gradRect([slotX, sy, slotW, slotH], fillCol, P.bg, {
      dir: 'x',
      line: borderCol,
      st: mix(1.5, 3.0, activeGlow),
      a: slotAlpha * mix(0.45, 1, activeGlow),
      glow: 14 * activeGlow,
      main: true,
    });
    g.tex(slotLabels[idx].latex, slotX + slotW / 2, sy + slotH / 2, 26, 'formula', {
      color: P.white,
      a: slotAlpha * mix(0.6, 1, activeGlow),
    });
  });

  // Live Request Routing: User 1 -> W_0 + (A_1, B_1), then instantaneous swap to User 2 -> W_0 + (A_2, B_2)
  const reqX = 148;
  const u1Y = 258;
  const u2Y = 390;

  // User 1 node & beam
  drawGlowDot(g, reqX, u1Y, 14, P.gold, {a: intro * (0.3 + 0.7 * u1Route * u1A), glow: 12 * u1Route * u1A});
  safeText(g, 'User 1', reqX, u1Y - 30, 21, 'anchor', {color: P.gold, a: intro * (0.35 + 0.65 * u1A)});
  g.bezier([reqX + 16, u1Y], [220, u1Y], [250, 286], [300, 286], P.gold, {
    st: 3.4,
    a: intro * u1Route * u1A,
    arrow: true,
    glow: 10 * u1A,
  });
  g.bezier([654, 286], [728, 286], [748, 207], [810, 207], P.gold, {
    st: 3.4,
    a: intro * u1Route * u1A,
    arrow: true,
    glow: 12 * u1A,
  });

  // User 2 node & beam
  drawGlowDot(g, reqX, u2Y, 14, P.green, {a: intro * (0.3 + 0.7 * u2A), glow: 12 * u2A});
  safeText(g, 'User 2', reqX, u2Y + 32, 21, 'anchor', {color: P.green, a: intro * (0.35 + 0.65 * u2A)});
  g.bezier([reqX + 16, u2Y], [220, u2Y], [250, 358], [300, 358], P.green, {
    st: 3.4,
    a: intro * u2A,
    arrow: true,
    glow: 10 * u2A,
  });
  g.bezier([654, 358], [728, 358], [748, 293], [810, 293], P.green, {
    st: 3.4,
    a: intro * u2A,
    arrow: true,
    glow: 12 * u2A,
  });

  if (zeroDelayIn > 0) {
    safeText(g, 'Instant Swap · 0 Reload', 478, 488, 24, 'anchor', {color: P.green, a: zeroDelayIn, weight: 700});
  }

  // ---- BOTTOM LEFT: FAST CPU RAM -> GPU ADAPTER STREAM (y = 612..822) ----
  const cA = intro * (0.28 + 0.72 * cpuStreamIn);
  g.rect([95, 624, 340, 178], P.gloss, 2, cA, true);
  safeText(g, 'CPU RAM · Cold Pool', 265, 662, 23, 'anchor', {color: P.gloss, a: cA, weight: 700});
  g.gradRect([135, 696, 118, 44], P.magenta, P.purple, {dir: 'x', line: P.magenta, st: 1.6, a: cA});
  g.tex('A_k, B_k', 194, 718, 22, 'formula', {color: P.white, a: cA});
  g.gradRect([274, 696, 126, 44], P.purple, P.blue, {dir: 'x', line: P.purple, st: 1.6, a: cA * 0.7});
  g.tex('A_{k+1}', 337, 718, 22, 'formula', {color: P.white, a: cA * 0.7});
  safeText(g, 'Tiny Low-Rank Stream', 265, 774, 20, 'gloss', {color: P.magenta, a: cA});

  // High-speed streaming curve from CPU RAM up into GPU slot 4
  g.bezier([438, 706], [690, 706], [738, 466], [810, 466], P.magenta, {
    st: 3.6,
    a: cA,
    t: clamp(0.15 + 0.85 * streamProgress),
    arrow: true,
    glow: 12 * cpuStreamIn,
  });
  // Moving packet dot gliding smoothly along the curve
  if (streamProgress > 0.05 && streamProgress < 0.98) {
    const t = streamProgress;
    const u = 1 - t;
    const px = u * u * u * 438 + 3 * u * u * t * 690 + 3 * u * t * t * 738 + t * t * t * 810;
    const py = u * u * u * 706 + 3 * u * u * t * 706 + 3 * u * t * t * 466 + t * t * t * 466;
    drawGlowDot(g, px, py, 10, P.magenta, {a: cA, glow: 14});
  }
  safeText(g, 'Fast PCIe Stream (ms)', 655, 742, 22, 'anchor', {color: P.magenta, a: cA * cpuStreamIn, weight: 700});
  safeText(g, 'vs. Slow Full Base Copy', 655, 778, 20, 'gloss', {color: P.axis, a: cA * cpuStreamIn});

  // ---- RIGHT PANEL: MULTI-TENANT BATCHED TRAINING (x = 1285..1830, y = 112..804) ----
  const tA = intro * (0.28 + 0.72 * trainBatchIn);
  g.line([1248, 112, 1248, 804], P.axis, 1.4, intro * 0.45);
  safeText(g, 'Multi-Tenant Training', 1558, 138, 26, 'anchor', {color: P.gold, a: tA, weight: 700});

  const jobXs = [1372, 1558, 1744];
  const jobCols = [P.gold, P.green, P.magenta];

  // Top 3 customer batches
  jobXs.forEach((jx, idx) => {
    g.gradRect([jx - 64, 192, 128, 52], jobCols[idx], P.bg, {dir: 'y', line: jobCols[idx], st: 1.8, a: tA, main: true});
    safeText(g, `Job ${idx + 1}`, jx, 218, 21, 'anchor', {color: P.white, a: tA});
    // Converging bezier into shared W_0
    g.bezier([jx, 246], [jx, 304], [1558 + (idx - 1) * 60, 314], [1558 + (idx - 1) * 60, 366], jobCols[idx], {
      st: 2.6,
      a: tA,
      t: clamp(0.2 + 0.8 * trainBatchIn),
      arrow: true,
    });
  });

  // Shared Batched Base-Weight Compute Core
  g.gradRect([1364, 372, 388, 128], P.blue, P.cyan, {
    dir: 'x',
    line: P.lightCyan,
    st: 2.2,
    a: tA,
    glow: 10 * trainBatchIn,
    main: true,
  });
  g.tex('\\text{Shared } W_0 \\text{ Batch}', 1558, 436, 28, 'formula', {color: P.white, a: tA});

  // Diverging concurrent updates to independent LoRA adapters
  jobXs.forEach((jx, idx) => {
    g.bezier([1558 + (idx - 1) * 60, 502], [1558 + (idx - 1) * 60, 558], [jx, 566], [jx, 622], jobCols[idx], {
      st: 2.6,
      a: tA,
      t: clamp(0.2 + 0.8 * trainBatchIn),
      arrow: true,
    });
    g.gradRect([jx - 72, 628, 144, 72], jobCols[idx], P.bg, {
      dir: 'y',
      line: jobCols[idx],
      st: 2,
      a: tA,
      glow: 8 * trainBatchIn,
      main: true,
    });
    g.tex(`\\Delta(A_${idx + 1}, B_${idx + 1})`, jx, 664, 22, 'formula', {color: P.white, a: tA});
  });
  safeText(g, 'Concurrent Adapter Updates', 1558, 766, 22, 'anchor', {color: P.gloss, a: tA});
}

// ============================================================================
// s58: LoRA Expressivity Tradeoff — 3D Low-Rank Subspace vs Distribution Shift
// frames=2563, stableFrames=[1186, 2179]
// ============================================================================
function s58(g: Stage, b: Clock): void {
  const intro = onAt(b, 16, 36);
  const planeIn = onAt(b, 510, 56);
  const nearIn = onAt(b, 780, 52);
  const shiftSlide = onAt(b, 1380, 120); // smoothly slides target from near-plane to far off-plane!
  const gapCallout = onAt(b, 1780, 46);
  const fullFtArc = onAt(b, 2060, 66);

  // ---- LEFT/CENTER 3D PARAMETER MANIFOLD (x = 95..1245, y = 85..695) ----
  const cam = makeCam3D({yaw: -0.62, pitch: 0.38, dist: 5.9, cx: 640, cy: 435, scale: 870});

  // 3D parameter update axes around W_0
  drawAxes3D(g, cam, {
    xRange: [-1.8, 1.8],
    yRange: [-1.8, 1.8],
    zRange: [-0.2, 1.95],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.72,
    st: 2.0,
    main: true,
  });

  // Low-rank subspace plane z = 0 (golden translucent sheet)
  drawSurface3D(
    g,
    cam,
    (u, v) => [u, v, 0],
    [-1.7, 1.7],
    [-1.7, 1.7],
    {
      nu: 12,
      nv: 12,
      color: P.gold,
      color2: P.orange,
      wireColor: P.gold,
      wireSt: 0.75,
      a: intro * (0.22 + 0.42 * planeIn),
      shadeStrength: 0.25,
      main: true,
    },
  );

  // Origin W_0 on the plane
  const oPr = cam.project([0, 0, 0]);
  drawGlowDot(g, oPr.x, oPr.y, 10, P.white, {a: intro, glow: 10});
  g.tex('W_0', oPr.x - 30, oPr.y + 26, 26, 'formula', {color: P.white, a: intro});

  // Plane label
  const plPr = cam.project([-1.52, -1.48, 0]);
  g.tex('\\mathrm{rank}(\\Delta W) \\le r', plPr.x + 12, plPr.y + 34, 25, 'formula', {
    color: P.gold,
    a: intro * (0.35 + 0.65 * planeIn),
    align: 'left',
  });

  // Target optimum W*: slides smoothly from Near (on-plane) to Far (high orthogonal z!)
  const s = ease(shiftSlide);
  const tx = mix(0.95, 1.25, s);
  const ty = mix(0.75, 1.05, s);
  const tz = mix(0.05, 1.62, s);

  const projPt = cam.project([tx, ty, 0]);
  const starPt = cam.project([tx, ty, tz]);

  // Golden LoRA trajectory constrained inside the low-rank plane z = 0
  const loraSteps = 32;
  const loraT = clamp(nearIn);
  if (loraT > 0.02) {
    const pts3: Vec3[] = [];
    for (let i = 0; i <= loraSteps; i++) {
      const f = (i / loraSteps) * loraT;
      pts3.push([tx * f, ty * f + 0.28 * Math.sin(Math.PI * f), 0.02]);
    }
    drawCurve3D(g, cam, pts3, P.gold, {st: 3.8, a: intro * nearIn, glow: 10, main: true});
    if (loraT > 0.85) {
      drawGlowDot(g, projPt.x, projPt.y, 9, P.gold, {a: intro * ease((loraT - 0.85) / 0.15), glow: 10});
    }
  }

  // Orthogonal Rank-Bottleneck Gap (appears as target lifts off the plane!)
  if (s > 0.08) {
    const ga = intro * ease((s - 0.08) / 0.45);
    g.line([projPt.x, projPt.y, starPt.x, starPt.y], P.coral, 3.0, ga, true, false, true, 10);
    if (gapCallout > 0) {
      safeText(g, 'Low-Rank Gap', (projPt.x + starPt.x) / 2 + 22, (projPt.y + starPt.y) / 2, 23, 'anchor', {
        color: P.coral,
        a: gapCallout,
        align: 'left',
        weight: 700,
      });
    }
  }

  // Target Star W*
  if (nearIn > 0.2) {
    const sa = intro * ease((nearIn - 0.2) / 0.8);
    drawRing(g, starPt.x, starPt.y, 16, P.cyan, {st: 2.8, a: sa, glow: 12});
    drawGlowDot(g, starPt.x, starPt.y, 7.5, P.white, {a: sa, glow: 12});
    g.tex('W^*', starPt.x + 24, starPt.y - 18, 28, 'formula', {color: P.white, a: sa, align: 'left'});
  }

  // Full-Parameter Finetuning 3D Curve lifting out of the plane to reach W*!
  if (fullFtArc > 0.02) {
    const fPts: Vec3[] = [];
    for (let i = 0; i <= 36; i++) {
      const f = (i / 36) * fullFtArc;
      fPts.push([tx * f, ty * f - 0.25 * Math.sin(Math.PI * f), tz * Math.pow(f, 0.85)]);
    }
    drawCurve3D(g, cam, fPts, P.cyan, {st: 4.2, a: intro * fullFtArc, glow: 14, main: true});
    if (fullFtArc > 0.6) {
      const mp = cam.project([tx * 0.45, ty * 0.45 - 0.24, tz * 0.56]);
      safeText(g, 'Full FT', mp.x - 18, mp.y - 22, 24, 'anchor', {
        color: P.cyan,
        a: ease((fullFtArc - 0.6) / 0.4),
        align: 'right',
        weight: 700,
      });
    }
  }

  // ---- RIGHT SIDE 2D TRADEOFF CURVE (x = 1345..1825, y = 165..560) ----
  const ax = createAxes2D({x0: 1365, y0: 540, x1: 1815, y1: 180, xRange: [0, 1], yRange: [0, 100]});
  safeText(g, 'Performance vs. Shift', 1590, 134, 24, 'anchor', {color: P.white, a: intro, weight: 700});
  drawAxes2D(g, ax, {
    a: intro * 0.9,
    xTicks: [0, 0.5, 1],
    yTicks: [0, 50, 100],
    xFmt: v => (v === 0 ? 'Near' : v === 0.5 ? 'Mid' : 'Far'),
    yFmt: v => `${v}`,
    gridAlpha: 0.14,
  });

  const fullPerf = (x: number) => 92 - 10 * x;
  const loraPerf = (x: number) => 91 - 10 * x - 34 * Math.pow(Math.max(0, x - 0.28) / 0.72, 2.0);
  const curveT = mix(0.38, 1, s);

  drawCurve2D(g, ax, fullPerf, {color: P.cyan, st: 3.4, a: intro, t: curveT, glow: 10});
  drawCurve2D(g, ax, loraPerf, {color: P.gold, st: 3.4, a: intro, t: curveT, glow: 10});

  // Live probe dot on both curves at current shift s
  const curX = mix(0.16, 0.92, s);
  drawGlowDot(g, ax.px(curX), ax.py(fullPerf(curX)), 7, P.cyan, {a: intro, glow: 10});
  drawGlowDot(g, ax.px(curX), ax.py(loraPerf(curX)), 7, P.gold, {a: intro, glow: 10});

  safeText(g, 'Full FT', ax.px(0.82), ax.py(fullPerf(0.82)) - 26, 21, 'anchor', {color: P.cyan, a: intro * (0.4 + 0.6 * fullFtArc)});
  safeText(g, 'LoRA Cap', ax.px(0.70), ax.py(loraPerf(0.70)) + 44, 21, 'anchor', {color: P.gold, a: intro * (0.4 + 0.6 * gapCallout), align: 'right'});

  // ---- BOTTOM CONTINUOUS DISTRIBUTION SHIFT SLIDER (x = 180..1740, y = 742..825) ----
  const slX0 = 220;
  const slX1 = 1700;
  const slY = 768;
  g.gradRect([slX0, slY - 5, slX1 - slX0, 10], P.gold, P.cyan, {
    dir: 'x',
    line: P.white,
    st: 1,
    a: intro * 0.85,
    main: true,
  });
  const puckX = mix(slX0 + 180, slX1 - 180, s);
  drawRing(g, puckX, slY, 17, P.white, {st: 3, a: intro, glow: 10});
  drawGlowDot(g, puckX, slY, 8, s < 0.5 ? P.gold : P.cyan, {a: intro, glow: 12});

  safeText(g, 'Small Shift · Style / Format', slX0, slY + 38, 22, 'anchor', {
    color: P.gold,
    a: intro * mix(1, 0.55, s),
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Distribution Shift', 960, slY - 34, 22, 'gloss', {color: P.gloss, a: intro});
  safeText(g, 'Large Shift · New Knowledge', slX1, slY + 38, 22, 'anchor', {
    color: P.cyan,
    a: intro * mix(0.55, 1, s),
    align: 'right',
    weight: 700,
  });
}

// ============================================================================
// s59: Figure 15.1 — Four Adaptation Methods Atlas (Pure Black, Zero Cards)
// frames=2704, stableFrames=[1282, 2298]
// ============================================================================
function s59(g: Stage, b: Clock): void {
  const intro = onAt(b, 20, 38);
  const srcWrite = onAt(b, 520, 56); // finishes 576 (<< 1282)
  const col1In = onAt(b, 660, 48);
  const col2In = onAt(b, 1190, 48);
  const col3In = onAt(b, 1600, 48);
  const col4In = onAt(b, 2170, 48);
  const allLift = onAt(b, 2480, 48);

  // Smooth spotlight weights (active column glows at 1.0, completed columns stay crisp at 0.58, all rise to 1.0 at end)
  const w1 = clamp(mix(0.32, 1, col1In) * mix(1, 0.62, col2In * (1 - allLift)));
  const w2 = clamp(mix(0.32, 1, col2In) * mix(1, 0.62, col3In * (1 - allLift)));
  const w3 = clamp(mix(0.32, 1, col3In) * mix(1, 0.62, col4In * (1 - allLift)));
  const w4 = clamp(mix(0.32, 1, col4In));

  // ---- TOP COMMON SOURCE: PRETRAINING OBJECTIVE ----
  if (srcWrite > 0) {
    g.tex(
      `\\min_{\\theta}\\; \\textcolor{${P.cyan}}{\\mathcal{L}_{\\mathrm{pre}}(\\theta)} \\;\\longrightarrow\\; \\textcolor{${P.white}}{\\hat{\\theta}}`,
      960,
      102,
      38,
      'formula',
      {a: intro, write: srcWrite, glow: 8},
    );
  } else {
    g.tex('\\hat{\\theta}', 960, 102, 38, 'formula', {color: P.cyan, a: intro * 0.7});
  }
  drawGlowDot(g, 960, 152, 9, P.cyan, {a: intro, glow: 12, main: true});

  const cxs = [255, 725, 1195, 1665];
  const weights = [w1, w2, w3, w4];
  const cols = [P.lightCyan, P.orange, P.green, P.gold];
  const titles = ['(a) Linear Probing', '(b) Full Finetuning', '(c) LP-FT', '(d) LoRA'];

  // Flowing branching ribbons from common pretrained source down to all 4 pathways
  cxs.forEach((cx, i) => {
    const a = intro * weights[i];
    g.bezier([960, 156], [960, 212], [cx, 186], [cx, 250], cols[i], {
      st: mix(2.0, 3.2, weights[i]),
      a: a * 0.88,
      arrow: true,
      glow: weights[i] > 0.8 ? 8 : 0,
    });
    safeText(g, titles[i], cx, 286, 26, 'anchor', {color: cols[i], a, weight: 700});
  });

  // ---- COLUMN (a): LINEAR PROBING (cx = 255) ----
  {
    const cx = cxs[0];
    const a = intro * w1;
    // Trainable linear head w (top)
    g.gradRect([cx - 88, 344, 176, 62], P.orange, P.gold, {dir: 'x', line: P.gold, st: 2.2, a, glow: 10 * w1, main: true});
    g.tex('w', cx, 375, 30, 'formula', {color: P.white, a});
    safeText(g, 'Train Head', cx + 104, 375, 20, 'gloss', {color: P.gold, a, align: 'left'});

    // Connector
    g.line([cx, 444, cx, 412], P.lightCyan, 2.4, a, true);

    // Frozen Backbone phi_theta_hat
    g.gradRect([cx - 108, 452, 216, 178], P.blue, P.cyan, {dir: 'y', line: P.lightCyan, st: 2, a: a * 0.88, main: true});
    // Subtle diagonal frost hatch inside frozen backbone
    g.line([cx - 90, 470, cx + 90, 612], P.white, 1.2, a * 0.22, false, false, true);
    g.line([cx + 90, 470, cx - 90, 612], P.white, 1.2, a * 0.22, false, false, true);
    g.tex('\\phi_{\\hat{\\theta}}', cx, 522, 34, 'formula', {color: P.white, a});
    safeText(g, 'Frozen', cx, 578, 22, 'anchor', {color: P.white, a: a * 0.92, weight: 700});

    safeText(g, 'Fast · Zero Distortion', cx, 706, 22, 'anchor', {color: P.white, a});
    safeText(g, 'Interpretability Probe', cx, 744, 20, 'gloss', {color: P.gloss, a: a * 0.88});
  }

  // ---- COLUMN (b): FULL FINETUNING (cx = 725) ----
  {
    const cx = cxs[1];
    const a = intro * w2;
    // Jointly trainable head w
    g.gradRect([cx - 88, 344, 176, 62], P.orange, P.coral, {dir: 'x', line: P.orange, st: 2.2, a, glow: 10 * w2, main: true});
    g.tex('w', cx, 375, 30, 'formula', {color: P.white, a});

    // Bidirectional joint gradient arrow
    g.line([cx, 446, cx, 412], P.orange, 2.6, a, true);
    g.line([cx - 26, 412, cx - 26, 446], P.coral, 2.2, a * 0.85, true);

    // Unfrozen full backbone
    g.gradRect([cx - 108, 452, 216, 178], P.coral, P.orange, {dir: 'y', line: P.orange, st: 2.2, a, glow: 10 * w2, main: true});
    g.tex('\\phi_{\\theta}', cx, 522, 34, 'formula', {color: P.white, a});
    safeText(g, 'Unfrozen', cx, 578, 22, 'anchor', {color: P.white, a, weight: 700});

    safeText(g, 'Full Capacity', cx, 706, 22, 'anchor', {color: P.white, a});
    safeText(g, 'Pretrained Loss Basin', cx, 744, 20, 'gloss', {color: P.gloss, a: a * 0.88});
  }

  // ---- COLUMN (c): LP-FT TWO-PHASE ADAPTATION (cx = 1195) ----
  {
    const cx = cxs[2];
    const a = intro * w3;
    // Left mini-tower: Align head w_0 first
    const lx = cx - 64;
    g.gradRect([lx - 48, 356, 96, 48], P.orange, P.gold, {dir: 'x', line: P.gold, st: 2, a, main: true});
    g.tex('w_0', lx, 380, 24, 'formula', {color: P.white, a});
    g.gradRect([lx - 52, 424, 104, 132], P.blue, P.cyan, {dir: 'y', line: P.lightCyan, st: 1.6, a: a * 0.85, main: true});
    safeText(g, '1. LP', lx, 594, 21, 'anchor', {color: P.lightCyan, a, weight: 700});

    // Horizontal handoff arrow
    g.line([lx + 58, 462, cx + 10, 462], P.green, 3.0, a, true, false, false, 8 * w3);

    // Right mini-tower: Jointly unfreeze from aligned head
    const rx = cx + 70;
    g.gradRect([rx - 48, 356, 96, 48], P.green, P.cyan, {dir: 'x', line: P.green, st: 2, a, glow: 8 * w3, main: true});
    g.tex('w', rx, 380, 24, 'formula', {color: P.white, a});
    g.gradRect([rx - 52, 424, 104, 132], P.green, P.blue, {dir: 'y', line: P.green, st: 2, a, glow: 8 * w3, main: true});
    safeText(g, '2. FT', rx, 594, 21, 'anchor', {color: P.green, a, weight: 700});

    safeText(g, 'Low Distortion', cx, 706, 22, 'anchor', {color: P.white, a});
    safeText(g, 'Strong OOD Generalization', cx, 744, 20, 'gloss', {color: P.gloss, a: a * 0.88});
  }

  // ---- COLUMN (d): LORA LOW-RANK BYPASS (cx = 1665) ----
  {
    const cx = cxs[3];
    const a = intro * w4;
    // Frozen W_0 block on left of column
    g.gradRect([cx - 118, 412, 112, 168], P.blue, P.cyan, {dir: 'y', line: P.lightCyan, st: 2, a: a * 0.9, main: true});
    g.tex('W_0', cx - 62, 484, 30, 'formula', {color: P.white, a});
    safeText(g, 'Frozen', cx - 62, 536, 20, 'gloss', {color: P.white, a: a * 0.9});

    // Parallel low-rank A -> B bypass on right of column
    g.gradRect([cx + 28, 520, 86, 44], P.orange, P.gold, {dir: 'x', line: P.gold, st: 2, a, glow: 10 * w4, main: true});
    g.tex('A', cx + 71, 542, 24, 'formula', {color: P.white, a});
    g.line([cx + 71, 514, cx + 71, 478], P.gold, 2.4, a, true);
    g.gradRect([cx + 42, 408, 58, 64], P.coral, P.gold, {dir: 'y', line: P.gold, st: 2, a, glow: 10 * w4, main: true});
    g.tex('B', cx + 71, 440, 24, 'formula', {color: P.white, a});

    // Sum merge above
    drawRing(g, cx, 360, 18, P.gold, {st: 2.2, a, glow: 8 * w4});
    g.tex('+', cx, 360, 24, 'formula', {color: P.gold, a});
    g.bezier([cx - 62, 408], [cx - 62, 360], [cx - 32, 360], [cx - 20, 360], P.lightCyan, {st: 2, a});
    g.bezier([cx + 71, 404], [cx + 71, 360], [cx + 32, 360], [cx + 20, 360], P.gold, {st: 2.2, a});

    safeText(g, 'Low-Rank Update', cx, 706, 22, 'anchor', {color: P.white, a});
    safeText(g, 'Multi-Tenant Serving', cx, 744, 20, 'gloss', {color: P.gloss, a: a * 0.88});
  }
}

// ============================================================================
// s60: Synthesis & Bridge to Representation Learning / Pretraining (Ch. 16)
// frames=2649, holdFrames=90, stableFrames=[1243, 2252]
// ============================================================================
function s60(g: Stage, b: Clock): void {
  const intro = onAt(b, 16, 40);
  const diffIn = onAt(b, 160, 56);
  const foundIn = onAt(b, 870, 56);
  const openPortal = onAt(b, 1380, 64);
  const eqWrite = onAt(b, 1740, 62); // finishes 1802 (between 1243 & 2252)
  const phiGlow = onAt(b, 2140, 48);
  const supBeam = onAt(b, 2420, 52);
  const conBeam = onAt(b, 2500, 52);

  // Peripheral dim factor once center pretraining portal opens
  const sideDim = mix(1, 0.36, openPortal);

  // ---- LEFT RECAP EMBLEM: CONTINUOUS-TIME REVERSE DIFFUSION (cx = 360, cy = 380) ----
  const dA = intro * (0.28 + 0.72 * diffIn) * sideDim;
  const dCx = 360;
  const dCy = 370;
  drawRing(g, dCx, dCy, 172, P.cyan, {st: 2.0, a: dA * 0.65, glow: 8, segs: 64});
  drawRing(g, dCx, dCy, 128, P.purple, {st: 1.4, a: dA * 0.45, glow: 0, segs: 64});

  // Flowing reverse-SDE trajectories from Gaussian noise (right) to bimodal data (left)
  for (let i = -3; i <= 3; i++) {
    const startY = dCy + i * 24;
    const endY = dCy + (i < 0 ? -62 + i * 7 : 62 + i * 7);
    g.bezier(
      [dCx + 118, startY],
      [dCx + 36, startY * 0.7 + endY * 0.3],
      [dCx - 36, endY],
      [dCx - 114, endY],
      i < 0 ? P.cyan : P.lightCyan,
      {st: 2.2, a: dA * 0.85, t: clamp(0.25 + 0.75 * diffIn)},
    );
  }
  drawGlowDot(g, dCx - 118, dCy - 68, 8, P.cyan, {a: dA, glow: 10, main: true});
  drawGlowDot(g, dCx - 118, dCy + 68, 8, P.lightCyan, {a: dA, glow: 10, main: true});
  safeText(g, 'Reverse Diffusion SDE', dCx, 154, 25, 'anchor', {color: P.cyan, a: dA, weight: 700});
  g.tex('p_0 \\leftarrow \\mathcal{N}(0, I)', dCx, 584, 24, 'formula', {color: P.lightCyan, a: dA});

  // ---- RIGHT RECAP EMBLEM: FOUNDATION MODEL ADAPTATION (cx = 1560, cy = 370) ----
  const fA = intro * (0.25 + 0.75 * foundIn) * sideDim;
  const fCx = 1560;
  const fCy = 370;
  drawRing(g, fCx, fCy, 172, P.gold, {st: 2.0, a: fA * 0.65, glow: 8, segs: 64});
  drawGlowDot(g, fCx, fCy, 22, P.cyan, {a: fA, glow: 12, main: true});
  g.tex('\\hat{\\theta}', fCx, fCy, 26, 'formula', {color: P.white, a: fA});

  const nodes: readonly [number, number, string, string][] = [
    [-98, -76, 'LP', P.lightCyan],
    [98, -76, 'FT', P.orange],
    [-98, 76, 'LP-FT', P.green],
    [98, 76, 'LoRA', P.gold],
  ];
  nodes.forEach(([dx, dy, lbl, col]) => {
    g.line([fCx, fCy, fCx + dx, fCy + dy], col, 2.0, fA * 0.72);
    drawGlowDot(g, fCx + dx, fCy + dy, 12, col, {a: fA, glow: 10, main: true});
    safeText(g, lbl, fCx + dx, fCy + dy + (dy < 0 ? -28 : 30), 21, 'anchor', {color: col, a: fA, weight: 700});
  });
  safeText(g, 'Foundation Adaptation', fCx, 154, 25, 'anchor', {color: P.gold, a: fA, weight: 700});
  g.tex('\\hat{\\theta} \\to (w, \\Delta W)', fCx, 584, 24, 'formula', {color: P.gold, a: fA});

  // Sweeping connecting bridge arc across the canvas (present gently from intro)
  g.bezier([534, 370], [720, 260], [1200, 260], [1386, 370], P.axis, {
    st: 1.8,
    a: intro * mix(0.55, 0.25, openPortal),
    dashed: true,
    main: true,
  });

  // ---- CENTER PORTAL: THE OPEN PRETRAINING LOSS QUESTION (cx = 960, cy = 355) ----
  const pA = intro * (0.16 + 0.84 * openPortal);
  const pCx = 960;
  const pCy = 352;
  drawRing(g, pCx, pCy, 198, P.gold, {st: 2.6, a: pA * 0.82, glow: 14 * openPortal, segs: 72, main: true});
  drawRing(g, pCx, pCy, 224, P.cyan, {st: 1.4, a: pA * 0.42, glow: 0, segs: 72});

  if (eqWrite > 0) {
    g.tex(
      `\\textcolor{${P.gold}}{\\ell_{\\mathrm{pre}}(x^{(i)}, \\theta)}`,
      pCx,
      pCy - 34,
      42,
      'formula',
      {a: pA, write: eqWrite, glow: 12 * openPortal},
    );
  }
  if (phiGlow > 0) {
    g.tex(
      `\\Longrightarrow\\; \\textcolor{${P.cyan}}{\\phi_{\\hat{\\theta}}(x)}`,
      pCx,
      pCy + 42,
      36,
      'formula',
      {a: pA * phiGlow, glow: 12 * phiGlow},
    );
    safeText(g, 'Linearly Accessible Features', pCx, pCy + 106, 22, 'gloss', {color: P.lightCyan, a: pA * phiGlow});
  } else {
    safeText(g, 'How to Design Pretraining', pCx, pCy + 44, 23, 'anchor', {color: P.gloss, a: pA * openPortal});
  }

  // ---- TWO RADIANT CH. 16 STARBEAMS (y = 550..815) ----
  // Left Starbeam: Supervised Pretraining
  if (supBeam > 0) {
    g.bezier([pCx - 58, pCy + 190], [pCx - 165, 650], [670, 678], [552, 728], P.cyan, {
      st: 3.6,
      a: supBeam,
      t: supBeam,
      arrow: true,
      glow: 12,
      main: true,
    });
    const sa = ease(supBeam);
    // Clean geometric labeled-cluster icon
    drawGlowDot(g, 486, 728, 12, P.cyan, {a: sa, glow: 12});
    drawGlowDot(g, 514, 712, 8, P.lightCyan, {a: sa, glow: 8});
    drawGlowDot(g, 514, 746, 8, P.green, {a: sa, glow: 8});
    safeText(g, 'Supervised Pretraining', 466, 728, 26, 'anchor', {
      color: P.cyan,
      a: sa,
      align: 'right',
      weight: 700,
    });
  }

  // Right Starbeam: Contrastive Learning
  if (conBeam > 0) {
    g.bezier([pCx + 58, pCy + 190], [pCx + 165, 650], [1250, 678], [1368, 728], P.gold, {
      st: 3.6,
      a: conBeam,
      t: conBeam,
      arrow: true,
      glow: 12,
      main: true,
    });
    const ca = ease(conBeam);
    // Clean geometric positive-pair attraction / negative repulsion icon
    drawGlowDot(g, 1412, 728, 11, P.gold, {a: ca, glow: 12});
    drawGlowDot(g, 1442, 714, 9, P.gold, {a: ca, glow: 10});
    g.line([1418, 724, 1436, 718], P.green, 2.2, ca);
    drawGlowDot(g, 1442, 750, 8, P.magenta, {a: ca, glow: 8});
    safeText(g, 'Contrastive Learning', 1468, 728, 26, 'anchor', {
      color: P.gold,
      a: ca,
      align: 'left',
      weight: 700,
    });
  }

  // Quiet scholarly chapter bridge footer (zero "Next:" callout!)
  if (supBeam > 0.3) {
    safeText(g, 'Ch. 16 · Representation Learning', 960, 820, 21, 'source', {
      color: P.gloss,
      a: ease((supBeam - 0.3) / 0.7) * 0.9,
    });
  }
}

const scenes: Record<string, Draw> = {
  s51_lora_forward_backward_compute: s51,
  s52_optimizer_states_and_activations: s52,
  s53_fsdp_sharding_and_edge_case: s53,
  s54_lora_architecture_and_scaling_plate: s54,
  s55_multi_tenant_serving_killer_app: s55,
  s56_thousand_users_memory_math: s56,
  s57_fast_adapter_swapping_and_training: s57,
  s58_lora_expressivity_tradeoff: s58,
  s59_four_adaptation_methods_atlas: s59,
  s60_bridge_to_representation_pretraining: s60,
};

export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
