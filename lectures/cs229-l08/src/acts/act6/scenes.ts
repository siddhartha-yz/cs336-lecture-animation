// Stanford CS229 Spring 2026 · Lecture 8 (Deep Learning I) · Act 6 (Scenes s51-s60)
// True 3Blue1Brown v4 Pure-English Gold Standard:
//   - Zero on-screen CJK characters; pure living mathematical geometry + MathJax LaTeX + sparse 1-3 word English labels
//   - Zero jitter locked 2D camera; all motion uses bounded ease() ramps so settled reading windows have 60-frame maxDelta === 0
//   - Museum-grade 300gsm archival cotton-paper + watercolor + fountain-pen derivation plate #3 on s55_layernorm_scale_invariance_proof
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
  cueFrame,
  drawAxes2D,
  drawBracket,
  drawCurve2D,
  drawCross,
  drawGlowDot,
  drawRing,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
import {
  CIRCUIT_EDGES,
  CIRCUIT_NODES,
  DENSE_8X8,
  FEATURE_POINTS,
  NESTED_PARAM_NODES,
  alphaSchedule,
  bowlDescentCurve,
  bowlZ,
  gelu,
  saddleEscapeCurve,
  saddleZ,
  trainingLossCurve,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local True 3B1B v4 Geometric Primitives (100% PALETTE / PAPER_INK compliant)
// ---------------------------------------------------------------------------

function drawArcPath(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  ang0: number,
  ang1: number,
  color: string,
  {
    st = 2.6,
    a = 1,
    segs = 48,
    dashed = false,
    glow = 0,
    main = false,
  }: {
    st?: number;
    a?: number;
    segs?: number;
    dashed?: boolean;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || r <= 0.5 || Math.abs(ang1 - ang0) < 0.004) return;
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(ang0, ang1, i / segs);
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.path(pts, color, st, a, main, dashed, glow);
}

/** Smooth point along a cubic Bezier curve for bounded light-pulse choreography. */
function cubicAt(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const u = 1 - clamp(t);
  const v = clamp(t);
  return [
    u * u * u * p0[0] + 3 * u * u * v * c1[0] + 3 * u * v * v * c2[0] + v * v * v * p1[0],
    u * u * u * p0[1] + 3 * u * u * v * c1[1] + 3 * u * v * v * c2[1] + v * v * v * p1[1],
  ];
}

/** Crisp geometric padlock icon (pure vector arc + body) for frozen feature maps. */
function drawPadlock(
  g: Stage,
  cx: number,
  cy: number,
  s: number,
  color: string,
  a: number,
  glow = 6,
): void {
  if (a <= 0.01) return;
  const bw = 22 * s;
  const bh = 18 * s;
  drawArcPath(g, cx, cy - bh * 0.5, bw * 0.34, Math.PI, Math.PI * 2, color, {
    st: 2.4 * s,
    a,
    segs: 24,
    glow,
  });
  g.rect([cx - bw * 0.5, cy - bh * 0.5, bw, bh], color, 2.2 * s, a, false, false, glow);
  g.dot(cx, cy - bh * 0.04, 2.4 * s, color, a, false, 0);
}

/** Crisp vector checkmark for completed Architecture sanctuary. */
function drawCheckmark(
  g: Stage,
  cx: number,
  cy: number,
  size: number,
  color: string,
  t: number,
  a: number,
  glow = 10,
): void {
  const u = clamp(t);
  if (a <= 0.01 || u <= 0.01) return;
  const p0: Point = [cx - size * 0.48, cy + size * 0.02];
  const p1: Point = [cx - size * 0.12, cy + size * 0.38];
  const p2: Point = [cx + size * 0.52, cy - size * 0.36];
  if (u <= 0.42) {
    const k = u / 0.42;
    g.path([p0, [mix(p0[0], p1[0], k), mix(p0[1], p1[1], k)]], color, 4.2, a, false, false, glow);
  } else {
    const k = (u - 0.42) / 0.58;
    g.path([p0, p1, [mix(p1[0], p2[0], k), mix(p1[1], p2[1], k)]], color, 4.2, a, false, false, glow);
  }
}

/** Precision 220-degree analog instrument dial (zero glass, pure luminous vector geometry). */
function drawPrecisionDial(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  needleFrac: number, // [0..1] along arc
  accent: string,
  secondary: string,
  {
    a = 1,
    glow = 10,
    locked = false,
    trailFromFrac,
    ticks = 20,
    main = true,
  }: {
    a?: number;
    glow?: number;
    locked?: boolean;
    trailFromFrac?: number;
    ticks?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.01) return;
  const angStart = (-200 * Math.PI) / 180;
  const angEnd = (20 * Math.PI) / 180;

  // Outer bezel arc + recessed inner arc
  drawArcPath(g, cx, cy, r, angStart, angEnd, accent, {st: 3.4, a: a * 0.92, segs: 64, glow, main});
  drawArcPath(g, cx, cy, r - 18, angStart, angEnd, P.axis, {st: 1.4, a: a * 0.52, segs: 52});

  // Optional sweep trail between reference 0.5 and current needle position
  if (trailFromFrac !== undefined && Math.abs(needleFrac - trailFromFrac) > 0.01) {
    const a0 = mix(angStart, angEnd, Math.min(needleFrac, trailFromFrac));
    const a1 = mix(angStart, angEnd, Math.max(needleFrac, trailFromFrac));
    drawArcPath(g, cx, cy, r - 9, a0, a1, secondary, {st: 9, a: a * 0.42, segs: 36, glow: glow * 0.8});
  }

  // Radial scale ticks
  for (let i = 0; i <= ticks; i++) {
    const f = i / ticks;
    const th = mix(angStart, angEnd, f);
    const major = i % 5 === 0;
    const rIn = r - (major ? 22 : 12);
    const rOut = r - 2;
    g.line(
      [cx + Math.cos(th) * rIn, cy + Math.sin(th) * rIn, cx + Math.cos(th) * rOut, cy + Math.sin(th) * rOut],
      major ? P.white : P.gloss,
      major ? 2.4 : 1.3,
      a * (major ? 0.9 : 0.52),
      false,
      false,
    );
  }

  // Needle
  const thNeedle = mix(angStart, angEnd, clamp(needleFrac));
  const tipX = cx + Math.cos(thNeedle) * (r - 28);
  const tipY = cy + Math.sin(thNeedle) * (r - 28);
  const tailX = cx - Math.cos(thNeedle) * 24;
  const tailY = cy - Math.sin(thNeedle) * 24;
  g.line([tailX, tailY, tipX, tipY], secondary, 4.2, a * 0.98, true, main, false, glow);
  drawGlowDot(g, cx, cy, 10, secondary, {a, glow: glow * 1.1, main: false});
  if (locked) {
    drawRing(g, cx, cy, 20, P.gold, {st: 2.0, a: a * 0.82, glow: 8});
  }
}

// ===========================================================================
// s01 (L08-s51) · end_to_end_pipeline_assembly (2927f)
// Widescreen End-to-End Deep Learning Pipeline: x -> Modules -> Logits -> Link -> Loss -> SGD
// ===========================================================================
function endToEndPipelineAssembly(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tInput = on(b, 'input', 52);
  const tMod = on(b, 'modules', 56);
  const wLogit = on(b, 'focus', 48);
  const tLink = on(b, 'link', 56);
  const wLoss = on(b, 'loss', 48);
  const tSgd = on(b, 'sgd', 56);

  // Bounded forward + return signal pulse (finishes completely by f=2720 for 0 shimmer at 2780+)
  const fwdPulse = ease(clamp((b.frame - 650) / 1810));
  const sgdPulse = ease(clamp((b.frame - 2520) / 190));

  const midY = 438;

  // --- STAGE 1 (Left, x: 108..285): Raw Input Tensor x (Tabular / RGB / Token) ---
  const inA = Math.max(intro * 0.72, tInput);
  // Subtle modality icons feeding into x
  const modItems: readonly {y: number; label: string; col: string}[] = [
    {y: 274, label: 'Tabular', col: P.lightCyan},
    {y: 438, label: 'RGB', col: P.cyan},
    {y: 602, label: 'Token', col: P.purple},
  ];
  for (let i = 0; i < modItems.length; i++) {
    const it = modItems[i];
    const ia = Math.max(intro * 0.45, onAt(b, 640 + i * 75, 42));
    // Tiny pure geometric modality glyph
    if (i === 0) {
      for (let k = 0; k < 4; k++) {
        g.data([108 + k * 14, it.y - 10 - k * 4, 9, 22 + k * 4], it.col, ia * 0.85, 4);
      }
    } else if (i === 1) {
      g.rect([108, it.y - 20, 32, 32], P.coral, 2.0, ia * 0.88, true, false, 4);
      g.rect([116, it.y - 12, 32, 32], P.green, 2.0, ia * 0.88, false, false, 4);
      g.rect([124, it.y - 4, 32, 32], P.cyan, 2.0, ia * 0.92, false, false, 4);
    } else {
      for (let k = 0; k < 4; k++) {
        g.dot(114 + k * 15, it.y, 4.5, it.col, ia * 0.9, false, 6);
      }
      g.rect([104, it.y - 14, 62, 28], it.col, 1.8, ia * 0.72, true);
    }
    safeText(g, it.label, 136, it.y + 44, 20, 'anchor', {color: P.gloss, a: ia * 0.9});
    g.bezier([176, it.y], [216, it.y], [216, midY], [250, midY], it.col, {
      st: 2.0,
      a: ia * 0.68,
      t: ia,
      glow: 4,
    });
  }

  // Input vector x column node at x = 278
  drawBracket(g, 256, midY - 56, midY + 56, 'left', {color: P.cyan, a: inA, hook: 10, glow: 6, main: true});
  drawBracket(g, 300, midY - 56, midY + 56, 'right', {color: P.cyan, a: inA, hook: 10, glow: 6, main: true});
  g.tex(`\\textcolor{${P.cyan}}{x}`, 278, midY, 34, 'formula', {color: P.cyan, a: inA, glow: 8});
  safeText(g, 'Input', 278, midY - 82, 21, 'anchor', {color: P.lightCyan, a: inA * 0.92});

  // --- STAGE 2 (Center-Left, x: 342..938): Parameterized Modular Spine ---
  const modDefs: readonly {x: number; w: number; label: string; tex?: string; c1: string; c2: string}[] = [
    {x: 356, w: 94, label: 'MM', c1: P.cyan, c2: P.blue},
    {x: 476, w: 98, label: 'Conv', c1: P.lightCyan, c2: P.blue},
    {x: 600, w: 96, label: 'Res', c1: P.gold, c2: P.cyan},
    {x: 722, w: 94, label: 'LN', c1: P.gold, c2: P.orange},
    {x: 842, w: 88, label: '', tex: '\\sigma', c1: P.green, c2: P.cyan},
  ];
  const modSpineA = Math.max(intro * 0.62, tMod);
  g.line([306, midY, 352, midY], P.cyan, 2.6, modSpineA * 0.9, true, true, false, 6);

  for (let i = 0; i < modDefs.length; i++) {
    const md = modDefs[i];
    const ma = Math.max(intro * 0.56, onAt(b, 1020 + i * 48, 42));
    const lit = fwdPulse > 0.14 + i * 0.085 && fwdPulse < 0.98 ? 1 : 0;
    g.gradRect([md.x, midY - 52, md.w, 104], md.c1, md.c2, {
      dir: 'y',
      line: md.c1,
      st: 2.2,
      a: ma * 0.28,
      glow: 6 + 6 * lit,
      main: true,
    });
    g.rect([md.x, midY - 52, md.w, 104], md.c1, 2.2, ma * 0.92, true, false, 6);
    if (md.tex) {
      g.tex(md.tex, md.x + md.w * 0.5, midY, 34, 'formula', {color: P.white, a: ma});
    } else {
      safeText(g, md.label, md.x + md.w * 0.5, midY, 26, 'anchor', {color: P.white, a: ma, weight: 700});
    }
    if (i < modDefs.length - 1) {
      const next = modDefs[i + 1];
      g.line([md.x + md.w + 2, midY, next.x - 4, midY], P.lightCyan, 2.4, ma * 0.85, true, false, false, 5);
    }
  }
  // Overhead golden skip arc across Res block
  const resA = Math.max(intro * 0.45, onAt(b, 1110, 44));
  g.bezier([586, midY], [610, midY - 102], [686, midY - 102], [710, midY - 4], P.gold, {
    st: 2.4,
    a: resA * 0.88,
    t: resA,
    arrow: true,
    glow: 8,
  });
  safeText(g, '+z', 648, midY - 98, 20, 'anchor', {color: P.gold, a: resA * 0.9, font: 'mono'});

  // Brace label above module spine
  g.line([356, 304, 930, 304], P.axis, 1.4, modSpineA * 0.65);
  safeText(g, 'Parameterized Modules', 643, 276, 23, 'anchor', {color: P.lightCyan, a: modSpineA * 0.92});
  g.tex(`\\theta`, 643, 536, 30, 'formula', {color: P.gold, a: Math.max(modSpineA * 0.72, tSgd), glow: 8 * tSgd});

  // --- STAGE 3 (Center-Right, x = 1025): Logits Vector h_bar_theta(x) ---
  const logA = Math.max(intro * 0.48, wLogit);
  g.line([934, midY, 982, midY], P.gold, 2.6, logA * 0.92, true, true, false, 8);
  drawBracket(g, 992, midY - 78, midY + 78, 'left', {color: P.gold, a: logA, hook: 12, glow: 8, main: true});
  drawBracket(g, 1058, midY - 78, midY + 78, 'right', {color: P.gold, a: logA, hook: 12, glow: 8, main: true});
  const barHeights = [26, 42, 18, 36];
  for (let k = 0; k < 4; k++) {
    const by = midY - 52 + k * 34;
    g.data([1006, by - 7, barHeights[k], 14], k === 1 ? P.gold : P.cyan, logA * 0.9, k === 1 ? 8 : 4);
  }
  safeText(g, 'Logits', 1025, midY - 106, 22, 'anchor', {color: P.gold, a: logA * 0.95, weight: 700});
  if (wLogit > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\bar{h}_\\theta(x)}`, 1025, midY + 112, 30, 'formula', {
      color: P.gold,
      a: clamp(wLogit * 2),
      write: wLogit,
      glow: 8,
    });
  }

  // --- STAGE 4 (x: 1125..1470, y: 205..670): Tri-Branch Probabilistic Link ---
  const branches: readonly {y: number; title: string; tex: string; col: string; cueOff: number}[] = [
    {y: 222, title: 'Identity', tex: '\\mathcal{N}(\\bar{h},\\sigma^{2})', col: P.cyan, cueOff: 0},
    {y: 438, title: 'Sigmoid', tex: '\\sigma(\\bar{h})\\in(0,1)', col: P.green, cueOff: 165},
    {y: 654, title: 'Softmax', tex: '\\mathrm{softmax}(\\bar{h})', col: P.gold, cueOff: 330},
  ];
  for (const br of branches) {
    const ba = Math.max(intro * 0.25, onAt(b, cueFrame(b, 'link') + br.cueOff, 48));
    g.bezier([1066, midY], [1124, midY], [1116, br.y], [1166, br.y], br.col, {
      st: 2.3,
      a: ba * 0.86,
      t: ba,
      arrow: true,
      glow: 6,
      main: true,
    });
    g.gradRect([1174, br.y - 44, 272, 88], br.col, P.bg, {
      dir: 'x',
      line: br.col,
      st: 2.0,
      a: ba * 0.24,
      glow: 5,
      main: true,
    });
    g.rect([1174, br.y - 44, 272, 88], br.col, 2.0, ba * 0.88, true);
    safeText(g, br.title, 1310, br.y - 18, 22, 'anchor', {color: br.col, a: ba * 0.96, weight: 700});
    g.tex(br.tex, 1310, br.y + 18, 23, 'formula', {color: P.white, a: ba * 0.92});

    // Reconverge to Loss node
    const convA = Math.max(ba * 0.5, wLoss);
    g.bezier([1448, br.y], [1508, br.y], [1512, midY], [1572, midY], br.col, {
      st: 2.2,
      a: convA * 0.78,
      t: convA,
      arrow: true,
      glow: 5,
    });
  }

  // --- STAGE 5 (Far Right, x = 1690): Negative Log-Likelihood Loss J^(i)(theta) ---
  const lossA = Math.max(intro * 0.34, wLoss);
  // True label y entering from above
  g.line([1690, 264, 1690, midY - 68], P.green, 2.4, lossA * 0.9, true, false, false, 6);
  g.tex(`\\textcolor{${P.green}}{y^{(i)}}`, 1690, 236, 30, 'formula', {color: P.green, a: lossA});

  g.gradRect([1582, midY - 62, 216, 124], P.coral, P.orange, {
    dir: 'y',
    line: P.coral,
    st: 2.6,
    a: lossA * 0.32,
    glow: 12 * wLoss,
    main: true,
  });
  g.rect([1582, midY - 62, 216, 124], P.coral, 2.6, lossA * 0.95, true, false, 10 * wLoss);
  safeText(g, 'NLL Loss', 1690, midY - 30, 22, 'anchor', {color: P.coral, a: lossA * 0.95, weight: 700});
  if (wLoss > 0.005) {
    g.tex(`J^{(i)}(\\theta)`, 1690, midY + 14, 31, 'formula', {
      color: P.white,
      a: clamp(wLoss * 2),
      write: wLoss,
      glow: 8,
    });
  }

  // --- STAGE 6 (Bottom Return Arc, y: 740..845): Mini-Batch SGD Feedback Loop ---
  if (tSgd > 0.01) {
    const p0: Point = [1690, midY + 66];
    const c1: Point = [1690, 818];
    const c2: Point = [643, 818];
    const p1: Point = [643, 560];
    g.bezier(p0, c1, c2, p1, P.gold, {
      st: 3.4,
      a: tSgd * 0.92,
      t: tSgd,
      arrow: true,
      glow: 10,
      main: true,
    });
    safeText(g, 'Mini-Batch SGD', 1166, 760, 23, 'anchor', {color: P.gold, a: tSgd * 0.95, weight: 700});
    g.tex(
      `\\theta := \\theta - \\alpha\\,\\frac{1}{B}\\sum_{i\\in\\mathcal{B}} \\textcolor{${P.coral}}{\\nabla_\\theta J^{(i)}(\\theta)}`,
      1166,
      836,
      27,
      'formula',
      {color: P.white, a: tSgd * 0.96, glow: 6},
    );

    if (sgdPulse > 0.02 && sgdPulse < 0.98) {
      const sp = cubicAt(p0, c1, c2, p1, sgdPulse);
      drawGlowDot(g, sp[0], sp[1], 8.5, P.gold, {a: Math.sin(sgdPulse * Math.PI), glow: 16});
    }
  }

  // Bounded forward light pulse traveling across spine (zero motion once fwdPulse === 1)
  if (fwdPulse > 0.01 && fwdPulse < 0.99) {
    const px = mix(278, 1690, fwdPulse);
    const pulseA = Math.sin(fwdPulse * Math.PI) * 0.95;
    drawGlowDot(g, px, midY, 8.5, P.cyan, {a: pulseA, glow: 18});
  }
}

// ===========================================================================
// s02 (L08-s52) · feature_learning_vs_handcrafted (2740f)
// Top Track: Frozen Kernel Map phi(x) vs Bottom Track: Living Learned phi_beta(x) + Transfer
// ===========================================================================
function featureLearningVsHandcrafted(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tKernel = on(b, 'kernel', 48);
  const tFrozen = on(b, 'frozen', 56);
  const tFocus = on(b, 'focus', 52);
  const wPhi = on(b, 'phiBeta', 48);
  const tMorph = ease(clamp((b.frame - cueFrame(b, 'phiBeta')) / 420)); // finishes by f=1902
  const tAuto = on(b, 'automate', 56);
  const tBlack = on(b, 'blackbox', 56);

  // Clean horizontal center track divider
  g.line([96, 456, 1824, 456], P.axis, 1.5, intro * 0.55);

  // Helper to paint an abstract 2D point scatter inside a clean coordinate box
  const paintCloud = (
    cx: number,
    cy: number,
    rad: number,
    mode: 'raw' | 'kernel' | 'learned',
    morphT: number,
    a: number,
    boundaryTilt: number,
    showBoundary: number,
  ) => {
    if (a <= 0.01) return;
    g.line([cx - rad - 10, cy, cx + rad + 10, cy], P.axis, 1.2, a * 0.45);
    g.line([cx, cy - rad - 10, cx, cy + rad + 10], P.axis, 1.2, a * 0.45);
    for (const pt of FEATURE_POINTS) {
      let nx = pt.rawX;
      let ny = pt.rawY;
      if (mode === 'kernel') {
        nx = pt.kernelX;
        ny = pt.kernelY;
      } else if (mode === 'learned') {
        nx = mix(pt.rawX, pt.learnedX, morphT);
        ny = mix(pt.rawY, pt.learnedY, morphT);
      }
      const px = cx + nx * rad;
      const py = cy - ny * rad;
      if (pt.cls === 0) {
        drawRing(g, px, py, 6.2, P.cyan, {st: 2.3, a: a * 0.92, glow: 5});
      } else {
        drawCross(g, px, py, 6.2, P.coral, {st: 2.3, a: a * 0.92, glow: 5});
      }
    }
    if (showBoundary > 0.01) {
      const bx0 = cx + Math.sin(boundaryTilt) * rad * 0.95;
      const by0 = cy - Math.cos(boundaryTilt) * rad * 0.95;
      const bx1 = cx - Math.sin(boundaryTilt) * rad * 0.95;
      const by1 = cy + Math.cos(boundaryTilt) * rad * 0.95;
      g.line([bx0, by0, bx1, by1], P.gold, 2.8, a * showBoundary * 0.95, false, false, false, 10);
    }
  };

  // ==================== TOP TRACK (y = 85..420): KERNEL METHODS ====================
  const topY = 262;
  const kA = Math.max(intro * 0.65, tKernel);
  safeText(g, 'Kernel Methods · Ch. 5-6', 112, 98, 25, 'anchor', {
    color: P.lightCyan,
    a: kA * 0.95,
    align: 'left',
    weight: 700,
  });

  // Raw input cloud (left)
  paintCloud(210, topY, 92, 'raw', 0, kA, 0, 0);
  g.tex(`x`, 210, topY + 124, 26, 'formula', {color: P.gloss, a: kA * 0.9});

  // Arrow -> Frozen phi(x) block
  g.line([324, topY, 412, topY], P.blue, 2.4, kA * 0.85, true, true);
  g.gradRect([424, topY - 78, 276, 156], P.blue, P.bg, {
    dir: 'y',
    line: P.lightCyan,
    st: 2.4,
    a: kA * 0.25,
    glow: 5,
    main: true,
  });
  g.rect([424, topY - 78, 276, 156], P.lightCyan, 2.4, kA * 0.9, true);
  g.tex(`\\textcolor{${P.lightCyan}}{\\phi(x)}`, 536, topY - 8, 36, 'formula', {color: P.lightCyan, a: kA});
  safeText(g, 'Fixed Map', 562, topY + 46, 21, 'anchor', {color: P.gloss, a: kA * 0.88});
  drawPadlock(g, 650, topY - 12, 1.15, P.lightCyan, kA * 0.95, 6);

  // Arrow -> Static feature space
  g.line([708, topY, 804, topY], P.lightCyan, 2.4, kA * 0.85, true, false);
  const kTilt = mix(-0.38, -0.08, tFrozen);
  paintCloud(940, topY, 98, 'kernel', 1, kA, kTilt, Math.max(kA * 0.45, tFrozen));

  // Arrow -> Linear head theta^T phi(x)
  g.line([1066, topY, 1178, topY], P.gold, 2.4, Math.max(kA * 0.55, tFrozen), true, false);
  g.rect([1190, topY - 56, 306, 112], P.gold, 2.2, Math.max(kA * 0.55, tFrozen) * 0.92, true, false, 8 * tFrozen);
  g.tex(`\\textcolor{${P.gold}}{\\theta}^\\top \\phi(x)`, 1343, topY - 6, 32, 'formula', {
    color: P.white,
    a: Math.max(kA * 0.6, tFrozen),
  });
  safeText(g, 'Tune Only Linear Head', 1343, topY + 34, 20, 'anchor', {
    color: P.gold,
    a: tFrozen * 0.92,
  });

  // ==================== BOTTOM TRACK (y = 485..845): DEEP LEARNING ====================
  const botY = 668;
  const dA = Math.max(intro * 0.36, tFocus);
  safeText(g, 'Deep Learning · Ch. 7', 112, 502, 25, 'anchor', {
    color: P.gold,
    a: dA * 0.96,
    align: 'left',
    weight: 700,
  });

  // Raw input cloud (bottom-left)
  paintCloud(210, botY, 92, 'raw', 0, dA, 0, 0);
  g.tex(`x`, 210, botY + 124, 26, 'formula', {color: P.gloss, a: dA * 0.9});

  // Arrow -> Living multi-layer representation phi_beta(x) = a^[r-1]
  g.line([324, botY, 412, botY], P.cyan, 2.6, dA * 0.9, true, true, false, 6);
  const boxA = dA * mix(0.95, 0.72, tBlack);
  g.gradRect([424, botY - 94, 294, 188], P.cyan, P.purple, {
    dir: 'x',
    line: P.cyan,
    st: 2.4,
    a: dA * 0.22,
    glow: 8 * wPhi,
    main: true,
  });
  g.rect([424, botY - 94, 294, 188], tBlack > 0.1 ? P.purple : P.cyan, 2.4, boxA, true, tBlack > 0.5, 8);

  // Subtle living neural columns inside representation chamber
  const layerXs = [470, 536, 602, 668];
  const layerCnt = [3, 4, 4, 3];
  for (let l = 0; l < layerXs.length - 1; l++) {
    for (let i = 0; i < layerCnt[l]; i++) {
      const yA = botY - 46 + (i / (layerCnt[l] - 1)) * 78;
      for (let j = 0; j < layerCnt[l + 1]; j++) {
        const yB = botY - 46 + (j / (layerCnt[l + 1] - 1)) * 78;
        g.line([layerXs[l], yA, layerXs[l + 1], yB], P.cyan, 1.2, dA * 0.34);
      }
    }
  }
  for (let l = 0; l < layerXs.length; l++) {
    for (let i = 0; i < layerCnt[l]; i++) {
      const ny = botY - 46 + (i / (layerCnt[l] - 1)) * 78;
      const col = l === layerXs.length - 1 ? P.gold : P.cyan;
      drawGlowDot(g, layerXs[l], ny, 5.2, col, {a: dA * 0.95, glow: 8});
    }
  }
  if (wPhi > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{\\phi_\\beta(x)} = a^{[r-1]}`, 571, botY + 66, 26, 'formula', {
      color: P.white,
      a: clamp(wPhi * 2),
      write: wPhi,
      glow: 6,
    });
  }
  if (tBlack > 0.01) {
    safeText(g, 'Learned · Opaque', 571, botY - 114, 20, 'anchor', {color: P.purple, a: tBlack * 0.92});
  }

  // Arrow -> Living unrolled feature cloud
  g.line([726, botY, 804, botY], P.gold, 2.6, dA * 0.9, true, false, false, 6);
  const dTilt = mix(0.55, 0.02, tMorph);
  paintCloud(940, botY, 98, 'learned', tMorph, dA, dTilt, Math.max(dA * 0.35, tMorph));

  // Arrow -> Jointly optimized final linear head W^[r]
  g.line([1066, botY, 1178, botY], P.gold, 2.6, dA * 0.9, true, false, false, 6);
  g.gradRect([1190, botY - 58, 306, 116], P.gold, P.orange, {
    dir: 'x',
    line: P.gold,
    st: 2.4,
    a: dA * 0.26,
    glow: 8 * wPhi,
    main: true,
  });
  g.rect([1190, botY - 58, 306, 116], P.gold, 2.4, dA * 0.95, true, false, 8 * wPhi);
  g.tex(`\\textcolor{${P.gold}}{W^{[r]}} \\phi_\\beta(x) + b^{[r]}`, 1343, botY - 6, 27, 'formula', {
    color: P.white,
    a: dA * 0.96,
  });
  safeText(g, 'Joint Optimization', 1343, botY + 34, 20, 'anchor', {color: P.gold, a: Math.max(dA * 0.4, wPhi) * 0.92});

  // Joint optimization coupling arc looping back to beta
  if (wPhi > 0.01) {
    g.bezier([1343, botY + 62], [1160, 822], [750, 822], [571, botY + 98], P.gold, {
      st: 2.4,
      a: wPhi * 0.85,
      t: wPhi,
      arrow: true,
      dashed: true,
      glow: 8,
    });
    g.tex(`(\\beta,\\, W^{[r]})`, 956, 828, 24, 'formula', {color: P.gold, a: wPhi * 0.94});
  }

  // Far-Right Transfer Learning Beam branching directly from learned features to New Task
  if (tAuto > 0.01) {
    g.bezier([1044, botY - 46], [1148, 520], [1488, 520], [1592, 594], P.green, {
      st: 2.8,
      a: tAuto * 0.92,
      t: tAuto,
      arrow: true,
      glow: 10,
      main: true,
    });
    g.gradRect([1600, 560, 212, 128], P.green, P.cyan, {
      dir: 'y',
      line: P.green,
      st: 2.4,
      a: tAuto * 0.28,
      glow: 10,
      main: true,
    });
    g.rect([1600, 560, 212, 128], P.green, 2.4, tAuto * 0.95, true, false, 8);
    safeText(g, 'New Task', 1706, 602, 23, 'anchor', {color: P.green, a: tAuto * 0.96, weight: 700});
    g.tex(`W_{\\mathrm{new}}\\,\\phi_\\beta(x)`, 1706, 646, 23, 'formula', {color: P.white, a: tAuto * 0.94});
    safeText(g, 'Transfer', 1350, 502, 21, 'anchor', {color: P.green, a: tAuto * 0.95, weight: 700});
  }
}

// ===========================================================================
// s03 (L08-s53) · anatomy_of_modern_block (2735f)
// Precision Modern Repeating Block (Norm -> Linear -> GELU/SwiGLU -> +z Skip) + Deep Stack Tower
// ===========================================================================
function anatomyOfModernBlock(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tZ = on(b, 'inputZ', 48);
  const tNorm = on(b, 'norm', 52);
  const tLin = on(b, 'focus', 52);
  const tNonlin = onAt(b, cueFrame(b, 'focus') + 140, 52);
  const wSkip = on(b, 'skip', 50);
  const tStack = on(b, 'stack', 64);

  // Smooth bounded horizontal glide of hero block slightly left when tower rises (settles by f=2340)
  const blockCx = mix(960, 580, tStack);
  const halfW = mix(310, 215, tStack);
  const blockW = halfW * 2;
  const skipOff = mix(600, 340, tStack);

  // --- HERO SINGLE MODERN BLOCK (Vertical flow bottom -> top) ---
  // 0. Input vector z (bottom, y = 782)
  const zA = Math.max(intro * 0.72, tZ);
  const barW = 240;
  for (let k = 0; k < 8; k++) {
    const bx = blockCx - barW * 0.5 + k * 30;
    g.data([bx + 2, 766, 24, 28], P.cyan, zA * 0.85, 5);
  }
  drawBracket(g, blockCx - barW * 0.5 - 10, 758, 802, 'left', {color: P.cyan, a: zA, hook: 10, main: true});
  drawBracket(g, blockCx + barW * 0.5 + 10, 758, 802, 'right', {color: P.cyan, a: zA, hook: 10, main: true});
  g.tex(`\\textcolor{${P.cyan}}{z} \\in \\mathbb{R}^m`, blockCx, 834, 28, 'formula', {color: P.white, a: zA});

  // Upward spine from z to Norm
  g.line([blockCx, 756, blockCx, 678], P.cyan, 2.8, Math.max(zA * 0.65, tNorm), true, true, false, 6);

  // 1. Normalization Collar (y = 626)
  const normA = Math.max(intro * 0.45, tNorm);
  g.gradRect([blockCx - halfW, 576, blockW, 94], P.gold, P.orange, {
    dir: 'x',
    line: P.gold,
    st: 2.5,
    a: normA * 0.25,
    glow: 10 * tNorm,
    main: true,
  });
  g.rect([blockCx - halfW, 576, blockW, 94], P.gold, 2.5, normA * 0.94, true, false, 8 * tNorm);
  // Concentric scale-anchor ring icon on left of Norm chamber
  drawRing(g, blockCx - halfW + 52, 623, 24, P.gold, {st: 2.4, a: normA * 0.95, glow: 8});
  drawRing(g, blockCx - halfW + 52, 623, 12, P.white, {st: 1.6, a: normA * 0.85, glow: 4});
  safeText(g, 'LayerNorm / RMSNorm', blockCx + 26, 608, 23, 'anchor', {
    color: P.gold,
    a: normA * 0.96,
    weight: 700,
  });
  safeText(g, 'Scale Anchor', blockCx + 26, 642, 20, 'anchor', {color: P.gloss, a: normA * 0.86});

  // Upward spine Norm -> Linear Mixing
  g.line([blockCx, 574, blockCx, 502], P.lightCyan, 2.8, Math.max(normA * 0.55, tLin), true, true, false, 6);

  // 2. Structured Linear Mixing (y = 446)
  const linA = Math.max(intro * 0.4, tLin);
  g.gradRect([blockCx - halfW, 396, blockW, 98], P.cyan, P.blue, {
    dir: 'x',
    line: P.cyan,
    st: 2.4,
    a: linA * 0.24,
    glow: 8 * tLin,
    main: true,
  });
  g.rect([blockCx - halfW, 396, blockW, 98], P.cyan, 2.4, linA * 0.94, true, false, 6 * tLin);
  // Mini 4x4 matrix glyph on left
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const diag = Math.abs(r - c) <= 1;
      g.data([blockCx - halfW + 24 + c * 13, 418 + r * 13, 10, 10], diag ? P.lightCyan : P.blue, linA * (diag ? 0.92 : 0.32));
    }
  }
  safeText(g, 'Structured Linear Mix', blockCx + 30, 430, 23, 'anchor', {
    color: P.lightCyan,
    a: linA * 0.96,
    weight: 700,
  });
  safeText(g, 'MM · Conv · Attention', blockCx + 30, 464, 20, 'anchor', {color: P.gloss, a: linA * 0.86});

  // Upward spine Linear -> Nonlinearity
  g.line([blockCx, 394, blockCx, 326], P.green, 2.8, Math.max(linA * 0.55, tNonlin), true, true, false, 6);

  // 3. Smooth / Gated Nonlinearity (y = 272)
  const nlA = Math.max(intro * 0.35, tNonlin);
  g.gradRect([blockCx - halfW, 222, blockW, 96], P.green, P.magenta, {
    dir: 'x',
    line: P.green,
    st: 2.4,
    a: nlA * 0.24,
    glow: 8 * tNonlin,
    main: true,
  });
  g.rect([blockCx - halfW, 222, blockW, 96], P.green, 2.4, nlA * 0.94, true, false, 6 * tNonlin);
  // Crisp mini GELU curve inside left slot
  const geluPts: Point[] = [];
  for (let i = 0; i <= 28; i++) {
    const xv = mix(-2.6, 2.6, i / 28);
    const yv = gelu(xv);
    geluPts.push([blockCx - halfW + 22 + (i / 28) * 60, 294 - (yv + 0.3) * 20]);
  }
  g.line([blockCx - halfW + 22, 288, blockCx - halfW + 82, 288], P.axis, 1.2, nlA * 0.55);
  g.path(geluPts, P.green, 2.6, nlA * 0.96, false, false, 6);
  safeText(g, 'GELU / SwiGLU', blockCx + 30, 255, 24, 'anchor', {
    color: P.green,
    a: nlA * 0.96,
    weight: 700,
  });
  g.tex(`\\sigma(u) \\; / \\; \\sigma(u)\\odot v`, blockCx + 30, 290, 22, 'formula', {color: P.white, a: nlA * 0.9});

  // Upward spine Nonlinearity -> Summation node
  g.line([blockCx, 220, blockCx, 158], P.gold, 2.8, Math.max(nlA * 0.5, wSkip), true, true, false, 6);

  // Right-side constant-width dimension gauge (fades cleanly when stack tower enters on the right)
  const dimGaugeA = intro * (1 - tStack);
  if (dimGaugeA > 0.01) {
    const gx = blockCx + halfW + 245;
    g.line([gx, 226, gx, 668], P.lightCyan, 1.8, dimGaugeA * 0.65, false, true, true);
    g.line([gx - 12, 226, gx + 12, 226], P.lightCyan, 2.0, dimGaugeA * 0.78, false, true);
    g.line([gx - 12, 668, gx + 12, 668], P.lightCyan, 2.0, dimGaugeA * 0.78, false, true);
    g.tex(`\\mathbb{R}^m \\to \\mathbb{R}^m`, gx, 446, 25, 'formula', {color: P.lightCyan, a: dimGaugeA * 0.92});
    safeText(g, 'Constant Width', gx, 488, 20, 'anchor', {color: P.gloss, a: dimGaugeA * 0.85});
  }

  // 4. Residual Skip Highway (Left Outer Golden Arc -> Summation + at y = 128)
  const skipA = Math.max(intro * 0.34, wSkip);
  const sumY = 128;
  // Standby dashed outer skip guide visible from intro so geometry stays balanced before full gold pulse
  g.bezier(
    [blockCx - 126, 774],
    [blockCx - skipOff, 720],
    [blockCx - skipOff, 172],
    [blockCx - 32, sumY],
    P.gold,
    {st: 2.0, a: intro * 0.32 * (1 - wSkip), t: 1, dashed: true, main: true},
  );
  if (wSkip > 0.01) {
    g.bezier(
      [blockCx - 126, 774],
      [blockCx - skipOff, 720],
      [blockCx - skipOff, 172],
      [blockCx - 32, sumY],
      P.gold,
      {st: 4.0, a: wSkip * 0.96, t: wSkip, arrow: true, glow: 14, main: true},
    );
  }
  const skipLblX = mix(466, 274, tStack);
  safeText(g, 'Residual Skip', skipLblX, 434, 22, 'anchor', {
    color: P.gold,
    a: skipA * 0.95,
    align: 'right',
    weight: 700,
  });
  g.tex(`+z`, skipLblX, 472, 28, 'formula', {color: P.gold, a: skipA * 0.95, align: 'right', glow: 8 * wSkip});

  // Summation circle
  drawRing(g, blockCx, sumY, 26, P.gold, {st: 3.2, a: skipA * 0.96, glow: 12 * wSkip, main: true});
  g.tex(`+`, blockCx, sumY, 32, 'formula', {color: P.gold, a: skipA});
  if (wSkip > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{z_{\\mathrm{out}} = z + F(z)}`, blockCx + 215, sumY, 30, 'formula', {
      color: P.gold,
      a: clamp(wSkip * 2),
      write: wSkip,
      glow: 8,
    });
  }

  // --- RIGHT STAGE (x: 1180..1790): 3D-PERSPECTIVE REPEATED STACK TOWER (on stack cue) ---
  if (tStack > 0.01) {
    // Connector arrow from single block to tower
    g.bezier([blockCx + halfW + 18, 446], [965, 446], [1085, 446], [1205, 446], P.gold, {
      st: 2.6,
      a: tStack * 0.85,
      t: tStack,
      arrow: true,
      dashed: true,
      glow: 8,
    });
    g.tex(`\\times L`, 1098, 412, 28, 'formula', {color: P.gold, a: tStack * 0.95});

    // 8 isometric stacked glowing modular slabs rising from y = 760 up to y = 260
    const towerCx = 1485;
    const nBlocks = 8;
    for (let i = 0; i < nBlocks; i++) {
      const ba = ease(clamp((tStack * 1.25) - i * 0.04));
      if (ba <= 0.01) continue;
      const by = 760 - i * 64;
      const hw = 152;
      const dh = 24;
      const skew = 22;
      const col = i % 2 === 0 ? P.cyan : P.lightCyan;
      // Top isometric face
      g.poly(
        [
          [towerCx - hw, by],
          [towerCx - hw + skew, by - dh],
          [towerCx + hw + skew, by - dh],
          [towerCx + hw, by],
        ],
        {fill: col, fill2: P.blue, line: col, st: 1.8, a: ba * 0.9, fillAlpha: 0.28, glow: 6, main: true},
      );
      // Front bevel face
      g.poly(
        [
          [towerCx - hw, by],
          [towerCx + hw, by],
          [towerCx + hw, by + 16],
          [towerCx - hw, by + 16],
        ],
        {fill: P.blue, line: col, st: 1.4, a: ba * 0.85, fillAlpha: 0.42},
      );
      // Golden skip-rail hop on left side of each stacked block
      if (i < nBlocks - 1) {
        g.bezier(
          [towerCx - hw - 14, by + 4],
          [towerCx - hw - 44, by - 26],
          [towerCx - hw - 44, by - 36],
          [towerCx - hw - 14, by - 58],
          P.gold,
          {st: 2.2, a: ba * 0.88, glow: 6},
        );
      }
    }

    // Twin frontier architecture beacons branching from top of tower (y = 140)
    const topA = ease(clamp((tStack - 0.35) / 0.65));
    if (topA > 0.01) {
      g.bezier([towerCx, 278], [towerCx - 20, 210], [1325, 198], [1325, 166], P.cyan, {
        st: 2.6,
        a: topA * 0.92,
        t: topA,
        arrow: true,
        glow: 8,
      });
      g.bezier([towerCx, 278], [towerCx + 20, 210], [1645, 198], [1645, 166], P.gold, {
        st: 2.6,
        a: topA * 0.92,
        t: topA,
        arrow: true,
        glow: 8,
      });
      g.rect([1226, 98, 198, 62], P.cyan, 2.2, topA * 0.92, true, false, 8);
      safeText(g, 'ResNet-S', 1325, 129, 24, 'anchor', {color: P.cyan, a: topA, weight: 700});
      g.rect([1526, 98, 238, 62], P.gold, 2.2, topA * 0.92, true, false, 8);
      safeText(g, 'Transformers', 1645, 129, 24, 'anchor', {color: P.gold, a: topA, weight: 700});
    }
  }
}

// ===========================================================================
// s04 (L08-s54) · inductive_bias_matrix_spectrum (2541f)
// Dense MM (m^2 free entries) vs Banded Toeplitz Conv (k shared diagonals) + Continuous Spectrum Bar
// ===========================================================================
function inductiveBiasMatrixSpectrum(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tDense = on(b, 'dense', 52);
  const wDense = on(b, 'focus', 48);
  const tConv = on(b, 'conv', 56);
  const tLoc = on(b, 'locality', 56);
  const tLong = on(b, 'longRange', 56);

  // Bounded slider position along spectrum [0 = Left Dense .. 1 = Right Toeplitz]
  // Settles cleanly at 0.64 by f=2340 so [2360..2541] has maxDelta === 0
  let sliderU = 0.5;
  if (b.frame < 648) sliderU = 0.5;
  else if (b.frame < 1140) sliderU = mix(0.5, 0.14, ease((b.frame - 648) / 360));
  else if (b.frame < 1818) sliderU = mix(0.14, 0.86, ease((b.frame - 1230) / 420));
  else if (b.frame < 2256) sliderU = mix(0.86, 0.78, ease((b.frame - 1818) / 280));
  else sliderU = mix(0.78, 0.64, ease(clamp((b.frame - 2256) / 84)));

  const cell = 44;
  const gap = 5;
  const gridSpan = 8 * cell + 7 * gap; // 387px

  // --- LEFT MATRIX (x: 196..583, y: 152..539): DENSE MM (m^2 unconstrained) ---
  const lx0 = 196;
  const ly0 = 152;
  const dA = Math.max(intro * 0.72, tDense);
  drawBracket(g, lx0 - 16, ly0 - 8, ly0 + gridSpan + 8, 'left', {color: P.cyan, a: dA, hook: 14, main: true});
  drawBracket(g, lx0 + gridSpan + 16, ly0 - 8, ly0 + gridSpan + 8, 'right', {color: P.cyan, a: dA, hook: 14, main: true});

  const denseColors = [P.cyan, P.blue, P.lightCyan, P.purple, P.magenta];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const val = DENSE_8X8[r][c];
      const col = denseColors[(r * 3 + c * 5) % denseColors.length];
      g.data(
        [lx0 + c * (cell + gap), ly0 + r * (cell + gap), cell, cell],
        col,
        dA * (0.28 + 0.68 * val),
        val > 0.75 ? 5 : 0,
      );
    }
  }
  safeText(g, 'Dense Flexibility', lx0 + gridSpan * 0.5, 96, 27, 'anchor', {
    color: P.cyan,
    a: dA * 0.96,
    weight: 700,
  });
  if (wDense > 0.005) {
    g.tex(`W \\in \\mathbb{R}^{m\\times m} \\;\\;(\\textcolor{${P.cyan}}{m^2}\\text{ params})`, lx0 + gridSpan * 0.5, 586, 26, 'formula', {
      color: P.white,
      a: clamp(wDense * 2),
      write: wDense,
    });
  } else {
    g.tex(`\\mathrm{MM}_{W}(z) = Wz`, lx0 + gridSpan * 0.5, 586, 26, 'formula', {
      color: P.lightCyan,
      a: dA * (1 - ease((b.frame - (cueFrame(b, 'focus') - 24)) / 24)),
    });
  }

  // --- RIGHT MATRIX (x: 1337..1724, y: 152..539): BANDED TOEPLITZ CONV (k shared) ---
  const rx0 = 1337;
  const ry0 = 152;
  const cA = Math.max(intro * 0.42, tConv);
  drawBracket(g, rx0 - 16, ry0 - 8, ry0 + gridSpan + 8, 'left', {color: P.gold, a: cA, hook: 14, main: true});
  drawBracket(g, rx0 + gridSpan + 16, ry0 - 8, ry0 + gridSpan + 8, 'right', {color: P.gold, a: cA, hook: 14, main: true});

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const diff = c - r;
      const cx = rx0 + c * (cell + gap);
      const cy = ry0 + r * (cell + gap);
      if (Math.abs(diff) <= 1) {
        const bandCol = diff === -1 ? P.green : diff === 0 ? P.gold : P.orange;
        g.data([cx, cy, cell, cell], bandCol, cA * 0.94, 8 * tConv);
      } else {
        // Off-band entries fade cleanly to sparse zero-outline grid
        const [oldA, zeroA] = crossfade(tConv);
        if (oldA > 0.01) {
          g.data([cx, cy, cell, cell], P.blue, cA * oldA * 0.35);
        }
        if (zeroA > 0.01) {
          g.rect([cx, cy, cell, cell], P.axis, 1.0, cA * zeroA * 0.35);
          g.text('0', cx + cell * 0.5, cy + cell * 0.5, 18, 'source', {
            color: P.axis,
            a: cA * zeroA * 0.55,
            font: 'mono',
          });
        }
      }
    }
  }
  safeText(g, 'Toeplitz Bias', rx0 + gridSpan * 0.5, 96, 27, 'anchor', {
    color: P.gold,
    a: cA * 0.96,
    weight: 700,
  });
  if (tConv > 0.01) {
    g.tex(`Q \\in \\mathbb{R}^{m\\times m} \\;\\;(\\textcolor{${P.gold}}{k}\\text{ shared})`, rx0 + gridSpan * 0.5, 586, 26, 'formula', {
      color: P.white,
      a: tConv * 0.96,
    });
  }

  // --- CENTER CONSTRAINT BRIDGE (x: 650..1270, y: 260..440) ---
  const midA = Math.max(intro * 0.45, tConv);
  g.bezier([640, 344], [810, 292], [1110, 292], [1280, 344], P.gold, {
    st: 3.0,
    a: midA * 0.88,
    t: midA,
    arrow: true,
    glow: 8,
  });
  safeText(g, 'Locality + Shift Invariance', 960, 264, 23, 'anchor', {color: P.gold, a: midA * 0.94, weight: 700});
  g.tex(`\\textcolor{${P.cyan}}{O(m^2)} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{O(km)}`, 960, 368, 30, 'formula', {
    color: P.white,
    a: Math.max(midA * 0.6, tLoc),
    glow: 6 * tLoc,
  });
  if (tLoc > 0.01) {
    safeText(g, 'Speed + Sample Efficiency', 960, 424, 21, 'anchor', {color: P.green, a: tLoc * 0.92});
  }
  if (tLong > 0.01) {
    safeText(g, 'Preserve Long-Range Fit', 960, 464, 20, 'anchor', {color: P.lightCyan, a: tLong * 0.9});
  }

  // --- BOTTOM CONTINUOUS INDUCTIVE BIAS SPECTRUM BAR (x: 196..1724, y: 696..828) ---
  const sx0 = 196;
  const sx1 = 1724;
  const sw = sx1 - sx0;
  const sy = 716;
  g.gradRect([sx0, sy - 13, sw, 26], P.cyan, P.gold, {
    dir: 'x',
    line: P.white,
    st: 1.6,
    a: intro * 0.9,
    glow: 8,
    main: true,
  });
  for (let i = 0; i <= 10; i++) {
    const tx = mix(sx0, sx1, i / 10);
    g.line([tx, sy - 20, tx, sy + 20], P.gloss, i % 5 === 0 ? 2.2 : 1.2, intro * 0.62);
  }
  safeText(g, 'Zero Structural Bias', sx0, 774, 22, 'anchor', {color: P.cyan, a: intro * 0.92, align: 'left'});
  safeText(g, 'Inductive Bias Spectrum', 960, 774, 22, 'anchor', {color: P.gloss, a: intro * 0.85});
  safeText(g, 'Strong Structural Bias', sx1, 774, 22, 'anchor', {color: P.gold, a: intro * 0.92, align: 'right'});

  // Floating balance slider diamond + beacon
  const knobX = mix(sx0, sx1, sliderU);
  g.poly(
    [
      [knobX, sy - 30],
      [knobX + 18, sy],
      [knobX, sy + 30],
      [knobX - 18, sy],
    ],
    {fill: P.white, line: P.gold, st: 2.8, a: intro * 0.98, fillAlpha: 0.95, glow: 14, main: true},
  );
  drawGlowDot(g, knobX, sy, 6, P.gold, {a: intro, glow: 12});
}

// ===========================================================================
// s05 (L08-s55) · layernorm_scale_invariance_proof (2856f)
// 300gsm ARCHIVAL COTTON-PAPER DERIVATION PLATE #3 (100% Pure English, PAPER_INK)
// Left: Four-Line LayerNorm Proof (Eqs. 7.47-7.50) + RMSNorm (Eq. 7.51)
// Right: Booktabs Parameter-Sharing Ledger (Dense vs Conv1D vs Conv2D)
// ===========================================================================
function layernormScaleInvarianceProof(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tProof = on(b, 'proofStart', 48);
  const tPull = on(b, 'pullAlpha', 48);
  const wCancel = on(b, 'focus', 48);
  const tQed = on(b, 'qed', 48);
  const tRms = on(b, 'rmsnorm', 52);
  const tLedger = on(b, 'ledger', 48);
  const tConv1 = on(b, 'conv1d', 46);
  const tConv2 = on(b, 'conv2d', 44); // settles at 2682 + 44 = 2726 (< stableFrame 2760!)

  // Tactile physical cotton sheet settle over first 48f, then 100% locked identity (maxDelta === 0!)
  const settle = ease(clamp(b.frame / 48));
  if (settle < 0.9999) {
    g.camera(mix(1.014, 1.0, settle), 0, mix(-8, 0, settle), [960, 465]);
  }

  // 300gsm Arches archival cotton rag sheet (x: 115..1805, y: 86..846, height 85.4% <= 86%, strictly y <= 875!)
  g.paper([115, 86, 1690, 760], intro, 22955);

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;
  const colPr = PAPER_INK.prussian;
  const colEm = PAPER_INK.emerald;
  const colOc = PAPER_INK.ochre;
  const colVm = PAPER_INK.vermilion;

  // --- Archival Masthead & Double Booktabs Rule ---
  safeText(g, 'Scale-Invariance Proof & Parameter Ledger', 960, 126, 30, 'anchor', {
    color: ink,
    a: intro * 0.96,
    weight: 700,
  });
  g.booktabsRule(170, 1750, 158, ruleInk, {
    a: intro * 0.88,
    t: ease(clamp(b.frame / 48)),
    double: true,
    seed: 5501,
  });

  // Vertical fountain-pen column divider at x = 1126
  g.inkLine([1126, 178, 1126, 792], ruleInk, {
    st: 1.5,
    a: intro * 0.65,
    t: ease(clamp((b.frame - 14) / 48)),
    seed: 5503,
    wobble: 0.45,
    wetTip: false,
  });

  // ==================== LEFT COLUMN (x: 168..1094): FOUR-LINE PROOF & RMSNORM ====================
  const colL = 168;
  safeText(g, 'LayerNorm Scale Invariance', colL, 192, 24, 'anchor', {
    color: colPr,
    a: intro * 0.96,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Eqs. 7.47-7.50', 1090, 192, 19, 'source', {
    color: sepia,
    a: intro * 0.88,
    align: 'right',
  });

  // Line 1 (Eq. 7.47): Scaled affine input
  const l1A = Math.max(intro * 0.62, tProof);
  const y1 = 256;
  g.watercolor([colL, y1 - 24, 6, 48], colPr, {a: l1A * 0.9, t: l1A, style: 'bar', seed: 5511, pooling: 0.85});
  g.tex(
    `\\mathrm{LN}\\big(\\mathrm{MM}_{\\textcolor{${colVm}}{\\alpha} W,\\,\\textcolor{${colVm}}{\\alpha} b}(z)\\big)`,
    colL + 22,
    y1,
    27,
    'formula',
    {color: ink, a: l1A * 0.96, align: 'left', ink: 'fountain'},
  );
  safeText(g, 'Eq. 7.47', 1090, y1, 18, 'source', {color: sepia, a: l1A * 0.82, align: 'right'});

  // Line 2 (Eq. 7.48): Factor positive alpha out of MM
  const l2A = Math.max(intro * 0.38, tPull);
  const y2 = 332;
  g.watercolor([colL, y2 - 24, 6, 48], colVm, {a: l2A * 0.9, t: l2A, style: 'bar', seed: 5513, pooling: 0.85});
  g.tex(
    `= \\beta + \\gamma\\,\\mathrm{LN\\text{-}S}\\big(\\textcolor{${colVm}}{\\alpha}\\,\\mathrm{MM}_{W,b}(z)\\big)`,
    colL + 22,
    y2,
    27,
    'formula',
    {color: ink, a: l2A * 0.96, align: 'left', ink: 'fountain'},
  );
  safeText(g, 'Eq. 7.48', 1090, y2, 18, 'source', {color: sepia, a: l2A * 0.82, align: 'right'});

  // Line 3 (Eq. 7.49 · HERO CANCELLATION): Warm golden watercolor highlight wash + write animation
  const y3 = 414;
  const line3Tex = `= \\beta + \\gamma\\,\\mathrm{LN\\text{-}S}\\big(\\mathrm{MM}_{W,b}(z)\\big) \\quad (\\textcolor{${colVm}}{\\alpha} > 0\\text{ cancels})`;
  const line3M = measureTex(line3Tex, 26);
  if (wCancel > 0.42) {
    const washP = ease((wCancel - 0.42) / 0.58);
    g.watercolor([colL + 10, y3 - 34, Math.min(892, line3M.width + 28), 68], PAPER_INK.goldWash, {
      a: 0.34,
      t: washP,
      style: 'wash',
      seed: 5517,
      pooling: 0.85,
    });
  }
  g.watercolor([colL, y3 - 26, 6, 52], colOc, {
    a: Math.max(intro * 0.25, wCancel) * 0.92,
    t: Math.max(intro * 0.25, wCancel),
    style: 'bar',
    seed: 5519,
    pooling: 0.85,
  });
  if (wCancel > 0.005) {
    g.tex(line3Tex, colL + 22, y3, 26, 'formula', {
      color: ink,
      a: clamp(wCancel * 2.1),
      align: 'left',
      write: wCancel,
      ink: 'fountain',
    });
  }
  safeText(g, 'Eq. 7.49', 1090, y3, 18, 'source', {
    color: sepia,
    a: Math.max(intro * 0.25, wCancel) * 0.85,
    align: 'right',
  });

  // Line 4 (Eq. 7.50 · QED): Final invariance identity with Prussian watercolor band
  const l4A = Math.max(intro * 0.22, tQed);
  const y4 = 496;
  const line4Tex = `= \\textcolor{${colPr}}{\\mathrm{LN}\\big(\\mathrm{MM}_{W,b}(z)\\big)} \\qquad \\blacksquare`;
  const line4M = measureTex(line4Tex, 28);
  g.watercolor([colL + 10, y4 - 28, line4M.width + 32, 56], PAPER_INK.prussianWash, {
    a: l4A * 0.26,
    t: l4A,
    style: 'wash',
    seed: 5521,
    pooling: 0.8,
  });
  g.tex(line4Tex, colL + 22, y4, 28, 'formula', {
    color: ink,
    a: l4A * 0.96,
    align: 'left',
    ink: 'fountain',
  });
  safeText(g, 'Eq. 7.50', 1090, y4, 18, 'source', {color: sepia, a: l4A * 0.85, align: 'right'});

  // Horizontal archival booktabs divider before RMSNorm
  g.booktabsRule(colL, 1094, 558, ruleInk, {
    a: intro * 0.65,
    t: ease(clamp((b.frame - 28) / 52)),
    double: false,
    seed: 5527,
  });

  // --- RMSNorm Companion Block (Eq. 7.51, y: 590..780) ---
  const rmsA = Math.max(intro * 0.26, tRms);
  g.watercolor([colL, 582, 6, 174], colEm, {a: rmsA * 0.92, t: rmsA, style: 'bar', seed: 5531, pooling: 0.85});
  safeText(g, 'RMSNorm · Same Scale Invariance', colL + 22, 600, 23, 'anchor', {
    color: colEm,
    a: rmsA * 0.96,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Eq. 7.51', 1090, 600, 19, 'source', {color: sepia, a: rmsA * 0.86, align: 'right'});
  g.tex(`\\mathrm{RMSNorm}(z) = \\gamma \\odot \\frac{z}{\\sqrt{\\frac{1}{m}\\sum_{j=1}^{m} z_{j}^{2}}}`,
    colL + 26,
    668,
    26,
    'formula',
    {color: ink, a: rmsA * 0.96, align: 'left', ink: 'fountain'},
  );
  const rmsIdTex = `\\mathrm{RMSNorm}(\\textcolor{${colVm}}{\\alpha}\\, z) = \\textcolor{${colEm}}{\\mathrm{RMSNorm}(z)} \\quad (\\alpha > 0)`;
  const rmsIdM = measureTex(rmsIdTex, 25);
  g.watercolor([colL + 16, 722, rmsIdM.width + 28, 48], PAPER_INK.emeraldWash, {
    a: rmsA * 0.24,
    t: rmsA,
    style: 'wash',
    seed: 5533,
    pooling: 0.78,
  });
  g.tex(rmsIdTex, colL + 26, 746, 25, 'formula', {
    color: ink,
    a: rmsA * 0.96,
    align: 'left',
    ink: 'fountain',
  });

  // ==================== RIGHT COLUMN (x: 1158..1752): PARAMETER-SHARING LEDGER ====================
  const colR = 1158;
  const colREnd = 1748;
  safeText(g, 'Parameter Ledger', colR, 192, 24, 'anchor', {
    color: colOc,
    a: intro * 0.96,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Eqs. 7.52-7.55', colREnd, 192, 19, 'source', {
    color: sepia,
    a: intro * 0.88,
    align: 'right',
  });

  // Booktabs table header
  g.booktabsRule(colR, colREnd, 226, ruleInk, {
    a: intro * 0.8,
    t: ease(clamp((b.frame - 16) / 48)),
    double: true,
    seed: 5541,
  });
  safeText(g, 'Module', colR + 12, 260, 21, 'anchor', {color: sepia, a: intro * 0.92, align: 'left', weight: 700});
  safeText(g, 'Scalar Weights', colREnd - 8, 260, 21, 'anchor', {
    color: sepia,
    a: intro * 0.92,
    align: 'right',
    weight: 700,
  });
  g.booktabsRule(colR, colREnd, 290, ruleInk, {
    a: intro * 0.72,
    t: ease(clamp((b.frame - 22) / 48)),
    double: false,
    seed: 5543,
  });

  // Row 1: Dense Linear Map (m^2 C C')
  const r1A = Math.max(intro * 0.36, tLedger);
  const ry1 = 362;
  g.watercolor([colR + 4, ry1 - 28, 6, 56], colPr, {a: r1A * 0.92, t: r1A, style: 'bar', seed: 5551});
  safeText(g, 'Dense MM', colR + 24, ry1 - 12, 23, 'anchor', {color: colPr, a: r1A * 0.96, align: 'left', weight: 700});
  safeText(g, 'Full Mixing', colR + 24, ry1 + 18, 18, 'source', {color: sepia, a: r1A * 0.86, align: 'left'});
  g.tex(`\\textcolor{${colPr}}{m^2\\, C C'}`, colREnd - 10, ry1, 29, 'formula', {
    color: ink,
    a: r1A * 0.96,
    align: 'right',
    ink: 'fountain',
  });
  g.booktabsRule(colR, colREnd, 424, ruleInk, {a: intro * 0.48, t: ease(clamp((b.frame - 26) / 48)), double: false, seed: 5553});

  // Row 2: Conv1D (k C C')
  const r2A = Math.max(intro * 0.28, tConv1);
  const ry2 = 496;
  g.watercolor([colR + 4, ry2 - 28, 6, 56], colEm, {a: r2A * 0.92, t: r2A, style: 'bar', seed: 5557});
  if (tConv1 > 0.05) {
    g.watercolor([colREnd - 156, ry2 - 26, 152, 52], PAPER_INK.emeraldWash, {
      a: tConv1 * 0.24,
      t: tConv1,
      style: 'wash',
      seed: 5559,
    });
  }
  safeText(g, 'Conv1D', colR + 24, ry2 - 12, 23, 'anchor', {color: colEm, a: r2A * 0.96, align: 'left', weight: 700});
  safeText(g, 'Toeplitz Band', colR + 24, ry2 + 18, 18, 'source', {color: sepia, a: r2A * 0.86, align: 'left'});
  g.tex(`\\textcolor{${colEm}}{k\\, C C'}`, colREnd - 10, ry2, 29, 'formula', {
    color: ink,
    a: r2A * 0.96,
    align: 'right',
    ink: 'fountain',
  });
  g.booktabsRule(colR, colREnd, 558, ruleInk, {a: intro * 0.48, t: ease(clamp((b.frame - 32) / 48)), double: false, seed: 5561});

  // Row 3: Conv2D (k^2 C C')
  const r3A = Math.max(intro * 0.24, tConv2);
  const ry3 = 630;
  g.watercolor([colR + 4, ry3 - 28, 6, 56], colOc, {a: r3A * 0.92, t: r3A, style: 'bar', seed: 5563});
  if (tConv2 > 0.05) {
    g.watercolor([colREnd - 166, ry3 - 26, 162, 52], PAPER_INK.goldWash, {
      a: tConv2 * 0.28,
      t: tConv2,
      style: 'wash',
      seed: 5567,
    });
  }
  safeText(g, 'Conv2D', colR + 24, ry3 - 12, 23, 'anchor', {color: colOc, a: r3A * 0.96, align: 'left', weight: 700});
  safeText(g, '4D Image Kernel', colR + 24, ry3 + 18, 18, 'source', {color: sepia, a: r3A * 0.86, align: 'left'});
  g.tex(`\\textcolor{${colOc}}{k^2\\, C C'}`, colREnd - 10, ry3, 29, 'formula', {
    color: ink,
    a: r3A * 0.96,
    align: 'right',
    ink: 'fountain',
  });

  // Bottom double booktabs rule
  g.booktabsRule(colR, colREnd, 694, ruleInk, {
    a: intro * 0.82,
    t: ease(clamp((b.frame - 36) / 48)),
    double: true,
    seed: 5569,
  });

  // Summary ratio footnote inside right column
  const sumA = Math.max(intro * 0.22, tConv2);
  g.tex(`k \\ll m \\;\\Longrightarrow\\; \\text{vast weight sharing}`, (colR + colREnd) * 0.5, 746, 23, 'formula', {
    color: sepia,
    a: sumA * 0.94,
    ink: 'fountain',
  });

  // Archival Bottom-Right Scholarly Citation (y = 818, strictly <= 846)
  safeText(g, 'Ma & Ng, CS229 Notes, Ch. 7.3, pp. 95-98', 1748, 818, 18, 'source', {
    color: sepia,
    a: intro * 0.88,
    align: 'right',
  });
}

// ===========================================================================
// s06 (L08-s56) · gradient_scale_subtlety_recap (2710f)
// Twin Pure-Geometric Precision Dials: Forward Output (Locked) vs Gradient Norm (1/alpha Swing)
// ===========================================================================
function gradientScaleSubtletyRecap(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tFwd = on(b, 'forward', 48);
  const tWlast = on(b, 'wlast', 48);
  const tFocus = on(b, 'focus', 48);
  const wChain = on(b, 'chain', 48);
  const tTrans = on(b, 'transfer', 52);

  // Bounded weight multiplier alpha(f) in [0.2, 5.0], settles at 2.50 by f=2460!
  const alpha = alphaSchedule(b.frame);
  const invAlpha = 1 / alpha;
  // Map log(alpha) in [log(0.2), log(5.0)] symmetrically to [0, 1] with alpha=1 at 0.5
  const logMin = Math.log(0.2);
  const logMax = Math.log(5.0);
  const alphaFrac = clamp((Math.log(alpha) - logMin) / (logMax - logMin));
  const gradFrac = clamp((Math.log(invAlpha) - logMin) / (logMax - logMin));

  // --- TOP WEIGHT MULTIPLIER RAIL (x: 500..1420, y = 148) ---
  const rx0 = 500;
  const rx1 = 1420;
  const ry = 146;
  g.line([rx0, ry, rx1, ry], P.axis, 3.0, intro * 0.85, false, true);
  g.line([rx0, ry, mix(rx0, rx1, alphaFrac), ry], P.gold, 4.0, intro * 0.92, false, false, false, 8);
  const ticks: readonly {val: number; lbl: string}[] = [
    {val: 0.2, lbl: '0.2'},
    {val: 0.5, lbl: '0.5'},
    {val: 1.0, lbl: '1.0'},
    {val: 2.0, lbl: '2.0'},
    {val: 5.0, lbl: '5.0'},
  ];
  for (const tk of ticks) {
    const f = (Math.log(tk.val) - logMin) / (logMax - logMin);
    const tx = mix(rx0, rx1, f);
    g.line([tx, ry - 10, tx, ry + 10], P.gloss, tk.val === 1.0 ? 2.4 : 1.5, intro * 0.85);
    g.text(tk.lbl, tx, ry + 30, 20, 'number', {color: P.gloss, a: intro * 0.85});
  }
  const knobX = mix(rx0, rx1, alphaFrac);
  drawGlowDot(g, knobX, ry, 10, P.gold, {a: intro, glow: 14, main: true});
  g.tex(`\\textcolor{${P.gold}}{\\alpha} = ${alpha.toFixed(2)}`, knobX, ry - 44, 28, 'formula', {
    color: P.gold,
    a: intro * 0.96,
    glow: 6,
  });
  safeText(g, 'Weight Scale', 410, ry, 22, 'anchor', {color: P.gloss, a: intro * 0.9, align: 'right'});

  // --- LEFT DIAL (cx = 520, cy = 496, r = 205): FORWARD OUTPUT (ROCK-SOLID LOCKED) ---
  const lcx = 520;
  const dcy = 496;
  const dr = 202;
  const lA = Math.max(intro * 0.72, tFwd);
  drawPrecisionDial(g, lcx, dcy, dr, 0.5, P.cyan, P.green, {
    a: lA,
    glow: 10,
    locked: true,
    main: true,
  });
  safeText(g, 'Forward Constant', lcx, 256, 26, 'anchor', {color: P.cyan, a: lA * 0.96, weight: 700});
  g.tex(`1.00\\times`, lcx, dcy + 62, 32, 'formula', {color: P.green, a: lA * 0.96, glow: 8});
  g.tex(`f_{W_{\\mathrm{last}},\\,\\textcolor{${P.gold}}{\\alpha} W}(x) = f_{W_{\\mathrm{last}},\\,W}(x)`, lcx, 720, 27, 'formula', {
    color: P.white,
    a: Math.max(lA * 0.7, tWlast),
  });
  if (tFwd > 0.01) {
    g.tex(`\\text{No } 10^{20} \\text{ explosion}`, lcx, 646, 22, 'formula', {color: P.lightCyan, a: tFwd * 0.9});
  }

  // --- RIGHT DIAL (cx = 1400, cy = 496, r = 205): GRADIENT NORM (SWINGS AS 1/ALPHA) ---
  const rcx = 1400;
  const rA = Math.max(intro * 0.45, tFocus);
  drawPrecisionDial(g, rcx, dcy, dr, gradFrac, P.gold, P.coral, {
    a: rA,
    glow: 10 + 4 * tFocus,
    trailFromFrac: 0.5,
    main: true,
  });
  safeText(g, 'Gradient Norm', rcx, 256, 26, 'anchor', {color: P.coral, a: rA * 0.96, weight: 700});
  g.tex(`${invAlpha.toFixed(2)}\\times`, rcx, dcy + 62, 32, 'formula', {
    color: P.coral,
    a: rA * 0.96,
    glow: 8,
  });
  if (wChain > 0.005) {
    g.tex(`\\nabla_{\\textcolor{${P.gold}}{\\alpha} W} L = \\textcolor{${P.coral}}{\\frac{1}{\\alpha}}\\,\\nabla_W L`, rcx, 720, 28, 'formula', {
      color: P.white,
      a: clamp(wChain * 2),
      write: wChain,
      glow: 8,
    });
  } else {
    g.tex(`\\|\\nabla_W L\\| \\propto 1/\\alpha`, rcx, 720, 26, 'formula', {
      color: P.gold,
      a: rA * (1 - ease((b.frame - (cueFrame(b, 'chain') - 24)) / 24)),
    });
  }

  // --- CENTER BRIDGE & BOTTOM SENSITIVITY TRANSFER ---
  g.line([780, dcy, 1140, dcy], P.axis, 1.8, intro * 0.55, false, false, true);
  g.tex(`\\neq`, 960, dcy - 28, 36, 'formula', {color: P.coral, a: tFocus * 0.95, glow: 8});

  if (tTrans > 0.01) {
    g.bezier([520, 764], [740, 822], [1180, 822], [1400, 764], P.gold, {
      st: 2.8,
      a: tTrans * 0.9,
      t: tTrans,
      arrow: true,
      glow: 10,
      main: true,
    });
    g.tex(
      `\\text{Forward Scale} \\;\\longrightarrow\\; \\text{Effective Learning Rate}`,
      960,
      834,
      25,
      'formula',
      {color: P.gold, a: tTrans * 0.96, glow: 6},
    );
  }
}

// ===========================================================================
// s07 (L08-s57) · high_dim_landscape_recap (2851f)
// Golden Triangle of 3 Reinforcing Pillars (3D Saddle Escape + Parallel GPUs + 3D Conditioned Bowl)
// Converging onto Central Smooth Loss Descent Curve
// ===========================================================================
function highDimLandscapeRecap(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tNonc = on(b, 'nonconvex', 50);
  const tPil = on(b, 'pillars', 52);
  const tSaddle = on(b, 'focus', 56);
  const tGpu = on(b, 'gpu', 56);
  const tStab = on(b, 'stabilizers', 60);

  // Bounded trajectory progressions (all settle completely before f=2650!)
  const escT = ease(clamp((b.frame - cueFrame(b, 'focus')) / 240));
  const bowlT = ease(clamp((b.frame - cueFrame(b, 'stabilizers')) / 240));
  const lossT = ease(clamp((b.frame - 560) / 1900));

  // --- PILLAR 1 (Top-Left, cx = 390, cy = 265): 3D SADDLE SURFACE ESCAPE (cinema3d.ts) ---
  const p1A = Math.max(intro * 0.55, tPil * 0.72, tSaddle);
  const saddleCam = makeCam3D({
    yaw: -0.68,
    pitch: 0.44,
    dist: 4.9,
    cx: 385,
    cy: 272,
    scale: 660,
    target: [0, 0, 0],
  });
  drawGrid3D(g, saddleCam, {
    xRange: [-1.25, 1.25],
    yRange: [-1.25, 1.25],
    z: -0.78,
    stepX: 0.5,
    stepY: 0.5,
    color: P.blue,
    borderColor: P.cyan,
    a: p1A * 0.22,
    borderAlpha: p1A * 0.5,
    st: 1.0,
    main: true,
  });
  drawSurface3D(g, saddleCam, saddleZ, [-1.2, 1.2], [-1.2, 1.2], {
    nu: 18,
    nv: 18,
    color: P.cyan,
    color2: P.purple,
    wireColor: P.lightCyan,
    wireSt: 0.65,
    a: p1A * 0.74,
    main: true,
  });
  if (escT > 0.02) {
    const escPts = saddleEscapeCurve(escT);
    drawCurve3D(g, saddleCam, escPts, P.gold, {st: 3.4, a: p1A * 0.96, glow: 12});
    const last = saddleCam.project(escPts[escPts.length - 1]);
    if (last.visible) {
      drawGlowDot(g, last.x, last.y, 7.0, P.gold, {a: p1A, glow: 14});
    }
  }
  safeText(g, 'Saddle Escapes', 385, 84, 26, 'anchor', {color: P.cyan, a: p1A * 0.96, weight: 700});
  g.tex(`\\lambda_{\\min}(H) < 0`, 385, 558, 25, 'formula', {color: P.lightCyan, a: p1A * 0.94});

  // --- PILLAR 2 (Top-Right, cx = 1535, cy = 265): PARALLEL MINI-BATCH GPUs ---
  const p2A = Math.max(intro * 0.42, tPil * 0.65, tGpu);
  const gx0 = 1385;
  const gy0 = 148;
  const tile = 54;
  const tgap = 12;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const tx = gx0 + c * (tile + tgap);
      const ty = gy0 + r * (tile + tgap);
      const active = ease(clamp((tGpu * 1.4) - (r * 0.12 + c * 0.08)));
      g.gradRect([tx, ty, tile, tile], P.green, P.cyan, {
        dir: 'y',
        line: P.green,
        st: 1.8,
        a: p2A * (0.22 + 0.52 * active),
        glow: 6 * active,
        main: true,
      });
      g.rect([tx, ty, tile, tile], P.green, 1.8, p2A * 0.88, true);
      // Small parallel gradient vector arrow inside each GPU tile
      g.line([tx + 14, ty + 38, tx + 40, ty + 14], P.gold, 2.0, p2A * (0.4 + 0.56 * active), true, false, false, 4);
    }
  }
  safeText(g, 'Parallel SGD', 1511, 84, 26, 'anchor', {color: P.green, a: p2A * 0.96, weight: 700});
  g.tex(`\\mathbb{E}[g_B] = \\nabla J(\\theta)`, 1511, 412, 24, 'formula', {color: P.green, a: p2A * 0.94});

  // --- PILLAR 3 (Bottom-Center, cx = 960, cy = 636): 3D WELL-CONDITIONED BOWL (cinema3d.ts) ---
  const p3A = Math.max(intro * 0.36, tPil * 0.58, tStab);
  const bowlCam = makeCam3D({
    yaw: -0.58,
    pitch: 0.48,
    dist: 4.9,
    cx: 960,
    cy: 636,
    scale: 540,
    target: [0, 0, 0],
  });
  drawAxes3D(g, bowlCam, {
    xRange: [-1.15, 1.15],
    yRange: [-1.15, 1.15],
    zRange: [-0.42, 0.80],
    origin: [-1.15, -1.15, -0.42],
    ticks: 4,
    color: P.gloss,
    a: p3A * 0.55,
    st: 1.4,
    main: false,
  });
  drawSurface3D(g, bowlCam, bowlZ, [-1.15, 1.15], [-1.15, 1.15], {
    nu: 18,
    nv: 18,
    color: P.green,
    color2: P.gold,
    wireColor: P.gold,
    wireSt: 0.65,
    a: p3A * 0.78,
    yMaxScreen: 818,
    main: true,
  });
  if (bowlT > 0.02) {
    const bPts = bowlDescentCurve(bowlT);
    drawCurve3D(g, bowlCam, bPts, P.white, {st: 3.2, a: p3A * 0.96, glow: 10});
    const last = bowlCam.project(bPts[bPts.length - 1]);
    if (last.visible) {
      drawGlowDot(g, last.x, last.y, 7.0, P.gold, {a: p3A, glow: 14});
    }
  }
  safeText(g, 'Residual + Norm Conditioning', 960, 840, 25, 'anchor', {
    color: P.gold,
    a: p3A * 0.96,
    weight: 700,
  });

  // --- THREE CONVERGING LUMINOUS STREAMS -> CENTRAL LOSS DESCENT PLOT ---
  g.bezier([586, 276], [662, 276], [680, 290], [728, 304], P.cyan, {
    st: 2.6,
    a: p1A * 0.78,
    t: p1A,
    arrow: true,
    glow: 8,
  });
  g.bezier([1360, 260], [1282, 260], [1252, 286], [1202, 304], P.green, {
    st: 2.6,
    a: p2A * 0.78,
    t: p2A,
    arrow: true,
    glow: 8,
  });
  g.bezier([960, 502], [960, 480], [960, 464], [960, 438], P.gold, {
    st: 2.8,
    a: p3A * 0.85,
    t: p3A,
    arrow: true,
    glow: 10,
  });

  // Central Loss Descent Axes (x: 745..1175, y: 175..410)
  const ax = createAxes2D({
    x0: 760,
    y0: 400,
    x1: 1165,
    y1: 175,
    xRange: [0, 1],
    yRange: [0, 1],
  });
  const cA = Math.max(intro * 0.72, tNonc);
  drawAxes2D(g, ax, {a: cA * 0.88, gridAlpha: 0.12, main: true});
  drawCurve2D(g, ax, trainingLossCurve, {
    color: P.gold,
    st: 3.8,
    a: cA * 0.96,
    t: Math.max(0.18, lossT),
    glow: 12,
    main: true,
  });
  const curU = Math.max(0.18, lossT);
  drawGlowDot(g, ax.px(curU), ax.py(trainingLossCurve(curU)), 7.2, P.green, {a: cA, glow: 14});
  g.tex(`J(\\theta_t)`, 806, 152, 26, 'formula', {color: P.gold, a: cA * 0.95});
  safeText(g, 'Stable Convergence', 962, 118, 25, 'anchor', {color: P.white, a: cA * 0.95, weight: 700});
}

// ===========================================================================
// s08 (L08-s58) · depth_width_and_compute_budget (2902f)
// High-Dim Raw Inputs (250k Vocab / 256x256x3 RGB) -> Constant-Width BLAS Slabs -> Exact Param Ledger
// ===========================================================================
function depthWidthAndComputeBudget(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tMlp = on(b, 'mlp', 52);
  const wParams = on(b, 'focus', 52);
  const tBlas = on(b, 'blas', 54);
  const tRaw = on(b, 'rawInputs', 56);
  const tRep = on(b, 'repeat', 56);

  // --- LEFT RAW HIGH-DIM INPUT SOURCES (x: 92..340, y: 155..595) ---
  const rawA = Math.max(intro * 0.62, tRaw);
  // Top source: 250k Vocab
  g.gradRect([104, 158, 178, 178], P.cyan, P.blue, {
    dir: 'y',
    line: P.cyan,
    st: 2.2,
    a: rawA * 0.28,
    glow: 6 * tRaw,
    main: true,
  });
  g.rect([104, 158, 178, 178], P.cyan, 2.2, rawA * 0.92, true);
  for (let i = 0; i < 9; i++) {
    const bw = 34 + ((i * 37) % 108);
    g.data([122, 174 + i * 16, bw, 9], i === 3 ? P.gold : P.lightCyan, rawA * 0.82);
  }
  safeText(g, '250k Vocab', 193, 128, 23, 'anchor', {color: P.cyan, a: rawA * 0.96, weight: 700});
  g.tex(`\\mathbb{R}^{250\\mathrm{k}}`, 193, 366, 24, 'formula', {color: P.lightCyan, a: rawA * 0.92});

  // Bottom source: 256x256x3 RGB
  const rgbY = 442;
  g.rect([116, rgbY, 134, 134], P.coral, 2.2, rawA * 0.88, true, false, 5 * tRaw);
  g.rect([132, rgbY + 14, 134, 134], P.green, 2.2, rawA * 0.88, false, false, 5 * tRaw);
  g.rect([148, rgbY + 28, 134, 134], P.cyan, 2.2, rawA * 0.94, false, false, 6 * tRaw);
  safeText(g, '256x256x3 RGB', 198, 416, 22, 'anchor', {color: P.green, a: rawA * 0.96, weight: 700});
  g.tex(`196\\mathrm{k}\\text{ pixels}`, 198, 634, 22, 'formula', {color: P.gloss, a: rawA * 0.9});

  // --- COMPRESSION FUNNEL RIBBONS (x: 294..626) ---
  const funA = Math.max(intro * 0.52, tMlp, tRaw);
  g.poly(
    [
      [294, 166],
      [626, 278],
      [626, 392],
      [294, 332],
    ],
    {fill: P.cyan, fill2: P.blue, line: P.cyan, st: 1.6, a: funA * 0.85, fillAlpha: 0.22, glow: 6, main: true},
  );
  g.poly(
    [
      [294, 456],
      [626, 392],
      [626, 514],
      [294, 596],
    ],
    {fill: P.green, fill2: P.cyan, line: P.green, st: 1.6, a: funA * 0.85, fillAlpha: 0.22, glow: 6, main: true},
  );
  safeText(g, 'Dimension Funnel', 460, 214, 22, 'anchor', {color: P.lightCyan, a: funA * 0.94});
  g.tex(`d \\gg m_1`, 460, 396, 26, 'formula', {color: P.white, a: funA * 0.95});

  // --- CONSTANT-WIDTH BLAS MATRIX SLAB QUEUE (x: 642..1776, y: 268..524) ---
  const slabs: readonly {x: number; w: number; h: number; tex: string; dim: string; col: string}[] = [
    {x: 642, w: 146, h: 256, tex: 'W^{[1]}', dim: 'm_{1}', col: P.cyan},
    {x: 868, w: 146, h: 256, tex: 'W^{[2]}', dim: 'm_{2}', col: P.lightCyan},
    {x: 1094, w: 146, h: 256, tex: 'W^{[3]}', dim: 'm_{3}', col: P.lightCyan},
    {x: 1320, w: 146, h: 256, tex: 'W^{[r-1]}', dim: 'm_{r-1}', col: P.purple},
    {x: 1582, w: 138, h: 172, tex: 'W^{[r]}', dim: 'm_{r}', col: P.gold},
  ];
  const mlpA = Math.max(intro * 0.65, tMlp);

  for (let i = 0; i < slabs.length; i++) {
    const sl = slabs[i];
    const sa = Math.max(intro * 0.5, onAt(b, 558 + i * 70, 48));
    const cy = 396;
    const topY = cy - sl.h * 0.5;

    // Subtle 3D slab bevel on right edge
    g.poly(
      [
        [sl.x + sl.w, topY],
        [sl.x + sl.w + 18, topY - 14],
        [sl.x + sl.w + 18, topY + sl.h - 14],
        [sl.x + sl.w, topY + sl.h],
      ],
      {fill: sl.col, line: sl.col, st: 1.2, a: sa * 0.62, fillAlpha: 0.25},
    );
    g.gradRect([sl.x, topY, sl.w, sl.h], sl.col, P.bg, {
      dir: 'y',
      line: sl.col,
      st: 2.3,
      a: sa * 0.28,
      glow: 6 + 6 * tBlas,
      main: true,
    });
    g.rect([sl.x, topY, sl.w, sl.h], sl.col, 2.3, sa * 0.94, true, false, 6 * tBlas);

    // Internal BLAS tiled matrix gridlines illuminating at blas cue
    if (tBlas > 0.01) {
      for (let r = 1; r < 6; r++) {
        const gy = topY + (r / 6) * sl.h;
        g.line([sl.x + 4, gy, sl.x + sl.w - 4, gy], sl.col, 1.0, tBlas * 0.34);
      }
      for (let c = 1; c < 4; c++) {
        const gx = sl.x + (c / 4) * sl.w;
        g.line([gx, topY + 4, gx, topY + sl.h - 4], sl.col, 1.0, tBlas * 0.34);
      }
    }

    g.tex(sl.tex, sl.x + sl.w * 0.5, cy - 10, 29, 'formula', {color: P.white, a: sa});
    g.tex(sl.dim, sl.x + sl.w * 0.5, topY + sl.h + 30, 24, 'formula', {color: sl.col, a: sa * 0.94});

    // Connector arrows between slabs
    if (i < slabs.length - 1) {
      const next = slabs[i + 1];
      if (i === 3) {
        g.tex(`\\cdots`, (sl.x + sl.w + 18 + next.x) * 0.5, cy, 34, 'formula', {color: P.gloss, a: sa * 0.9});
      } else {
        g.line([sl.x + sl.w + 20, cy, next.x - 6, cy], P.gloss, 2.2, sa * 0.82, true);
      }
    }
  }

  // Uniform interior width bracket + repeating residual arches above slabs
  const repA = Math.max(tBlas * 0.55, tRep);
  if (repA > 0.01) {
    g.line([642, 198, 1466, 198], P.gold, 1.8, repA * 0.82);
    g.line([642, 198, 642, 214], P.gold, 1.8, repA * 0.82);
    g.line([1466, 198, 1466, 214], P.gold, 1.8, repA * 0.82);
    safeText(g, 'Constant Hidden Width · BLAS GEMM', 1054, 162, 24, 'anchor', {
      color: P.gold,
      a: repA * 0.96,
      weight: 700,
    });
    // Overhead residual skip arches across interior constant-width blocks
    for (let i = 0; i < 3; i++) {
      const a0 = slabs[i].x + slabs[i].w * 0.5;
      const a1 = slabs[i + 1].x + slabs[i + 1].w * 0.5;
      g.bezier([a0, 260], [a0 + 36, 214], [a1 - 36, 214], [a1, 260], P.gold, {
        st: 2.2,
        a: tRep * 0.88,
        t: tRep,
        arrow: true,
        glow: 8,
      });
    }
  }

  // --- BOTTOM EXACT PARAMETER BUDGET FORMULA (y = 758, single aligned g.tex) ---
  if (wParams > 0.005) {
    g.tex(`\\text{Params} = \\textcolor{${P.cyan}}{(d+1)m_{1}} + \\textcolor{${P.lightCyan}}{(m_{1}+1)m_{2}} + \\dots + \\textcolor{${P.gold}}{(m_{r-1}+1)m_{r}}`,
      960,
      758,
      32,
      'formula',
      {color: P.white, a: clamp(wParams * 2), write: wParams, glow: 6},
    );
  }
  safeText(g, 'Parameter Budget', 960, 822, 22, 'anchor', {color: P.gloss, a: Math.max(mlpA * 0.45, wParams) * 0.9});
}

// ===========================================================================
// s09 (L08-s59) · remaining_question_gradients (2676f)
// Callback to Act 2's Two Fundamental Questions -> Q1 Complete (Green) -> Q2 Golden Takeover
// ===========================================================================
function remainingQuestionGradients(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tQ1 = on(b, 'q1Done', 54);
  const tVocab = on(b, 'vocab', 56);
  const tHurdle = on(b, 'hurdle', 68);
  const wNabla = on(b, 'nabla', 52);
  const tConstel = ease(clamp((b.frame - cueFrame(b, 'nabla')) / 240)); // settles at f=2400!

  // Smooth layout shift when Question 2 expands heroically into center-right stage
  const q1X = mix(170, 96, tHurdle);
  const q1W = mix(640, 390, tHurdle);
  const q1Y = mix(156, 210, tHurdle);
  const q1H = mix(620, 510, tHurdle);

  const q2X = mix(1110, 566, tHurdle);
  const q2W = mix(640, 1254, tHurdle);
  const q2Y = mix(156, 118, tHurdle);
  const q2H = mix(620, 696, tHurdle);

  // Subtle vertical divider (fades down as Q2 takes over)
  g.line([960, 160, 960, 770], P.axis, 1.5, intro * mix(0.5, 0.0, tHurdle));

  // ==================== LEFT SANCTUARY: 1. ARCHITECTURE (COMPLETED IN EMERALD GREEN) ====================
  const q1A = intro * mix(0.95, 0.72, tHurdle);
  const q1Cx = q1X + q1W * 0.5;
  g.gradRect([q1X, q1Y, q1W, q1H], P.green, P.bg, {
    dir: 'y',
    line: P.green,
    st: mix(2.2, 3.0, tQ1),
    a: q1A * 0.18,
    glow: 10 * tQ1 * (1 - 0.5 * tHurdle),
    main: true,
  });
  g.rect([q1X, q1Y, q1W, q1H], P.green, mix(2.0, 2.8, tQ1), q1A * 0.92, true, false, 8 * tQ1 * (1 - 0.5 * tHurdle));

  safeText(g, '1. Architecture', q1Cx, q1Y + 52, 28, 'anchor', {
    color: P.green,
    a: q1A,
    weight: 700,
  });
  g.tex(`\\textcolor{${P.green}}{\\bar{h}_\\theta(x)}`, q1Cx, q1Y + 112, 34, 'formula', {color: P.green, a: q1A});

  // Animated green checkmark badge
  if (tQ1 > 0.01) {
    drawRing(g, q1Cx, q1Y + 196, 36, P.green, {st: 3.0, a: q1A * tQ1, glow: 10 * (1 - 0.5 * tHurdle)});
    drawCheckmark(g, q1Cx, q1Y + 196, 36, P.green, tQ1, q1A * tQ1, 10);
  }

  // Six completed architectural building-block badges inside Q1 sanctuary
  const vocabList = ['ReLU', 'MLP', 'GELU', 'Res', 'LN / RMS', 'Conv'];
  const vocA = Math.max(intro * 0.35, tVocab) * q1A;
  const cols = 2;
  for (let i = 0; i < vocabList.length; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const bw = (q1W - 72) * 0.5;
    const bx = q1X + 24 + c * (bw + 24);
    const by = q1Y + 254 + r * 64;
    const ia = Math.max(intro * 0.25, onAt(b, cueFrame(b, 'vocab') + i * 75, 42)) * q1A;
    g.rect([bx, by, bw, 48], P.green, 1.6, ia * 0.72);
    safeText(g, vocabList[i], bx + bw * 0.5, by + 24, 21, 'anchor', {color: P.white, a: ia * 0.92});
  }
  safeText(g, 'Answered', q1Cx, q1Y + q1H - 30, 22, 'anchor', {color: P.green, a: vocA * tQ1, weight: 700});

  // ==================== RIGHT SANCTUARY: 2. BACKPROPAGATION (GOLDEN HERO TAKEOVER) ====================
  const q2Cx = q2X + q2W * 0.5;
  const q2BorderCol = tHurdle > 0.1 ? P.gold : P.axis;
  const q2A = Math.max(intro * 0.45, tHurdle);
  g.gradRect([q2X, q2Y, q2W, q2H], P.gold, P.coral, {
    dir: 'y',
    line: P.gold,
    st: mix(1.6, 3.2, tHurdle),
    a: tHurdle * 0.14,
    glow: 14 * tHurdle,
    main: true,
  });
  g.rect([q2X, q2Y, q2W, q2H], q2BorderCol, mix(1.6, 3.2, tHurdle), q2A * 0.94, true, false, 12 * tHurdle);

  safeText(g, '2. Backpropagation', q2Cx, q2Y + 54, mix(28, 34, tHurdle), 'anchor', {
    color: P.gold,
    a: Math.max(intro * 0.62, tHurdle),
    weight: 700,
  });

  // Hero Gradient Formula (smooth phaseSwap from standby to full nabla_theta J^(i)(theta))
  if (wNabla > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\nabla_\\theta J^{(i)}(\\theta)} \\;\\in\\; \\mathbb{R}^{10^9}`, q2Cx, q2Y + 128, 38, 'formula', {
      color: P.white,
      a: clamp(wNabla * 2),
      write: wNabla,
      glow: 12,
    });
  } else {
    const [standbyA] = phaseSwap(onAt(b, cueFrame(b, 'nabla') - 38, 42));
    g.tex(`\\nabla_\\theta J^{(i)}(\\theta)`, q2Cx, q2Y + 128, 34, 'formula', {
      color: P.gold,
      a: Math.max(intro * 0.55, tHurdle) * standbyA,
    });
  }

  // Deep Nested Parameter Constellation inside Q2 sanctuary (60+ glowing buried weights!)
  const netX0 = q2X + 92;
  const netX1 = q2X + q2W - 92;
  const netY0 = q2Y + 216;
  const netY1 = q2Y + q2H - 108;

  // Sparse inter-layer edges
  for (const n1 of NESTED_PARAM_NODES) {
    if (n1.layer >= 5) continue;
    const x1 = mix(netX0, netX1, n1.u);
    const y1 = mix(netY0, netY1, n1.v);
    for (const n2 of NESTED_PARAM_NODES) {
      if (n2.layer !== n1.layer + 1) continue;
      if (Math.abs(n1.v - n2.v) > 0.34) continue;
      const x2 = mix(netX0, netX1, n2.u);
      const y2 = mix(netY0, netY1, n2.v);
      g.line([x1, y1, x2, y2], P.cyan, 1.1, q2A * mix(0.22, 0.36, tConstel));
    }
  }
  // Luminous buried parameter weight nodes lighting up in golden-coral waves
  for (const n of NESTED_PARAM_NODES) {
    const nx = mix(netX0, netX1, n.u);
    const ny = mix(netY0, netY1, n.v);
    const lit = ease(clamp((tConstel - n.delay) / 0.25));
    const [dimA, goldA] = crossfade(lit);
    if (dimA > 0.01) {
      g.dot(nx, ny, 5.0, P.lightCyan, q2A * dimA * 0.72, false, 4);
    }
    if (goldA > 0.01) {
      drawGlowDot(g, nx, ny, 6.8, n.layer % 2 === 0 ? P.gold : P.coral, {
        a: q2A * goldA * 0.96,
        glow: 12,
      });
    }
  }

  // Nested composition formula at bottom of Q2 sanctuary
  if (tHurdle > 0.05) {
    g.tex(`f_r \\circ f_{r-1} \\circ \\dots \\circ f_1(x)`, q2Cx, q2Y + q2H - 44, 26, 'formula', {
      color: P.lightCyan,
      a: tHurdle * 0.94,
    });
  }
}

// ===========================================================================
// s10 (L08-s60) · bridge_to_backpropagation (2799f + 90f holdFrames = 2889f)
// Crystalline Differentiable Circuit DAG (Size S): Cyan Forward Wave -> Golden Reverse O(S) Wave
// ===========================================================================
function bridgeToBackpropagation(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tNaive = on(b, 'naive', 48);
  const tSwap = on(b, 'nextLec', 56);
  const [naiveA, ch74A] = phaseSwap(tSwap);
  const tBack = on(b, 'backprop', 52);
  const tCirc = on(b, 'circuit', 56);
  const tRev = on(b, 'reverseWave', 56);

  // Bounded forward wave [1800..2230] and reverse wave [2262..2670] -> 100% frozen from 2690..2888!
  const fwdWave = ease(clamp((b.frame - 1800) / 430));
  const revWave = ease(clamp((b.frame - 2262) / 408));
  const wTheorem = onAt(b, 2500, 52); // finishes at 2552 (< stableFrame 2730!)

  // --- TOP HEADER SLOT (phaseSwap: Naive O(P*S) -> Ch. 7.4 Backpropagation) ---
  if (naiveA > 0.01) {
    g.tex(
      `\\text{Naive Finite / Single-Weight Passes:} \\quad \\textcolor{${P.coral}}{O(P \\cdot S)}`,
      960,
      116,
      30,
      'formula',
      {color: P.white, a: intro * Math.max(0.65, tNaive) * naiveA, glow: 6},
    );
  }
  if (ch74A > 0.01) {
    g.tex(
      `\\text{Chapter 7.4:} \\;\\; \\textcolor{${P.gold}}{\\text{Backpropagation}} \\;\\; (\\text{Reverse-Mode AutoDiff})`,
      960,
      116,
      31,
      'formula',
      {color: P.white, a: ch74A * 0.96, glow: 8 * tBack},
    );
  }

  // --- CRYSTALLINE DIFFERENTIABLE CIRCUIT DAG (x: 200..1720, y: 200..660) ---
  const dagA = Math.max(intro * 0.72, tCirc);

  // 1. Edges: base ice-cyan wire + forward cyan illumination + reverse golden wave
  for (const [uIdx, vIdx] of CIRCUIT_EDGES) {
    const u = CIRCUIT_NODES[uIdx];
    const v = CIRCUIT_NODES[vIdx];
    const rU = u.isLoss || u.id === 'log' ? 40 : 34;
    const rV = v.isLoss || v.id === 'log' ? 40 : 34;
    const sameCol = u.col === v.col;
    let p0: Point;
    let p1: Point;
    let c1: Point;
    let c2: Point;
    if (sameCol) {
      const dir = v.y > u.y ? 1 : -1;
      p0 = [u.x, u.y + dir * rU];
      p1 = [v.x, v.y - dir * rV];
      const midY = (p0[1] + p1[1]) * 0.5;
      c1 = [p0[0], midY];
      c2 = [p1[0], midY];
    } else {
      p0 = [u.x + rU, u.y];
      p1 = [v.x - rV, v.y];
      const midX = (p0[0] + p1[0]) * 0.5;
      c1 = [midX, p0[1]];
      c2 = [midX, p1[1]];
    }

    // Base crystalline DAG wire
    g.bezier(p0, c1, c2, p1, P.axis, {st: 2.0, a: dagA * 0.62, main: true});

    // Naive phase: faint coral repetitive pass highlight along top input edge
    if (naiveA > 0.01 && uIdx <= 3) {
      g.bezier(p0, c1, c2, p1, P.coral, {
        st: 2.4,
        a: naiveA * tNaive * 0.55,
        dashed: true,
        glow: 6,
      });
    }

    // Forward cyan wave lighting edges left -> right by column depth [0..4]
    const eFwd = ease(clamp((fwdWave * 5.4) - u.col));
    if (eFwd > 0.01) {
      g.bezier(p0, c1, c2, p1, P.cyan, {
        st: 3.2,
        a: dagA * eFwd * 0.9,
        t: eFwd,
        arrow: true,
        glow: 10,
      });
    }

    // Reverse golden wave sweeping right -> left along exact same edges!
    const revCol = 4 - u.col; // col 4 -> 0
    const eRev = ease(clamp((revWave * 5.4) - revCol));
    if (eRev > 0.01) {
      // Slightly offset orthogonally by +6px so both cyan forward & gold reverse read cleanly
      const ox = sameCol ? 6 : 0;
      const oy = sameCol ? 0 : 6;
      g.bezier(
        [p1[0] + ox, p1[1] + oy],
        [c2[0] + ox, c2[1] + oy],
        [c1[0] + ox, c1[1] + oy],
        [p0[0] + ox, p0[1] + oy],
        P.gold,
        {st: 3.4, a: dagA * eRev * 0.96, t: eRev, arrow: true, glow: 12},
      );
    }
  }

  // 2. Nodes: Inputs/Parameters, Elementary Gates (+, x, ReLU, exp, -log), Scalar Loss L
  for (const nd of CIRCUIT_NODES) {
    const rad = nd.isLoss || nd.id === 'log' ? 40 : 34;
    const nFwd = ease(clamp((fwdWave * 5.8) - nd.col));
    const nRev = ease(clamp((revWave * 5.8) - (5 - nd.col)));

    // Dark velvet node interior disk so wires never cut through text
    g.dot(nd.x, nd.y, rad - 2, P.bg, dagA, false, 0);

    // Base ring
    const baseCol = nd.isLoss ? P.coral : nd.isParam ? P.lightCyan : P.cyan;
    drawRing(g, nd.x, nd.y, rad, baseCol, {
      st: 2.6,
      a: dagA * 0.88,
      glow: 6 + 8 * nFwd,
      main: true,
    });

    // Reverse golden gradient halo lighting up as reverse wave hits node
    if (nRev > 0.01) {
      drawRing(g, nd.x, nd.y, rad + 6, P.gold, {
        st: 3.2,
        a: dagA * nRev * 0.96,
        glow: 14,
      });
    }

    // Node operator symbol
    const texSz = nd.id === 'log' ? 23 : nd.tex.length > 5 ? 21 : 28;
    g.tex(nd.tex, nd.x, nd.y, texSz, 'formula', {
      color: nRev > 0.5 && nd.isParam ? P.gold : P.white,
      a: dagA * 0.96,
    });

    // Simultaneous golden gradient readouts beside every parameter node on far left!
    if (nd.isParam && nd.gradTex && nRev > 0.05) {
      g.tex(`\\textcolor{${P.gold}}{${nd.gradTex}}`, nd.x - 52, nd.y, 22, 'formula', {
        color: P.gold,
        a: nRev * 0.96,
        align: 'right',
        glow: 8,
      });
    }
  }

  // Circuit Size S brace below DAG (y = 708)
  const braceA = Math.max(intro * 0.45, tCirc);
  g.line([480, 700, 1480, 700], P.axis, 1.6, braceA * 0.72);
  g.line([480, 688, 480, 700], P.axis, 1.6, braceA * 0.72);
  g.line([1480, 688, 1480, 700], P.axis, 1.6, braceA * 0.72);
  g.tex(`\\text{Differentiable Circuit of Size } \\textcolor{${P.lightCyan}}{S}`, 980, 730, 25, 'formula', {
    color: P.gloss,
    a: braceA * 0.94,
  });

  // Final Settled Theorem Stamp (y = 816, settled completely before holdFrames!)
  if (wTheorem > 0.005) {
    g.tex(
      `\\text{Forward: } \\textcolor{${P.cyan}}{O(S)} \\qquad\\Longleftrightarrow\\qquad \\text{All Gradients } \\nabla_\\theta L\\text{: } \\textcolor{${P.gold}}{O(S)}`,
      960,
      816,
      30,
      'formula',
      {color: P.white, a: clamp(wTheorem * 2), write: wTheorem, glow: 8 * tRev},
    );
  }
}

// ===========================================================================
// Scene Dispatch Table (Act 6 · s51-s60)
// ===========================================================================
const scenes: Record<string, Draw> = {
  end_to_end_pipeline_assembly: endToEndPipelineAssembly,
  feature_learning_vs_handcrafted: featureLearningVsHandcrafted,
  anatomy_of_modern_block: anatomyOfModernBlock,
  inductive_bias_matrix_spectrum: inductiveBiasMatrixSpectrum,
  layernorm_scale_invariance_proof: layernormScaleInvarianceProof,
  gradient_scale_subtlety_recap: gradientScaleSubtletyRecap,
  high_dim_landscape_recap: highDimLandscapeRecap,
  depth_width_and_compute_budget: depthWidthAndComputeBudget,
  remaining_question_gradients: remainingQuestionGradients,
  bridge_to_backpropagation: bridgeToBackpropagation,
};

export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
