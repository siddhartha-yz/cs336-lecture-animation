// CS229 Spring 2026 Lecture 17 · Act 3 (s21..s30):
// Value Iteration, Policy Iteration, Model Learning & Continuous MDPs.
// True 3B1B v4 Gold Standard: pure-English minimalist geometry, 0 CJK, 0 jitter, 0 clutter.
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  off,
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
import {measureTex} from '../../tex';
import {PAPER_INK} from '../../paper-texture';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

// Deterministic hash in [0, 1) for reproducible layouts (zero Math.random).
function detRand(seed: number): number {
  let h = (seed * 374761393 + 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function drawInkCurve(
  g: Stage,
  pts: readonly Point[],
  color: string,
  {
    st = 2.6,
    a = 1,
    t = 1,
    seed = 100,
    wobble = 0.45,
    dashed = false,
    main = false,
  }: {
    st?: number;
    a?: number;
    t?: number;
    seed?: number;
    wobble?: number;
    dashed?: boolean;
    main?: boolean;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0 || u <= 0.002 || pts.length < 2) return;
  const totalSegs = pts.length - 1;
  const maxF = u * totalSegs;
  for (let i = 0; i < totalSegs; i++) {
    const segT = clamp(maxF - i);
    if (segT <= 0.001) break;
    const p0 = pts[i];
    const p1 = pts[i + 1];
    g.inkLine([p0[0], p0[1], p1[0], p1[1]], color, {
      st,
      a,
      t: segT,
      dashed,
      seed: seed + i * 17,
      wobble,
      wetTip: segT < 0.99 && segT > 0.05,
      main,
    });
  }
}

// ===========================================================================
// s21 · Value Iteration & Bellman Backup Operator (1D State Chain Strip)
// ===========================================================================
const S21_VSTAR = [0.22, 0.29, 0.37, 0.44, 0.56, 0.70, 0.85, 1.00] as const;
const S21_REWARD = [0.00, 0.00, 0.00, -0.04, 0.00, 0.00, 0.00, 1.00] as const;

function computeVISeries(kFloat: number, isAsync: number): number[] {
  // Smooth continuous interpolation of Bellman backup rounds k = 0..7
  const gamma = 0.85;
  const n = S21_VSTAR.length;
  const rounds = 8;
  const syncHist: number[][] = [new Array(n).fill(0)];
  const asyncHist: number[][] = [new Array(n).fill(0)];

  for (let r = 0; r < rounds; r++) {
    const prevS = syncHist[r];
    const nextS = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      if (i === n - 1) {
        nextS[i] = 1.0;
      } else {
        const right = prevS[Math.min(n - 1, i + 1)];
        const stay = prevS[i];
        const left = prevS[Math.max(0, i - 1)];
        const expV = 0.82 * right + 0.12 * stay + 0.06 * left;
        nextS[i] = Math.min(S21_VSTAR[i], Math.max(0, S21_REWARD[i] + gamma * expV));
      }
    }
    syncHist.push(nextS);

    const nextA = [...asyncHist[r]];
    for (let i = n - 1; i >= 0; i--) {
      if (i === n - 1) {
        nextA[i] = 1.0;
      } else {
        const right = nextA[Math.min(n - 1, i + 1)];
        const stay = nextA[i];
        const left = nextA[Math.max(0, i - 1)];
        const expV = 0.82 * right + 0.12 * stay + 0.06 * left;
        nextA[i] = Math.min(S21_VSTAR[i], Math.max(0, S21_REWARD[i] + gamma * expV));
      }
    }
    asyncHist.push(nextA);
  }

  const kClamped = Math.max(0, Math.min(rounds, kFloat));
  const k0 = Math.floor(kClamped);
  const k1 = Math.min(rounds, k0 + 1);
  const frac = ease(kClamped - k0);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const vs = mix(syncHist[k0][i], syncHist[k1][i], frac);
    const va = mix(asyncHist[k0][i], asyncHist[k1][i], frac);
    out.push(mix(vs, va, isAsync));
  }
  return out;
}

function drawS21(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  if (intro <= 0) return;

  const tMdp = on(b, 'mdp', 40);
  const tVi = on(b, 'vi', 40);
  const tZero = on(b, 'zero', 42);
  const wEq = on(b, 'focus', 48);
  const tSync = on(b, 'sync', 44);
  const tAsync = on(b, 'async', 48);
  const tConv = on(b, 'converge', 48);

  // Top hero Bellman Optimality Update equation (single color-coded g.tex)
  if (wEq > 0.005) {
    g.tex(
      `\\textcolor{${P.cyan}}{V(s)} := \\textcolor{${P.green}}{R(s)} + \\max_{a \\in A}\\, \\gamma \\sum_{s'} \\textcolor{${P.blue}}{P_{sa}(s')}\\, \\textcolor{${P.gold}}{V(s')}`,
      960,
      112,
      36,
      'formula',
      {color: P.white, a: intro * clamp(wEq * 1.8), write: wEq},
    );
  } else {
    g.tex(
      `\\textcolor{${P.blue}}{P_{sa}(s')},\\quad \\textcolor{${P.green}}{R(s)}`,
      960,
      112,
      36,
      'formula',
      {color: P.white, a: intro * tMdp * off(b, 'focus', 24)},
    );
  }

  // Main 1D Value Iteration Stage (x: 170..1750, y: 215..810)
  const leftX = 180;
  const rightX = 1740;
  const baseY = 678;
  const topY = 258;
  const barHMax = baseY - topY; // 420px
  const n = S21_VSTAR.length;
  const colSpan = (rightX - leftX) / n;
  const barW = colSpan * 0.62;

  // Baseline rail & vertical value axis
  g.line([leftX - 24, baseY, rightX + 24, baseY], P.gloss, 2.4, intro * 0.92, true, true);
  g.line([leftX - 24, baseY, leftX - 24, topY - 32], P.gloss, 2.4, intro * 0.92, true, true);
  g.tex('V(s)', leftX - 66, topY - 12, 24, 'formula', {color: P.cyan, a: intro * 0.95});

  // Subtle horizontal reference ticks (0.0, 0.5, 1.0)
  for (const vTick of [0.5, 1.0]) {
    const ty = baseY - vTick * barHMax;
    g.line([leftX - 24, ty, rightX + 8, ty], P.axis, 1.1, intro * 0.25, false, false, true);
    g.text(vTick.toFixed(1), leftX - 42, ty, 20, 'number', {
      color: P.gloss,
      a: intro * 0.78,
      align: 'right',
    });
  }

  // Compute current value heights smoothly across scene timeline:
  // Before `zero`: gentle preview rise; at `zero`: smoothly reset to 0;
  // after `focus`: rise smoothly through synchronous Bellman backups, then async sweep, then lock to V*.
  let vals: number[];
  const previewScale = mix(0.28, 0.0, tZero) * ease(clamp((b.frame - 24) / 60));
  if (b.frame < 1194) {
    vals = S21_VSTAR.map((v, i) => v * previewScale * (0.65 + 0.35 * (i / (n - 1))));
  } else {
    const syncProgress = ease(clamp((b.frame - 1220) / 860)) * 5.2;
    const asyncExtra = ease(clamp((b.frame - 2196) / 280)) * 2.8;
    const baseVals = computeVISeries(syncProgress + asyncExtra, tAsync);
    vals = baseVals.map((v, i) => mix(v, S21_VSTAR[i], tConv));
  }

  // Golden V* optimal target profile (dashed polyline + summit caps)
  const vStarPts: Point[] = [];
  const starAlpha = intro * Math.max(0.28, tVi * 0.85, tConv);
  for (let i = 0; i < n; i++) {
    const cx = leftX + (i + 0.5) * colSpan;
    const sy = baseY - S21_VSTAR[i] * barHMax;
    vStarPts.push([cx, sy]);
    g.line([cx - barW * 0.52, sy, cx + barW * 0.52, sy], P.gold, 2.4, starAlpha * 0.88, false, true, true);
  }
  g.path(vStarPts, P.gold, 2.0, starAlpha * 0.55, false, true, 6);
  g.tex('V^*', rightX - 18, baseY - barHMax - 28, 28, 'formula', {
    color: P.gold,
    a: starAlpha,
  });

  // Draw the 8 state value columns + Bellman backup flow ribbons
  const sweepPos = mix(n - 0.5, 0.5, ease(clamp((b.frame - 2206) / 250)));

  for (let i = 0; i < n; i++) {
    const cx = leftX + (i + 0.5) * colSpan;
    const bx = cx - barW * 0.5;
    const h = Math.max(0, vals[i] * barHMax);
    const topBarY = baseY - h;

    // Synchronous ghost buffer outline (compute all new values before overwriting)
    const ghostA = intro * tSync * (1 - tAsync) * 0.72;
    if (ghostA > 0.01) {
      const nextH = Math.min(S21_VSTAR[i], vals[i] + 0.11 * (S21_VSTAR[i] - vals[i] + 0.08)) * barHMax;
      g.rect([bx - 3, baseY - nextH, barW + 6, nextH], P.lightCyan, 1.8, ghostA, false, true);
    }

    // Main value column (smooth dual-layer crossfade from cyan -> gold on convergence)
    const [cyanA, goldA] = crossfade(tConv * 0.82);
    if (h > 2) {
      g.gradRect([bx, topBarY, barW, h], P.blue, P.cyan, {
        dir: 'y',
        line: P.lightCyan,
        st: 1.6,
        a: intro * cyanA * 0.92,
        main: true,
      });
      if (goldA > 0.01) {
        g.gradRect([bx, topBarY, barW, h], P.cyan, P.gold, {
          dir: 'y',
          line: P.gold,
          st: 1.8,
          a: intro * goldA * 0.94,
          glow: 8 * goldA,
          main: true,
        });
      }
    }

    // Baseline zero-state dot + state index label
    drawGlowDot(g, cx, baseY, 4.5, P.cyan, {a: intro * Math.max(0.5, tZero), glow: 6});
    g.tex(`s_{${i + 1}}`, cx, baseY + 34, 24, 'formula', {color: P.gloss, a: intro * 0.92});

    // Reward marker on goal state s_8
    if (i === n - 1) {
      g.tex('R = +1', cx, baseY + 76, 22, 'formula', {color: P.green, a: intro * Math.max(0.45, tMdp)});
    }

    // Asynchronous sweep highlight glow ring
    if (tAsync > 0.05 && tConv < 0.95) {
      const dist = Math.abs(i - sweepPos);
      const pulse = Math.max(0, 1 - dist / 1.45) * tAsync * (1 - tConv);
      if (pulse > 0.02) {
        g.rect([bx - 5, topBarY - 5, barW + 10, h + 10], P.gold, 2.8, pulse * 0.9, false, false, 14);
      }
    }

    // Bellman backup arcs from s_{i+1} -> s_i along the chain
    if (i < n - 1) {
      const nx = leftX + (i + 1.5) * colSpan;
      const arcA = intro * Math.max(0.25 * tMdp, 0.72 * wEq);
      const archY = baseY + 94;
      g.bezier(
        [cx + 18, baseY + 56],
        [cx + colSpan * 0.35, archY],
        [nx - colSpan * 0.35, archY],
        [nx - 18, baseY + 56],
        P.blue,
        {st: 2.0, a: arcA * 0.78, arrow: true, main: true},
      );
      // Upward backup propagation arc from right neighbor summit to current column
      if (wEq > 0.2) {
        const yFrom = baseY - vals[i + 1] * barHMax;
        const yTo = topBarY;
        const midY = Math.min(yFrom, yTo) - 34;
        g.bezier(
          [nx, yFrom - 6],
          [nx - colSpan * 0.32, midY],
          [cx + colSpan * 0.32, midY],
          [cx, yTo - 6],
          P.gold,
          {st: 1.8, a: intro * wEq * 0.46, dashed: true, arrow: true},
        );
      }
    }

    // Converged golden summit dot
    if (tConv > 0.02) {
      drawGlowDot(g, cx, topBarY, 6.2, P.gold, {a: intro * tConv, glow: 12});
    }
  }

  // Zero-init formula tag during `zero..focus`
  const zeroTagA = intro * tZero * off(b, 'focus', 24);
  if (zeroTagA > 0.01) {
    g.tex('V(s) = 0', 960, baseY - 48, 30, 'formula', {color: P.lightCyan, a: zeroTagA});
  }

  // Sparse mode labels (<= 3 words each, clean phaseSwap between Synchronous & Asynchronous)
  const [lblSyncA, lblAsyncA] = phaseSwap(tAsync);
  safeText(g, 'Value Iteration', 220, 198, 26, 'anchor', {
    color: P.cyan,
    a: intro * tVi,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Synchronous Backup', 1710, 198, 25, 'anchor', {
    color: P.lightCyan,
    a: intro * tSync * lblSyncA,
    align: 'right',
    weight: 700,
  });
  safeText(g, 'Asynchronous Sweep', 1710, 198, 25, 'anchor', {
    color: P.gold,
    a: intro * lblAsyncA,
    align: 'right',
    weight: 700,
  });
  if (tConv > 0.05) {
    g.tex(`\\textcolor{${P.cyan}}{V} \\longrightarrow \\textcolor{${P.gold}}{V^*}`, 960, 198, 30, 'formula', {
      color: P.white,
      a: intro * tConv,
    });
  }
}

// ===========================================================================
// s22 · Cotton-Paper Plate #2: Bellman Optimality — Value vs. Policy Iteration
// (300gsm Arches Cotton Paper + PAPER_INK · Ma & Ng, CS229 Notes, §§19.1–19.2)
// ===========================================================================
function drawS22(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  if (intro <= 0) return;

  const tPlate = on(b, 'plate', 36);
  const wVi = on(b, 'vi', 48);
  const tVi = on(b, 'vi', 36);
  const tAsymp = on(b, 'asymp', 64);
  const tPi = on(b, 'pi', 36);
  const tFocus = on(b, 'focus', 36);
  const wEval = on(b, 'eval', 48);
  const wGreedy = on(b, 'greedy', 48);
  const tFinite = on(b, 'finite', 60);

  // Tactile cotton sheet settle over first 44f, then 100% locked identity (0 shimmer)
  const settle = ease(clamp(b.frame / 44));
  if (settle < 0.9999) {
    g.camera(mix(1.012, 1.0, settle), 0, mix(-6, 0, settle), [960, 460]);
  }

  // FIRST MARK MUST BE g.paper(...) so PAPER_INK is authorized by check-act-frames.ts
  // Box: x=140..1780 (w=1640 = 85.4%), y=92..828 (h=736 = 82.7% <= 86%)
  g.paper([140, 92, 1640, 736], intro, 229172);

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;

  // Masthead & Double Booktabs Rule
  const headA = intro * Math.max(0.75, tPlate);
  safeText(g, 'Bellman Optimality: Value vs. Policy Iteration', 202, 134, 23, 'anchor', {
    color: ink,
    a: headA,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Algorithms 4 & 5', 1718, 134, 20, 'source', {
    color: sepia,
    a: headA,
    align: 'right',
  });
  g.booktabsRule(202, 1718, 160, ruleInk, {
    a: intro * 0.85,
    t: ease(clamp(b.frame / 44)),
    double: true,
    seed: 2201,
  });

  // Center vertical divider separating Algorithm 4 (left) and Algorithm 5 (right)
  g.inkLine([960, 180, 960, 756], ruleInk, {
    st: 1.25,
    a: intro * 0.55,
    t: ease(clamp((b.frame - 18) / 48)),
    wobble: 0.4,
    wetTip: false,
    seed: 2203,
  });

  // -------------------------------------------------------------------------
  // LEFT COLUMN: Algorithm 4 · Value Iteration (Prussian Blue Ink)
  // -------------------------------------------------------------------------
  const leftColA = intro * Math.max(0.35, tVi);
  g.watercolor([206, 188, 7, 36], PAPER_INK.prussian, {
    a: leftColA * 0.92,
    t: Math.max(0.35, tVi),
    style: 'bar',
    seed: 2205,
    pooling: 0.9,
  });
  safeText(g, 'Algorithm 4 · Value Iteration', 228, 206, 23, 'anchor', {
    color: PAPER_INK.prussian,
    a: leftColA,
    align: 'left',
    weight: 700,
  });

  // VI Equation 1: Nonlinear Bellman backup
  if (wVi > 0.005) {
    const viTex = `\\textcolor{${PAPER_INK.prussian}}{V(s)} := R(s) + \\max_{a \\in A}\\, \\gamma \\sum_{s'} P_{sa}(s') V(s')`;
    const viSize = 27;
    const viX = 562;
    const viY = 278;
    const viW = measureTex(viTex, viSize).width;
    const vLeft = viX - viW * 0.5;
    const wV = measureTex('V(s)', viSize).width;
    if (wVi > 0.65) {
      const washT = ease((wVi - 0.65) / 0.35);
      g.watercolor([vLeft - 8, viY - 22, wV + 16, 44], PAPER_INK.prussianWash, {
        a: intro * 0.58,
        t: washT,
        style: 'wash',
        seed: 2207,
        pooling: 0.86,
      });
    }
    g.tex(viTex, viX, viY, viSize, 'formula', {
      color: ink,
      a: intro * clamp(wVi * 2.0),
      write: wVi,
      ink: 'fountain',
    });
  }

  // VI Equation 2: Greedy policy extraction after convergence
  if (tAsymp > 0.02) {
    g.tex(
      `\\pi^*(s) = \\arg\\max_{a \\in A} \\sum_{s'} P_{sa}(s') V^*(s')`,
      562,
      354,
      24,
      'formula',
      {color: sepia, a: intro * tAsymp, ink: 'fountain'},
    );
  }

  // Left Archival Plot: Asymptotic Error Decay ||V_t - V*||
  const lAx = createAxes2D({
    x0: 256,
    y0: 694,
    x1: 904,
    y1: 452,
    xRange: [0, 10],
    yRange: [0, 1.05],
  });
  const lPlotA = intro * Math.max(0.32, tVi * 0.85, tAsymp);
  g.inkLine([lAx.x0, lAx.y0, lAx.x1 + 14, lAx.y0], ink, {
    st: 2.0,
    a: lPlotA * 0.88,
    arrow: true,
    wobble: 0.35,
    wetTip: false,
    seed: 2211,
  });
  g.inkLine([lAx.x0, lAx.y0, lAx.x0, lAx.y1 - 14], ink, {
    st: 2.0,
    a: lPlotA * 0.88,
    arrow: true,
    wobble: 0.35,
    wetTip: false,
    seed: 2213,
  });
  g.tex('\\|V_t - V^*\\|_\\infty', lAx.x0 + 92, lAx.y1 - 18, 20, 'formula', {
    color: sepia,
    a: lPlotA * 0.92,
    ink: 'fountain',
  });
  safeText(g, 'Iterations t', (lAx.x0 + lAx.x1) * 0.5, lAx.y0 + 30, 20, 'gloss', {
    color: sepia,
    a: lPlotA * 0.9,
  });

  // Asymptotic curve approaching 0 (keeps small residual epsilon > 0)
  const viCurvePts: Point[] = [];
  for (let i = 0; i <= 36; i++) {
    const xv = (i / 36) * 10;
    const yv = 0.045 + 0.92 * Math.exp(-0.34 * xv);
    viCurvePts.push([lAx.px(xv), lAx.py(yv)]);
  }
  const viCurveT = Math.max(0.18 * tVi, tAsymp);
  drawInkCurve(g, viCurvePts, PAPER_INK.prussian, {
    st: 3.0,
    a: intro * Math.max(0.4, tVi),
    t: viCurveT,
    seed: 2219,
    wobble: 0.32,
  });

  // Residual error bracket at t = 9.5
  if (tAsymp > 0.5) {
    const resA = intro * ease((tAsymp - 0.5) / 0.5);
    const rx = lAx.px(9.2);
    const ry = lAx.py(0.045 + 0.92 * Math.exp(-0.34 * 9.2));
    g.watercolor([rx - 140, ry - 48, 170, 32], PAPER_INK.ochreWash, {
      a: resA * 0.46,
      t: resA,
      style: 'wash',
      seed: 2223,
    });
    safeText(g, 'Asymptotic', rx - 56, ry - 32, 20, 'anchor', {
      color: PAPER_INK.ochre,
      a: resA,
      weight: 700,
    });
  }

  // -------------------------------------------------------------------------
  // RIGHT COLUMN: Algorithm 5 · Policy Iteration (Emerald + Vermilion Ink)
  // -------------------------------------------------------------------------
  const rightColA = intro * Math.max(0.28, tPi, tFocus);
  g.watercolor([1004, 188, 7, 36], PAPER_INK.emerald, {
    a: rightColA * 0.92,
    t: Math.max(0.28, tPi),
    style: 'bar',
    seed: 2231,
    pooling: 0.9,
  });
  safeText(g, 'Algorithm 5 · Policy Iteration', 1026, 206, 23, 'anchor', {
    color: PAPER_INK.emerald,
    a: rightColA,
    align: 'left',
    weight: 700,
  });

  // PI Equation 1: Exact Linear Bellman Evaluation
  if (wEval > 0.005) {
    const evalTex = `\\textcolor{${PAPER_INK.emerald}}{V} := V^{\\pi} \\quad \\bigl(V = R + \\gamma P^{\\pi} V\\bigr)`;
    const evalSize = 27;
    const evalX = 1358;
    const evalY = 278;
    const evalW = measureTex(evalTex, evalSize).width;
    const eLeft = evalX - evalW * 0.5;
    const wVpi = measureTex('V := V^{\\pi}', evalSize).width;
    if (wEval > 0.65) {
      const washT = ease((wEval - 0.65) / 0.35);
      g.watercolor([eLeft - 8, evalY - 22, wVpi + 16, 44], PAPER_INK.emeraldWash, {
        a: intro * 0.55,
        t: washT,
        style: 'wash',
        seed: 2233,
        pooling: 0.85,
      });
    }
    g.tex(evalTex, evalX, evalY, evalSize, 'formula', {
      color: ink,
      a: intro * clamp(wEval * 2.0),
      write: wEval,
      ink: 'fountain',
    });
  }

  // PI Equation 2: Greedy Policy Improvement
  if (wGreedy > 0.005) {
    const grTex = `\\textcolor{${PAPER_INK.vermilion}}{\\pi(s)} := \\arg\\max_{a \\in A} \\sum_{s'} P_{sa}(s') V(s')`;
    const grSize = 26;
    const grX = 1358;
    const grY = 354;
    const grW = measureTex(grTex, grSize).width;
    const gLeft = grX - grW * 0.5;
    if (wGreedy > 0.65) {
      const washT = ease((wGreedy - 0.65) / 0.35);
      g.watercolor([gLeft, grY + 34, grW, 8], PAPER_INK.vermilionWash, {
        a: intro * 0.72,
        t: washT,
        style: 'underline',
        seed: 2237,
      });
    }
    g.tex(grTex, grX, grY, grSize, 'formula', {
      color: ink,
      a: intro * clamp(wGreedy * 2.0),
      write: wGreedy,
      ink: 'fountain',
    });
  }

  // Right Archival Plot: Exact Finite-Step Lock
  const rAx = createAxes2D({
    x0: 1054,
    y0: 694,
    x1: 1694,
    y1: 452,
    xRange: [0, 5],
    yRange: [0, 1.05],
  });
  const rPlotA = intro * Math.max(0.26, tPi * 0.85, tFinite);
  g.inkLine([rAx.x0, rAx.y0, rAx.x1 + 14, rAx.y0], ink, {
    st: 2.0,
    a: rPlotA * 0.88,
    arrow: true,
    wobble: 0.35,
    wetTip: false,
    seed: 2241,
  });
  g.inkLine([rAx.x0, rAx.y0, rAx.x0, rAx.y1 - 14], ink, {
    st: 2.0,
    a: rPlotA * 0.88,
    arrow: true,
    wobble: 0.35,
    wetTip: false,
    seed: 2243,
  });
  g.tex('\\|V^{\\pi_t} - V^*\\|_\\infty', rAx.x0 + 102, rAx.y1 - 18, 20, 'formula', {
    color: sepia,
    a: rPlotA * 0.92,
    ink: 'fountain',
  });
  safeText(g, 'Policy Updates', (rAx.x0 + rAx.x1) * 0.5, rAx.y0 + 30, 20, 'gloss', {
    color: sepia,
    a: rPlotA * 0.9,
  });

  // Discrete finite-step drop to exact 0 at t = 3
  const piStepPts: Point[] = [
    [rAx.px(0), rAx.py(0.94)],
    [rAx.px(1), rAx.py(0.94)],
    [rAx.px(1), rAx.py(0.46)],
    [rAx.px(2), rAx.py(0.46)],
    [rAx.px(2), rAx.py(0.16)],
    [rAx.px(3), rAx.py(0.16)],
    [rAx.px(3), rAx.py(0.0)],
    [rAx.px(4.8), rAx.py(0.0)],
  ];
  const piStepT = Math.max(0.22 * tFocus, 0.55 * wEval, 0.78 * wGreedy, tFinite);
  drawInkCurve(g, piStepPts, PAPER_INK.emerald, {
    st: 3.1,
    a: intro * Math.max(0.32, tFocus),
    t: piStepT,
    seed: 2247,
    wobble: 0.28,
  });

  // Exact lock callout at t = 3
  if (tFinite > 0.35) {
    const lockA = intro * ease((tFinite - 0.35) / 0.65);
    const lx = rAx.px(3);
    const ly = rAx.py(0.0);
    g.dot(lx, ly, 6.5, PAPER_INK.vermilion, lockA);
    g.watercolor([lx + 18, ly - 88, 210, 44], PAPER_INK.goldWash, {
      a: lockA * 0.62,
      t: lockA,
      style: 'wash',
      seed: 2251,
      pooling: 0.9,
    });
    g.tex(`\\text{Exact } V^*,\\, \\pi^*`, lx + 122, ly - 66, 23, 'formula', {
      color: ink,
      a: lockA,
      ink: 'fountain',
    });
  }

  // Footer Booktabs Rule & Scholarly Citation
  g.booktabsRule(202, 1718, 766, ruleInk, {
    a: intro * 0.62,
    t: ease(clamp((b.frame - 24) / 48)),
    double: false,
    seed: 2259,
  });
  safeText(g, 'Ma & Ng, CS229 Notes, §§19.1–19.2, pp. 230–232', 1718, 796, 19, 'source', {
    color: sepia,
    a: intro * 0.9,
    align: 'right',
  });
}

// ===========================================================================
// s23 · k-Step Policy Evaluation VE(pi, k) & Scale Trade-Off
// ===========================================================================
function drawS23(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  if (intro <= 0) return;

  const tSmall = on(b, 'small', 40);
  const tHuge = on(b, 'huge', 44);
  const wEq = on(b, 'focus', 48);
  const tK1 = on(b, 'k1', 42);
  const tKinf = on(b, 'kinf', 46);
  const tSweet = on(b, 'sweet', 48);

  // Top unified Algorithm 6 VE(pi, k) equation
  if (wEq > 0.005) {
    g.tex(
      `\\textcolor{${P.cyan}}{\\mathrm{VE}(\\pi, k)}:\\; V^{(j+1)}(s) := R(s) + \\gamma \\sum_{s'} P_{s\\pi(s)}(s') V^{(j)}(s'),\\; j < \\textcolor{${P.gold}}{k}`,
      960,
      96,
      30,
      'formula',
      {color: P.white, a: intro * clamp(wEq * 1.8), write: wEq},
    );
  }

  // -------------------------------------------------------------------------
  // UPPER SPECTRUM RULER: k = 1 (Value Iteration) ... k = infinity (Policy Iteration)
  // -------------------------------------------------------------------------
  const rLeft = 260;
  const rRight = 1660;
  const rY = 216;
  const rulerA = intro * Math.max(0.32, wEq);

  // Gradient spectrum bar
  g.gradRect([rLeft, rY - 7, rRight - rLeft, 14], P.cyan, P.gold, {
    dir: 'x',
    line: P.gloss,
    st: 1.2,
    a: rulerA * 0.85,
    main: true,
  });

  // Tick marks along k spectrum
  const kTicks: readonly [number, string][] = [
    [0.0, '1'],
    [0.2, '2'],
    [0.4, '4'],
    [0.6, '16'],
    [0.8, '100'],
    [1.0, '\\infty'],
  ];
  for (const [u, lbl] of kTicks) {
    const tx = mix(rLeft, rRight, u);
    g.line([tx, rY - 16, tx, rY + 16], P.white, 2.0, rulerA * 0.9, false, false);
    g.tex(`k = ${lbl}`, tx, rY + 42, 22, 'formula', {
      color: u === 0 ? P.cyan : u === 1 ? P.gold : P.gloss,
      a: rulerA * 0.92,
    });
  }

  // Left & Right endpoint labels
  safeText(g, 'Value Iteration', rLeft, rY - 40, 24, 'anchor', {
    color: P.cyan,
    a: rulerA,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Policy Iteration', rRight, rY - 40, 24, 'anchor', {
    color: P.gold,
    a: rulerA,
    align: 'right',
    weight: 700,
  });

  // Animated luminous slider beacon along the k-axis:
  // Starts at center (0.5) -> sweeps to k=1 (0.0) at `k1` -> sweeps to k=inf (1.0) at `kinf` -> returns to k=1 (0.0) at `sweet`
  const posAfterK1 = mix(0.48, 0.0, tK1);
  const posAfterKinf = mix(posAfterK1, 1.0, tKinf);
  const beaconU = mix(posAfterKinf, 0.0, tSweet);
  const beaconX = mix(rLeft, rRight, beaconU);
  if (wEq > 0.1) {
    const [cyanBeaconA, goldBeaconA] = crossfade(beaconU);
    drawRing(g, beaconX, rY, 20, P.cyan, {st: 3.0, a: intro * wEq * cyanBeaconA, glow: 14});
    drawRing(g, beaconX, rY, 20, P.gold, {st: 3.0, a: intro * wEq * goldBeaconA, glow: 14});
    drawGlowDot(g, beaconX, rY, 8.5, P.white, {a: intro * wEq, glow: 12});
  }

  // -------------------------------------------------------------------------
  // LOWER SCALE TRADE-OFF PLOT: |S| vs Computation Cost
  // -------------------------------------------------------------------------
  const ax = createAxes2D({
    x0: 260,
    y0: 786,
    x1: 1640,
    y1: 356,
    xRange: [1, 6], // log10(|S|) from 10^1 to 10^6
    yRange: [0, 10],
  });

  // Shaded Small |S| vs Large |S| regimes
  const crossX = 3.25;
  const crossPx = ax.px(crossX);
  if (tSmall > 0.01) {
    g.poly(
      [
        [ax.x0, ax.y0],
        [crossPx, ax.y0],
        [crossPx, ax.y1],
        [ax.x0, ax.y1],
      ],
      {fill: P.gold, a: intro * tSmall * 0.08, fillAlpha: 1, main: false},
    );
    safeText(g, 'Small |S|', (ax.x0 + crossPx) * 0.5, ax.y1 + 28, 22, 'anchor', {
      color: P.gold,
      a: intro * tSmall * 0.9,
      weight: 700,
    });
  }
  if (tHuge > 0.01) {
    g.poly(
      [
        [crossPx, ax.y0],
        [ax.x1, ax.y0],
        [ax.x1, ax.y1],
        [crossPx, ax.y1],
      ],
      {fill: P.cyan, a: intro * tHuge * 0.07, fillAlpha: 1, main: false},
    );
    safeText(g, 'Large |S|', (crossPx + ax.x1) * 0.5, ax.y1 + 28, 22, 'anchor', {
      color: P.cyan,
      a: intro * tHuge * 0.9,
      weight: 700,
    });
  }

  const scaleLabels = ['10', '100', '1K', '10K', '100K', '1M'] as const;
  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [1, 2, 3, 4, 5, 6],
    yTicks: [2, 5, 8],
    xFmt: (v) => scaleLabels[Math.max(0, Math.min(5, Math.round(v) - 1))],
    yFmt: () => '',
    gridAlpha: 0.14,
  });

  g.tex('\\text{State Space } |S|', 960, 846, 25, 'formula', {color: P.gloss, a: intro * 0.92});
  safeText(g, 'Compute Cost', 152, 560, 23, 'anchor', {color: P.gloss, a: intro * 0.9});

  // Policy Iteration cost curve: cheap at small |S|, explodes cubically O(|S|^3)
  const piCost = (x: number) => 0.85 + 0.14 * Math.pow(Math.max(0, x - 0.8), 2.85);
  // Value Iteration cost curve: moderate at small |S|, gentle growth O(|S|^2 |A|)
  const viCost = (x: number) => 2.15 + 0.62 * Math.pow(Math.max(0, x - 0.8), 1.28);

  const piCurveT = Math.max(0.35 * intro, tSmall * 0.65, tHuge);
  const viCurveT = Math.max(0.35 * intro, tHuge);

  drawCurve2D(g, ax, piCost, {
    color: P.gold,
    st: 4.0,
    a: intro * 0.95,
    t: piCurveT,
    glow: 12,
    main: true,
  });
  drawCurve2D(g, ax, viCost, {
    color: P.cyan,
    st: 4.0,
    a: intro * 0.95,
    t: viCurveT,
    glow: 12,
    main: true,
  });

  // Crossover marker & complexity labels
  const cyVal = viCost(crossX);
  if (tHuge > 0.35) {
    const crA = intro * ease((tHuge - 0.35) / 0.65);
    drawProbe2D(g, ax, crossX, cyVal, {a: crA, vProgress: crA, color: P.white, glow: 8});
    g.tex(`\\textcolor{${P.gold}}{O(|S|^3)}`, ax.px(4.85), ax.py(8.8), 26, 'formula', {
      color: P.gold,
      a: crA,
    });
    g.tex(`\\textcolor{${P.cyan}}{O(|S|^2 |A|)}`, ax.px(5.35), ax.py(5.55), 26, 'formula', {
      color: P.cyan,
      a: crA,
    });
  }

  // Sweet-spot highlight ring on Value Iteration curve at `sweet`
  if (tSweet > 0.05) {
    const sx = ax.px(5.2);
    const sy = ax.py(viCost(5.2));
    drawRing(g, sx, sy, 18, P.green, {st: 3.2, a: intro * tSweet, glow: 14});
    safeText(g, 'Sweet Spot (k = 1)', sx - 24, sy - 42, 23, 'anchor', {
      color: P.green,
      a: intro * tSweet,
      align: 'right',
      weight: 700,
    });
  }
}

// ===========================================================================
// s24 · Model Learning from Experience Trials & Empirical MLE Counts
// ===========================================================================
function drawS24(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  if (intro <= 0) return;

  const tPend = on(b, 'pendulum', 40);
  const tModel = on(b, 'model', 40);
  const tRoll = on(b, 'rollout', 44);
  const wEq = on(b, 'focus', 48);
  const tZero = on(b, 'zeroVisit', 46);
  const tRew = on(b, 'reward', 44);
  const tLoop = on(b, 'loop', 48);

  // Top MLE Transition Formula
  if (wEq > 0.005) {
    g.tex(
      `\\textcolor{${P.cyan}}{\\hat{P}_{sa}(s')} = \\frac{\\textcolor{${P.gold}}{\\#(s, a \\to s')}}{\\textcolor{${P.green}}{\\#(s, a)}}`,
      960,
      106,
      38,
      'formula',
      {color: P.white, a: intro * clamp(wEq * 1.8), write: wEq},
    );
  } else {
    safeText(g, 'Model Learning', 960, 106, 30, 'anchor', {
      color: P.cyan,
      a: intro * Math.max(0.5, tModel) * off(b, 'focus', 24),
      weight: 700,
    });
  }

  // -------------------------------------------------------------------------
  // LEFT-UPPER: Animated Inverted Pendulum Trial Emitter (x: 110..440, y: 210..495)
  // -------------------------------------------------------------------------
  const trackY = 442;
  const trackX0 = 135;
  const trackX1 = 425;
  g.rect([108, 212, 344, 286], P.axis, 1.8, intro * 0.65, true);
  safeText(g, 'Experience Trials', 280, 240, 22, 'anchor', {
    color: P.cyan,
    a: intro * 0.92,
    weight: 700,
  });

  // Pendulum track + smoothly moving cart + swinging pole (stops gently near scene end)
  const simTime = Math.min(b.frame, 2360) / 60;
  const cartX = 280 + 68 * Math.sin(simTime * 1.35) * Math.max(0.25, tPend);
  const theta = 0.48 * Math.cos(simTime * 2.15) * Math.max(0.3, tPend);
  const poleLen = 112;
  const bobX = cartX + Math.sin(theta) * poleLen;
  const bobY = trackY - 18 - Math.cos(theta) * poleLen;

  g.line([trackX0, trackY, trackX1, trackY], P.gloss, 2.4, intro * 0.85, false, false);
  g.gradRect([cartX - 34, trackY - 22, 68, 22], P.blue, P.cyan, {
    line: P.lightCyan,
    st: 1.5,
    a: intro * 0.92,
    main: false,
  });
  g.line([cartX, trackY - 20, bobX, bobY], P.white, 3.4, intro * 0.95, false, false, false, 6);
  drawGlowDot(g, bobX, bobY, 10, P.gold, {a: intro, glow: 12});

  // Flowing trajectory ribbon from pendulum to count matrix
  if (tRoll > 0.02) {
    const flowT = ease(clamp((b.frame - 978) / 70));
    g.bezier([452, 345], [488, 345], [500, 345], [534, 345], P.cyan, {
      st: 3.0,
      a: intro * tRoll * 0.9,
      t: flowT,
      arrow: true,
      glow: 8,
    });
    g.tex('s_0 \\to s_1 \\to s_2', 280, 474, 21, 'formula', {color: P.gloss, a: intro * tRoll * 0.9});
  }

  // -------------------------------------------------------------------------
  // LEFT-LOWER: Average Observed Reward Estimator (x: 108..452, y: 534..806)
  // -------------------------------------------------------------------------
  const rewBoxA = intro * Math.max(0.3, tRew);
  g.rect([108, 534, 344, 272], P.axis, 1.8, rewBoxA * 0.72, true);
  safeText(g, 'Empirical Reward', 280, 566, 22, 'anchor', {
    color: P.green,
    a: rewBoxA,
    weight: 700,
  });
  g.tex('\\hat{R}(s) = \\text{mean}(r_i)', 280, 610, 22, 'formula', {color: P.white, a: rewBoxA});
  const rewVals = [0.35, 0.62, 0.88, 0.48];
  for (let i = 0; i < 4; i++) {
    const ry = 650 + i * 35;
    const rw = 200 * rewVals[i] * Math.max(0.15, tRew);
    g.tex(`s_${i + 1}`, 144, ry + 8, 20, 'formula', {color: P.gloss, a: rewBoxA});
    g.gradRect([178, ry - 4, rw, 22], P.blue, P.green, {
      line: P.green,
      st: 1.2,
      a: rewBoxA * 0.9,
      main: false,
    });
  }

  // -------------------------------------------------------------------------
  // CENTER: 4x4 Empirical Transition Count Matrix (x: 536..1136, y: 212..806)
  // -------------------------------------------------------------------------
  const mx = 536;
  const my = 212;
  const mw = 600;
  const mh = 594;
  g.rect([mx, my, mw, mh], P.axis, 1.8, intro * 0.78, true);
  safeText(g, 'Empirical Counts', mx + mw * 0.5, my + 30, 23, 'anchor', {
    color: P.gold,
    a: intro * 0.95,
    weight: 700,
  });

  // Column headers s'_1 .. s'_4
  const cellX0 = mx + 124;
  const cellY0 = my + 106;
  const colW = (mw - 144) / 4;
  const rowH = (mh - 134) / 4;

  for (let c = 0; c < 4; c++) {
    g.tex(`s'_{${c + 1}}`, cellX0 + (c + 0.5) * colW, cellY0 - 24, 22, 'formula', {
      color: P.lightCyan,
      a: intro * 0.92,
    });
  }

  // Empirical counts per (s, a) row (row 3 has 0 visits -> uniform 1/|S| fallback!)
  const countTarget = [
    [14, 4, 2, 0],
    [2, 12, 5, 1],
    [0, 3, 11, 6],
    [0, 0, 0, 0], // unvisited pair -> default 1/|S| = 0.25
  ];
  const fillProg = ease(clamp((b.frame - 980) / 560));

  for (let r = 0; r < 4; r++) {
    const ry = cellY0 + r * rowH;
    const isUnvisited = r === 3;
    if (isUnvisited) {
      const [gA, cA] = crossfade(tZero);
      g.tex(`(s_${r + 1}, a)`, mx + 64, ry + rowH * 0.5, 21, 'formula', {color: P.gloss, a: intro * 0.92 * gA});
      g.tex(`(s_${r + 1}, a)`, mx + 64, ry + rowH * 0.5, 21, 'formula', {color: P.lightCyan, a: intro * 0.92 * cA});
    } else {
      g.tex(`(s_${r + 1}, a)`, mx + 64, ry + rowH * 0.5, 21, 'formula', {color: P.gloss, a: intro * 0.92});
    }

    const rowTotal = countTarget[r].reduce((a, v) => a + v, 0);
    for (let c = 0; c < 4; c++) {
      const cx = cellX0 + c * colW;
      const cellW = colW - 10;
      const cellH = rowH - 12;

      g.rect([cx, ry, cellW, cellH], P.axis, 1.2, intro * 0.55, false);

      if (!isUnvisited) {
        const prob = (countTarget[r][c] / rowTotal) * fillProg;
        if (prob > 0.01) {
          const barW = (cellW - 16) * prob;
          g.gradRect([cx + 8, ry + cellH - 28, barW, 18], P.blue, P.cyan, {
            line: P.lightCyan,
            st: 1.0,
            a: intro * 0.88,
            main: false,
          });
        }
        const curCnt = Math.round(countTarget[r][c] * fillProg);
        const curDen = Math.max(1, Math.round(rowTotal * fillProg));
        if (fillProg > 0.08) {
          g.text(`${curCnt}/${curDen}`, cx + cellW * 0.5, ry + 34, 20, 'number', {
            color: countTarget[r][c] >= 10 ? P.gold : P.white,
            a: intro * Math.min(1, fillProg * 2),
          });
        }
      } else {
        // Unvisited row: defaults to uniform 1/|S| at `zeroVisit`
        if (tZero > 0.02) {
          const barW = (cellW - 16) * 0.25 * tZero;
          g.data([cx + 8, ry + cellH - 28, barW, 18], P.lightCyan, intro * tZero * 0.72);
          g.tex('1/|S|', cx + cellW * 0.5, ry + 34, 20, 'formula', {
            color: P.lightCyan,
            a: intro * tZero,
          });
        } else {
          g.text('0/0', cx + cellW * 0.5, ry + 34, 20, 'number', {
            color: P.axis,
            a: intro * 0.7,
          });
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // RIGHT STAGE: Model-Based RL Closed Loop (x: 1200..1810, y: 212..806)
  // -------------------------------------------------------------------------
  const loopA = intro * Math.max(0.32, tModel * 0.65, tLoop);
  const cxL = 1506;
  const cyL = 508;
  const nodes: readonly [string, number, number, string][] = [
    ['Rollout', cxL, 266, P.cyan],
    ['Count MLE', 1696, cyL, P.gold],
    ['Warm-Start VI', cxL, 748, P.green],
    ['Greedy Policy', 1316, cyL, P.purple],
  ];

  // Outer curved loop arrows connecting the 4 nodes clockwise
  const edges: readonly [Point, Point, Point, Point, string][] = [
    [[cxL + 95, 286], [1660, 312], [1696, 382], [1696, 466], P.cyan],
    [[1696, 550], [1696, 634], [1656, 712], [cxL + 108, 738], P.gold],
    [[cxL - 108, 738], [1356, 712], [1316, 634], [1316, 550], P.green],
    [[1316, 466], [1316, 382], [1356, 312], [cxL - 95, 286], P.purple],
  ];

  for (let i = 0; i < edges.length; i++) {
    const [p0, c1, c2, p1, col] = edges[i];
    g.bezier(p0, c1, c2, p1, col, {
      st: 3.0,
      a: loopA * 0.85,
      arrow: true,
      glow: 10 * tLoop,
      main: true,
    });
  }

  // Node cards (crisp double-bordered rectangles — ZERO g.glass()!)
  for (const [title, nx, ny, col] of nodes) {
    const nw = 196;
    const nh = 68;
    g.rect([nx - nw * 0.5, ny - nh * 0.5, nw, nh], col, 2.4, loopA * 0.95, true, false, 8 * tLoop);
    safeText(g, title, nx, ny, 22, 'anchor', {
      color: col,
      a: loopA,
      weight: 700,
    });
  }

  // Center label inside closed loop
  safeText(g, 'Model-Based', cxL, cyL - 14, 22, 'anchor', {color: P.white, a: loopA * 0.9, weight: 700});
  safeText(g, 'RL Loop', cxL, cyL + 16, 22, 'gloss', {color: P.gloss, a: loopA * 0.85});
}

// ===========================================================================
// s25 · Continuous State Spaces: 4D · 6D · 12D (cinema3d.ts Hero Showcase!)
// ===========================================================================
function drawS25(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  if (intro <= 0) return;

  const tDrone = on(b, 'drone', 42);
  const tScalar = on(b, 'scalar', 40);
  const wEq = on(b, 'focus', 48);
  const tCar = on(b, 'car', 44);
  const tPend = on(b, 'pendulum', 44);
  const tHeli = on(b, 'heli', 48);

  // Top hero formula: S = R^d
  if (wEq > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{S} = \\textcolor{${P.gold}}{\\mathbb{R}^d}`, 960, 96, 44, 'formula', {
      color: P.white,
      a: intro * clamp(wEq * 1.8),
      write: wEq,
    });
  } else {
    safeText(g, 'Continuous States', 960, 96, 30, 'anchor', {
      color: P.cyan,
      a: intro * Math.max(0.5, tDrone) * off(b, 'focus', 24),
      weight: 700,
    });
  }

  // Smooth slow 3D orbital drift that settles cleanly before scene end
  const orbitU = ease(clamp(b.frame / 2540));
  const yawDrift = mix(-0.66, -0.44, orbitU);
  const simT = Math.min(b.frame, 2500) / 60;

  // Pedestal focus opacities (all stay harmoniously visible, spotlighted as narrated)
  const pendA = intro * Math.max(0.46, tPend);
  const carA = intro * Math.max(0.46, tCar);
  const heliA = intro * Math.max(0.58 * tDrone, 0.48, tHeli);

  // -------------------------------------------------------------------------
  // LEFT 3D PEDESTAL: Inverted Pendulum (S = R^4)
  // -------------------------------------------------------------------------
  const camP = makeCam3D({
    yaw: yawDrift,
    pitch: 0.36,
    dist: 5.2,
    cx: 356,
    cy: 492,
    scale: 770,
  });
  drawGrid3D(g, camP, {
    xRange: [-1.4, 1.4],
    yRange: [-1.15, 1.15],
    z: -0.48,
    stepX: 0.7,
    stepY: 0.575,
    color: P.blue,
    borderColor: P.cyan,
    a: pendA * 0.34,
    borderAlpha: pendA * 0.85,
    main: true,
  });
  // 3D Track rail & cart-pole
  drawCurve3D(g, camP, [[-1.25, 0, -0.42], [1.25, 0, -0.42]], P.gloss, {st: 3.0, a: pendA * 0.85, main: true});
  const cx3 = 0.52 * Math.sin(simT * 1.4);
  const pAng = 0.42 * Math.cos(simT * 2.0);
  const cartCorners: Vec3[] = [
    [cx3 - 0.32, -0.18, -0.40],
    [cx3 + 0.32, -0.18, -0.40],
    [cx3 + 0.32, 0.18, -0.40],
    [cx3 - 0.32, 0.18, -0.40],
  ];
  const cartTop: Vec3[] = cartCorners.map(([x, y, z]) => [x, y, z + 0.24]);
  const projBox = (ring: Vec3[]) => ring.map((p) => {
    const pr = camP.project(p);
    return [pr.x, pr.y] as Point;
  });
  g.poly(projBox(cartTop), {fill: P.cyan, line: P.lightCyan, st: 1.8, a: pendA * 0.85, fillAlpha: 0.42, main: true});
  for (let i = 0; i < 4; i++) {
    drawCurve3D(g, camP, [cartCorners[i], cartTop[i]], P.lightCyan, {st: 1.6, a: pendA * 0.75});
  }
  const poleBase: Vec3 = [cx3, 0, -0.16];
  const poleTip: Vec3 = [cx3 + Math.sin(pAng) * 1.45, 0, -0.16 + Math.cos(pAng) * 1.45];
  drawCurve3D(g, camP, [poleBase, poleTip], P.white, {st: 4.0, a: pendA, glow: 8, main: true});
  const prTip = camP.project(poleTip);
  drawGlowDot(g, prTip.x, prTip.y, 11, P.cyan, {a: pendA, glow: 14});
  // Velocity vector arrow at tip
  const velTip: Vec3 = [poleTip[0] + Math.cos(pAng) * 0.45, 0, poleTip[2] - Math.sin(pAng) * 0.45];
  const prVel = camP.project(velTip);
  g.line([prTip.x, prTip.y, prVel.x, prVel.y], P.gold, 2.5, pendA * 0.88, true, false, false, 6);

  safeText(g, 'Inverted Pendulum', 356, 206, 24, 'anchor', {color: P.cyan, a: pendA, weight: 700});
  g.line([144, 650, 568, 650], P.cyan, 1.8, pendA * 0.48, false, true);
  g.tex(`S = \\textcolor{${P.cyan}}{\\mathbb{R}^4}`, 356, 694, 30, 'formula', {color: P.white, a: pendA});
  g.tex('(x,\\, \\theta,\\, \\dot{x},\\, \\dot{\\theta})', 356, 760, 23, 'formula', {color: P.gloss, a: pendA * 0.92});

  // -------------------------------------------------------------------------
  // CENTER 3D PEDESTAL: Autonomous Car (S = R^6)
  // -------------------------------------------------------------------------
  const camC = makeCam3D({
    yaw: yawDrift + 0.14,
    pitch: 0.40,
    dist: 5.3,
    cx: 960,
    cy: 492,
    scale: 770,
  });
  drawGrid3D(g, camC, {
    xRange: [-1.4, 1.4],
    yRange: [-1.3, 1.3],
    z: -0.42,
    stepX: 0.7,
    stepY: 0.65,
    color: P.blue,
    borderColor: P.green,
    a: carA * 0.32,
    borderAlpha: carA * 0.85,
    main: true,
  });
  // Smooth S-curve road trajectory on the 3D plane
  const roadPts: Vec3[] = [];
  for (let i = 0; i <= 36; i++) {
    const u = i / 36;
    const rx = mix(-1.15, 1.15, u);
    const ry = 0.58 * Math.sin(rx * 1.45);
    roadPts.push([rx, ry, -0.40]);
  }
  drawCurve3D(g, camC, roadPts, P.green, {st: 3.2, a: carA * 0.82, dashed: true, glow: 6, main: true});

  // Car chassis gliding along trajectory
  const carU = 0.5 + 0.34 * Math.sin(simT * 0.85);
  const carX = mix(-1.05, 1.05, carU);
  const carY = 0.58 * Math.sin(carX * 1.45);
  const carHeading = Math.atan2(0.58 * 1.45 * Math.cos(carX * 1.45), 1.0);
  const ch = Math.cos(carHeading);
  const sh = Math.sin(carHeading);
  const carLocal: readonly [number, number][] = [
    [-0.36, -0.20],
    [0.36, -0.20],
    [0.36, 0.20],
    [-0.36, 0.20],
  ];
  const carBase: Vec3[] = carLocal.map(([lx, ly]) => [carX + lx * ch - ly * sh, carY + lx * sh + ly * ch, -0.36]);
  const carRoof: Vec3[] = carLocal.map(([lx, ly]) => [
    carX + (lx * 0.72) * ch - (ly * 0.82) * sh,
    carY + (lx * 0.72) * sh + (ly * 0.82) * ch,
    0.02,
  ]);
  const projC = (ring: Vec3[]) => ring.map((p) => {
    const pr = camC.project(p);
    return [pr.x, pr.y] as Point;
  });
  g.poly(projC(carBase), {fill: P.blue, line: P.green, st: 1.8, a: carA * 0.65, fillAlpha: 0.45, main: true});
  g.poly(projC(carRoof), {fill: P.green, line: P.white, st: 2.0, a: carA * 0.9, fillAlpha: 0.55, main: true});
  for (let i = 0; i < 4; i++) {
    drawCurve3D(g, camC, [carBase[i], carRoof[i]], P.lightCyan, {st: 1.6, a: carA * 0.8});
  }
  // Heading vector arrow
  const pHead0 = camC.project([carX, carY, -0.14]);
  const pHead1 = camC.project([carX + ch * 0.82, carY + sh * 0.82, -0.14]);
  g.line([pHead0.x, pHead0.y, pHead1.x, pHead1.y], P.gold, 3.0, carA * 0.95, true, false, false, 8);

  safeText(g, 'Autonomous Car', 960, 206, 24, 'anchor', {color: P.green, a: carA, weight: 700});
  g.line([748, 650, 1172, 650], P.green, 1.8, carA * 0.48, false, true);
  g.tex(`S = \\textcolor{${P.green}}{\\mathbb{R}^6}`, 960, 694, 30, 'formula', {color: P.white, a: carA});
  g.tex('(x,\\, y,\\, \\theta,\\, \\dot{x},\\, \\dot{y},\\, \\dot{\\theta})', 960, 760, 22, 'formula', {
    color: P.gloss,
    a: carA * 0.92,
  });

  // -------------------------------------------------------------------------
  // RIGHT 3D PEDESTAL: Autonomous Helicopter & Drone Altitude (S = R^12)
  // -------------------------------------------------------------------------
  const camH = makeCam3D({
    yaw: yawDrift - 0.12,
    pitch: 0.34,
    dist: 5.3,
    cx: 1564,
    cy: 492,
    scale: 770,
  });
  drawGrid3D(g, camH, {
    xRange: [-1.35, 1.35],
    yRange: [-1.2, 1.2],
    z: -0.58,
    stepX: 0.675,
    stepY: 0.6,
    color: P.blue,
    borderColor: P.gold,
    a: heliA * 0.30,
    borderAlpha: heliA * 0.85,
    main: true,
  });
  drawAxes3D(g, camH, {
    xRange: [-1.35, 1.35],
    yRange: [-1.2, 1.2],
    zRange: [-0.58, 1.48],
    origin: [-1.35, -1.2, -0.58],
    ticks: 4,
    color: P.gloss,
    a: heliA * Math.max(0.65, tScalar),
    st: 2.0,
    main: true,
  });

  // Hovering helicopter height & gentle pitch/roll
  const hZ = 0.56 + 0.24 * Math.sin(simT * 1.15);
  const hPos: Vec3 = [0.05, 0.0, hZ];
  const pGround = camH.project([0.05, 0.0, -0.58]);
  const pHeli = camH.project(hPos);

  // Vertical continuous altitude ruler drop-line
  g.line([pGround.x, pGround.y, pHeli.x, pHeli.y], P.gold, 2.2, heliA * 0.78, false, false, true, 6);
  drawGlowDot(g, pGround.x, pGround.y, 4.5, P.gold, {a: heliA * 0.8});

  // 3D Roll / Pitch / Yaw attitude rings around helicopter
  const ringPts = (axis: 'x' | 'y' | 'z', r: number): Vec3[] => {
    const out: Vec3[] = [];
    for (let i = 0; i <= 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const ca = Math.cos(a) * r;
      const sa = Math.sin(a) * r;
      if (axis === 'z') out.push([hPos[0] + ca, hPos[1] + sa, hPos[2] + 0.16]);
      else if (axis === 'x') out.push([hPos[0], hPos[1] + ca, hPos[2] + sa]);
      else out.push([hPos[0] + ca, hPos[1], hPos[2] + sa]);
    }
    return out;
  };
  drawCurve3D(g, camH, ringPts('z', 0.78), P.gold, {st: 2.2, a: heliA * 0.85, glow: 8, main: true});
  drawCurve3D(g, camH, ringPts('x', 0.48), P.coral, {st: 1.8, a: heliA * Math.max(0.25, tHeli) * 0.78});
  drawCurve3D(g, camH, ringPts('y', 0.48), P.purple, {st: 1.8, a: heliA * Math.max(0.25, tHeli) * 0.78});

  // Sleek helicopter fuselage + tail boom + spinning rotor cross
  drawCurve3D(g, camH, [[-0.45, 0, hZ], [0.55, 0, hZ]], P.white, {st: 4.5, a: heliA, glow: 8});
  drawCurve3D(g, camH, [[-0.45, 0, hZ], [-1.02, 0, hZ + 0.12]], P.orange, {st: 2.6, a: heliA});
  const rotorAng = simT * 4.5;
  const rx = Math.cos(rotorAng) * 0.74;
  const ry = Math.sin(rotorAng) * 0.74;
  drawCurve3D(g, camH, [[-rx, -ry, hZ + 0.16], [rx, ry, hZ + 0.16]], P.lightCyan, {st: 2.6, a: heliA * 0.92});
  drawCurve3D(g, camH, [[-ry, rx, hZ + 0.16], [ry, -rx, hZ + 0.16]], P.lightCyan, {st: 2.6, a: heliA * 0.92});
  drawGlowDot(g, pHeli.x, pHeli.y, 8, P.gold, {a: heliA, glow: 12});

  safeText(g, 'Helicopter', 1564, 206, 24, 'anchor', {color: P.gold, a: heliA, weight: 700});
  g.line([1352, 650, 1776, 650], P.gold, 1.8, heliA * 0.48, false, true);
  g.tex(`S = \\textcolor{${P.gold}}{\\mathbb{R}^{12}}`, 1564, 694, 30, 'formula', {color: P.white, a: heliA});
  g.tex('(x,y,z,\\, \\phi,\\theta,\\psi,\\, \\dot{x}\\dots\\dot{\\psi})', 1564, 760, 21, 'formula', {
    color: P.gloss,
    a: heliA * 0.92,
  });
}

// ===========================================================================
// s26 · Question #2: Discretization & Curse of Dimensionality (holdFrames=180)
// SPOTLESS PURE BLACK around countdown timer: (880..1040, 770..885)!
// ===========================================================================
function drawS26(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  if (intro <= 0) return;

  const tGrid = on(b, 'grid', 42);
  const tWalls = on(b, 'walls', 36);
  const tStair = on(b, 'stair', 52);
  const tFocus = on(b, 'focus', 44);
  const tSecond = on(b, 'second', 48);
  const wExp = on(b, 'exp', 48);
  const tAsk = on(b, 'ask', 48);

  // Top center exponential hero formula (stays well above y = 180)
  if (wExp > 0.005) {
    g.tex(
      `\\textcolor{${P.cyan}}{k}^{\\textcolor{${P.coral}}{d}} = 100^{10} = \\textcolor{${P.gold}}{10^{20}}`,
      960,
      96,
      40,
      'formula',
      {color: P.white, a: intro * clamp(wExp * 1.8), write: wExp},
    );
  } else {
    safeText(g, 'Discretization', 960, 96, 30, 'anchor', {
      color: P.cyan,
      a: intro * Math.max(0.5, tGrid) * off(b, 'exp', 24),
      weight: 700,
    });
  }

  // Question prompt cleanly placed at y = 166 (far above bottom timer zone!)
  if (tAsk > 0.01) {
    g.tex(`\\text{Approximate } \\textcolor{${P.gold}}{V^*(s)} \\text{ without } \\textcolor{${P.coral}}{k^d}\\text{?}`, 960, 166, 29, 'question', {color: P.white, a: intro * tAsk});
  }

  // -------------------------------------------------------------------------
  // LEFT WING (x: 112..824, y: 220..735): Wall 1 — Jagged Piecewise-Constant Staircase
  // Strictly x <= 840 and y <= 740 (well clear of (880..1040, 770..885)!)
  // -------------------------------------------------------------------------
  const ax = createAxes2D({
    x0: 164,
    y0: 678,
    x1: 796,
    y1: 266,
    xRange: [0, 6],
    yRange: [0, 6],
  });

  safeText(g, 'No Smoothness', 480, 224, 24, 'anchor', {
    color: P.coral,
    a: intro * Math.max(0.45, tWalls),
    weight: 700,
  });

  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [1, 2, 3, 4, 5, 6],
    yTicks: [2, 4, 6],
    gridAlpha: 0.12,
  });

  // Discretization vertical grid bins at `grid`
  if (tGrid > 0.01) {
    for (let i = 1; i < 6; i++) {
      const gx = ax.px(i);
      g.line([gx, ax.y0, gx, ax.y1], P.blue, 1.5, intro * tGrid * 0.55, false, false, true);
    }
  }

  // Smooth linear true trend V*(s)
  const trueFn = (x: number) => 0.65 + 0.82 * x;
  drawCurve2D(g, ax, trueFn, {
    color: P.cyan,
    st: 3.8,
    a: intro * 0.95,
    t: Math.max(0.3, ease(clamp(b.frame / 72))),
    glow: 10,
    main: true,
  });
  g.tex('V^*(s)', ax.px(5.6), ax.py(trueFn(5.6)) - 34, 24, 'formula', {color: P.cyan, a: intro * 0.95});

  // Piecewise-constant staircase approximation + coral error triangles
  if (tStair > 0.01) {
    const stairPts: Point[] = [];
    for (let i = 0; i < 6; i++) {
      const midVal = trueFn(i + 0.5);
      const xL = ax.px(i);
      const xR = ax.px(i + 1);
      const yC = ax.py(midVal);
      stairPts.push([xL, yC], [xR, yC]);

      // Shaded approximation error triangles above/below smooth trend
      if (tFocus > 0.02) {
        const yL = ax.py(trueFn(i));
        const yR = ax.py(trueFn(i + 1));
        const xM = ax.px(i + 0.5);
        g.poly(
          [
            [xL, yC],
            [xM, yC],
            [xL, yL],
          ],
          {fill: P.coral, a: intro * tFocus * 0.28, fillAlpha: 1, main: false},
        );
        g.poly(
          [
            [xM, yC],
            [xR, yC],
            [xR, yR],
          ],
          {fill: P.coral, a: intro * tFocus * 0.28, fillAlpha: 1, main: false},
        );
      }
    }
    const segCount = Math.max(2, Math.round(stairPts.length * tStair));
    g.path(stairPts.slice(0, segCount), P.coral, 3.6, intro * tStair * 0.95, true, false, 10);
  }
  g.tex('\\bar{s}\\text{ cells}', 480, 728, 22, 'formula', {color: P.gloss, a: intro * Math.max(0.4, tGrid)});

  // -------------------------------------------------------------------------
  // RIGHT WING (x: 1080..1830, y: 215..740): Wall 2 — 3D Exponential Cube Explosion
  // Strictly x >= 1060 and y <= 740 (100% clear of (880..1040, 770..885)!)
  // -------------------------------------------------------------------------
  const rightA = intro * Math.max(0.34, tSecond);
  safeText(g, 'Curse of Dimensionality', 1448, 224, 24, 'anchor', {
    color: P.gold,
    a: rightA,
    weight: 700,
  });

  // Settle 3D camera rotation smoothly by frame 2420 so the 180f hold is 100% static!
  const rotSettle = ease(clamp((b.frame - 1446) / 960));
  const cam3 = makeCam3D({
    yaw: mix(-0.78, -0.52, rotSettle),
    pitch: mix(0.32, 0.44, rotSettle),
    dist: 5.2,
    cx: 1448,
    cy: 472,
    scale: 660,
  });

  // Stage 1: 1D line (always shown on right wing)
  const d1A = rightA;
  const d2A = intro * ease(clamp((b.frame - 1540) / 72));
  const d3A = intro * ease(clamp((b.frame - 1660) / 84));
  const burstA = intro * ease(clamp((b.frame - 1900) / 96));

  // 1D axis segments (x in [-1, 1])
  drawCurve3D(g, cam3, [[-1, -1, -1], [1, -1, -1]], P.cyan, {st: 3.4, a: d1A, glow: 8, main: true});
  for (let i = 0; i <= 4; i++) {
    const p = cam3.project([mix(-1, 1, i / 4), -1, -1]);
    drawGlowDot(g, p.x, p.y, 4.5, P.cyan, {a: d1A, glow: 6});
  }

  // 2D plane grid (z = -1)
  if (d2A > 0.01) {
    drawGrid3D(g, cam3, {
      xRange: [-1, 1],
      yRange: [-1, 1],
      z: -1,
      stepX: 0.5,
      stepY: 0.5,
      color: P.blue,
      borderColor: P.cyan,
      a: d2A * 0.58,
      borderAlpha: d2A * 0.92,
      main: true,
    });
  }

  // 3D voxel lattice (5x5x5 cube)
  if (d3A > 0.01) {
    const zLevels = [-0.5, 0.0, 0.5, 1.0];
    for (const zl of zLevels) {
      drawGrid3D(g, cam3, {
        xRange: [-1, 1],
        yRange: [-1, 1],
        z: zl,
        stepX: 0.5,
        stepY: 0.5,
        color: P.purple,
        borderColor: P.coral,
        a: d3A * 0.24,
        borderAlpha: d3A * 0.52,
        st: 1.0,
        main: true,
      });
    }
    // Vertical cube pillars
    for (const cx of [-1, 1]) {
      for (const cy of [-1, 1]) {
        drawCurve3D(g, cam3, [[cx, cy, -1], [cx, cy, 1]], P.coral, {st: 2.0, a: d3A * 0.85, main: true});
      }
    }
    // Dense glowing lattice nodes
    for (let ix = 0; ix <= 4; ix++) {
      for (let iy = 0; iy <= 4; iy++) {
        for (let iz = 0; iz <= 4; iz++) {
          if ((ix + iy + iz) % 2 !== 0) continue;
          const pr = cam3.project([mix(-1, 1, ix / 4), mix(-1, 1, iy / 4), mix(-1, 1, iz / 4)]);
          if (pr.visible && pr.x >= 1065 && pr.x <= 1850 && pr.y >= 220 && pr.y <= 715) {
            g.dot(pr.x, pr.y, 3.0, P.gold, d3A * 0.72);
          }
        }
      }
    }
  }

  // High-dimensional 10^20 luminous starfield halo strictly confined to right wing (x: 1090..1820, y: 245..695)
  if (burstA > 0.01) {
    for (let k = 0; k < 56; k++) {
      const ang = detRand(k * 13 + 7) * Math.PI * 2;
      const rad = mix(110, 310, detRand(k * 29 + 3)) * burstA;
      const sx = 1448 + Math.cos(ang) * rad * 1.12;
      const sy = 472 + Math.sin(ang) * rad * 0.68;
      if (sx >= 1076 && sx <= 1836 && sy >= 245 && sy <= 700) {
        const col = k % 3 === 0 ? P.gold : k % 3 === 1 ? P.coral : P.purple;
        g.dot(sx, sy, mix(2.2, 4.4, detRand(k * 41 + 11)), col, burstA * 0.78, false, 6);
      }
    }
  }

  // Dimension escalation ladder cleanly under the right wing (x = 1448, y = 728 — nowhere near x=880..1040!)
  g.tex(`10^2 \\to 10^4 \\to 10^6 \\to \\textcolor{${P.gold}}{10^{20}}`, 1448, 728, 24, 'formula', {
    color: P.gloss,
    a: rightA * Math.max(0.55, wExp),
  });
}

// ===========================================================================
// s27 · Physics Simulator & Learned Linear/Nonlinear Dynamics
// ===========================================================================
function drawS27(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  if (intro <= 0) return;

  const tReplace = on(b, 'replace', 44);
  const tNewton = on(b, 'newton', 42);
  const tFocus = on(b, 'focus', 44);
  const wEq = on(b, 'linear', 48);
  const tNoise = on(b, 'noise', 46);
  const tNonlin = on(b, 'nonlin', 46);

  // Top Hero Equation: Learned Stochastic Linear Dynamics
  if (wEq > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{s_{t+1}} = \\textcolor{${P.gold}}{A}\\, s_t + \\textcolor{${P.green}}{B}\\, a_t + \\textcolor{${P.coral}}{\\epsilon_t},\\quad \\epsilon_t \\sim \\mathcal{N}(0, \\Sigma)`, 960, 104, 34, 'formula', {
      color: P.white,
      a: intro * clamp(wEq * 1.8),
      write: wEq,
    });
  } else {
    safeText(g, 'Physics Simulator', 960, 104, 30, 'anchor', {
      color: P.cyan,
      a: intro * Math.max(0.45, tReplace) * off(b, 'linear', 24),
      weight: 700,
    });
  }

  // -------------------------------------------------------------------------
  // UPPER STAGE: Simulator Pipeline (s_t, a_t) -> [Simulator] -> s_{t+1} + N(0, Sigma)
  // -------------------------------------------------------------------------
  // Left input state-action pair (with dissolving old discrete grid behind it)
  const oldGridA = intro * (1 - tReplace) * 0.72;
  if (oldGridA > 0.01) {
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        g.rect([150 + c * 46, 224 + r * 42, 42, 38], P.coral, 1.4, oldGridA, false);
      }
    }
    safeText(g, 'Tabular Grid', 242, 412, 21, 'gloss', {color: P.coral, a: oldGridA});
  }

  const inA = intro * Math.max(0.35, tReplace);
  g.rect([132, 250, 224, 134], P.cyan, 2.2, inA * 0.9, true);
  g.tex('(s_t,\\, a_t)', 244, 317, 32, 'formula', {color: P.cyan, a: inA});

  // Input arrow into Simulator
  g.bezier([356, 317], [420, 317], [472, 317], [534, 317], P.cyan, {
    st: 3.2,
    a: inA * 0.92,
    arrow: true,
    glow: 8,
    main: true,
  });

  // Center Physics Simulator Module (x: 540..1120, y: 204..432)
  const simA = intro * Math.max(0.45, tReplace, tNewton);
  g.rect([540, 204, 580, 228], P.cyan, 2.6, simA * 0.94, true, false, 10 * tNewton);
  g.rect([550, 214, 560, 208], P.blue, 1.2, simA * 0.45, false);
  safeText(g, 'Physics Simulator', 830, 240, 24, 'anchor', {color: P.cyan, a: simA, weight: 700});

  // Smooth Newtonian phase trajectory inside simulator
  const simAx = createAxes2D({
    x0: 584,
    y0: 404,
    x1: 1076,
    y1: 274,
    xRange: [0, 6],
    yRange: [-1.2, 1.2],
  });
  const simWave = (x: number) => 0.85 * Math.exp(-0.22 * x) * Math.sin(2.1 * x + 0.4);
  drawCurve2D(g, simAx, simWave, {
    color: P.lightCyan,
    st: 3.2,
    a: simA * 0.92,
    t: Math.max(0.35, tNewton),
    glow: 10,
    main: false,
  });
  const probeU = mix(0.2, 5.4, ease(clamp((b.frame - 480) / 1400)));
  drawGlowDot(g, simAx.px(probeU), simAx.py(simWave(probeU)), 7, P.gold, {a: simA, glow: 12});

  // Output arrow from Simulator to Next State + Gaussian Cloud
  g.bezier([1120, 317], [1182, 317], [1236, 317], [1298, 317], P.gold, {
    st: 3.2,
    a: simA * 0.92,
    arrow: true,
    glow: 8,
    main: true,
  });

  // Right Next State & Gaussian Noise Cloud (x: 1306..1790, y: 204..432)
  const outA = intro * Math.max(0.4, tReplace, tNoise);
  g.rect([1306, 204, 484, 228], P.gold, 2.2, outA * 0.88, true);
  const cxCloud = 1548;
  const cyCloud = 326;
  // Concentric Gaussian covariance ellipses N(0, Sigma)
  if (tNoise > 0.02) {
    for (const [rx, ry, alphaMul] of [[118, 62, 0.32], [78, 42, 0.55], [40, 22, 0.85]] as const) {
      const ePts: Point[] = [];
      for (let i = 0; i <= 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        ePts.push([cxCloud + Math.cos(a) * rx * tNoise, cyCloud + Math.sin(a) * ry * tNoise]);
      }
      g.path(ePts, P.coral, 2.0, intro * tNoise * alphaMul, false, true);
    }
    for (let k = 0; k < 22; k++) {
      const a = detRand(k * 19 + 5) * Math.PI * 2;
      const rad = Math.sqrt(detRand(k * 37 + 9));
      const dx = Math.cos(a) * rad * 96 * tNoise;
      const dy = Math.sin(a) * rad * 48 * tNoise;
      g.dot(cxCloud + dx, cyCloud + dy, 3.5, P.coral, intro * tNoise * 0.82);
    }
  }
  drawGlowDot(g, cxCloud, cyCloud, 9, P.gold, {a: outA, glow: 14});
  g.tex('s_{t+1}', cxCloud, 240, 26, 'formula', {color: P.gold, a: outA});

  // -------------------------------------------------------------------------
  // LOWER STAGE (y: 478..820): Left Collected Trajectories + Right Matrix Fit A, B
  // -------------------------------------------------------------------------
  const lowA = intro * Math.max(0.32, tFocus);

  // Left: n collected trajectories of length T
  const trajAx = createAxes2D({
    x0: 158,
    y0: 786,
    x1: 864,
    y1: 524,
    xRange: [0, 10],
    yRange: [-1.2, 1.2],
  });
  safeText(g, 'n Collected Trajectories', 512, 496, 23, 'anchor', {
    color: P.lightCyan,
    a: lowA,
    weight: 700,
  });
  drawAxes2D(g, trajAx, {
    a: lowA * 0.9,
    xTicks: [0, 2, 4, 6, 8, 10],
    yTicks: [],
    gridAlpha: 0.10,
  });
  const trajCols = [P.cyan, P.green, P.blue, P.purple, P.gold] as const;
  for (let i = 0; i < 5; i++) {
    const phase = i * 0.85;
    const freq = 0.65 + i * 0.14;
    const amp = 0.45 + (i % 3) * 0.24;
    const trajT = ease(clamp((b.frame - (1140 + i * 28)) / 56));
    drawCurve2D(g, trajAx, (x) => amp * Math.sin(freq * x + phase) * Math.exp(-0.08 * x), {
      color: trajCols[i],
      st: 2.6,
      a: lowA * 0.85,
      t: Math.max(0.25 * lowA, trajT),
      glow: 6,
      main: i === 0,
    });
  }

  // Right: Learned Transition Matrices A and B + Nonlinear / L2 extension
  const matA = intro * Math.max(0.28, wEq);
  safeText(g, 'Learned Dynamics', 1380, 496, 23, 'anchor', {
    color: P.gold,
    a: matA,
    weight: 700,
  });

  // Matrix A (4x4 gold heat cells)
  const ax0 = 1044;
  const ay0 = 548;
  drawBracket(g, ax0 - 12, ay0 - 6, ay0 + 162, 'left', {color: P.gold, a: matA});
  drawBracket(g, ax0 + 168, ay0 - 6, ay0 + 162, 'right', {color: P.gold, a: matA});
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const val = r === c ? 0.85 : 0.22 + 0.4 * detRand(r * 11 + c * 7 + 3);
      g.data([ax0 + c * 40, ay0 + r * 40, 34, 34], P.gold, matA * val * 0.88);
    }
  }
  g.tex('A', ax0 + 78, ay0 + 190, 26, 'formula', {color: P.gold, a: matA});

  g.tex('+', 1266, ay0 + 76, 30, 'formula', {color: P.white, a: matA});

  // Matrix B (4x2 green heat cells)
  const bx0 = 1326;
  drawBracket(g, bx0 - 12, ay0 - 6, ay0 + 162, 'left', {color: P.green, a: matA});
  drawBracket(g, bx0 + 88, ay0 - 6, ay0 + 162, 'right', {color: P.green, a: matA});
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 2; c++) {
      const val = 0.35 + 0.55 * detRand(r * 17 + c * 13 + 5);
      g.data([bx0 + c * 40, ay0 + r * 40, 34, 34], P.green, matA * val * 0.88);
    }
  }
  g.tex('B', bx0 + 38, ay0 + 190, 26, 'formula', {color: P.green, a: matA});

  // Nonlinear features & unsquared L2 norm callout
  if (tNonlin > 0.02) {
    g.rect([1476, 558, 314, 140], P.purple, 2.0, intro * tNonlin * 0.88, true);
    g.tex(`\\textcolor{${P.purple}}{\\phi(s),\\; \\phi(a)}`, 1633, 600, 26, 'formula', {
      color: P.purple,
      a: intro * tNonlin,
    });
    g.tex('\\|s_{t+1} - \\hat{s}_{t+1}\\|_2', 1633, 658, 24, 'formula', {
      color: P.white,
      a: intro * tNonlin,
    });
  }
}

// ===========================================================================
// s28 · Fitted Value Iteration (cinema3d.ts 3D Surface Regression!)
// ===========================================================================
function fviSurface(u: number, v: number): number {
  return 0.18 + 0.72 * Math.exp(-0.55 * ((u - 0.35) * (u - 0.35) + (v - 0.25) * (v - 0.25))) + 0.22 * Math.sin(u * 0.9) * Math.cos(v * 0.8);
}

function drawS28(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  if (intro <= 0) return;

  const wFvi = on(b, 'fvi', 48);
  const tSample = on(b, 'sample', 44);
  const tFocus = on(b, 'focus', 48);
  const tTarget = on(b, 'target', 48);
  const tRegSwap = ease(clamp((b.frame - 2200) / 56));
  const wReg = on(b, 'regress', 48);

  // Top Focal Equation with clean zero-overlap phaseSwap between V(s) = theta^T phi(s) and Least-Squares fit
  const [eq1A, eq2A] = phaseSwap(tRegSwap);
  if (wFvi > 0.005 && eq1A > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{V(s)} = \\textcolor{${P.gold}}{\\theta}^T \\phi(s)`, 960, 102, 40, 'formula', {
      color: P.white,
      a: intro * clamp(wFvi * 1.8) * eq1A,
      write: wFvi,
    });
  }
  if (wReg > 0.005 && eq2A > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\theta} := \\arg\\min_{\\theta} \\frac{1}{2} \\sum_{i=1}^{n} \\bigl(\\theta^T \\phi(s^{(i)}) - \\textcolor{${P.green}}{y^{(i)}}\\bigr)^2`, 960, 102, 33, 'formula', {
      color: P.white,
      a: intro * clamp(wReg * 1.8) * eq2A,
      write: wReg,
    });
  }

  // -------------------------------------------------------------------------
  // LEFT-CENTER 3D STAGE (cinema3d.ts): Sampled Anchors -> Rollouts -> Target y^(i) -> Surface Fit
  // -------------------------------------------------------------------------
  const yawU = ease(clamp(b.frame / 2540));
  const cam = makeCam3D({
    yaw: mix(-0.74, -0.48, yawU),
    pitch: 0.42,
    dist: 5.2,
    cx: 740,
    cy: 538,
    scale: 880,
    target: [0, 0, 0.32],
  });

  drawGrid3D(g, cam, {
    xRange: [-1.5, 1.5],
    yRange: [-1.5, 1.5],
    z: 0,
    stepX: 0.5,
    stepY: 0.5,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.34,
    borderAlpha: intro * 0.85,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.5, 1.5],
    yRange: [-1.5, 1.5],
    zRange: [0, 1.3],
    origin: [-1.5, -1.5, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.86,
    st: 2.0,
    main: true,
  });

  // Fitted parametric surface V(s) = theta^T phi(s) smoothly rising to kiss target points at `regress`
  const surfMorph = wReg;
  if (surfMorph > 0.01) {
    drawSurface3D(
      g,
      cam,
      (u, v) => fviSurface(u, v) * surfMorph,
      [-1.4, 1.4],
      [-1.4, 1.4],
      {
        nu: 18,
        nv: 18,
        color: P.cyan,
        color2: P.gold,
        wireColor: P.lightCyan,
        wireSt: 0.75,
        a: intro * surfMorph * 0.66,
        yMaxScreen: 865,
        main: true,
      },
    );
  }

  // n = 16 deterministic representative anchor states s^(1)..s^(n)
  const anchors: readonly [number, number][] = [
    [-1.15, -1.05], [-0.45, -1.12], [0.35, -1.02], [1.08, -0.92],
    [-1.08, -0.32], [-0.32, -0.25], [0.42, -0.28], [1.14, -0.18],
    [-1.12, 0.42], [-0.28, 0.38], [0.48, 0.32], [1.12, 0.48],
    [-0.96, 1.08], [-0.22, 1.12], [0.52, 1.04], [1.05, 1.02],
  ];

  const rolloutFanA = intro * tFocus * (1 - 0.55 * wReg);

  for (let i = 0; i < anchors.length; i++) {
    const [ax3, ay3] = anchors[i];
    const pBase = cam.project([ax3, ay3, 0]);
    if (!pBase.visible) continue;

    // Sampled floor anchor disc
    const ptEnter = ease(clamp((b.frame - (714 + i * 10)) / 26));
    const aPt = intro * Math.max(0.25 * intro, tSample * ptEnter);
    drawGlowDot(g, pBase.x, pBase.y, 5.2, P.cyan, {a: aPt, glow: 8});

    // Simulator rollout arcs from selected anchor states to k successor states
    if (rolloutFanA > 0.02 && (i === 5 || i === 6 || i === 10)) {
      const dirs: readonly [number, number, string][] = [
        [0.42, 0.16, P.cyan],
        [-0.36, 0.32, P.purple],
        [0.14, -0.40, P.gold],
      ];
      for (const [dx, dy, col] of dirs) {
        const mid: Vec3 = [ax3 + dx * 0.5, ay3 + dy * 0.5, 0.36];
        const dst: Vec3 = [ax3 + dx, ay3 + dy, 0.02];
        drawCurve3D(g, cam, [[ax3, ay3, 0.02], mid, dst], col, {
          st: 1.9,
          a: rolloutFanA * 0.78,
          dashed: true,
        });
        const prDst = cam.project(dst);
        if (prDst.visible) g.dot(prDst.x, prDst.y, 3.6, col, rolloutFanA * 0.85);
      }
    }

    // Target vertical stem + glowing green target orb y^(i) = max_a q(a)
    if (tTarget > 0.01) {
      const noiseOff = (detRand(i * 23 + 11) - 0.5) * 0.09;
      const targetZ = Math.max(0.1, fviSurface(ax3, ay3) + noiseOff);
      const curZ = targetZ * tTarget;
      const pTop = cam.project([ax3, ay3, curZ]);
      if (pTop.visible) {
        g.line([pBase.x, pBase.y, pTop.x, pTop.y], P.green, 1.8, intro * tTarget * 0.65, false, false, true);
        drawGlowDot(g, pTop.x, pTop.y, 6.2, P.green, {a: intro * tTarget, glow: 10});
      }
    }
  }

  // -------------------------------------------------------------------------
  // RIGHT ALGORITHMIC COLUMN (x: 1388..1834, y: 230..780): Sample -> Target -> Fit
  // -------------------------------------------------------------------------
  const cards = [
    {title: 'Sample States', latex: 's^{(1)},\\dots,s^{(n)}', cy: 260, col: P.cyan, cardA: Math.max(0.38, tSample)},
    {title: 'Bellman Target', latex: 'y^{(i)} = \\max_a q(a)', cy: 456, col: P.green, cardA: Math.max(0.32, tTarget)},
    {title: 'Least Squares', latex: '\\theta^T \\phi(s^{(i)}) \\approx y^{(i)}', cy: 652, col: P.gold, cardA: Math.max(0.32, wReg)},
  ] as const;
  for (let i = 0; i < cards.length; i++) {
    const {title, latex, cy, col, cardA} = cards[i];
    const ca = intro * cardA;
    g.rect([1392, cy - 66, 438, 132], col, 2.2, ca * 0.9, true, false, 8 * cardA);
    safeText(g, title, 1611, cy - 30, 23, 'anchor', {color: col, a: ca, weight: 700});
    g.tex(latex, 1611, cy + 20, 25, 'formula', {color: P.white, a: ca});
    if (i < 2) {
      g.line([1611, cy + 68, 1611, cy + 124], P.gloss, 2.2, intro * 0.72, true, false);
    }
  }

  safeText(g, 'Fitted Value Iteration', 180, 206, 25, 'anchor', {
    color: P.cyan,
    a: intro * 0.94,
    align: 'left',
    weight: 700,
  });
}

// ===========================================================================
// s29 · Action Extraction, Certainty Equivalence & Sampling Bottleneck
// ===========================================================================
function drawS29(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  if (intro <= 0) return;

  const tDet = on(b, 'det', 48);
  const tDeploy = on(b, 'deploy', 42);
  const tFocus = on(b, 'focus', 44);
  const tSwap = ease(clamp((b.frame - 1690) / 50));
  const wApprox = on(b, 'approx', 48);
  const tBottle = on(b, 'bottleneck', 56);

  // Top Hero Equation with clean phaseSwap
  const [eq1A, eq2A] = phaseSwap(tSwap);
  if (eq1A > 0.01) {
    g.tex(
      `\\pi(s) = \\arg\\max_{a \\in A}\\, \\mathbb{E}_{s'}\\bigl[\\textcolor{${P.cyan}}{V(s')}\\bigr]`,
      960,
      106,
      36,
      'formula',
      {color: P.white, a: intro * eq1A},
    );
  }
  if (wApprox > 0.005 && eq2A > 0.01) {
    g.tex(
      `\\mathbb{E}_{s'}\\bigl[\\textcolor{${P.cyan}}{V(s')}\\bigr] \\approx \\textcolor{${P.gold}}{V(f(s, a))}`,
      960,
      106,
      40,
      'formula',
      {color: P.white, a: intro * clamp(wApprox * 1.8) * eq2A, write: wApprox},
    );
  }

  // -------------------------------------------------------------------------
  // LEFT-CENTER DEPLOYMENT ACTION TREE (x: 120..1240, y: 210..815)
  // -------------------------------------------------------------------------
  const rootX = 216;
  const rootY = 508;
  const actX = 560;
  const nextX = 1040;

  // Mode label
  const [lblExtA, lblBotA] = phaseSwap(tBottle);
  safeText(g, 'Action Extraction', 148, 206, 25, 'anchor', {
    color: P.cyan,
    a: intro * lblExtA,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Sampling Bottleneck', 148, 206, 25, 'anchor', {
    color: P.coral,
    a: intro * lblBotA,
    align: 'left',
    weight: 700,
  });

  // Base 4 discrete actions (always drawn cleanly)
  const actYs = [292, 436, 580, 724] as const;
  // Noise spread collapses to 0 during deterministic / certainty equivalence, then widens slightly at bottleneck
  const collapse = Math.max(tDet * 0.72, wApprox) * (1 - 0.65 * tBottle);
  const spread = mix(46, 0, collapse);
  const bestAct = 1; // a_2 is argmax

  // Extra dense action rays that fan out at `bottleneck` (large |A| / LLM vocabulary)
  if (tBottle > 0.01) {
    const extraCount = 14;
    for (let j = 0; j < extraCount; j++) {
      const ey = mix(246, 782, j / (extraCount - 1));
      g.bezier([rootX + 26, rootY], [rootX + 160, rootY], [actX - 150, ey], [actX, ey], P.coral, {
        st: 1.5,
        a: intro * tBottle * 0.56,
        main: false,
      });
      // k successor sampling rays from each extra action
      for (const dy of [-18, 0, 18]) {
        g.bezier([actX, ey], [actX + 180, ey], [nextX - 180, ey + dy], [nextX, ey + dy], P.orange, {
          st: 1.1,
          a: intro * tBottle * 0.36,
          dashed: true,
        });
      }
    }
  }

  for (let i = 0; i < actYs.length; i++) {
    const ay = actYs[i];
    const isBest = i === bestAct;
    const [baseColA, bottleColA] = crossfade(tBottle);
    const [cyanF, goldF] = crossfade(isBest ? tFocus : 0);

    if (baseColA * cyanF > 0.01) {
      g.bezier([rootX + 28, rootY], [rootX + 155, rootY], [actX - 140, ay], [actX, ay], P.cyan, {
        st: 2.6,
        a: intro * baseColA * cyanF * 0.92,
        arrow: true,
        main: true,
      });
    }
    if (baseColA * goldF > 0.01) {
      g.bezier([rootX + 28, rootY], [rootX + 155, rootY], [actX - 140, ay], [actX, ay], P.gold, {
        st: 3.8,
        a: intro * baseColA * goldF * 0.95,
        arrow: true,
        glow: 12 * goldF,
        main: true,
      });
    }
    if (bottleColA > 0.01) {
      g.bezier([rootX + 28, rootY], [rootX + 155, rootY], [actX - 140, ay], [actX, ay], P.coral, {
        st: 2.6,
        a: intro * bottleColA * 0.85,
        arrow: true,
        main: true,
      });
    }

    drawGlowDot(g, actX, ay, 8, P.cyan, {a: intro * cyanF, glow: 8});
    if (goldF > 0.01) drawGlowDot(g, actX, ay, 8.5, P.gold, {a: intro * goldF, glow: 12});
    if (tBottle < 0.99) {
      g.tex(`a_${i + 1}`, actX, ay - 26, 22, 'formula', {
        color: P.gloss,
        a: intro * (1 - tBottle) * cyanF,
      });
      if (goldF > 0.01) {
        g.tex(`a_${i + 1}`, actX, ay - 26, 22, 'formula', {
          color: P.gold,
          a: intro * (1 - tBottle) * goldF,
        });
      }
    }

    // k = 5 next-state sample branches collapsing to single deterministic prediction f(s, a)
    const [lcA, gdA] = crossfade(wApprox);
    for (let k = -2; k <= 2; k++) {
      const ny = ay + k * (spread * 0.48);
      const isCenter = k === 0;
      const branchA = isCenter ? 0.92 : (1 - collapse) * 0.62;
      if (branchA > 0.02) {
        if (isCenter) {
          if (lcA > 0.01) {
            g.bezier([actX + 10, ay], [actX + 160, ay], [nextX - 160, ny], [nextX, ny], P.lightCyan, {
              st: 2.8,
              a: intro * branchA * lcA,
              arrow: true,
              main: true,
            });
          }
          if (gdA > 0.01) {
            g.bezier([actX + 10, ay], [actX + 160, ay], [nextX - 160, ny], [nextX, ny], P.gold, {
              st: 3.0,
              a: intro * branchA * gdA,
              arrow: true,
              glow: 10 * gdA,
              main: true,
            });
          }
          drawGlowDot(g, nextX, ny, 6.5, P.lightCyan, {a: intro * branchA * lcA, glow: 8});
          if (gdA > 0.01) drawGlowDot(g, nextX, ny, 6.8, P.gold, {a: intro * branchA * gdA, glow: 12});
        } else {
          g.bezier([actX + 10, ay], [actX + 160, ay], [nextX - 160, ny], [nextX, ny], P.blue, {
            st: 1.7,
            a: intro * branchA,
            dashed: true,
          });
          drawGlowDot(g, nextX, ny, 4.0, P.lightCyan, {a: intro * branchA, glow: 4});
        }
      }
    }
  }

  // Root state node s
  drawRing(g, rootX, rootY, 30, P.cyan, {st: 3.0, a: intro, glow: 12, main: true});
  g.tex('s', rootX, rootY, 30, 'formula', {color: P.white, a: intro});

  // Deterministic collapse label
  if (wApprox > 0.01 && tBottle < 0.99) {
    g.tex('f(s, a)', nextX + 76, actYs[bestAct], 25, 'formula', {
      color: P.gold,
      a: intro * wApprox * (1 - tBottle),
    });
  }

  // -------------------------------------------------------------------------
  // RIGHT COMPUTE BOTTLENECK GAUGE (x: 1360..1780, y: 230..790): k * |A| queries
  // -------------------------------------------------------------------------
  const gx = 1520;
  const gTop = 276;
  const gBot = 744;
  const gH = gBot - gTop;
  const gW = 124;

  g.rect([gx, gTop, gW, gH], P.gloss, 2.2, intro * 0.85, true);
  safeText(g, 'Queries / Step', gx + gW * 0.5, gTop - 32, 23, 'anchor', {
    color: P.gloss,
    a: intro * 0.92,
    weight: 700,
  });

  // Danger threshold dashed line
  const warnY = gTop + gH * 0.26;
  g.line([gx - 28, warnY, gx + gW + 28, warnY], P.coral, 2.0, intro * Math.max(0.3, tBottle), false, false, true);

  // Smooth fill level: moderate -> drops to low k=1 at `det`/`approx` -> surges into red zone at `bottleneck`
  const levelBase = mix(0.36, 0.14, Math.max(tDet * 0.85, wApprox));
  const level = mix(levelBase, 0.95, tBottle);
  const fillH = gH * level;
  const [safeBarA, dangerBarA] = crossfade(tBottle);
  g.gradRect([gx + 6, gBot - fillH, gW - 12, fillH], P.blue, P.green, {
    dir: 'y',
    line: P.lightCyan,
    st: 1.4,
    a: intro * safeBarA * 0.92,
    main: true,
  });
  if (dangerBarA > 0.01) {
    g.gradRect([gx + 6, gBot - fillH, gW - 12, fillH], P.orange, P.coral, {
      dir: 'y',
      line: P.coral,
      st: 2.0,
      a: intro * dangerBarA * 0.95,
      glow: 16 * dangerBarA,
      main: true,
    });
  }

  const kaA = intro * Math.max(0.6, tDeploy);
  if (safeBarA > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{k \\cdot |A|}`, gx + gW * 0.5, gBot + 42, 30, 'formula', {
      color: P.white,
      a: kaA * safeBarA,
    });
  }
  if (dangerBarA > 0.01) {
    g.tex(`\\textcolor{${P.coral}}{k \\cdot |A|}`, gx + gW * 0.5, gBot + 42, 30, 'formula', {
      color: P.white,
      a: kaA * dangerBarA,
    });
  }
}

// ===========================================================================
// s30 · Model-Free Pivot -> Policy Gradient & REINFORCE (Act 3 Climax!)
// ===========================================================================
function drawS30(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  if (intro <= 0) return;

  const tClass = on(b, 'classical', 42);
  const tLlm = on(b, 'llm', 48);
  const tFocus = on(b, 'focus', 44);
  const tPivot = on(b, 'pivot', 56);
  const wPg = on(b, 'pg', 44);
  const tReinf = ease(clamp((b.frame - 2220) / 96));

  // -------------------------------------------------------------------------
  // LEFT RETREATING CLASSICAL STACK (x: 112..548, y: 230..750)
  // Smoothly dims & shifts gently left when pivoting to Model-Free REINFORCE
  // -------------------------------------------------------------------------
  const retreatDx = mix(0, -48, tPivot);
  const stackA = intro * Math.max(0.45, tClass) * mix(1.0, 0.22, tPivot);
  const stackItems: readonly [string, string, number, string][] = [
    ['Value Iteration', 'V(s)', 294, P.blue],
    ['Policy Iteration', 'V^{\\pi},\\, \\pi', 466, P.cyan],
    ['Fitted VI', '\\hat{P}_{sa}(s\')', 638, P.purple],
  ];

  safeText(g, 'Classical / Model-Based', 330 + retreatDx, 200, 23, 'anchor', {
    color: P.gloss,
    a: stackA,
    weight: 700,
  });

  for (const [title, latex, cy, col] of stackItems) {
    const bx = 136 + retreatDx;
    const [okA, strainA] = crossfade(tLlm * (1 - tPivot));
    g.rect([bx, cy - 58, 388, 116], col, 2.2, stackA * okA * 0.9, true);
    if (strainA > 0.01) {
      g.rect([bx, cy - 58, 388, 116], P.coral, 2.4, stackA * strainA * 0.92, true, true);
    }
    safeText(g, title, bx + 194, cy - 22, 22, 'anchor', {color: col, a: stackA, weight: 700});
    g.tex(latex, bx + 194, cy + 24, 24, 'formula', {color: P.white, a: stackA * 0.92});
  }

  // Vocabulary bottleneck pressure indicator during `llm..pivot`
  const llmWarnA = intro * tLlm * off(b, 'pivot', 36);
  if (llmWarnA > 0.01) {
    g.rect([636, 330, 560, 272], P.coral, 2.4, llmWarnA * 0.9, true, true, 10);
    safeText(g, 'Vast Action & Token Space', 916, 404, 25, 'anchor', {
      color: P.coral,
      a: llmWarnA,
      weight: 700,
    });
    g.tex(`|\\mathcal{V}| \\sim 10^5,\\quad |S| \\to \\infty`, 916, 488, 34, 'formula', {
      color: P.gold,
      a: llmWarnA,
    });
    safeText(g, 'Exact Tables Impractical', 916, 558, 22, 'gloss', {
      color: P.gloss,
      a: llmWarnA * Math.max(0.5, tFocus),
    });
  }

  // -------------------------------------------------------------------------
  // CENTER-RIGHT LUMINOUS MODEL-FREE POLICY NETWORK (x: 560..1810, y: 196..796)
  // -------------------------------------------------------------------------
  const netA = intro * Math.max(0.24 * tFocus, tPivot);

  // Top Policy Gradient Theorem bridge formula
  if (wPg > 0.005) {
    g.tex(
      `\\textcolor{${P.cyan}}{\\pi_{\\theta}(a \\mid s)} \\;\\;\\longrightarrow\\;\\; \\textcolor{${P.gold}}{\\nabla_{\\theta} J(\\theta)}`,
      1168,
      106,
      38,
      'formula',
      {color: P.white, a: intro * clamp(wPg * 1.8), write: wPg},
    );
  } else {
    safeText(g, 'Model-Free Pivot', 1168, 106, 30, 'anchor', {
      color: P.cyan,
      a: intro * tPivot * off(b, 'pg', 24),
      weight: 700,
    });
  }

  // Neural Network Layers: State s -> Hidden 1 -> Hidden 2 -> Action Distribution pi_theta(a|s)
  const layerXs = [696, 940, 1184, 1446] as const;
  const layerYs: readonly (readonly number[])[] = [
    [354, 466, 578],
    [304, 412, 520, 628],
    [304, 412, 520, 628],
    [318, 416, 514, 612],
  ];

  // Glowing weighted neural connections
  for (let l = 0; l < 3; l++) {
    const x0 = layerXs[l];
    const x1 = layerXs[l + 1];
    for (let i = 0; i < layerYs[l].length; i++) {
      for (let j = 0; j < layerYs[l + 1].length; j++) {
        const y0 = layerYs[l][i];
        const y1 = layerYs[l + 1][j];
        const activeEdge = (i + j) % 3 === 0;
        g.bezier([x0 + 16, y0], [mix(x0, x1, 0.45), y0], [mix(x0, x1, 0.55), y1], [x1 - 16, y1], activeEdge ? P.cyan : P.blue, {
          st: activeEdge ? 2.2 : 1.3,
          a: netA * (activeEdge ? 0.65 : 0.34),
          t: Math.max(0.25, tPivot),
          main: l === 1 && i === 0 && j === 0,
        });
      }
    }
  }

  // Network nodes
  for (let l = 0; l < 4; l++) {
    const lx = layerXs[l];
    const col = l === 0 ? P.lightCyan : l === 3 ? P.gold : P.cyan;
    for (const ly of layerYs[l]) {
      drawRing(g, lx, ly, 16, col, {st: 2.6, a: netA * 0.95, glow: 10 * tPivot, main: l === 0 || l === 3});
      drawGlowDot(g, lx, ly, 6, P.white, {a: netA * 0.85, glow: 6});
    }
  }

  g.tex('s', layerXs[0], 668, 28, 'formula', {color: P.lightCyan, a: netA});
  g.tex('\\theta', (layerXs[1] + layerXs[2]) * 0.5, 676, 30, 'formula', {color: P.cyan, a: netA});

  // Output Action Probability Spectrum Bars (pi_theta(a|s))
  const probs = [0.22, 0.78, 0.42, 0.16];
  for (let i = 0; i < probs.length; i++) {
    const by = layerYs[3][i];
    const bw = 248 * probs[i] * Math.max(0.2, tPivot);
    const isTop = i === 1;
    g.gradRect([1490, by - 14, bw, 28], isTop ? P.cyan : P.blue, isTop ? P.gold : P.cyan, {
      line: isTop ? P.gold : P.lightCyan,
      st: 1.6,
      a: netA * 0.94,
      glow: isTop ? 12 * tPivot : 0,
      main: true,
    });
  }
  g.tex('\\pi_\\theta(a \\mid s)', 1612, 676, 26, 'formula', {color: P.gold, a: netA});

  // Golden Direct Return Feedback Arch (bypasses value tables & models!)
  if (tPivot > 0.1) {
    const archT = ease(clamp((b.frame - 1560) / 80));
    g.bezier([1620, 294], [1545, 178], [945, 178], [960, 282], P.gold, {
      st: 3.4,
      a: intro * tPivot * 0.94,
      t: archT,
      arrow: true,
      glow: 14,
      main: true,
    });
    g.tex('R(\\tau)', 1280, 174, 26, 'formula', {color: P.gold, a: intro * tPivot * archT});
  }

  // Climax Golden Spotlight & All-Caps REINFORCE Hero Reveal
  if (tReinf > 0.01) {
    // Subtle luminous golden floor beam under REINFORCE (pure geometric polygon, zero g.glass)
    g.poly(
      [
        [980, 742],
        [1356, 742],
        [1436, 824],
        [900, 824],
      ],
      {fill: P.gold, a: intro * tReinf * 0.12, fillAlpha: 1, main: false},
    );
    g.line([920, 824, 1416, 824], P.gold, 2.6, intro * tReinf * 0.88, false, true, false, 14);
    safeText(g, 'REINFORCE', 1168, 780, 56, 'anchor', {
      color: P.gold,
      a: intro * tReinf,
      weight: 700,
    });
  }
}

const scenes: Record<string, Draw> = {
  s21: drawS21,
  s22: drawS22,
  s23: drawS23,
  s24: drawS24,
  s25: drawS25,
  s26: drawS26,
  s27: drawS27,
  s28: drawS28,
  s29: drawS29,
  s30: drawS30,
};

export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
