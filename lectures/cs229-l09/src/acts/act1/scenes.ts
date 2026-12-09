// Stanford CS229 Spring 2026 · Lecture 9 · Act 1 (Differentiable Circuits & The Complexity Miracle)
// True 3Blue1Brown v4 Pure-English Gold Standard:
//   - Zero Chinese/CJK on canvas (pure math notation + sparse 1-3 word English labels)
//   - Zero jitter (100% locked 2D camera, bounded one-way settles, 60-frame static-shimmer = 0)
//   - Zero PPT headers, zero bottom banners, zero bilingualAnchor(), zero g.glass()
//   - 300gsm archival cotton-paper + watercolor + fountain-pen Plate #1 on s06 (Theorem 7.4.1)
//   - Cinema 3D mathematical stages on s01 (3D non-convex loss surface) and s10 (3D Hessian curvature slice)
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurfaces3D,
  makeCam3D,
  type Surface3DSpec,
  type Vec3,
} from '../../cinema3d';
import {
  crossfade,
  drawBracket,
  drawGlowDot,
  drawRing,
  on,
  safeText,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
import {
  GATE_CATALOG_ARITH,
  GATE_CATALOG_ELEM,
  HVP_SLICE_ANGLE,
  INTRO_CIRCUIT_EDGES,
  INTRO_CIRCUIT_NODES,
  MATRIX_D,
  MLP_LAYER_XS,
  SIZE_N_EDGES,
  SIZE_N_GATES,
  SIZE_N_INPUTS,
  hvpSliceCurve,
  lossSurface,
  matrixCellIntensity,
  mlpLayerNodes,
  quadraticBowl,
  sampleSgdTrajectory,
  sgdPointAndStep,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local True 3B1B v4 Geometric Primitives (100% PALETTE / PAPER_INK compliant)
// ---------------------------------------------------------------------------

function drawCirclePoly(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  {
    fill,
    fill2,
    line,
    st = 2.4,
    a = 1,
    fillAlpha = 0.14,
    glow = 0,
    segs = 36,
    main = false,
  }: {
    fill?: string;
    fill2?: string;
    line?: string;
    st?: number;
    a?: number;
    fillAlpha?: number;
    glow?: number;
    segs?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || r <= 0.5) return;
  const pts: Point[] = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.poly(pts, {fill, fill2, line, st, a, fillAlpha, glow, main});
}

function drawGateMedallion(
  g: Stage,
  x: number,
  y: number,
  r: number,
  {
    latex,
    color,
    a = 1,
    texSize = 26,
    glow = 8,
    fillAlpha = 0.14,
    main = false,
    texColor = P.white,
  }: {
    latex: string;
    color: string;
    a?: number;
    texSize?: number;
    glow?: number;
    fillAlpha?: number;
    main?: boolean;
    texColor?: string;
  },
): void {
  if (a <= 0.005) return;
  // Opaque black backing prevents incoming bezier wires from intersecting symbols.
  drawCirclePoly(g, x, y, r, {fill: P.bg, a, fillAlpha: 1, main: false});
  drawCirclePoly(g, x, y, r, {fill: color, line: color, st: 2.5, a, fillAlpha, glow, main});
  g.tex(latex, x, y, texSize, 'formula', {color: texColor, a, glow: glow > 0 ? glow * 0.45 : 0});
}

function drawWire(
  g: Stage,
  p0: Point,
  p1: Point,
  color: string,
  {
    st = 2.2,
    a = 1,
    t = 1,
    arrow = true,
    dashed = false,
    glow = 0,
    bend = 0,
    main = false,
  }: {
    st?: number;
    a?: number;
    t?: number;
    arrow?: boolean;
    dashed?: boolean;
    glow?: number;
    bend?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || t <= 0.005) return;
  const dx = p1[0] - p0[0];
  const c1: Point = [p0[0] + dx * 0.45, p0[1] + bend];
  const c2: Point = [p1[0] - dx * 0.45, p1[1] + bend];
  g.bezier(p0, c1, c2, p1, color, {st, a, t, arrow, dashed, glow, main});
}

function evalCubic(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0],
    u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1],
  ];
}

function drawBraceH(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  color: string,
  a: number,
  drop = 14,
  main = false,
): void {
  if (a <= 0.005) return;
  const xm = (x0 + x1) * 0.5;
  g.path(
    [
      [x0, y],
      [x0, y + drop * 0.65],
      [xm - 12, y + drop * 0.65],
      [xm, y + drop],
      [xm + 12, y + drop * 0.65],
      [x1, y + drop * 0.65],
      [x1, y],
    ],
    color,
    2.0,
    a,
    main,
    false,
    0,
  );
}

// ===========================================================================
// s01 · recap_loss_and_sgd (2714f) — 3D Non-Convex Neural Loss Surface + SGD
// ===========================================================================
function recapLossAndSgd(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tLift = ease(clamp((b.frame - 30) / 140));
  // Smooth one-way orbital settle over 0..840f, then 100% locked (0 shimmer on reading windows).
  const camSettle = ease(clamp(b.frame / 840));
  const yaw = mix(-0.82, -0.58, camSettle);
  const pitch = mix(0.36, 0.44, camSettle);

  const tBackprop = on(b, 'backprop', 48);
  const wCost = on(b, 'focus', 48);
  const tPerEx = on(b, 'perEx', 46);
  const wCross = on(b, 'crossEnt', 48);
  const tSgd = on(b, 'sgd', 48);
  const sgdTravel = ease(clamp((b.frame - 2070) / 460)); // settles cleanly at f=2530!
  const tSample = on(b, 'sampleIk', 42);
  const wUpdate = on(b, 'updateRule', 48);

  // --- 3D Non-Convex Neural Loss Surface J(theta) (Left-Center Stage) ---
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 5.5,
    cx: 675,
    cy: 486,
    scale: 940,
    target: [0, 0, 0.56],
  });

  const gridA = intro * 0.42;
  drawGrid3D(g, cam, {
    xRange: [-1.55, 1.55],
    yRange: [-1.45, 1.45],
    z: 0,
    stepX: 0.62,
    stepY: 0.58,
    color: P.blue,
    borderColor: P.cyan,
    a: gridA,
    borderAlpha: intro * 0.72,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [-1.55, 1.55],
    yRange: [-1.45, 1.45],
    zRange: [0, 1.75],
    origin: [-1.55, -1.45, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.85,
    st: 2.0,
    main: true,
  });

  // Translucent dual-tone 3D loss landscape: cyan ridges + deep green global basin.
  if (tLift > 0.01) {
    const surfaces: Surface3DSpec[] = [
      {
        fn: (u, v): Vec3 => [u, v, tLift * lossSurface(u, v)],
        uRange: [-1.46, 1.46],
        vRange: [-1.38, 1.38],
        opts: {
          nu: 18,
          nv: 18,
          color: P.cyan,
          color2: P.blue,
          wireColor: P.lightCyan,
          wireSt: 0.65,
          a: intro * 0.46,
          shadeStrength: 0.52,
          zClip: [0.02, 2.0],
          yMaxScreen: 850,
          opacityFn: (u, v, _z, shade) => {
            const val = lossSurface(u, v);
            const highWeight = ease((val - 0.56) / 0.45);
            return intro * tLift * 0.48 * shade * (0.22 + 0.78 * highWeight);
          },
          main: true,
        },
      },
      {
        fn: (u, v): Vec3 => [u, v, tLift * lossSurface(u, v)],
        uRange: [-1.46, 1.46],
        vRange: [-1.38, 1.38],
        opts: {
          nu: 18,
          nv: 18,
          color: P.green,
          color2: P.cyan,
          wireColor: P.green,
          wireSt: 0.55,
          a: intro * 0.44,
          shadeStrength: 0.46,
          zClip: [0.02, 2.0],
          yMaxScreen: 850,
          opacityFn: (u, v, _z, shade) => {
            const val = lossSurface(u, v);
            const basinWeight = 1 - ease((val - 0.56) / 0.42);
            return intro * tLift * 0.52 * shade * basinWeight;
          },
          main: true,
        },
      },
    ];
    drawSurfaces3D(g, cam, surfaces);
  }

  // Axis symbol anchors on the 3D floor
  const pTh1 = cam.project([1.68, -1.45, 0]);
  const pTh2 = cam.project([-1.55, 1.60, 0]);
  const pJ = cam.project([-1.55, -1.45, 2.22]);
  if (pTh1.visible && pTh1.y < 860) {
    g.tex(`\\theta_1`, pTh1.x + 12, pTh1.y + 4, 24, 'formula', {color: P.gloss, a: intro * 0.9});
  }
  if (pTh2.visible && pTh2.y < 860) {
    g.tex(`\\theta_2`, pTh2.x - 10, pTh2.y + 6, 24, 'formula', {color: P.gloss, a: intro * 0.9});
  }
  if (pJ.visible && pJ.y > 70) {
    g.tex(`J(\\theta)`, pJ.x - 42, pJ.y - 16, 26, 'formula', {color: P.gold, a: intro * 0.95});
  }

  // Subtle minimum marker glowing in the central basin once backprop is introduced
  if (tBackprop > 0.01) {
    const min3: Vec3 = [0.18, 0.12, tLift * lossSurface(0.18, 0.12) + 0.03];
    const min2 = cam.project(min3);
    if (min2.visible && min2.y < 850) {
      drawRing(g, min2.x, min2.y, 16, P.green, {st: 2.2, a: tBackprop * 0.85, glow: 10});
      drawGlowDot(g, min2.x, min2.y, 4.5, P.green, {a: tBackprop, glow: 8});
    }
  }

  // Per-example sample contour highlight ring on the ridge
  if (tPerEx > 0.01) {
    const ringPts: Vec3[] = [];
    for (let i = 0; i <= 36; i++) {
      const ang = (i / 36) * Math.PI * 2;
      const ru = 0.18 + Math.cos(ang) * 0.56;
      const rv = 0.12 + Math.sin(ang) * 0.56;
      ringPts.push([ru, rv, tLift * lossSurface(ru, rv) + 0.028]);
    }
    drawCurve3D(g, cam, ringPts, P.lightCyan, {st: 2.0, a: tPerEx * 0.72, dashed: true, glow: 6});
  }

  // Golden SGD trajectory + negative gradient vector arrow on the 3D surface
  if (tSgd > 0.01) {
    const pathPts = sampleSgdTrajectory(Math.max(0.02, sgdTravel), 54);
    drawCurve3D(g, cam, pathPts, P.gold, {st: 3.6, a: tSgd * 0.96, glow: 14, main: true});
    const {pos, next} = sgdPointAndStep(sgdTravel);
    const pCur = cam.project(pos);
    const pNxt = cam.project(next);
    if (pCur.visible && pCur.y < 850) {
      if (pNxt.visible && pNxt.y < 850) {
        g.line([pCur.x, pCur.y, pNxt.x, pNxt.y], P.coral, 3.4, tSgd * 0.96, true, false, false, 12);
      }
      drawGlowDot(g, pCur.x, pCur.y, 8.2, P.gold, {a: tSgd, glow: 16});
      drawRing(g, pCur.x, pCur.y, 15, P.gold, {st: 1.8, a: tSgd * 0.7, glow: 8});
    }
  }

  // Sparse English label for 3D stage
  safeText(g, 'Loss Surface', 240, 212, 24, 'anchor', {
    color: P.lightCyan,
    a: intro * 0.92,
    weight: 700,
  });

  // --- Top Hero Equation: Overall Empirical Cost J(theta) ---
  if (wCost > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{J}(\\textcolor{${P.cyan}}{\\theta}) = \\frac{1}{n}\\sum_{i=1}^{n} \\textcolor{${P.lightCyan}}{J^{(i)}}(\\textcolor{${P.cyan}}{\\theta})`, 960, 104, 44, 'formula', {
      a: clamp(wCost * 1.8),
      write: wCost,
      glow: 10,
    });
  }

  // --- Right Stage (x = 1490): Per-Example Cross-Entropy & SGD Update Rule ---
  // Clean framing rail under top equation establishes the right analytical zone early.
  if (tBackprop > 0.01) {
    g.line([1245, 290, 1745, 290], P.axis, 1.4, Math.max(tBackprop * 0.48, wCross * 0.55), false, true);
  }
  if (wCross > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{h_\\theta(x^{(i)})} \\;\\longleftrightarrow\\; \\textcolor{${P.green}}{y^{(i)}}`, 1495, 348, 34, 'formula', {
      a: clamp(wCross * 1.8),
      write: wCross,
      glow: 8,
    });
    safeText(g, 'Cross-Entropy Loss', 1495, 408, 22, 'gloss', {
      color: P.gloss,
      a: wCross * 0.88,
    });
  }

  if (tSample > 0.01) {
    g.tex(`i_k \\sim \\{1, \\dots, n\\}`, 1495, 492, 28, 'formula', {
      color: P.lightCyan,
      a: tSample * 0.92,
    });
  }

  if (wUpdate > 0.005) {
    g.line([1245, 558, 1745, 558], P.gold, 1.6, wUpdate * 0.6, false, true);
    safeText(g, 'SGD Update', 1495, 594, 24, 'anchor', {
      color: P.gold,
      a: wUpdate * 0.96,
      weight: 700,
    });
    g.tex(`\\textcolor{${P.cyan}}{\\theta} \\leftarrow \\textcolor{${P.cyan}}{\\theta} - \\eta\\,\\textcolor{${P.coral}}{\\nabla_{\\theta} J^{(i_k)}(\\theta)}`, 1495, 664, 36, 'formula', {
      a: clamp(wUpdate * 1.8),
      write: wUpdate,
      glow: 10,
    });
  }
}

// ===========================================================================
// s02 · why_backprop_matters (2489f) — 4-Layer Deep MLP + Forward/Backward Arcs
// ===========================================================================
function whyBackpropMatters(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tMlp = on(b, 'mlp', 52);
  const fwdWave = ease(clamp((b.frame - 528) / 210)); // cyan forward wave sweeps cleanly left->right
  const tNonlin = on(b, 'nonlin', 42);
  const wGradQ = on(b, 'gradQ', 48);
  const bwdWave = ease(clamp((b.frame - 820) / 220)); // coral backward arc sweeps right->left
  const tObj = on(b, 'objective', 46);
  const tAuto = on(b, 'automate', 46);
  const tMem = on(b, 'mem', 38);
  const tPar = on(b, 'par', 38);
  const tArch = on(b, 'arch', 38);

  const layers = MLP_LAYER_XS.map((_, i) => mlpLayerNodes(i));
  const netA = Math.max(intro * 0.55, tMlp);

  // --- Top Hero Gradient Target ---
  if (wGradQ > 0.005) {
    g.tex(`\\textcolor{${P.coral}}{\\nabla_{\\theta}} \\textcolor{${P.gold}}{J^{(i)}}(\\textcolor{${P.cyan}}{\\theta})`, 960, 88, 46, 'formula', {
      a: clamp(wGradQ * 1.8),
      write: wGradQ,
      glow: 12,
    });
    safeText(g, 'Gradient Target', 960, 144, 22, 'anchor', {
      color: P.coral,
      a: wGradQ * 0.92,
      weight: 700,
    });
  }

  // --- 4-Layer Luminous MLP Edges (Dual-Layer Cyan -> Coral Crossfade) ---
  for (let l = 0; l < layers.length - 1; l++) {
    const src = layers[l];
    const dst = layers[l + 1];
    const segStart = l / (layers.length - 1);
    const segEnd = (l + 1) / (layers.length - 1);
    const fwdLit = ease(clamp((fwdWave - segStart) / (segEnd - segStart)));
    const bwdStart = (layers.length - 2 - l) / (layers.length - 1);
    const bwdLit = ease(clamp((bwdWave - bwdStart) / (1 / (layers.length - 1))));
    const [aCyan, aCoral] = crossfade(bwdLit * 0.72);

    for (let i = 0; i < src.length; i++) {
      for (let j = 0; j < dst.length; j++) {
        const baseA = netA * (0.20 + 0.34 * fwdLit);
        if (aCyan > 0.01) {
          g.line([src[i][0], src[i][1], dst[j][0], dst[j][1]], P.cyan, 1.4 + 0.9 * fwdLit, baseA * aCyan, false, l === 0 && i === 0 && j === 0);
        }
        if (aCoral > 0.01 && bwdLit > 0.01) {
          g.line([src[i][0], src[i][1], dst[j][0], dst[j][1]], P.coral, 1.8 + 0.8 * bwdLit, netA * 0.56 * aCoral, false, false, false, 6 * bwdLit);
        }
      }
    }

    // Weight matrix symbol beneath each layer transition
    const mx = (MLP_LAYER_XS[l] + MLP_LAYER_XS[l + 1]) * 0.5;
    if (l < 3) {
      g.tex(`W^{[${l + 1}]}`, mx, 672, 24, 'formula', {
        color: bwdLit > 0.4 ? P.coral : P.lightCyan,
        a: netA * 0.88,
      });
    }
  }

  // Scalar Loss node J at far right (x = 1690, y = 488)
  const outNode = layers[4][0];
  const lossPt: Point = [1690, 488];
  const toLoss = ease(clamp((fwdWave - 0.82) / 0.18));
  g.line([outNode[0] + 24, outNode[1], lossPt[0] - 40, lossPt[1]], P.gold, 3.0, netA * (0.45 + 0.55 * toLoss), true, true, false, 10 * toLoss);

  // --- MLP Neuron Nodes ---
  for (let l = 0; l < layers.length; l++) {
    const pts = layers[l];
    const lit = ease(clamp((fwdWave - l * 0.2) / 0.24));
    const col = l === 0 ? P.lightCyan : l === 4 ? P.gold : P.cyan;
    for (let i = 0; i < pts.length; i++) {
      const [nx, ny] = pts[i];
      drawCirclePoly(g, nx, ny, l === 4 ? 22 : 16, {
        fill: P.bg,
        a: netA,
        fillAlpha: 1,
      });
      drawCirclePoly(g, nx, ny, l === 4 ? 22 : 16, {
        fill: col,
        line: col,
        st: 2.4,
        a: netA * (0.65 + 0.35 * lit),
        fillAlpha: 0.18 + 0.24 * lit,
        glow: 8 * lit,
        main: i === 0 || i === pts.length - 1,
      });
      if (l >= 1 && l <= 3 && tNonlin > 0.05 && i === 0) {
        g.tex(`\\sigma`, nx, ny - 30, 21, 'formula', {color: P.green, a: tNonlin * 0.9});
      }
    }
  }

  // Scalar Loss medallion J
  drawGateMedallion(g, lossPt[0], lossPt[1], 36, {
    latex: 'J',
    color: P.gold,
    a: netA,
    texSize: 34,
    glow: 14 * Math.max(toLoss, tObj),
    fillAlpha: 0.2,
    main: true,
    texColor: P.gold,
  });

  if (tObj > 0.01) {
    drawRing(g, lossPt[0], lossPt[1], 48, P.gold, {st: 2.2, a: tObj * 0.85, glow: 12});
  }

  // --- Overhead Coral Backward Gradient Arc from J back across all parameters theta ---
  if (bwdWave > 0.005) {
    g.bezier(
      [lossPt[0] - 12, lossPt[1] - 46],
      [1360, 232],
      [640, 232],
      [340, 326],
      P.coral,
      {st: 4.0, a: clamp(bwdWave * 1.5), t: bwdWave, arrow: true, glow: 16, main: true},
    );
    if (bwdWave > 0.55) {
      const la = ease((bwdWave - 0.55) / 0.35);
      g.tex(`\\frac{\\partial J}{\\partial \\theta}`, 960, 206, 26, 'formula', {
        color: P.coral,
        a: la * 0.95,
        glow: 10,
      });
    }
  }

  // Sparse English label on left
  safeText(g, 'Deep MLP', 260, 260, 24, 'anchor', {
    color: P.lightCyan,
    a: netA * 0.94,
    weight: 700,
  });

  // --- Bottom Frameless Engineering Pillars (Memory, Parallelism, Architecture) ---
  if (tAuto > 0.01) {
    g.line([210, 728, 1710, 728], P.axis, 1.4, tAuto * 0.45, false, false, true);
  }
  const pillars: readonly [string, number, string, string, number][] = [
    ['Memory', 400, P.cyan, P.blue, tMem],
    ['Parallelism', 960, P.green, P.lightCyan, tPar],
    ['Architecture', 1520, P.gold, P.orange, tArch],
  ];
  for (const [label, cx, c1, c2, ta] of pillars) {
    if (ta <= 0.005) continue;
    const bw = 290 * ta;
    g.gradRect([cx - bw * 0.5, 764, bw, 10], c1, c2, {
      dir: 'x',
      line: c1,
      st: 1.0,
      a: ta * 0.92,
      glow: 10,
      main: true,
    });
    safeText(g, label, cx, 812, 25, 'anchor', {
      color: c1,
      a: ta * 0.96,
      weight: 700,
    });
  }
}

// ===========================================================================
// s03 · differentiable_circuits_intro (2776f) — General Differentiable Circuit
// ===========================================================================
function differentiableCircuitsIntro(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tGen = on(b, 'general', 52);
  const fwdWave = ease(clamp((b.frame - 972) / 240)); // settles cleanly at 1212
  const tFocus = on(b, 'focus', 48);
  const tArith = on(b, 'arith', 42);
  const tElem = on(b, 'elemFn', 42);
  const bwdPulse = on(b, 'gradComp', 52);

  // Sparse top anchors
  safeText(g, 'Differentiable Circuit', 260, 104, 25, 'anchor', {
    color: P.cyan,
    a: Math.max(intro * 0.85, tFocus),
    weight: 700,
  });
  safeText(g, 'Elementary Gates', 1650, 104, 25, 'anchor', {
    color: P.green,
    a: Math.max(tGen * 0.7, tArith, tElem),
    weight: 700,
  });

  // --- DAG Connecting Wires ---
  const dagA = Math.max(intro * 0.72, tGen);
  for (const [uIdx, vIdx] of INTRO_CIRCUIT_EDGES) {
    const u = INTRO_CIRCUIT_NODES[uIdx];
    const v = INTRO_CIRCUIT_NODES[vIdx];
    const uFrac = (u.x - 210) / (1705 - 210);
    const vFrac = (v.x - 210) / (1705 - 210);
    const lit = ease(clamp((fwdWave - uFrac) / Math.max(0.12, vFrac - uFrac)));
    const p0: Point = [u.x + 36, u.y];
    const p1: Point = [v.x - 38, v.y];
    const [aBase, aGold] = crossfade(lit * 0.82);

    if (aBase > 0.01) {
      drawWire(g, p0, p1, P.blue, {st: 2.0, a: dagA * 0.52 * aBase, arrow: true});
    }
    if (aGold > 0.01 && lit > 0.01) {
      drawWire(g, p0, p1, P.gold, {st: 2.8, a: dagA * 0.92 * aGold, arrow: true, glow: 10 * lit});
    }
  }

  // --- DAG Circular Gate Medallions ---
  for (const node of INTRO_CIRCUIT_NODES) {
    const cueLit = node.cue ? on(b, node.cue, 34) : 0;
    const xFrac = (node.x - 210) / (1705 - 210);
    const waveLit = ease(clamp((fwdWave - xFrac + 0.08) / 0.18));

    let col: string = P.cyan;
    let r = 34;
    let texSize = 26;
    if (node.kind === 'input') {
      col = P.lightCyan;
      r = 30;
      texSize = 26;
    } else if (node.kind === 'arith') {
      col = P.cyan;
      r = 35;
      texSize = 30;
    } else if (node.kind === 'elem') {
      col = P.green;
      r = 38;
      texSize = node.latex.includes('ReLU') ? 21 : 24;
    } else {
      col = P.gold;
      r = 40;
      texSize = 28;
    }

    const boost = Math.max(waveLit * 0.5, cueLit);
    drawGateMedallion(g, node.x, node.y, r, {
      latex: node.latex,
      color: col,
      a: dagA * (0.72 + 0.28 * boost),
      texSize,
      glow: 6 + 12 * boost,
      fillAlpha: 0.12 + 0.20 * boost,
      main: true,
      texColor: node.kind === 'out' ? P.gold : P.white,
    });
    if (cueLit > 0.05) {
      drawRing(g, node.x, node.y, r + 9, P.gold, {st: 2.2, a: cueLit * 0.85, glow: 10});
    }
  }

  // --- Systematic Gradient Return Arc at Finale ---
  if (bwdPulse > 0.005) {
    g.bezier(
      [1680, 375],
      [1300, 128],
      [620, 128],
      [235, 206],
      P.coral,
      {st: 3.4, a: clamp(bwdPulse * 1.4), t: bwdPulse, arrow: true, glow: 14, main: true},
    );
    g.tex(`\\nabla f(x)`, 960, 152, 34, 'formula', {
      color: P.coral,
      a: clamp(bwdPulse * 1.5),
      write: bwdPulse,
      glow: 10,
    });
  }

  // --- Lower Clean Gate Catalog Row (y = 774 << 890) ---
  const catY = 774;
  if (tArith > 0.005) {
    safeText(g, 'Arithmetic', 440, 712, 22, 'gloss', {color: P.cyan, a: tArith * 0.92, weight: 700});
    for (let i = 0; i < GATE_CATALOG_ARITH.length; i++) {
      const item = GATE_CATALOG_ARITH[i];
      const lit = on(b, item.cue, 30);
      const gx = 290 + i * 100;
      drawGateMedallion(g, gx, catY, 30, {
        latex: item.tex,
        color: P.cyan,
        a: tArith * (0.45 + 0.55 * lit),
        texSize: 28,
        glow: 12 * lit,
        fillAlpha: 0.1 + 0.22 * lit,
        main: i === 0,
      });
    }
  }

  if (tElem > 0.005) {
    safeText(g, 'Elementary Functions', 1295, 712, 22, 'gloss', {color: P.green, a: tElem * 0.92, weight: 700});
    for (let i = 0; i < GATE_CATALOG_ELEM.length; i++) {
      const item = GATE_CATALOG_ELEM[i];
      const lit = on(b, item.cue, 30);
      const gx = 945 + i * 140;
      drawGateMedallion(g, gx, catY, 34, {
        latex: item.tex,
        color: P.green,
        a: tElem * (0.45 + 0.55 * lit),
        texSize: item.tex.includes('ReLU') ? 20 : 23,
        glow: 12 * lit,
        fillAlpha: 0.1 + 0.22 * lit,
        main: i === GATE_CATALOG_ELEM.length - 1,
      });
    }
  }
}

// ===========================================================================
// s04 · circuit_reuse_vs_formula (2468f) — Shared Node DAG vs Expanded Tree
// ===========================================================================
function circuitReuseVsFormula(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tIn12 = on(b, 'inputs12', 42);
  const tPlus1 = on(b, 'plusGate', 42);
  const wSum = on(b, 'sumOut', 42);
  const tIn3 = on(b, 'thirdIn', 40);
  const tMul = on(b, 'mulGate', 42);
  const wOut1 = on(b, 'focus', 42);
  const tWire2 = on(b, 'secondWire', 46);
  const tPlus2 = on(b, 'plusGate2', 42);
  const wOut2 = on(b, 'prod2', 42);
  const tExp = on(b, 'expanded', 48);
  const tRep = on(b, 'repeatSub', 44);
  const tReuse = on(b, 'reuse', 46);

  // Subtle vertical axis divider (no boxes, pure black negative space)
  g.line([960, 130, 960, 825], P.axis, 1.5, intro * 0.48, false, false, true);

  // Top zone labels
  safeText(g, 'Shared Node', 480, 102, 26, 'anchor', {
    color: P.cyan,
    a: intro * 0.96,
    weight: 700,
  });
  safeText(g, 'Expanded Formula', 1440, 102, 26, 'anchor', {
    color: P.coral,
    a: Math.max(intro * 0.35, tExp),
    weight: 700,
  });

  // --- LEFT ZONE: Tengyu Whiteboard Example DAG (Shared x_1 + x_2 node) ---
  const x1Pt: Point = [145, 365];
  const x2Pt: Point = [145, 515];
  const x3Pt: Point = [145, 225];
  const x4Pt: Point = [145, 675];

  const plusShared: Point = [360, 440];
  const mulGate: Point = [600, 295];
  const plusBot: Point = [600, 610];

  const leftBaseA = Math.max(intro * 0.65, tIn12);

  // Wires into shared + gate
  if (tPlus1 > 0.005) {
    drawWire(g, [x1Pt[0] + 28, x1Pt[1]], [plusShared[0] - 34, plusShared[1] - 12], P.cyan, {
      st: 2.6,
      a: tPlus1 * 0.92,
      t: tPlus1,
      main: true,
    });
    drawWire(g, [x2Pt[0] + 28, x2Pt[1]], [plusShared[0] - 34, plusShared[1] + 12], P.cyan, {
      st: 2.6,
      a: tPlus1 * 0.92,
      t: tPlus1,
    });
  }

  // Upper branch wires: shared + -> mul, and x_3 -> mul
  if (tMul > 0.005) {
    drawWire(g, [plusShared[0] + 34, plusShared[1] - 14], [mulGate[0] - 34, mulGate[1] + 14], P.lightCyan, {
      st: 2.8,
      a: tMul * 0.94,
      t: tMul,
      glow: 8 * tReuse,
      main: true,
    });
    drawWire(g, [x3Pt[0] + 28, x3Pt[1]], [mulGate[0] - 34, mulGate[1] - 14], P.lightCyan, {
      st: 2.4,
      a: tMul * 0.88,
      t: tMul,
    });
  }

  // Lower branch wires: GOLDEN SECOND WIRE from exact same shared + -> lower +, and x_4 -> lower +
  if (tWire2 > 0.005) {
    drawWire(g, [plusShared[0] + 34, plusShared[1] + 14], [plusBot[0] - 34, plusBot[1] - 14], P.gold, {
      st: 3.4,
      a: tWire2 * 0.98,
      t: tWire2,
      glow: 14,
      main: true,
    });
  }
  if (tPlus2 > 0.005) {
    drawWire(g, [x4Pt[0] + 28, x4Pt[1]], [plusBot[0] - 34, plusBot[1] + 14], P.lightCyan, {
      st: 2.4,
      a: tPlus2 * 0.88,
      t: tPlus2,
      main: true,
    });
  }

  // Input nodes on left
  drawGateMedallion(g, x1Pt[0], x1Pt[1], 27, {latex: 'x_1', color: P.lightCyan, a: leftBaseA, texSize: 25, main: true});
  drawGateMedallion(g, x2Pt[0], x2Pt[1], 27, {latex: 'x_2', color: P.lightCyan, a: leftBaseA, texSize: 25, main: true});
  if (tIn3 > 0.005) {
    drawGateMedallion(g, x3Pt[0], x3Pt[1], 27, {latex: 'x_3', color: P.lightCyan, a: tIn3, texSize: 25, main: true});
  }
  if (tPlus2 > 0.005) {
    drawGateMedallion(g, x4Pt[0], x4Pt[1], 27, {latex: 'x_4', color: P.lightCyan, a: tPlus2, texSize: 25, main: true});
  }

  // Shared + gate medallion + golden reuse halo
  if (tPlus1 > 0.005) {
    drawGateMedallion(g, plusShared[0], plusShared[1], 34, {
      latex: '+',
      color: P.cyan,
      a: tPlus1,
      texSize: 32,
      glow: 10 + 8 * Math.max(tWire2, tReuse),
      fillAlpha: 0.22,
      main: true,
    });
    if (tWire2 > 0.05) {
      drawRing(g, plusShared[0], plusShared[1], 44, P.gold, {
        st: 2.6,
        a: Math.max(tWire2 * 0.85, tReuse),
        glow: 14,
      });
    }
  }
  if (wSum > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{x_1 + x_2}`, plusShared[0] - 8, plusShared[1] - 64, 26, 'formula', {
      a: clamp(wSum * 1.8),
      write: wSum,
      glow: 6,
    });
  }

  // Upper multiply gate & output formula
  if (tMul > 0.005) {
    drawGateMedallion(g, mulGate[0], mulGate[1], 32, {
      latex: '\\times',
      color: P.green,
      a: tMul,
      texSize: 30,
      glow: 10,
      main: true,
    });
    g.line([mulGate[0] + 34, mulGate[1], 680, mulGate[1]], P.green, 2.4, tMul * 0.9, true);
  }
  if (wOut1 > 0.005) {
    g.tex(`(\\textcolor{${P.cyan}}{x_1+x_2})x_3`, 695, mulGate[1], 28, 'formula', {
      align: 'left',
      a: clamp(wOut1 * 1.8),
      write: wOut1,
      glow: 6,
    });
  }

  // Lower add gate & output formula
  if (tPlus2 > 0.005) {
    drawGateMedallion(g, plusBot[0], plusBot[1], 32, {
      latex: '+',
      color: P.gold,
      a: tPlus2,
      texSize: 30,
      glow: 10,
      main: true,
    });
    g.line([plusBot[0] + 34, plusBot[1], 680, plusBot[1]], P.gold, 2.4, tPlus2 * 0.9, true);
  }
  if (wOut2 > 0.005) {
    g.tex(`(\\textcolor{${P.cyan}}{x_1+x_2})+x_4`, 695, plusBot[1], 28, 'formula', {
      align: 'left',
      a: clamp(wOut2 * 1.8),
      write: wOut2,
      glow: 6,
    });
  }

  if (tReuse > 0.05) {
    safeText(g, '1 Computed · Reused', 480, 774, 23, 'anchor', {
      color: P.gold,
      a: tReuse * 0.95,
      weight: 700,
    });
  }

  // --- RIGHT ZONE: Expanded Formula Trees (Forced Duplicate Coral Subtrees!) ---
  const topTreeA = Math.max(wOut1 * 0.48, tExp);
  const botTreeA = Math.max(wOut2 * 0.48, tExp);
  if (topTreeA > 0.005 || botTreeA > 0.005) {
    const drawRedundantTree = (
      baseY: number,
      opTex: string,
      extraSpec: {latex: string},
      outSpec: {latex: string},
      a: number,
      hl: number,
    ) => {
      if (a <= 0.005) return;
      const a1: Point = [1065, baseY - 46];
      const a2: Point = [1065, baseY + 46];
      const pNode: Point = [1245, baseY];
      const extNode: Point = [1245, baseY + 106];
      const topNode: Point = [1460, baseY + 46];

      // Coral highlight halo around duplicated (x_1 + x_2) subtree
      if (hl > 0.01) {
        g.rect([1012, baseY - 82, 286, 164], P.coral, 2.0, hl * 0.78, true, true, 10);
      }

      drawWire(g, [a1[0] + 24, a1[1]], [pNode[0] - 28, pNode[1] - 10], P.coral, {st: 2.2, a: a * 0.9, t: a});
      drawWire(g, [a2[0] + 24, a2[1]], [pNode[0] - 28, pNode[1] + 10], P.coral, {st: 2.2, a: a * 0.9, t: a});
      drawWire(g, [pNode[0] + 28, pNode[1]], [topNode[0] - 30, topNode[1] - 12], P.gloss, {st: 2.2, a: a * 0.85, t: a});
      drawWire(g, [extNode[0] + 24, extNode[1]], [topNode[0] - 30, topNode[1] + 12], P.gloss, {st: 2.2, a: a * 0.85, t: a});

      drawGateMedallion(g, a1[0], a1[1], 23, {latex: 'x_1', color: P.coral, a, texSize: 22, glow: 8 * hl});
      drawGateMedallion(g, a2[0], a2[1], 23, {latex: 'x_2', color: P.coral, a, texSize: 22, glow: 8 * hl});
      drawGateMedallion(g, pNode[0], pNode[1], 27, {latex: '+', color: P.coral, a, texSize: 26, glow: 12 * hl, fillAlpha: 0.22, main: true});
      drawGateMedallion(g, extNode[0], extNode[1], 23, {latex: extraSpec.latex, color: P.gloss, a, texSize: 22});
      drawGateMedallion(g, topNode[0], topNode[1], 29, {latex: opTex, color: P.gloss, a, texSize: 26, main: true});

      g.line([topNode[0] + 32, topNode[1], 1540, topNode[1]], P.gloss, 2.2, a * 0.85, true);
      g.tex(outSpec.latex, 1554, topNode[1], 25, 'formula', {align: 'left', a, color: P.white});
    };

    drawRedundantTree(262, '\\times', {latex: 'x_3'}, {latex: `(\\textcolor{${P.coral}}{x_1+x_2})x_3`}, topTreeA, tRep);
    drawRedundantTree(570, '+', {latex: 'x_4'}, {latex: `(\\textcolor{${P.coral}}{x_1+x_2})+x_4`}, botTreeA, tRep);

    if (tRep > 0.05) {
      // Dashed coral callout linking the two redundant subtrees
      g.bezier([1155, 348], [1110, 415], [1110, 445], [1155, 484], P.coral, {
        st: 2.2,
        a: tRep * 0.9,
        dashed: true,
        glow: 8,
      });
      safeText(g, 'Duplicated Subtree', 1440, 774, 23, 'anchor', {
        color: P.coral,
        a: tRep * 0.95,
        weight: 700,
      });
    }
  }
}

// ===========================================================================
// s05 · size_scalar_output_setup (2265f) — Circuit Size N, O(1) Gates, R^l -> R
// ===========================================================================
function sizeScalarOutputSetup(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tSize = on(b, 'sizeN', 46);
  const tArith = on(b, 'arithOps', 42);
  // Bounded sequential O(1) gate sweep across all 12 gates over 1008..1260f (settled after 1260f!).
  const sweepProg = ease(clamp((b.frame - 1008) / 250));
  const tEval = on(b, 'evalN', 42);
  const tInput = on(b, 'inputVec', 46);
  const tScalar = on(b, 'scalarOut', 46);
  const wSig = on(b, 'typeSig', 48);
  const tPartial = on(b, 'partial', 42);

  const outPt: Point = [1665, 465];
  const baseA = Math.max(intro * 0.72, tSize);

  // --- Top Hero Type Signature ---
  if (wSig > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{f} : \\textcolor{${P.cyan}}{\\mathbb{R}^{\\ell}} \\to \\textcolor{${P.gold}}{\\mathbb{R}} \\quad \\Longrightarrow \\quad \\textcolor{${P.coral}}{\\nabla f(x)} \\in \\textcolor{${P.cyan}}{\\mathbb{R}^{\\ell}}`, 960, 108, 42, 'formula', {
      a: clamp(wSig * 1.8),
      write: wSig,
      glow: 10,
    });
  }

  // --- Left Input Vector x in R^l with Crisp Brackets ---
  drawBracket(g, 168, 250, 690, 'left', {
    color: P.cyan,
    st: 2.8,
    a: baseA * (0.65 + 0.35 * tInput),
    glow: 10 * tInput,
    main: true,
  });
  drawBracket(g, 322, 250, 690, 'right', {
    color: P.cyan,
    st: 2.8,
    a: baseA * (0.65 + 0.35 * tInput),
    glow: 10 * tInput,
    main: true,
  });

  const inLabels = [{latex: 'x_1'}, {latex: 'x_2'}, {latex: 'x_3'}, {latex: 'x_{\\ell}'}];
  for (let i = 0; i < SIZE_N_INPUTS.length; i++) {
    const [ix, iy] = SIZE_N_INPUTS[i];
    drawGateMedallion(g, ix, iy, 27, {
      latex: inLabels[i].latex,
      color: P.cyan,
      a: baseA * (0.72 + 0.28 * tInput),
      texSize: 24,
      glow: 8 + 8 * Math.max(tInput, tPartial),
      main: i === 0 || i === 3,
    });
  }
  // Vertical ellipsis dots between x_3 and x_l
  for (const dy of [555, 575, 595]) {
    g.dot(245, dy, 3.2, P.lightCyan, baseA * 0.8);
  }

  g.tex(`\\textcolor{${P.cyan}}{x \\in \\mathbb{R}^{\\ell}}`, 245, 744, 28, 'formula', {
    a: Math.max(baseA * 0.72, tInput),
    glow: 8 * tInput,
  });

  // --- Circuit Edges ---
  for (const [kind, fromIdx, toIdx] of SIZE_N_EDGES) {
    const p0: Point =
      kind === 'in'
        ? [SIZE_N_INPUTS[fromIdx][0] + 29, SIZE_N_INPUTS[fromIdx][1]]
        : [SIZE_N_GATES[fromIdx].x + 34, SIZE_N_GATES[fromIdx].y];
    const p1: Point = [SIZE_N_GATES[toIdx].x - 34, SIZE_N_GATES[toIdx].y];
    const lit = ease(clamp(sweepProg * 14 - toIdx * 0.85));
    drawWire(g, p0, p1, P.blue, {
      st: 2.0,
      a: baseA * (0.42 + 0.38 * lit),
      arrow: true,
    });
  }
  // Final edge to scalar output f(x)
  drawWire(g, [SIZE_N_GATES[11].x + 36, SIZE_N_GATES[11].y], [outPt[0] - 48, outPt[1]], P.gold, {
    st: 3.2,
    a: baseA * (0.6 + 0.4 * tScalar),
    arrow: true,
    glow: 12 * tScalar,
    main: true,
  });

  // --- N = 12 Elementary Gates with O(1) Pulse Rings ---
  for (let i = 0; i < SIZE_N_GATES.length; i++) {
    const gate = SIZE_N_GATES[i];
    const gateLit = ease(clamp(sweepProg * 13 - i * 0.9));
    const col = i % 2 === 0 ? P.cyan : P.green;
    drawGateMedallion(g, gate.x, gate.y, 32, {
      latex: gate.tex,
      color: col,
      a: baseA * (0.68 + 0.32 * Math.max(tArith * 0.5, gateLit)),
      texSize: gate.tex.includes('ReLU') ? 20 : 24,
      glow: 6 + 10 * gateLit,
      fillAlpha: 0.14 + 0.18 * gateLit,
      main: i === 0 || i === 4 || i === 7 || i === 11,
    });
    if (gateLit > 0.05) {
      drawRing(g, gate.x, gate.y, 38, P.gold, {st: 1.8, a: gateLit * 0.65, glow: 6});
      if (i === 0 || i === 5 || i === 11) {
        g.tex(`O(1)`, gate.x, gate.y - 50, 20, 'formula', {color: P.gold, a: gateLit * 0.92});
      }
    }
  }

  // --- Single Radiant Scalar Output Node f(x) in R ---
  drawGateMedallion(g, outPt[0], outPt[1], 44, {
    latex: 'f(x)',
    color: P.gold,
    a: baseA,
    texSize: 30,
    glow: 12 + 12 * tScalar,
    fillAlpha: 0.22 + 0.14 * tScalar,
    main: true,
    texColor: P.gold,
  });
  if (tScalar > 0.05) {
    drawRing(g, outPt[0], outPt[1], 58, P.gold, {st: 2.4, a: tScalar * 0.9, glow: 14});
    safeText(g, 'Scalar Output', outPt[0], 348, 23, 'anchor', {
      color: P.gold,
      a: tScalar * 0.96,
      weight: 700,
    });
    g.tex(`\\in \\mathbb{R}`, outPt[0], 548, 28, 'formula', {color: P.gold, a: tScalar * 0.94});
  }

  // --- Bottom Size N Brace & Evaluation Time O(N) ---
  drawBraceH(g, 480, 1435, 725, P.cyan, baseA * 0.85, 16, true);
  safeText(g, 'Circuit Size N', 960, 774, 25, 'anchor', {
    color: P.cyan,
    a: baseA * 0.95,
    weight: 700,
  });
  if (tEval > 0.01) {
    g.tex(`\\text{Forward Evaluation: } \\textcolor{${P.gold}}{O(N)}`, 960, 828, 28, 'formula', {
      color: P.gloss,
      a: tEval * 0.95,
      glow: 6,
    });
  }
}

// ===========================================================================
// s06 · auto_diff_complexity_theorem (2577f) — 300gsm ARCHIVAL COTTON-PAPER PLATE #1
// ===========================================================================
function autoDiffComplexityTheorem(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tHead = on(b, 'thmHead', 40);
  const wPrem = on(b, 'premise', 48);
  const tScalar = on(b, 'scalarFn', 42);
  const wConcl = on(b, 'focus', 48);
  const tTime = on(b, 'timeON', 44);
  const tDual = on(b, 'dualCircuit', 56);
  const tFoot = on(b, 'footnote5', 46);
  const tZero = on(b, 'zeroGrad', 44);

  // Tactile 300gsm archival sheet physical settle over first 48f, then 100% locked identity (0 shimmer!).
  const settle = ease(clamp(b.frame / 48));
  if (settle < 0.9999) {
    g.camera(mix(1.012, 1.0, settle), 0, mix(-6, 0, settle), [960, 464]);
  }

  // 300gsm Arches archival cotton rag sheet (86.5% wide, 84.9% high, ends at y=842 << 890)
  const px = 130;
  const py = 86;
  const pw = 1660;
  const ph = 756;
  g.paper([px, py, pw, ph], intro, 22909);

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;
  const prussian = PAPER_INK.prussian;
  const vermilion = PAPER_INK.vermilion;
  const ochre = PAPER_INK.ochre;
  const emerald = PAPER_INK.emerald;

  // --- Masthead + Double Booktabs Rule ---
  const headA = Math.max(intro * 0.82, tHead);
  safeText(g, 'Theorem 7.4.1', 210, 136, 30, 'anchor', {
    color: prussian,
    a: headA,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Auto-Differentiation', 1710, 136, 25, 'anchor', {
    color: sepia,
    a: headA * 0.92,
    align: 'right',
  });
  g.booktabsRule(210, 1710, 172, ruleInk, {
    a: intro * 0.86,
    t: ease(clamp(b.frame / 48)),
    double: true,
    seed: 201,
  });

  // --- Upper Theorem Band: Fountain-Pen Equations + Watercolor Highlighters ---
  const premTex = `\\textcolor{${ink}}{\\text{Differentiable circuit of size } \\textcolor{${prussian}}{N}\\text{:}}\\quad \\textcolor{${ochre}}{f} : \\textcolor{${prussian}}{\\mathbb{R}^{\\ell}} \\to \\textcolor{${ochre}}{\\mathbb{R}}`;
  const premM = measureTex(premTex, 38);
  const premRight = 960 + premM.width * 0.5;
  const premMapW = measureTex(`f : \\mathbb{R}^{\\ell} \\to \\mathbb{R}`, 38).width;
  if (wPrem > 0.005) {
    if (tScalar > 0.1) {
      g.watercolor([premRight - premMapW - 14, 204, premMapW + 28, 60], PAPER_INK.ochreWash, {
        a: tScalar * 0.52,
        t: tScalar,
        style: 'wash',
        seed: 211,
        pooling: 0.82,
      });
    }
    g.tex(premTex, 960, 234, 38, 'formula', {
      color: ink,
      a: clamp(wPrem * 2.0),
      write: wPrem,
      ink: 'fountain',
    });
  }

  const conclTex = `\\textcolor{${vermilion}}{\\nabla f(x)} \\;\\text{in}\\; \\textcolor{${emerald}}{O(N)} \\;\\text{time}\\quad \\bigl(\\text{circuit size } \\textcolor{${emerald}}{O(N)}\\bigr)`;
  const conclSize = 44;
  const conclY = 330;
  const conclM = measureTex(conclTex, conclSize);
  const conclLeft = 960 - conclM.width * 0.5;
  const conclRight = 960 + conclM.width * 0.5;
  const prefixBeforeFirstON = measureTex(`\\nabla f(x) \\;\\text{in}\\; `, conclSize).width;
  const widthON = measureTex(`O(N)`, conclSize).width;
  const suffixParenW = measureTex(`\\bigr)`, conclSize).width;
  if (wConcl > 0.005) {
    if (wConcl > 0.55) {
      const washT = ease((wConcl - 0.55) / 0.45);
      g.watercolor([conclLeft + prefixBeforeFirstON - 10, conclY - 30, widthON + 20, 60], PAPER_INK.emeraldWash, {
        a: 0.62,
        t: washT,
        style: 'wash',
        seed: 223,
        pooling: 0.88,
      });
      g.watercolor([conclRight - suffixParenW - widthON - 10, conclY - 30, widthON + 20, 60], PAPER_INK.prussianWash, {
        a: 0.56 * Math.max(washT, tTime),
        t: Math.max(washT, tTime),
        style: 'wash',
        seed: 227,
        pooling: 0.86,
      });
    }
    g.tex(conclTex, 960, conclY, conclSize, 'formula', {
      color: ink,
      a: clamp(wConcl * 2.0),
      write: wConcl,
      ink: 'fountain',
    });
  }

  // --- Middle Single Booktabs Divider ---
  g.booktabsRule(210, 1710, 404, ruleInk, {
    a: intro * 0.62,
    t: ease(clamp((b.frame - 18) / 52)),
    double: false,
    seed: 233,
  });

  // --- Lower Fountain-Pen Mirrored Diagram: Forward (N) <-> Dual Backward O(N) ---
  const nodeXs = [540, 770, 1000, 1230, 1460];
  const fwdY = 500;
  const bwdY = 660;
  const nodeR = 30;
  const fwdSym = [{latex: 'x'}, {latex: 'g_1'}, {latex: 'g_2'}, {latex: 'g_k'}, {latex: 'f'}];
  const bwdSym = [{latex: '\\nabla f'}, {latex: '\\bar{g}_1'}, {latex: '\\bar{g}_2'}, {latex: '\\bar{g}_k'}, {latex: '1'}];

  // Forward Circuit Row (Prussian ink, flows left -> right)
  const fwdDiagA = Math.max(intro * 0.45, wPrem);
  safeText(g, 'Forward', 240, fwdY - 14, 24, 'anchor', {
    color: prussian,
    a: fwdDiagA,
    align: 'left',
    weight: 700,
  });
  g.tex(`\\textcolor{${prussian}}{N\\text{ gates}}`, 240, fwdY + 20, 22, 'formula', {
    align: 'left',
    a: fwdDiagA * 0.9,
    ink: 'fountain',
  });

  for (let i = 0; i < nodeXs.length - 1; i++) {
    g.inkBezier(
      [nodeXs[i] + nodeR + 6, fwdY],
      [nodeXs[i] + 92, fwdY - 22],
      [nodeXs[i + 1] - 92, fwdY - 22],
      [nodeXs[i + 1] - nodeR - 6, fwdY],
      prussian,
      {st: 2.5, a: fwdDiagA * 0.9, t: fwdDiagA, arrow: true, seed: 240 + i, wobble: 0.75, wetTip: true},
    );
  }
  for (let i = 0; i < nodeXs.length; i++) {
    const nx = nodeXs[i];
    g.watercolor([nx - 24, fwdY - 22, 48, 44], PAPER_INK.prussianWash, {
      a: fwdDiagA * 0.44,
      t: 1,
      style: 'wash',
      seed: 250 + i,
      pooling: 0.72,
    });
    drawRing(g, nx, fwdY, nodeR, prussian, {st: 2.4, a: fwdDiagA * 0.95, glow: 0});
    g.tex(`\\textcolor{${prussian}}{${fwdSym[i].latex}}`, nx, fwdY, 24, 'formula', {
      a: fwdDiagA,
      ink: 'fountain',
    });
  }

  // Dual Backward Circuit Row (Vermilion ink, flows right -> left, mirrors every gate 1-to-1!)
  if (tDual > 0.005) {
    safeText(g, 'Dual Backward', 240, bwdY - 14, 24, 'anchor', {
      color: vermilion,
      a: tDual,
      align: 'left',
      weight: 700,
    });
    g.tex(`\\textcolor{${vermilion}}{O(N)\\text{ gates}}`, 240, bwdY + 20, 22, 'formula', {
      align: 'left',
      a: tDual * 0.9,
      ink: 'fountain',
    });

    // Turn-around ink arc from forward f down into backward seed 1
    g.inkBezier(
      [nodeXs[4] + 34, fwdY + 8],
      [nodeXs[4] + 105, fwdY + 42],
      [nodeXs[4] + 105, bwdY - 42],
      [nodeXs[4] + 34, bwdY - 8],
      ochre,
      {st: 2.6, a: tDual * 0.92, t: tDual, arrow: true, seed: 269, wobble: 0.8, wetTip: true},
    );

    // Vertical dashed 1-to-1 mirror correspondence lines
    for (let i = 0; i < nodeXs.length; i++) {
      const nx = nodeXs[i];
      g.inkLine([nx, fwdY + nodeR + 6, nx, bwdY - nodeR - 6], ruleInk, {
        st: 1.5,
        a: tDual * 0.65,
        t: tDual,
        dashed: true,
        seed: 270 + i,
        wobble: 0.4,
        wetTip: false,
      });
    }

    // Reverse arrows (right -> left)
    for (let i = nodeXs.length - 1; i > 0; i--) {
      g.inkBezier(
        [nodeXs[i] - nodeR - 6, bwdY],
        [nodeXs[i] - 92, bwdY + 22],
        [nodeXs[i - 1] + 92, bwdY + 22],
        [nodeXs[i - 1] + nodeR + 6, bwdY],
        vermilion,
        {st: 2.5, a: tDual * 0.92, t: tDual, arrow: true, seed: 280 + i, wobble: 0.75, wetTip: true},
      );
    }

    for (let i = 0; i < nodeXs.length; i++) {
      const nx = nodeXs[i];
      g.watercolor([nx - 24, bwdY - 22, 48, 44], PAPER_INK.vermilionWash, {
        a: tDual * 0.44,
        t: 1,
        style: 'wash',
        seed: 290 + i,
        pooling: 0.72,
      });
      drawRing(g, nx, bwdY, nodeR, vermilion, {st: 2.4, a: tDual * 0.95, glow: 0});
      g.tex(`\\textcolor{${vermilion}}{${bwdSym[i].latex}}`, nx, bwdY, 22, 'formula', {
        a: tDual,
        ink: 'fountain',
      });
    }
  }

  // --- Footnote 5 Margin Annotation & Primary Source Citation ---
  g.booktabsRule(210, 1710, 748, ruleInk, {
    a: intro * 0.52,
    t: ease(clamp((b.frame - 24) / 52)),
    double: false,
    seed: 307,
  });

  if (tFoot > 0.005) {
    g.watercolor([206, 766, 594, 48], PAPER_INK.goldWash, {
      a: tFoot * (0.42 + 0.18 * tZero),
      t: tFoot,
      style: 'wash',
      seed: 311,
      pooling: 0.78,
    });
    safeText(g, 'Footnote 5: unused coords = 0', 220, 790, 22, 'anchor', {
      color: ochre,
      a: tFoot * 0.96,
      align: 'left',
      weight: 700,
    });
    g.tex(`\\bigl(O(N)\\text{ even if }N < \\ell\\bigr)`, 554, 790, 22, 'formula', {
      color: ink,
      align: 'left',
      a: tFoot * 0.9,
      ink: 'fountain',
    });
  }

  safeText(g, 'Ma & Ng, CS229 Notes, §7.4, Thm. 7.4.1, p. 100', 1710, 792, 19, 'source', {
    color: sepia,
    a: intro * 0.9,
    align: 'right',
  });
}

// ===========================================================================
// s07 · forward_and_backward_parity (2556f) — O(l N) vs Equal O(N) Bars + Gate Stream
// ===========================================================================
function forwardAndBackwardParity(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tNaive = on(b, 'naive', 48);
  const wLN = on(b, 'scaleLN', 44);
  const tBp = on(b, 'backpropWin', 48);
  const wParity = on(b, 'focus', 48);
  const tFwd = on(b, 'fwdTerm', 42);
  const tBwd = on(b, 'bwdTerm', 42);
  const tDecomp = on(b, 'decomp', 52);
  const tMatch = on(b, 'matches', 46);

  // --- Upper Complexity Bar Contrast ---
  const barX = 355;
  const barH = 54;
  const naiveMaxW = 1355; // stretches dramatically across stage to x=1710!
  const parityW = 445;    // crisp equal-length O(N) bars ending at x=800!

  // Subtle vertical baseline at barX
  g.line([barX, 118, barX, 502], P.axis, 2.0, intro * 0.78, false, true);

  // Bar 1: Naive Finite Differences O(l N)
  const naiveProg = Math.max(intro * 0.25, tNaive);
  const naiveW = naiveMaxW * naiveProg;
  safeText(g, 'Naive', barX - 24, 178, 25, 'anchor', {
    color: P.coral,
    a: naiveProg * 0.95,
    align: 'right',
    weight: 700,
  });
  g.gradRect([barX, 151, naiveW, barH], P.coral, P.orange, {
    dir: 'x',
    line: P.coral,
    st: 1.8,
    a: naiveProg * 0.92,
    glow: 12,
    main: true,
  });
  // Overflow chevron arrows hinting O(l N) shoots off-scale
  if (naiveProg > 0.7) {
    const ovA = ease((naiveProg - 0.7) / 0.3);
    for (let k = 0; k < 3; k++) {
      const cx = barX + naiveW + 18 + k * 20;
      g.path(
        [
          [cx - 8, 165],
          [cx + 6, 178],
          [cx - 8, 191],
        ],
        P.orange,
        2.6,
        ovA * (1 - k * 0.22),
      );
    }
  }
  if (wLN > 0.005) {
    g.tex(`\\textcolor{${P.coral}}{O(\\ell N)}`, barX + naiveMaxW - 24, 124, 34, 'formula', {
      align: 'right',
      a: clamp(wLN * 1.8),
      write: wLN,
      glow: 10,
    });
  }

  // Bar 2: Forward Pass O(N)
  const fwdA = Math.max(intro * 0.35, tBp, tFwd);
  const fwdW = parityW * ease(Math.max(intro * 0.35, tBp));
  safeText(g, 'Forward Pass', barX - 24, 316, 25, 'anchor', {
    color: P.cyan,
    a: fwdA * 0.96,
    align: 'right',
    weight: 700,
  });
  g.gradRect([barX, 289, fwdW, barH], P.blue, P.cyan, {
    dir: 'x',
    line: P.cyan,
    st: 1.8,
    a: fwdA * 0.94,
    glow: 10 + 6 * tFwd,
    main: true,
  });
  if (tBp > 0.2) {
    g.tex(`\\textcolor{${P.cyan}}{O(N)}`, barX + parityW + 24, 316, 30, 'formula', {
      align: 'left',
      a: ease((tBp - 0.2) / 0.5),
    });
  }

  // Bar 3: Backward Pass O(N) — exact parity length!
  const bwdA = Math.max(tBp, tBwd);
  const bwdW = parityW * tBp;
  if (bwdA > 0.005) {
    safeText(g, 'Backward Pass', barX - 24, 424, 25, 'anchor', {
      color: P.green,
      a: bwdA * 0.96,
      align: 'right',
      weight: 700,
    });
    g.gradRect([barX, 397, bwdW, barH], P.green, P.lightCyan, {
      dir: 'x',
      line: P.green,
      st: 1.8,
      a: bwdA * 0.94,
      glow: 10 + 6 * tBwd,
      main: true,
    });
    g.tex(`\\textcolor{${P.green}}{O(N)}`, barX + parityW + 24, 424, 30, 'formula', {
      align: 'left',
      a: bwdA,
    });
  }

  // Golden parity alignment guide & equation on the right
  if (wParity > 0.005) {
    g.line([barX + parityW, 270, barX + parityW, 474], P.gold, 2.2, wParity * 0.88, false, false, true, 10);
    g.tex(`\\textcolor{${P.cyan}}{\\text{Forward } O(N)} \\;\\asymp\\; \\textcolor{${P.green}}{\\text{Backward } O(N)}`, 1360, 368, 36, 'formula', {
      a: clamp(wParity * 1.8),
      write: wParity,
      glow: 10,
    });
  }

  // --- Lower Neural Layer -> Elementary Gates Decomposition Ribbon ---
  if (tDecomp > 0.005) {
    // Left Neural Layer block
    g.gradRect([185, 578, 260, 174], P.blue, P.purple, {
      dir: 'x',
      line: P.lightCyan,
      st: 2.0,
      a: tDecomp * 0.82,
      glow: 8,
      main: true,
    });
    g.tex(`\\sigma(Wx + b)`, 315, 665, 30, 'formula', {color: P.white, a: tDecomp});

    // Sleek tapered flow funnel from layer block into elementary gate stream
    const funnelEnd = mix(452, 622, tDecomp);
    g.poly(
      [
        [450, 594],
        [funnelEnd, 646],
        [funnelEnd, 684],
        [450, 736],
      ],
      {fill: P.cyan, fill2: P.green, line: P.lightCyan, st: 1.4, a: tDecomp * 0.85, fillAlpha: 0.22},
    );
    g.line([454, 665, 616, 665], P.gold, 2.4, tDecomp * 0.9, true);

    // Stream of elementary gates (forward cyan top wires, backward green bottom wires)
    const gates = ['\\times', '+', '\\times', '+', '\\sigma', '+'];
    for (let i = 0; i < gates.length; i++) {
      const gx = 670 + i * 190;
      const gy = 665;
      if (i < gates.length - 1) {
        // Forward cyan top wire
        g.bezier([gx + 34, gy - 12], [gx + 80, gy - 38], [gx + 110, gy - 38], [gx + 156, gy - 12], P.cyan, {
          st: 2.6,
          a: tDecomp * 0.9,
          t: tDecomp,
          arrow: true,
          glow: 6,
        });
        // Backward green bottom wire
        if (tMatch > 0.01) {
          g.bezier([gx + 156, gy + 12], [gx + 110, gy + 38], [gx + 80, gy + 38], [gx + 34, gy + 12], P.green, {
            st: 2.6,
            a: tMatch * 0.94,
            t: tMatch,
            arrow: true,
            glow: 8,
          });
        }
      }
      drawGateMedallion(g, gx, gy, 32, {
        latex: gates[i],
        color: i === 4 ? P.purple : P.cyan,
        a: tDecomp,
        texSize: 26,
        glow: 8 + 6 * tMatch,
        main: i === gates.length - 1,
      });
    }

    safeText(g, 'Forward O(N)', 1145, 576, 22, 'anchor', {color: P.cyan, a: tDecomp * 0.92, weight: 700});
    if (tMatch > 0.05) {
      safeText(g, 'Backward O(N)', 1145, 766, 22, 'anchor', {color: P.green, a: tMatch * 0.95, weight: 700});
    }
  }
}

// ===========================================================================
// s08 · parameters_as_circuit_inputs (2554f) — Symbol Mapping Bridge + d x d Matrix
// ===========================================================================
function parametersAsCircuitInputs(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tMapF = on(b, 'mapF', 42);
  const tMapX = on(b, 'mapX', 42);
  const tMapL = on(b, 'mapL', 42);
  const tFocus = on(b, 'focus', 44);
  const tMat = on(b, 'matVec', 46);
  // Smooth bounded row-by-row scan over 1716..1960f (completely static after 1960f!).
  const matScan = ease(clamp((b.frame - 1716) / 244));
  const tParams = on(b, 'paramsD2', 42);
  const tOps = on(b, 'opsD2', 42);
  const wFinal = on(b, 'therefore', 48);

  // --- Upper Symbol Mapping Bridge (3 Luminous Mapping Rows, y = 122..322) ---
  const rows: readonly {lhs: {latex: string}; rhs: {latex: string}; ry: number; ra: number}[] = [
    {lhs: {latex: 'f'}, rhs: {latex: 'J^{(i)}(\\theta)'}, ry: 124, ra: Math.max(intro * 0.45, tMapF)},
    {lhs: {latex: 'x'}, rhs: {latex: '\\theta'}, ry: 216, ra: Math.max(intro * 0.2, tMapX)},
    {lhs: {latex: '\\ell'}, rhs: {latex: '\\#\\text{Params}'}, ry: 308, ra: Math.max(intro * 0.15, tMapL)},
  ];

  safeText(g, 'Circuit', 475, 68, 22, 'gloss', {color: P.cyan, a: intro * 0.9, weight: 700});
  safeText(g, 'Neural Network', 1435, 68, 22, 'gloss', {color: P.gold, a: intro * 0.9, weight: 700});

  for (let i = 0; i < rows.length; i++) {
    const {lhs, rhs, ry, ra} = rows[i];
    if (ra <= 0.005) continue;
    drawCirclePoly(g, 475, ry, 34, {
      fill: P.cyan,
      line: P.cyan,
      st: 2.2,
      a: ra * 0.9,
      fillAlpha: 0.14,
      glow: 8,
      main: i === 0,
    });
    g.tex(`\\textcolor{${P.cyan}}{${lhs.latex}}`, 475, ry, 32, 'formula', {a: ra});

    // Luminous connecting ribbon bridge (horizontal zoomRibbon via bezier + glowing rail)
    const xA = 530;
    const xB = 1270;
    g.bezier([xA, ry], [780, ry], [1020, ry], [xB, ry], P.gold, {
      st: 2.8,
      a: ra * 0.88,
      t: ra,
      arrow: true,
      glow: 8 * ra,
      main: i === 2,
    });
    g.gradRect([xA + 18, ry - 8, (xB - xA - 48) * ra, 16], P.cyan, P.gold, {
      dir: 'x',
      line: P.gold,
      st: 0.6,
      a: ra * 0.22,
      main: false,
    });

    g.tex(`\\textcolor{${P.gold}}{${rhs.latex}}`, 1435, ry, 34, 'formula', {a: ra, glow: 8});
  }

  // Subtle divider above matrix apparatus
  g.line([180, 382, 1740, 382], P.axis, 1.4, Math.max(tFocus, tMat) * 0.55, false, false, true);

  // --- Lower-Left Apparatus: d x d Weight Matrix x d-Vector ---
  const matA = Math.max(tFocus * 0.55, tMat);
  if (matA > 0.005) {
    const mx0 = 240;
    const my0 = 434;
    const cell = 40;
    const gap = 4;
    const gridW = MATRIX_D * cell;

    drawBracket(g, mx0 - 16, my0 - 8, my0 + gridW + 8, 'left', {
      color: P.cyan,
      st: 2.6,
      a: matA,
      main: true,
    });
    drawBracket(g, mx0 + gridW + 16, my0 - 8, my0 + gridW + 8, 'right', {
      color: P.cyan,
      st: 2.6,
      a: matA,
      main: true,
    });

    for (let r = 0; r < MATRIX_D; r++) {
      const rowLit = ease(clamp(matScan * (MATRIX_D + 1.5) - r));
      for (let c = 0; c < MATRIX_D; c++) {
        const val = matrixCellIntensity(r, c);
        const cx = mx0 + c * cell;
        const cy = my0 + r * cell;
        const activeA = matA * (0.18 + 0.68 * val * (0.35 + 0.65 * rowLit));
        g.data([cx + gap * 0.5, cy + gap * 0.5, cell - gap, cell - gap], rowLit > 0.5 ? P.cyan : P.blue, activeA, rowLit > 0.8 ? 4 : 0);
      }
    }

    // Multiplication dot & input vector x (d x 1)
    g.tex(`\\cdot`, mx0 + gridW + 48, my0 + gridW * 0.5, 36, 'formula', {color: P.white, a: matA});
    const vx = mx0 + gridW + 90;
    drawBracket(g, vx - 12, my0 - 8, my0 + gridW + 8, 'left', {color: P.lightCyan, st: 2.4, a: matA});
    drawBracket(g, vx + cell + 12, my0 - 8, my0 + gridW + 8, 'right', {color: P.lightCyan, st: 2.4, a: matA});
    for (let r = 0; r < MATRIX_D; r++) {
      const rowLit = ease(clamp(matScan * (MATRIX_D + 1.5) - r));
      g.data([vx + 2, my0 + r * cell + 2, cell - 4, cell - 4], P.lightCyan, matA * (0.28 + 0.62 * rowLit));
    }

    // Equals & output vector y (d x 1)
    g.tex(`=`, vx + cell + 46, my0 + gridW * 0.5, 34, 'formula', {color: P.white, a: matA});
    const yx = vx + cell + 90;
    drawBracket(g, yx - 12, my0 - 8, my0 + gridW + 8, 'left', {color: P.gold, st: 2.4, a: matA});
    drawBracket(g, yx + cell + 12, my0 - 8, my0 + gridW + 8, 'right', {color: P.gold, st: 2.4, a: matA});
    for (let r = 0; r < MATRIX_D; r++) {
      const rowLit = ease(clamp(matScan * (MATRIX_D + 1.5) - r));
      g.data([yx + 2, my0 + r * cell + 2, cell - 4, cell - 4], P.gold, matA * (0.16 + 0.78 * rowLit), 6 * rowLit);
    }

    // Sparse English label under matrix (y = 810 << 890)
    safeText(g, 'd × d Matrix', mx0 + gridW * 0.5, 804, 24, 'anchor', {
      color: P.cyan,
      a: matA * 0.95,
      weight: 700,
    });
  }

  // --- Lower-Right Readout: d^2 Params = d^2 Ops -> O(# Params) ---
  const rx = 1405;
  if (tParams > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{d^2}\\text{ parameters}`, rx, 488, 34, 'formula', {
      color: P.white,
      a: tParams,
      glow: 8,
    });
  }
  if (tOps > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{d^2}\\text{ operations}`, rx, 558, 34, 'formula', {
      color: P.white,
      a: tOps,
      glow: 8,
    });
  }
  if (wFinal > 0.005) {
    g.line([1065, 622, 1745, 622], P.gold, 1.8, wFinal * 0.65, false, true);
    g.tex(`\\textcolor{${P.cyan}}{\\text{Forward}} \\;\\sim\\; \\textcolor{${P.green}}{\\text{Backward}} \\;=\\; \\textcolor{${P.gold}}{O(\\#\\text{Params})}`, rx, 690, 34, 'formula', {
      a: clamp(wFinal * 1.8),
      write: wFinal,
      glow: 10,
    });
    safeText(g, 'O(# Params)', rx, 766, 24, 'anchor', {
      color: P.gold,
      a: wFinal * 0.95,
      weight: 700,
    });
  }
}

// ===========================================================================
// s09 · second_order_meta_unrolling (2356f) — Double Backprop Through GD Step
// ===========================================================================
function secondOrderMetaUnrolling(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tGradC = on(b, 'gradCircuit', 48);
  const tFocus = on(b, 'focus', 44);
  const wStep = on(b, 'gradStep', 44);
  const tEval = on(b, 'evalUpdated', 48);
  const tCostN = on(b, 'costN', 44);
  const wDouble = on(b, 'doubleBP', 48);
  // Smooth golden double-backprop wave sweeps right->left over 1872..2045f (settled by 2045f!).
  const dblWave = ease(clamp((b.frame - 1872) / 172));
  const tApp1 = on(b, 'metaApps', 36);
  const tApp2 = on(b, 'lrTune', 36);
  const tApp3 = on(b, 'initLearn', 36);
  const tApp4 = on(b, 'ttt', 36);

  // --- Top Hero Equation ---
  if (wDouble > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\nabla_{\\theta}}\\,\\textcolor{${P.green}}{\\ell}\\Bigl(\\textcolor{${P.cyan}}{\\theta} - \\eta\\,\\textcolor{${P.coral}}{\\nabla \\ell(\\theta)}\\Bigr)`, 960, 108, 46, 'formula', {
      a: clamp(wDouble * 1.8),
      write: wDouble,
      glow: 12,
    });
  } else if (wStep > 0.005) {
    // Clean mutually exclusive phase handoff before doubleBP fires!
    const stepOut = 1 - ease(clamp((b.frame - 1810) / 36));
    if (stepOut > 0.005) {
      g.tex(`\\textcolor{${P.lightCyan}}{\\theta'} = \\textcolor{${P.cyan}}{\\theta} - \\eta\\,\\textcolor{${P.coral}}{\\nabla \\ell(\\theta)}`, 960, 110, 42, 'formula', {
        a: clamp(wStep * 1.8) * stepOut,
        write: wStep,
        glow: 8,
      });
    }
  }

  // Sparse top-left / top-right labels
  safeText(g, 'Double Backprop', 235, 110, 24, 'anchor', {
    color: P.gold,
    a: Math.max(intro * 0.4, wDouble),
    weight: 700,
  });

  // --- Main Unrolled Outer Computation Graph ---
  const thPt: Point = [195, 435];
  const gradBoxX = 430;
  const gradBoxY = 485;
  const gradBoxW = 315;
  const gradBoxH = 152;
  const updPt: Point = [1015, 435];
  const evalBoxX = 1265;
  const evalBoxY = 365;
  const evalBoxW = 240;
  const evalBoxH = 140;
  const outPt: Point = [1710, 435];

  const baseA = Math.max(intro * 0.72, tGradC);

  // Upper residual skip wire: theta -> update subtraction gate (-)
  drawWire(g, [thPt[0] + 38, thPt[1] - 12], [updPt[0] - 42, updPt[1] - 14], P.cyan, {
    st: 2.8,
    a: Math.max(baseA * 0.65, tFocus),
    bend: -185,
    glow: 8 * tFocus,
    main: true,
  });

  // Lower branch: theta -> Gradient Sub-Circuit nabla l(theta) -> scaled by eta -> update gate (-)
  drawWire(g, [thPt[0] + 34, thPt[1] + 18], [gradBoxX - 6, gradBoxY + gradBoxH * 0.5], P.cyan, {
    st: 2.6,
    a: baseA * 0.9,
    main: true,
  });

  // Gradient Sub-Circuit container (crisp luminous gradRect with mini internal DAG nodes)
  g.gradRect([gradBoxX, gradBoxY, gradBoxW, gradBoxH], P.blue, P.coral, {
    dir: 'x',
    line: P.coral,
    st: 2.2,
    a: baseA * 0.9,
    glow: 10 * Math.max(tGradC, dblWave),
    main: true,
  });
  g.tex(`\\nabla \\ell(\\theta)`, gradBoxX + gradBoxW * 0.5, gradBoxY + 56, 32, 'formula', {
    color: P.white,
    a: baseA,
  });
  g.tex(`\\text{size } O(N)`, gradBoxX + gradBoxW * 0.5, gradBoxY + 110, 22, 'formula', {
    color: P.lightCyan,
    a: baseA * 0.92,
  });

  // Wire from gradient sub-circuit to subtraction update gate (with -eta label)
  const stepA = Math.max(baseA * 0.5, wStep);
  drawWire(
    g,
    [gradBoxX + gradBoxW + 6, gradBoxY + gradBoxH * 0.5],
    [updPt[0] - 38, updPt[1] + 18],
    P.coral,
    {st: 2.8, a: stepA * 0.94, t: stepA, glow: 8 * wStep},
  );
  if (wStep > 0.15) {
    g.tex(`-\\eta`, 864, 490, 28, 'formula', {color: P.gold, a: ease((wStep - 0.15) / 0.45)});
  }

  // Subtraction Update Gate (-) producing theta'
  drawGateMedallion(g, updPt[0], updPt[1], 36, {
    latex: '-',
    color: P.gold,
    a: stepA,
    texSize: 34,
    glow: 10 * wStep,
    fillAlpha: 0.2,
    main: true,
  });
  if (wStep > 0.2) {
    g.tex(`\\theta'`, 1140, 396, 28, 'formula', {color: P.lightCyan, a: ease((wStep - 0.2) / 0.45)});
  }

  // Wire from theta' into second loss evaluation gate l(theta')
  const evalA = Math.max(baseA * 0.4, tEval);
  drawWire(g, [updPt[0] + 40, updPt[1]], [evalBoxX - 6, evalBoxY + evalBoxH * 0.5], P.lightCyan, {
    st: 2.8,
    a: evalA * 0.92,
    t: evalA,
  });

  g.gradRect([evalBoxX, evalBoxY, evalBoxW, evalBoxH], P.green, P.blue, {
    dir: 'x',
    line: P.green,
    st: 2.2,
    a: evalA * 0.92,
    glow: 10 * tEval,
    main: true,
  });
  g.tex(`\\ell(\\theta')`, evalBoxX + evalBoxW * 0.5, evalBoxY + 54, 34, 'formula', {
    color: P.white,
    a: evalA,
  });
  g.tex(`\\text{size } O(N)`, evalBoxX + evalBoxW * 0.5, evalBoxY + 106, 22, 'formula', {
    color: P.gold,
    a: evalA * 0.92,
  });

  // Output wire to scalar node
  drawWire(g, [evalBoxX + evalBoxW + 6, evalBoxY + evalBoxH * 0.5], [outPt[0] - 38, outPt[1]], P.gold, {
    st: 2.8,
    a: evalA * 0.92,
    t: evalA,
  });
  drawGateMedallion(g, outPt[0], outPt[1], 36, {
    latex: '\\mathbb{R}',
    color: P.gold,
    a: evalA,
    texSize: 28,
    glow: 12 * Math.max(tEval, dblWave),
    main: true,
    texColor: P.gold,
  });

  // Input theta medallion
  drawGateMedallion(g, thPt[0], thPt[1], 36, {
    latex: '\\theta',
    color: P.cyan,
    a: baseA,
    texSize: 32,
    glow: 12 * Math.max(tFocus, dblWave),
    main: true,
  });

  // --- Golden Double Backprop Wave Sweeping Right -> Left Through the Entire Unrolled Graph ---
  if (dblWave > 0.005) {
    const p0: Point = [outPt[0] - 8, outPt[1] - 46];
    const c1: Point = [1320, 194];
    const c2: Point = [620, 194];
    const p1: Point = [thPt[0] + 10, thPt[1] - 46];
    g.bezier(p0, c1, c2, p1, P.gold, {
      st: 4.2,
      a: clamp(dblWave * 1.5),
      t: dblWave,
      arrow: true,
      glow: 16,
      main: true,
    });
    // Glowing pulse head riding the arc during transit (settles cleanly at p1!)
    const tip = evalCubic(p0, c1, c2, p1, dblWave);
    drawGlowDot(g, tip[0], tip[1], 7.5, P.gold, {a: clamp(dblWave * 1.6), glow: 16});

    // Secondary lower backward pass routed cleanly underneath the nabla l(theta) sub-circuit!
    const lowW = ease(clamp((dblWave - 0.25) / 0.75));
    if (lowW > 0.005) {
      g.bezier(
        [updPt[0] - 18, updPt[1] + 44],
        [860, 706],
        [370, 706],
        [thPt[0] + 18, thPt[1] + 46],
        P.gold,
        {st: 3.0, a: lowW * 0.92, t: lowW, arrow: true, dashed: true, glow: 12},
      );
    }
  }

  // --- Total Complexity Brace ---
  if (tCostN > 0.005) {
    drawBraceH(g, 430, 1505, 712, P.lightCyan, tCostN * 0.85, 14, true);
    g.tex(`\\text{Total Unrolled Circuit: } \\textcolor{${P.gold}}{O(N)}`, 968, 756, 26, 'formula', {
      color: P.gloss,
      a: tCostN * 0.94,
    });
  }

  // --- Bottom Frameless Applications Row (y = 824 << 890) ---
  const apps: readonly [string, number, string, number][] = [
    ['Meta-Learning', 310, P.gold, tApp1],
    ['LR Tuning', 745, P.cyan, tApp2],
    ['Init Learning', 1175, P.green, tApp3],
    ['Test-Time Training', 1605, P.lightCyan, tApp4],
  ];
  for (const [label, ax, col, ta] of apps) {
    if (ta <= 0.005) continue;
    drawGlowDot(g, ax - 110, 824, 5.2, col, {a: ta, glow: 10});
    safeText(g, label, ax - 94, 824, 23, 'anchor', {
      color: col,
      a: ta * 0.96,
      align: 'left',
      weight: 700,
    });
  }
}

// ===========================================================================
// s10 · hessian_vector_product_trick (2268f) — 3D Curvature Slice + HVP Circuit
// ===========================================================================
function hessianVectorProductTrick(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tNoHess = on(b, 'noHess', 46);
  const tVecV = on(b, 'vecV', 48);
  const wDefG = on(b, 'defG', 48);
  const tCostGrad = on(b, 'costGrad', 42);
  const tFocus = on(b, 'focus', 42);
  const tCostNL = on(b, 'costNL', 44);
  const tApply = on(b, 'applyThm', 52);
  const wHvp = on(b, 'hvpEq', 48);
  const tNoN2 = on(b, 'noN2', 42);

  // Smooth one-way 3D yaw settle over 0..520f, then 100% locked (0 shimmer on reading windows!).
  const camSettle = ease(clamp(b.frame / 520));
  const cam = makeCam3D({
    yaw: mix(-0.88, -0.62, camSettle),
    pitch: 0.44,
    dist: 5.3,
    cx: 685,
    cy: 472,
    scale: 880,
    target: [0, 0, 0.56],
  });

  // --- Far-Left Contrast Silhouette: Impractical N x N Full Hessian Matrix ---
  const hMatA = Math.max(intro * 0.38, tNoHess);
  const hx0 = 78;
  const hy0 = 165;
  const hSize = 216;
  const hGrid = 9;
  const hStep = hSize / hGrid;
  for (let r = 0; r < hGrid; r++) {
    for (let c = 0; c < hGrid; c++) {
      const diag = r === c ? 0.55 : 0.16;
      g.data(
        [hx0 + c * hStep + 2, hy0 + r * hStep + 2, hStep - 4, hStep - 4],
        P.coral,
        hMatA * diag * mix(1, 0.6, tNoN2),
      );
    }
  }
  g.rect([hx0, hy0, hSize, hSize], P.coral, 1.8, hMatA * 0.72, true, true);
  // Crisp diagonal rejection slash across the N x N matrix
  if (tNoHess > 0.1) {
    g.line([hx0 - 8, hy0 + hSize + 8, hx0 + hSize + 8, hy0 - 8], P.coral, 3.0, tNoHess * 0.92, false, false, false, 10);
  }
  g.tex(`\\textcolor{${P.coral}}{O(N^2)}`, hx0 + hSize * 0.5, hy0 + hSize + 36, 28, 'formula', {
    a: hMatA * 0.95,
  });
  safeText(g, 'Impractical', hx0 + hSize * 0.5, hy0 + hSize + 74, 22, 'anchor', {
    color: P.coral,
    a: hMatA * 0.92,
    weight: 700,
  });

  // --- Center-Left 3D Mathematical Spectacle: Quadratic Curvature Bowl + Golden Directional Slice ---
  drawGrid3D(g, cam, {
    xRange: [-1.35, 1.35],
    yRange: [-1.35, 1.35],
    z: 0,
    stepX: 0.54,
    stepY: 0.54,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.36,
    borderAlpha: intro * 0.68,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.35, 1.35],
    yRange: [-1.35, 1.35],
    zRange: [0, 1.65],
    origin: [-1.35, -1.35, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.78,
    st: 1.8,
    main: true,
  });

  const ca = Math.cos(HVP_SLICE_ANGLE);
  const sa = Math.sin(HVP_SLICE_ANGLE);
  const sliceReveal = tVecV;

  const surfaces: Surface3DSpec[] = [
    {
      fn: (u, v): Vec3 => [u, v, quadraticBowl(u, v)],
      uRange: [-1.26, 1.26],
      vRange: [-1.26, 1.26],
      opts: {
        nu: 16,
        nv: 16,
        color: P.cyan,
        color2: P.blue,
        wireColor: P.lightCyan,
        wireSt: 0.65,
        a: intro * 0.42,
        shadeStrength: 0.5,
        zClip: [0.05, 1.65],
        yMaxScreen: 845,
        main: true,
      },
    },
  ];

  // Glowing golden vertical directional slice plane along vector v in R^l
  if (sliceReveal > 0.02) {
    const span = 1.28 * sliceReveal;
    surfaces.push({
      fn: (s, z): Vec3 => [s * ca, s * sa, z],
      uRange: [-span, span],
      vRange: [0.02, 1.52],
      opts: {
        nu: 12,
        nv: 8,
        color: P.gold,
        color2: P.orange,
        wireColor: P.gold,
        wireSt: 0.55,
        a: sliceReveal * 0.24,
        shadeStrength: 0.3,
        yMaxScreen: 845,
        main: true,
      },
    });
  }
  drawSurfaces3D(g, cam, surfaces);

  // Golden 1D parabolic curvature curve lying right on the slice intersection!
  if (sliceReveal > 0.05) {
    const curvePts = hvpSliceCurve(1.26 * sliceReveal, 48);
    drawCurve3D(g, cam, curvePts, P.gold, {st: 4.0, a: sliceReveal * 0.98, glow: 14, main: true});
    // Direction vector v on the z=0 base plane
    const o2 = cam.project([0, 0, 0.02]);
    const v2 = cam.project([1.15 * ca * sliceReveal, 1.15 * sa * sliceReveal, 0.02]);
    if (o2.visible && v2.visible && o2.y < 845 && v2.y < 845) {
      g.line([o2.x, o2.y, v2.x, v2.y], P.gold, 3.6, sliceReveal, true, false, false, 12);
      g.tex(`\\textcolor{${P.gold}}{v}`, v2.x + 18, v2.y + 4, 28, 'formula', {a: sliceReveal});
    }
  }

  // --- Right Stage (x = 1130..1850): Two-Stage Scalar Trick Circuit ---
  const rxCenter = 1485;

  // Top definition of scalar function g(x) = <nabla f(x), v>
  if (wDefG > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{g(x)} = \\bigl\\langle \\textcolor{${P.cyan}}{\\nabla f(x)},\\, \\textcolor{${P.gold}}{v} \\bigr\\rangle`, rxCenter, 128, 40, 'formula', {
      a: clamp(wDefG * 1.8),
      write: wDefG,
      glow: 10,
    });
  }

  // Two-stage cyan -> gold mini-circuit (y = 338)
  const cirA = Math.max(wDefG, tCostGrad, tFocus);
  if (cirA > 0.005) {
    const c1X = 1235;
    const c2X = 1485;
    const c3X = 1735;
    const cy = 345;

    // Stage 1: Gradient circuit nabla f(x)
    g.gradRect([c1X - 92, cy - 48, 184, 96], P.blue, P.cyan, {
      dir: 'x',
      line: P.cyan,
      st: 2.0,
      a: cirA * 0.88,
      glow: 10 * tCostGrad,
      main: true,
    });
    g.tex(`\\nabla f(x)`, c1X, cy - 6, 28, 'formula', {color: P.white, a: cirA});
    g.tex(`O(N)`, c1X, cy + 72, 24, 'formula', {color: P.cyan, a: Math.max(cirA * 0.65, tCostGrad)});

    // Wire 1 -> 2
    g.line([c1X + 94, cy, c2X - 48, cy], P.cyan, 2.8, cirA * 0.92, true);

    // Stage 2: Inner product gate <., v>
    drawGateMedallion(g, c2X, cy, 42, {
      latex: `\\langle\\cdot, v\\rangle`,
      color: P.gold,
      a: cirA,
      texSize: 22,
      glow: 12 * tFocus,
      fillAlpha: 0.18,
      main: true,
      texColor: P.gold,
    });
    g.tex(`O(\\ell)`, c2X, cy + 72, 24, 'formula', {color: P.gold, a: Math.max(cirA * 0.65, tFocus)});

    // Wire 2 -> 3
    g.line([c2X + 46, cy, c3X - 46, cy], P.gold, 2.8, cirA * 0.92, true);

    // Stage 3: Scalar output g(x) in R
    drawGateMedallion(g, c3X, cy, 42, {
      latex: 'g(x)',
      color: P.green,
      a: cirA,
      texSize: 26,
      glow: 12 * Math.max(tCostNL, tApply),
      fillAlpha: 0.2,
      main: true,
    });
    if (tCostNL > 0.05) {
      g.tex(`O(N+\\ell)`, c3X, cy + 72, 24, 'formula', {color: P.green, a: tCostNL * 0.96});
    }

    // Backward Theorem 7.4.1 sweep over g(x) circuit!
    if (tApply > 0.005) {
      g.bezier(
        [c3X - 10, cy - 48],
        [1590, 234],
        [1360, 234],
        [c1X + 10, cy - 52],
        P.green,
        {st: 3.4, a: clamp(tApply * 1.5), t: tApply, arrow: true, glow: 14, main: true},
      );
      safeText(g, 'Thm. 7.4.1', rxCenter, 206, 22, 'anchor', {
        color: P.green,
        a: tApply * 0.95,
        weight: 700,
      });
    }
  }

  // Bottom Final HVP Equation & Complexity Badge
  if (wHvp > 0.005) {
    g.line([1145, 535, 1825, 535], P.gold, 1.6, wHvp * 0.65, false, true);
    g.tex(`\\textcolor{${P.green}}{\\nabla g(x)} = \\textcolor{${P.coral}}{\\nabla^2 f(x)}\\,\\textcolor{${P.gold}}{v}`, rxCenter, 610, 44, 'formula', {
      a: clamp(wHvp * 1.8),
      write: wHvp,
      glow: 12,
    });
    g.tex(`\\text{Runtime: } \\textcolor{${P.cyan}}{O(N + \\ell)}`, rxCenter, 690, 32, 'formula', {
      color: P.gloss,
      a: wHvp * 0.96,
      glow: 8,
    });
    safeText(g, 'Hessian-Vector Product', rxCenter, 766, 25, 'anchor', {
      color: P.gold,
      a: wHvp * 0.96,
      weight: 700,
    });
  }
}

const scenes: Record<string, Draw> = {
  recap_loss_and_sgd: recapLossAndSgd,
  why_backprop_matters: whyBackpropMatters,
  differentiable_circuits_intro: differentiableCircuitsIntro,
  circuit_reuse_vs_formula: circuitReuseVsFormula,
  size_scalar_output_setup: sizeScalarOutputSetup,
  auto_diff_complexity_theorem: autoDiffComplexityTheorem,
  forward_and_backward_parity: forwardAndBackwardParity,
  parameters_as_circuit_inputs: parametersAsCircuitInputs,
  second_order_meta_unrolling: secondOrderMetaUnrolling,
  hessian_vector_product_trick: hessianVectorProductTrick,
};

export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
