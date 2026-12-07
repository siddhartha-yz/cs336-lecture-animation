// Act 2 · Scenes 5–9 (Refined 3Blue1Brown Cinema):
// 5. Effort-Conditioned Sampling & Exponential Weight (Eq 25–26)
// 6. Length-Only Fragmentation Trap
// 7. Joint Reasoning-Token & Turn Penalty — Dual-Tone 3D Cost Surface (Eq 27)
// 8. Heavy-Tail Quantile Shift (Eq 28–29)
// 9. Strict Positive–Negative Ordering Preservation (Eq 30–31)
import {makeCam3D, drawAxes3D, drawCurve3D, drawGrid3D, drawSurface3D, type Vec3} from '../../cinema3d';
import {
  P, along, axes2D, check, cite, clamp, col, dimTo, ease, fall, focalDot, glideBox, gradBox, hash,
  hBrace, ink, mix, projHairlines, ramp, surround, tex, texW, trace, vBrace,
  type Bounds, type Draw, type Ink, type XY,
} from './kit';

// ── Scene 5: Effort-Conditioned Sampling & Exponential Weight (Eq 25–26) ────
const EFFORTS: readonly {
  name: string;
  zh: string;
  b: number;
  depth: number;
  color: Ink;
  color2: Ink;
  beat: number;
}[] = [
  {name: 'low', zh: '低', b: 0, depth: 0.24, color: P.coral, color2: P.orange, beat: 720},
  {name: 'medium', zh: '中', b: 1, depth: 0.42, color: P.orange, color2: P.gold, beat: 768},
  {name: 'high', zh: '高', b: 2, depth: 0.62, color: P.gold, color2: P.orange, beat: 804},
  {name: 'xhigh', zh: '超高', b: 3, depth: 0.80, color: P.lightCyan, color2: P.blue, beat: 834},
  {name: 'max', zh: '最大', b: 4, depth: 0.96, color: P.green, color2: P.cyan, beat: 912},
];

export const effortConditionedSampling: Draw = (g, b) => {
  const f = b.frame;
  const base = b.intro(0.42);
  g.camera(mix(1, 1.01, ramp(f, 720, 1200)), 0, 0, [960, 450]);

  // Beat timings (stableFrames = [1031, 1865] — ZERO half-written tex on either!)
  const railOn = ramp(f, 540, 44);
  const eq25W = ramp(f, 1052, 46); // starts AFTER 1031, finishes at 1098!
  const subOn = ramp(f, 1320, 44); // effort-conditioned subgroup@1326
  const eq26W = ramp(f, 1536, 48); // Equation 26@1536, finishes at 1584 (far before 1865!)
  const curveT = ramp(f, 1660, 96); // exponentially decaying@1680
  const glideT = ramp(f, 1896, 210); // tight low@1896 -> relaxing max@2124

  const leftDim = dimTo(1 - ramp(f, 1540, 44) * 0.72, 0.24);
  const rightDim = dimTo(ramp(f, 1520, 44), 0.24);

  // ── Left: 5 Matte Effort Notches & Grouped Trajectory Bars (Eq 25) ──
  const eq25 = `y_{b,j} \\sim \\pi_{\\mathrm{roll}}(\\cdot \\mid x,\\, ${col(P.gold, 'b')})`;
  tex(g, eq25, 576, 118, 32, {a: clamp(eq25W) * leftDim, write: eq25W});
  const bSpot = ramp(f, 1110, 28) * fall(f, 1500, 32);
  if (bSpot > 0.01) {
    const w25 = texW(eq25, 32);
    surround(g, [576 + w25 * 0.5 - 38, 118 - 22, 34, 44], P.yellow, bSpot * leftDim, 1.5);
  }

  // 5-notch horizontal effort rail (y = 242)
  const rX0 = 214, rX1 = 938, rY = 242;
  g.line([rX0, rY, rX1, rY], P.axis, 2.0, base * leftDim * 0.85, false, true);
  const railProg = ramp(f, 700, 230);
  g.line([rX0, rY, mix(rX0, rX1, railProg), rY], P.gold, 2.8, Math.max(base * 0.25, railOn) * leftDim, false, true);

  // Shared baseline for the 5 subgroups of 4 matte trajectory bars
  const baseLineY = 730;
  const maxBarH = 310;
  g.line([144, baseLineY, 1008, baseLineY], P.white, 1.6, base * leftDim * 0.85, false, true);

  EFFORTS.forEach((lv, i) => {
    const nx = mix(rX0, rX1, i / 4);
    const lit = ramp(f, lv.beat, 30);
    const nodeA = Math.max(base * 0.38, lit) * leftDim;

    // Crisp notch tick + matte dot
    g.line([nx, rY - 9, nx, rY + 9], lv.color, 2.0, nodeA);
    g.dot(nx, rY, mix(7, 10, lit), lv.color, nodeA, true);
    g.dot(nx, rY, 3.2, P.white, nodeA);
    ink(g, lv.name, nx, rY - 28, 20, nodeA, lv.color, 'center', 'anchor', 700);
    ink(g, lv.zh, nx, rY + 26, 20, nodeA * 0.78, P.gloss);

    // Subtle vertical connector from notch down to its subgroup bars
    g.line([nx, rY + 46, nx, 392], lv.color, 1.1, nodeA * 0.38, false, false, true);

    // 4 matte trajectory bars inside subgroup G_{x,b}
    const gW = 132;
    const gx0 = nx - gW * 0.5;
    const barGap = 5;
    const barW = (gW - barGap * 3) / 4;
    let avgH = 0;

    for (let j = 0; j < 4; j++) {
      const jitter = 0.78 + 0.42 * hash(i * 11 + j, 2);
      const bh = clamp(lv.depth * jitter) * maxBarH * Math.max(0.28, lit);
      avgH += bh * 0.25;
      const bx = gx0 + j * (barW + barGap);
      gradBox(g, [bx, baseLineY - bh, barW, bh], lv.color, lv.color2, nodeA * 0.92, {
        dir: 'y',
        fillAlpha: 0.88,
        line: P.white,
        st: 1.1,
        main: true,
      });
    }

    // Intra-subgroup relative mean line
    if (subOn > 0.01) {
      const my = baseLineY - avgH;
      g.line([gx0 - 4, my, gx0 + gW + 4, my], P.white, 1.8, subOn * leftDim * 0.92, false, false, true);
    }

    // Crisp Manim under-brace + G_{x,b}
    hBrace(g, gx0, gx0 + gW, baseLineY + 10, 1, lv.color, Math.max(base * 0.35, subOn) * leftDim * 0.85, 10, 1.3);
    tex(g, `\\mathcal{G}_{x,${lv.b}}`, nx, baseLineY + 44, 21, {
      a: Math.max(base * 0.35, subOn) * leftDim,
      color: lv.color,
    });
  });

  ink(g, 'Intra-Subgroup Relative Advantages', 576, 818, 21, Math.max(base * 0.25, subOn) * leftDim, P.gloss);

  // ── Right: Exponential Decay Curve k(b) (Eq 26) Floating Directly on Black ──
  const eq26 = `${col(P.cyan, 'k(b)')} = k_{0} \\exp\\!\\left(-\\frac{${col(P.gold, 'b')} - b_{\\min}}{\\tau}\\right)`;
  tex(g, eq26, 1444, 118, 32, {a: clamp(eq26W) * rightDim, write: eq26W});
  const kSpot = ramp(f, 1600, 30) * fall(f, 2140, 36);
  if (kSpot > 0.01) {
    const w26 = texW(eq26, 32);
    const wK = texW('k(b)', 32);
    surround(g, [1444 - w26 * 0.5 - 6, 118 - 22, wK + 12, 44], P.yellow, kSpot * rightDim, 1.5);
  }

  const ox = 1166, oy = 730, pw = 584, ph = 420;
  axes2D(g, ox, oy, pw, ph, base * rightDim, {gridY: 4, gridAlpha: 0.26});
  tex(g, col(P.cyan, 'k(b)'), ox + 36, oy - ph - 16, 23, {a: base * rightDim});
  ink(g, 'Effort b', ox + pw - 10, oy + 48, 20, base * rightDim, P.gloss, 'right');

  const kPts: XY[] = Array.from({length: 61}, (_, i) => {
    const u = i / 60;
    return [ox + pw * u, oy - ph * 0.92 * Math.exp(-u * 1.98)] as XY;
  });

  const cTrace = Math.max(base * 0.35, curveT);
  const traced = trace(kPts, cTrace);
  if (traced.length >= 2) {
    const endK = traced[traced.length - 1];
    g.poly([[ox, oy], ...traced, [endK[0], oy]], {
      fill: P.lightCyan,
      fill2: P.blue,
      a: base * rightDim,
      fillAlpha: 0.14,
      st: 0,
      main: false,
    });
    g.path(traced, P.cyan, 3.4, base * rightDim, true);
  }

  // 5 effort points sitting on the exponential decay curve
  EFFORTS.forEach((lv, i) => {
    const u = i / 4;
    const px = ox + pw * u;
    const py = oy - ph * 0.92 * Math.exp(-u * 1.98);
    const dotA = Math.max(base * 0.35, ramp(f, 1680 + i * 26, 28)) * rightDim;
    g.line([px, oy, px, py], lv.color, 1.2, dotA * 0.45, false, false, true);
    g.dot(px, py, 7.5, lv.color, dotA, true);
    g.dot(px, py, 3, P.white, dotA);
    ink(g, lv.name, px, oy + 24, 20, dotA, lv.color);
  });

  // Living spotlight bead gliding from low -> max along k(b) with focal glow = 7
  if (glideT > 0.01) {
    const [gx, gy] = along(kPts, glideT);
    projHairlines(g, gx, gy, ox, oy, P.yellow, glideT * rightDim * 0.45);
    g.dot(gx, gy, 13, P.yellow, glideT * rightDim * 0.92, false, 7);
    g.dot(gx, gy, 9.5, P.bg, glideT * rightDim);
    g.dot(gx, gy, 5.5, P.white, glideT * rightDim);
    ink(g, 'Tight Compression', ox + 174, oy - ph * 0.88, 20, glideT * rightDim, P.coral, 'center', 'anchor', 700);
    ink(g, 'Relaxed Budget', ox + pw - 118, oy - ph * 0.28, 20, glideT * rightDim, P.green, 'center', 'anchor', 700);
  }

  cite(g, 'Eq 25–26, Effort-Conditioned RL', base);
};

// ── Scene 6: The Length-Only Fragmentation Trap ─────────────────────────────
export const lengthOnlyFragmentationTrap: Draw = (g, b) => {
  const f = b.frame;
  const base = b.intro(0.42);
  g.camera(mix(1, 1.01, ramp(f, 740, 1000)), 0, 0, [960, 450]);

  // Beat timings (stableFrames = [896, 1636])
  const topOn = ramp(f, 120, 40);
  const botOn = ramp(f, 444, 42); // length-only@444
  const squeeze = ramp(f, 744, 136); // shortens@744 -> penalty@918 (done at 880, before 896!)
  const explode = ramp(f, 1010, 230); // splitting@1020 -> turns@1254
  const latOn = ramp(f, 1326, 44); // latency@1326
  const xferOn = ramp(f, 1680, 42); // transfer@1704

  const X0 = 192;
  const FINISH_X = 1094;
  const RAIL_X1 = 1742;

  // Vertical dashed Finish Line linking both rows cleanly
  g.line([FINISH_X, 178, FINISH_X, 668], P.green, 1.8, Math.max(base * 0.4, topOn) * 0.85, false, true, true);
  ink(g, 'Solved', FINISH_X, 152, 22, Math.max(base * 0.45, topOn), P.green, 'center', 'anchor', 700);

  // ── Top Row: 3 Deep Matte Cyan Thought-and-Tool Blocks (y = 228..320; track cleanly below at y = 328) ──
  const topDim = dimTo(1 - explode * 0.45, 0.55);
  const ty = 228, th = 92;
  ink(g, 'Unconstrained', X0, ty - 28, 23, base * topDim, P.cyan, 'left', 'anchor', 700);
  ink(g, '3 Deep Turns (连贯深思)', X0 + 178, ty - 28, 20, base * topDim * 0.85, P.gloss, 'left');
  g.line([X0, ty + th + 8, RAIL_X1, ty + th + 8], P.axis, 1.3, base * topDim * 0.48, false, true);

  const deepW = 242, toolW = 40, gap = 14;
  for (let i = 0; i < 3; i++) {
    const tA = Math.max(base * 0.5, ramp(f, 140 + i * 36, 36)) * topDim;
    const bx = X0 + i * (deepW + toolW + gap * 2);
    gradBox(g, [bx, ty, deepW, th], P.blue, P.lightCyan, tA, {
      dir: 'x',
      fillAlpha: 0.88,
      line: P.white,
      st: 1.3,
      main: true,
    });
    ink(g, `Think ${i + 1}`, bx + deepW * 0.5, ty + th * 0.5, 21, tA, P.bg, 'center', 'anchor', 700);

    const toolX = bx + deepW + gap;
    gradBox(g, [toolX, ty + 14, toolW, th - 28], P.green, P.cyan, tA, {
      dir: 'y',
      fillAlpha: 0.90,
      line: P.white,
      st: 1.1,
      main: true,
    });
    ink(g, 'T', toolX + toolW * 0.5, ty + th * 0.5, 20, tA, P.bg, 'center', 'anchor', 700);
  }
  g.dot(FINISH_X + 34, ty + th * 0.5, 20, P.green, Math.max(base * 0.3, topOn) * topDim * 0.24, false, 5);
  check(g, FINISH_X + 34, ty + th * 0.5, 22, P.green, Math.max(base * 0.5, topOn) * topDim);

  // ── Bottom Row: Compressed Thoughts Bursting into 12 Frantic Coral->Orange Turns (y = 516..608) ──
  const by = 516, bh = 92;
  const botA = Math.max(base * 0.45, botOn);
  ink(g, 'Length-Only Penalty', X0, by - 28, 23, botA, P.coral, 'left', 'anchor', 700);
  ink(g, '12 Fragmented Turns (碎片试错)', X0 + 244, by - 28, 20, Math.max(botA * 0.4, explode), P.gloss, 'left');
  g.line([X0, by + bh + 8, RAIL_X1, by + bh + 8], P.axis, 1.3, botA * 0.48, false, true);

  // First 3 blocks smoothly compress from 242px -> 76px and cross-fade blue->lightCyan into coral->orange!
  const fragThoughtW = 76;
  const fragToolW = 34;
  const fragStep = fragThoughtW + fragToolW + 18; // 128px per turn -> 12 turns = 1536px (X0=192..1728!)

  for (let i = 0; i < 3; i++) {
    const startX = X0 + i * (deepW + toolW + gap * 2);
    const endX = X0 + i * fragStep;
    const x = mix(startX, endX, squeeze);
    const w = mix(deepW, fragThoughtW, squeeze);

    // Smooth dual-layer alpha cross-fade (ZERO threshold color switch!)
    if (1 - squeeze > 0.01) {
      gradBox(g, [x, by, w, bh], P.blue, P.lightCyan, botA * (1 - squeeze), {
        dir: 'x',
        fillAlpha: 0.86,
        line: P.white,
        st: 1.2,
        main: true,
      });
    }
    if (squeeze > 0.01) {
      gradBox(g, [x, by, w, bh], P.coral, P.orange, botA * squeeze, {
        dir: 'x',
        fillAlpha: 0.88,
        line: P.white,
        st: 1.2,
        main: true,
      });
    }
    ink(g, `${i + 1}`, x + w * 0.5, by + bh * 0.5, 20, botA, P.bg, 'center', 'anchor', 700);

    const tx = x + w + mix(gap, 8, squeeze);
    const tw = mix(toolW, fragToolW, squeeze);
    if (1 - squeeze > 0.01) {
      gradBox(g, [tx, by + 14, tw, bh - 28], P.green, P.cyan, botA * (1 - squeeze), {
        dir: 'y',
        fillAlpha: 0.88,
        line: P.white,
        st: 1.1,
        main: true,
      });
    }
    if (squeeze > 0.01) {
      gradBox(g, [tx, by + 14, tw, bh - 28], P.gold, P.orange, botA * squeeze, {
        dir: 'y',
        fillAlpha: 0.90,
        line: P.white,
        st: 1.1,
        main: true,
      });
    }
  }

  // Compression cue while squeezing (f = 744..1020)
  const sqCue = ramp(f, 750, 30) * fall(f, 990, 32);
  if (sqCue > 0.01) {
    ink(g, 'Shortened Thoughts', 580, by - 64, 21, sqCue, P.gold, 'center', 'anchor', 700);
  }

  // Turns 4..12 burst outward sequentially past the Finish Line!
  let frontierX = X0 + 3 * fragStep;
  for (let i = 3; i < 12; i++) {
    const tPop = clamp((explode - (i - 3) * 0.085) / 0.22);
    if (tPop <= 0.01) continue;
    const x = X0 + i * fragStep;
    const jitterY = Math.sin(f * 0.14 + i * 1.1) * 3 * (1 - tPop * 0.5);
    const w = fragThoughtW * tPop;
    gradBox(g, [x, by + jitterY, w, bh], P.coral, P.orange, tPop * 0.90, {
      dir: 'x',
      fillAlpha: 0.88,
      line: P.white,
      st: 1.1,
      main: true,
    });
    if (tPop > 0.55) {
      ink(g, `${i + 1}`, x + w * 0.5, by + bh * 0.5 + jitterY, 20, tPop, P.bg, 'center', 'anchor', 700);
    }
    const tx = x + fragThoughtW + 8;
    gradBox(g, [tx, by + 14 + jitterY, fragToolW * tPop, bh - 28], P.gold, P.orange, tPop * 0.92, {
      dir: 'y',
      fillAlpha: 0.90,
      line: P.white,
      st: 1.1,
      main: true,
    });
    frontierX = tx + fragToolW * tPop;
  }
  if (explode > 0.02) {
    focalDot(g, Math.min(RAIL_X1, frontierX + 6), by + bh + 8, 5.5, P.coral, explode, {glow: 6, main: false});
  }

  // Manim horizontal brace highlighting the massive overshoot past the Finish Line
  if (latOn > 0.01) {
    hBrace(g, FINISH_X, 1720, by + bh + 22, 1, P.coral, latOn, 14, 1.8);
    ink(g, '+9 Retry Turns (Higher Latency & Overhead)', (FINISH_X + 1720) * 0.5, by + bh + 64, 21, latOn, P.coral, 'center', 'anchor', 700);
  }
  if (xferOn > 0.01) {
    ink(g, 'Fragmented Habits Transfer Poorly Across Harnesses', 960, 796, 22, xferOn, P.gold);
  }
};

// ── Scene 7: Joint Reasoning-Token & Turn Penalty (Eq 27 · Matte 3D Surface) ──
export const jointTurnPenalty: Draw = (g, b) => {
  const f = b.frame;
  const base = b.intro(0.42);
  g.camera(mix(1, 1.01, ramp(f, 500, 1200)), 0, 0, [960, 460]);

  // Beat timings (stableFrames = [943, 1736] — ZERO half-written tex!)
  const eq27W = ramp(f, 220, 52); // done at f = 272 (far before 943!)
  const boxEnv27 = ramp(f, 680, 32) * fall(f, 1060, 32);
  const boxGlide27 = ramp(f, 848, 30); // smooth Manim SurroundingRectangle glide token -> turn term
  const capOn = ramp(f, 520, 42);
  const flowT = ramp(f, 1240, 520); // Penalizing both@1206 -> cleaner interactions@1974

  // ── Centered Floating Hero LaTeX Eq 27 (y = 108, ZERO cards/headers!) ──
  const p0 = `r_{b,j}^{\\mathrm{eff}} = -\\min\\!\\left\\{`;
  const pCap = `C_{\\max}`;
  const pLen = `\\frac{\\ell_{b,j}}{L_{\\mathrm{norm}}}`;
  const pPlus = ` + `;
  const pTurn = `\\gamma\\,\\frac{n_{b,j}}{N_{\\mathrm{norm}}}`;
  const eq27 =
    `${p0}${col(P.coral, pCap)},\\; ${col(P.purple, 'k(b)')}\\!\\left(` +
    `${col(P.cyan, pLen)} + ${col(P.gold, pTurn)}\\right)\\right\\}`;

  const eq27Size = 36;
  const eq27Y = 108;
  tex(g, eq27, 960, eq27Y, eq27Size, {a: clamp(eq27W), write: eq27W});

  // Gliding 1.5px yellow SurroundingRectangle tracking token term -> turn term
  const wFull = texW(eq27, eq27Size);
  const left27 = 960 - wFull * 0.5;
  const wLead = texW(`r_{b,j}^{\\mathrm{eff}} = -\\min\\{C_{\\max},\\; k(b)(`, eq27Size);
  const wLen = texW(pLen, eq27Size);
  const wPlus = texW(pPlus, eq27Size);
  const wTurn = texW(pTurn, eq27Size);

  const lenBox: Bounds = [left27 + wLead - 8, eq27Y - 42, wLen + 16, 84];
  const turnBox: Bounds = [left27 + wLead + wLen + wPlus - 8, eq27Y - 42, wTurn + 16, 84];
  if (boxEnv27 > 0.01) {
    surround(g, glideBox(lenBox, turnBox, boxGlide27), P.yellow, boxEnv27, 1.5);
  }

  // ── Left: ONE Crisp Matte 3D Capped Cost Surface via cinema3d.ts ──
  // Pure matte facets + crisp thin wireframe, ZERO neon glow!
  const yaw = -0.66 + 0.12 * Math.sin(f * 0.006);
  const cam = makeCam3D({
    yaw,
    pitch: 0.44,
    dist: 5.6,
    cx: 618,
    cy: 516,
    scale: 940,
    target: [0, 0, 0.44],
  });

  drawGrid3D(g, cam, {
    xRange: [-1.35, 1.35],
    yRange: [-1.35, 1.35],
    z: 0,
    stepX: 0.45,
    stepY: 0.45,
    color: P.axis,
    borderColor: P.blue,
    a: 0.28 * base,
    borderAlpha: 0.60 * base,
    st: 1.0,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [-1.35, 1.35],
    yRange: [-1.35, 1.35],
    zRange: [0, 1.18],
    origin: [-1.35, 1.35, 0],
    ticks: 4,
    color: P.white,
    a: 0.88 * base,
    st: 1.9,
    main: true,
  });

  // Capped joint cost surface: z = min(0.92, 0.78 * l_norm + 0.86 * n_norm)
  const CAP = 0.92;
  const costFn = (u: number, v: number) => {
    const un = (u + 1.35) / 2.7;
    const vn = (v + 1.35) / 2.7;
    return Math.min(CAP, 0.78 * un + 0.86 * vn);
  };

  // Rich dual-tone luminous gradient facets (P.cyan -> P.gold) with crisp thin wireframe
  drawSurface3D(g, cam, costFn, [-1.35, 1.35], [-1.35, 1.35], {
    nu: 16,
    nv: 16,
    color: P.cyan,
    color2: P.gold,
    wireColor: P.white,
    wireSt: 0.65,
    shadeStrength: 0.56,
    a: 0.76 * base,
    yMaxScreen: 848,
    opacityFn: (_u, _v, z, shade) => base * shade * (z >= CAP - 0.015 ? 0.56 : 0.78),
    main: true,
  });

  // Crisp coral ridge marking the cap ceiling C_max (glow = 0!)
  const ridgePts: Vec3[] = [];
  for (let i = 0; i <= 24; i++) {
    const un = i / 24;
    const vn = (CAP - 0.78 * un) / 0.86;
    if (vn >= 0 && vn <= 1) {
      ridgePts.push([-1.35 + un * 2.7, -1.35 + vn * 2.7, CAP + 0.018]);
    }
  }
  if (ridgePts.length >= 2) {
    drawCurve3D(g, cam, ridgePts, P.coral, {st: 2.8, a: Math.max(base * 0.4, capOn), main: true});
    const midRidge = cam.project(ridgePts[Math.floor(ridgePts.length * 0.5)]);
    if (midRidge.visible) {
      tex(g, col(P.coral, 'C_{\\max}'), midRidge.x + 36, midRidge.y - 24, 24, {a: Math.max(base * 0.4, capOn)});
    }
  }

  // Smooth continuous emerald descent path rolling toward complete thinking per turn!
  const traj2D: XY[] = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const u = mix(0.24, -0.56, t);
    const v = mix(1.16, -0.92, ease(t));
    const pr = cam.project([u, v, costFn(u, v) + 0.032]);
    if (pr.visible) traj2D.push([pr.x, pr.y]);
  }
  const pathA = Math.max(base * 0.35, ramp(f, 1200, 44));
  if (traj2D.length >= 2) {
    const part = trace(traj2D, Math.max(0.08, flowT));
    if (part.length >= 2) {
      g.path(part, P.green, 3.8, pathA, true);
    }
    const [bx, by] = along(traj2D, Math.max(0.08, flowT));
    focalDot(g, bx, by, 9, P.green, pathA, {glow: 7, main: true});

    // Direct clean endpoint annotation floating quietly below the 3D surface
    ink(g, 'Complete Thinking per Turn', 618, 834, 21, ramp(f, 1580, 44), P.green, 'center', 'anchor', 700);
  }

  // 3D Axis LaTeX labels (Z-axis rises cleanly on outer-left corner in pure open sky)
  const pxEnd = cam.project([1.48, -1.35, 0]);
  const pyEnd = cam.project([-1.35, 1.48, 0]);
  const pzEnd = cam.project([-1.35, 1.35, 1.28]);
  if (pxEnd.visible) tex(g, col(P.cyan, '\\ell_{b,j}'), pxEnd.x + 14, Math.min(830, pxEnd.y + 8), 25, {a: base});
  if (pyEnd.visible) tex(g, col(P.gold, 'n_{b,j}'), pyEnd.x - 18, Math.min(830, pyEnd.y + 8), 25, {a: base});
  if (pzEnd.visible) {
    tex(g, '|r_{b,j}^{\\mathrm{eff}}|', pzEnd.x - 16, Math.max(210, pzEnd.y - 10), 23, {a: base, align: 'right'});
  }

  // ── Right: Minimal Top-Down 2D Incentive Plane (Zero outer cards!) ──
  const qx = 1152, qy = 744, qw = 536, qh = 408;
  axes2D(g, qx, qy, qw, qh, base * 0.92, {gridY: 4, gridX: 0, gridAlpha: 0.22, arrow: true, main: true});
  ink(g, 'Reasoning Depth / Turn', qx + qw * 0.5, qy + 38, 20, base * 0.88, P.cyan);
  ink(g, 'Turns', qx - 14, qy - qh + 6, 20, base * 0.88, P.gold, 'right');

  // Diagonal cap contour line across the 2D plane
  g.line([qx + qw * 0.14, qy - qh * 0.94, qx + qw * 0.94, qy - qh * 0.22], P.coral, 2.0, Math.max(base * 0.4, capOn), false, true, true);
  tex(g, col(P.coral, 'C_{\\max}'), qx + qw * 0.82, qy - qh * 0.48, 22, {a: Math.max(base * 0.4, capOn)});

  // Smooth policy-gradient vector pulling from upper-left (Shallow & Many Turns) -> lower-right (Deep & Few Turns)
  const pStart: XY = [qx + qw * 0.24, qy - qh * 0.78];
  const pEnd: XY = [qx + qw * 0.78, qy - qh * 0.22];
  const pullPts: XY[] = Array.from({length: 25}, (_, k) => {
    const t = k / 24;
    return [mix(pStart[0], pEnd[0], t), mix(pStart[1], pEnd[1], ease(t))] as XY;
  });
  const pullPart = trace(pullPts, Math.max(0.15, flowT));
  if (pullPart.length >= 2) {
    g.path(pullPart, P.green, 3.2, pathA, true);
  }
  g.dot(pStart[0], pStart[1], 7, P.coral, base * 0.9);
  const [tipX, tipY] = along(pullPts, Math.max(0.15, flowT));
  projHairlines(g, tipX, tipY, qx, qy, P.green, pathA * 0.42);
  focalDot(g, tipX, tipY, 8, P.green, pathA, {glow: 6, main: true});

  ink(g, 'Shallow, Hasty', pStart[0] + 16, pStart[1] - 26, 20, base * 0.85, P.coral, 'left');
  ink(g, 'Deep, Fewer Turns', pEnd[0] + 18, 694, 21, Math.max(base * 0.35, ramp(f, 1580, 44)), P.green, 'left', 'anchor', 700);

  cite(g, 'Eq 27, Joint Efficiency Penalty', base);
};

// ── Scene 8: Heavy-Tail Distribution & Subgroup Quantile Shift (Eq 28–29) ───
function heavyTailPdf(u: number): number {
  const x = Math.max(0.02, u * 4.4);
  const mu = 0.28, sig = 0.68;
  const z = (Math.log(x) - mu) / sig;
  return Math.exp(-0.5 * z * z) / (x * sig * 2.5066);
}

export const heavyTailQuantile: Draw = (g, b) => {
  const f = b.frame;
  const base = b.intro(0.42);
  g.camera(mix(1, 1.01, ramp(f, 980, 900)), 0, 0, [960, 450]);

  // Beat timings (stableFrames = [922, 1679] — ZERO half-written tex!)
  const warnOn = ramp(f, 560, 44); // cap C_max@570..615 -> wiping out gradient@834
  const eq28W = ramp(f, 990, 44); // starts AFTER 922, finishes at 1034!
  const shiftT = ramp(f, 1210, 165); // quantiles@1272 -> excess@1506
  const eq29W = ramp(f, 1410, 48); // penalizing@1416, finishes at 1458 (far before 1679!)
  const restoreOn = ramp(f, 1600, 46); // sharp relative gradient@1740

  // ── Top Floating Hero LaTeX: Eq 28 & Eq 29 (ZERO boxes!) ──
  const eq28 =
    `${col(P.green, 'q_{x,b}^{\\ell}')} = \\mathrm{Quantile}_{\\alpha}(\\{\\ell_{b,j}\\}),\\quad ` +
    `${col(P.green, 'q_{x,b}^{n}')} = \\mathrm{Quantile}_{\\alpha}(\\{n_{b,j}\\})`;
  tex(g, eq28, 960, 82, 24, {a: clamp(eq28W), write: eq28W});

  const eq29 =
    `r_{b,j}^{\\mathrm{eff}} = -\\min\\!\\left\\{C_{\\max},\\; k(b)\\!\\left(` +
    `\\frac{[\\ell_{b,j} - ${col(P.green, 'q_{x,b}^{\\ell}')}]_+}{L_{\\mathrm{norm}}} + ` +
    `\\gamma\\frac{[n_{b,j} - ${col(P.green, 'q_{x,b}^{n}')}]_+}{N_{\\mathrm{norm}}}` +
    `\\right)\\right\\}`;
  const eq29Size = 28;
  tex(g, eq29, 960, 174, eq29Size, {a: clamp(eq29W), write: eq29W});

  // Crisp 1.5px yellow SurroundingRectangle spotlighting the quantile-shifted excess numerators
  const qSpot = ramp(f, 1470, 32);
  if (qSpot > 0.01) {
    const w29 = texW(eq29, eq29Size);
    const wLead29 = texW(`r_{b,j}^{\\mathrm{eff}} = -\\min\\{C_{\\max},\\; k(b)(`, eq29Size);
    const wExcess = texW(
      `\\frac{[\\ell_{b,j} - q_{x,b}^{\\ell}]_+}{L_{\\mathrm{norm}}} + \\gamma\\frac{[n_{b,j} - q_{x,b}^{n}]_+}{N_{\\mathrm{norm}}}`,
      eq29Size,
    );
    surround(g, [960 - w29 * 0.5 + wLead29 - 6, 174 - 38, wExcess + 12, 76], P.yellow, qSpot * 0.9, 1.5);
  }

  // ── Centerpiece: Heavy-Tail Distribution + Shifting Penalty Ramp ──
  const ox = 224, oy = 774, pw = 1472, ph = 466;
  axes2D(g, ox, oy, pw, ph, base, {gridY: 4, gridAlpha: 0.24});
  ink(g, 'Trajectory Length & Turns', ox + pw - 8, oy + 40, 21, base * 0.85, P.gloss, 'right');
  ink(g, 'Penalty / Density', ox - 14, oy - ph - 18, 20, base * 0.85, P.gloss, 'right');

  // Heavy-tailed density curve (jewel-gradient lightCyan->blue fill, crisp lightCyan outline)
  const pdfPts: XY[] = Array.from({length: 81}, (_, i) => {
    const u = i / 80;
    const h = clamp(heavyTailPdf(u) * 1.15);
    return [ox + pw * u, oy - ph * 0.78 * h] as XY;
  });
  g.poly([[ox, oy], ...pdfPts, [ox + pw, oy]], {
    fill: P.lightCyan,
    fill2: P.blue,
    a: base * 0.88,
    fillAlpha: 0.24,
    line: P.lightCyan,
    st: 1.8,
    main: true,
  });

  // Horizontal cap ceiling C_max
  const capY = oy - ph * 0.84;
  g.line([ox, capY, ox + pw, capY], P.coral, 2.0, base * 0.85, false, true, true);
  tex(g, col(P.coral, 'C_{\\max}'), ox - 20, capY, 24, {a: base, align: 'right'});

  // Penalty ramp whose zero-origin glides smoothly from u = 0 -> u = Q_U (0.34)
  const Q_U = 0.34;
  const origU = mix(0.0, Q_U, shiftT);
  const rampSpan = 0.44;

  const penPts: XY[] = Array.from({length: 81}, (_, i) => {
    const u = i / 80;
    const pen = clamp((u - origU) / rampSpan);
    return [ox + pw * u, oy - ph * 0.84 * pen] as XY;
  });

  // Smooth dual-layer cross-fade: coral (saturated flat cap) -> emerald (active slope!)
  if (1 - shiftT > 0.01) {
    g.path(penPts, P.coral, 3.8, base * (1 - shiftT), true);
  }
  if (shiftT > 0.01) {
    g.path(penPts, P.green, 3.8, base * shiftT, true);
  }

  // 7 hard-problem rollouts in the upper tail (u = 0.44 .. 0.84)
  const tailUs = [0.44, 0.50, 0.57, 0.64, 0.71, 0.78, 0.84];
  tailUs.forEach((u, idx) => {
    const px = ox + pw * u;
    const pen = clamp((u - origU) / rampSpan);
    const py = oy - ph * 0.84 * pen;
    const isHero = idx === tailUs.length - 1;
    // Vertical dashed stem down to baseline showing distinct penalties once shifted
    g.line([px, oy, px, py], P.green, 1.1, shiftT * 0.38, false, false, true);
    if (1 - shiftT > 0.01) g.dot(px, py, 8, P.coral, base * (1 - shiftT), true, isHero ? 6 : 0);
    if (shiftT > 0.01) g.dot(px, py, 8, P.green, base * shiftT, true, isHero ? 6 : 0);
    g.dot(px, py, 3.2, P.white, base);
  });

  // Phase 1 Callout: Zero slope = dead gradient (fades cleanly BEFORE quantile arrives)
  const deadA = warnOn * fall(f, 1185, 24);
  if (deadA > 0.01) {
    ink(g, 'Zero Slope = Dead Upper-Tail Gradient', ox + pw * 0.65, capY - 46, 23, deadA, P.coral, 'center', 'anchor', 700);
    ink(g, '上尾撞顶，相对梯度归零', ox + pw * 0.65, capY - 16, 20, deadA * 0.88, P.gloss);
  }

  // Phase 2 Emerald vertical quantile line + focal pivot bead + restored slope annotation cleanly above capY
  if (shiftT > 0.01) {
    const qx = ox + pw * origU;
    g.line([qx, oy, qx, oy - ph - 6], P.green, 2.6, shiftT, false, true);
    focalDot(g, qx, oy, 7, P.green, shiftT, {glow: 6, main: false});
    tex(g, col(P.green, 'q_{x,b}^{\\ell},\\, q_{x,b}^{n}'), qx + 14, oy - ph - 22, 24, {a: shiftT, align: 'left'});
    ink(g, 'Subgroup Lower Quantile', qx + 18, capY - 36, 20, shiftT * 0.88, P.gloss, 'left');

    if (restoreOn > 0.01) {
      ink(g, 'Active Relative Slope Restored', ox + pw * 0.78, capY - 36, 22, restoreOn, P.green, 'center', 'anchor', 700);
    }
  }

  cite(g, 'Eq 28–29, Quantile-Shifted Excess', base);
};

// ── Scene 9: Strict Positive–Negative Ordering Preservation (Eq 30–31) ──────
export const orderingPreservation: Draw = (g, b) => {
  const f = b.frame;
  const base = b.intro(0.42);
  g.camera(mix(1, 1.01, ramp(f, 860, 900)), 0, 0, [960, 460]);

  // Beat timings (stableFrames = [934, 1694] — ZERO half-written tex!)
  const eq30W = ramp(f, 432, 48); // Equation 30@432, finishes at 480 (far before 934!)
  const shiftOn = ramp(f, 680, 110); // dots smoothly slide within their bands
  const gapOn = ramp(f, 1044, 52); // choosing C_max < 1@1044..1158
  const eq31W = ramp(f, 1150, 50); // starts AFTER 934, finishes at 1200 (far before 1694!)
  const ruleOn = ramp(f, 1596, 48); // Correctness always comes first@1596

  // ── Left: Super-Clean Vertical Number Line (x = 220..800, y = 148..792) ──
  const axisX = 396;
  const yTop = 176, yBot = 776;
  const C_MAX = 0.60; // C_max < 1 -> unmistakable golden margin 1 - C_max = 0.40
  const yOf = (val: number) => mix(yBot, yTop, (val + 0.68) / 1.72);

  g.line([axisX, yBot + 14, axisX, yTop - 24], P.white, 2.0, base, true, true);

  const ticks: readonly [number, string, Ink][] = [
    [1.0, '1', P.green],
    [1.0 - C_MAX, '1 - C_{\\max}', P.gold],
    [0.0, '0', P.coral],
    [-C_MAX, '-C_{\\max}', P.orange],
  ];
  for (const [val, lbl, c] of ticks) {
    const ty = yOf(val);
    g.line([axisX - 8, ty, 780, ty], c, 1.2, base * 0.48, false, false, true);
    tex(g, col(c, lbl), axisX - 18, ty, 22, {a: base, align: 'right'});
  }

  const bandX = axisX + 24, bandW = 360;
  const yPosTop = yOf(1.0), yPosBot = yOf(1.0 - C_MAX);
  const yZero = yOf(0.0), yNegBot = yOf(-C_MAX);

  // Upper emerald->cyan band [1 - C_max, 1] (jewel-gradient fill, crisp 1.4px border)
  gradBox(g, [bandX, yPosTop, bandW, yPosBot - yPosTop], P.green, P.cyan, base, {
    dir: 'y',
    fillAlpha: 0.18,
    line: P.green,
    st: 1.4,
    main: true,
  });
  ink(g, 'Success', bandX + 16, yPosTop + 26, 20, base, P.green, 'left', 'anchor', 700);
  tex(g, 'R = 1', bandX + bandW - 14, yPosTop + 26, 20, {a: base, color: P.white, align: 'right'});

  const posPens = [0.06, 0.15, 0.24, 0.34, 0.43, 0.51, 0.58];
  posPens.forEach((pen, i) => {
    const dx = mix(bandX + 42, bandX + bandW - 42, i / 6);
    const dy = yOf(1.0 - pen * shiftOn);
    if (i === posPens.length - 1) {
      focalDot(g, dx, dy, 8, P.green, base, {glow: 6, main: true});
    } else {
      g.dot(dx, dy, 7.5, P.green, base, true);
      g.dot(dx, dy, 3, P.white, base);
    }
  });

  // Lower coral->orange band [-C_max, 0]
  gradBox(g, [bandX, yZero, bandW, yNegBot - yZero], P.coral, P.orange, base, {
    dir: 'y',
    fillAlpha: 0.18,
    line: P.coral,
    st: 1.4,
    main: true,
  });
  ink(g, 'Failure', bandX + 16, yNegBot - 24, 20, base, P.coral, 'left', 'anchor', 700);
  tex(g, 'R = 0', bandX + bandW - 14, yNegBot - 24, 20, {a: base, color: P.white, align: 'right'});

  const negPens = [0.05, 0.14, 0.22, 0.32, 0.42, 0.50, 0.58];
  negPens.forEach((pen, i) => {
    const dx = mix(bandX + 42, bandX + bandW - 42, i / 6);
    const dy = yOf(0.0 - pen * shiftOn);
    if (i === 0) {
      focalDot(g, dx, dy, 8, P.coral, base, {glow: 6, main: true});
    } else {
      g.dot(dx, dy, 7.5, P.coral, base, true);
      g.dot(dx, dy, 3, P.white, base);
    }
  });

  // Unmistakable open pure-black Golden Gap (0, 1 - C_max) with split dimension arrows clear of LaTeX
  const gapA = Math.max(base * 0.3, gapOn);
  const midGapY = (yPosBot + yZero) * 0.5;
  const gapCx = bandX + bandW * 0.5;
  vBrace(g, yPosBot + 4, yZero - 4, bandX + bandW + 10, 1, P.gold, gapA, 14, 1.8);
  g.line([gapCx, midGapY - 24, gapCx, yPosBot + 6], P.gold, 1.8, gapA, true, true, true);
  g.line([gapCx, midGapY + 24, gapCx, yZero - 6], P.gold, 1.8, gapA, true, true, true);
  tex(g, col(P.gold, '1 - C_{\\max} > 0'), gapCx, midGapY, 26, {a: gapA});
  ink(g, 'Open Margin', bandX + bandW + 34, midGapY, 20, gapA, P.gold, 'left', 'anchor', 700);

  // ── Right: Centered Floating Eq 30 & Eq 31 + Minimal Horizontal Separation Bar ──
  const rx = 1344;
  const eq30 =
    `\\widetilde{R}_{b,j} = ${col(P.green, 'R_{b,j}')} + ${col(P.cyan, 'r_{b,j}^{\\mathrm{eff}}')},\\quad ` +
    `r_{b,j}^{\\mathrm{eff}} \\in [-C_{\\max},\\, 0]`;
  tex(g, eq30, rx, 262, 29, {a: clamp(eq30W), write: eq30W});

  const eq31Prefix = `C_{\\max} < 1`;
  const eq31 =
    `${col(P.gold, eq31Prefix)} \\implies ` +
    `\\min_{R=1}\\widetilde{R}_{b,j} \\ge ${col(P.green, '1 - C_{\\max}')} > ${col(P.coral, '0')} \\ge \\max_{R=0}\\widetilde{R}_{b,j}`;
  const eq31Size = 26;
  tex(g, eq31, rx, 444, eq31Size, {a: clamp(eq31W), write: eq31W});

  // Thin 1.5px yellow SurroundingRectangle gliding smoothly onto C_max < 1 once Eq 31 finishes
  const cSpot = ramp(f, 1202, 28) * gapOn;
  if (cSpot > 0.01) {
    const w31 = texW(eq31, eq31Size);
    const wC = texW(eq31Prefix, eq31Size);
    surround(g, [rx - w31 * 0.5 - 8, 444 - 28, wC + 16, 56], P.yellow, cSpot, 1.5, true);
  }

  // Minimal jewel-gradient horizontal separation bar (x = 972..1716, y = 636..664) reinforcing the strict invariant
  const barA = Math.max(base * 0.4, ruleOn);
  const bx0 = 972, by0 = 636, segW = 248, gapW = 248, bh = 28;
  gradBox(g, [bx0, by0, segW, bh], P.coral, P.orange, barA, {dir: 'x', fillAlpha: 0.86, line: P.white, st: 1.2, main: true});
  g.line([bx0 + segW + 8, by0 + bh * 0.5, bx0 + segW + gapW - 8, by0 + bh * 0.5], P.gold, 2.2, barA, true, true);
  gradBox(g, [bx0 + segW + gapW, by0, segW, bh], P.cyan, P.green, barA, {dir: 'x', fillAlpha: 0.88, line: P.white, st: 1.2, main: true});

  ink(g, 'All Failures', bx0 + segW * 0.5, by0 - 20, 20, barA, P.coral);
  ink(g, 'Strict Gap', bx0 + segW + gapW * 0.5, by0 - 20, 20, barA, P.gold, 'center', 'anchor', 700);
  ink(g, 'All Successes', bx0 + segW + gapW + segW * 0.5, by0 - 20, 20, barA, P.green);

  ink(g, 'Correctness First — Efficiency Breaks Ties Only Within Same Class', rx, 736, 22, Math.max(base * 0.3, ruleOn), P.white, 'center', 'anchor', 700);
  ink(g, '正确率永远优先，绝不牺牲解题率换精简', rx, 772, 20, Math.max(base * 0.25, ruleOn) * 0.88, P.gloss);

  cite(g, 'Eq 30–31, Ordering Invariant', base);
};
