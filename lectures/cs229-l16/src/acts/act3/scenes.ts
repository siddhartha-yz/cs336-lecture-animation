// CS229 Spring 2026 Lecture 16 · Act 3 (s21..s30)
// Sliding-Window Attention, Multi-Layer Receptive Cone, KV Eviction, QK-Norm & Plate #2
// True 3B1B v4 Gold Standard: 100% pure English canvas, zero CJK, locked 2D camera, zero clutter.
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  offAt,
  onAt,
} from '../../kit';
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  drawSurfaces3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {PAPER_INK} from '../../paper-texture';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

// Shared deterministic softmax helper for s27 & s28
function computeSoftmax(logits: readonly number[], scale: number): number[] {
  const scaled = logits.map(v => v * scale);
  const m = Math.max(...scaled);
  const exps = scaled.map(v => Math.exp(v - m));
  const sum = exps.reduce((acc, v) => acc + v, 0);
  return exps.map(v => v / sum);
}

// Smoothly format integer with commas (pure ASCII digits)
function fmtInt(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

// ============================================================================
// s21: Million-Token Quadratic Wall (frames=2698, stableFrames=[1240, 2293])
// 3D towering quadratic compute surface + lower-triangular matrix + live T->10^6 counter
// ============================================================================
function s21MillionTokenQuadraticWall(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const fullSeq = onAt(b, 480, 48);
  const quadRise = onAt(b, 740, 54);
  const climbT = onAt(b, 1284, 480); // 1284..1764: T climbs 10^3 -> 10^6
  const explodeT = onAt(b, 1690, 84); // 1690..1774: 1 Trillion highlight
  const windowCarve = onAt(b, 2390, 96); // 2390..2486: cyan sliding window slice

  // Left/Center-Left: 3D Quadratic Wall over Lower-Triangular T x T Matrix
  const camYaw = mix(-0.62, -0.48, climbT);
  const camPitch = mix(0.44, 0.34, climbT);
  const cam = makeCam3D({
    yaw: camYaw,
    pitch: camPitch,
    dist: 5.8,
    cx: 590,
    cy: 505,
    scale: 980,
    target: [0, 0, 0.55],
  });

  // Base 3D grid plane representing the T x T query-key domain
  drawGrid3D(g, cam, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    z: 0,
    stepX: 2.9 / 8,
    stepY: 2.9 / 8,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.28 * intro,
    borderAlpha: 0.72 * intro,
    st: 1.2,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [-1.45, 1.55],
    yRange: [-1.45, 1.55],
    zRange: [0, 1.85],
    origin: [-1.45, -1.45, 0],
    ticks: 4,
    color: P.gloss,
    a: 0.85 * intro,
    st: 2.0,
    main: true,
  });

  // Lower-triangular causal attention cells on z=0 plane (8x8 cells)
  const N = 8;
  const bandW = 2;
  const [outA, inA] = crossfade(windowCarve);
  for (let r = 0; r < N; r++) {
    for (let c = 0; c <= r; c++) {
      const inBand = r - c < bandW;
      const u0 = mix(-1.42, 1.42, c / N);
      const u1 = mix(-1.42, 1.42, (c + 0.9) / N);
      const v0 = mix(-1.42, 1.42, r / N);
      const v1 = mix(-1.42, 1.42, (r + 0.9) / N);
      const corners: Vec3[] = [
        [u0, v0, 0.01],
        [u1, v0, 0.01],
        [u1, v1, 0.01],
        [u0, v1, 0.01],
      ];
      const pts: Point[] = [];
      let ok = true;
      for (const p3 of corners) {
        const pr = cam.project(p3);
        if (!pr.visible || pr.y > 860) {
          ok = false;
          break;
        }
        pts.push([pr.x, pr.y]);
      }
      if (!ok) continue;
      const cellReveal = onAt(b, 260 + (r + c) * 14, 30);
      const baseA = intro * cellReveal;
      if (inBand) {
        const preColorA = baseA * mix(0.32, 0.48, fullSeq) * outA;
        const carvedA = baseA * 0.88 * inA;
        if (preColorA > 0.01) {
          g.poly(pts, {fill: P.blue, line: P.lightCyan, st: 1, a: preColorA, fillAlpha: 0.65, main: true});
        }
        if (carvedA > 0.01) {
          g.poly(pts, {fill: P.cyan, line: P.white, st: 1.4, a: carvedA, fillAlpha: 0.85, glow: 8, main: true});
        }
      } else {
        const outerA = baseA * mix(0.38, 0.56, climbT) * mix(1, 0.14, windowCarve);
        if (outerA > 0.01) {
          const [blueA, coralA] = crossfade(climbT);
          if (blueA * outerA > 0.01) {
            g.poly(pts, {fill: P.blue, line: P.blue, st: 0.8, a: blueA * outerA, fillAlpha: 0.5, main: true});
          }
          if (coralA * outerA > 0.01) {
            g.poly(pts, {fill: P.coral, line: P.orange, st: 0.9, a: coralA * outerA, fillAlpha: 0.62, main: true});
          }
        }
      }
    }
  }

  // Towering 3D Quadratic Wall Surface rising over the lower triangle as T^2 explodes
  const wallHeight = mix(0.28, 1.65, ease(0.35 * quadRise + 0.65 * climbT));
  const wallAlpha = intro * quadRise * mix(0.68, 0.14, windowCarve);
  if (wallAlpha > 0.01) {
    drawSurface3D(
      g,
      cam,
      (u, v) => {
        // u in [0, 1] is query progress, v in [0, 1] is fractional key <= u
        const q = u;
        const k = u * v;
        const x = mix(-1.42, 1.42, k);
        const y = mix(-1.42, 1.42, q);
        const z = wallHeight * q * q * (0.25 + 0.75 * (1 - 0.35 * v));
        return [x, y, z];
      },
      [0.04, 1],
      [0, 1],
      {
        nu: 18,
        nv: 14,
        color: P.coral,
        color2: P.orange,
        wireColor: P.gold,
        wireSt: 0.7,
        a: wallAlpha,
        shadeStrength: 0.45,
        zClip: [0, 1.75],
        yMaxScreen: 855,
        main: true,
      },
    );
  }

  // Crisp cyan diagonal ridge curve when sliding-window carves through the wall
  if (windowCarve > 0.01) {
    const diagPts: Vec3[] = [];
    for (let i = 0; i <= 20; i++) {
      const s = mix(-1.42, 1.42, i / 20);
      diagPts.push([s, s, 0.08]);
    }
    drawCurve3D(g, cam, diagPts, P.cyan, {st: 4.0, a: windowCarve * 0.95, glow: 14, main: true});
  }

  // 3D Axis labels (projected cleanly)
  const pKeys = cam.project([1.68, -1.45, 0]);
  const pQueries = cam.project([-1.45, 1.72, 0]);
  const pOps = cam.project([-1.45, -1.45, 1.98]);
  if (pKeys.visible) {
    g.text('Keys j', Math.min(1060, pKeys.x + 14), Math.min(845, pKeys.y), 22, 'anchor', {
      color: P.lightCyan,
      a: intro * 0.9,
      align: 'left',
    });
  }
  if (pQueries.visible) {
    g.text('Queries t', Math.max(90, pQueries.x - 14), Math.min(845, pQueries.y + 8), 22, 'anchor', {
      color: P.gold,
      a: intro * 0.9,
      align: 'right',
    });
  }
  if (pOps.visible) {
    g.tex('T^2', Math.max(90, pOps.x), Math.max(76, pOps.y - 16), 28, 'formula', {
      color: P.coral,
      a: intro * quadRise,
    });
  }

  // Right Telemetry & Scaling Column (x in [1145, 1835], y in [120, 815])
  const panelX = 1165;
  const panelW = 650;

  // Main complexity equation (writes 780..826, complete well before stableFrame 1240)
  g.tex(`\\mathcal{O}(\\textcolor{${P.coral}}{T^2})\\text{ dot products}`, panelX + panelW * 0.5, 155, 36, 'formula', {
    color: P.white,
    a: intro * onAt(b, 760, 24),
    write: onAt(b, 780, 46),
  });

  // Live Sequence Length T Scaling Ladder (10^3 -> 10^4 -> 10^5 -> 10^6)
  const barY = 290;
  const barH = 26;
  const logT = mix(3.0, 6.0, climbT); // 10^3 to 10^6
  const fracT = clamp((logT - 3.0) / 3.0);
  const tVal = Math.pow(10, logT);

  g.text('Context Length', panelX, barY - 38, 23, 'anchor', {
    color: P.gloss,
    a: intro * 0.9,
    align: 'left',
  });
  g.text(`T = ${fmtInt(tVal)}`, panelX + panelW, barY - 38, 28, 'number', {
    color: P.cyan,
    a: intro,
    align: 'right',
    weight: 700,
  });

  // Track & smooth glowing fill bar (main: true anchors right extent)
  g.rect([panelX, barY, panelW, barH], P.axis, 1.5, intro * 0.75, true);
  g.gradRect(
    [panelX + 2, barY + 2, Math.max(12, (panelW - 4) * mix(0.08, 1, fracT)), barH - 4],
    P.blue,
    P.cyan,
    {dir: 'x', line: P.lightCyan, st: 1, a: intro * 0.92, glow: 8, main: true},
  );

  // Tick marks along T scale
  const tickExps = [3, 4, 5, 6] as const;
  for (let ti = 0; ti < tickExps.length; ti++) {
    const u = ti / 3;
    const tx = panelX + panelW * u;
    g.line([tx, barY + barH, tx, barY + barH + 10], P.gloss, 1.5, intro * 0.8);
    g.tex(`10^${tickExps[ti]}`, tx, barY + barH + 34, 22, 'number', {
      color: fracT >= u - 0.02 ? P.white : P.axis,
      a: intro * 0.9,
    });
  }

  // Quadratic Pairwise Dot-Product Explosion Bar (T^2 -> 10^12)
  const pBarY = 470;
  const pBarH = 38;
  const logPairs = logT * 2; // 6.0 -> 12.0
  const fracPairs = clamp((logPairs - 6.0) / 6.0);

  g.text('Pairwise Dot Products', panelX, pBarY - 40, 23, 'anchor', {
    color: P.gloss,
    a: intro * quadRise,
    align: 'left',
  });
  g.rect([panelX, pBarY, panelW, pBarH], P.axis, 1.6, intro * quadRise * 0.85, true);
  g.gradRect(
    [panelX + 2, pBarY + 2, Math.max(16, (panelW - 4) * mix(0.06, 1, fracPairs)), pBarH - 4],
    P.orange,
    P.coral,
    {dir: 'x', line: P.gold, st: 1.2, a: intro * quadRise * 0.95, glow: 12 * explodeT, main: true},
  );

  // 1 Trillion readout (writes 1710..1756, well outside stableFrames 1240 & 2293)
  g.tex(`T^2 = \\textcolor{${P.coral}}{10^{12}}\\text{ Pairs}`, panelX + panelW * 0.5, 585, 42, 'formula', {
    color: P.white,
    a: intro * explodeT,
    write: onAt(b, 1710, 46),
    glow: 10 * explodeT,
  });
  g.text('1 Trillion / Head / Layer', panelX + panelW * 0.5, 646, 24, 'anchor', {
    color: P.gold,
    a: intro * onAt(b, 1840, 36),
  });

  // Closing transition cue: Sliding-Window restriction
  const swA = intro * onAt(b, 2460, 42);
  if (swA > 0.01) {
    g.line([panelX + 40, 706, panelX + panelW - 40, 706], P.cyan, 2, swA * 0.7);
    g.text('Sliding-Window Attention', panelX + panelW * 0.5, 756, 30, 'anchor', {
      color: P.cyan,
      a: swA,
      weight: 700,
    });
  }
}

// ============================================================================
// s22: Sliding-Window Local Mask (frames=2668, stableFrames=[1234, 2268])
// Lower-triangular T x T matrix + diagonal band w + gliding bracket + Eq. 17.35
// ============================================================================
function s22SlidingWindowLocalMask(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const wLabelA = onAt(b, 290, 42);
  const restrictT = onAt(b, 882, 72); // dim outside window w
  const maskShow = onAt(b, 2004, 48); // Eq. 17.35

  // Smooth continuous query cursor row in [0..N-1] (pure float, zero stepping)
  // Holds near row 8 initially, then glides q_T (11) -> q_{T-1} (10) -> q_{T-2} (9) -> slides forward to 11
  const N = 12;
  const W_BAND = 4;
  const p1 = onAt(b, 1380, 72); // move to q_T (row 11)
  const p2 = onAt(b, 1580, 96); // shift to q_{T-1} (row 10)
  const p3 = onAt(b, 1740, 120); // glide down to row 7 then smoothly up to row 11
  const p4 = onAt(b, 1870, 96);
  const activeRow = 8.0 + 3.0 * p1 - 1.0 * p2 - 2.2 * p3 + 3.2 * p4;
  const cursorA = onAt(b, 600, 42);

  // Left Zone: 12x12 Lower-Triangular Matrix (x in [140, 860], y in [140, 810])
  const mx = 165;
  const my = 155;
  const cell = 54;
  const gap = 4;
  const mSize = N * cell; // 648px -> mx..mx+648 = 165..813, my..my+648 = 155..803

  // Subtle matrix outer frame
  g.rect([mx - 8, my - 8, mSize + 16, mSize + 16], P.axis, 1.5, intro * 0.55, true);

  // Axis captions around matrix
  g.text('Keys j', mx + mSize * 0.5, my - 38, 23, 'anchor', {
    color: P.lightCyan,
    a: intro * 0.9,
  });
  g.text('Queries t', mx - 24, my + mSize * 0.5, 23, 'anchor', {
    color: P.gold,
    a: intro * 0.9,
    align: 'right',
  });

  // Paint lower-triangular cells with smooth distance-based cursor glow
  const [preA, postA] = crossfade(restrictT);
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const cx = mx + c * cell;
      const cy = my + r * cell;
      const cw = cell - gap;
      if (c > r) {
        // Strict upper-triangular future (causal mask)
        g.rect([cx, cy, cw, cw], P.axis, 0.8, intro * 0.14);
        continue;
      }
      const inWindow = r - c < W_BAND;
      // Continuous Gaussian-like row proximity for smooth floating-point highlight
      const rowDist = Math.abs(r - activeRow);
      const rowBoost = cursorA * Math.exp(-rowDist * rowDist * 1.6);

      if (inWindow) {
        const aBlue = intro * preA * (0.45 + 0.35 * rowBoost);
        const aCyan = intro * postA * (0.52 + 0.44 * rowBoost);
        if (aBlue > 0.01) {
          g.data([cx, cy, cw, cw], P.blue, aBlue, 0);
        }
        if (aCyan > 0.01) {
          g.gradRect([cx, cy, cw, cw], P.blue, P.cyan, {
            dir: 'x',
            line: rowBoost > 0.45 ? P.gold : P.lightCyan,
            st: 1.2,
            a: aCyan,
            glow: 10 * rowBoost,
            main: true,
          });
        }
        // Subtle "0" inside band when Eq. 17.35 arrives
        if (maskShow > 0.01 && (r === 11 || r === 8) && c === Math.max(0, r - 1)) {
          g.text('0', cx + cw * 0.5, cy + cw * 0.5, 20, 'number', {
            color: P.bg,
            a: maskShow * 0.88,
            weight: 700,
          });
        }
      } else {
        // Older history outside sliding window w: dims cleanly to dark slate
        const aOld = intro * mix(0.45, 0.08, restrictT);
        if (aOld > 0.01) {
          g.data([cx, cy, cw, cw], P.blue, aOld, 0);
        }
        if (restrictT > 0.1) {
          g.rect([cx, cy, cw, cw], P.coral, 0.8, intro * restrictT * 0.18);
        }
      }
    }
  }

  // Smooth floating-point active query window highlight box (NO Math.round!)
  if (cursorA > 0.01) {
    const winStart = Math.max(0, activeRow - W_BAND + 1);
    const winEnd = activeRow + 1;
    const bx = mx + winStart * cell - 3;
    const by = my + activeRow * cell - 3;
    const bw = (winEnd - winStart) * cell + 2;
    const bh = cell + 2;
    g.rect([bx, by, bw, bh], P.gold, 3.0, intro * cursorA * 0.96, true, false, 12);

    // Floating query pointer tag on left edge
    g.tex('q_t', mx - 38, by + bh * 0.5, 26, 'formula', {
      color: P.gold,
      a: intro * cursorA,
      align: 'right',
    });

    // Gliding top key-rail bracket above matrix
    const brY = my - 14;
    g.path(
      [
        [bx + 3, brY + 6],
        [bx + 3, brY - 4],
        [bx + bw - 3, brY - 4],
        [bx + bw - 3, brY + 6],
      ],
      P.cyan,
      2.6,
      intro * cursorA * restrictT,
      false,
      false,
      8,
    );
  }

  // Subtle diagonal "-infty" mark in the dimmed lower-left region once mask appears
  const infA = intro * onAt(b, 2490, 42);
  if (infA > 0.01) {
    g.tex('-\\infty', mx + 2.2 * cell, my + 9.2 * cell, 34, 'formula', {
      color: P.coral,
      a: infA * 0.85,
    });
  }

  // Right Zone (x in [940, 1845], y in [125, 815]): Enlarged Key Rail + Eq. 17.35
  const rx = 955;
  const rw = 875;
  const rcx = rx + rw * 0.5; // 1392.5

  // Top label + w = 1,000 parameter callout
  g.text('Sliding Window', rx + 10, 148, 28, 'anchor', {
    color: P.cyan,
    a: intro,
    align: 'left',
    weight: 700,
  });
  g.tex(`w = \\textcolor{${P.gold}}{1{,}000}`, rx + rw - 10, 148, 30, 'formula', {
    color: P.white,
    a: intro * wLabelA,
    align: 'right',
    write: onAt(b, 354, 42), // 354..396, well before stableFrame 1234
  });

  // Enlarged 1D Key Rail showing sliding [max(1, t-w+1), t] bracket (y in [245, 425])
  const railY = 305;
  const railH = 54;
  const slotW = rw / N;
  const winStartF = Math.max(0, activeRow - W_BAND + 1);

  for (let i = 0; i < N; i++) {
    const sx = rx + i * slotW + 3;
    const sw = slotW - 6;
    const isFuture = i > activeRow + 0.01;
    // Smooth window membership using soft transitions at edges
    const inRight = clamp(activeRow + 0.8 - i);
    const inLeft = clamp(i - winStartF + 0.8);
    const inWinSmooth = clamp(Math.min(inRight, inLeft));

    if (isFuture) {
      g.rect([sx, railY, sw, railH], P.axis, 1, intro * 0.18, true);
    } else {
      const dimA = intro * mix(0.14, 0.35, preA) * (1 - inWinSmooth * 0.7);
      if (dimA > 0.01) {
        g.data([sx, railY, sw, railH], P.blue, dimA);
      }
      if (inWinSmooth > 0.02) {
        g.gradRect([sx, railY, sw, railH], P.blue, P.cyan, {
          dir: 'y',
          line: P.lightCyan,
          st: 1.5,
          a: intro * inWinSmooth * mix(0.55, 0.94, restrictT),
          glow: 8 * inWinSmooth * restrictT,
          main: true,
        });
      }
    }
  }

  // Sliding bracket beneath 1D key rail
  const brX0 = rx + winStartF * slotW + 2;
  const brX1 = rx + (activeRow + 1) * slotW - 2;
  const brBot = railY + railH + 18;
  g.path(
    [
      [brX0, brBot - 8],
      [brX0, brBot + 4],
      [brX1, brBot + 4],
      [brX1, brBot - 8],
    ],
    P.gold,
    2.6,
    intro * restrictT,
    true,
    false,
    8,
  );
  g.tex('\\max(1,\\, t-w+1) \\le j \\le t', rcx, brBot + 44, 26, 'formula', {
    color: P.gold,
    a: intro * onAt(b, 1090, 36),
    write: onAt(b, 1100, 48), // 1100..1148 < 1234
  });

  // Bottom-Right: Single-call Equation 17.35 (writes 2040..2092 < stableFrame 2268)
  const eqA = intro * onAt(b, 2004, 32);
  g.line([rx + 40, 485, rx + rw - 40, 485], P.axis, 1.4, eqA * 0.6);
  g.text('Local Causal Mask · Eq. 17.35', rcx, 522, 23, 'anchor', {
    color: P.gloss,
    a: eqA * 0.92,
  });
  g.tex(`M_{t,j} = \\begin{cases} \\textcolor{${P.cyan}}{0} & \\max(1,\\, t-w+1) \\le j \\le t \\\\ \\textcolor{${P.coral}}{-\\infty} & \\text{otherwise} \\end{cases}`, rcx, 645, 31, 'formula', {
    color: P.white,
    a: eqA,
    write: onAt(b, 2040, 52), // 2040..2092, strictly finished before stableFrame 2268
    glow: 6 * onAt(b, 2360, 40),
  });
}

// ============================================================================
// s23: Window Receptive Field Question (QUESTION #2, frames=2060, holdFrames=180)
// stableFrames=[964, 1751] · CRITICAL: keep (880..1040, 770..885) spotless!
// ============================================================================
function s23WindowReceptiveFieldQuestion(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const blockOld = onAt(b, 620, 54);
  const stackReveal = onAt(b, 1150, 84);
  const askCue = onAt(b, 1660, 48);

  // L = 4 stacked horizontal token rails, y in [195, 690] (strictly <= 730, leaving bottom clear!)
  const layers = 4;
  const cols = 12;
  const wSize = 3;
  const leftX = 290;
  const rightX = 1740;
  const spanW = rightX - leftX;
  const colStep = spanW / (cols - 1);
  const layerYs = [670, 515, 360, 205]; // Layer 1 (bottom) -> Layer 4 (top)

  // Question prompt at top center (writes 1680..1722, strictly finished before stableFrame 1751!)
  g.tex(`\\text{Top Layer Reach} = \\textcolor{${P.gold}}{w}\\,?`, 960, 98, 38, 'question', {
    color: P.white,
    a: intro * askCue,
    write: onAt(b, 1680, 42),
    glow: 8 * askCue,
  });
  g.text('L Stacked Layers', 290, 98, 25, 'anchor', {
    color: P.lightCyan,
    a: intro * stackReveal,
    align: 'left',
  });
  g.text('True Lookback Horizon', 1740, 98, 25, 'anchor', {
    color: P.gold,
    a: intro * askCue,
    align: 'right',
  });

  // Vertical dashed boundary marking the single-layer window cutoff (col = cols - wSize = 9)
  const cutCol = cols - wSize; // 9 -> window is cols 9, 10, 11
  const wallX = leftX + (cutCol - 0.5) * colStep;
  g.line([wallX, 155, wallX, 725], P.coral, 2.4, intro * blockOld * 0.85, false, true, true, 8);

  // Zero-probability formula on the blocked side (writes 996..1038, between stableFrames 964 & 1751!)
  g.tex(`p_{t,j} = \\textcolor{${P.coral}}{0}`, 560, 156, 26, 'formula', {
    color: P.white,
    a: intro * onAt(b, 990, 32),
    write: onAt(b, 996, 42),
  });

  // Paint L = 4 layers
  for (let l = 0; l < layers; l++) {
    const isTop = l === layers - 1;
    // Top layer visible from start; lower layers stagger in at stackReveal
    const layerA = isTop ? intro : intro * onAt(b, 1160 + (layers - 2 - l) * 55, 48);
    if (layerA <= 0.01) continue;
    const ly = layerYs[l];

    // Horizontal backbone rail
    g.line([leftX - 24, ly, rightX + 24, ly], P.axis, 1.8, layerA * 0.55, false, true);

    // Layer label on left
    g.text(`Layer ${l + 1}`, leftX - 58, ly, 23, 'anchor', {
      color: isTop ? P.cyan : P.gloss,
      a: layerA * 0.92,
      align: 'right',
      weight: isTop ? 700 : 400,
    });

    // Subtle vertical residual connections between adjacent layers
    if (l < layers - 1) {
      const nextY = layerYs[l + 1];
      for (let c = 0; c < cols; c++) {
        const nx = leftX + c * colStep;
        const inTopWin = c >= cutCol;
        g.line(
          [nx, ly - 15, nx, nextY + 15],
          inTopWin ? P.blue : P.axis,
          1.3,
          layerA * (inTopWin ? 0.36 : 0.16),
        );
      }
    }

    // Token nodes along this layer
    for (let c = 0; c < cols; c++) {
      const nx = leftX + c * colStep;
      const inLocalWin = c >= cutCol;
      if (isTop) {
        if (c === cols - 1) {
          // Top rightmost query q_T
          drawGlowDot(g, nx, ly, 15, P.gold, {a: layerA, glow: 14, main: true});
          g.tex('q_T', nx + 38, ly, 28, 'formula', {color: P.gold, a: layerA, align: 'left'});
        } else if (inLocalWin) {
          drawGlowDot(g, nx, ly, 11, P.cyan, {a: layerA, glow: 10, main: true});
        } else {
          // Shrouded older tokens in dark shadow
          g.dot(nx, ly, 8.5, P.axis, layerA * mix(0.55, 0.24, blockOld), true);
        }
      } else {
        // Lower layers: tokens older than w sit dim & mysterious
        const nodeCol = inLocalWin ? P.lightCyan : P.axis;
        const nodeA = inLocalWin ? layerA * 0.65 : layerA * mix(0.45, 0.25, askCue);
        g.dot(nx, ly, inLocalWin ? 9.5 : 8, nodeCol, nodeA, true);
      }
    }
  }

  // Top layer direct causal arcs from q_T to its local w keys
  const qx = leftX + (cols - 1) * colStep;
  const qy = layerYs[layers - 1];
  for (let c = cutCol; c < cols - 1; c++) {
    const kx = leftX + c * colStep;
    const span = qx - kx;
    g.bezier(
      [kx, qy - 12],
      [kx + span * 0.3, qy - 54],
      [qx - span * 0.3, qy - 54],
      [qx, qy - 12],
      P.cyan,
      {st: 2.8, a: intro * 0.92, t: onAt(b, 260 + (cols - 1 - c) * 40, 38), glow: 10, main: true},
    );
  }

  // Bracket highlighting the single-layer w window at top right
  const winX0 = leftX + cutCol * colStep - 16;
  const winX1 = qx + 16;
  g.path(
    [
      [winX0, qy + 24],
      [winX0, qy + 36],
      [winX1, qy + 36],
      [winX1, qy + 24],
    ],
    P.cyan,
    2.4,
    intro * 0.9,
  );
  g.tex('w', (winX0 + winX1) * 0.5, qy + 60, 26, 'formula', {color: P.cyan, a: intro * 0.95});

  // Subtle dashed mystery arcs probing downward into shadowed Layer 1 during the question
  if (askCue > 0.01) {
    const probes = [
      [leftX + cutCol * colStep, layerYs[3], leftX + 6 * colStep, layerYs[2]],
      [leftX + 6 * colStep, layerYs[2], leftX + 3 * colStep, layerYs[1]],
      [leftX + 3 * colStep, layerYs[1], leftX + 0 * colStep, layerYs[0]],
    ] as const;
    for (let i = 0; i < probes.length; i++) {
      const [x0, y0, x1, y1] = probes[i];
      g.bezier(
        [x0, y0 + 12],
        [x0 - 40, mix(y0, y1, 0.5)],
        [x1 + 40, mix(y0, y1, 0.5)],
        [x1, y1 - 12],
        P.gold,
        {st: 2.2, a: intro * askCue * 0.55, dashed: true, t: onAt(b, 1740 + i * 35, 36)},
      );
    }
    // Bottom-left and bottom-right token anchors strictly away from center (880..1040, 770..885)
    g.text('Shadowed Early Tokens', leftX + 2.5 * colStep, 725, 22, 'anchor', {
      color: P.gloss,
      a: intro * askCue * 0.82,
    });
    g.text('Recent w Tokens', (winX0 + winX1) * 0.5, 725, 22, 'anchor', {
      color: P.cyan,
      a: intro * askCue * 0.9,
    });
  }
}

// ============================================================================
// s24: Multi-Layer 3D Receptive Cone (frames=2094, stableFrames=[976, 1780])
// 3D stacked Transformer layers with expanding gold receptive cone L x w
// ============================================================================
function s24MultilayerReceptiveCone(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const l4Cue = onAt(b, 336, 48); // Top layer direct w keys
  const l3Cue = onAt(b, 850, 56); // Cascade to Layer 3 (2w)
  const l2Cue = onAt(b, 1140, 56); // Cascade to Layer 2 (3w)
  const l1Cue = onAt(b, 1400, 64); // Full cone to Layer 1 (4w = L*w)
  const formulaCue = onAt(b, 1660, 42);

  // Subtle monotonic camera orbit during cone expansion (zero sinusoidal oscillation!)
  const orbitT = onAt(b, 350, 1300);
  const cam = makeCam3D({
    yaw: mix(-0.34, -0.22, orbitT),
    pitch: mix(0.28, 0.23, orbitT),
    dist: 5.2,
    cx: 980,
    cy: 495,
    scale: 1040,
    target: [0.0, 0, 1.0],
  });

  // L = 4 stacked 3D token-rail slabs (z = 0, 0.70, 1.40, 2.10)
  const L = 4;
  const cols = 12; // indices 0..11, q_t at col 11
  const wStep = 3; // each layer extends left by 2 additional tokens (span 3, 5, 7, 9 -> 1w..4w visual)
  const zVals = [0.0, 0.70, 1.40, 2.10];
  const xMin = -2.85;
  const xMax = 2.85;
  const colX = (c: number) => mix(xMin, xMax, c / (cols - 1));
  const layerCues = [l1Cue, l2Cue, l3Cue, l4Cue];
  // Active span [leftCol, 11] per layer (top=Layer 4 -> [9,11], L3 -> [6,11], L2 -> [3,11], L1 -> [0,11])
  const leftCols = [0, 3, 6, 9];

  // Painter-sorted translucent 3D receptive cone walls connecting Layer 4 -> Layer 1
  if (l3Cue > 0.01) {
    const coneDepth = l4Cue * 0.0 + l3Cue * 1 + l2Cue * 1 + l1Cue * 1; // 0..3 layers below top
    const maxDrop = clamp(coneDepth / 3);
    const zTop = zVals[3];
    const zBot = mix(zVals[3], zVals[0], maxDrop);
    const leftTopX = colX(leftCols[3]);
    const leftBotX = mix(colX(leftCols[3]), colX(leftCols[0]), maxDrop);
    const rightX3 = colX(cols - 1);

    drawSurfaces3D(g, cam, [
      // Front face of the expanding triangular cone
      {
        fn: (u, v) => {
          const z = mix(zTop, zBot, u);
          const xl = mix(leftTopX, leftBotX, u);
          const x = mix(xl, rightX3, v);
          return [x, -0.24, z];
        },
        uRange: [0, 1],
        vRange: [0, 1],
        opts: {
          nu: 12,
          nv: 10,
          color: P.gold,
          color2: P.cyan,
          wireColor: P.gold,
          wireSt: 0.6,
          a: intro * 0.24 * l3Cue,
          shadeStrength: 0.35,
          yMaxScreen: 855,
          main: true,
        },
      },
      // Left slanted boundary wall of the cone
      {
        fn: (u, v) => {
          const z = mix(zTop, zBot, u);
          const x = mix(leftTopX, leftBotX, u);
          const y = mix(-0.24, 0.24, v);
          return [x, y, z];
        },
        uRange: [0, 1],
        vRange: [0, 1],
        opts: {
          nu: 10,
          nv: 4,
          color: P.gold,
          wireColor: P.gold,
          wireSt: 0.9,
          a: intro * 0.34 * l3Cue,
          shadeStrength: 0.4,
          yMaxScreen: 855,
          main: true,
        },
      },
    ]);
  }

  // Paint each of the 4 horizontal 3D layer rails from bottom (l=0) to top (l=3)
  for (let l = 0; l < L; l++) {
    const z = zVals[l];
    const lc = leftCols[l];
    const activeCue = layerCues[l];

    // Subtle 3D shelf plane for each layer
    drawGrid3D(g, cam, {
      xRange: [xMin - 0.12, xMax + 0.12],
      yRange: [-0.26, 0.26],
      z,
      stepX: (xMax - xMin) / 11,
      stepY: 0.52,
      color: P.axis,
      borderColor: activeCue > 0.2 ? P.blue : P.axis,
      a: intro * 0.2,
      borderAlpha: intro * mix(0.32, 0.72, activeCue),
      st: 1.0,
      main: true,
    });

    // Illuminated active segment on this layer [lc..11]
    if (activeCue > 0.01) {
      const segPts: Vec3[] = [
        [colX(lc), 0, z + 0.02],
        [colX(cols - 1), 0, z + 0.02],
      ];
      drawCurve3D(g, cam, segPts, l === 3 ? P.cyan : P.gold, {
        st: 4.5,
        a: intro * activeCue * 0.9,
        glow: 10,
        main: true,
      });
    }

    // Token dots along this 3D rail
    for (let c = 0; c < cols; c++) {
      const pr = cam.project([colX(c), 0, z + 0.02]);
      if (!pr.visible || pr.y > 860) continue;
      const inCone = c >= lc;
      if (l === 3 && c === cols - 1) {
        drawGlowDot(g, pr.x, pr.y, 12, P.white, {a: intro, glow: 14, core: P.cyan, main: true});
        g.tex('q_t', pr.x, pr.y - 34, 28, 'formula', {color: P.cyan, a: intro, align: 'center'});
      } else if (inCone && activeCue > 0.02) {
        const col = l === 3 ? P.cyan : P.gold;
        drawGlowDot(g, pr.x, pr.y, 8.5, col, {a: intro * activeCue, glow: 8, main: true});
      } else {
        g.dot(pr.x, pr.y, 5.5, P.axis, intro * 0.42, true);
      }
    }

    // Cascade dependency rays from layer l+1 down to layer l
    if (l < L - 1 && activeCue > 0.01) {
      const upperLeft = leftCols[l + 1];
      const upperZ = zVals[l + 1];
      const rayPairs: [number, number][] = [
        [upperLeft, lc],
        [upperLeft, upperLeft],
        [cols - 1, cols - 1],
        [cols - 1, Math.max(lc, cols - wStep)],
      ];
      for (const [uc, dc] of rayPairs) {
        const pU = cam.project([colX(uc), 0, upperZ]);
        const pD = cam.project([colX(dc), 0, z]);
        if (pU.visible && pD.visible) {
          g.line(
            [pU.x, pU.y, mix(pU.x, pD.x, activeCue), mix(pU.y, pD.y, activeCue)],
            uc === upperLeft && dc === lc ? P.gold : P.lightCyan,
            uc === upperLeft && dc === lc ? 3.2 : 1.8,
            intro * activeCue * (uc === upperLeft && dc === lc ? 0.95 : 0.55),
            false,
            true,
            false,
            uc === upperLeft && dc === lc ? 10 : 0,
          );
        }
      }
    }

    // Right-side layer tag & cumulative reach (1w, 2w, 3w, 4w)
    const pRight = cam.project([xMax + 0.44, 0, z]);
    if (pRight.visible && pRight.x < 1820) {
      const reachMult = L - l; // top=1w, L3=2w, L2=3w, L1=4w
      g.tex(`${reachMult}w`, pRight.x + 18, pRight.y, 24, 'formula', {
        color: l === 3 ? P.cyan : P.gold,
        a: intro * activeCue * 0.95,
        align: 'left',
      });
    }
  }

  // Left-edge slant spine highlight along the cone boundary
  if (l1Cue > 0.01) {
    const spine: Vec3[] = [
      [colX(leftCols[3]), 0, zVals[3] + 0.03],
      [colX(leftCols[2]), 0, zVals[2] + 0.03],
      [colX(leftCols[1]), 0, zVals[1] + 0.03],
      [colX(leftCols[0]), 0, zVals[0] + 0.03],
    ];
    drawCurve3D(g, cam, spine, P.gold, {st: 3.6, a: intro * l1Cue, glow: 14, main: true});
  }

  // Base span bracket beneath Layer 1 showing L x w Tokens
  const pBaseL = cam.project([xMin, -0.35, 0]);
  const pBaseR = cam.project([xMax, -0.35, 0]);
  if (pBaseL.visible && pBaseR.visible && l1Cue > 0.01) {
    const by = Math.min(820, Math.max(pBaseL.y, pBaseR.y) + 26);
    g.path(
      [
        [pBaseL.x, by - 10],
        [pBaseL.x, by],
        [pBaseR.x, by],
        [pBaseR.x, by - 10],
      ],
      P.gold,
      2.8,
      intro * l1Cue,
      true,
      false,
      10,
    );
    g.tex(`\\textcolor{${P.gold}}{L \\times w}\\text{ Tokens}`, (pBaseL.x + pBaseR.x) * 0.5, by + 34, 28, 'formula', {
      color: P.white,
      a: intro * l1Cue,
    });
  }

  // Upper-Left Editorial Formula Anchor (x in [88, 620], y in [95, 290])
  g.text('Expanding Receptive Cone', 92, 102, 26, 'anchor', {
    color: P.lightCyan,
    a: intro * 0.95,
    align: 'left',
    weight: 700,
  });
  // Main equation writes 1680..1728, strictly finished before stableFrame 1780!
  g.tex(`\\text{Receptive Field} = \\textcolor{${P.gold}}{L} \\times \\textcolor{${P.cyan}}{w}`, 92, 166, 36, 'formula', {
    color: P.white,
    a: intro * formulaCue,
    align: 'left',
    write: onAt(b, 1680, 48),
    glow: 8 * formulaCue,
  });
  // Top layer reach note (writes 500..544, strictly finished before stableFrame 976!)
  g.tex(`\\text{Layer }L\\text{ direct}:\\; t-w+1 \\dots t`, 92, 238, 24, 'formula', {
    color: P.cyan,
    a: intro * onAt(b, 480, 32),
    align: 'left',
    write: onAt(b, 500, 44),
  });
}

// ============================================================================
// s25: Linear Compute & Rolling KV Eviction (frames=2209, stableFrames=[1030, 1878])
// Left: T^2 vs T*w analytic curves | Right: Ring-Buffer KV-Cache Eviction
// ============================================================================
function s25LinearComputeAndKvEviction(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const quadDraw = onAt(b, 380, 72);
  const linDraw = onAt(b, 740, 72);
  const numCue = onAt(b, 1280, 56);
  const memCue = onAt(b, 1524, 54);

  // LEFT ZONE: Analytic Compute Scaling Plot (x in [140, 880], y in [180, 760])
  const ax = createAxes2D({
    x0: 155,
    y0: 745,
    x1: 865,
    y1: 185,
    xRange: [0, 1],
    yRange: [0, 1],
  });

  g.text('Linear Compute', 155, 102, 27, 'anchor', {
    color: P.green,
    a: intro,
    align: 'left',
    weight: 700,
  });
  g.tex(`\\mathcal{O}(T\\,w)`, 865, 102, 30, 'formula', {
    color: P.green,
    a: intro * linDraw,
    align: 'right',
  });

  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [0.25, 0.5, 0.75, 1.0],
    yTicks: [0.25, 0.5, 0.75, 1.0],
    xFmt: v => (v === 1 ? '1M' : `${Math.round(v * 1000)}K`),
    yFmt: v => (v === 1 ? '10¹²' : ''),
    gridAlpha: 0.14,
    main: true,
  });

  g.tex('T', ax.x1 + 36, ax.y0 + 4, 26, 'formula', {color: P.gloss, a: intro});

  // Shaded savings polygon between T^2 and linear T*w
  if (linDraw > 0.05) {
    const polyPts: Point[] = [];
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const u = (i / steps) * linDraw;
      polyPts.push([ax.px(u), ax.py(u * u)]);
    }
    for (let i = steps; i >= 0; i--) {
      const u = (i / steps) * linDraw;
      polyPts.push([ax.px(u), ax.py(0.08 * u)]);
    }
    g.poly(polyPts, {
      fill: P.coral,
      fill2: P.green,
      a: intro * linDraw * 0.2,
      fillAlpha: 0.9,
      main: true,
    });
  }

  // Coral quadratic curve T^2
  drawCurve2D(g, ax, x => x * x, {
    color: P.coral,
    st: 4.0,
    a: intro * quadDraw,
    t: quadDraw,
    glow: 10,
    main: true,
  });

  // Green linear ray T * w (visually distinct flat slope representing 1000x savings)
  drawCurve2D(g, ax, x => 0.08 * x, {
    color: P.green,
    st: 4.2,
    a: intro * linDraw,
    t: linDraw,
    glow: 12,
    main: true,
  });

  // Curve equation annotations (writes finish cleanly outside stableFrames 1030 & 1878!)
  g.tex(`T^2 = 10^{12}`, ax.px(0.72), ax.py(0.84), 28, 'formula', {
    color: P.coral,
    a: intro * quadDraw,
    write: onAt(b, 690, 44), // 690..734 < 1030
  });
  g.tex(`T \\cdot w = 10^9`, ax.px(0.68), ax.py(0.24), 28, 'formula', {
    color: P.green,
    a: intro * linDraw,
    write: onAt(b, 840, 44), // 840..884 < 1030
  });
  g.tex(`w = 1{,}000 \\;\\Rightarrow\\; 1{,}000\\times\\text{ less}`, ax.px(0.5), ax.py(0.53), 24, 'formula', {
    color: P.gold,
    a: intro * numCue,
    write: onAt(b, 1340, 46), // 1340..1386 (between 1030 & 1878)
  });

  // Subtle vertical divider between Compute (Left) and Memory (Right)
  g.line([960, 120, 960, 810], P.axis, 1.4, intro * 0.35);

  // RIGHT ZONE: Rolling Active KV-Cache Ring Buffer + Linear Eviction Rail (x in [1015, 1840])
  const rcx = 1430;
  const rcy = 390;
  const ringR = 162;
  const W_SLOTS = 8;

  g.text('Rolling KV Eviction', 1020, 102, 27, 'anchor', {
    color: P.cyan,
    a: intro * mix(0.55, 1, memCue),
    align: 'left',
    weight: 700,
  });

  // Continuous token stream phase (smooth float, zero abrupt snaps)
  const streamSteps = Math.max(0, (b.frame - 1540) / 85); // advances smoothly ~7.8 tokens across 1540..2209
  const writeAngle = -Math.PI * 0.5 + (streamSteps / W_SLOTS) * Math.PI * 2;
  const ringVis = intro * mix(0.35, 1, memCue);

  // Ring-buffer outer & inner concentric tracks
  drawRing(g, rcx, rcy, ringR + 28, P.axis, {st: 1.5, a: ringVis * 0.55, glow: 0, main: true});
  drawRing(g, rcx, rcy, ringR - 28, P.axis, {st: 1.5, a: ringVis * 0.55, glow: 0, main: true});

  // 8 ring slots with continuous age-based glow (newest=bright cyan, oldest=fading coral)
  for (let i = 0; i < W_SLOTS; i++) {
    const a0 = -Math.PI * 0.5 + ((i - 0.42) / W_SLOTS) * Math.PI * 2;
    const a1 = -Math.PI * 0.5 + ((i + 0.42) / W_SLOTS) * Math.PI * 2;
    const rIn = ringR - 22;
    const rOut = ringR + 22;
    const pts: Point[] = [];
    const segs = 6;
    for (let s = 0; s <= segs; s++) {
      const th = mix(a0, a1, s / segs);
      pts.push([rcx + Math.cos(th) * rOut, rcy + Math.sin(th) * rOut]);
    }
    for (let s = segs; s >= 0; s--) {
      const th = mix(a0, a1, s / segs);
      pts.push([rcx + Math.cos(th) * rIn, rcy + Math.sin(th) * rIn]);
    }
    // Smooth cyclic age in [0, 1): 0 = just written, ~1 = about to be evicted
    const rawPos = ((streamSteps - i) % W_SLOTS + W_SLOTS) % W_SLOTS;
    const age = rawPos / W_SLOTS;
    const isFresh = clamp(1 - age * 1.4);
    const isEvicting = clamp((age - 0.78) / 0.22);

    g.poly(pts, {
      fill: P.cyan,
      fill2: P.blue,
      line: P.lightCyan,
      st: 1.4,
      a: ringVis * (0.28 + 0.62 * isFresh) * (1 - 0.6 * isEvicting),
      fillAlpha: 0.78,
      glow: 8 * isFresh,
      main: true,
    });
    if (isEvicting > 0.02) {
      g.poly(pts, {
        fill: P.coral,
        line: P.orange,
        st: 1.6,
        a: ringVis * isEvicting * 0.85,
        fillAlpha: 0.72,
        glow: 8 * isEvicting,
      });
    }
  }

  // Rotating write-head pointer needle
  const headX = rcx + Math.cos(writeAngle) * (ringR - 36);
  const headY = rcy + Math.sin(writeAngle) * (ringR - 36);
  g.line([rcx, rcy, headX, headY], P.gold, 3.0, ringVis * 0.95, true, false, false, 10);
  drawGlowDot(g, rcx, rcy, 8, P.gold, {a: ringVis, glow: 10});

  // Ring capacity label cleanly above ring (never crossed by rotating write-head pointer)
  g.tex(`w\\text{ ring slots}`, rcx, rcy - ringR - 50, 24, 'formula', {color: P.white, a: ringVis * 0.95});

  // Bottom-Right Linear GPU KV-Cache Window Rail showing incoming right & evicting left (y = 665..740)
  const kvX = 1130;
  const kvW = 600;
  const kvY = 668;
  const kvH = 56;
  const subW = kvW / 6;
  const fracShift = streamSteps - Math.floor(streamSteps); // smooth 0..1 continuous slide

  // Active GPU window frame
  g.rect([kvX - 6, kvY - 6, kvW + 12, kvH + 12], P.cyan, 2.2, ringVis * 0.9, true, false, 8);
  // Sliding slots inside & dissolving out left
  for (let s = -1; s <= 6; s++) {
    const sx = kvX + (s - fracShift) * subW + 4;
    const sw = subW - 8;
    // Left exit dissolve: s=-1..0 smoothly fades to 0 as it slides left of kvX
    const leftEdgeFade = clamp((sx - (kvX - subW * 1.15)) / (subW * 1.05));
    // Right enter fade: s=6 smoothly fades in from right of kvX+kvW
    const rightEdgeFade = clamp((kvX + kvW + subW * 0.85 - sx) / (subW * 0.95));
    const slotA = ringVis * leftEdgeFade * rightEdgeFade;
    if (slotA <= 0.02) continue;
    const isLeaving = clamp((kvX - sx) / (subW * 0.7));
    const [stayA, evictA] = crossfade(isLeaving);
    if (stayA * slotA > 0.02) {
      g.gradRect([sx, kvY + 4, sw, kvH - 8], P.blue, P.cyan, {
        dir: 'x',
        line: P.lightCyan,
        st: 1.2,
        a: stayA * slotA * 0.85,
        main: true,
      });
    }
    if (evictA * slotA > 0.02) {
      g.data([sx, kvY + 4, sw, kvH - 8], P.coral, evictA * slotA * 0.85, 6);
    }
  }

  g.text('Evict Oldest', kvX - 42, kvY - 28, 22, 'anchor', {
    color: P.coral,
    a: ringVis * memCue * 0.95,
    align: 'center',
  });
  g.text('New KV', kvX + kvW + 20, kvY + kvH * 0.5, 22, 'anchor', {
    color: P.cyan,
    a: ringVis * memCue * 0.95,
    align: 'left',
  });

  // Fixed KV Cache Complexity Equation (writes 1740..1784, strictly finished before stableFrame 1878!)
  g.tex(`\\text{Active KV} = \\mathcal{O}(\\textcolor{${P.cyan}}{w})`, rcx, 616, 30, 'formula', {
    color: P.white,
    a: intro * onAt(b, 1720, 32),
    write: onAt(b, 1740, 44),
  });
}

// ============================================================================
// s26: Long-Context Forgetting Limit (frames=2515, stableFrames=[1144, 2138])
// Wide sequence timeline T > Lw + razor-sharp cutoff wall + dark amnesia + hybrid bridge arc
// ============================================================================
function s26LongContextForgettingLimit(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const wallCue = onAt(b, 260, 48);
  const amnesiaCue = onAt(b, 600, 96);
  const exceedCue = onAt(b, 1220, 48);
  const hybridBridge = onAt(b, 1950, 84);

  // Wide Timeline Geometry (x in [105, 1815], y in [180, 770])
  const x0 = 110;
  const x1 = 1810;
  const totalToks = 20;
  const cutoffIdx = 8; // tokens 0..7 are beyond L*w; tokens 8..19 are inside receptive cone
  const stepX = (x1 - x0) / totalToks;
  const baseY = 700;
  const tokH = 54;
  const wallX = x0 + cutoffIdx * stepX; // x = 790
  const qx = x0 + (totalToks - 0.5) * stepX; // rightmost query q_T
  const topY = 270;

  // 4-layer receptive cone triangle over tokens [8..19]
  const conePts: Point[] = [
    [qx, topY],
    [wallX + 2, baseY - 6],
    [x1 - 2, baseY - 6],
  ];
  g.poly(conePts, {
    fill: P.cyan,
    fill2: P.blue,
    line: P.cyan,
    st: 2.2,
    a: intro * 0.28,
    fillAlpha: 0.9,
    main: true,
  });

  // Layer shelves inside the cone (4 horizontal bands)
  for (let l = 1; l <= 3; l++) {
    const f = l / 4;
    const ly = mix(topY, baseY - 6, f);
    const lx = mix(qx, wallX + 2, f);
    g.line([lx, ly, x1 - 4, ly], P.lightCyan, 1.5, intro * 0.45, false, false, true);
  }

  // Cone left boundary ray from q_T to wallX
  g.line([qx, topY, wallX + 2, baseY - 6], P.cyan, 3.2, intro * 0.95, false, true, false, 10);
  g.line([qx, topY, x1 - 4, baseY - 6], P.lightCyan, 2.2, intro * 0.75, false, true);

  // Query q_T anchor at cone apex
  drawGlowDot(g, qx, topY, 13, P.cyan, {a: intro, glow: 14, main: true});
  g.tex('q_T', qx - 42, topY - 8, 28, 'formula', {color: P.cyan, a: intro, align: 'right'});

  // Razor-sharp vertical coral Cutoff Wall at T - L*w
  const wallH = mix(0, 565, wallCue);
  if (wallH > 2) {
    g.line(
      [wallX, baseY + 62, wallX, baseY + 62 - wallH],
      P.coral,
      4.0,
      intro * wallCue * mix(1, 0.45, hybridBridge),
      false,
      true,
      false,
      14,
    );
    g.tex(`T - L\\,w`, wallX, baseY + 95, 26, 'formula', {
      color: P.coral,
      a: intro * wallCue,
    });
    g.text('Hard Horizon', wallX - 20, 560, 25, 'anchor', {
      color: P.coral,
      a: intro * wallCue,
      align: 'right',
      weight: 700,
    });
  }

  // Bottom Token Sequence Blocks (1 .. T)
  for (let i = 0; i < totalToks; i++) {
    const bx = x0 + i * stepX + 3;
    const bw = stepX - 6;
    const isEarly = i < cutoffIdx;
    if (isEarly) {
      // Early tokens fade into pitch-dark amnesia, then re-light in warm gold via hybrid bridge!
      const darkA = intro * mix(0.62, 0.13, amnesiaCue) * (1 - hybridBridge * 0.65);
      if (darkA > 0.01) {
        g.data([bx, baseY, bw, tokH], P.axis, darkA);
      }
      // Subtle gold re-illumination on opening tokens when hybrid bridge lands
      const bridgeHit = hybridBridge * (i < 4 ? 0.92 : 0.42);
      if (bridgeHit > 0.02) {
        g.gradRect([bx, baseY, bw, tokH], P.gold, P.orange, {
          dir: 'y',
          line: P.gold,
          st: 1.5,
          a: intro * bridgeHit,
          glow: 10 * (i < 3 ? 1 : 0.3),
          main: true,
        });
      }
    } else {
      g.gradRect([bx, baseY, bw, tokH], P.blue, P.cyan, {
        dir: 'y',
        line: P.lightCyan,
        st: 1.2,
        a: intro * 0.82,
        main: true,
      });
    }
  }

  // Opening vs Reachable brackets & labels
  const earlyCx = (x0 + wallX) * 0.5;
  const reachCx = (wallX + x1) * 0.5;

  // Amnesia zone label (fades out cleanly before golden hybrid bridge sweeps across)
  const preBridgeFade = offAt(b, 1910, 48);
  const amnesiaLabelA = intro * amnesiaCue * preBridgeFade;
  g.text('Zero Dependency', earlyCx, 495, 30, 'anchor', {
    color: P.coral,
    a: amnesiaLabelA,
    weight: 700,
  });
  g.text('Document Opening', earlyCx, baseY + 95, 22, 'anchor', {
    color: P.gloss,
    a: intro * 0.85,
  });

  // Span bracket for L x w reach
  g.path(
    [
      [wallX + 8, baseY + 66],
      [wallX + 8, baseY + 76],
      [x1 - 4, baseY + 76],
      [x1 - 4, baseY + 66],
    ],
    P.cyan,
    2.4,
    intro * 0.9,
  );
  g.tex(`L \\times w\\text{ Reach}`, reachCx, baseY + 104, 25, 'formula', {
    color: P.cyan,
    a: intro * 0.95,
  });

  // Condition equation T > L * w (writes 1250..1294, fades cleanly when hybrid bridge arrives)
  g.tex(`T > \\textcolor{${P.coral}}{L \\cdot w}`, earlyCx, 395, 38, 'formula', {
    color: P.white,
    a: intro * exceedCue * preBridgeFade,
    write: onAt(b, 1250, 44),
  });

  // Hybrid Full-Attention Bridge Arc vaulting over the coral wall (1950..2034 < stableFrame 2138!)
  if (hybridBridge > 0.01) {
    const targetX = x0 + 1.5 * stepX;
    g.bezier(
      [qx, topY - 10],
      [qx - 260, 75],
      [targetX + 260, 75],
      [targetX, baseY - 10],
      P.gold,
      {st: 4.0, a: intro * hybridBridge, t: hybridBridge, arrow: true, dashed: true, glow: 14, main: true},
    );
    // Secondary sparse arc to token 3
    g.bezier(
      [qx, topY - 10],
      [qx - 200, 125],
      [x0 + 3.5 * stepX + 180, 125],
      [x0 + 3.5 * stepX, baseY - 10],
      P.gold,
      {st: 2.2, a: intro * hybridBridge * 0.55, t: hybridBridge, arrow: true, dashed: true, glow: 6},
    );
    g.text('Hybrid Full-Attention Layer', 960, 118, 28, 'anchor', {
      color: P.gold,
      a: intro * onAt(b, 2040, 42),
      weight: 700,
    });
  }
}

// ============================================================================
// s27: Logit Drift & Softmax Saturation (frames=2393, stableFrames=[1114, 2034])
// Left: Growing Q/K vector norms vs unit circle | Right: Softmax needle & vanishing gradient
// ============================================================================
function s27LogitDriftAndSoftmaxSaturation(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const scaleCue = onAt(b, 640, 48);
  const driftT = onAt(b, 1190, 720); // smooth training progression 1190..1910
  const blowupCue = onAt(b, 1740, 64);
  const satCue = onAt(b, 2080, 56);

  // LEFT ZONE: Q / K Vector Norm Space (center = (485, 460))
  const cx = 485;
  const cy = 460;
  const unitR = 115;

  g.text('Growing Q/K Norms', 110, 102, 27, 'anchor', {
    color: P.cyan,
    a: intro,
    align: 'left',
    weight: 700,
  });
  // Scaling constant equation (writes 680..724 < stableFrame 1114)
  g.tex(`c = \\sqrt{d_h}`, 840, 102, 30, 'formula', {
    color: P.gold,
    a: intro * scaleCue,
    align: 'right',
    write: onAt(b, 680, 44),
  });

  // Coordinate crosshair axes
  g.line([cx - 285, cy, cx + 285, cy], P.axis, 1.4, intro * 0.45, false, true);
  g.line([cx, cy - 265, cx, cy + 265], P.axis, 1.4, intro * 0.45, false, true);

  // Dashed reference unit-scale circle (where coords ~ +-1)
  const circlePts: Point[] = [];
  for (let i = 0; i <= 48; i++) {
    const th = (i / 48) * Math.PI * 2;
    circlePts.push([cx + Math.cos(th) * unitR, cy + Math.sin(th) * unitR]);
  }
  g.path(circlePts, P.gloss, 2.0, intro * 0.72, true, true);
  g.tex('\\pm 1\\text{ scale}', cx + unitR + 18, cy + 22, 22, 'formula', {
    color: P.gloss,
    a: intro * scaleCue * 0.88,
    align: 'left',
  });

  // Expanding outer drift ring
  const vecLen = mix(unitR * 0.96, 255, driftT);
  if (driftT > 0.05) {
    drawRing(g, cx, cy, vecLen, P.coral, {
      st: 1.8,
      a: intro * driftT * 0.45,
      glow: 8 * blowupCue,
      main: true,
    });
  }

  // Twin vector arrows q_t (cyan) and k_j (gold) elongating beyond unit circle
  const angQ = -0.92;
  const angK = -0.44;
  const qx = cx + Math.cos(angQ) * vecLen;
  const qy = cy + Math.sin(angQ) * vecLen;
  const kx = cx + Math.cos(angK) * vecLen * 1.04;
  const ky = cy + Math.sin(angK) * vecLen * 1.04;

  g.line([cx, cy, qx, qy], P.cyan, 4.0, intro, true, true, false, 10 * driftT);
  g.line([cx, cy, kx, ky], P.gold, 4.0, intro, true, true, false, 10 * driftT);
  drawGlowDot(g, cx, cy, 6, P.white, {a: intro});

  // Vector labels smoothly tracking their tips
  g.tex('q_t', qx - 16, qy - 26, 28, 'formula', {color: P.cyan, a: intro});
  g.tex('k_j', kx + 26, ky - 12, 28, 'formula', {color: P.gold, a: intro});

  // Live norm multiplier readout
  const normMult = mix(1.0, 4.6, driftT);
  g.text(`Norm x${normMult.toFixed(1)}`, cx - 260, cy - 220, 24, 'number', {
    color: driftT > 0.5 ? P.coral : P.gloss,
    a: intro * onAt(b, 1180, 36),
    align: 'left',
    weight: 700,
  });

  // Smooth Training Progress Gauge at bottom-left (NO banned "Step \d+" string — use "Training Iter"!)
  const gX = 140;
  const gY = 785;
  const gW = 690;
  g.line([gX, gY, gX + gW, gY], P.axis, 3, intro * 0.7, false, true);
  g.line([gX, gY, gX + gW * driftT, gY], P.coral, 4, intro * Math.max(0.01, driftT), false, false, false, 8);
  drawGlowDot(g, gX + gW * driftT, gY, 7.5, P.gold, {a: intro, glow: 8});
  const iterK = Math.round(driftT * 100);
  g.text(`Training: ${iterK}K iters`, gX, gY - 26, 22, 'number', {
    color: P.gloss,
    a: intro * 0.9,
    align: 'left',
  });

  // Divider
  g.line([940, 120, 940, 815], P.axis, 1.4, intro * 0.32);

  // RIGHT ZONE: Softmax Distribution Collapse & Vanishing Gradient (x in [1000, 1835])
  const rx0 = 1015;
  const rx1 = 1815;
  const rcx = (rx0 + rx1) * 0.5; // 1415

  g.text('Softmax Saturation', rx0, 102, 27, 'anchor', {
    color: P.coral,
    a: intro * mix(0.4, 1, blowupCue),
    align: 'left',
    weight: 700,
  });
  // Logit equation (writes 1810..1856, strictly finished before stableFrame 2034!)
  g.tex(`z_{t,j} = \\frac{\\textcolor{${P.cyan}}{q_t}\\,\\textcolor{${P.gold}}{k_j}^{\\top}}{\\sqrt{d_h}}`, rx1, 126, 30, 'formula', {
    color: P.white,
    a: intro * onAt(b, 1790, 32),
    align: 'right',
    write: onAt(b, 1810, 46),
  });

  // Live 8-bar Softmax Probability Histogram (y in [240, 560])
  const baseLogits = [-0.6, 0.15, -0.35, 1.15, 0.35, -0.2, 0.05, -0.5];
  const logitScale = mix(1.0, 13.5, ease(driftT));
  const probs = computeSoftmax(baseLogits, logitScale);

  const histX = 1040;
  const histW = 740;
  const histBaseY = 555;
  const histMaxH = 290;
  const barStep = histW / probs.length;
  const [healthyA, spikeA] = crossfade(ease(clamp((driftT - 0.35) / 0.55)));

  g.line([histX - 10, histBaseY, histX + histW + 10, histBaseY], P.gloss, 2.0, intro * 0.85, false, true);

  for (let i = 0; i < probs.length; i++) {
    const p = probs[i];
    const bh = Math.max(4, p * histMaxH);
    const bx = histX + i * barStep + 14;
    const bw = barStep - 28;
    const isPeak = i === 3;
    if (healthyA > 0.01) {
      g.gradRect([bx, histBaseY - bh, bw, bh], P.blue, P.cyan, {
        dir: 'y',
        line: P.lightCyan,
        st: 1.2,
        a: intro * healthyA * 0.9,
        main: true,
      });
    }
    if (spikeA > 0.01) {
      g.gradRect([bx, histBaseY - bh, bw, bh], P.orange, P.coral, {
        dir: 'y',
        line: isPeak ? P.gold : P.coral,
        st: isPeak ? 2.0 : 1.0,
        a: intro * spikeA * (isPeak ? 0.98 : 0.45),
        glow: isPeak ? 16 * spikeA : 0,
        main: true,
      });
    }
    // Live probability value above peak bar and one neighbor
    if (isPeak) {
      g.text(p.toFixed(3), bx + bw * 0.5, histBaseY - bh - 24, 24, 'number', {
        color: spikeA > 0.5 ? P.coral : P.cyan,
        a: intro,
        weight: 700,
      });
    } else if (i === 4) {
      g.text(p.toFixed(3), bx + bw * 0.5, histBaseY - bh - 22, 20, 'number', {
        color: P.gloss,
        a: intro * 0.8,
      });
    }
  }

  // Bottom-Right: Gradient Magnitude Bar collapsing toward 0
  const gradY = 665;
  const gradW = 660;
  const gradX = rcx - gradW * 0.5;
  const pMax = probs[3];
  // Softmax Jacobian self-derivative p*(1-p), normalized to max 0.25
  const gradMag = clamp((pMax * (1 - pMax)) / 0.25);

  g.text('Gradient Norm', gradX, gradY - 30, 23, 'anchor', {
    color: P.gloss,
    a: intro * 0.92,
    align: 'left',
  });
  g.tex(`\\nabla_z \\to 0`, gradX + gradW, gradY - 30, 26, 'formula', {
    color: P.coral,
    a: intro * satCue,
    align: 'right',
  });

  g.rect([gradX, gradY, gradW, 30], P.axis, 1.5, intro * 0.75, true);
  if (healthyA > 0.01) {
    g.gradRect([gradX + 2, gradY + 2, Math.max(8, (gradW - 4) * gradMag), 26], P.green, P.cyan, {
      dir: 'x',
      line: P.green,
      st: 1,
      a: intro * healthyA * 0.92,
      main: true,
    });
  }
  if (spikeA > 0.01) {
    g.gradRect([gradX + 2, gradY + 2, Math.max(6, (gradW - 4) * gradMag), 26], P.orange, P.coral, {
      dir: 'x',
      line: P.coral,
      st: 1,
      a: intro * spikeA * 0.95,
      glow: 8 * satCue,
      main: true,
    });
  }
  g.text('Unstable Training', rcx, 756, 25, 'anchor', {
    color: P.coral,
    a: intro * onAt(b, 2240, 42),
    weight: 700,
  });
}

// ============================================================================
// s28: QK-Norm & RMSNorm Stability (frames=2641, stableFrames=[1234, 2245])
// Left: 3D Unit Hypersphere pulling drifted q_t, k_j back | Right: Eq. 7.51 + QK-Norm + Softmax Recovery
// ============================================================================
function s28QknormRmsnormStability(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const snapNorm = onAt(b, 790, 96); // pull drifted q_t, k_j onto hypersphere
  const gammaScale = onAt(b, 1320, 64); // learnable gamma scaling
  const cosineCue = onAt(b, 1920, 60);
  const recoverT = onAt(b, 1860, 140); // softmax relaxes back to healthy green/cyan
  const modelCue = onAt(b, 2440, 48);

  // LEFT ZONE: 3D QK-Norm Unit Hypersphere (cx = 475, cy = 465)
  const cam = makeCam3D({
    yaw: mix(-0.55, -0.36, onAt(b, 500, 1400)),
    pitch: 0.34,
    dist: 5.4,
    cx: 480,
    cy: 475,
    scale: 940,
    target: [0, 0, 0],
  });

  g.text('QK-Norm (RMSNorm)', 95, 102, 27, 'anchor', {
    color: P.cyan,
    a: intro,
    align: 'left',
    weight: 700,
  });
  g.text('Henry et al., 2020', 865, 102, 22, 'anchor', {
    color: P.gloss,
    a: intro * onAt(b, 350, 42),
    align: 'right',
  });

  // Controlled hypersphere radius (monotonically scaled slightly by learnable gamma)
  const R = mix(1.0, 1.14, gammaScale);

  // Translucent 3D hypersphere surface shell
  drawSurface3D(
    g,
    cam,
    (u, v) => {
      const phi = mix(-Math.PI * 0.48, Math.PI * 0.48, u);
      const th = mix(0, Math.PI * 2, v);
      return [R * Math.cos(phi) * Math.cos(th), R * Math.cos(phi) * Math.sin(th), R * Math.sin(phi)];
    },
    [0, 1],
    [0, 1],
    {
      nu: 14,
      nv: 20,
      color: P.blue,
      color2: P.cyan,
      wireColor: P.lightCyan,
      wireSt: 0.55,
      a: intro * mix(0.16, 0.28, snapNorm),
      shadeStrength: 0.5,
      yMaxScreen: 850,
      main: true,
    },
  );

  // Crisp 3D Equator & Meridian Rings
  const ringSegs = 44;
  const eqPts: Vec3[] = [];
  const merPts: Vec3[] = [];
  for (let i = 0; i <= ringSegs; i++) {
    const th = (i / ringSegs) * Math.PI * 2;
    eqPts.push([R * Math.cos(th), R * Math.sin(th), 0]);
    merPts.push([R * Math.cos(th), 0, R * Math.sin(th)]);
  }
  drawCurve3D(g, cam, eqPts, P.green, {st: 2.2, a: intro * mix(0.4, 0.92, snapNorm), glow: 8 * snapNorm, main: true});
  drawCurve3D(g, cam, merPts, P.lightCyan, {st: 1.6, a: intro * 0.52, dashed: true});

  // 3D Vector directions (well-separated ~75 deg apart on screen for dramatic cosine arc!)
  const dirQ: Vec3 = [-0.52, -0.42, 0.744];
  const dirK: Vec3 = [0.84, 0.08, 0.537];
  const lenQ = mix(1.92, R, snapNorm);
  const lenK = mix(1.98, R, snapNorm);

  const pO = cam.project([0, 0, 0]);
  const pQ = cam.project([dirQ[0] * lenQ, dirQ[1] * lenQ, dirQ[2] * lenQ]);
  const pK = cam.project([dirK[0] * lenK, dirK[1] * lenK, dirK[2] * lenK]);
  const pQOld = cam.project([dirQ[0] * 1.92, dirQ[1] * 1.92, dirQ[2] * 1.92]);
  const pKOld = cam.project([dirK[0] * 1.98, dirK[1] * 1.98, dirK[2] * 1.98]);

  // Dashed radial contraction trails showing RMSNorm pulling drifted tips onto sphere
  if (snapNorm > 0.05 && pQ.visible && pQOld.visible && pK.visible && pKOld.visible) {
    g.line([pQOld.x, pQOld.y, pQ.x, pQ.y], P.coral, 2.2, intro * snapNorm * 0.58, false, false, true);
    g.line([pKOld.x, pKOld.y, pK.x, pK.y], P.coral, 2.2, intro * snapNorm * 0.58, false, false, true);
  }

  // Normalized / drifting vectors q_t and k_j
  if (pO.visible && pQ.visible && pK.visible) {
    g.line([pO.x, pO.y, pQ.x, pQ.y], P.cyan, 4.2, intro, true, true, false, 12);
    g.line([pO.x, pO.y, pK.x, pK.y], P.gold, 4.2, intro, true, true, false, 12);
    drawGlowDot(g, pO.x, pO.y, 6, P.white, {a: intro});
    drawGlowDot(g, pQ.x, pQ.y, 8.5, P.cyan, {a: intro * snapNorm, glow: 12});
    drawGlowDot(g, pK.x, pK.y, 8.5, P.gold, {a: intro * snapNorm, glow: 12});

    g.tex('q_t', pQ.x - 30, pQ.y - 24, 28, 'formula', {color: P.cyan, a: intro});
    g.tex('k_j', pK.x + 30, pK.y - 14, 28, 'formula', {color: P.gold, a: intro});
  }

  // Geodesic cosine-angle arc connecting normalized q_t and k_j on the sphere surface
  if (cosineCue > 0.01) {
    const arcPts: Vec3[] = [];
    for (let i = 0; i <= 18; i++) {
      const f = (i / 18) * cosineCue;
      const vx = mix(dirQ[0], dirK[0], f);
      const vy = mix(dirQ[1], dirK[1], f);
      const vz = mix(dirQ[2], dirK[2], f);
      const inv = (R * 1.03) / Math.hypot(vx, vy, vz);
      arcPts.push([vx * inv, vy * inv, vz * inv]);
    }
    drawCurve3D(g, cam, arcPts, P.green, {st: 3.8, a: intro * cosineCue, glow: 12, main: true});
  }

  g.text('Scaled Cosine Similarity', 480, 795, 25, 'anchor', {
    color: P.green,
    a: intro * cosineCue,
    weight: 700,
  });

  // Divider
  g.line([925, 115, 925, 815], P.axis, 1.4, intro * 0.32);

  // RIGHT ZONE: Eq. 7.51 RMSNorm + QK-Norm Logit + Softmax Relaxation (x in [965, 1850])
  const rcx = 1410;

  // Equation 7.51: RMSNorm (writes 990..1038, strictly finished before stableFrame 1234!)
  g.text('Eq. 7.51 · RMSNorm', 975, 118, 22, 'anchor', {
    color: P.gloss,
    a: intro * onAt(b, 930, 32),
    align: 'left',
  });
  g.tex(`\\mathrm{RMSNorm}(z) = \\textcolor{${P.gold}}{\\gamma} \\cdot \\frac{z}{\\sqrt{\\frac{1}{m}\\sum_{i=1}^{m} z_i^2}}`, rcx, 208, 33, 'formula', {
    color: P.white,
    a: intro * onAt(b, 960, 32),
    write: onAt(b, 990, 48),
    glow: 6 * gammaScale,
  });

  // QK-Norm Attention Logit Equation (writes 1590..1638, strictly finished before stableFrame 2245!)
  g.line([1010, 305, 1810, 305], P.axis, 1.2, intro * onAt(b, 1540, 36) * 0.55);
  g.tex(`\\frac{\\mathrm{RMSNorm}(\\textcolor{${P.cyan}}{q_t})\\,\\mathrm{RMSNorm}(\\textcolor{${P.gold}}{k_j})^{\\top}}{c}`, rcx, 392, 33, 'formula', {
    color: P.white,
    a: intro * onAt(b, 1560, 32),
    write: onAt(b, 1590, 48),
    glow: 8 * cosineCue,
  });

  // Live Softmax Recovery Histogram (relaxes from coral needle -> crisp trainable green/cyan)
  const baseLogits = [-0.6, 0.15, -0.35, 1.15, 0.35, -0.2, 0.05, -0.5];
  const scaleNow = mix(12.0, 2.1, recoverT);
  const probs = computeSoftmax(baseLogits, scaleNow);
  const [satA, healA] = crossfade(recoverT);

  const histX = 1045;
  const histW = 730;
  const histBaseY = 735;
  const histMaxH = 220;
  const barStep = histW / probs.length;

  g.line([histX - 10, histBaseY, histX + histW + 10, histBaseY], P.gloss, 2.0, intro * 0.85, false, true);

  for (let i = 0; i < probs.length; i++) {
    const p = probs[i];
    const bh = Math.max(4, p * histMaxH);
    const bx = histX + i * barStep + 14;
    const bw = barStep - 28;
    if (satA > 0.01) {
      g.gradRect([bx, histBaseY - bh, bw, bh], P.orange, P.coral, {
        dir: 'y',
        line: P.coral,
        st: 1.2,
        a: intro * satA * 0.9,
        main: true,
      });
    }
    if (healA > 0.01) {
      g.gradRect([bx, histBaseY - bh, bw, bh], P.green, P.cyan, {
        dir: 'y',
        line: P.lightCyan,
        st: 1.4,
        a: intro * healA * 0.94,
        glow: i === 3 ? 10 * healA : 0,
        main: true,
      });
    }
  }

  g.text('Healthy Trainable Softmax', histX, 502, 22, 'anchor', {
    color: P.green,
    a: intro * healA,
    align: 'left',
    weight: 700,
  });

  // Modern open-weight adoption tag
  g.text('Qwen 3 · OLMo 2', rcx, 792, 26, 'anchor', {
    color: P.lightCyan,
    a: intro * modelCue,
    weight: 700,
  });
}

// ============================================================================
// s29: Attention Variants Archival Plate #2 (frames=2829, stableFrames=[1312, 2405])
// 300gsm Archival Cotton Paper (g.paper + PAPER_INK + g.watercolor + g.booktabsRule)
// 100% PURE ENGLISH — ZERO CJK!
// ============================================================================
function s29AttentionVariantsPlate(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const band1 = onAt(b, 558, 54);
  const band2 = onAt(b, 1542, 54);
  const band3 = onAt(b, 2442, 48); // starts cleanly AFTER stableFrame 2405!

  // 1) Archival 300gsm Cotton Rag Sheet (MUST be emitted first so onPaper=true unlocks PAPER_INK!)
  g.paper([130, 88, 1660, 756], intro, 29);

  // Header Typography & Double Booktabs Rule
  g.text('SECTION 17.4 · ATTENTION VARIANTS', 190, 134, 26, 'anchor', {
    color: PAPER_INK.carbon,
    a: intro,
    align: 'left',
    weight: 700,
  });
  g.text('GQA · Sliding Window · QK-Norm', 1730, 134, 22, 'anchor', {
    color: PAPER_INK.sepia,
    a: intro * 0.92,
    align: 'right',
  });
  g.booktabsRule(190, 1730, 164, PAPER_INK.carbon, {
    a: intro,
    t: onAt(b, 30, 48),
    double: true,
    seed: 11,
    main: true,
  });

  // -------------------------------------------------------------------------
  // BAND 1: Grouped-Query Attention (y in [186, 368])
  // -------------------------------------------------------------------------
  if (band1 > 0.01) {
    g.watercolor([190, 184, 1540, 170], PAPER_INK.prussianWash, {
      a: intro * band1 * 0.2,
      t: band1,
      style: 'wash',
      seed: 101,
    });
    g.text('1. Grouped-Query Attention', 216, 232, 26, 'anchor', {
      color: PAPER_INK.prussian,
      a: intro * band1,
      align: 'left',
      weight: 700,
    });
    g.tex(`\\tfrac{1}{\\tau}\\text{ KV Memory}`, 216, 286, 23, 'formula', {
      color: PAPER_INK.sepia,
      a: intro * onAt(b, 1410, 36),
      align: 'left',
      ink: 'fountain',
    });

    // Formulas (writes finish strictly before stableFrame 1312!)
    g.tex(`g(j) = \\left\\lfloor \\frac{j-1}{\\tau} \\right\\rfloor + 1`, 960, 244, 29, 'formula', {
      color: PAPER_INK.carbon,
      a: intro * onAt(b, 960, 28),
      write: onAt(b, 990, 46), // 990..1036 < 1312
      ink: 'fountain',
    });
    g.tex(`H_j^{\\mathrm{out}} = \\mathrm{Attn}\\!\\left(Q_j,\\, K_{g(j)},\\, V_{g(j)}\\right)`, 1465, 244, 27, 'formula', {
      color: PAPER_INK.prussian,
      a: intro * onAt(b, 1100, 28),
      write: onAt(b, 1120, 46), // 1120..1166 < 1312
      ink: 'fountain',
    });
    g.tex(`\\text{MHA }(\\tau=1) \\;\\longleftrightarrow\\; \\text{GQA } (1 < \\tau < n_h) \\;\\longleftrightarrow\\; \\text{MQA }(\\tau=n_h)`, 1210, 326, 22, 'formula', {
      color: PAPER_INK.sepia,
      a: intro * onAt(b, 1230, 36),
      ink: 'fountain',
    });
  }

  g.booktabsRule(190, 1730, 372, PAPER_INK.faintRule, {
    a: intro * onAt(b, 1480, 36),
    t: onAt(b, 1490, 42),
    double: false,
    seed: 22,
  });

  // -------------------------------------------------------------------------
  // BAND 2: Sliding-Window Attention (y in [392, 586])
  // -------------------------------------------------------------------------
  if (band2 > 0.01) {
    g.watercolor([190, 390, 1540, 184], PAPER_INK.emeraldWash, {
      a: intro * band2 * 0.2,
      t: band2,
      style: 'wash',
      seed: 202,
    });
    g.text('2. Sliding-Window Attention', 216, 444, 26, 'anchor', {
      color: PAPER_INK.emerald,
      a: intro * band2,
      align: 'left',
      weight: 700,
    });
    g.tex(`\\mathcal{O}(Tw)\\text{ compute} \\;\\cdot\\; L \\times w\\text{ reach}`, 216, 504, 22, 'formula', {
      color: PAPER_INK.sepia,
      a: intro * onAt(b, 2140, 36),
      align: 'left',
      ink: 'fountain',
    });

    // Eq. 17.35 (writes 1760..1808, strictly finished before stableFrame 2405!)
    g.tex(`M_{t,j} = \\begin{cases} \\textcolor{${PAPER_INK.emerald}}{0} & \\max(1,\\, t-w+1) \\le j \\le t \\\\ \\textcolor{${PAPER_INK.vermilion}}{-\\infty} & \\text{otherwise} \\end{cases}`, 1235, 484, 28, 'formula', {
      color: PAPER_INK.carbon,
      a: intro * onAt(b, 1730, 28),
      write: onAt(b, 1760, 48),
      ink: 'fountain',
    });
  }

  g.booktabsRule(190, 1730, 592, PAPER_INK.faintRule, {
    a: intro * onAt(b, 2410, 30),
    t: onAt(b, 2415, 36),
    double: false,
    seed: 33,
  });

  // -------------------------------------------------------------------------
  // BAND 3: QK-Norm (y in [612, 756])
  // -------------------------------------------------------------------------
  if (band3 > 0.01) {
    g.watercolor([190, 610, 1540, 138], PAPER_INK.ochreWash, {
      a: intro * band3 * 0.2,
      t: band3,
      style: 'wash',
      seed: 303,
    });
    g.text('3. QK-Norm (Eq. 7.51)', 216, 658, 26, 'anchor', {
      color: PAPER_INK.ochre,
      a: intro * band3,
      align: 'left',
      weight: 700,
    });
    g.text('Prevents Softmax Saturation', 216, 706, 21, 'anchor', {
      color: PAPER_INK.sepia,
      a: intro * onAt(b, 2680, 36),
      align: 'left',
    });
    g.tex(`\\tilde{z}_{t,j} = \\frac{\\mathrm{RMSNorm}(\\textcolor{${PAPER_INK.prussian}}{q_t})\\,\\mathrm{RMSNorm}(\\textcolor{${PAPER_INK.ochre}}{k_j})^{\\top}}{c}`, 1235, 680, 29, 'formula', {
      color: PAPER_INK.carbon,
      a: intro * band3,
      write: onAt(b, 2460, 48), // 2460..2508, strictly after stableFrame 2405!
      ink: 'fountain',
    });
  }

  // Closing Bottom Double Rule & Scholarly Citation (y <= 840)
  g.booktabsRule(190, 1730, 766, PAPER_INK.carbon, {
    a: intro,
    t: onAt(b, 60, 48),
    double: true,
    seed: 44,
    main: true,
  });
  g.text('Ma & Ng, CS229 Notes (Spring 2026), §17.4, pp. 214–215', 1730, 810, 18, 'source', {
    color: PAPER_INK.sepia,
    a: intro * 0.92,
    align: 'right',
  });
}

// ============================================================================
// s30: From Attention to MLP Blocks (frames=2486, stableFrames=[1144, 2113])
// Full Transformer layer cross-section: horizontal Self-Attention + vertical per-position MLP towers
// ============================================================================
function s30FromAttentionToMlpBlocks(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const attnFocus = onAt(b, 370, 54);
  const mlpFocus = onAt(b, 660, 64);
  const badge1 = onAt(b, 1380, 32);
  const badge2 = onAt(b, 1445, 32);
  const badge3 = onAt(b, 1510, 32);
  const mlpDominate = onAt(b, 1680, 84); // Attention dims gently; MLP towers pulse warm gold
  const moeHint = onAt(b, 2240, 72); // Sparse sub-expert partition foreshadowing Act 4

  // 7 Token Columns across x in [230, 1690]
  const T = 7;
  const x0 = 250;
  const x1 = 1670;
  const stepX = (x1 - x0) / (T - 1);
  const tokXs = Array.from({length: T}, (_, i) => x0 + i * stepX);

  // Top Header Proportion Bar (Parameter & FLOP Share: Attention ~1/3 vs Dense MLP ~2/3)
  const barX = 410;
  const barW = 1100;
  const barY = 76;
  const barH = 28;
  if (mlpDominate > 0.01) {
    const attnW = barW * 0.33;
    const mlpW = barW * 0.67;
    g.gradRect([barX, barY, attnW - 4, barH], P.blue, P.cyan, {
      dir: 'x',
      line: P.lightCyan,
      st: 1.2,
      a: intro * mlpDominate * 0.55,
      main: true,
    });
    g.gradRect([barX + attnW + 4, barY, mlpW - 4, barH], P.orange, P.gold, {
      dir: 'x',
      line: P.gold,
      st: 1.6,
      a: intro * mlpDominate * 0.94,
      glow: 12 * mlpDominate,
      main: true,
    });
    g.text('Attention (~1/3)', barX + attnW * 0.5, barY + barH + 26, 21, 'anchor', {
      color: P.lightCyan,
      a: intro * mlpDominate * 0.8,
    });
    g.text('Dense MLP (~2/3 Params & FLOPs)', barX + attnW + mlpW * 0.5, barY + barH + 26, 22, 'anchor', {
      color: P.gold,
      a: intro * mlpDominate,
      weight: 700,
    });
  } else {
    g.text('Transformer Layer', 960, 108, 28, 'anchor', {
      color: P.white,
      a: intro * offAt(b, 1650, 36),
      weight: 700,
    });
  }

  // LOWER-MIDDLE HORIZONTAL BAND: Self-Attention Module (y in [535, 675])
  const attnY = 535;
  const attnH = 136;
  const attnAlpha = intro * mix(0.45, 1.0, attnFocus) * mix(1.0, 0.32, mlpDominate);

  g.rect([150, attnY, 1620, attnH], P.cyan, 2.4, attnAlpha * 0.9, true, false, 10 * attnFocus * (1 - mlpDominate));
  g.gradRect([154, attnY + 4, 1612, attnH - 8], P.blue, P.cyan, {
    dir: 'x',
    line: P.cyan,
    st: 0.8,
    a: attnAlpha * 0.16,
    main: true,
  });

  // Horizontal cross-position attention mixing arcs inside the Self-Attention band
  for (let i = 0; i < T; i++) {
    for (let j = i + 1; j < Math.min(T, i + 4); j++) {
      const xa = tokXs[i];
      const xb = tokXs[j];
      const lift = 28 + (j - i) * 20;
      g.bezier(
        [xa, attnY + attnH - 22],
        [mix(xa, xb, 0.33), attnY + attnH - 22 - lift],
        [mix(xa, xb, 0.67), attnY + attnH - 22 - lift],
        [xb, attnY + attnH - 22],
        P.cyan,
        {st: 2.0, a: attnAlpha * 0.68, t: attnFocus, glow: 6 * (1 - mlpDominate)},
      );
    }
  }

  g.text('Self-Attention', 175, attnY + 34, 24, 'anchor', {
    color: P.cyan,
    a: attnAlpha,
    align: 'left',
    weight: 700,
  });
  g.text('Horizontal Mixing', 1745, attnY + 34, 21, 'anchor', {
    color: P.lightCyan,
    a: attnAlpha * 0.88,
    align: 'right',
  });

  // Three concise upgraded-attention badges inside right-bottom of Attention band
  const badges: readonly [string, number, number][] = [
    ['GQA', 1240, badge1],
    ['Window', 1390, badge2],
    ['QK-Norm', 1565, badge3],
  ];
  for (const [txt, bx, ba] of badges) {
    if (ba > 0.01) {
      g.rect([bx - 62, attnY + 86, 124, 34], P.lightCyan, 1.5, attnAlpha * ba * 0.85);
      g.text(txt, bx, attnY + 103, 20, 'anchor', {
        color: P.white,
        a: attnAlpha * ba,
      });
    }
  }

  // UPPER-MIDDLE VERTICAL TOWERS: 7 Independent Per-Position MLP / FFN Towers (y in [215, 455])
  const mlpY = 225;
  const mlpH = 225;
  const towerW = mix(116, 148, mlpDominate);
  const mlpAlpha = intro * mix(0.22, 1.0, mlpFocus);
  const [cyanMlp, goldMlp] = crossfade(mlpDominate);

  for (let i = 0; i < T; i++) {
    const tx = tokXs[i];
    const bx = tx - towerW * 0.5;

    // Vertical input stem: Token -> Attention -> MLP Tower
    g.line([tx, 745, tx, attnY + attnH + 4], P.gloss, 2.0, intro * 0.72, true);
    g.line([tx, attnY - 4, tx, mlpY + mlpH + 6], P.gold, 2.4, mlpAlpha * 0.88, true, false, false, 6 * mlpDominate);

    // MLP Tower outer body (crossfades smoothly from subtle blue/gold to luminous dense gold)
    if (cyanMlp > 0.01) {
      g.gradRect([bx, mlpY, towerW, mlpH], P.blue, P.gold, {
        dir: 'y',
        line: P.gold,
        st: 1.8,
        a: mlpAlpha * cyanMlp * 0.58,
        main: true,
      });
    }
    if (goldMlp > 0.01) {
      g.gradRect([bx, mlpY, towerW, mlpH], P.orange, P.gold, {
        dir: 'y',
        line: P.gold,
        st: 2.4,
        a: mlpAlpha * goldMlp * 0.86,
        glow: 12 * goldMlp,
        main: true,
      });
    }

    // Internal dense horizontal weight strata inside each MLP tower
    for (let s = 1; s <= 3; s++) {
      const sy = mlpY + (mlpH * s) / 4;
      g.line([bx + 10, sy, bx + towerW - 10, sy], P.white, 1.2, mlpAlpha * mix(0.28, 0.45, mlpDominate));
    }

    // Foreshadow Mixture-of-Experts: subtle vertical sparse sub-expert splits at end of scene
    if (moeHint > 0.01) {
      for (let e = 1; e <= 3; e++) {
        const ex = bx + (towerW * e) / 4;
        g.line([ex, mlpY + 6, ex, mlpY + mlpH - 6], P.bg, 2.2, intro * moeHint * 0.75);
      }
      // Highlight 1 active sparse expert slice in bright cyan/white per token
      const activeSlice = (i * 2 + 1) % 4;
      const sx = bx + (towerW * activeSlice) / 4 + 2;
      g.gradRect([sx, mlpY + 6, towerW / 4 - 4, mlpH - 12], P.cyan, P.gold, {
        dir: 'y',
        line: P.white,
        st: 1.4,
        a: intro * moeHint * 0.9,
        glow: 10 * moeHint,
      });
    }

    g.text('MLP', tx, mlpY + mlpH * 0.5, 22, 'anchor', {
      color: P.bg,
      a: mlpAlpha * mix(0.75, 0.95, mlpDominate) * (1 - moeHint),
      weight: 700,
    });

    // Bottom Token Nodes x_1 .. x_T
    drawGlowDot(g, tx, 765, 11, P.lightCyan, {a: intro * 0.9, glow: 6, main: true});
    if (i < T - 1) {
      g.tex(`x_{${i + 1}}`, tx, 812, 24, 'formula', {color: P.white, a: intro * 0.92});
    } else {
      g.tex('x_T', tx, 812, 24, 'formula', {color: P.white, a: intro * 0.92});
    }
  }

  // Left & Right side labels for the MLP row
  drawBracket(g, 134, mlpY, mlpY + mlpH, 'left', {color: P.gold, a: mlpAlpha * 0.85, hook: 14});
  g.text('FFN', 102, mlpY + mlpH * 0.5, 24, 'anchor', {
    color: P.gold,
    a: mlpAlpha,
    align: 'right',
    weight: 700,
  });

  // Closing MoE transition anchor (clean 1-line title, no "Next:" signpost!)
  g.text('Mixture-of-Experts', 960, 185, 30, 'anchor', {
    color: P.cyan,
    a: intro * onAt(b, 2340, 48),
    weight: 700,
  });
}

const scenes: Record<string, Draw> = {
  s21_million_token_quadratic_wall: s21MillionTokenQuadraticWall,
  s22_sliding_window_local_mask: s22SlidingWindowLocalMask,
  s23_window_receptive_field_question: s23WindowReceptiveFieldQuestion,
  s24_multilayer_receptive_cone: s24MultilayerReceptiveCone,
  s25_linear_compute_and_kv_eviction: s25LinearComputeAndKvEviction,
  s26_long_context_forgetting_limit: s26LongContextForgettingLimit,
  s27_logit_drift_and_softmax_saturation: s27LogitDriftAndSoftmaxSaturation,
  s28_qknorm_rmsnorm_stability: s28QknormRmsnormStability,
  s29_attention_variants_plate: s29AttentionVariantsPlate,
  s30_from_attention_to_mlp_blocks: s30FromAttentionToMlpBlocks,
};

export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
