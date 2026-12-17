// CS229-L18 Act 3 (Part A: s21..s25) — True 3B1B v4 Gold Standard
// Pure English canvas, zero CJK, zero camera jitter, zero g.glass(), zero text clutter.
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurfaces3D,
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
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

const gauss = (x: number, mu: number, sig: number): number => {
  const z = (x - mu) / sig;
  return Math.exp(-0.5 * z * z);
};

// ---------------------------------------------------------------------------
// s21: Naive Old-Policy Trap (3D Dual Policy Manifold + Biased Return Gauge)
// ---------------------------------------------------------------------------
export function s21_naive_old_policy_trap(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tNew = on(b, 'thetaNew', 60);
  const tTrap = on(b, 'trap', 48);
  const tBiased = on(b, 'biased', 48);
  const tBridge = on(b, 'bridge', 54);

  // Subtle one-time intro camera settle for the 3D stage (locks static after tNew)
  const yaw = mix(-0.78, -0.62, tNew);
  const cam = makeCam3D({
    yaw,
    pitch: 0.44,
    dist: 6.8,
    cx: 645,
    cy: 485,
    scale: 820,
    target: [0, 0, 0.32],
  });

  // Top hero formula with strict phaseSwap (zero overlap)
  const [f1Out, f1In] = phaseSwap(tTrap);
  const w1 = on(b, 'thetaOld', 42);
  if (intro * f1Out > 0.01 && w1 > 0.001) {
    g.tex(`\\textcolor{${P.blue}}{\\pi_{\\theta_{\\mathrm{old}}}} \\;\\longrightarrow\\; \\textcolor{${P.cyan}}{\\pi_\\theta}`, 960, 92, 44, 'formula', {a: intro * f1Out, write: w1});
  }
  const w2 = on(b, 'trap', 42, 22);
  if (f1In > 0.01 && w2 > 0.001) {
    g.tex(`\\mathbb{E}_{\\tau \\sim \\textcolor{${P.blue}}{\\pi_{\\theta_{\\mathrm{old}}}}}[R(\\tau)] = \\textcolor{${P.coral}}{\\eta(\\theta_{\\mathrm{old}})} \\neq \\textcolor{${P.gold}}{\\eta(\\theta)}`, 960, 92, 42, 'formula', {a: f1In, write: w2});
  }

  // Left 3D Policy Density Landscape: pi_{theta_old} vs pi_theta
  drawGrid3D(g, cam, {
    xRange: [-2.4, 2.4],
    yRange: [-1.8, 1.8],
    z: 0,
    stepX: 0.6,
    stepY: 0.6,
    color: P.axis,
    borderColor: P.blue,
    a: intro * 0.24,
    borderAlpha: intro * 0.55,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-2.4, 2.4],
    yRange: [-1.8, 1.8],
    zRange: [0, 1.45],
    origin: [-2.4, -1.8, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.78,
    st: 1.8,
    main: true,
  });

  const oldPeak = (x: number, y: number) =>
    1.15 * gauss(x, -0.88, 0.58) * gauss(y, -0.35, 0.56);
  const newPeak = (x: number, y: number) =>
    1.28 * gauss(x, 0.92, 0.54) * gauss(y, 0.32, 0.52) * tNew;

  drawSurfaces3D(g, cam, [
    {
      fn: (u, v) => oldPeak(u, v),
      uRange: [-2.3, 0.7],
      vRange: [-1.7, 1.1],
      opts: {
        nu: 18,
        nv: 16,
        color: P.blue,
        color2: P.lightCyan,
        wireColor: P.lightCyan,
        wireSt: 0.55,
        a: intro * 0.66,
        shadeStrength: 0.45,
        yMaxScreen: 865,
        main: true,
      },
    },
    ...(tNew > 0.02
      ? [
          {
            fn: (u: number, v: number) => newPeak(u, v),
            uRange: [-0.4, 2.3] as readonly [number, number],
            vRange: [-1.0, 1.7] as readonly [number, number],
            opts: {
              nu: 18,
              nv: 16,
              color: P.cyan,
              color2: P.gold,
              wireColor: P.gold,
              wireSt: 0.55,
              a: tNew * 0.74,
              shadeStrength: 0.45,
              yMaxScreen: 865,
              main: true,
            },
          },
        ]
      : []),
  ]);

  // Gradient step vector arrow connecting theta_old to theta on the base plane
  if (tNew > 0.04) {
    const pOld = cam.project([-0.88, -0.35, 0.02]);
    const pNew = cam.project([0.92, 0.32, 0.02]);
    if (pOld.visible && pNew.visible) {
      g.bezier(
        [pOld.x, pOld.y],
        [mix(pOld.x, pNew.x, 0.45), Math.min(pOld.y, pNew.y) - 34],
        [mix(pOld.x, pNew.x, 0.75), Math.min(pOld.y, pNew.y) - 24],
        [pNew.x, pNew.y],
        P.gold,
        {st: 3.2, a: tNew * 0.95, t: tNew, arrow: true, glow: 10, main: false},
      );
    }
  }

  // Deterministic stored trajectory beads sampled strictly from pi_{theta_old}
  const oldSamples: readonly [number, number][] = [
    [-1.25, -0.55],
    [-0.96, -0.25],
    [-0.78, -0.52],
    [-0.62, -0.18],
    [-1.08, -0.05],
    [-0.52, -0.45],
    [-1.32, -0.18],
    [-0.85, -0.68],
    [-0.72, 0.06],
    [-1.05, -0.42],
  ];
  const sampleAlpha = on(b, 'thetaOld', 40);
  const sampleProj: Point[] = [];
  for (let i = 0; i < oldSamples.length; i++) {
    const [sx, sy] = oldSamples[i];
    const sz = oldPeak(sx, sy) + 0.06;
    const pr = cam.project([sx, sy, sz]);
    if (pr.visible) {
      sampleProj.push([pr.x, pr.y]);
      drawGlowDot(g, pr.x, pr.y, 6.2, P.gold, {a: sampleAlpha * 0.95, glow: 10});
    }
  }

  // 3D peak labels
  const oldLbl = cam.project([-0.88, -0.35, 1.38]);
  if (oldLbl.visible && intro > 0.05) {
    g.tex(`\\pi_{\\theta_{\\mathrm{old}}}`, oldLbl.x - 16, Math.max(168, oldLbl.y), 32, 'formula', {
      color: P.lightCyan,
      a: intro,
    });
  }
  const newLbl = cam.project([0.92, 0.32, 1.52]);
  if (newLbl.visible && tNew > 0.05) {
    g.tex(`\\pi_\\theta`, newLbl.x + 14, Math.max(168, newLbl.y), 34, 'formula', {
      color: P.gold,
      a: tNew,
    });
  }

  // Right Vertical Return Gauge Apparatus (x: 1320..1780, y: 210..810)
  const gx = 1485;
  const gTop = 230;
  const gBot = 785;
  const targetY = 305; // true eta(theta) suspended high
  const oldY = 605; // naive unweighted average locked at eta(theta_old)
  const gaugeA = intro;

  // Vertical scale rail & ticks
  g.line([gx, gBot, gx, gTop], P.gloss, 2.8, gaugeA * 0.9, true, true);
  g.line([gx - 125, gBot, gx + 245, gBot], P.axis, 1.8, gaugeA * 0.65, false, true);
  for (let k = 0; k <= 4; k++) {
    const ty = mix(gBot, gTop + 30, k / 4);
    g.line([gx - 10, ty, gx + 10, ty], P.axis, 1.6, gaugeA * 0.75);
  }
  safeText(g, 'Return', gx, gTop - 28, 22, 'anchor', {color: P.gloss, a: gaugeA * 0.9});

  // Unweighted average column stuck at eta(theta_old)
  const barGrow = on(b, 'focus', 48);
  const barTopY = mix(gBot, oldY, barGrow);
  if (barGrow > 0.02) {
    const [aBlue, aCoral] = crossfade(tTrap);
    const barH = gBot - barTopY;
    if (aBlue > 0.01) {
      g.gradRect([gx + 28, barTopY, 84, barH], P.blue, P.lightCyan, {
        dir: 'y',
        line: P.lightCyan,
        st: 1.8,
        a: barGrow * aBlue * 0.85,
        main: true,
      });
    }
    if (aCoral > 0.01) {
      g.gradRect([gx + 28, barTopY, 84, barH], P.coral, P.orange, {
        dir: 'y',
        line: P.coral,
        st: 2,
        a: barGrow * aCoral * 0.9,
        glow: 10,
        main: true,
      });
    }
  }

  // True target eta(theta) line suspended above
  const tgtA = tNew;
  if (tgtA > 0.02) {
    g.line([gx - 18, targetY, gx + 160, targetY], P.gold, 3, tgtA, false, true, true, 10);
    drawGlowDot(g, gx, targetY, 7.5, P.gold, {a: tgtA, glow: 14});
    g.tex(`\\eta(\\theta)`, gx + 178, targetY, 32, 'formula', {
      color: P.gold,
      a: tgtA,
      align: 'left',
    });
  }

  // Biased needle locked at eta(theta_old)
  if (barGrow > 0.02) {
    const [nBlue, nCoral] = crossfade(tTrap);
    if (nBlue > 0.01) {
      g.line([gx - 58, oldY, gx + 150, oldY], P.lightCyan, 2.8, barGrow * nBlue, false, false);
      drawGlowDot(g, gx, oldY, 7, P.lightCyan, {a: barGrow * nBlue, glow: 8});
    }
    if (nCoral > 0.01) {
      g.line([gx - 58, oldY, gx + 150, oldY], P.coral, 3.2, barGrow * nCoral, false, false, false, 10);
      drawGlowDot(g, gx, oldY, 8, P.coral, {a: barGrow * nCoral, glow: 14});
    }
    if (nBlue > 0.01) {
      g.tex(`\\eta(\\theta_{\\mathrm{old}})`, gx + 168, oldY, 30, 'formula', {
        color: P.lightCyan,
        a: barGrow * nBlue,
        align: 'left',
      });
    }
    if (nCoral > 0.01) {
      g.tex(`\\eta(\\theta_{\\mathrm{old}})`, gx + 168, oldY, 30, 'formula', {
        color: P.coral,
        a: barGrow * nCoral,
        align: 'left',
      });
    }
  }

  // Stream arcs from stored old samples straight into the naive meter
  if (tTrap > 0.04 && sampleProj.length >= 3) {
    for (let k = 0; k < 3; k++) {
      const [sx, sy] = sampleProj[k * 3];
      g.bezier(
        [sx, sy],
        [mix(sx, gx, 0.45), sy - 50 + k * 24],
        [gx - 190, oldY - 25 + k * 14],
        [gx - 64, oldY],
        P.coral,
        {st: 2.2, a: tTrap * 0.72, t: tTrap, arrow: k === 1, dashed: k !== 1, glow: 6},
      );
    }
  }

  // Biased Target gap bracket between eta(theta_old) and eta(theta)
  if (tBiased > 0.02) {
    const bx = gx + 135;
    g.line([bx, oldY - 6, bx, targetY + 6], P.coral, 2.6, tBiased * 0.95, true, false, false, 8);
    g.line([bx, targetY + 6, bx, oldY - 6], P.coral, 2.6, tBiased * 0.95, true, false, false, 8);
    safeText(g, 'Biased Target', bx + 20, (targetY + oldY) * 0.5 - 14, 24, 'anchor', {
      color: P.coral,
      a: tBiased,
      align: 'left',
      weight: 700,
    });
  }

  // Distribution Shift bridge indicator
  if (tBridge > 0.02) {
    safeText(g, 'Distribution Shift', 650, 822, 26, 'anchor', {
      color: P.gold,
      a: tBridge,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// s22: Importance Sampling Identity (Overlapping Curves + Dynamic Stem Reweighting)
// ---------------------------------------------------------------------------
export function s22_importance_sampling_identity(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tTarget = on(b, 'target', 48);
  const tRatio = on(b, 'ratio', 42);
  const tReweight = on(b, 'reweight', 78);
  const tIdent = on(b, 'identity', 42);

  // Top Equation Progression via strict phaseSwap (3 clean phases, 0 overlap)
  const [p1Out, p1In] = phaseSwap(tRatio);
  const [p2Out, p2In] = phaseSwap(tIdent);

  const wInt = on(b, 'integral', 42);
  if (p1Out > 0.01 && wInt > 0.001) {
    g.tex(`\\mathbb{E}_{x \\sim \\textcolor{${P.gold}}{p_\\theta}}[f(x)] = \\int \\textcolor{${P.gold}}{p_\\theta(x)}\\,f(x)\\,dx`, 960, 115, 44, 'formula', {a: intro * p1Out, write: wInt});
  }
  const wRat = on(b, 'ratio', 42, 22);
  if (p1In * p2Out > 0.01 && wRat > 0.001) {
    g.tex(`\\int \\textcolor{${P.lightCyan}}{q(x)}\\,\\frac{\\textcolor{${P.gold}}{p_\\theta(x)}}{\\textcolor{${P.lightCyan}}{q(x)}}\\,f(x)\\,dx`, 960, 115, 46, 'formula', {a: p1In * p2Out, write: wRat});
  }
  const wId = on(b, 'identity', 42, 22);
  if (p2In > 0.01 && wId > 0.001) {
    g.tex(`\\mathbb{E}_{x \\sim \\textcolor{${P.gold}}{p_\\theta}}[f(x)] = \\mathbb{E}_{x \\sim \\textcolor{${P.lightCyan}}{q}}\\!\\left[\\frac{\\textcolor{${P.gold}}{p_\\theta(x)}}{\\textcolor{${P.lightCyan}}{q(x)}}\\,f(x)\\right]`, 960, 115, 44, 'formula', {a: p2In, write: wId, glow: 6});
  }

  // 2D Coordinate Stage (x: 150..1770, y: 295..805)
  const ax = createAxes2D({
    x0: 160,
    y0: 795,
    x1: 1750,
    y1: 295,
    xRange: [-3.2, 4.2],
    yRange: [0, 1.15],
  });

  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [-2, -1, 0, 1, 2, 3],
    yTicks: [0.25, 0.5, 0.75, 1.0],
    xFmt: v => String(v),
    yFmt: v => v.toFixed(2),
    gridAlpha: 0.12,
    main: true,
  });

  const qFn = (x: number) => 0.76 * gauss(x, -0.35, 1.18);
  const pFn = (x: number) => 0.96 * gauss(x, 1.15, 0.86);

  // Proposal distribution q(x) translucent area + curve
  const qPoly: Point[] = [[ax.px(-3.2), ax.py(0)]];
  for (let i = 0; i <= 72; i++) {
    const xv = mix(-3.2, 4.2, i / 72);
    qPoly.push([ax.px(xv), ax.py(qFn(xv))]);
  }
  qPoly.push([ax.px(4.2), ax.py(0)]);
  g.poly(qPoly, {fill: P.lightCyan, a: intro * 0.16, fillAlpha: 1, main: true});
  drawCurve2D(g, ax, qFn, {
    color: P.lightCyan,
    st: 3.4,
    a: intro,
    t: onAt(b, 0, 48),
    glow: 8,
    main: true,
  });

  // Target distribution p_theta(x) translucent area + curve
  if (tTarget > 0.01) {
    const pPoly: Point[] = [[ax.px(-3.2), ax.py(0)]];
    for (let i = 0; i <= 72; i++) {
      const xv = mix(-3.2, 4.2, i / 72);
      pPoly.push([ax.px(xv), ax.py(pFn(xv))]);
    }
    pPoly.push([ax.px(4.2), ax.py(0)]);
    const targetFillA = mix(0.11, 0.24, tReweight);
    g.poly(pPoly, {fill: P.gold, a: tTarget * targetFillA, fillAlpha: 1, main: true});
    drawCurve2D(g, ax, pFn, {
      color: P.gold,
      st: 3.8,
      a: tTarget,
      t: tTarget,
      glow: 10,
      main: true,
    });
  }

  // Vertical sample needles drawn from proposal q(x) that reweight by p_theta(x)/q(x)
  const xs = [
    -2.2, -1.8, -1.45, -1.1, -0.8, -0.5, -0.22, 0.05, 0.32, 0.58, 0.82, 1.05,
    1.28, 1.52, 1.78, 2.08, 2.42, 2.82,
  ];
  const stemIntro = on(b, 'twoDist', 48);
  if (stemIntro > 0.02) {
    for (let i = 0; i < xs.length; i++) {
      const xv = xs[i];
      const qv = qFn(xv);
      const pv = pFn(xv);
      const hCur = mix(qv, pv, tReweight);
      const sx = ax.px(xv);
      const yBase = ax.py(0);
      const yCur = ax.py(hCur);
      const up = pv >= qv;
      const [aInit, aWeighted] = crossfade(tReweight);

      if (aInit > 0.01) {
        g.line([sx, yBase, sx, yCur], P.cyan, 3.0, stemIntro * aInit * 0.85, false, false);
        g.dot(sx, yCur, 5.2, P.cyan, stemIntro * aInit, false, 6);
      }
      if (aWeighted > 0.01) {
        const col = up ? P.green : P.coral;
        g.line([sx, yBase, sx, yCur], col, 3.4, stemIntro * aWeighted * 0.92, false, false, false, 8);
        drawGlowDot(g, sx, yCur, 5.8, up ? P.gold : P.coral, {
          a: stemIntro * aWeighted,
          glow: 10,
        });
      }
    }
  }

  // Sparse crisp mathematical labels
  g.tex(`q(x)`, ax.px(-1.35), ax.py(0.76), 34, 'formula', {color: P.lightCyan, a: intro});
  safeText(g, 'Proposal', ax.px(-1.35), ax.py(0.65), 22, 'anchor', {color: P.lightCyan, a: intro * 0.85});

  if (tTarget > 0.05) {
    g.tex(`p_\\theta(x)`, ax.px(2.15), ax.py(0.95), 34, 'formula', {color: P.gold, a: tTarget});
    safeText(g, 'Target', ax.px(2.15), ax.py(0.84), 22, 'anchor', {color: P.gold, a: tTarget * 0.85});
  }

  // Upweight / downweight annotations once ratio reweighting lands
  if (tReweight > 0.25) {
    const rwA = ease((tReweight - 0.25) / 0.75);
    g.tex(`\\frac{p_\\theta}{q} < 1`, ax.px(-1.15), ax.py(0.24), 28, 'formula', {
      color: P.coral,
      a: rwA,
    });
    g.tex(`\\frac{p_\\theta}{q} > 1`, ax.px(1.22), ax.py(1.06), 28, 'formula', {
      color: P.green,
      a: rwA,
    });
  }

  safeText(g, 'Importance Sampling', 1650, 232, 24, 'anchor', {
    color: P.gloss,
    a: intro * 0.85,
    align: 'right',
  });
}

// ---------------------------------------------------------------------------
// s23: Action vs State Decomposition (Concentric Nested Rings + Ratio Formula)
// ---------------------------------------------------------------------------
export function s23_action_vs_state_decomposition(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tOuter = on(b, 'outerState', 54);
  const tInner = on(b, 'innerAction', 54);
  const tRatio = on(b, 'ratio', 48);
  const tIntract = on(b, 'intractable', 48);

  const cx = 590;
  const cy = 485;
  const rOuter = 295;
  const rInner = 148;

  // Outer Concentric Ring: Trajectory-induced state visitation d_{theta, t}
  const [aOuterBlue, aOuterCoral] = crossfade(tIntract);
  if (aOuterBlue > 0.01) {
    drawRing(g, cx, cy, rOuter, P.blue, {st: 3.4, a: intro * aOuterBlue * 0.88, glow: 8, segs: 64, main: true});
    drawRing(g, cx, cy, rOuter - 28, P.axis, {st: 1.4, a: intro * aOuterBlue * 0.45, glow: 0, segs: 56});
  }
  if (aOuterCoral > 0.01) {
    drawRing(g, cx, cy, rOuter, P.coral, {st: 4.0, a: intro * aOuterCoral * 0.96, glow: 14, segs: 64, main: true});
  }

  // Deterministic multi-step branching trajectory web inside the outer annulus
  if (tOuter > 0.02) {
    const branches = 12;
    for (let k = 0; k < branches; k++) {
      const ang0 = (k / branches) * Math.PI * 2 - Math.PI * 0.5;
      const ang1 = ang0 + (k % 2 === 0 ? 0.22 : -0.22);
      const p0: Point = [cx + Math.cos(ang0) * (rInner + 16), cy + Math.sin(ang0) * (rInner + 16)];
      const pMid: Point = [cx + Math.cos(ang0 + 0.08) * (rInner + 76), cy + Math.sin(ang0 + 0.08) * (rInner + 76)];
      const p1: Point = [cx + Math.cos(ang1) * (rOuter - 18), cy + Math.sin(ang1) * (rOuter - 18)];
      if (aOuterBlue > 0.01) {
        g.bezier(p0, pMid, pMid, p1, P.lightCyan, {
          st: 1.8,
          a: tOuter * aOuterBlue * 0.58,
          t: tOuter,
          glow: 4,
        });
        g.dot(pMid[0], pMid[1], 3.5, P.lightCyan, tOuter * aOuterBlue * 0.8);
        g.dot(p1[0], p1[1], 4.5, P.lightCyan, tOuter * aOuterBlue * 0.9, false, 6);
      }
      if (aOuterCoral > 0.01) {
        g.bezier(p0, pMid, pMid, p1, P.coral, {
          st: 1.8,
          a: tOuter * aOuterCoral * 0.65,
          t: tOuter,
          glow: 5,
        });
        g.dot(pMid[0], pMid[1], 3.5, P.coral, tOuter * aOuterCoral * 0.85);
        g.dot(p1[0], p1[1], 4.5, P.coral, tOuter * aOuterCoral * 0.95, false, 6);
      }
    }
  }

  // Outer label (smooth dual-layer crossfade)
  if (aOuterBlue > 0.01) {
    g.tex(`s_t \\sim d_{\\theta,t}`, cx, cy - rOuter - 38, 34, 'formula', {
      color: P.lightCyan,
      a: intro * aOuterBlue,
    });
    safeText(g, 'State Distribution', cx, cy + rOuter + 38, 24, 'anchor', {
      color: P.gloss,
      a: intro * aOuterBlue * 0.9,
    });
  }
  if (aOuterCoral > 0.01) {
    g.tex(`s_t \\sim d_{\\theta,t}`, cx, cy - rOuter - 38, 34, 'formula', {
      color: P.coral,
      a: intro * aOuterCoral,
    });
    safeText(g, 'State Distribution', cx, cy + rOuter + 38, 24, 'anchor', {
      color: P.coral,
      a: intro * aOuterCoral * 0.95,
    });
  }

  // Inner Concentric Ring: Local Action distribution pi_theta(a_t | s_t)
  const innerA = Math.max(intro * 0.45, tInner);
  drawRing(g, cx, cy, rInner, P.green, {st: 3.8, a: innerA, glow: 12, segs: 52, main: true});

  // 6 crisp local action probability bars inside the inner ring
  const oldProbs = [0.16, 0.34, 0.22, 0.14, 0.09, 0.05];
  const newProbs = [0.11, 0.46, 0.24, 0.10, 0.06, 0.03];
  const barBaseY = cy + 68;
  const barLeft = cx - 92;
  const barStep = 32;
  g.line([barLeft - 10, barBaseY, barLeft + 6 * barStep + 6, barBaseY], P.gloss, 1.8, innerA * 0.85);
  for (let i = 0; i < 6; i++) {
    const bx = barLeft + i * barStep;
    const hOld = oldProbs[i] * 240;
    const hNew = newProbs[i] * 240;
    // Ghost old action bar
    g.rect([bx, barBaseY - hOld, 22, hOld], P.blue, 1.8, innerA * 0.72, false, true);
    // Current policy action bar
    const hCur = mix(hOld, hNew, tInner);
    g.gradRect([bx + 3, barBaseY - hCur, 16, hCur], P.green, P.cyan, {
      dir: 'y',
      line: P.green,
      st: 1.2,
      a: innerA * 0.92,
      main: false,
    });
  }
  g.tex(`a_t \\sim \\pi_\\theta(\\cdot \\mid s_t)`, cx, cy - 82, 26, 'formula', {
    color: P.green,
    a: innerA,
  });

  // Right Panel: Action Ratio Formula & Tractability Contrast (x: 1020..1810, y: 175..780)
  // Leader curve from inner ring to right ratio equation
  if (tRatio > 0.02) {
    g.bezier(
      [cx + rInner + 8, cy - 40],
      [cx + rInner + 140, cy - 135],
      [965, 290],
      [1055, 290],
      P.green,
      {st: 2.8, a: tRatio * 0.92, t: tRatio, arrow: true, glow: 10},
    );
  }

  // Hero Likelihood Ratio Equation
  const wRat = on(b, 'ratio', 42);
  if (wRat > 0.001) {
    g.tex(`r_t(\\theta) = \\frac{\\textcolor{${P.cyan}}{\\pi_\\theta(a_t \\mid s_t)}}{\\textcolor{${P.blue}}{\\pi_{\\theta_{\\mathrm{old}}}(a_t \\mid s_t)}}`, 1430, 290, 46, 'formula', {a: tRatio, write: wRat, glow: 6});
  }

  // Clean structural contrast tracks on the right
  const trackX0 = 1075;
  const trackX1 = 1785;
  // Track 1: Local Action Ratio (Exact Ratio)
  const yAct = 515;
  g.line([trackX0, yAct, trackX1, yAct], P.green, 3.2, innerA * 0.9, false, true, false, 8);
  drawGlowDot(g, trackX0, yAct, 8, P.green, {a: innerA, glow: 12});
  drawGlowDot(g, trackX1, yAct, 8, P.cyan, {a: innerA, glow: 12});
  safeText(g, 'Local Action Ratio', trackX0 + 18, yAct - 34, 24, 'anchor', {
    color: P.white,
    a: innerA,
    align: 'left',
  });
  safeText(g, 'Exact Ratio', trackX1 - 14, yAct - 34, 24, 'anchor', {
    color: P.green,
    a: Math.max(innerA * 0.6, tRatio),
    align: 'right',
    weight: 700,
  });

  // Track 2: Outer State Visitation (Intractable)
  const yState = 685;
  const [sBlue, sCoral] = crossfade(tIntract);
  if (sBlue > 0.01) {
    g.line([trackX0, yState, trackX1, yState], P.blue, 2.6, tOuter * sBlue * 0.85, false, true, true);
    drawGlowDot(g, trackX0, yState, 8, P.blue, {a: tOuter * sBlue, glow: 10});
  }
  if (sCoral > 0.01) {
    g.line([trackX0, yState, trackX1, yState], P.coral, 3.4, tOuter * sCoral * 0.95, false, true, true, 12);
    drawGlowDot(g, trackX0, yState, 8, P.coral, {a: tOuter * sCoral, glow: 12});
  }
  safeText(g, 'Outer State Visitation', trackX0 + 18, yState - 34, 24, 'anchor', {
    color: P.gloss,
    a: tOuter,
    align: 'left',
  });
  if (tIntract > 0.02) {
    safeText(g, 'Intractable', trackX1 - 14, yState - 34, 26, 'anchor', {
      color: P.coral,
      a: tIntract,
      align: 'right',
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// s24: Local Surrogate Approximation (Frozen Outer Ring + 3D Trust Neighborhood + Eq. 21.16)
// ---------------------------------------------------------------------------
export function s24_local_surrogate_approximation(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tSwap = on(b, 'swapState', 54);
  const tSurr = on(b, 'surrogate', 48);
  const tContract = on(b, 'contract', 64);

  // Top Hero Equation with strict phaseSwap
  const [eq1Out, eq1In] = phaseSwap(tSurr);
  const wEq1 = on(b, 'swapState', 40);
  if (eq1Out > 0.01 && wEq1 > 0.001) {
    g.tex(`\\textcolor{${P.coral}}{d_{\\theta,t}} \\;\\approx\\; \\textcolor{${P.blue}}{d_{\\theta_{\\mathrm{old}},t}}`, 960, 102, 44, 'formula', {a: eq1Out, write: wEq1});
  }
  const wEq2 = on(b, 'surrogate', 48, 22);
  if (eq1In > 0.01 && wEq2 > 0.001) {
    g.tex(`J_{\\mathrm{IS}}(\\theta) = \\sum_{t=0}^{T-1} \\mathbb{E}_{s_t \\sim \\textcolor{${P.blue}}{d_{\\theta_{\\mathrm{old}},t}}}\\,\\mathbb{E}_{a_t \\sim \\textcolor{${P.blue}}{\\pi_{\\theta_{\\mathrm{old}}}}}\\!\\left[\\textcolor{${P.gold}}{r_t(\\theta)}\\,R_{\\ge t}\\right]`, 960, 104, 38, 'formula', {a: eq1In, write: wEq2, glow: 6});
  }

  // Left: Concentric Ring carried from s23 where outer d_{theta,t} freezes to d_{theta_old,t}
  const cx = 420;
  const cy = 530;
  const rOut = 235;
  const rIn = 118;
  const [aRed, aBlue] = crossfade(tSwap);
  if (aRed > 0.01) {
    drawRing(g, cx, cy, rOut, P.coral, {st: 3.4, a: intro * aRed * 0.9, glow: 10, segs: 56, main: true});
  }
  if (aBlue > 0.01) {
    drawRing(g, cx, cy, rOut, P.blue, {st: 3.8, a: intro * aBlue * 0.95, glow: 10, segs: 56, main: true});
  }
  drawRing(g, cx, cy, rIn, P.gold, {st: 3.6, a: intro * 0.95, glow: 12, segs: 48, main: true});

  // Inner exact ratio symbol
  g.tex(`r_t(\\theta)`, cx, cy, 34, 'formula', {color: P.gold, a: intro});
  safeText(g, 'Exact Action', cx, cy + 44, 21, 'anchor', {color: P.green, a: intro * 0.9});

  // Outer frozen state symbol (crossfaded cleanly)
  if (aRed > 0.01) {
    g.tex(`d_{\\theta,t}`, cx, cy - rOut - 34, 32, 'formula', {color: P.coral, a: intro * aRed});
  }
  if (aBlue > 0.01) {
    g.tex(`d_{\\theta_{\\mathrm{old}},t}`, cx, cy - rOut - 34, 32, 'formula', {color: P.lightCyan, a: intro * aBlue});
  }
  safeText(g, 'Frozen State Rollouts', cx, cy + rOut + 36, 22, 'anchor', {
    color: P.lightCyan,
    a: tSwap * 0.92,
  });

  // Right: 3D Trust Neighborhood Manifold (true eta(theta) vs local surrogate J_IS(theta))
  const cam = makeCam3D({
    yaw: -0.64,
    pitch: 0.43,
    dist: 6.4,
    cx: 1330,
    cy: 505,
    scale: 780,
    target: [0, 0, 0.35],
  });

  drawGrid3D(g, cam, {
    xRange: [-2.0, 2.0],
    yRange: [-2.0, 2.0],
    z: 0,
    stepX: 0.5,
    stepY: 0.5,
    color: P.axis,
    borderColor: P.blue,
    a: intro * 0.22,
    borderAlpha: intro * 0.52,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-2.0, 2.0],
    yRange: [-2.0, 2.0],
    zRange: [0, 1.45],
    origin: [-2.0, -2.0, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.72,
    st: 1.7,
    main: true,
  });

  // True objective eta(theta): gentle concave bowl peaking near (0.35, 0.25)
  const trueObj = (u: number, v: number) =>
    0.78 + 0.34 * u - 0.14 * u * u - 0.16 * v * v - 0.08 * u * u * u * 0.25;
  // Local surrogate J_IS(theta): matches value & first-order slope at (0,0), diverges far away
  const surrObj = (u: number, v: number) => 0.78 + 0.34 * u - 0.03 * (u * u + v * v);

  drawSurfaces3D(g, cam, [
    {
      fn: (u, v) => trueObj(u, v),
      uRange: [-1.85, 1.85],
      vRange: [-1.85, 1.85],
      opts: {
        nu: 16,
        nv: 16,
        color: P.cyan,
        color2: P.blue,
        wireColor: P.lightCyan,
        wireSt: 0.5,
        a: intro * 0.55,
        zClip: [0.05, 1.45],
        yMaxScreen: 865,
        main: true,
      },
    },
    ...(tSurr > 0.02
      ? [
          {
            fn: (u: number, v: number) => surrObj(u, v),
            uRange: [-1.85, 1.85] as readonly [number, number],
            vRange: [-1.85, 1.85] as readonly [number, number],
            opts: {
              nu: 16,
              nv: 16,
              color: P.gold,
              wireColor: P.gold,
              wireSt: 0.55,
              a: tSurr * 0.42,
              zClip: [0.05, 1.45] as readonly [number, number],
              yMaxScreen: 865,
              main: true,
            },
          },
        ]
      : []),
  ]);

  // Glowing Circular Trust Neighborhood Ring on the base plane around theta_old = (0,0)
  const ringR = 0.85;
  const ringPts: Vec3[] = [];
  for (let i = 0; i <= 48; i++) {
    const th = (i / 48) * Math.PI * 2;
    ringPts.push([Math.cos(th) * ringR, Math.sin(th) * ringR, 0.02]);
  }
  const ringA = Math.max(intro * 0.4, tContract);
  drawCurve3D(g, cam, ringPts, P.green, {st: 3.4, a: ringA, glow: 12, main: false});

  // Anchor dot at theta_old = (0,0) and moving theta staying safely inside the neighborhood
  const pAnchorBase = cam.project([0, 0, 0.02]);
  const pAnchorTop = cam.project([0, 0, trueObj(0, 0)]);
  if (pAnchorBase.visible && pAnchorTop.visible) {
    g.line([pAnchorBase.x, pAnchorBase.y, pAnchorTop.x, pAnchorTop.y], P.lightCyan, 2, intro * 0.7, false, false, true);
    drawGlowDot(g, pAnchorBase.x, pAnchorBase.y, 7, P.blue, {a: intro, glow: 10});
    drawGlowDot(g, pAnchorTop.x, pAnchorTop.y, 7, P.white, {a: intro, glow: 10});
  }

  // Smooth step of theta inside the trust ring on 'contract'
  const uStep = mix(0.0, 0.56, tContract);
  const vStep = mix(0.0, 0.24, tContract);
  const pStepBase = cam.project([uStep, vStep, 0.02]);
  const pStepTop = cam.project([uStep, vStep, surrObj(uStep, vStep)]);
  if (tContract > 0.04 && pStepBase.visible && pStepTop.visible) {
    g.line([pAnchorBase.x, pAnchorBase.y, pStepBase.x, pStepBase.y], P.green, 2.8, tContract, true, false, false, 8);
    g.line([pStepBase.x, pStepBase.y, pStepTop.x, pStepTop.y], P.gold, 2.2, tContract * 0.85, false, false, true);
    drawGlowDot(g, pStepBase.x, pStepBase.y, 7.5, P.green, {a: tContract, glow: 12});
    drawGlowDot(g, pStepTop.x, pStepTop.y, 7.5, P.gold, {a: tContract, glow: 12});
  }

  // Clean surface & neighborhood annotations
  const lblEta = cam.project([-1.25, 1.35, trueObj(-1.25, 1.35) + 0.16]);
  if (lblEta.visible) {
    g.tex(`\\eta(\\theta)`, lblEta.x, lblEta.y, 28, 'formula', {color: P.cyan, a: intro});
  }
  const lblSurr = cam.project([1.45, -1.1, surrObj(1.45, -1.1) + 0.14]);
  if (lblSurr.visible && tSurr > 0.05) {
    g.tex(`J_{\\mathrm{IS}}(\\theta)`, lblSurr.x, lblSurr.y, 28, 'formula', {color: P.gold, a: tSurr});
  }
  safeText(g, 'Close Neighborhood', 1330, 818, 25, 'anchor', {
    color: P.green,
    a: ringA,
    weight: 700,
  });
}

// ---------------------------------------------------------------------------
// s25: Advantage & KL Anchor (Centered Advantage Bars + Elastic Purple KL Tether)
// ---------------------------------------------------------------------------
export function s25_advantage_and_kl_anchor(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tBase = on(b, 'baseline', 48);
  const tAdv = on(b, 'advantage', 44);
  const tPos = on(b, 'posBranch', 48);
  const tNeg = on(b, 'negBranch', 48);
  const tSharpen = on(b, 'sharpen', 54);
  const tKl = on(b, 'kl', 40);

  // Top Hero Equation with clean phaseSwap (raw R_{>=t} -> centered Advantage)
  const [eq1Out, eq1In] = phaseSwap(tAdv);
  if (intro * eq1Out > 0.01) {
    g.tex(`J_{\\mathrm{IS}}(\\theta) = \\mathbb{E}\\!\\left[r_t(\\theta)\\,\\textcolor{${P.gold}}{R_{\\ge t}}\\right]`, 960, 98, 44, 'formula', {a: intro * eq1Out, write: 1});
  }
  const wAdv = on(b, 'advantage', 42, 20);
  if (eq1In > 0.01 && wAdv > 0.001) {
    g.tex(`\\textcolor{${P.gold}}{\\hat{A}_t} = R_{\\ge t} - \\textcolor{${P.lightCyan}}{V_{\\mathrm{old}}(s_t)}`, 960, 98, 46, 'formula', {a: eq1In, write: wAdv, glow: 6});
  }

  // Horizontal Baseline Datum Line V_old(s_t) & Vertical Advantage Axis spanning the main apparatus
  const yBase = 415;
  const xL = 175;
  const xR = 1755;
  g.line([xL, 625, xL, 195], P.gloss, 2.2, intro * 0.85, true, true);
  g.line([xL, yBase, xR, yBase], P.lightCyan, 2.8, Math.max(intro * 0.65, tBase), false, true, true, 8);
  g.tex(`V_{\\mathrm{old}}(s_t)`, xL - 14, yBase, 26, 'formula', {
    color: P.lightCyan,
    a: Math.max(intro * 0.7, tBase),
    align: 'right',
  });

  // Left Wing: Positive Advantage Bars (Good Action beating baseline)
  const posVals = [0.46, 0.86, 0.68, 0.98];
  const posXs = [275, 415, 555, 695];
  for (let i = 0; i < posVals.length; i++) {
    const bx = posXs[i];
    const hRaw = 110 + posVals[i] * 105;
    const hCentered = posVals[i] * 205;
    const h = mix(hRaw, hCentered, tAdv) * intro;
    const [aGold, aGreen] = crossfade(tPos);
    if (aGold > 0.01) {
      g.gradRect([bx, yBase - h, 86, h], P.blue, P.cyan, {
        dir: 'y',
        line: P.lightCyan,
        st: 1.6,
        a: intro * aGold * 0.8,
        main: true,
      });
    }
    if (aGreen > 0.01) {
      g.gradRect([bx, yBase - h, 86, h], P.green, P.lightCyan, {
        dir: 'y',
        line: P.green,
        st: 2.0,
        a: intro * aGreen * 0.92,
        glow: 10,
        main: true,
      });
    }
    if (tPos > 0.2) {
      const arrA = ease((tPos - 0.2) / 0.8);
      g.line([bx + 43, yBase - h - 10, bx + 43, yBase - h - 42], P.green, 2.8, arrA, true, false, false, 8);
    }
  }
  if (tPos > 0.05) {
    safeText(g, 'Good Action', 528, 174, 25, 'anchor', {color: P.green, a: tPos, weight: 700});
    g.tex(`\\hat{A}_t > 0`, 528, 458, 30, 'formula', {color: P.green, a: tPos});
  }

  // Right Wing: Negative Advantage Bars (Bad Action falling below baseline)
  const negVals = [0.44, 0.78, 0.95, 0.58];
  const negXs = [1095, 1235, 1375, 1515];
  for (let i = 0; i < negVals.length; i++) {
    const bx = negXs[i];
    const h = negVals[i] * 195 * intro;
    const yStart = mix(yBase - 36, yBase, tAdv);
    const [aGold, aCoral] = crossfade(tNeg);
    if (aGold > 0.01) {
      g.gradRect([bx, yStart, 86, h], P.blue, P.axis, {
        dir: 'y',
        line: P.gloss,
        st: 1.6,
        a: intro * aGold * 0.68,
        main: true,
      });
    }
    if (aCoral > 0.01) {
      g.gradRect([bx, yStart, 86, h], P.coral, P.orange, {
        dir: 'y',
        line: P.coral,
        st: 2.0,
        a: intro * aCoral * 0.92,
        glow: 10,
        main: true,
      });
    }
    if (tNeg > 0.2) {
      const arrA = ease((tNeg - 0.2) / 0.8);
      g.line([bx + 43, yStart + h + 10, bx + 43, yStart + h + 42], P.coral, 2.8, arrA, true, false, false, 8);
    }
  }
  if (tNeg > 0.05) {
    safeText(g, 'Bad Action', 1348, 372, 25, 'anchor', {color: P.coral, a: tNeg, weight: 700});
    g.tex(`\\hat{A}_t < 0`, 1348, 326, 30, 'formula', {color: P.coral, a: tNeg});
  }

  // Lower Elastic Purple KL Anchor Bridge (y: 675..835)
  const tetherA = Math.max(tSharpen * 0.75, tKl);
  if (tetherA > 0.02) {
    const yT = 735;
    const xOld = 540;
    // Policy orb gently pulls right then elastic tether pulls it back into equilibrium
    const stretch = mix(0, 1, tSharpen) - 0.22 * tKl;
    const xNew = mix(880, 1180, clamp(stretch));

    // Deterministic elastic coil spring between pi_{theta_old} and pi_theta
    const coils = 14;
    const springPts: Point[] = [];
    for (let i = 0; i <= coils * 8; i++) {
      const u = i / (coils * 8);
      const env = Math.sin(u * Math.PI);
      const sx = mix(xOld + 34, xNew - 34, u);
      const sy = yT + Math.sin(u * coils * Math.PI * 2) * 18 * env;
      springPts.push([sx, sy]);
    }
    g.path(springPts, P.purple, 3.2, tetherA * 0.95, true, false, 12);

    // Anchor orbs
    drawRing(g, xOld, yT, 32, P.blue, {st: 3.4, a: tetherA, glow: 10, main: true});
    drawGlowDot(g, xOld, yT, 12, P.lightCyan, {a: tetherA, glow: 10});
    g.tex(`\\pi_{\\theta_{\\mathrm{old}}}`, xOld, yT + 56, 28, 'formula', {color: P.lightCyan, a: tetherA});

    drawRing(g, xNew, yT, 32, P.cyan, {st: 3.4, a: tetherA, glow: 12, main: true});
    drawGlowDot(g, xNew, yT, 12, P.gold, {a: tetherA, glow: 12});
    g.tex(`\\pi_\\theta`, xNew, yT + 56, 28, 'formula', {color: P.cyan, a: tetherA});

    // Restoring pull arrow on pi_theta
    g.line([xNew - 46, yT - 34, xNew - 122, yT - 34], P.purple, 2.8, tetherA * 0.95, true, false, false, 10);
    safeText(g, 'KL Regularizer', (xOld + xNew) * 0.5, yT - 48, 22, 'anchor', {
      color: P.purple,
      a: tetherA,
      weight: 700,
    });

    // Right-side KL penalty formula (written cleanly at 'kl')
    const wKl = on(b, 'kl', 38);
    if (wKl > 0.001) {
      g.tex(`-\\beta\\,D_{\\mathrm{KL}}(\\pi_\\theta \\,\\|\\, \\pi_{\\theta_{\\mathrm{old}}})`, 1515, yT, 34, 'formula', {color: P.purple, a: tKl, write: wKl, glow: 6});
    }
  }
}
