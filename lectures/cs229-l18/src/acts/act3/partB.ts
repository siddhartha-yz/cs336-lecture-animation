// CS229-L18 Act 3 (Part B: s26..s30) — True 3B1B v4 Gold Standard
// Includes Question #2 (s26) and Designated Cotton-Paper Plate #2 (s27).
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  on,
  phaseSwap,
  safeText,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

// Smooth monotone visual warp for r_t in [0, 10] so [0.5, 0.8, 1.0, 1.28] & 10 are all legible
const warpR = (r: number): number => Math.log1p(Math.max(0, r) * 2.2) / Math.log1p(10 * 2.2);

// ---------------------------------------------------------------------------
// s26: Unclipped Ratio Explosion Question (Question #2, holdFrames = 180)
// CRITICAL: Keep (880..1040, 770..885) 100% spotless pure black for timer arc!
// ---------------------------------------------------------------------------
export function s26_unclipped_ratio_explosion_question(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tSetup = on(b, 'setup', 42);
  const tPos = on(b, 'posClimb', 140);
  const tNeg = on(b, 'negPlunge', 120);
  const tQ = on(b, 'question', 42);

  // Top Hero Formula (y = 82) + Concise Question Prompt (y = 148)
  const wEq = on(b, 'setup', 40);
  if (wEq > 0.001) {
    g.tex(`\\max_\\theta\\; \\textcolor{${P.gold}}{r_t(\\theta)}\\,\\hat{A}_t`, 960, 82, 46, 'formula', {a: tSetup, write: wEq, glow: 6});
  }
  if (tQ > 0.01) {
    safeText(
      g,
      'Why does unclipped ascent break the surrogate?',
      960,
      146,
      28,
      'question',
      {color: P.gold, a: tQ, weight: 700},
    );
  }

  // Left Panel: Unclipped Linear Surrogate Ramp (x: 115..885, y: 215..720)
  // Strictly clears (880..1040, 770..885)!
  const ax = createAxes2D({
    x0: 145,
    y0: 660,
    x1: 860,
    y1: 225,
    xRange: [0, 10.5],
    yRange: [-2.2, 10.5],
  });

  // Zero horizontal datum line
  const yZero = ax.py(0);
  g.line([ax.x0, yZero, ax.x1 + 14, yZero], P.gloss, 2.2, intro * 0.9, true, true);
  g.line([ax.x0, ax.y0, ax.x0, ax.y1 - 14], P.gloss, 2.2, intro * 0.9, true, true);

  // Ticks on r_t axis (place '1' slightly above axis so the negative ray never touches it)
  const rTicks = [1, 5, 10];
  for (const rt of rTicks) {
    const sx = ax.px(rt);
    g.line([sx, yZero - 5, sx, yZero + 6], P.gloss, 1.8, intro * 0.8);
    g.text(String(rt), sx, rt === 1 ? yZero - 24 : yZero + 28, 21, 'number', {
      color: P.gloss,
      a: intro * 0.9,
    });
  }
  g.tex(`r_t`, ax.x1 + 22, yZero, 26, 'formula', {color: P.gloss, a: intro, align: 'left'});

  // Reference vertical line at r_t = 1
  const xOne = ax.px(1);
  g.line([xOne, ax.y0, xOne, ax.y1], P.axis, 1.6, intro * 0.65, false, false, true);

  // Positive-advantage unclipped ray y = r_t climbing to r_t = 10
  const rPosCur = mix(1.0, 10.0, tPos);
  drawCurve2D(g, ax, x => x, {
    xMin: 0,
    xMax: Math.max(1.2, rPosCur),
    color: P.green,
    st: 3.6,
    a: Math.max(intro * 0.65, tSetup),
    glow: 8,
    main: true,
  });
  // Glowing runaway segment above r_t = 1.3
  if (tPos > 0.05) {
    drawCurve2D(g, ax, x => x, {
      xMin: 1.3,
      xMax: rPosCur,
      color: P.gold,
      st: 4.4,
      a: tPos * 0.95,
      glow: 14,
      main: false,
    });
    const pxPos = ax.px(rPosCur);
    const pyPos = ax.py(rPosCur);
    drawGlowDot(g, pxPos, pyPos, 8.5, P.gold, {a: tPos, glow: 16});
    g.line([pxPos, yZero, pxPos, pyPos], P.gold, 2.0, tPos * 0.7, false, false, true);
    if (tPos > 0.55) {
      const aLbl = ease((tPos - 0.55) / 0.45);
      g.tex(`r_t \\to 10`, pxPos - 18, pyPos - 30, 28, 'formula', {
        color: P.gold,
        a: aLbl,
        align: 'right',
      });
    }
  }

  // Negative-advantage unclipped ray hammering down toward r_t -> 0
  if (tNeg > 0.02) {
    const rNegCur = mix(1.0, 0.06, tNeg);
    drawCurve2D(g, ax, x => -0.95 * x, {
      xMin: 0,
      xMax: 2.1,
      color: P.coral,
      st: 3.4,
      a: tNeg * 0.92,
      glow: 10,
      main: false,
    });
    const pxNeg = ax.px(rNegCur);
    const pyNeg = ax.py(-0.95 * rNegCur);
    drawGlowDot(g, pxNeg, pyNeg, 8, P.coral, {a: tNeg, glow: 14});
    g.tex(`r_t \\to 0`, pxNeg + 26, ax.y0 + 34, 26, 'formula', {
      color: P.coral,
      a: tNeg,
      align: 'left',
    });
  }

  g.tex(`\\hat{A}_t > 0`, ax.px(5.2), ax.py(6.6), 28, 'formula', {
    color: P.green,
    a: Math.max(intro * 0.6, tPos),
  });
  if (tNeg > 0.15) {
    g.tex(`\\hat{A}_t < 0`, ax.px(3.2), ax.py(-1.55), 26, 'formula', {
      color: P.coral,
      a: ease((tNeg - 0.15) / 0.85),
    });
  }

  // Right Panel: Trust Neighborhood Ring Shattered by Unclipped Drift (x: 1080..1790, y: 225..725)
  const rcx = 1345;
  const rcy = 505;
  const safeR = 118;

  // Background state-visitation grid tearing from calm blue to crimson coral
  const tear = clamp(tPos * 0.72 + tNeg * 0.28);
  const [gBlue, gCoral] = crossfade(tear);
  const gridLeft = 1110;
  const gridTop = 235;
  const gridW = 670;
  const gridH = 485;
  for (let i = 0; i <= 6; i++) {
    const u = i / 6;
    const skew = tear * (i - 3) * 14;
    const gx = mix(gridLeft, gridLeft + gridW, u);
    const gy = mix(gridTop, gridTop + gridH, u);
    if (gBlue > 0.01) {
      g.line([gx, gridTop, gx, gridTop + gridH], P.blue, 1.2, intro * gBlue * 0.34, false, i === 0 || i === 6);
      g.line([gridLeft, gy, gridLeft + gridW, gy], P.blue, 1.2, intro * gBlue * 0.34, false, i === 0 || i === 6);
    }
    if (gCoral > 0.01) {
      g.line(
        [gx, gridTop, gx + skew, gridTop + gridH],
        P.coral,
        1.5,
        intro * gCoral * 0.45,
        false,
        i === 0 || i === 6,
        i % 2 === 1,
      );
      g.line(
        [gridLeft, gy, gridLeft + gridW, gy - skew * 0.6],
        P.coral,
        1.5,
        intro * gCoral * 0.45,
        false,
        i === 0 || i === 6,
        i % 2 === 1,
      );
    }
  }

  // Safe Trust Neighborhood Ring around pi_{theta_old}
  drawRing(g, rcx, rcy, safeR, P.green, {st: 3.0, a: intro * 0.9, glow: 10, segs: 56, main: true});
  drawGlowDot(g, rcx, rcy, 8, P.blue, {a: intro, glow: 10});
  g.tex(`\\pi_{\\theta_{\\mathrm{old}}}`, rcx, rcy + 36, 26, 'formula', {color: P.lightCyan, a: intro});

  // Policy orb pi_theta yanked violently outside the safe circle along runaway gradient
  const thetaX = mix(rcx + 36, rcx + 355, tPos);
  const thetaY = mix(rcy - 18, rcy - 195, tPos);
  if (tPos > 0.02) {
    g.bezier(
      [rcx + 12, rcy - 6],
      [mix(rcx, thetaX, 0.45), rcy - 40],
      [mix(rcx, thetaX, 0.78), thetaY + 25],
      [thetaX - 10, thetaY + 6],
      P.coral,
      {st: 3.6, a: tPos * 0.95, t: tPos, arrow: true, glow: 12, main: true},
    );
  }
  const [orbCyan, orbCoral] = crossfade(ease((tPos - 0.35) / 0.45));
  if (orbCyan > 0.01) {
    drawGlowDot(g, thetaX, thetaY, 10, P.cyan, {a: intro * orbCyan, glow: 12});
  }
  if (orbCoral > 0.01) {
    drawGlowDot(g, thetaX, thetaY, 11.5, P.coral, {a: intro * orbCoral, glow: 18});
  }
  g.tex(`\\pi_\\theta`, thetaX, thetaY - 30, 30, 'formula', {
    color: P.gold,
    a: Math.max(intro * 0.75, tPos),
  });

  if (tear > 0.35) {
    const drA = ease((tear - 0.35) / 0.65);
    safeText(g, 'Surrogate Drift', 1555, 688, 26, 'anchor', {
      color: P.coral,
      a: drA,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// s27: PPO Four-Cases Archival Plate (DESIGNATED COTTON-PAPER PLATE #2)
// Pure English + PAPER_INK + fountain-pen & watercolor + y <= 875.
// ---------------------------------------------------------------------------
export function s27_ppo_four_cases_plate(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tFour = on(b, 'fourRegimes', 48);
  const tPos = on(b, 'posCap', 54);
  const tNeg = on(b, 'negCap', 54);
  const tComp = on(b, 'compactEq', 48);

  // 1. 300gsm Archival Cotton Rag Sheet (MUST be pushed BEFORE any PAPER_INK marks!)
  // Width 1700/1920 = 88.5% (<= 92%), Height 748/890 = 84.0% (<= 86%), bottom 830 <= 875!
  g.paper([110, 82, 1700, 748], intro, 2701);

  // 2. Archival Booktabs Header & Footer Rules
  g.booktabsRule(152, 1768, 144, PAPER_INK.faintRule, {a: intro * 0.9, t: intro, double: true, seed: 271});
  g.booktabsRule(152, 1768, 780, PAPER_INK.faintRule, {a: intro * 0.85, t: intro, double: false, seed: 272});

  // Minimalist pure-English archival plate header
  safeText(g, 'PPO CLIPPED SURROGATE', 158, 114, 24, 'anchor', {
    color: PAPER_INK.carbon,
    a: intro,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Four Regimes', 1762, 114, 21, 'anchor', {
    color: PAPER_INK.sepia,
    a: Math.max(intro * 0.6, tFour),
    align: 'right',
  });

  // 3. Hero Compact Equation Band (y = 204) with warm gold watercolor wash
  const wComp = on(b, 'compactEq', 46);
  if (tComp > 0.02) {
    g.watercolor([182, 162, 1556, 82], PAPER_INK.goldWash, {
      a: tComp * 0.28,
      t: tComp,
      style: 'wash',
      seed: 273,
      pooling: 0.9,
    });
  }
  if (wComp > 0.001) {
    g.tex(`C_t(\\theta) = \\min\\!\\Big(\\textcolor{${PAPER_INK.prussian}}{r_t(\\theta)\\hat{A}_t},\\; \\textcolor{${PAPER_INK.vermilion}}{\\mathrm{clip}_{[1-\\epsilon_{\\mathrm{low}},\\,1+\\epsilon_{\\mathrm{high}}]}(r_t(\\theta))\\,\\hat{A}_t}\\Big)`, 960, 204, 34, 'formula', {color: PAPER_INK.carbon, a: tComp, write: wComp, ink: 'fountain'});
  } else {
    // Before compactEq arrives, keep a calm archival subtitle equation in the upper band
    const preA = intro * (1 - tComp);
    if (preA > 0.01) {
      g.tex(`r_t(\\theta) = \\frac{\\pi_\\theta(a_t \\mid s_t)}{\\pi_{\\theta_{\\mathrm{old}}}(a_t \\mid s_t)},\\quad \\text{trust band } [1-\\epsilon_{\\mathrm{low}},\\; 1+\\epsilon_{\\mathrm{high}}]`, 960, 204, 30, 'formula', {color: PAPER_INK.sepia, a: preA * 0.92, write: 1, ink: 'fountain'});
    }
  }

  // Center archival hairline divider between left (A > 0) and right (A < 0) panels
  g.inkLine([960, 264, 960, 762], PAPER_INK.faintRule, {
    st: 1.5,
    a: intro * 0.72,
    t: intro,
    dashed: true,
    seed: 274,
    wetTip: false,
  });

  // =========================================================================
  // LEFT PANEL: Positive Advantage (A_hat_t > 0) — Flat Cap on r_t > 1+eps_high
  // =========================================================================
  const lx0 = 205;
  const lx1 = 885;
  const ly0 = 695; // C_t = 0
  const ly1 = 335; // top of plot
  const lPx = (r: number) => mix(lx0, lx1, r / 2.2);
  const lPy = (v: number) => mix(ly0, ly1, v / 2.0);
  const rLow = 0.8;
  const rHigh = 1.28;

  // Panel title
  g.tex(`\\hat{A}_t > 0`, 545, 290, 32, 'formula', {
    color: PAPER_INK.emerald,
    a: Math.max(intro * 0.75, tPos),
    ink: 'fountain',
  });

  // Watercolor regime washes (emerald active slope left, vermilion flat cap right)
  if (tPos > 0.02) {
    g.watercolor([lx0 + 4, ly1 + 16, lPx(rHigh) - lx0 - 4, ly0 - ly1 - 20], PAPER_INK.emeraldWash, {
      a: tPos * 0.16,
      t: tPos,
      style: 'wash',
      seed: 275,
    });
    g.watercolor([lPx(rHigh), ly1 + 16, lx1 - lPx(rHigh) - 6, ly0 - ly1 - 20], PAPER_INK.vermilionWash, {
      a: tPos * 0.22,
      t: tPos,
      style: 'wash',
      seed: 276,
    });
  }

  // Fountain-pen axes
  g.inkLine([lx0, ly0, lx1 + 14, ly0], PAPER_INK.carbon, {st: 2.2, a: intro, t: intro, arrow: true, seed: 277});
  g.inkLine([lx0, ly0, lx0, ly1 - 16], PAPER_INK.carbon, {st: 2.2, a: intro, t: intro, arrow: true, seed: 278});
  g.tex(`r_t`, lx1 + 22, ly0, 23, 'formula', {color: PAPER_INK.carbon, a: intro, align: 'left', ink: 'fountain'});
  g.tex(`C_t`, lx0 - 16, ly1 - 8, 23, 'formula', {color: PAPER_INK.carbon, a: intro, align: 'right', ink: 'fountain'});

  // Dashed unclipped diagonal r_t * A_t
  g.inkLine([lPx(0), lPy(0), lPx(1.95), lPy(1.95)], PAPER_INK.faintRule, {
    st: 1.8,
    a: intro * 0.75,
    t: intro,
    dashed: true,
    seed: 279,
    wetTip: false,
  });

  // Vertical dashed threshold markers at 1 - eps_low, 1, 1 + eps_high
  for (const [rv, col, sd] of [
    [rLow, PAPER_INK.faintRule, 280],
    [1.0, PAPER_INK.sepia, 281],
    [rHigh, PAPER_INK.vermilion, 282],
  ] as const) {
    const sx = lPx(rv);
    g.inkLine([sx, ly0, sx, ly1 + 14], col, {st: 1.5, a: intro * 0.75, dashed: true, seed: sd, wetTip: false});
  }
  g.tex(`1-\\epsilon_{\\mathrm{low}}`, lPx(rLow) - 16, ly0 + 34, 20, 'formula', {
    color: PAPER_INK.sepia,
    a: intro,
    ink: 'fountain',
  });
  g.tex(`1`, lPx(1.0), ly0 + 32, 20, 'formula', {color: PAPER_INK.carbon, a: intro, ink: 'fountain'});
  g.tex(`1+\\epsilon_{\\mathrm{high}}`, lPx(rHigh) + 30, ly0 + 34, 20, 'formula', {
    color: PAPER_INK.vermilion,
    a: intro,
    ink: 'fountain',
  });

  // Thick fountain-pen piecewise PPO curve (A > 0)
  const posDraw = Math.max(intro * 0.35, tPos);
  g.inkLine([lPx(0), lPy(0), lPx(rHigh), lPy(rHigh)], PAPER_INK.emerald, {
    st: 4.4,
    a: posDraw,
    t: posDraw,
    seed: 283,
    wobble: 0.5,
  });
  g.inkLine([lPx(rHigh), lPy(rHigh), lPx(2.15), lPy(rHigh)], PAPER_INK.vermilion, {
    st: 4.6,
    a: posDraw,
    t: tPos,
    seed: 284,
    wobble: 0.45,
  });
  g.dot(lPx(rHigh), lPy(rHigh), 6.2, PAPER_INK.vermilion, posDraw);

  // Regime callouts on left plot
  if (tPos > 0.15) {
    const pA = ease((tPos - 0.15) / 0.85);
    safeText(g, 'Active Slope', lPx(0.56), lPy(1.08), 20, 'anchor', {
      color: PAPER_INK.emerald,
      a: pA,
      weight: 700,
    });
    g.tex(`\\nabla = 0`, lPx(1.74), lPy(rHigh) - 32, 26, 'formula', {
      color: PAPER_INK.vermilion,
      a: pA,
      ink: 'fountain',
    });
    safeText(g, 'Flat Cap', lPx(1.74), lPy(rHigh) + 28, 20, 'anchor', {
      color: PAPER_INK.vermilion,
      a: pA,
      weight: 700,
    });
  }

  // =========================================================================
  // RIGHT PANEL: Negative Advantage (A_hat_t < 0) — Flat Floor on r_t < 1-eps_low
  // =========================================================================
  const rx0 = 1035;
  const rx1 = 1715;
  const ryTop = 365; // C_t = 0 at top of negative plot
  const ryBot = 715; // C_t = -2.0 at bottom
  const rPx = (r: number) => mix(rx0, rx1, r / 2.2);
  const rPy = (v: number) => mix(ryTop, ryBot, -v / 2.0); // v in [-2.0, 0]

  // Panel title
  g.tex(`\\hat{A}_t < 0`, 1375, 290, 32, 'formula', {
    color: PAPER_INK.vermilion,
    a: Math.max(intro * 0.75, tNeg),
    ink: 'fountain',
  });

  // Watercolor regime washes (vermilion flat floor left, prussian active slope right)
  if (tNeg > 0.02) {
    g.watercolor([rx0 + 4, ryTop + 6, rPx(rLow) - rx0 - 4, ryBot - ryTop - 16], PAPER_INK.vermilionWash, {
      a: tNeg * 0.22,
      t: tNeg,
      style: 'wash',
      seed: 285,
    });
    g.watercolor([rPx(rLow), ryTop + 6, rx1 - rPx(rLow) - 6, ryBot - ryTop - 16], PAPER_INK.prussianWash, {
      a: tNeg * 0.16,
      t: tNeg,
      style: 'wash',
      seed: 286,
    });
  }

  // Fountain-pen axes (0 axis across top, negative vertical downward)
  g.inkLine([rx0, ryTop, rx1 + 14, ryTop], PAPER_INK.carbon, {st: 2.2, a: intro, t: intro, arrow: true, seed: 287});
  g.inkLine([rx0, ryTop, rx0, ryBot + 10], PAPER_INK.carbon, {st: 2.2, a: intro, t: intro, arrow: true, seed: 288});
  g.tex(`r_t`, rx1 + 22, ryTop, 23, 'formula', {color: PAPER_INK.carbon, a: intro, align: 'left', ink: 'fountain'});
  g.tex(`C_t`, rx0 - 16, ryBot, 23, 'formula', {color: PAPER_INK.carbon, a: intro, align: 'right', ink: 'fountain'});

  // Dashed unclipped diagonal -r_t * |A_t|
  g.inkLine([rPx(0), rPy(0), rPx(1.95), rPy(-1.95)], PAPER_INK.faintRule, {
    st: 1.8,
    a: intro * 0.75,
    t: intro,
    dashed: true,
    seed: 289,
    wetTip: false,
  });

  // Vertical dashed threshold markers
  for (const [rv, col, sd] of [
    [rLow, PAPER_INK.vermilion, 290],
    [1.0, PAPER_INK.sepia, 291],
    [rHigh, PAPER_INK.faintRule, 292],
  ] as const) {
    const sx = rPx(rv);
    g.inkLine([sx, ryTop, sx, ryBot - 8], col, {st: 1.5, a: intro * 0.75, dashed: true, seed: sd, wetTip: false});
  }
  g.tex(`1-\\epsilon_{\\mathrm{low}}`, rPx(rLow) - 16, ryTop - 28, 20, 'formula', {
    color: PAPER_INK.vermilion,
    a: intro,
    ink: 'fountain',
  });
  g.tex(`1`, rPx(1.0), ryTop - 26, 20, 'formula', {color: PAPER_INK.carbon, a: intro, ink: 'fountain'});
  g.tex(`1+\\epsilon_{\\mathrm{high}}`, rPx(rHigh) + 30, ryTop - 28, 20, 'formula', {
    color: PAPER_INK.sepia,
    a: intro,
    ink: 'fountain',
  });

  // Thick fountain-pen piecewise PPO curve (A < 0)
  const negDraw = Math.max(intro * 0.35, tNeg);
  g.inkLine([rPx(0), rPy(-rLow), rPx(rLow), rPy(-rLow)], PAPER_INK.vermilion, {
    st: 4.6,
    a: negDraw,
    t: tNeg,
    seed: 293,
    wobble: 0.45,
  });
  g.inkLine([rPx(rLow), rPy(-rLow), rPx(1.95), rPy(-1.95)], PAPER_INK.prussian, {
    st: 4.4,
    a: negDraw,
    t: negDraw,
    seed: 294,
    wobble: 0.5,
  });
  g.dot(rPx(rLow), rPy(-rLow), 6.2, PAPER_INK.vermilion, negDraw);

  // Regime callouts on right plot
  if (tNeg > 0.15) {
    const nA = ease((tNeg - 0.15) / 0.85);
    g.tex(`\\nabla = 0`, rPx(0.42), rPy(-rLow) + 34, 26, 'formula', {
      color: PAPER_INK.vermilion,
      a: nA,
      ink: 'fountain',
    });
    safeText(g, 'Flat Floor', rPx(0.42), rPy(-rLow) + 68, 20, 'anchor', {
      color: PAPER_INK.vermilion,
      a: nA,
      weight: 700,
    });
    safeText(g, 'Active Slope', rPx(1.62), rPy(-1.02), 20, 'anchor', {
      color: PAPER_INK.prussian,
      a: nA,
      weight: 700,
    });
  }

  // 4. Scholarly English Source Citation (bottom right of cotton-paper plate)
  g.text(
    'Ma & Ng, CS229 Notes, Ch. 21 §21.2, Eqs. 21.18–21.19, p. 265',
    1764,
    804,
    18.5,
    'source',
    {color: PAPER_INK.sepia, a: intro * 0.92, align: 'right'},
  );
}

// ---------------------------------------------------------------------------
// s28: Concrete Min-Clip Walkthrough (A_hat_t > 0, r_t = 10 & r_t = 0.5)
// ---------------------------------------------------------------------------
export function s28_concrete_min_clip_walkthrough(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tParams = on(b, 'params', 48);
  const tCase1 = on(b, 'case1', 84);
  const tMin1 = on(b, 'min1', 42);
  const tCase2 = on(b, 'case2', 84);
  const tMin2 = on(b, 'min2', 42);

  // Top Hero Formula (written cleanly at 'params')
  const wTop = on(b, 'params', 44);
  if (wTop > 0.001) {
    g.tex(`C_t(\\theta) = \\min\\!\\big(\\textcolor{${P.cyan}}{r_t\\,\\hat{A}_t},\\; \\textcolor{${P.gold}}{\\mathrm{clip}_{[0.8,\\,1.28]}(r_t)\\,\\hat{A}_t}\\big),\\quad \\textcolor{${P.green}}{\\hat{A}_t > 0}`, 960, 88, 38, 'formula', {a: tParams, write: wTop, glow: 5});
  }

  // Smoothly animated probe ratio r_t: 1.0 -> 10.0 (case1) -> 0.5 (case2)
  const rCur = mix(mix(1.0, 10.0, tCase1), 0.5, tCase2);
  const rClip = Math.min(1.28, Math.max(0.8, rCur));

  // Left Dual-Track Ratio Probe Stage (x: 120..1075, y: 205..800)
  const x0 = 145;
  const x1 = 1045;
  const y0 = 780;
  const y1 = 215;
  const px = (r: number) => mix(x0, x1, warpR(r));
  const py = (v: number) => mix(y0, y1, warpR(v));

  // Highlighted golden clipping corridor [0.8, 1.28]
  const xLow = px(0.8);
  const xHigh = px(1.28);
  g.poly(
    [
      [xLow, y0],
      [xHigh, y0],
      [xHigh, y1],
      [xLow, y1],
    ],
    {fill: P.gold, a: Math.max(intro * 0.4, tParams) * 0.14, fillAlpha: 1, main: true},
  );
  g.rect([xLow, y1, xHigh - xLow, y0 - y1], P.gold, 2.0, Math.max(intro * 0.5, tParams) * 0.78, true, true);

  // Axes
  g.line([x0, y0, x1 + 18, y0], P.gloss, 2.4, intro * 0.9, true, true);
  g.line([x0, y0, x0, y1 - 18], P.gloss, 2.4, intro * 0.9, true, true);

  // Axis ticks for warped ratio scale
  const ticks = [0, 0.5, 0.8, 1.0, 1.28, 3, 10];
  for (const tv of ticks) {
    const sx = px(tv);
    g.line([sx, y0 - 5, sx, y0 + 6], P.gloss, 1.8, intro * 0.8);
    g.text(String(tv), sx, y0 + 28, 20, 'number', {
      color: tv === 0.8 || tv === 1.28 ? P.gold : P.gloss,
      a: intro * 0.92,
    });
  }
  g.tex(`r_t`, x1 + 26, y0, 26, 'formula', {color: P.gloss, a: intro, align: 'left'});

  // Unclipped curve (cyan), Clipped curve (gold), and Min envelope (green)
  const unclipPts: Point[] = [];
  const clipPts: Point[] = [];
  const minPts: Point[] = [];
  for (let i = 0; i <= 90; i++) {
    const rv = (i / 90) * 10.0;
    const cv = Math.min(1.28, Math.max(0.8, rv));
    const mv = Math.min(rv, cv);
    unclipPts.push([px(rv), py(rv)]);
    clipPts.push([px(rv), py(cv)]);
    minPts.push([px(rv), py(mv)]);
  }
  g.path(unclipPts, P.cyan, 2.8, intro * 0.78, true, true);
  g.path(clipPts, P.gold, 2.8, intro * 0.82, true, true);
  g.path(minPts, P.green, 4.4, Math.max(intro * 0.65, tParams), true, false, 10);

  // Active sliding vertical probe line & twin dots on the curves
  const sxCur = px(rCur);
  const syUnc = py(rCur);
  const syClp = py(rClip);
  const syMin = Math.max(syUnc, syClp); // smaller value = larger screen y
  g.line([sxCur, y0, sxCur, Math.min(syUnc, syClp)], P.white, 2.0, intro * 0.72, false, false, true);
  drawGlowDot(g, sxCur, syUnc, 7.5, P.cyan, {a: intro, glow: 10});
  drawGlowDot(g, sxCur, syClp, 7.5, P.gold, {a: intro, glow: 10});
  drawRing(g, sxCur, syMin, 14, P.green, {st: 3.0, a: Math.max(tMin1, tMin2), glow: 12});

  // Probe value readout above cursor
  safeText(g, `r = ${rCur.toFixed(rCur >= 2 ? 1 : 2)}`, clamp(sxCur / 1920) * 0 + Math.max(x0 + 55, Math.min(x1 - 55, sxCur)), 180, 24, 'number', {
    color: P.white,
    a: Math.max(tCase1, tCase2),
    weight: 700,
  });

  // Right Panel: Twin Comparator Bars & Gradient Status Lamp (x: 1185..1805, y: 215..780)
  const barBaseY = 740;
  const barMaxH = 445;
  const colAX = 1235;
  const colBX = 1485;
  const colW = 148;
  const hA = warpR(rCur) * barMaxH;
  const hB = warpR(rClip) * barMaxH;

  g.line([1185, barBaseY, 1795, barBaseY], P.gloss, 2.4, intro * 0.9, false, true);

  // Column A: Unclipped r_t * A_t
  g.gradRect([colAX, barBaseY - hA, colW, hA], P.blue, P.cyan, {
    dir: 'y',
    line: P.cyan,
    st: 2.2,
    a: intro * 0.92,
    glow: tMin2 > 0.3 ? 12 : 4,
    main: true,
  });
  safeText(g, 'Unclipped', colAX + colW * 0.5, barBaseY + 34, 23, 'anchor', {color: P.cyan, a: intro});
  g.tex(`${rCur >= 2 ? rCur.toFixed(1) : rCur.toFixed(2)}\\,\\hat{A}_t`, colAX + colW * 0.5, barBaseY - hA - 32, 27, 'formula', {color: P.cyan, a: intro});

  // Column B: Clipped clip(r_t) * A_t
  g.gradRect([colBX, barBaseY - hB, colW, hB], P.orange, P.gold, {
    dir: 'y',
    line: P.gold,
    st: 2.2,
    a: intro * 0.92,
    glow: tMin1 * (1 - tCase2) > 0.3 ? 12 : 4,
    main: true,
  });
  safeText(g, 'Clipped', colBX + colW * 0.5, barBaseY + 34, 23, 'anchor', {color: P.gold, a: intro});
  g.tex(`${rClip.toFixed(2)}\\,\\hat{A}_t`, colBX + colW * 0.5, barBaseY - hB - 32, 27, 'formula', {color: P.gold, a: intro});

  // Smooth min-selector highlight + Gradient Status Lamp (crossfaded cleanly between Case 1 & Case 2)
  const case1Focus = tMin1 * (1 - tCase2);
  const case2Focus = tMin2;
  const pickY = barBaseY - Math.min(hA, hB);
  const selA = Math.max(case1Focus, case2Focus);
  if (selA > 0.02) {
    const [aC1, aC2] = crossfade(tCase2);
    if (aC1 > 0.01) {
      g.rect([colBX - 8, pickY - 8, colW + 16, Math.min(hA, hB) + 12], P.coral, 3.2, case1Focus * aC1, false, false, 12);
    }
    if (aC2 > 0.01) {
      g.rect([colAX - 8, pickY - 8, colW + 16, Math.min(hA, hB) + 12], P.green, 3.2, case2Focus * aC2, false, false, 14);
    }
  }

  // Gradient Indicator Lamp at top-right (y = 205)
  const lampX = 1720;
  const lampY = 235;
  if (case1Focus > 0.02) {
    drawRing(g, lampX, lampY, 24, P.coral, {st: 3.2, a: case1Focus, glow: 10});
    g.tex(`\\nabla = 0`, lampX, lampY + 54, 28, 'formula', {color: P.coral, a: case1Focus});
    safeText(g, 'Constant Cap', lampX, lampY + 90, 21, 'anchor', {color: P.coral, a: case1Focus});
  }
  if (case2Focus > 0.02) {
    drawGlowDot(g, lampX, lampY, 20, P.green, {a: case2Focus, glow: 18});
    g.tex(`\\text{Active }\\nabla`, lampX, lampY + 54, 28, 'formula', {color: P.green, a: case2Focus});
    safeText(g, 'Update On', lampX, lampY + 90, 21, 'anchor', {color: P.green, a: case2Focus});
  }
}

// ---------------------------------------------------------------------------
// s29: Negative Advantage Mirror Logic (A_hat_t < 0, r_t = 0.5 & r_t = 1.5)
// ---------------------------------------------------------------------------
export function s29_negative_advantage_mirror_logic(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tFlip = on(b, 'flip', 64);
  const tIneq = on(b, 'ineq', 48);
  const tCase1 = on(b, 'case1', 84);
  const tMin1 = on(b, 'min1', 42);
  const tCase2 = on(b, 'case2', 84);

  // Top Hero Equation: Inequality Reversal -> Case 2 Active Suppression via strict phaseSwap
  const [eq1Out, eq1In] = phaseSwap(tCase2);
  const wIneq = on(b, 'ineq', 42);
  if (eq1Out > 0.01 && wIneq > 0.001) {
    g.tex(`\\textcolor{${P.coral}}{\\hat{A}_t < 0} \\;\\Longrightarrow\\; \\textcolor{${P.cyan}}{0.5\\,\\hat{A}_t} \\;\\textcolor{${P.gold}}{>}\\; \\textcolor{${P.gold}}{0.8\\,\\hat{A}_t}`, 960, 90, 42, 'formula', {a: eq1Out * tIneq, write: wIneq, glow: 6});
  }
  const wC2 = on(b, 'case2', 42, 22);
  if (eq1In > 0.01 && wC2 > 0.001) {
    g.tex(`r_t = 1.5 \\;\\Longrightarrow\\; \\textcolor{${P.cyan}}{1.5\\,\\hat{A}_t} \\;\\textcolor{${P.green}}{<}\\; \\textcolor{${P.gold}}{0.8\\,\\hat{A}_t} \\;\\Longrightarrow\\; \\textcolor{${P.green}}{\\text{Active }\\nabla}`, 960, 90, 38, 'formula', {a: eq1In, write: wC2, glow: 6});
  }

  // Smooth probe r_t: 1.0 -> 0.5 (case1) -> 1.5 (case2)
  const rCur = mix(mix(1.0, 0.5, tCase1), 1.5, tCase2);
  const rClip = Math.min(1.28, Math.max(0.8, rCur));

  // Left Mirrored 2D Plot: X-axis (C_t = 0) near top (y = 260), negative values downward!
  const ax = createAxes2D({
    x0: 145,
    y0: 790,
    x1: 1035,
    y1: 260,
    xRange: [0, 2.05],
    yRange: [-2.05, 0],
  });
  const yZero = ax.py(0);

  // Shaded clipping band [0.8, 1.28]
  const xLow = ax.px(0.8);
  const xHigh = ax.px(1.28);
  g.poly(
    [
      [xLow, yZero],
      [xHigh, yZero],
      [xHigh, ax.y0],
      [xLow, ax.y0],
    ],
    {fill: P.gold, a: intro * 0.13, fillAlpha: 1, main: true},
  );
  g.rect([xLow, yZero, xHigh - xLow, ax.y0 - yZero], P.gold, 1.8, intro * 0.72, true, true);

  // Axes (0 axis at top, negative vertical pointing down)
  g.line([ax.x0, yZero, ax.x1 + 18, yZero], P.gloss, 2.4, intro * 0.9, true, true);
  g.line([ax.x0, yZero, ax.x0, ax.y0 + 16], P.gloss, 2.4, intro * 0.9, true, true);
  for (const tv of [0.5, 0.8, 1.0, 1.28, 1.5, 2.0]) {
    const sx = ax.px(tv);
    g.line([sx, yZero - 6, sx, yZero + 5], P.gloss, 1.8, intro * 0.8);
    g.text(String(tv), sx, yZero - 28, 20, 'number', {
      color: tv === 0.8 || tv === 1.28 ? P.gold : P.gloss,
      a: intro * 0.9,
    });
  }
  g.tex(`r_t`, ax.x1 + 26, yZero, 26, 'formula', {color: P.gloss, a: intro, align: 'left'});

  // Negative mirror curves (smoothly fold down from 0 via tFlip)
  const fold = tFlip;
  drawCurve2D(g, ax, r => -r * fold, {
    color: P.cyan,
    st: 2.8,
    a: intro * 0.8,
    dashed: true,
    main: true,
  });
  drawCurve2D(g, ax, r => -Math.min(1.28, Math.max(0.8, r)) * fold, {
    color: P.gold,
    st: 2.8,
    a: intro * 0.82,
    dashed: true,
    main: true,
  });
  // Exact min lower envelope: min(-r, -clip(r)) = -max(r, 0.8) for A_hat_t < 0
  drawCurve2D(g, ax, r => -Math.max(r, 0.8) * fold, {
    color: P.coral,
    st: 4.6,
    a: Math.max(intro * 0.5, tFlip),
    glow: 12,
    main: true,
  });

  // Active probe markers on the mirrored curves
  const sxCur = ax.px(rCur);
  const syUnc = ax.py(-rCur * fold);
  const syClp = ax.py(-rClip * fold);
  const syMin = Math.max(syUnc, syClp); // more negative = lower on screen!
  g.line([sxCur, yZero, sxCur, syMin], P.white, 2.0, intro * 0.72, false, false, true);
  drawGlowDot(g, sxCur, syUnc, 7.5, P.cyan, {a: intro, glow: 10});
  drawGlowDot(g, sxCur, syClp, 7.5, P.gold, {a: intro, glow: 10});
  drawRing(g, sxCur, syMin, 14, P.coral, {st: 3.0, a: Math.max(tMin1, tCase2), glow: 12});

  // Right Panel: Downward-Hanging Twin Comparator Bars (0 datum at y = 260)
  // Visually makes "more negative = lower = picked by min" effortless!
  const barTopY = 260;
  const barScale = 255; // px per unit |A_hat_t|
  const colAX = 1225;
  const colBX = 1465;
  const colW = 148;
  const hA = rCur * barScale * fold;
  const hB = rClip * barScale * fold;

  g.line([1175, barTopY, 1795, barTopY], P.gloss, 2.4, intro * 0.9, false, true);
  g.text('0', 1152, barTopY, 21, 'number', {color: P.gloss, a: intro, align: 'right'});

  // Column A: Unclipped r_t * A_t (hanging down from 0)
  if (hA > 2) {
    g.gradRect([colAX, barTopY, colW, hA], P.cyan, P.blue, {
      dir: 'y',
      line: P.cyan,
      st: 2.2,
      a: intro * 0.92,
      glow: tCase2 > 0.4 ? 12 : 4,
      main: true,
    });
  }
  safeText(g, 'Unclipped', colAX + colW * 0.5, barTopY - 32, 23, 'anchor', {color: P.cyan, a: intro});
  g.tex(`${rCur.toFixed(2)}\\,\\hat{A}_t`, colAX + colW * 0.5, barTopY + hA + 34, 26, 'formula', {color: P.cyan, a: intro});

  // Column B: Clipped clip(r_t) * A_t (hanging down from 0)
  if (hB > 2) {
    g.gradRect([colBX, barTopY, colW, hB], P.gold, P.orange, {
      dir: 'y',
      line: P.gold,
      st: 2.2,
      a: intro * 0.92,
      glow: tMin1 * (1 - tCase2) > 0.3 ? 12 : 4,
      main: true,
    });
  }
  safeText(g, 'Clipped', colBX + colW * 0.5, barTopY - 32, 23, 'anchor', {color: P.gold, a: intro});
  g.tex(`${rClip.toFixed(2)}\\,\\hat{A}_t`, colBX + colW * 0.5, barTopY + hB + 34, 26, 'formula', {color: P.gold, a: intro});

  // Selection highlight on the LOWER (more negative) bar
  const c1A = tMin1 * (1 - tCase2);
  const c2A = ease((tCase2 - 0.35) / 0.65);
  if (c1A > 0.02) {
    g.rect([colBX - 8, barTopY - 4, colW + 16, hB + 12], P.coral, 3.2, c1A, false, false, 12);
    drawRing(g, 1720, 445, 24, P.coral, {st: 3.2, a: c1A, glow: 10});
    g.tex(`\\nabla = 0`, 1720, 500, 28, 'formula', {color: P.coral, a: c1A});
    safeText(g, 'Stop', 1720, 538, 23, 'anchor', {color: P.coral, a: c1A, weight: 700});
  }
  if (c2A > 0.02) {
    g.rect([colAX - 8, barTopY - 4, colW + 16, hA + 12], P.green, 3.2, c2A, false, false, 14);
    drawGlowDot(g, 1720, 445, 20, P.green, {a: c2A, glow: 18});
    g.tex(`\\text{Active }\\nabla`, 1720, 500, 28, 'formula', {color: P.green, a: c2A});
    safeText(g, 'Suppress', 1720, 538, 23, 'anchor', {color: P.green, a: c2A, weight: 700});
  }
}

// ---------------------------------------------------------------------------
// s30: Asymmetric Clipping & Preserved Diversity ([0.80, 1.28] + Entropy Contrast)
// ---------------------------------------------------------------------------
export function s30_asymmetric_clipping_and_diversity(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tProx = on(b, 'proximal', 48);
  const tAsym = on(b, 'asym', 64);
  const tUpper = on(b, 'upper', 54);
  const tLower = on(b, 'lower', 78);
  const tExplore = on(b, 'explore', 48);

  // Top Hero Formula (written cleanly at 'asym')
  const wAsym = on(b, 'asym', 44);
  if (wAsym > 0.001) {
    g.tex(`\\big[1 - \\textcolor{${P.coral}}{\\epsilon_{\\mathrm{low}}},\\; 1 + \\textcolor{${P.green}}{\\epsilon_{\\mathrm{high}}}\\big] = \\big[\\textcolor{${P.coral}}{0.80},\\; \\textcolor{${P.green}}{1.28}\\big]`, 960, 92, 42, 'formula', {a: tAsym, write: wAsym, glow: 6});
  } else {
    g.tex(`\\text{Proximal Neighborhood } \\; r_t(\\theta) \\approx 1`, 960, 92, 38, 'formula', {color: P.lightCyan, a: intro * (1 - tAsym), write: 1});
  }

  // Left Panel: Asymmetric Clipping Window & Dual-Slope Curve (x: 105..925, y: 205..810)
  const epsHigh = mix(0.2, 0.28, tAsym);
  const rLow = 0.8;
  const rHigh = 1.0 + epsHigh;

  // Top Gauge Bar showing asymmetric [0.80, 1.28] window around 1.0
  const gx0 = 135;
  const gx1 = 895;
  const gy = 278;
  const gPx = (r: number) => mix(gx0, gx1, (r - 0.5) / 1.15); // r in [0.5, 1.65]

  g.line([gx0, gy, gx1, gy], P.axis, 2.4, intro * 0.85, true, true);
  // Left wing [0.80, 1.00] — fortified coral tight floor
  const xL = gPx(rLow);
  const x1 = gPx(1.0);
  const xR = gPx(rHigh);
  g.gradRect([xL, gy - 26, x1 - xL, 52], P.coral, P.orange, {
    dir: 'x',
    line: P.coral,
    st: 2.2,
    a: Math.max(intro * 0.6, tProx) * 0.72,
    glow: tLower > 0.2 ? 12 : 4,
    main: true,
  });
  // Right wing [1.00, 1.28] — expanding emerald/cyan upper headroom
  g.gradRect([x1, gy - 26, xR - x1, 52], P.green, P.cyan, {
    dir: 'x',
    line: P.green,
    st: 2.2,
    a: Math.max(intro * 0.6, tProx) * 0.78,
    glow: tUpper > 0.2 ? 12 : 4,
    main: true,
  });
  // Center marker r_t = 1.0
  g.line([x1, gy - 40, x1, gy + 40], P.white, 2.6, intro);
  g.text('1.0', x1, gy - 54, 21, 'number', {color: P.white, a: intro});
  g.text('0.80', xL, gy + 52, 22, 'number', {color: P.coral, a: intro, weight: 700});
  g.text(rHigh.toFixed(2), xR, gy + 52, 22, 'number', {color: P.green, a: intro, weight: 700});

  if (tUpper > 0.1) {
    safeText(g, 'Faster Ascent', (x1 + xR) * 0.5 + 30, gy - 54, 21, 'anchor', {
      color: P.green,
      a: tUpper,
      weight: 700,
    });
  }
  if (tLower > 0.1) {
    safeText(g, 'Tight Floor', (xL + x1) * 0.5 - 24, gy - 54, 21, 'anchor', {
      color: P.coral,
      a: tLower,
      weight: 700,
    });
  }

  // Lower-Left Dual-Slope Clipped Objective Plot (y: 425..785)
  const axL = createAxes2D({
    x0: 145,
    y0: 775,
    x1: 890,
    y1: 425,
    xRange: [0.5, 1.65],
    yRange: [0.4, 1.55],
  });
  drawAxes2D(g, axL, {
    a: intro * 0.9,
    xTicks: [0.6, 0.8, 1.0, 1.28, 1.5],
    yTicks: [0.6, 1.0, 1.28],
    xFmt: v => v.toFixed(v === 1.28 ? 2 : 1),
    yFmt: v => v.toFixed(v === 1.28 ? 2 : 1),
    gridAlpha: 0.12,
    main: true,
  });
  // Shaded asymmetric gain band [1.20, 1.28]
  if (tAsym > 0.04) {
    g.poly(
      [
        [axL.px(1.2), axL.y0],
        [axL.px(rHigh), axL.y0],
        [axL.px(rHigh), axL.y1],
        [axL.px(1.2), axL.y1],
      ],
      {fill: P.green, a: tAsym * 0.18, fillAlpha: 1, main: false},
    );
  }
  drawCurve2D(g, axL, r => Math.min(r, rHigh), {
    color: P.green,
    st: 4.0,
    a: intro,
    glow: 10,
    main: true,
  });
  drawGlowDot(g, axL.px(rHigh), axL.py(rHigh), 7.5, P.gold, {a: intro, glow: 12});

  // Right Panel: Action-Distribution Diversity Contrast (x: 1030..1820, y: 195..805)
  // Top-Right: Loose Lower Bound -> Entropy Collapse into rigid single spike
  const rx0 = 1055;
  const rx1 = 1805;
  const nBins = 9;
  const step = (rx1 - rx0 - 40) / nBins;
  const bw = step - 12;

  const baseDist = [0.06, 0.12, 0.24, 0.17, 0.09, 0.18, 0.08, 0.04, 0.02];
  const collapsedDist = [0.01, 0.01, 0.92, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01];
  const diverseDist = [0.05, 0.14, 0.27, 0.18, 0.08, 0.21, 0.05, 0.02, 0.01];

  // Box 1: Entropy Collapse (y: 230..475)
  const yTopBase = 460;
  g.line([rx0, yTopBase, rx1, yTopBase], P.gloss, 2.2, intro * 0.85, false, true);
  safeText(g, 'Entropy Collapse', rx0 + 10, 212, 24, 'anchor', {
    color: P.coral,
    a: Math.max(intro * 0.55, tLower),
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Over-Penalized', rx1 - 8, 212, 21, 'anchor', {
    color: P.gloss,
    a: tLower * 0.9,
    align: 'right',
  });
  for (let i = 0; i < nBins; i++) {
    const pVal = mix(baseDist[i], collapsedDist[i], tLower);
    const bh = Math.max(4, pVal * 225);
    const bx = rx0 + 20 + i * step;
    const isPeak = i === 2;
    g.gradRect(
      [bx, yTopBase - bh, bw, bh],
      isPeak ? P.coral : P.axis,
      isPeak ? P.orange : P.coral,
      {
        dir: 'y',
        line: isPeak ? P.coral : P.axis,
        st: 1.5,
        a: Math.max(intro * 0.55, tLower) * (isPeak ? 0.95 : 0.72),
        glow: isPeak && tLower > 0.4 ? 14 : 0,
        main: true,
      },
    );
  }

  // Box 2: Preserved Diversity (y: 540..790)
  const yBotBase = 775;
  g.line([rx0, yBotBase, rx1, yBotBase], P.gloss, 2.2, intro * 0.85, false, true);
  safeText(g, 'Preserved Diversity', rx0 + 10, 535, 24, 'anchor', {
    color: P.cyan,
    a: Math.max(intro * 0.65, tExplore),
    align: 'left',
    weight: 700,
  });
  g.tex(`\\epsilon_{\\mathrm{low}} = 0.20`, rx1 - 8, 535, 24, 'formula', {
    color: P.green,
    a: Math.max(tAsym, tExplore),
    align: 'right',
  });
  for (let i = 0; i < nBins; i++) {
    const pVal = mix(baseDist[i], diverseDist[i], Math.max(tLower, tExplore));
    const bh = Math.max(6, pVal * 520);
    const bx = rx0 + 20 + i * step;
    const isMode = i === 2 || i === 5 || i === 3;
    g.gradRect(
      [bx, yBotBase - bh, bw, bh],
      isMode ? P.green : P.blue,
      isMode ? P.cyan : P.lightCyan,
      {
        dir: 'y',
        line: isMode ? P.cyan : P.lightCyan,
        st: 1.6,
        a: Math.max(intro * 0.7, tExplore) * 0.92,
        glow: isMode && tExplore > 0.3 ? 10 : 3,
        main: true,
      },
    );
  }
}
