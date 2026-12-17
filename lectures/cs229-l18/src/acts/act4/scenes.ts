// CS229-L18 · Act 4: CISPO, Stop-Gradient Clipping & Chain-of-Thought Reasoning
// True 3B1B v4 Gold Standard: pure #000000 velvet black canvas, zero CJK, zero camera jitter, zero text clutter.
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  on,
  phaseSwap,
  safeText,
} from '../../kit';
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Shared Pure-Geometry Helpers (100% PALETTE compliant, zero-snap float paths)
// ---------------------------------------------------------------------------

/** Draw a smooth fractional prefix of a polyline with exact floating-point tip interpolation. */
function drawPolylineProgress(
  g: Stage,
  pts: readonly Point[],
  t: number,
  color: string,
  {st = 3.6, a = 1, dashed = false, glow = 0, main = false}: {
    st?: number;
    a?: number;
    dashed?: boolean;
    glow?: number;
    main?: boolean;
  } = {},
): Point | null {
  const u = clamp(t);
  if (a <= 0 || u <= 0.002 || pts.length < 2) return null;
  const totalSegs = pts.length - 1;
  const exact = u * totalSegs;
  const idx = Math.min(totalSegs - 1, Math.floor(exact));
  const frac = exact - idx;
  const out: Point[] = [];
  for (let i = 0; i <= idx; i++) out.push(pts[i]);
  const tip: Point = [
    mix(pts[idx][0], pts[idx + 1][0], frac),
    mix(pts[idx][1], pts[idx + 1][1], frac),
  ];
  out.push(tip);
  if (out.length >= 2) {
    g.path(out, color, st, a, main, dashed, glow);
  }
  return tip;
}

/** Sample a smooth cubic spline through control waypoints (Catmull-Rom) for liquid 3B1B trajectories. */
function sampleSpline(waypoints: readonly Point[], perSeg = 14): Point[] {
  if (waypoints.length < 2) return [...waypoints];
  const pts: Point[] = [];
  const n = waypoints.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = waypoints[Math.max(0, i - 1)];
    const p1 = waypoints[i];
    const p2 = waypoints[i + 1];
    const p3 = waypoints[Math.min(n - 1, i + 2)];
    for (let s = 0; s < perSeg; s++) {
      const t = s / perSeg;
      const t2 = t * t;
      const t3 = t2 * t;
      const x =
        0.5 *
        (2 * p1[0] +
          (-p0[0] + p2[0]) * t +
          (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y =
        0.5 *
        (2 * p1[1] +
          (-p0[1] + p2[1]) * t +
          (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      pts.push([x, y]);
    }
  }
  pts.push(waypoints[n - 1]);
  return pts;
}

/** Crisp vector rectangle frame with translucent dark-velvet colored wash (zero g.glass). */
function drawTintBox(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  {a = 1, fillAlpha = 0.14, st = 2.4, glow = 0, dashed = false, main = true}: {
    a?: number;
    fillAlpha?: number;
    st?: number;
    glow?: number;
    dashed?: boolean;
    main?: boolean;
  } = {},
): void {
  if (a <= 0 || w <= 0 || h <= 0) return;
  if (fillAlpha > 0) {
    g.poly(
      [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ],
      {fill: color, fillAlpha, a, main: false},
    );
  }
  g.rect([x, y, w, h], color, st, a, main, dashed, glow);
}

/** Draw a sleek vector tennis ball with curved seam arcs (for Roger's CoT example). */
function drawTennisBall(g: Stage, cx: number, cy: number, r: number, a: number, main = true): void {
  if (a <= 0) return;
  g.dot(cx, cy, r, P.green, a * 0.92, main, 6);
  drawRing(g, cx, cy, r, P.white, {st: 1.6, a: a * 0.55, glow: 0, segs: 24});
  const leftSeam: Point[] = [];
  const rightSeam: Point[] = [];
  for (let i = 0; i <= 10; i++) {
    const th = mix(-0.75, 0.75, i / 10);
    leftSeam.push([cx - r * 0.52 + Math.cos(th) * r * 0.34, cy + Math.sin(th) * r * 0.76]);
    rightSeam.push([cx + r * 0.52 - Math.cos(th) * r * 0.34, cy + Math.sin(th) * r * 0.76]);
  }
  g.path(leftSeam, P.white, 1.5, a * 0.72);
  g.path(rightSeam, P.white, 1.5, a * 0.72);
}

/** Draw a cylindrical vector tennis-ball can with 3 stacked balls inside. */
function drawTennisCan(g: Stage, x: number, y: number, w: number, h: number, a: number): void {
  if (a <= 0) return;
  drawTintBox(g, x, y, w, h, P.gold, {a, fillAlpha: 0.10, st: 2.6, glow: 4, main: true});
  // Rim bands top & bottom
  g.line([x - 4, y + 6, x + w + 4, y + 6], P.gold, 3.2, a * 0.95);
  g.line([x - 4, y + h - 4, x + w + 4, y + h - 4], P.gold, 2.4, a * 0.8);
  const ballR = Math.min(w * 0.34, (h - 32) / 6.6);
  for (let i = 0; i < 3; i++) {
    const by = y + 22 + ballR + i * (ballR * 2.15);
    drawTennisBall(g, x + w * 0.5, by, ballR, a, false);
  }
}

/** Crisp vector checkmark inside a verification ring. */
function drawCheckMark(g: Stage, cx: number, cy: number, r: number, color: string, a: number, glow = 8): void {
  if (a <= 0) return;
  g.path(
    [
      [cx - r * 0.48, cy + r * 0.02],
      [cx - r * 0.12, cy + r * 0.42],
      [cx + r * 0.52, cy - r * 0.38],
    ],
    color,
    3.6,
    a,
    false,
    false,
    glow,
  );
}

// ---------------------------------------------------------------------------
// S31: Introducing CISPO (MiniMax-M1, 2025) — Dual-Rail Confrontation + CoT Stream
// ---------------------------------------------------------------------------

function s31_introducing_cispo_minimax(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const grpoA = on(b, 'grpo', 34);
  const chainT = on(b, 'longChain', 78);
  const cispoA = on(b, 'cispo', 42);
  const minimaxA = on(b, 'minimax', 38);
  const practicalA = on(b, 'practical', 42);
  const splitT = on(b, 'plotSplit', 64);

  // Left Rail: PPO / GRPO Dual-Clip Corridor (shifts subtly left as CISPO enters)
  const leftShift = mix(120, 0, cispoA);
  const lx = 155 + leftShift;
  const ly = 180;
  const rw = 520;
  const rh = 520;

  drawTintBox(g, lx, ly, rw, rh, P.coral, {
    a: intro * 0.92,
    fillAlpha: 0.08,
    st: 2.6,
    glow: mix(8, 4, cispoA),
    main: true,
  });
  safeText(g, 'PPO / GRPO', lx + rw * 0.5, ly - 38, 34, 'anchor', {
    color: P.coral,
    a: intro,
    weight: 700,
  });
  if (grpoA > 0) {
    safeText(g, 'Clipped Objective', lx + rw * 0.5, ly + 42, 23, 'gloss', {
      color: P.gloss,
      a: grpoA * 0.88,
    });
  }

  // Mini PPO Cliff Silhouette inside left rail
  const pAx = createAxes2D({
    x0: lx + 65,
    x1: lx + rw - 55,
    y0: ly + rh - 80,
    y1: ly + 110,
    xRange: [0, 2.2],
    yRange: [0, 2.0],
  });
  drawAxes2D(g, pAx, {a: intro * 0.78, gridAlpha: 0.08, axisColor: P.axis, main: false});
  // Unclipped diagonal guide
  g.line([pAx.px(0), pAx.py(0), pAx.px(2.0), pAx.py(2.0)], P.axis, 1.6, intro * 0.65, false, false, true);
  // PPO cliff line
  g.path(
    [
      [pAx.px(0), pAx.py(0)],
      [pAx.px(1.2), pAx.py(1.2)],
      [pAx.px(1.2), pAx.py(0)],
      [pAx.px(2.1), pAx.py(0)],
    ],
    P.coral,
    4.0,
    intro,
    true,
    false,
    8,
  );
  drawRing(g, pAx.px(1.2), pAx.py(1.2), 6.5, P.coral, {st: 2.4, a: intro, glow: 4});
  drawGlowDot(g, pAx.px(1.2), pAx.py(0), 6.5, P.coral, {a: intro, glow: 8});
  g.tex('1 + \\epsilon', pAx.px(1.2), pAx.y0 + 30, 23, 'formula', {color: P.orange, a: intro * 0.9});
  safeText(g, 'Zero Gradient Cliff', lx + rw * 0.5, ly + rh - 26, 22, 'anchor', {
    color: P.orange,
    a: intro * 0.9,
  });

  // Right Rail: CISPO (MiniMax-M1, 2025)
  const rx = 1245;
  if (cispoA > 0) {
    drawTintBox(g, rx, ly, rw, rh, P.cyan, {
      a: cispoA * 0.95,
      fillAlpha: 0.09,
      st: 2.8,
      glow: mix(6, 12, practicalA),
      main: true,
    });
    safeText(g, 'CISPO', rx + rw * 0.5, ly - 38, 36, 'anchor', {
      color: P.cyan,
      a: cispoA,
      weight: 700,
    });
    if (minimaxA > 0) {
      safeText(g, 'MiniMax-M1 (2025)', rx + rw * 0.5, ly + 42, 23, 'gloss', {
        color: P.gold,
        a: minimaxA * 0.95,
      });
    }

    const cAx = createAxes2D({
      x0: rx + 65,
      x1: rx + rw - 55,
      y0: ly + rh - 80,
      y1: ly + 110,
      xRange: [0, 2.2],
      yRange: [0, 2.0],
    });
    drawAxes2D(g, cAx, {a: cispoA * 0.78, gridAlpha: 0.08, axisColor: P.axis, main: false});
    g.line([cAx.px(0), cAx.py(0), cAx.px(2.0), cAx.py(2.0)], P.axis, 1.6, cispoA * 0.65, false, false, true);
    // CISPO plateau silhouette
    g.poly(
      [
        [cAx.px(1.2), cAx.py(0)],
        [cAx.px(1.2), cAx.py(1.2)],
        [cAx.px(2.1), cAx.py(1.2)],
        [cAx.px(2.1), cAx.py(0)],
      ],
      {fill: P.cyan, fillAlpha: 0.14, a: cispoA * practicalA, main: false},
    );
    g.path(
      [
        [cAx.px(0), cAx.py(0)],
        [cAx.px(1.2), cAx.py(1.2)],
        [cAx.px(2.1), cAx.py(1.2)],
      ],
      P.cyan,
      4.2,
      cispoA,
      true,
      false,
      10,
    );
    drawGlowDot(g, cAx.px(1.2), cAx.py(1.2), 6.5, P.gold, {a: cispoA, glow: 8});
    g.tex('1 + \\epsilon', cAx.px(1.2), cAx.y0 + 30, 23, 'formula', {color: P.gold, a: cispoA * 0.9});
    safeText(g, 'Bounded Plateau Weight', rx + rw * 0.5, ly + rh - 26, 22, 'anchor', {
      color: P.lightCyan,
      a: cispoA * 0.92,
    });
  }

  // Central Luminous Long-Reasoning Token Stream
  const cx = 960;
  const streamTop = 165;
  const streamBot = 675;
  if (chainT > 0) {
    const numTokens = 11;
    const spine: Point[] = [];
    for (let i = 0; i <= 40; i++) {
      const f = i / 40;
      const sx = cx + Math.sin(f * Math.PI * 3) * 28;
      const sy = mix(streamTop, streamBot, f);
      spine.push([sx, sy]);
    }
    drawPolylineProgress(g, spine, chainT, P.gold, {st: 3.0, a: 0.55, glow: 8, main: true});

    for (let k = 0; k < numTokens; k++) {
      const frac = k / (numTokens - 1);
      const tokA = clamp((chainT * 1.15 - frac) / 0.2);
      if (tokA <= 0) continue;
      const tx = cx + Math.sin(frac * Math.PI * 3) * 28;
      const ty = mix(streamTop + 14, streamBot - 14, frac);
      // Gentle traveling highlight pulse down the chain
      const phase = ((b.frame * 0.012 - frac) % 1 + 1) % 1;
      const pulse = Math.exp(-Math.pow((phase - 0.15) * 7, 2));
      drawGlowDot(g, tx, ty, mix(6.5, 9.5, pulse), k % 2 === 0 ? P.gold : P.lightCyan, {
        a: tokA * mix(0.75, 1, pulse),
        glow: mix(6, 14, pulse),
      });
    }
    safeText(g, 'Long Reasoning Chain', cx, 126, 23, 'gloss', {color: P.gold, a: chainT * 0.92});
  }

  // Diverging Weight Branches + Advantage Sign Preview (bridge to s32 & s33)
  if (splitT > 0) {
    g.bezier([cx, streamBot], [cx - 90, 745], [lx + rw - 110, 765], [lx + rw * 0.5, 720], P.coral, {
      st: 3.0,
      a: splitT * 0.9,
      t: splitT,
      arrow: true,
      glow: 6,
    });
    g.bezier([cx, streamBot], [cx + 90, 745], [rx + 110, 765], [rx + rw * 0.5, 720], P.cyan, {
      st: 3.0,
      a: splitT * 0.9,
      t: splitT,
      arrow: true,
      glow: 8,
    });
    g.tex('\\textcolor{' + P.green + '}{\\hat{A}_t > 0}', cx - 120, 810, 32, 'formula', {a: splitT});
    g.tex('\\textcolor{' + P.magenta + '}{\\hat{A}_t < 0}', cx + 120, 810, 32, 'formula', {a: splitT});
  }
}

// ---------------------------------------------------------------------------
// S32: PPO vs CISPO Positive Advantage Curve (A_hat > 0)
// ---------------------------------------------------------------------------

function s32_ppo_vs_cispo_positive_curve(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const posW = on(b, 'posAdv', 42);
  const ratioA = on(b, 'ratioAxis', 36);
  const noClipT = on(b, 'noClip', 56);
  const ppoClimbT = on(b, 'ppoClimb', 58);
  const epsA = on(b, 'epsHigh', 38);
  const cliffT = on(b, 'cliff', 56);
  const cispoT = on(b, 'cispo', 76);
  const plateauA = on(b, 'plateau', 48);

  const ax = createAxes2D({
    x0: 250,
    x1: 1650,
    y0: 760,
    y1: 175,
    xRange: [0, 2.4],
    yRange: [0, 2.4],
  });

  // Top-center condition equation
  g.tex('\\textcolor{' + P.green + '}{\\hat{A}_t > 0}', 960, 96, 44, 'formula', {
    a: posW > 0 ? 1 : 0,
    write: posW,
  });

  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [0.4, 0.8, 1.0, 1.2, 1.6, 2.0, 2.4],
    yTicks: [0.6, 1.2, 1.8, 2.4],
    xFmt: v => v.toFixed(1),
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.12,
    axisColor: P.gloss,
    main: true,
  });

  // Axis Math Labels
  g.tex('r_t(\\theta)', 1742, 760, 30, 'formula', {color: P.white, a: mix(0.4, 1, ratioA)});
  g.tex('w_{\\mathrm{eff}}', 210, 134, 30, 'formula', {color: P.white, a: intro});

  // Reference vertical lines at r_t = 1.0 and 1 + eps_high = 1.2
  g.line([ax.px(1.0), ax.y0, ax.px(1.0), ax.y1], P.axis, 1.5, intro * 0.45, false, false, true);
  if (epsA > 0) {
    const x12 = ax.px(1.2);
    g.line([x12, ax.y0, x12, ax.y1 + 20], P.gold, 2.0, epsA * 0.72, false, false, true, 4);
    g.tex('1 + \\epsilon_{\\mathrm{high}}', x12, 822, 26, 'formula', {color: P.gold, a: epsA});
  }

  // 1) Unclipped straight diagonal y = r_t
  if (noClipT > 0) {
    drawCurve2D(g, ax, x => x, {
      color: P.gloss,
      st: 2.6,
      a: 0.65,
      t: noClipT,
      dashed: true,
      glow: 0,
      main: true,
    });
    safeText(g, 'Unclipped', ax.px(2.14), ax.py(2.26), 24, 'gloss', {
      color: P.gloss,
      a: on(b, 'noClip', 40, 32),
    });
  }

  // 2) PPO / GRPO Curve: rises along y = r_t up to 1.2, then vertical cliff straight to 0!
  if (ppoClimbT > 0) {
    const ppoFade = mix(1, 0.78, plateauA);
    drawCurve2D(g, ax, x => x, {
      xMin: 0,
      xMax: 1.2,
      color: P.coral,
      st: 4.8,
      a: ppoFade,
      t: ppoClimbT,
      glow: 10,
      main: true,
    });
    if (cliffT > 0) {
      const dropY = mix(ax.py(1.2), ax.py(0), ease(clamp(cliffT * 1.4)));
      g.line([ax.px(1.2), ax.py(1.2), ax.px(1.2), dropY], P.coral, 3.2, ppoFade * 0.9, false, false, true, 8);
      drawRing(g, ax.px(1.2), ax.py(1.2), 7.5, P.coral, {st: 2.8, a: ppoFade, glow: 6});
      const flatT = ease(clamp((cliffT - 0.35) / 0.65));
      if (flatT > 0) {
        drawGlowDot(g, ax.px(1.2), ax.py(0), 7.5, P.coral, {a: ppoFade, glow: 10});
        const flatEndX = mix(ax.px(1.2), ax.px(2.38), flatT);
        g.line([ax.px(1.2), ax.py(0), flatEndX, ax.py(0)], P.coral, 5.2, ppoFade, false, true, false, 12);
        safeText(g, 'PPO: Cliff to 0', ax.px(1.85), ax.py(0.18), 26, 'anchor', {
          color: P.coral,
          a: flatT * ppoFade,
          weight: 700,
        });
      }
    }
  }

  // 3) CISPO Curve: climbs smoothly to 1.2, then bends onto a glowing constant flat plateau y = 1.2
  if (cispoT > 0) {
    const leg1 = ease(clamp(cispoT * 1.8));
    const leg2 = ease(clamp((cispoT - 0.45) / 0.55));
    // Translucent cyan shaded mass beneath the plateau
    if (leg2 > 0) {
      const endX = mix(ax.px(1.2), ax.px(2.38), leg2);
      g.poly(
        [
          [ax.px(1.2), ax.py(0)],
          [ax.px(1.2), ax.py(1.2)],
          [endX, ax.py(1.2)],
          [endX, ax.py(0)],
        ],
        {fill: P.cyan, fill2: P.blue, fillAlpha: 0.14, a: leg2, main: false},
      );
    }
    drawCurve2D(g, ax, x => x, {
      xMin: 0,
      xMax: 1.2,
      color: P.cyan,
      st: 5.2,
      a: 1,
      t: leg1,
      glow: 12,
      main: true,
    });
    if (leg2 > 0) {
      const endX = mix(ax.px(1.2), ax.px(2.38), leg2);
      g.line([ax.px(1.2), ax.py(1.2), endX, ax.py(1.2)], P.cyan, 5.4, 1, false, true, false, 14);
      drawGlowDot(g, ax.px(1.2), ax.py(1.2), 7.5, P.gold, {a: leg2, glow: 10});
    }
    if (plateauA > 0) {
      // Smoothly gliding probe dot along the plateau (stops gently before end)
      const probeR = mix(1.32, 2.22, ease(clamp((b.frame - 1932) / 240)));
      drawProbe2D(g, ax, probeR, 1.2, {a: plateauA * 0.85, vProgress: plateauA, hProgress: 0, color: P.cyan, glow: 10});
      safeText(g, 'CISPO: Flat Plateau', ax.px(1.86), ax.py(1.38), 28, 'anchor', {
        color: P.cyan,
        a: plateauA,
        weight: 700,
      });
      g.tex(`\\textcolor{${P.cyan}}{\\min(r_t,\\, 1 + \\epsilon_{\\mathrm{high}})}`, ax.px(0.56), ax.py(1.96), 30, 'formula', {a: plateauA});
    }
  }
}

// ---------------------------------------------------------------------------
// S33: PPO vs CISPO Negative Advantage Curve (A_hat < 0) — The Dramatic Flip
// ---------------------------------------------------------------------------

function s33_ppo_vs_cispo_negative_curve(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const negW = on(b, 'negAdv', 42);
  const ppoT = on(b, 'ppo', 56);
  const epsLowA = on(b, 'epsLow', 40);
  const unclipT = on(b, 'unclippedRight', 64);
  const cispoT = on(b, 'cispoFlip', 78);
  const divA = on(b, 'diversity', 48);
  const clampA = on(b, 'clampHigh', 48);

  const ax = createAxes2D({
    x0: 250,
    x1: 1650,
    y0: 760,
    y1: 175,
    xRange: [0, 2.4],
    yRange: [0, 2.4],
  });

  // Top-center sign indicator
  g.tex('\\textcolor{' + P.magenta + '}{\\hat{A}_t < 0}', 960, 96, 44, 'formula', {
    a: negW > 0 ? 1 : 0,
    write: negW,
  });

  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [0.4, 0.8, 1.0, 1.2, 1.6, 2.0, 2.4],
    yTicks: [0.6, 1.2, 1.8, 2.4],
    xFmt: v => v.toFixed(1),
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.12,
    axisColor: P.gloss,
    main: true,
  });
  g.tex('r_t(\\theta)', 1742, 760, 30, 'formula', {color: P.white, a: intro});
  g.tex('w_{\\mathrm{eff}}', 210, 134, 30, 'formula', {color: P.white, a: intro});

  // Reference diagonal & vertical thresholds
  drawCurve2D(g, ax, x => x, {color: P.axis, st: 1.8, a: intro * 0.55, dashed: true, glow: 0, main: false});
  g.line([ax.px(1.0), ax.y0, ax.px(1.0), ax.y1], P.axis, 1.4, intro * 0.4, false, false, true);

  if (epsLowA > 0) {
    const x08 = ax.px(0.8);
    g.line([x08, ax.y0, x08, ax.y1 + 30], P.orange, 2.0, epsLowA * 0.72, false, false, true, 4);
    g.tex('1 - \\epsilon_{\\mathrm{low}}', x08 - 18, 822, 25, 'formula', {color: P.orange, a: epsLowA});
  }
  if (cispoT > 0) {
    const x12 = ax.px(1.2);
    g.line([x12, ax.y0, x12, ax.y1 + 30], P.gold, 2.0, cispoT * 0.72, false, false, true, 4);
    g.tex('1 + \\epsilon_{\\mathrm{high}}', x12 + 24, 822, 25, 'formula', {color: P.gold, a: cispoT});
  }

  // Shaded Regions (painted beneath curves for crisp contrast)
  // Purple wedge on [0, 0.8]: CISPO keeps linear penalty even for small ratios -> Diversity Risk
  if (divA > 0) {
    g.poly(
      [
        [ax.px(0), ax.py(0)],
        [ax.px(0.8), ax.py(0.8)],
        [ax.px(0.8), ax.py(0)],
      ],
      {fill: P.purple, fillAlpha: 0.24, a: divA, main: false},
    );
    g.line([ax.px(0.46), ax.py(0.32), ax.px(0.36), ax.py(1.18)], P.purple, 2.0, divA * 0.85, false, false, true);
    safeText(g, 'Diversity Risk', ax.px(0.38), ax.py(1.32), 25, 'anchor', {
      color: P.purple,
      a: divA,
      weight: 700,
    });
  }

  // Cyan/Gold shaded wedge on [1.2, 2.4]: Runaway ratio variance suppressed by CISPO cap
  if (clampA > 0) {
    g.poly(
      [
        [ax.px(1.2), ax.py(1.2)],
        [ax.px(2.38), ax.py(2.38)],
        [ax.px(2.38), ax.py(1.2)],
      ],
      {fill: P.coral, fill2: P.orange, fillAlpha: 0.14, a: clampA, main: false},
    );
    safeText(g, 'Runaway Variance Clamped', ax.px(2.00), ax.py(1.62), 23, 'gloss', {
      color: P.gold,
      a: clampA * 0.95,
    });
  }

  // 1) PPO Curve for A_hat < 0: 0 on [0, 0.8), jumps up and climbs UNCLIPPED to (2.4, 2.4)!
  if (ppoT > 0) {
    const flatEnd = mix(ax.px(0), ax.px(0.8), ppoT);
    g.line([ax.px(0), ax.py(0), flatEnd, ax.py(0)], P.coral, 4.8, 0.95, false, true, false, 10);
    if (epsLowA > 0) {
      drawGlowDot(g, ax.px(0.8), ax.py(0), 6.5, P.coral, {a: epsLowA, glow: 8});
      g.line([ax.px(0.8), ax.py(0), ax.px(0.8), ax.py(0.8)], P.coral, 2.6, epsLowA * 0.8, false, false, true, 6);
      drawRing(g, ax.px(0.8), ax.py(0.8), 7.0, P.coral, {st: 2.6, a: epsLowA, glow: 6});
    }
    if (unclipT > 0) {
      drawCurve2D(g, ax, x => x, {
        xMin: 0.8,
        xMax: 2.38,
        color: P.coral,
        st: 4.8,
        a: 0.96,
        t: unclipT,
        glow: 12,
        main: true,
      });
      if (unclipT > 0.85) {
        const tipA = ease((unclipT - 0.85) / 0.15);
        g.line(
          [ax.px(2.26), ax.py(2.26), ax.px(2.38), ax.py(2.38)],
          P.coral,
          4.8,
          tipA,
          true,
          false,
          false,
          12,
        );
        safeText(g, 'PPO: Unbounded', ax.px(1.78), ax.py(2.22), 26, 'anchor', {
          color: P.coral,
          a: tipA,
          weight: 700,
        });
      }
    }
  }

  // 2) CISPO Curve for A_hat < 0: identical upper-capped curve (linear [0, 1.2], flat plateau 1.2 beyond)
  if (cispoT > 0) {
    const leg1 = ease(clamp(cispoT * 1.7));
    const leg2 = ease(clamp((cispoT - 0.42) / 0.58));
    drawCurve2D(g, ax, x => x, {
      xMin: 0,
      xMax: 1.2,
      color: P.cyan,
      st: 5.0,
      a: 1,
      t: leg1,
      glow: 12,
      main: true,
    });
    if (leg2 > 0) {
      const endX = mix(ax.px(1.2), ax.px(2.38), leg2);
      g.line([ax.px(1.2), ax.py(1.2), endX, ax.py(1.2)], P.cyan, 5.4, 1, false, true, false, 14);
      drawGlowDot(g, ax.px(1.2), ax.py(1.2), 7.5, P.gold, {a: leg2, glow: 10});
      safeText(g, 'CISPO: Same Upper Cap', ax.px(1.88), ax.py(1.02), 26, 'anchor', {
        color: P.cyan,
        a: leg2,
        weight: 700,
      });
    }
  }
}

// ---------------------------------------------------------------------------
// S34: CISPO Stop-Gradient Formula (Notes Eq. 18.9) + Valve + Ratio Spike Clamp
// ---------------------------------------------------------------------------

function s34_cispo_stopgrad_formula(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const eqW = on(b, 'eqIntro', 54);
  const sgA = on(b, 'stopgrad', 40);
  const logA = on(b, 'logpi', 40);
  const valveT = on(b, 'valve', 56);
  const directT = on(b, 'directGrad', 62);
  const bar3T = on(b, 'ratio3', 56);
  const bar60T = on(b, 'ratio60', 62);
  const clampT = on(b, 'clampCap', 68);

  // Top Stage: Single color-coded Notes Eq. 18.9 (write starts strictly from 0 at eqIntro)
  g.tex(`\\mathcal{L}_{\\mathrm{CISPO}} = -\\mathbb{E}_{i,t}\\!\\left[\\textcolor{${P.purple}}{\\mathrm{stopgrad}\\!\\left(\\min\\{r_t^{(i)}(\\theta),\\,\\epsilon_{\\mathrm{high}}\\}\\right)}\\,\\textcolor{${P.gold}}{\\hat{A}_i}\\,\\textcolor{${P.cyan}}{\\log \\pi_\\theta(y_t^{(i)} \\mid x, y_{<t}^{(i)})}\\right]`, 960, 132, 29, 'formula', {a: eqW > 0 ? 1 : 0, write: eqW});
  g.line([160, 214, 1760, 214], P.axis, 1.4, intro * 0.45);

  // ---------------- LEFT STAGE: Stop-Gradient One-Way Valve ----------------
  const lx0 = 110;
  const rx0 = 910;
  const topY = 395;
  const botY = 635;
  const midY = 515;

  // Source parameter node theta
  drawRing(g, lx0 + 48, midY, 42, P.white, {st: 2.8, a: intro, glow: 6, main: true});
  g.tex('\\theta', lx0 + 48, midY, 34, 'formula', {color: P.white, a: intro});

  // Multiplier combine node x
  const mulX = rx0 - 52;
  drawRing(g, mulX, midY, 34, P.gold, {st: 2.8, a: intro, glow: 8, main: true});
  g.tex('\\times', mulX, midY, 32, 'formula', {color: P.gold, a: intro});
  g.tex('\\hat{A}_i', mulX, midY - 72, 28, 'formula', {color: P.gold, a: intro * 0.92});
  g.line([mulX, midY - 50, mulX, midY - 36], P.gold, 2.2, intro * 0.9, true);

  // Upper Branch: Clamped Ratio + Purple Stop-Gradient Valve
  const upperA = mix(0.45, 1, sgA);
  g.bezier([lx0 + 88, midY - 14], [lx0 + 145, topY], [lx0 + 185, topY], [lx0 + 235, topY], P.purple, {
    st: 3.0,
    a: intro * upperA,
    arrow: true,
    main: true,
  });
  drawTintBox(g, lx0 + 240, topY - 46, 236, 92, P.purple, {
    a: intro * upperA,
    fillAlpha: 0.14,
    st: 2.6,
    glow: sgA * 8,
    main: true,
  });
  g.tex('\\min(r_t,\\,\\epsilon_{\\mathrm{high}})', lx0 + 358, topY, 24, 'formula', {
    color: P.white,
    a: intro * upperA,
  });

  // Stop-Gradient One-Way Valve Gate at x = lx0 + 555
  const valveX = lx0 + 558;
  g.line([lx0 + 478, topY, valveX - 28, topY], P.purple, 3.0, intro * upperA, false);
  g.line([valveX + 28, topY, mulX - 65, topY], P.purple, 3.0, intro * upperA, false);
  g.bezier([mulX - 65, topY], [mulX - 25, topY], [mulX - 18, midY - 42], [mulX - 24, midY - 26], P.purple, {
    st: 3.0,
    a: intro * upperA,
    arrow: true,
  });

  // Valve gate bars (double vertical shields + blocked backward gradient arrow)
  if (valveT > 0) {
    g.line([valveX - 10, topY - 40, valveX - 10, topY + 40], P.purple, 5.2, valveT, false, true, false, 12);
    g.line([valveX + 10, topY - 40, valveX + 10, topY + 40], P.purple, 5.2, valveT, false, true, false, 12);
    safeText(g, 'stopgrad', valveX, topY - 62, 24, 'anchor', {color: P.purple, a: valveT, weight: 700});
    // Blocked red/coral backward gradient arrow hitting the valve
    g.line([mulX - 72, topY + 34, valveX + 22, topY + 34], P.coral, 2.8, valveT * 0.9, true, false, true, 6);
    drawCross(g, valveX + 20, topY + 34, 12, P.coral, {st: 3.2, a: valveT, glow: 8});
    g.tex('\\nabla_\\theta = 0', valveX + 90, topY + 62, 22, 'formula', {color: P.coral, a: valveT * 0.95});
    safeText(g, 'Bounded Weight', lx0 + 358, topY - 68, 22, 'gloss', {color: P.gloss, a: valveT * 0.9});
  }

  // Lower Branch: Direct Log-Probability Gradient Flow
  const lowerA = mix(0.45, 1, logA);
  g.bezier([lx0 + 88, midY + 14], [lx0 + 145, botY], [lx0 + 185, botY], [lx0 + 235, botY], P.cyan, {
    st: 3.0,
    a: intro * lowerA,
    arrow: true,
    main: true,
  });
  drawTintBox(g, lx0 + 240, botY - 46, 300, 92, P.cyan, {
    a: intro * lowerA,
    fillAlpha: 0.14,
    st: 2.6,
    glow: mix(0, 10, directT),
    main: true,
  });
  g.tex('\\log \\pi_\\theta(y_t \\mid x, y_{<t})', lx0 + 390, botY, 24, 'formula', {
    color: P.white,
    a: intro * lowerA,
  });
  g.bezier([lx0 + 542, botY], [mulX - 30, botY], [mulX - 18, midY + 42], [mulX - 24, midY + 26], P.cyan, {
    st: 3.0,
    a: intro * lowerA,
    arrow: true,
  });

  // Glowing unobstructed backward gradient stream flowing right -> left back into theta!
  if (directT > 0) {
    const gradPts: Point[] = [
      [mulX - 42, botY + 56],
      [lx0 + 390, botY + 72],
      [lx0 + 78, botY + 44],
      [lx0 + 48, midY + 48],
    ];
    const smoothGrad = sampleSpline(gradPts, 14);
    const tip = drawPolylineProgress(g, smoothGrad, directT, P.cyan, {
      st: 4.2,
      a: 0.95,
      glow: 12,
      main: true,
    });
    if (tip) {
      drawGlowDot(g, tip[0], tip[1], 7, P.lightCyan, {a: directT, glow: 12});
    }
    safeText(g, 'Direct Gradient Flow', lx0 + 390, botY + 112, 24, 'anchor', {
      color: P.cyan,
      a: directT,
      weight: 700,
    });
  }

  // Vertical divider
  g.line([975, 258, 975, 790], P.axis, 1.4, intro * 0.4, false, false, true);

  // ---------------- RIGHT STAGE: Runaway Ratio Spike & Clamp Meter ----------------
  const mx0 = 1060;
  const mx1 = 1790;
  const baseY = 745;
  const ceilingY = 600; // visual height of eps_high = 1.2 cap
  const maxBarTop = 324;

  // Baseline axis
  g.line([mx0, baseY, mx1, baseY], P.gloss, 2.4, intro * 0.85, false, true);
  safeText(g, 'Importance Ratio Spikes', (mx0 + mx1) * 0.5, 250, 26, 'anchor', {
    color: P.white,
    a: intro * 0.92,
  });

  // Bar 1: 0.6 / 0.2 = 3
  const b1x = 1175;
  const bW = 148;
  const h3Full = 230; // reaches y = 515
  const hCap = baseY - ceilingY; // 145px
  if (bar3T > 0) {
    const hNow = mix(0, h3Full, bar3T);
    const [rawA, clampedA] = crossfade(clampT);
    // Unclamped gold bar (fades to clipped ghost above ceiling)
    if (rawA > 0) {
      g.gradRect([b1x, baseY - hNow, bW, hNow], P.orange, P.gold, {
        dir: 'y',
        line: P.gold,
        st: 1.8,
        a: rawA,
        glow: 6,
        main: true,
      });
    }
    if (clampedA > 0) {
      // Ghost excess above ceiling
      g.rect([b1x, baseY - h3Full, bW, h3Full - hCap], P.axis, 1.6, clampedA * 0.45, false, true);
      // Bounded cyan bar
      g.gradRect([b1x, ceilingY, bW, hCap], P.blue, P.cyan, {
        dir: 'y',
        line: P.cyan,
        st: 2.0,
        a: clampedA,
        glow: 8,
        main: true,
      });
    }
    g.tex('\\frac{0.6}{0.2} = 3', b1x + bW * 0.5, baseY + 52, 26, 'formula', {color: P.gold, a: bar3T});
  }

  // Bar 2: 0.6 / 0.01 = 60 (Dramatic runaway spike!)
  const b2x = 1505;
  const h60Full = baseY - maxBarTop; // 455px
  if (bar60T > 0) {
    const hNow = mix(0, h60Full, bar60T);
    const [rawA, clampedA] = crossfade(clampT);
    if (rawA > 0) {
      g.gradRect([b2x, baseY - hNow, bW, hNow], P.orange, P.coral, {
        dir: 'y',
        line: P.coral,
        st: 2.2,
        a: rawA,
        glow: 14,
        main: true,
      });
    }
    if (clampedA > 0) {
      // Ghost excess sliced off
      g.rect([b2x, maxBarTop, bW, ceilingY - maxBarTop], P.coral, 1.8, clampedA * 0.35, false, true);
      drawCross(g, b2x + bW * 0.5, (maxBarTop + ceilingY) * 0.5, 18, P.coral, {
        st: 3.0,
        a: clampedA * 0.72,
        glow: 6,
      });
      // Bounded cyan bar
      g.gradRect([b2x, ceilingY, bW, hCap], P.blue, P.cyan, {
        dir: 'y',
        line: P.cyan,
        st: 2.2,
        a: clampedA,
        glow: 10,
        main: true,
      });
    }
    g.tex('\\frac{0.6}{0.01} = 60', b2x + bW * 0.5, baseY + 52, 26, 'formula', {color: P.coral, a: bar60T});
    if (bar60T > 0.7) {
      const peakA = ease((bar60T - 0.7) / 0.3) * (1 - clampT);
      if (peakA > 0) {
        safeText(g, '60x Spike', b2x + bW * 0.5, maxBarTop - 24, 23, 'number', {
          color: P.coral,
          a: peakA,
          weight: 700,
        });
      }
    }
  }

  // Luminous Cyan/Gold Clamp Ceiling Blade sweeping across at clampCap (smooth dual-layer transition)
  const capIdleA = intro * 0.35 * (1 - clampT);
  if (capIdleA > 0) {
    g.line([mx0, ceilingY, mx1, ceilingY], P.gold, 2.0, capIdleA, false, false, true, 0);
  }
  if (clampT > 0) {
    const capEnd = mix(mx0, mx1, clampT);
    g.line([mx0, ceilingY, capEnd, ceilingY], P.gold, 4.0, clampT, false, true, false, 12);
  }
  g.tex('\\epsilon_{\\mathrm{high}}', mx0 - 30, ceilingY, 26, 'formula', {
    color: P.gold,
    a: intro * mix(0.4, 1, clampT),
  });
  if (clampT > 0.3) {
    safeText(g, 'Clamped', mx1 - 54, ceilingY - 24, 24, 'anchor', {
      color: P.cyan,
      a: ease((clampT - 0.3) / 0.7),
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// S35: Open Clipping Frontier — 3D cinema3d.ts Hero Design-Space Manifold
// ---------------------------------------------------------------------------

function s35_open_clipping_frontier(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const ppoA = on(b, 'ppoAxis', 44);
  const cispoA = on(b, 'cispoAxis', 44);
  const hybridT = on(b, 'hybrids', 68);
  const asymT = on(b, 'asym', 64);
  const frontierA = on(b, 'frontier', 54);

  // Silky deterministic 3D orbit (strictly via makeCam3D projection — zero 2D g.camera jitter!)
  const orbitU = ease(clamp(b.frame / b.row.frames));
  const cam = makeCam3D({
    yaw: mix(-0.74, -0.46, orbitU),
    pitch: 0.32,
    dist: 5.8,
    cx: 960,
    cy: 435,
    scale: 1620,
    target: [0, 0, 0.32],
    lightDir: [0.45, -0.52, 0.72],
  });

  // Design-space height surface z(x, y): stability & long-horizon reasoning landscape
  const zFn = (x: number, y: number): number => {
    const ppoPeak = 0.42 * Math.exp(-((x - 0.95) ** 2 + (y + 0.72) ** 2) * 0.95);
    const cispoPeak = 0.52 * Math.exp(-((x + 0.85) ** 2 + (y - 0.95) ** 2) * 0.92);
    const hybridRidge = 0.76 * Math.exp(-((x - 0.42) ** 2 + (y - 0.45) ** 2) * 0.72);
    return 0.14 + ppoPeak + cispoPeak + hybridRidge;
  };

  // Base 3D Grid + Axes (monumental 3B1B stage scale)
  drawGrid3D(g, cam, {
    xRange: [-1.55, 1.55],
    yRange: [-1.55, 1.55],
    z: 0,
    stepX: 0.516,
    stepY: 0.516,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.30,
    borderAlpha: intro * 0.76,
    st: 1.3,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [-1.55, 1.65],
    yRange: [-1.55, 1.65],
    zRange: [0, 1.15],
    origin: [-1.55, -1.55, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.85,
    st: 2.3,
    main: true,
  });

  // Translucent 3D Frontier Manifold Surface
  drawSurface3D(g, cam, zFn, [-1.5, 1.5], [-1.5, 1.5], {
    nu: 20,
    nv: 20,
    color: P.blue,
    color2: P.cyan,
    wireColor: P.lightCyan,
    wireSt: 0.7,
    a: intro * 0.60,
    shadeStrength: 0.55,
    yMaxScreen: 850,
    main: true,
  });

  // Axis Endpoints Projected Labels (smooth dual-layer color crossfade, crisp offset off wireframe)
  const pXEnd = cam.project([1.74, -1.55, 0]);
  const pYEnd = cam.project([-1.55, 1.74, 0]);
  const pZEnd = cam.project([-1.55, -1.55, 1.24]);
  if (pXEnd.visible) {
    const [xDim, xHi] = crossfade(ppoA);
    const px = pXEnd.x + 12;
    const py = Math.min(820, pXEnd.y + 42);
    safeText(g, 'Trust Region (PPO)', px, py, 24, 'anchor', {color: P.gloss, a: intro * 0.72 * xDim, weight: 700});
    safeText(g, 'Trust Region (PPO)', px, py, 24, 'anchor', {color: P.coral, a: intro * xHi, weight: 700});
  }
  if (pYEnd.visible) {
    const [yDim, yHi] = crossfade(cispoA);
    const px = pYEnd.x - 108;
    const py = Math.min(820, pYEnd.y + 20);
    safeText(g, 'Weight Cap (CISPO)', px, py, 24, 'anchor', {color: P.gloss, a: intro * 0.72 * yDim, weight: 700});
    safeText(g, 'Weight Cap (CISPO)', px, py, 24, 'anchor', {color: P.cyan, a: intro * yHi, weight: 700});
  }
  if (pZEnd.visible) {
    safeText(g, 'Stability', pZEnd.x - 18, Math.max(76, pZEnd.y - 26), 23, 'gloss', {
      color: P.gold,
      a: intro * 0.9,
    });
  }

  // Helper to draw a vertical 3D beacon pin from base plane to manifold surface
  const drawBeacon = (
    x: number,
    y: number,
    color: string,
    labelTxt: string,
    a: number,
    r = 9.5,
    labelDy = -28,
    labelDx = 0,
  ) => {
    if (a <= 0) return;
    const z = zFn(x, y);
    const p0 = cam.project([x, y, 0]);
    const p1 = cam.project([x, y, z]);
    if (!p0.visible || !p1.visible) return;
    g.line([p0.x, p0.y, p1.x, p1.y], color, 2.4, a * 0.78, false, false, true, 4);
    g.dot(p0.x, p0.y, 4.5, color, a * 0.7);
    drawGlowDot(g, p1.x, p1.y, r, color, {a, glow: 14});
    if (labelTxt) {
      safeText(g, labelTxt, p1.x + labelDx, Math.max(70, p1.y + labelDy), 25, 'anchor', {
        color,
        a,
        weight: 700,
      });
    }
  };

  // Landmark 1: PPO / GRPO Beacon (offset cleanly right of golden ridge curve)
  drawBeacon(0.95, -0.72, P.coral, 'PPO / GRPO', intro * mix(0.55, 1, ppoA), 10.5, -36, 76);

  // Landmark 2: CISPO Beacon
  drawBeacon(-0.85, 0.95, P.cyan, 'CISPO', intro * mix(0.55, 1, cispoA), 11, -34);

  // Hybrid Frontier Ridge Curve + Asymmetric Variant Constellation
  if (hybridT > 0) {
    // 3D curve bridging PPO -> Hybrid Peak -> CISPO
    const bridgePts: Vec3[] = [];
    const steps = 36;
    for (let i = 0; i <= steps; i++) {
      const f = (i / steps) * hybridT;
      const bx = mix(0.95, -0.85, f) + Math.sin(f * Math.PI) * 0.42;
      const by = mix(-0.72, 0.95, f) + Math.sin(f * Math.PI) * 0.38;
      bridgePts.push([bx, by, zFn(bx, by) + 0.025]);
    }
    drawCurve3D(g, cam, bridgePts, P.gold, {st: 3.6, a: 0.92, glow: 10, main: false});

    // Emerging hybrid star nodes across the upper-right frontier
    const hybrids: readonly [number, number, string, string][] = [
      [0.42, 0.45, P.gold, 'Hybrid Frontier'],
      [0.14, 0.72, P.green, ''],
      [0.68, 0.16, P.purple, ''],
      [-0.20, 0.92, P.lightCyan, ''],
      [0.62, 0.74, P.magenta, ''],
      [-0.10, 0.34, P.gold, ''],
      [0.92, 0.48, P.orange, ''],
    ];
    hybrids.forEach(([hx, hy, col, lbl], idx) => {
      const ha = clamp((hybridT * 1.25 - idx * 0.11) / 0.28);
      if (ha <= 0) return;
      drawBeacon(hx, hy, col, lbl, ha, idx === 0 ? 12 : 8, -36);
    });
  }

  // Asymmetric Bound Exploration Contour Ring on the hybrid plateau
  if (asymT > 0) {
    const ringPts: Vec3[] = [];
    const segs = 44;
    for (let i = 0; i <= segs; i++) {
      const th = (i / segs) * Math.PI * 2 * asymT;
      const rx = 0.42 + Math.cos(th) * 0.56;
      const ry = 0.45 + Math.sin(th) * 0.50;
      ringPts.push([rx, ry, zFn(rx, ry) + 0.03]);
    }
    drawCurve3D(g, cam, ringPts, P.purple, {st: 2.8, a: asymT * 0.88, dashed: true, glow: 8});
  }

  // Minimal Top-Center Frontier Title (only after frontier cue)
  if (frontierA > 0) {
    safeText(g, 'Open Clipping Frontier', 960, 88, 34, 'anchor', {
      color: P.gold,
      a: frontierA,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// S36: Direct Answer vs. Chain of Thought Thinking Tokens
// ---------------------------------------------------------------------------

function s36_direct_answer_vs_thinking(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const directA = on(b, 'direct', 38);
  const promptA = on(b, 'promptX', 38);
  const answerA = on(b, 'answerY', 42);
  const cotT = on(b, 'cot', 52);
  const thinkT = on(b, 'thinkZ', 82);
  const markerA = on(b, 'markers', 42);
  const taglessT = on(b, 'tagless', 54);

  const tokenH = 82;
  const topY = 235;
  const botY = 555;

  // ---------------- UPPER LANE: Direct Answer ----------------
  const topLaneA = intro * mix(0.55, 1, directA);
  safeText(g, 'Direct Answer', 148, topY - 46, 26, 'anchor', {
    color: P.gloss,
    a: topLaneA,
    align: 'left',
    weight: 700,
  });

  // Prompt tokens x_1, x_2, ..., x_l
  const pLabels = [{latex: 'x_1'}, {latex: 'x_2'}, {latex: '\\dots'}, {latex: 'x_\\ell'}];
  const pW = 94;
  const pGap = 14;
  const pStartX = 148;
  pLabels.forEach(({latex: tex}, i) => {
    const x = pStartX + i * (pW + pGap);
    const a = intro * mix(0.5, 1, promptA);
    drawTintBox(g, x, topY, pW, tokenH, P.cyan, {a, fillAlpha: 0.16, st: 2.4, glow: 4, main: true});
    g.tex(tex, x + pW * 0.5, topY + tokenH * 0.5, 28, 'formula', {color: P.white, a});
  });
  const pEndX = pStartX + pLabels.length * (pW + pGap) - pGap; // 566

  // Direct jump bridge across empty black space
  const yStartX = 1420;
  if (answerA > 0) {
    g.bezier(
      [pEndX + 18, topY + tokenH * 0.5],
      [820, topY - 12],
      [1140, topY - 12],
      [yStartX - 18, topY + tokenH * 0.5],
      P.gloss,
      {st: 3.0, a: answerA * 0.85, t: answerA, arrow: true, dashed: true},
    );
    g.tex('1 + 1 \\;\\longrightarrow\\; 2', 990, topY - 22, 26, 'formula', {
      color: P.gloss,
      a: answerA * 0.82,
    });
  }

  // Answer tokens y_1, ..., y_k
  const yLabels = [{latex: 'y_1'}, {latex: '\\dots'}, {latex: 'y_k'}];
  const yW = 104;
  yLabels.forEach(({latex: tex}, i) => {
    const x = yStartX + i * (yW + pGap);
    const a = intro * mix(0.2, 1, answerA);
    drawTintBox(g, x, topY, yW, tokenH, P.green, {a, fillAlpha: 0.16, st: 2.4, glow: answerA * 6, main: true});
    g.tex(tex, x + yW * 0.5, topY + tokenH * 0.5, 28, 'formula', {color: P.white, a});
  });

  // Subtle ribbon linking upper prompt to lower Chain of Thought prompt
  if (cotT > 0) {
    g.zoomRibbon([pStartX, pEndX, topY + tokenH + 6], [pStartX, pEndX - 60, botY - 6], P.cyan, {
      fill2: P.gold,
      line: P.cyan,
      st: 1.4,
      a: cotT * 0.45,
      fillAlpha: 0.12,
      t: cotT,
      main: false,
    });
  }

  // ---------------- LOWER LANE: Chain of Thought ----------------
  if (cotT > 0) {
    safeText(g, 'Chain of Thought', 148, botY - 46, 28, 'anchor', {
      color: P.gold,
      a: cotT,
      align: 'left',
      weight: 700,
    });

    // Compact prompt tokens on lower lane
    const lpW = 80;
    const lpGap = 10;
    pLabels.forEach(({latex: tex}, i) => {
      const x = pStartX + i * (lpW + lpGap);
      drawTintBox(g, x, botY, lpW, tokenH, P.cyan, {a: cotT, fillAlpha: 0.16, st: 2.2, main: true});
      g.tex(tex, x + lpW * 0.5, botY + tokenH * 0.5, 25, 'formula', {color: P.white, a: cotT});
    });

    // Optional <think> and </think> markers (bright on markers, gracefully dim on tagless)
    const tagAlpha = markerA * mix(1, 0.24, taglessT);
    const openTagX = 564;
    const closeTagX = 1358;
    if (tagAlpha > 0) {
      drawTintBox(g, openTagX - 54, botY + 12, 108, 58, P.purple, {
        a: tagAlpha,
        fillAlpha: 0.14,
        st: 2.0,
        dashed: true,
        main: false,
      });
      g.text('<think>', openTagX, botY + 41, 20, 'sample', {
        color: P.purple,
        a: tagAlpha,
        font: 'mono',
      });

      drawTintBox(g, closeTagX - 58, botY + 12, 116, 58, P.purple, {
        a: tagAlpha,
        fillAlpha: 0.14,
        st: 2.0,
        dashed: true,
        main: false,
      });
      g.text('</think>', closeTagX, botY + 41, 20, 'sample', {
        color: P.purple,
        a: tagAlpha,
        font: 'mono',
      });
    }

    // Golden Thinking Tokens z_1 ... z_n streaming in sequentially!
    const zLabels = [{latex: 'z_1'}, {latex: 'z_2'}, {latex: 'z_3'}, {latex: 'z_4'}, {latex: '\\dots'}, {latex: 'z_n'}];
    const zW = 92;
    const zGap = 14;
    const zStartX = 640;
    zLabels.forEach(({latex: tex}, i) => {
      const tokA = clamp((thinkT * 1.25 - i * 0.14) / 0.28);
      if (tokA <= 0) return;
      const x = zStartX + i * (zW + zGap);
      drawTintBox(g, x, botY, zW, tokenH, P.gold, {
        a: tokA,
        fillAlpha: 0.18,
        st: 2.6,
        glow: 10 * tokA,
        main: true,
      });
      g.tex(tex, x + zW * 0.5, botY + tokenH * 0.5, 28, 'formula', {color: P.white, a: tokA});

      // Delicate autoregressive forward step arc z_i -> z_{i+1}
      if (i < zLabels.length - 1) {
        const nextA = clamp((thinkT * 1.25 - (i + 1) * 0.14) / 0.28);
        if (nextA > 0) {
          const x0 = x + zW * 0.5;
          const x1 = x + zW + zGap + zW * 0.5;
          g.bezier([x0, botY - 4], [x0 + 18, botY - 38], [x1 - 18, botY - 38], [x1, botY - 4], P.gold, {
            st: 2.0,
            a: nextA * 0.75,
            t: nextA,
            arrow: true,
          });
        }
      }
    });

    // Underbrace / label under thinking tokens
    if (thinkT > 0.3) {
      const zEndX = zStartX + zLabels.length * (zW + zGap) - zGap;
      const brA = ease((thinkT - 0.3) / 0.7);
      g.line([zStartX + 8, botY + tokenH + 22, zEndX - 8, botY + tokenH + 22], P.gold, 2.2, brA * 0.85);
      safeText(g, 'Thinking Tokens', (zStartX + zEndX) * 0.5, botY + tokenH + 54, 25, 'anchor', {
        color: P.gold,
        a: brA,
        weight: 700,
      });
    }

    // Final Answer tokens on lower lane
    const lyStartX = 1440;
    const lyW = 98;
    yLabels.forEach(({latex: tex}, i) => {
      const x = lyStartX + i * (lyW + 12);
      const a = cotT * mix(0.45, 1, thinkT);
      drawTintBox(g, x, botY, lyW, tokenH, P.green, {a, fillAlpha: 0.18, st: 2.6, glow: 8 * thinkT, main: true});
      g.tex(tex, x + lyW * 0.5, botY + tokenH * 0.5, 27, 'formula', {color: P.white, a});
    });

    // Tagless variant note (Qwen / DeepSeek)
    if (taglessT > 0) {
      safeText(g, 'Qwen / DeepSeek: Optional Tags', 960, 760, 24, 'gloss', {
        color: P.purple,
        a: taglessT * 0.92,
      });
    }
  }
}

// ---------------------------------------------------------------------------
// S37: Roger's Tennis Balls CoT (Notes §18.1) + Transformer Attention Arcs
// ---------------------------------------------------------------------------

function s37_roger_tennis_balls_cot(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const ballsA = on(b, 'fiveBalls', 44);
  const cansA = on(b, 'twoCans', 48);
  const traceA = on(b, 'traceZ', 40);
  const mulT = on(b, 'mul', 58);
  const addT = on(b, 'add', 58);
  const ansA = on(b, 'ans11', 46);
  const compA = on(b, 'compute', 44);
  const memA = on(b, 'scratchpad', 44);

  // ---------------- LEFT VISUAL WORLD: Vector Balls & Cans ----------------
  drawTintBox(g, 92, 130, 620, 660, P.axis, {
    a: intro * 0.55,
    fillAlpha: 0.04,
    st: 1.6,
    main: true,
  });
  safeText(g, 'Roger Starts With', 402, 170, 25, 'gloss', {color: P.gloss, a: intro * 0.9});

  // 5 luminous green tennis balls (3 top + 2 bottom)
  const b5A = intro * mix(0.35, 1, ballsA);
  const ballPos: readonly Point[] = [
    [206, 255],
    [296, 255],
    [386, 255],
    [251, 340],
    [341, 340],
  ];
  ballPos.forEach(([bx, by], i) => {
    const ba = clamp((b5A * 1.25 - i * 0.08) / 0.3);
    drawTennisBall(g, bx, by, 30, ba, true);
  });
  g.tex('\\textcolor{' + P.green + '}{5}', 548, 296, 52, 'number', {a: b5A});

  // Horizontal subtle divider inside left panel
  g.line([135, 424, 670, 424], P.axis, 1.4, intro * 0.45, false, false, true);

  // 2 sleek golden cans of 3 balls each
  const c2A = intro * mix(0.25, 1, cansA);
  drawTennisCan(g, 190, 470, 114, 260, c2A);
  drawTennisCan(g, 340, 470, 114, 260, c2A);
  g.tex('\\textcolor{' + P.gold + '}{2 \\times 3}', 574, 600, 44, 'formula', {a: c2A});

  // ---------------- RIGHT STAGE: Autoregressive Attention & Scratchpad ----------------
  const tapeY = 470;
  const tokH = 84;

  // Prompt Tokens on the Tape
  const promptToks: readonly {x: number; w: number; tex: string; col: string; cx: number}[] = [
    {x: 780, w: 86, tex: '5', col: P.green, cx: 823},
    {x: 882, w: 120, tex: '2\\text{ cans}', col: P.gold, cx: 942},
    {x: 1018, w: 106, tex: '3\\text{ ea.}', col: P.gold, cx: 1071},
  ];
  promptToks.forEach(tk => {
    drawTintBox(g, tk.x, tapeY, tk.w, tokH, tk.col, {
      a: intro * mix(0.45, 1, traceA),
      fillAlpha: 0.14,
      st: 2.2,
      main: true,
    });
    g.tex(tk.tex, tk.cx, tapeY + tokH * 0.5, 25, 'formula', {
      color: P.white,
      a: intro * mix(0.45, 1, traceA),
    });
  });

  // Thinking Token Cell 1: 2 x 3 = 6 (with glowing Attention Arcs from 2 cans & 3 ea.)
  const cell1X = 1152;
  const cell1W = 212;
  const cell1Cx = cell1X + cell1W * 0.5;
  if (mulT > 0) {
    drawTintBox(g, cell1X, tapeY, cell1W, tokH, P.gold, {
      a: mulT,
      fillAlpha: 0.18,
      st: 2.8,
      glow: 10 * mulT,
      main: true,
    });
    g.tex('2 \\times 3 = \\textcolor{' + P.gold + '}{6}', cell1Cx, tapeY + tokH * 0.5, 28, 'formula', {
      a: mulT,
    });

    // Transformer Attention Arcs sweeping overhead into Cell 1
    g.bezier([942, tapeY - 6], [965, 315], [cell1Cx - 50, 315], [cell1Cx - 16, tapeY - 6], P.gold, {
      st: 2.8,
      a: mulT * 0.9,
      t: mulT,
      arrow: true,
      glow: 8,
    });
    g.bezier([1071, tapeY - 6], [1100, 365], [cell1Cx - 25, 365], [cell1Cx - 4, tapeY - 6], P.orange, {
      st: 2.6,
      a: mulT * 0.85,
      t: mulT,
      arrow: true,
      glow: 6,
    });
  }

  // Thinking Token Cell 2: 5 + 6 = 11 (Attends back to 5 and cached 6!)
  const cell2X = 1392;
  const cell2W = 224;
  const cell2Cx = cell2X + cell2W * 0.5;
  if (addT > 0) {
    drawTintBox(g, cell2X, tapeY, cell2W, tokH, P.cyan, {
      a: addT,
      fillAlpha: 0.18,
      st: 2.8,
      glow: 10 * addT,
      main: true,
    });
    g.tex('5 + \\textcolor{' + P.gold + '}{6} = \\textcolor{' + P.cyan + '}{11}', cell2Cx, tapeY + tokH * 0.5, 28, 'formula', {
      a: addT,
    });

    // Long Attention Arc from token '5' -> Cell 2
    g.bezier([823, tapeY - 6], [910, 180], [1400, 180], [cell2Cx - 18, tapeY - 6], P.green, {
      st: 3.0,
      a: addT * 0.92,
      t: addT,
      arrow: true,
      glow: 8,
    });
    // Short Attention Arc from cached '6' -> Cell 2
    g.bezier([cell1Cx + 42, tapeY - 6], [cell1Cx + 95, 345], [cell2Cx - 35, 345], [cell2Cx - 4, tapeY - 6], P.cyan, {
      st: 3.0,
      a: addT * 0.95,
      t: addT,
      arrow: true,
      glow: 10,
    });
    safeText(g, 'Attention Arcs', 1175, 198, 23, 'gloss', {color: P.lightCyan, a: addT * 0.9});
  }

  // Final Answer Token: a = 11
  const ansX = 1644;
  const ansW = 168;
  if (ansA > 0) {
    drawTintBox(g, ansX, tapeY, ansW, tokH, P.green, {
      a: ansA,
      fillAlpha: 0.22,
      st: 3.2,
      glow: 14 * ansA,
      main: true,
    });
    g.tex('a = 11', ansX + ansW * 0.5, tapeY + tokH * 0.5, 32, 'formula', {
      color: P.green,
      a: ansA,
    });
  }

  // Dual Transformer Resources Below Tape (Sequential Compute + Scratchpad Memory)
  if (compA > 0) {
    drawTintBox(g, 780, 648, 490, 118, P.cyan, {
      a: compA,
      fillAlpha: 0.11,
      st: 2.2,
      glow: 6,
      main: true,
    });
    safeText(g, 'Sequential Compute', 1025, 686, 25, 'anchor', {color: P.cyan, a: compA, weight: 700});
    g.tex('t_1 \\to t_2 \\to \\dots \\to t_n', 1025, 730, 24, 'formula', {color: P.gloss, a: compA});
  }
  if (memA > 0) {
    drawTintBox(g, 1304, 648, 508, 118, P.gold, {
      a: memA,
      fillAlpha: 0.11,
      st: 2.2,
      glow: 6,
      main: true,
    });
    safeText(g, 'Scratchpad Memory', 1558, 686, 25, 'anchor', {color: P.gold, a: memA, weight: 700});
    g.tex('\\text{Cache } 6 \\;\\Rightarrow\\; 5 + 6 = 11', 1558, 730, 24, 'formula', {color: P.gloss, a: memA});
  }
}

// ---------------------------------------------------------------------------
// S38: Few-Shot CoT (Wei et al., 2022) -> Zero-Shot CoT (Kojima et al., 2022)
// ---------------------------------------------------------------------------

function s38_few_shot_and_zero_shot_cot(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const weiA = on(b, 'wei', 38);
  const demosT = on(b, 'demos', 68);
  const queryA = on(b, 'newQuery', 42);
  const liftA = on(b, 'lifted', 46);
  const kojimaT = on(b, 'kojima', 54);
  const [liftOut, kojimaIn] = phaseSwap(kojimaT);
  const dropT = on(b, 'dropDemos', 56);
  const phraseA = on(b, 'phrase', 48);
  const boostT = on(b, 'boost', 76);

  // ---------------- LEFT PANEL: Few-Shot CoT (Wei et al., 2022) ----------------
  const lx = 96;
  const lw = 720;
  const leftFade = mix(1, 0.55, dropT);
  safeText(g, 'Few-Shot CoT', lx + lw * 0.5, 108, 34, 'anchor', {
    color: P.cyan,
    a: intro * mix(0.6, 1, weiA) * leftFade,
    weight: 700,
  });
  safeText(g, 'Wei et al., 2022', lx + lw * 0.5, 148, 22, 'gloss', {
    color: P.gloss,
    a: intro * weiA * leftFade * 0.9,
  });

  // 3 Stacked Worked Demonstrations: (x^(j), z^(j), a^(j))
  const demoDim = mix(1, 0.16, dropT);
  for (let j = 0; j < 3; j++) {
    const da = intro * mix(0.25, 1, clamp((demosT * 1.3 - j * 0.22) / 0.45)) * demoDim;
    const ry = 204 + j * 124;
    const rh = 92;
    // x^(j)
    drawTintBox(g, lx, ry, 168, rh, P.cyan, {a: da, fillAlpha: 0.15, st: 2.2, main: true});
    g.tex(`x^{(${j + 1})}`, lx + 84, ry + rh * 0.5, 28, 'formula', {color: P.white, a: da});
    // z^(j)
    drawTintBox(g, lx + 184, ry, 364, rh, P.gold, {a: da, fillAlpha: 0.15, st: 2.2, main: true});
    g.tex(`z^{(${j + 1})}`, lx + 366, ry + rh * 0.5, 28, 'formula', {color: P.gold, a: da});
    // a^(j)
    drawTintBox(g, lx + 564, ry, 156, rh, P.green, {a: da, fillAlpha: 0.15, st: 2.2, main: true});
    g.tex(`a^{(${j + 1})}`, lx + 642, ry + rh * 0.5, 28, 'formula', {color: P.green, a: da});

    // Subtle strike line when demonstrations are dropped for Zero-Shot
    if (dropT > 0.1) {
      const sEnd = mix(lx - 8, lx + lw + 8, dropT);
      g.line([lx - 8, ry + rh * 0.5, sEnd, ry + rh * 0.5], P.coral, 2.4, dropT * 0.65, false, false, true);
    }
  }

  // New Query Row at bottom of left panel
  const qy = 616;
  const qa = intro * mix(0.2, 1, queryA) * leftFade;
  drawTintBox(g, lx, qy, 168, 96, P.cyan, {a: qa, fillAlpha: 0.20, st: 2.8, glow: 6, main: true});
  g.tex('x', lx + 84, qy + 48, 32, 'formula', {color: P.white, a: qa});
  drawTintBox(g, lx + 184, qy, 364, 96, P.gold, {a: qa * 0.85, fillAlpha: 0.06, st: 2.2, dashed: true, main: true});
  g.tex('z \\;\\text{(generated)}', lx + 366, qy + 48, 25, 'formula', {color: P.gold, a: qa * 0.85});
  drawTintBox(g, lx + 564, qy, 156, 96, P.green, {a: qa * 0.85, fillAlpha: 0.06, st: 2.2, dashed: true, main: true});
  g.tex('a', lx + 642, qy + 48, 30, 'formula', {color: P.green, a: qa * 0.85});

  // ---------------- INTERIM RIGHT PANEL: Few-Shot Reasoning Lift (phaseSwaps cleanly into Zero-Shot) ----------------
  const rx = 1054;
  const rw = 770;
  const domainA = liftA * liftOut;
  if (domainA > 0) {
    const domains: readonly {label: string; col: string; y: number}[] = [
      {label: 'Arithmetic Reasoning', col: P.cyan, y: 270},
      {label: 'Symbolic Reasoning', col: P.gold, y: 410},
      {label: 'Commonsense Reasoning', col: P.green, y: 550},
    ];
    domains.forEach((d, i) => {
      const da = domainA * clamp((liftA * 1.4 - i * 0.2) / 0.45);
      if (da <= 0) return;
      g.bezier([lx + lw + 18, 435], [925, d.y + 40], [990, d.y + 40], [rx + 14, d.y + 40], d.col, {
        st: 2.6,
        a: da * 0.85,
        t: da,
        arrow: true,
        glow: 6,
      });
      drawTintBox(g, rx + 26, d.y, 490, 82, d.col, {a: da, fillAlpha: 0.14, st: 2.4, glow: 6, main: true});
      safeText(g, d.label, rx + 271, d.y + 41, 26, 'anchor', {color: d.col, a: da, weight: 700});
    });
  }

  // ---------------- CENTER BRIDGE ARROW ----------------
  if (kojimaIn > 0) {
    g.bezier([848, 435], [910, 410], [960, 410], [1022, 435], P.gold, {
      st: 3.6,
      a: kojimaIn,
      t: kojimaIn,
      arrow: true,
      glow: 10,
      main: true,
    });
    safeText(g, '0 Demos', 935, 386, 22, 'anchor', {color: P.gold, a: dropT});
  }

  // ---------------- RIGHT PANEL: Zero-Shot CoT (Kojima et al., 2022) ----------------
  if (kojimaIn > 0) {
    safeText(g, 'Zero-Shot CoT', rx + rw * 0.5, 108, 34, 'anchor', {
      color: P.gold,
      a: kojimaIn,
      weight: 700,
    });
    safeText(g, 'Kojima et al., 2022', rx + rw * 0.5, 148, 22, 'gloss', {
      color: P.gloss,
      a: kojimaIn * 0.9,
    });

    // Prompt x + Golden Trigger Phrase
    drawTintBox(g, rx, 212, 134, 96, P.cyan, {a: kojimaIn, fillAlpha: 0.18, st: 2.6, main: true});
    g.tex('x', rx + 67, 260, 32, 'formula', {color: P.white, a: kojimaIn});

    const pBoxA = mix(0.25, 1, phraseA);
    drawTintBox(g, rx + 154, 212, 616, 96, P.gold, {
      a: kojimaIn * pBoxA,
      fillAlpha: 0.18,
      st: 3.2,
      glow: 14 * phraseA,
      main: true,
    });
    safeText(g, '"Let\'s think step by step"', rx + 462, 260, 32, 'anchor', {
      color: P.gold,
      a: kojimaIn * pBoxA,
      weight: 700,
    });

    // Accuracy Gain Staircase (+5% -> +10% -> +20%+)
    const baseY = 740;
    const stairX0 = rx + 60;
    const stairX1 = rx + rw - 40;
    g.line([stairX0, baseY, stairX1, baseY], P.gloss, 2.2, kojimaIn * 0.85, false, true);
    safeText(g, 'Accuracy Boost', (stairX0 + stairX1) * 0.5, 782, 24, 'gloss', {
      color: P.gloss,
      a: kojimaIn * mix(0.4, 1, boostT),
    });

    const barsSpec: readonly {x: number; h: number; lbl: string; c1: string; c2: string}[] = [
      {x: rx + 115, h: 115, lbl: '+5%', c1: P.blue, c2: P.cyan},
      {x: rx + 330, h: 205, lbl: '+10%', c1: P.cyan, c2: P.green},
      {x: rx + 545, h: 325, lbl: '+20%+', c1: P.green, c2: P.gold},
    ];
    barsSpec.forEach((bs, idx) => {
      const bt = clamp((boostT * 1.35 - idx * 0.24) / 0.5);
      if (bt <= 0) return;
      const curH = mix(0, bs.h, ease(bt));
      g.gradRect([bs.x, baseY - curH, 130, curH], bs.c1, bs.c2, {
        dir: 'y',
        line: bs.c2,
        st: 2.2,
        a: bt,
        glow: idx === 2 ? 12 : 6,
        main: true,
      });
      safeText(g, bs.lbl, bs.x + 65, baseY - curH - 26, 28, 'number', {
        color: bs.c2,
        a: bt,
        weight: 700,
      });
    });
  }
}

// ---------------------------------------------------------------------------
// S39: Question #3 — Why Does SFT on Clean Human Solutions Stall?
// CRITICAL: kind="question", holdFrames=180.
// Keep (880..1040, 770..885) SPOTLESS PURE BLACK for the #FFD43B countdown arc!
// All artwork strictly y <= 750. Zero custom timer arc.
// ---------------------------------------------------------------------------

function s39_why_sft_reasoning_stalls_question(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const sftA = on(b, 'sftIntro', 44);
  const dataT = on(b, 'cleanDataset', 58);
  const ceA = on(b, 'ceLoss', 46);
  const wallT = on(b, 'wall', 68);
  const qA = on(b, 'question', 48);

  // Top-center Question Prompt (kind="question", 41 chars <= 48, pure gold)
  if (qA > 0) {
    safeText(g, 'Why do clean human traces stall at scale?', 960, 88, 34, 'question', {
      color: P.gold,
      a: qA,
      weight: 700,
    });
  }

  // ---------------- LEFT STAGE: Clean Human Traces -> SFT Cross-Entropy Tower ----------------
  const pipeX = 110;
  const pipeY = 210;
  safeText(g, 'Supervised Fine-Tuning', 435, 170, 27, 'anchor', {
    color: P.cyan,
    a: intro * mix(0.65, 1, sftA),
    weight: 700,
  });

  // 4 Ruler-Straight Clean Human Trace Strips
  for (let i = 0; i < 4; i++) {
    const sy = pipeY + i * 74;
    const sa = intro * mix(0.35, 1, clamp((dataT * 1.3 - i * 0.16) / 0.4));
    drawTintBox(g, pipeX, sy, 315, 52, P.cyan, {a: sa, fillAlpha: 0.14, st: 2.0, main: true});
    // Perfectly linear step dots inside each clean trace
    for (let k = 0; k < 4; k++) {
      const dx = pipeX + 38 + k * 78;
      g.dot(dx, sy + 26, 6, P.lightCyan, sa * 0.9);
      if (k < 3) {
        g.line([dx + 8, sy + 26, dx + 70, sy + 26], P.cyan, 2.0, sa * 0.85, true);
      }
    }
  }
  safeText(g, 'Clean Human Traces', pipeX + 157, 535, 23, 'gloss', {
    color: P.lightCyan,
    a: intro * mix(0.5, 1, dataT),
  });

  // Flow Arrow into Cross-Entropy Loss Tower
  const towX = 515;
  const towY = 228;
  const towW = 246;
  const towH = 262;
  g.line([pipeX + 328, 358, towX - 16, 358], P.cyan, 3.2, intro * mix(0.5, 1, ceA), true, true, false, 6);

  // Cross-Entropy Loss Tower
  drawTintBox(g, towX, towY, towW, towH, P.blue, {
    a: intro * mix(0.5, 1, ceA),
    fillAlpha: 0.16,
    st: 2.6,
    glow: ceA * 8,
    main: true,
  });
  for (let l = 0; l < 4; l++) {
    const ly = towY + 34 + l * 54;
    g.gradRect([towX + 26, ly, towW - 52, 34], P.blue, P.cyan, {
      dir: 'x',
      line: P.lightCyan,
      st: 1.4,
      a: intro * mix(0.45, 0.92, ceA),
      main: false,
    });
  }
  safeText(g, 'Cross-Entropy Loss', towX + towW * 0.5, 535, 23, 'anchor', {
    color: P.cyan,
    a: intro * mix(0.5, 1, ceA),
    weight: 700,
  });
  if (ceA > 0) {
    g.tex('\\mathcal{L}_{\\mathrm{SFT}} = -\\sum_t \\log \\pi_\\theta(z_t^\\star)', 435, 625, 27, 'formula', {color: P.cyan, a: ceA});
  }

  // ---------------- RIGHT STAGE: Scaling Curve Hitting the Coral Wall ----------------
  // Strictly y <= 730 everywhere on canvas so (880..1040, 770..885) stays 100% pure black!
  const ax = createAxes2D({
    x0: 960,
    x1: 1760,
    y0: 660,
    y1: 205,
    xRange: [0, 10],
    yRange: [0, 100],
  });

  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [2, 4, 6, 8, 10],
    yTicks: [25, 50, 75, 100],
    xFmt: v => String(v),
    yFmt: v => `${v}%`,
    gridAlpha: 0.12,
    axisColor: P.gloss,
    main: true,
  });
  safeText(g, 'Accuracy', ax.x0 + 18, 174, 23, 'gloss', {color: P.gloss, a: intro, align: 'left'});
  safeText(g, 'Task Difficulty', 1660, 725, 23, 'gloss', {color: P.gloss, a: intro, align: 'right'});

  // SFT Performance Curve: climbs cleanly then flattens sharply at the Scaling Wall (~48%)
  const sftCurve = (x: number): number => 48 * (1 - Math.exp(-0.62 * x));
  const curveT = mix(0.42, 1, wallT);
  drawCurve2D(g, ax, sftCurve, {
    color: P.cyan,
    st: 4.8,
    a: intro,
    t: curveT,
    glow: 10,
    main: true,
  });

  // Unreachable Deep Reasoning Ideal (dashed gold reference above the wall)
  if (wallT > 0.25) {
    const dreamA = ease((wallT - 0.25) / 0.75);
    drawCurve2D(g, ax, x => 92 * (1 - Math.exp(-0.26 * x)), {
      color: P.gold,
      st: 2.6,
      a: dreamA * 0.6,
      t: dreamA,
      dashed: true,
      glow: 4,
      main: false,
    });
    safeText(g, 'Hard Reasoning', ax.px(8.2), ax.py(91), 23, 'gloss', {
      color: P.gold,
      a: dreamA * 0.85,
    });
  }

  // Coral Scaling Wall Barrier
  if (wallT > 0) {
    const wallX = ax.px(5.2);
    const ceilY = ax.py(48);
    // Vertical coral wall line + translucent coral saturation band on x >= 5.2
    g.poly(
      [
        [wallX, ax.y0],
        [wallX, ceilY],
        [ax.x1, ceilY],
        [ax.x1, ax.y0],
      ],
      {fill: P.coral, fillAlpha: 0.12, a: wallT, main: false},
    );
    g.line([wallX, ax.y0, wallX, ax.y1 + 12], P.coral, 3.6, wallT * 0.92, false, true, true, 12);
    g.line([wallX, ceilY, ax.x1, ceilY], P.coral, 3.4, wallT * 0.95, false, true, false, 10);
    drawGlowDot(g, wallX, ceilY, 8, P.coral, {a: wallT, glow: 12});
    safeText(g, 'Scaling Wall', ax.px(7.6), ax.py(56), 27, 'anchor', {
      color: P.coral,
      a: wallT,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// S40: Messy Thinking & SFT Limit — Fractured Straight Line vs Living Backtrack Maze
// ---------------------------------------------------------------------------

function s40_messy_thinking_and_sft_limit(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const sucT = on(b, 'succinct', 58);
  const messyT = on(b, 'messy', 110);
  const skepA = on(b, 'skeptic', 42);
  const backT = on(b, 'backtrack', 64);
  const checkT = on(b, 'check', 76);
  const hurtsA = on(b, 'hurts', 48);
  const beyondA = on(b, 'beyond', 48);

  // ---------------- UPPER TRACK: Succinct Clean Trace (Shatters on Obstacle) ----------------
  const uY = 235;
  const startX = 185;
  const goalX = 1715;
  const upperFade = mix(1, 0.58, hurtsA);

  safeText(g, 'Succinct Trace', 148, 122, 27, 'anchor', {
    color: P.cyan,
    a: intro * upperFade,
    align: 'left',
    weight: 700,
  });

  // Start x & Goal a on Upper Track
  drawGlowDot(g, startX, uY, 14, P.cyan, {a: intro * upperFade, glow: 8, main: true});
  g.tex('x', startX, uY - 38, 28, 'formula', {color: P.cyan, a: intro * upperFade});
  drawRing(g, goalX, uY, 18, P.axis, {st: 2.6, a: intro * upperFade, main: true});
  g.tex('a', goalX, uY - 40, 28, 'formula', {color: P.gloss, a: intro * upperFade});

  // 3 Geometric Obstacles blocking the straight path
  const obsXs = [740, 1085, 1405];
  obsXs.forEach(ox => {
    g.poly(
      [
        [ox - 24, uY - 62],
        [ox + 26, uY - 48],
        [ox + 18, uY + 58],
        [ox - 28, uY + 52],
      ],
      {fill: P.coral, line: P.coral, st: 2.2, a: intro * upperFade * 0.85, fillAlpha: 0.22, main: true},
    );
  });

  // Rigid cyan straight beam slamming into Obstacle 1 and shattering
  const hitX = obsXs[0] - 28;
  const beamEndX = mix(startX + 18, hitX, mix(0.28, 1, sucT));
  g.line([startX + 18, uY, beamEndX, uY], P.cyan, 4.4, intro * upperFade, false, true, false, 8);
  if (sucT > 0.72) {
    const shatterA = ease((sucT - 0.72) / 0.28) * upperFade;
    drawCross(g, hitX, uY, 18, P.coral, {st: 3.6, a: shatterA, glow: 12});
    // Dashed failed remainder
    g.line([hitX + 52, uY, goalX - 24, uY], P.axis, 2.0, shatterA * 0.45, false, false, true);
    safeText(g, 'Fails in One Shot', (obsXs[1] + obsXs[2]) * 0.5, uY - 82, 24, 'anchor', {
      color: P.coral,
      a: shatterA,
      weight: 700,
    });
  }

  // Horizontal subtle track separator
  g.line([140, 362, 1780, 362], P.axis, 1.4, intro * 0.45, false, false, true);

  // ---------------- LOWER TRACK: Living Messy Reasoning Trajectory ----------------
  const lY = 600;
  safeText(g, 'Actual Reasoning Trace', 148, 412, 28, 'anchor', {
    color: P.gold,
    a: intro * mix(0.4, 1, messyT),
    align: 'left',
    weight: 700,
  });

  // Start x & Goal a on Lower Track
  drawGlowDot(g, startX, lY, 14, P.cyan, {a: intro, glow: 8, main: true});
  g.tex('x', startX, lY - 40, 28, 'formula', {color: P.cyan, a: intro});

  // Matching 3 Obstacles in the lower maze
  const lowerObs: readonly [number, number][] = [
    [740, 600],
    [1085, 590],
    [1405, 625],
  ];
  lowerObs.forEach(([ox, oy]) => {
    g.poly(
      [
        [ox - 24, oy - 62],
        [ox + 26, oy - 48],
        [ox + 18, oy + 58],
        [ox - 28, oy + 52],
      ],
      {fill: P.coral, line: P.coral, st: 2.2, a: intro * 0.85, fillAlpha: 0.20, main: true},
    );
  });

  // Main golden exploration path (3 seamless stages synced to messy -> backtrack -> check)
  // Stage A: Start -> Dead-end 1 (Skepticism)
  const dead1Pts = sampleSpline([
    [startX + 16, lY],
    [340, 625],
    [495, 715],
    [625, 735],
  ]);
  // Stage B: Backtrack loop & climb over Obstacle 1 -> Dead-end 2 -> Backtrack dip
  const segBPts = sampleSpline([
    [startX + 16, lY],
    [350, 610],
    [470, 565],
    [620, 480],
    [760, 458],
    [935, 488],
    [1040, 468],
  ]);
  // Stage C: Backtrack around Obstacle 2 -> Self-Check Ring -> Weave past Obstacle 3 -> Goal!
  const segCPts = sampleSpline([
    [935, 488],
    [910, 635],
    [975, 745],
    [1110, 745],
    [1255, 685],
    [1305, 535],
    [1425, 485],
    [1575, 535],
    [goalX - 22, lY],
  ]);

  if (messyT > 0) {
    // Dead-end 1 exploratory offshoot (orange dashed trail)
    const dead1Tip = drawPolylineProgress(g, dead1Pts, clamp(messyT * 1.6), P.orange, {
      st: 3.2,
      a: mix(0.95, 0.55, backT),
      dashed: true,
      glow: 6,
      main: true,
    });
    if (skepA > 0 && dead1Tip) {
      drawCross(g, 625, 735, 13, P.coral, {st: 3.0, a: skepA, glow: 8});
      safeText(g, 'Skepticism', 625, 774, 23, 'anchor', {color: P.orange, a: skepA, weight: 700});
    }

    // Main climbing branch over Obstacle 1
    drawPolylineProgress(g, segBPts, clamp((messyT - 0.2) / 0.8), P.gold, {
      st: 4.4,
      a: 1,
      glow: 10,
      main: true,
    });
  }

  // Backtrack arc & second cul-de-sac reversal
  if (backT > 0) {
    drawCross(g, 1040, 468, 12, P.coral, {st: 2.8, a: backT, glow: 6});
    g.bezier([1034, 474], [990, 432], [932, 432], [930, 482], P.purple, {
      st: 3.0,
      a: backT * 0.95,
      t: backT,
      arrow: true,
      dashed: true,
      glow: 8,
    });
    safeText(g, 'Backtrack', 975, 412, 24, 'anchor', {color: P.purple, a: backT, weight: 700});
  }

  // Self-Check verification & final arrival at Goal a
  if (checkT > 0) {
    const tip = drawPolylineProgress(g, segCPts, checkT, P.gold, {
      st: 4.6,
      a: 1,
      glow: 12,
      main: true,
    });
    if (tip && checkT < 0.98) {
      drawGlowDot(g, tip[0], tip[1], 8.5, P.yellow, {a: 1, glow: 14});
    }
    // Self-Check Ring at (1255, 685)
    const scA = ease(clamp((checkT - 0.42) / 0.25));
    if (scA > 0) {
      drawRing(g, 1255, 685, 22, P.green, {st: 3.2, a: scA, glow: 12});
      drawCheckMark(g, 1255, 685, 18, P.green, scA, 10);
      safeText(g, 'Self-Check', 1255, 738, 24, 'anchor', {color: P.green, a: scA, weight: 700});
    }
  }

  // Lower Track Goal Node (lights up emerald when golden trace locks in!)
  const goalSolved = ease(clamp((checkT - 0.86) / 0.14));
  const [gWaitA, gWinA] = crossfade(goalSolved);
  if (gWaitA > 0) {
    drawRing(g, goalX, lY, 20, P.axis, {st: 2.6, a: intro * gWaitA, main: true});
    g.tex('a', goalX, lY - 42, 30, 'formula', {color: P.gloss, a: intro * gWaitA});
  }
  if (gWinA > 0) {
    drawGlowDot(g, goalX, lY, 20, P.green, {a: gWinA, glow: 16, main: true});
    drawCheckMark(g, goalX, lY, 16, P.bg, gWinA, 0);
    g.tex('a', goalX, lY - 42, 30, 'formula', {color: P.green, a: intro * gWinA});
  }

  // Closing minimalist bridge phrase to Act 5 (RLVR)
  if (beyondA > 0) {
    safeText(g, 'Beyond Imitation', 960, 834, 30, 'anchor', {
      color: P.gold,
      a: beyondA,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// Act 4 Scene Registry
// ---------------------------------------------------------------------------

const scenes: Record<string, Draw> = {
  s31_introducing_cispo_minimax,
  s32_ppo_vs_cispo_positive_curve,
  s33_ppo_vs_cispo_negative_curve,
  s34_cispo_stopgrad_formula,
  s35_open_clipping_frontier,
  s36_direct_answer_vs_thinking,
  s37_roger_tennis_balls_cot,
  s38_few_shot_and_zero_shot_cot,
  s39_why_sft_reasoning_stalls_question,
  s40_messy_thinking_and_sft_limit,
};

export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
