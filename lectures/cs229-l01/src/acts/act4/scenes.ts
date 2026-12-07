// Stanford CS229 L01 · Act 4 (Unsupervised Learning) — TRUE 3Blue1Brown v4 Pure-English Gold Standard.
// Principles:
//   1) ZERO Chinese characters on canvas ([V4-NO-ON-SCREEN-CJK] = 0): pure math & sparse 1-3 word English labels.
//   2) ZERO animation jitter ([V4-BREATHE-JITTER] = 0): 0 idle camera breathing, 0 micro-oscillation on 2D text/axes.
//   3) TRUE 3B1B ultra-minimal text ([V4-TEXT-CLUTTER] = 0): ZERO PPT headers, ZERO bottom banners, ZERO prose.
//   4) Exact English Orus 60fps word-timing sync across all 8 scenes.
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  cueFrame,
  drawAxes2D,
  drawBracket,
  drawCross,
  drawGlowDot,
  drawRing,
  on,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  CORPUS_STARS_3D,
  GALAXY_STARS_3D,
  GENE_COLS,
  GENE_INIT_PERM,
  GENE_ROWS,
  ICA_MIX_A,
  ICA_UNMIX_W,
  KMEANS_MU1_PATH,
  KMEANS_MU2_PATH,
  KMEANS_POINTS,
  MARKET_CUSTOMERS,
  NEWS_ARTICLES,
  SERVER_EDGES,
  SERVER_NODES,
  SOCIAL_EDGES,
  SOCIAL_NODES,
  WORD_VECS_3D,
  geneExpression,
  mixedMicWave,
  pureVoiceWave,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// Shared 5-speaker acoustic color palette (100% locked 16+1 palette)
const SPEAKER_COLORS: readonly string[] = [P.cyan, P.green, P.gold, P.purple, P.coral];

/** Crisp vector crosshair centroid marker (`\mu_j`) for K-Means clustering. */
function drawCentroidStar(
  g: Stage,
  x: number,
  y: number,
  r: number,
  color: string,
  {a = 1, glow = 14, main = true}: {a?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.005) return;
  drawRing(g, x, y, r * 1.05, color, {st: 2.6, a: a * 0.92, glow, main});
  drawCross(g, x, y, r * 0.86, P.gold, {st: 3.4, a, glow: glow * 0.85, main});
  g.dot(x, y, 4.2, P.white, a, false, glow * 0.6);
}

/** Sample a continuous piecewise-linear path with smooth per-segment easing. */
function samplePath2D(
  pts: readonly (readonly [number, number])[],
  progress: number,
): readonly [number, number] {
  const n = pts.length - 1;
  if (n <= 0) return pts[0];
  const u = clamp(progress) * n;
  const idx = Math.min(n - 1, Math.floor(u));
  const frac = ease(u - idx);
  return [
    mix(pts[idx][0], pts[idx + 1][0], frac),
    mix(pts[idx][1], pts[idx + 1][1], frac),
  ];
}

// ===========================================================================
// s01 (#25) · unlabeled_data_kmeans (2505f)
// ===========================================================================
const KMEANS_AX = createAxes2D({
  x0: 120,
  y0: 780,
  x1: 1055,
  y1: 140,
  xRange: [0, 1],
  yRange: [15, 85],
});

function unlabeledDataKmeans(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tErase = on(b, 'eraseLabels', 72);
  const wUnlab = on(b, 'unlabeledX', 48);
  const tNoTeach = on(b, 'noTeacher', 44);
  const tTwo = on(b, 'twoClusters', 52);
  const tKmeans = on(b, 'kmeans', 46);
  const tCentDrop = on(b, 'initMu', 48);
  const tAssignColor = on(b, 'assignMu', 56);
  const wAssign = on(b, 'assignMu', 48);
  const wRecomp = on(b, 'recompute', 48);

  // Smooth 3-step K-means centroid trajectory synced to spoken "moves every centroid to the mean"
  const tMove1 = on(b, 'recompute', 54);
  const tMove2 = on(b, 'recompute', 54, 58);
  const moveProg = (tMove1 + tMove2) / 3; // maps cleanly over indices 0 -> 1 -> 2
  const mu1Data = samplePath2D(KMEANS_MU1_PATH, moveProg);
  const mu2Data = samplePath2D(KMEANS_MU2_PATH, moveProg);
  const mu1Px: Point = [KMEANS_AX.px(mu1Data[0]), KMEANS_AX.py(mu1Data[1])];
  const mu2Px: Point = [KMEANS_AX.px(mu2Data[0]), KMEANS_AX.py(mu2Data[1])];

  // Commanding 2D Coordinate Axes (recalling Act 2's 2D tumor scatter)
  drawAxes2D(g, KMEANS_AX, {
    a: intro,
    xTicks: [],
    yTicks: [],
    gridAlpha: 0,
    main: true,
  });
  g.tex(`\\textcolor{${P.gloss}}{x_1}`, KMEANS_AX.x1 + 36, KMEANS_AX.y0, 34, 'formula', {
    a: intro * 0.92,
    align: 'left',
  });
  g.tex(`\\textcolor{${P.gloss}}{x_2}`, KMEANS_AX.x0, KMEANS_AX.y1 - 38, 34, 'formula', {
    a: intro * 0.92,
  });

  // Soft translucent rings hinting at "two natural clusters" before K-means formalization
  const nebulaA = tTwo * (1 - 0.62 * tAssignColor);
  if (nebulaA > 0.005) {
    const c1x = KMEANS_AX.px(0.31);
    const c1y = KMEANS_AX.py(39.2);
    const c2x = KMEANS_AX.px(0.69);
    const c2y = KMEANS_AX.py(60.5);
    drawRing(g, c1x, c1y, 200, P.cyan, {st: 2.0, a: nebulaA * 0.44, glow: 12});
    drawRing(g, c2x, c2y, 204, P.green, {st: 2.0, a: nebulaA * 0.44, glow: 12});
  }

  // Dynamic Voronoi perpendicular bisector & soft half-space tints tracking (mu1, mu2) in real time
  if (tAssignColor > 0.01) {
    const mx = (mu1Px[0] + mu2Px[0]) * 0.5;
    const my = (mu1Px[1] + mu2Px[1]) * 0.5;
    const vx = mu2Px[0] - mu1Px[0];
    const vy = mu2Px[1] - mu1Px[1];
    const len = Math.hypot(vx, vy) || 1;
    const px = -vy / len;
    const py = vx / len;

    const clipPts: Point[] = [];
    const xMin = KMEANS_AX.x0 + 8;
    const xMax = KMEANS_AX.x1 - 8;
    const yTop = KMEANS_AX.y1 + 8;
    const yBot = KMEANS_AX.y0 - 8;
    const tryS = (s: number) => {
      const ix = mx + s * px;
      const iy = my + s * py;
      if (ix >= xMin - 0.5 && ix <= xMax + 0.5 && iy >= yTop - 0.5 && iy <= yBot + 0.5) {
        clipPts.push([
          clamp((ix - xMin) / (xMax - xMin)) * (xMax - xMin) + xMin,
          clamp((iy - yTop) / (yBot - yTop)) * (yBot - yTop) + yTop,
        ]);
      }
    };
    if (Math.abs(px) > 1e-4) {
      tryS((xMin - mx) / px);
      tryS((xMax - mx) / px);
    }
    if (Math.abs(py) > 1e-4) {
      tryS((yTop - my) / py);
      tryS((yBot - my) / py);
    }
    if (clipPts.length >= 2) {
      let bestA = clipPts[0];
      let bestB = clipPts[1];
      let bestD = -1;
      for (let i = 0; i < clipPts.length; i++) {
        for (let j = i + 1; j < clipPts.length; j++) {
          const d = Math.hypot(clipPts[i][0] - clipPts[j][0], clipPts[i][1] - clipPts[j][1]);
          if (d > bestD) {
            bestD = d;
            bestA = clipPts[i];
            bestB = clipPts[j];
          }
        }
      }
      const corners: Point[] = [
        [xMin, yTop],
        [xMax, yTop],
        [xMax, yBot],
        [xMin, yBot],
      ];
      const sideOf = (pt: Point) => (pt[0] - mx) * vx + (pt[1] - my) * vy;
      const side1 = corners.filter(c => sideOf(c) <= 0);
      const side2 = corners.filter(c => sideOf(c) > 0);
      const sortCCW = (pts: Point[]) => {
        const cx = pts.reduce((acc, p) => acc + p[0], 0) / pts.length;
        const cy = pts.reduce((acc, p) => acc + p[1], 0) / pts.length;
        return [...pts].sort((p, q) => Math.atan2(p[1] - cy, p[0] - cx) - Math.atan2(q[1] - cy, q[0] - cx));
      };
      const poly1 = sortCCW([...side1, bestA, bestB]);
      const poly2 = sortCCW([...side2, bestA, bestB]);
      if (poly1.length >= 3) {
        g.poly(poly1, {fill: P.cyan, a: tAssignColor, fillAlpha: 0.07, main: false});
      }
      if (poly2.length >= 3) {
        g.poly(poly2, {fill: P.green, a: tAssignColor, fillAlpha: 0.07, main: false});
      }
      g.line([bestA[0], bestA[1], bestB[0], bestB[1]], P.gold, 2.6, tAssignColor * 0.78, false, false, true, 6);
    }
  }

  // 14 data points: smoothly morph from labeled O / x -> pure luminous white unlabeled dots -> Voronoi cluster glow
  const [symA, dotA] = crossfade(tErase);
  KMEANS_POINTS.forEach(([size, age, origLabel], idx) => {
    const sx = KMEANS_AX.px(size);
    const sy = KMEANS_AX.py(age);
    const appear = ease((intro - idx * 0.025) / 0.65);
    if (appear <= 0.005) return;

    if (symA > 0.01) {
      if (origLabel === 0) {
        drawRing(g, sx, sy, 13.5, P.cyan, {st: 3.2, a: appear * symA, glow: 8, main: true});
      } else {
        drawCross(g, sx, sy, 13.5, P.coral, {st: 3.4, a: appear * symA, glow: 8, main: true});
      }
    }

    if (dotA > 0.01) {
      const d1 = Math.hypot((sx - mu1Px[0]) / 240, (sy - mu1Px[1]) / 240);
      const d2 = Math.hypot((sx - mu2Px[0]) / 240, (sy - mu2Px[1]) / 240);
      const pCluster2 = 1 / (1 + Math.exp(-(d1 - d2) * 10));
      const pCluster1 = 1 - pCluster2;

      const whiteA = appear * dotA * (1 - tAssignColor * 0.88);
      const c1A = appear * dotA * tAssignColor * pCluster1;
      const c2A = appear * dotA * tAssignColor * pCluster2;

      if (tAssignColor > 0.05) {
        if (pCluster1 > 0.15) {
          g.line([sx, sy, mu1Px[0], mu1Px[1]], P.cyan, 1.4, c1A * 0.36, false, false, true);
        }
        if (pCluster2 > 0.15) {
          g.line([sx, sy, mu2Px[0], mu2Px[1]], P.green, 1.4, c2A * 0.36, false, false, true);
        }
      }

      if (whiteA > 0.01) {
        drawGlowDot(g, sx, sy, 9.0, P.white, {a: whiteA, glow: 9, coreRatio: 0.45, main: true});
      }
      if (c1A > 0.01) {
        drawGlowDot(g, sx, sy, 9.4, P.cyan, {a: c1A, glow: 11, coreRatio: 0.38, main: true});
      }
      if (c2A > 0.01) {
        drawGlowDot(g, sx, sy, 9.4, P.green, {a: c2A, glow: 11, coreRatio: 0.38, main: true});
      }
    }
  });

  // Centroid motion trails & luminous crosshair stars mu_1, mu_2
  if (tCentDrop > 0.005) {
    const mu1InitPx: Point = [KMEANS_AX.px(KMEANS_MU1_PATH[0][0]), KMEANS_AX.py(KMEANS_MU1_PATH[0][1])];
    const mu2InitPx: Point = [KMEANS_AX.px(KMEANS_MU2_PATH[0][0]), KMEANS_AX.py(KMEANS_MU2_PATH[0][1])];
    if (tMove1 > 0.02) {
      g.line([mu1InitPx[0], mu1InitPx[1], mu1Px[0], mu1Px[1]], P.cyan, 2.0, tMove1 * 0.58, false, false, true);
      g.line([mu2InitPx[0], mu2InitPx[1], mu2Px[0], mu2Px[1]], P.green, 2.0, tMove1 * 0.58, false, false, true);
      g.dot(mu1InitPx[0], mu1InitPx[1], 4.2, P.cyan, tMove1 * 0.48);
      g.dot(mu2InitPx[0], mu2InitPx[1], 4.2, P.green, tMove1 * 0.48);
    }

    const dropScale = mix(1.5, 1.0, tCentDrop);
    drawCentroidStar(g, mu1Px[0], mu1Px[1], 16 * dropScale, P.cyan, {a: tCentDrop, glow: 14, main: true});
    drawCentroidStar(g, mu2Px[0], mu2Px[1], 16 * dropScale, P.green, {a: tCentDrop, glow: 14, main: true});

    g.tex(`\\textcolor{${P.gold}}{\\mu_1}`, mu1Px[0] - 30, mu1Px[1] - 34, 32, 'formula', {
      a: tCentDrop,
      glow: 10,
    });
    g.tex(`\\textcolor{${P.gold}}{\\mu_2}`, mu2Px[0] + 32, mu2Px[1] - 34, 32, 'formula', {
      a: tCentDrop,
      glow: 10,
    });
  }

  // --- Right Floating Mathematical Stage (Pure Black Velvet, ZERO Headers/Banners!) ---
  const rx = 1490;
  if (wUnlab > 0.005) {
    g.tex(`\\left\\{\\, \\textcolor{${P.white}}{x^{(1)}},\\; \\dots,\\; \\textcolor{${P.white}}{x^{(n)}} \\,\\right\\} \\subset \\mathbb{R}^d`, rx, 215, 40, 'formula', {a: clamp(wUnlab * 1.6), write: wUnlab, glow: 10});
  }

  // Clean struck-out y^{(i)} contrast
  const noTeachA = tNoTeach * (1 - 0.42 * tKmeans);
  if (noTeachA > 0.005) {
    g.tex(`\\textcolor{${P.axis}}{y^{(i)} \\in \\{0, 1\\}}`, rx, 316, 32, 'formula', {a: noTeachA * 0.78});
    g.line([rx - 102, 322, rx + 102, 310], P.coral, 2.8, noTeachA * 0.92, false, true, false, 8);
    safeText(g, 'No Labels', rx, 366, 21, 'gloss', {color: P.coral, a: noTeachA * 0.9});
  }

  // K-Means Clustering equations blooming cleanly below y = 460
  if (tKmeans > 0.005) {
    safeText(g, 'K-Means', rx, 456, 28, 'anchor', {
      color: P.gold,
      a: tKmeans * 0.96,
      weight: 700,
    });
  }
  if (wAssign > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{c^{(i)}} := \\arg\\min_{j} \\left\\|\\, x^{(i)} - \\textcolor{${P.gold}}{\\mu_j} \\,\\right\\|^2`, rx, 558, 36, 'formula', {a: clamp(wAssign * 1.6), write: wAssign, glow: 10});
  }
  if (wRecomp > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\mu_j} := \\frac{\\sum_{i=1}^{n} \\mathbf{1}\\{c^{(i)} = j\\}\\, x^{(i)}}{\\sum_{i=1}^{n} \\mathbf{1}\\{c^{(i)} = j\\}}`, rx, 714, 38, 'formula', {a: clamp(wRecomp * 1.6), write: wRecomp, glow: 10});
  }
}

// ===========================================================================
// s02 (#26) · google_news_clustering (2602f)
// ===========================================================================
function googleNewsClustering(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tGnews = on(b, 'gnews', 40);
  const tCrawl = on(b, 'crawl', 56);
  const tClust = on(b, 'autoCluster', 86);
  const tNoLab = on(b, 'noLabels', 40);
  const tBp = on(b, 'bpEvent', 56);
  const tMedia = on(b, 'mediaNodes', 54);
  const tCmp = on(b, 'compareView', 48);

  // 3 Cluster gravitational centers (locked 2D canvas, pure geometric expansion!)
  const centers: readonly Point[] = [
    [1015, 465], // 0: BP Macondo Oil Spill (hero golden cluster)
    [1615, 255], // 1: Tech (cyan cluster)
    [1605, 665], // 2: Economy (purple cluster)
  ];
  const clusterColors: readonly string[] = [P.gold, P.cyan, P.purple];

  // Left web-crawler ingress stream guide
  const streamDim = mix(1, 0.30, tBp);
  for (let lane = 0; lane < 5; lane++) {
    const sy = 195 + lane * 126;
    const targetC = centers[lane % 3];
    g.bezier(
      [85, sy],
      [330, sy + (lane - 2) * 14],
      [605, mix(sy, targetC[1], 0.55)],
      [targetC[0] - 125, targetC[1]],
      P.blue,
      {
        st: 1.5,
        a: intro * mix(0.22, 0.46, tCrawl) * streamDim,
        t: clamp(intro * 0.5 + tCrawl * 0.5),
        dashed: true,
        main: lane === 0 || lane === 4,
      },
    );
  }
  if (tGnews > 0.005) {
    safeText(g, 'Google News', 235, 146, 26, 'anchor', {
      color: P.lightCyan,
      a: tGnews * mix(0.95, 0.48, tBp),
      weight: 700,
    });
  }
  safeText(g, 'Unlabeled Articles', 235, 772, 21, 'gloss', {
    color: P.gloss,
    a: Math.max(intro * 0.65, tCrawl) * streamDim,
  });
  if (tNoLab > 0.005) {
    safeText(g, 'No Manual Tags', 235, 808, 20, 'gloss', {
      color: P.green,
      a: tNoLab * mix(0.9, 0.42, tBp),
    });
  }

  // Cluster halo rings blooming as articles converge
  if (tClust > 0.05) {
    const haloBase = ease((tClust - 0.05) / 0.7);
    centers.forEach(([cx, cy], ci) => {
      const spot = ci === 0 ? 1 : mix(0.88, 0.24, tBp);
      const rad = ci === 0 ? mix(150, 238, tBp) : 118;
      const col = clusterColors[ci];
      drawRing(g, cx, cy, rad, col, {
        st: ci === 0 ? 2.8 : 1.8,
        a: haloBase * spot * (ci === 0 ? 0.78 : 0.48),
        glow: ci === 0 ? 14 : 6,
        main: true,
      });
      if (ci === 0) {
        drawRing(g, cx, cy, 64, P.gold, {st: 2.0, a: haloBase * 0.55, glow: 12});
        drawGlowDot(g, cx, cy, 12.5, P.gold, {a: haloBase * 0.96, glow: 16, coreRatio: 0.45});
      } else {
        drawGlowDot(g, cx, cy, 7.2, col, {a: haloBase * spot * 0.82, glow: 8});
      }
    });

    const secSpot = haloBase * mix(0.86, 0.28, tBp);
    safeText(g, 'Tech', centers[1][0], centers[1][1] - 140, 21, 'gloss', {
      color: P.cyan,
      a: secSpot,
    });
    safeText(g, 'Economy', centers[2][0], centers[2][1] + 142, 21, 'gloss', {
      color: P.purple,
      a: secSpot,
    });
  }

  // 36 news article luminous particles migrating smoothly from left stream -> rock-solid cluster orbits
  NEWS_ARTICLES.forEach((art, idx) => {
    const appear = ease((Math.max(intro * 0.45, tCrawl) - (idx / 36) * 0.45) / 0.55);
    if (appear <= 0.005) return;

    const cT = ease((tClust - (idx % 12) * 0.03) / 0.72);
    const [cx, cy] = centers[art.cluster];
    const radScale = art.cluster === 0 ? mix(1.0, 1.54, tBp) : 1.0;
    const targetX = cx + Math.cos(art.angle) * art.radius * radScale;
    const targetY = cy + Math.sin(art.angle) * art.radius * radScale * 0.86;

    const px = mix(art.startX, targetX, cT);
    const py = mix(art.startY, targetY, cT);
    const spot = art.cluster === 0 ? 1 : mix(0.88, 0.24, tBp);

    if (cT > 0.3) {
      const filA = ease((cT - 0.3) / 0.6) * spot * (art.outlet ? 0.64 : 0.24);
      g.line([cx, cy, px, py], clusterColors[art.cluster], art.outlet ? 1.8 : 1.1, filA, false, false, !art.outlet);
    }

    const [wA, colA] = crossfade(cT);
    const r = art.outlet ? mix(5.5, 9.8, tMedia) : 5.2;
    if (wA > 0.01) {
      drawGlowDot(g, px, py, r, P.white, {a: appear * wA * spot, glow: 6, main: idx % 3 === 0});
    }
    if (colA > 0.01) {
      const nodeCol = art.outlet ? P.lightCyan : clusterColors[art.cluster];
      drawGlowDot(g, px, py, r, nodeCol, {
        a: appear * colA * spot,
        glow: art.outlet ? 12 : 7,
        coreRatio: art.outlet ? 0.42 : 0.3,
        main: idx % 3 === 0,
      });
    }

    // Crisp media outlet labels pinned cleanly OUTSIDE the golden ring (ZERO ring crossing or jitter!)
    if (art.outlet && tMedia > 0.01) {
      const cosA = Math.cos(art.angle);
      const sinA = Math.sin(art.angle);
      const heroRad = mix(150, 238, tBp);
      const lblRad = heroRad + 28;
      const lx = cx + cosA * lblRad;
      const ly = cy + sinA * lblRad;
      const align: 'left' | 'right' | 'center' =
        cosA > 0.25 ? 'left' : cosA < -0.25 ? 'right' : 'center';
      safeText(g, art.outlet, lx, ly, 22, 'anchor', {
        color: art.outlet === 'CNN' || art.outlet === 'The Guardian' ? P.gold : P.white,
        a: tMedia * 0.96,
        align,
        weight: art.outlet === 'CNN' || art.outlet === 'The Guardian' ? 700 : 400,
      });
    }
  });

  // Cross-perspective comparison arcs linking media outlets around the BP Macondo core
  if (tCmp > 0.01) {
    const heroOutlets = NEWS_ARTICLES.filter(a => a.outlet);
    const [cx, cy] = centers[0];
    for (let i = 0; i < heroOutlets.length; i++) {
      const a1 = heroOutlets[i];
      const a2 = heroOutlets[(i + 1) % heroOutlets.length];
      const p1: Point = [
        cx + Math.cos(a1.angle) * a1.radius * 1.54,
        cy + Math.sin(a1.angle) * a1.radius * 1.54 * 0.86,
      ];
      const p2: Point = [
        cx + Math.cos(a2.angle) * a2.radius * 1.54,
        cy + Math.sin(a2.angle) * a2.radius * 1.54 * 0.86,
      ];
      const mx = (p1[0] + p2[0]) * 0.5 + (cx - (p1[0] + p2[0]) * 0.5) * 0.22;
      const my = (p1[1] + p2[1]) * 0.5 + (cy - (p1[1] + p2[1]) * 0.5) * 0.22;
      g.bezier(p1, [mx, my], [mx, my], p2, P.gold, {
        st: 1.8,
        a: tCmp * 0.58,
        t: tCmp,
        dashed: true,
        glow: 6,
      });
    }
  }

  // Hero BP Macondo Oil Spill label cleanly above the golden cluster ring
  if (tBp > 0.01) {
    safeText(g, 'BP Macondo Oil Spill', centers[0][0], 178, 27, 'anchor', {
      color: P.gold,
      a: tBp,
      weight: 700,
    });
  }
}

// ===========================================================================
// s03 (#27) · genes_and_clusters (3164f)
// ===========================================================================
function genesAndClusters(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tGen = on(b, 'genomics', 42);
  const tMicro = on(b, 'microarray', 52);
  const tSort = on(b, 'focus', 96);
  const tSub = on(b, 'subgroups', 44);
  const tDc = on(b, 'datacenter', 48);
  const tClust = on(b, 'computeClust', 86);
  const tCorr = on(b, 'correlate', 48);
  const tSched = on(b, 'schedule', 44);

  const leftSpot = intro * mix(1, 0.48, tDc);
  const rightSpot = intro * mix(0.22, 1.0, tDc);

  // --- LEFT STAGE: Authentic 12 x 18 Gene Microarray Expression Heatmap Matrix ---
  const matX = 136;
  const matY = 220;
  const cellW = 39;
  const cellH = 39;
  const gap = 3;
  const matW = GENE_COLS * cellW; // 702
  const matH = GENE_ROWS * cellH; // 468

  safeText(g, 'Gene Microarray', matX + matW * 0.5 + 14 * tSort, 118, 27, 'anchor', {
    color: P.green,
    a: Math.max(intro * 0.72, tGen) * leftSpot,
    weight: 700,
  });

  const matrixAppear = Math.max(intro * 0.52, tMicro);
  for (let sortedCol = 0; sortedCol < GENE_COLS; sortedCol++) {
    const initCol = GENE_INIT_PERM.indexOf(sortedCol);
    const colT = ease((tSort - (sortedCol % 6) * 0.04) / 0.76);
    const curCol = mix(initCol, sortedCol, colT);
    const grp = sortedCol < 6 ? 0 : sortedCol < 12 ? 1 : 2;
    const grpGap = grp * 14 * colT;
    const cx = matX + curCol * cellW + grpGap;

    for (let r = 0; r < GENE_ROWS; r++) {
      const expr = geneExpression(r, sortedCol);
      const cy = matY + r * cellH;
      const cellA = matrixAppear * leftSpot;
      const absE = Math.abs(expr);
      if (expr >= 0.08) {
        g.gradRect([cx + gap * 0.5, cy + gap * 0.5, cellW - gap, cellH - gap], P.green, P.cyan, {
          dir: 'y',
          line: P.green,
          st: 0.7,
          a: cellA * mix(0.20, 0.92, absE),
          glow: absE > 0.75 ? 4 : 0,
          main: r === 0 || r === GENE_ROWS - 1,
        });
      } else if (expr <= -0.08) {
        g.gradRect([cx + gap * 0.5, cy + gap * 0.5, cellW - gap, cellH - gap], P.coral, P.orange, {
          dir: 'y',
          line: P.coral,
          st: 0.7,
          a: cellA * mix(0.20, 0.92, absE),
          glow: absE > 0.75 ? 4 : 0,
          main: r === 0 || r === GENE_ROWS - 1,
        });
      } else {
        g.data([cx + gap * 0.5, cy + gap * 0.5, cellW - gap, cellH - gap], P.axis, cellA * 0.25);
      }
    }
  }

  // Ultra-minimal axis labels
  safeText(g, 'Genes', matX - 24, matY + matH * 0.5, 21, 'gloss', {
    color: P.gloss,
    a: matrixAppear * leftSpot * 0.88,
    align: 'right',
  });
  safeText(g, 'Individuals', matX + matW * 0.5 + 14 * tSort, matY + matH + 34, 21, 'gloss', {
    color: P.gloss,
    a: matrixAppear * leftSpot * 0.9,
  });

  // Expression color scale bar cleanly below matrix
  const legX = matX + 135;
  const legY = 774;
  g.gradRect([legX, legY, 120, 12], P.coral, P.axis, {
    dir: 'x',
    line: P.coral,
    st: 0.6,
    a: matrixAppear * leftSpot * 0.8,
    main: false,
  });
  g.gradRect([legX + 120, legY, 120, 12], P.axis, P.green, {
    dir: 'x',
    line: P.green,
    st: 0.6,
    a: matrixAppear * leftSpot * 0.8,
    main: false,
  });
  safeText(g, 'Low', legX - 14, legY + 6, 20, 'gloss', {
    color: P.coral,
    a: matrixAppear * leftSpot * 0.85,
    align: 'right',
  });
  safeText(g, 'High', legX + 254, legY + 6, 20, 'gloss', {
    color: P.green,
    a: matrixAppear * leftSpot * 0.85,
    align: 'left',
  });

  // 3 Subgroup brackets above the sorted gene columns
  if (tSub > 0.01) {
    const subNames = ['Subtype 1', 'Subtype 2', 'Subtype 3'];
    const subCols = [P.green, P.coral, P.cyan];
    for (let grp = 0; grp < 3; grp++) {
      const gx0 = matX + grp * (6 * cellW + 14) + 3;
      const gx1 = gx0 + 6 * cellW - 6;
      const by = matY - 16;
      g.path(
        [
          [gx0, by + 10],
          [gx0, by],
          [gx1, by],
          [gx1, by + 10],
        ],
        subCols[grp],
        2.2,
        tSub * leftSpot * 0.92,
        false,
        false,
        6,
      );
      safeText(g, subNames[grp], (gx0 + gx1) * 0.5, by - 22, 20, 'anchor', {
        color: subCols[grp],
        a: tSub * leftSpot * 0.96,
      });
    }
  }

  // Subtle vertical breathing divider line at x = 960
  g.line([960, 175, 960, 785], P.axis, 1.2, intro * 0.26, false, false, true);

  // --- RIGHT STAGE: Large-Scale Data Center Server Constellation & Compute Clusters ---
  const clustCenters: readonly Point[] = [
    [1220, 310],
    [1640, 325],
    [1430, 625],
  ];
  const clustCols = [P.cyan, P.gold, P.purple];
  const clustNames = ['Cluster A', 'Cluster B', 'Cluster C'];

  safeText(g, 'Compute Clusters', 1430, 118, 27, 'anchor', {
    color: P.cyan,
    a: Math.max(intro * 0.35, tDc) * rightSpot,
    weight: 700,
  });

  const livePos: Point[] = SERVER_NODES.map((node, i) => {
    const stT = ease((tClust - (i % 6) * 0.03) / 0.78);
    return [
      mix(node.initPos[0], node.clustPos[0], stT),
      mix(node.initPos[1], node.clustPos[1], stT),
    ];
  });

  if (tClust > 0.25) {
    const ha = ease((tClust - 0.25) / 0.6) * rightSpot;
    clustCenters.forEach(([cx, cy], ci) => {
      drawRing(g, cx, cy, 126, clustCols[ci], {st: 2.2, a: ha * 0.65, glow: 10, main: true});
      safeText(g, clustNames[ci], cx, cy + 148, 21, 'anchor', {
        color: clustCols[ci],
        a: ha * 0.94,
      });
    });
  }

  for (const [u, v, intra] of SERVER_EDGES) {
    const pA = livePos[u];
    const pB = livePos[v];
    const col = intra ? clustCols[SERVER_NODES[u].cluster] : P.axis;
    const edgeA = rightSpot * (intra ? mix(0.28, 0.72, Math.max(tClust, tCorr)) : mix(0.25, 0.08, tClust));
    g.line(
      [pA[0], pA[1], pB[0], pB[1]],
      col,
      intra ? 1.8 : 1.0,
      edgeA,
      false,
      false,
      !intra,
      intra ? 6 * tCorr : 0,
    );

    if (intra && tCorr > 0.05) {
      const ph = (b.frame * 0.018 + (u * 0.17 + v * 0.29)) % 1;
      const px = mix(pA[0], pB[0], ph);
      const py = mix(pA[1], pB[1], ph);
      g.dot(px, py, 3.4, P.gold, rightSpot * tCorr * 0.85 * Math.sin(ph * Math.PI), false, 8);
    }
  }

  SERVER_NODES.forEach((node, i) => {
    const [nx, ny] = livePos[i];
    const col = clustCols[node.cluster];
    const [wA, cA] = crossfade(tClust);
    const sz = 22;
    if (wA > 0.01) {
      g.rect([nx - sz * 0.5, ny - sz * 0.5, sz, sz], P.lightCyan, 1.8, rightSpot * wA * 0.85, i % 3 === 0);
      g.dot(nx, ny, 3.5, P.white, rightSpot * wA * 0.8);
    }
    if (cA > 0.01) {
      g.gradRect([nx - sz * 0.5, ny - sz * 0.5, sz, sz], col, P.blue, {
        dir: 'y',
        line: col,
        st: 1.8,
        a: rightSpot * cA * 0.88,
        glow: 8 * tSched,
        main: i % 3 === 0,
      });
      g.dot(nx, ny, 3.2, P.white, rightSpot * cA * 0.9);
    }
  });
}

// ===========================================================================
// s04 (#28) · social_market_galaxies (2646f) — Includes cinema3d.ts 3D Galaxies!
// ===========================================================================
function socialMarketGalaxies(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tSoc = on(b, 'social', 44);
  const tSocClust = on(b, 'socialClust', 66);
  const tMkt = on(b, 'market', 46);
  const tFour = on(b, 'fourSegs', 62);
  const tPers = on(b, 'personas', 44);
  const tMoore = on(b, 'moore', 54);
  const tGal = on(b, 'galaxies', 56);

  const spot1 = Math.max(intro * 0.85, tSoc) * mix(1, 0.24, tMkt);
  const spot2 = mix(0.18, 1.0, tMkt) * mix(1, 0.24, tMoore);
  const spot3 = mix(0.18, 1.0, tMoore);

  // --- PANEL 1 (Left): Social Network Friend Communities ---
  const socCols = [P.cyan, P.gold, P.green];
  const socCenters: readonly Point[] = [
    [225, 340],
    [420, 355],
    [315, 595],
  ];

  safeText(g, 'Social Graphs', 320, 146, 26, 'anchor', {
    color: P.cyan,
    a: spot1,
    weight: 700,
  });
  safeText(g, 'LinkedIn · Facebook', 320, 182, 20, 'gloss', {
    color: P.lightCyan,
    a: spot1 * 0.84,
  });

  if (tSocClust > 0.05) {
    const ha = ease((tSocClust - 0.05) / 0.65) * spot1;
    socCenters.forEach(([cx, cy], ci) => {
      drawRing(g, cx, cy, 94, socCols[ci], {st: 2.0, a: ha * 0.64, glow: 10, main: true});
    });
  }

  for (const [u, v, intra] of SOCIAL_EDGES) {
    const nA = SOCIAL_NODES[u];
    const nB = SOCIAL_NODES[v];
    const [wA, cA] = crossfade(tSocClust);
    if (wA > 0.01) {
      g.line([nA.x, nA.y, nB.x, nB.y], P.axis, 1.4, spot1 * wA * 0.62);
    }
    if (cA > 0.01) {
      g.line(
        [nA.x, nA.y, nB.x, nB.y],
        intra ? socCols[nA.comm] : P.axis,
        intra ? 2.0 : 1.1,
        spot1 * cA * (intra ? 0.78 : 0.28),
        false,
        false,
        !intra,
      );
    }
  }

  SOCIAL_NODES.forEach((n, idx) => {
    const [wA, cA] = crossfade(tSocClust);
    if (wA > 0.01) {
      drawGlowDot(g, n.x, n.y, 7.2, P.white, {a: spot1 * wA * 0.9, glow: 6, main: idx % 3 === 0});
    }
    if (cA > 0.01) {
      drawGlowDot(g, n.x, n.y, 8.2, socCols[n.comm], {a: spot1 * cA, glow: 10, main: idx % 3 === 0});
    }
  });

  // --- PANEL 2 (Center): 4-Segment Market Segmentation ---
  const mktCols = [P.cyan, P.gold, P.green, P.purple];
  safeText(g, 'Market Segments', 960, 146, 26, 'anchor', {
    color: P.gold,
    a: spot2,
    weight: 700,
  });
  safeText(g, '4 Segments', 960, 182, 20, 'gloss', {
    color: P.gold,
    a: spot2 * Math.max(0.35, tFour),
  });

  if (tFour > 0.05) {
    const qa = ease((tFour - 0.05) / 0.6) * spot2;
    g.line([960, 245, 960, 690], P.axis, 1.5, qa * 0.55, false, true, true);
    g.line([725, 468, 1195, 468], P.axis, 1.5, qa * 0.55, false, true, true);
    const segBoxes: readonly [number, number, number, number, string][] = [
      [735, 255, 215, 205, P.cyan],
      [970, 255, 215, 205, P.gold],
      [735, 478, 215, 205, P.green],
      [970, 478, 215, 205, P.purple],
    ];
    for (const [bx, by, bw, bh, col] of segBoxes) {
      g.poly(
        [
          [bx, by],
          [bx + bw, by],
          [bx + bw, by + bh],
          [bx, by + bh],
        ],
        {fill: col, a: qa, fillAlpha: 0.07, main: false},
      );
    }
  }

  MARKET_CUSTOMERS.forEach(([mx, my, seg], idx) => {
    const [wA, cA] = crossfade(tFour);
    if (wA > 0.01) {
      drawGlowDot(g, mx, my, 5.2, P.white, {a: spot2 * wA * 0.78, glow: 5, main: idx % 6 === 0});
    }
    if (cA > 0.01) {
      drawGlowDot(g, mx, my, 6.2, mktCols[seg], {a: spot2 * cA * 0.95, glow: 8, main: idx % 6 === 0});
    }
  });

  if (tPers > 0.01) {
    const pa = tPers * spot2;
    safeText(g, 'Young Pros', 835, 236, 20, 'anchor', {color: P.cyan, a: pa, weight: 700});
    safeText(g, 'Soccer Parents', 1085, 236, 20, 'anchor', {color: P.gold, a: pa, weight: 700});
    safeText(g, 'Learners', 835, 712, 20, 'gloss', {color: P.green, a: pa * 0.92});
    safeText(g, 'Enterprise', 1085, 712, 20, 'gloss', {color: P.purple, a: pa * 0.92});
  }

  // --- PANEL 3 (Right): True cinema3d.ts 3D Astronomical Galaxies ---
  safeText(g, 'Galaxies', 1575, 146, 26, 'anchor', {
    color: P.purple,
    a: spot3,
    weight: 700,
  });
  safeText(g, 'Andrew Moore', 1575, 182, 20, 'gloss', {
    color: P.gold,
    a: spot3 * Math.max(0.45, tMoore),
  });

  const yaw = -0.52 + (b.frame / 2646) * 1.15;
  const cam = makeCam3D({
    yaw,
    pitch: 0.36,
    dist: 4.5,
    cx: 1575,
    cy: 455,
    scale: 655,
    target: [0, 0, -0.05],
  });

  drawGrid3D(g, cam, {
    xRange: [-1.25, 1.25],
    yRange: [-1.25, 1.25],
    z: -0.95,
    stepX: 0.625,
    stepY: 0.625,
    color: P.blue,
    borderColor: P.purple,
    a: spot3 * 0.22,
    borderAlpha: spot3 * 0.58,
    main: true,
  });

  const galColors = [P.cyan, P.gold, P.purple];
  const galCenters: readonly Vec3[] = [
    [-0.62, -0.35, 0.42],
    [0.66, 0.38, -0.18],
    [0.12, -0.55, -0.54],
  ];
  const galRadii = [0.68, 0.56, 0.48];
  if (tGal > 0.02 || tMoore > 0.2) {
    const ringA = Math.max(tMoore * 0.5, tGal) * spot3;
    galCenters.forEach((gc, gi) => {
      const ring3: Vec3[] = [];
      const segs = 32;
      for (let i = 0; i <= segs; i++) {
        const th = (i / segs) * Math.PI * 2;
        ring3.push([
          gc[0] + Math.cos(th) * galRadii[gi],
          gc[1] + Math.sin(th) * galRadii[gi],
          gc[2],
        ]);
      }
      drawCurve3D(g, cam, ring3, galColors[gi], {
        st: 1.8,
        a: ringA * 0.55,
        dashed: true,
        glow: 8,
        main: true,
      });
    });
  }

  const projStars = GALAXY_STARS_3D.map(([x, y, z, kind, sz]) => ({
    pr: cam.project([x, y, z]),
    kind,
    sz,
  })).sort((a, c) => c.pr.depth - a.pr.depth);

  const [starWhiteA, starColA] = crossfade(Math.max(tMoore * 0.65, tGal));
  for (const st of projStars) {
    if (!st.pr.visible || st.pr.y < 215 || st.pr.y > 780 || st.pr.x < 1265 || st.pr.x > 1865) continue;
    const depthScale = clamp(4.6 / Math.max(2.0, st.pr.depth));
    const r = st.sz * depthScale;
    if (starWhiteA > 0.01) {
      g.dot(st.pr.x, st.pr.y, r, P.white, spot3 * starWhiteA * 0.85, false, 6);
    }
    if (starColA > 0.01) {
      g.dot(st.pr.x, st.pr.y, r * 1.15, galColors[st.kind], spot3 * starColA * 0.94, false, st.sz > 3 ? 10 : 5);
    }
  }

  galCenters.forEach((gc, gi) => {
    const pr = cam.project(gc);
    if (pr.visible && pr.y <= 780) {
      drawGlowDot(g, pr.x, pr.y, 7.5, galColors[gi], {a: spot3 * 0.95, glow: 14, coreRatio: 0.5, main: true});
    }
  });
}

// ===========================================================================
// s05 (#29) · not_just_clustering (2510f)
// ===========================================================================
function notJustClustering(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tEq = on(b, 'eqCluster', 44);
  const tNo = on(b, 'ngNo', 68);
  const wDef = on(b, 'unlabDef', 48);
  const tStruct = on(b, 'structure', 46);
  const tSub = on(b, 'subset', 52);
  const tNotAll = on(b, 'notAll', 58);
  const tWave = on(b, 'cocktailHint', 58);

  const univCx = mix(960, 815, tWave);
  const univCy = 492;
  const univRx = mix(335, 535, tNo);
  const univRy = 292;

  // Top floating mathematical definition
  if (wDef > 0.005) {
    g.tex(`\\left\\{\\, \\textcolor{${P.cyan}}{x^{(1)}},\\; \\dots,\\; \\textcolor{${P.cyan}}{x^{(n)}} \\,\\right\\} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{\\text{Structure}}`, 960, 104, 40, 'formula', {a: clamp(wDef * 1.6), write: wDef, glow: 10});
  }

  // Outer Unsupervised Learning Universe Ellipse
  const segs = 72;
  const univPts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    univPts.push([univCx + Math.cos(th) * univRx, univCy + Math.sin(th) * univRy]);
  }
  g.poly(univPts, {fill: P.cyan, fill2: P.blue, a: intro, fillAlpha: 0.06, main: false});
  g.path(univPts, P.cyan, 3.4, intro * 0.94, true, false, 14);

  safeText(g, 'Unsupervised Learning', univCx, univCy - univRy + 52, 27, 'anchor', {
    color: P.lightCyan,
    a: intro,
    weight: 700,
  });

  // Inner Clustering Circle contracting into a proper subset
  const clR = mix(226, 128, tNo);
  const clCx = mix(univCx, univCx - 295, tNo);
  const clCy = mix(univCy + 18, univCy + 24, tNo);

  const clPts: Point[] = [];
  for (let i = 0; i <= 48; i++) {
    const th = (i / 48) * Math.PI * 2;
    clPts.push([clCx + Math.cos(th) * clR, clCy + Math.sin(th) * clR]);
  }
  g.poly(clPts, {fill: P.green, a: Math.max(intro * 0.7, tEq), fillAlpha: 0.13, main: false});
  drawRing(g, clCx, clCy, clR, P.green, {
    st: 3.0,
    a: Math.max(intro * 0.85, tEq),
    glow: mix(8, 14, tSub),
    segs: 48,
    main: true,
  });
  safeText(g, 'Clustering', clCx, clCy, 25, 'anchor', {
    color: P.green,
    a: Math.max(intro * 0.85, tEq),
    weight: 700,
  });

  // Strictly mutually exclusive phaseSwap between `=` and `\neq`
  const [eqOut, neqIn] = phaseSwap(tNo);
  const symX = univCx - 88;
  const symY = univCy + 24;
  if (tEq * eqOut > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{=}`, univCx, univCy - 122, 62, 'formula', {
      a: tEq * eqOut,
      glow: 12,
    });
  }
  if (neqIn > 0.005) {
    g.tex(`\\textcolor{${P.coral}}{\\neq}`, symX, symY, 62, 'formula', {
      a: neqIn,
      glow: 14,
    });
  }

  // Newly revealed Unsupervised territories inside the right expanse of the ellipse
  const terrA = Math.max(tStruct * 0.62, tNotAll);
  if (terrA > 0.01) {
    const nodes: readonly [number, number, string, string, number][] = [
      [univCx + 132, univCy - 112, 'Density', P.purple, 68],
      [univCx + 324, univCy + 18, 'ICA', P.gold, 80],
      [univCx + 128, univCy + 136, 'Embeddings', P.lightCyan, 88],
    ];
    nodes.forEach(([nx, ny, en, col, baseR], i) => {
      const na = ease((terrA - i * 0.08) / 0.62);
      if (na <= 0.005) return;
      const isIca = i === 1;
      const r = isIca ? mix(baseR, baseR + 6, tWave) : baseR;
      drawRing(g, nx, ny, r, col, {
        st: isIca ? 2.8 : 2.0,
        a: na * (isIca ? 0.95 : 0.80),
        glow: isIca ? 14 : 7,
        main: true,
      });
      safeText(g, en, nx, ny, 22, 'anchor', {color: col, a: na, weight: isIca ? 700 : 400});
    });
  }

  // Golden acoustic wave ripples emerging on the right edge at `cocktailHint`
  if (tWave > 0.005) {
    const wx = 1595;
    const wy = 492;
    const hintF = cueFrame(b, 'cocktailHint');
    for (let k = 0; k < 5; k++) {
      const rp = (((b.frame - hintF) / 72 + k / 5) % 1 + 1) % 1;
      const rr = 22 + rp * 215;
      const ra = tWave * (1 - rp) * 0.82;
      if (ra > 0.01) {
        drawRing(g, wx, wy, rr, k % 2 === 0 ? P.gold : P.cyan, {st: 2.4, a: ra, glow: 10});
      }
    }
    drawGlowDot(g, wx, wy, 10, P.gold, {a: tWave, glow: 16, main: true});
    safeText(g, 'Cocktail Party', wx, wy + 268, 25, 'anchor', {
      color: P.gold,
      a: tWave,
      weight: 700,
    });
  }
}

// ===========================================================================
// s06 (#30) · cocktail_party_setup (2521f)
// ===========================================================================
function cocktailPartySetup(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tSpk = on(b, 'speakers', 52);
  const tMic = on(b, 'micArray', 52);
  const tDist = on(b, 'distance', 54);
  const tMix = on(b, 'focus', 56);
  const tNoPure = on(b, 'noPure', 44);
  const tFive = on(b, 'fiveSpk', 48);
  const tGoal = on(b, 'separateGoal', 52);

  const timeSec = b.frame / 60;

  // --- Left & Center-Left: Minimalist Top-Down Acoustic Room ---
  const roomX = 115;
  const roomY = 148;
  const roomW = 805;
  const roomH = 605;

  g.rect([roomX, roomY, roomW, roomH], P.axis, 1.8, intro * 0.72, true);

  const spkPositions: readonly Point[] = [
    [212, 214],
    [198, 334],
    [222, 450],
    [198, 566],
    [216, 686],
  ];
  const micPositions: readonly Point[] = [
    [790, 214],
    [840, 334],
    [770, 450],
    [835, 566],
    [785, 686],
  ];

  // Expanding concentric acoustic wave arcs from all 5 speakers
  const waveVis = Math.max(intro * 0.4, tSpk);
  spkPositions.forEach(([sx, sy], si) => {
    const spkA = ease((waveVis - si * 0.08) / 0.55);
    if (spkA <= 0.005) return;
    const col = SPEAKER_COLORS[si];
    for (let k = 0; k < 3; k++) {
      const rp = (timeSec * (0.48 + si * 0.07) + k / 3) % 1;
      const rad = 28 + rp * 430;
      const arcA = spkA * (1 - rp) * 0.52;
      if (arcA <= 0.01) continue;
      const arcPts: Point[] = [];
      const steps = 20;
      for (let m = 0; m <= steps; m++) {
        const ang = mix(-0.78, 0.78, m / steps);
        const px = sx + Math.cos(ang) * rad;
        const py = sy + Math.sin(ang) * rad;
        if (px <= roomX + roomW - 8 && py >= roomY + 8 && py <= roomY + roomH - 8) {
          arcPts.push([px, py]);
        }
      }
      if (arcPts.length >= 2) {
        g.path(arcPts, col, 2.0, arcA, false, false, 6);
      }
    }
  });

  // Physical distance attenuation rays (speaker j -> mic i)
  if (tDist > 0.01) {
    for (let i = 0; i < 5; i++) {
      const [mx, my] = micPositions[i];
      for (let j = 0; j < 5; j++) {
        const [sx, sy] = spkPositions[j];
        const weight = ICA_MIX_A[i][j];
        const rayA = tDist * mix(0.10, 0.44, weight);
        g.line(
          [sx + 18, sy, mx - 18, my],
          SPEAKER_COLORS[j],
          mix(0.9, 2.2, weight),
          rayA,
          false,
          false,
          weight < 0.4,
        );
      }
    }
  }

  // 5 luminous Speaker nodes + crisp g.tex labels s_1..s_5
  spkPositions.forEach(([sx, sy], si) => {
    const spkA = ease((waveVis - si * 0.08) / 0.55);
    if (spkA <= 0.005) return;
    const col = SPEAKER_COLORS[si];
    drawRing(g, sx, sy, 18, col, {st: 2.6, a: spkA * 0.92, glow: 10, main: true});
    drawGlowDot(g, sx, sy, 8.5, col, {a: spkA, glow: 12, coreRatio: 0.42});
    g.tex(`\\textcolor{${col}}{s_${si + 1}}`, sx - 44, sy, 28, 'formula', {a: spkA, glow: 6});
  });
  safeText(g, '5 Speakers', 220, 796, 22, 'anchor', {
    color: P.lightCyan,
    a: Math.max(tSpk * 0.85, tFive),
  });

  // 5 Microphone Array nodes
  if (tMic > 0.01) {
    micPositions.forEach(([mx, my], mi) => {
      const ma = ease((tMic - mi * 0.07) / 0.6);
      if (ma <= 0.005) return;
      drawRing(g, mx, my, 14, P.white, {st: 2.4, a: ma * 0.92, glow: 8, main: true});
      g.dot(mx, my, 5.5, P.gold, ma, false, 8);
      g.line([mx, my + 14, mx, my + 24], P.gloss, 2.2, ma * 0.85);
      g.line([mx - 8, my + 24, mx + 8, my + 24], P.gloss, 2.2, ma * 0.85);
    });
    safeText(g, '5 Microphones', 800, 796, 22, 'anchor', {
      color: P.gold,
      a: tMic * 0.95,
    });
  }

  // --- Right Zone: 5 Live Mixed Oscilloscope Traces ---
  const scopeX0 = 1055;
  const scopeX1 = 1825;
  const scopeW = scopeX1 - scopeX0;
  const scopeA = Math.max(tMic * 0.48, tMix);

  if (scopeA > 0.01) {
    safeText(g, 'Mixed Recordings', (scopeX0 + scopeX1) * 0.5, 114, 25, 'anchor', {
      color: P.lightCyan,
      a: scopeA,
      weight: 700,
    });

    for (let mi = 0; mi < 5; mi++) {
      const cy = 214 + mi * 118;
      const [mx, my] = micPositions[mi];

      g.bezier([mx + 18, my], [mx + 70, my], [scopeX0 - 90, cy], [scopeX0 - 44, cy], P.gloss, {
        st: 1.6,
        a: scopeA * 0.48,
        t: scopeA,
      });

      g.line([scopeX0, cy, scopeX1, cy], P.axis, 1.2, scopeA * 0.45, false, mi === 0 || mi === 4);

      const ptsMain: Point[] = [];
      const steps = 110;
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const val = mixedMicWave(mi, u, timeSec);
        ptsMain.push([scopeX0 + u * scopeW, cy - val * 44]);
      }
      const echoPts: Point[] = [];
      for (let s = 0; s <= 72; s++) {
        const u = s / 72;
        const val = pureVoiceWave((mi + 2) % 5, u, timeSec) * 0.55;
        echoPts.push([scopeX0 + u * scopeW, cy - val * 36]);
      }
      g.path(echoPts, SPEAKER_COLORS[(mi + 2) % 5], 1.5, scopeA * 0.34, false, false, 4);
      g.path(ptsMain, P.lightCyan, 2.4, scopeA * 0.94, mi === 0 || mi === 4, false, 8);

      g.tex(`\\textcolor{${P.white}}{x_${mi + 1}}`, scopeX0 - 24, cy, 28, 'formula', {
        a: scopeA * 0.95,
        align: 'right',
      });
    }

    // Mutually exclusive micro-label below oscilloscopes
    const [noPureOut, goalIn] = phaseSwap(tGoal);
    if (tNoPure * noPureOut > 0.01) {
      safeText(g, 'No Labels', (scopeX0 + scopeX1) * 0.5, 796, 22, 'anchor', {
        color: P.coral,
        a: tNoPure * noPureOut,
      });
    }
    if (goalIn > 0.01) {
      safeText(g, '5 Isolated Voices', (scopeX0 + scopeX1) * 0.5, 796, 22, 'anchor', {
        color: P.gold,
        a: goalIn,
        weight: 700,
      });
    }
  }
}

// ===========================================================================
// s07 (#31) · ica_unmixing_matrix (2614f) — Act 4 Cinema v3 Visual Showpiece!
// ===========================================================================
function icaUnmixingMatrix(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tIca = on(b, 'icaName', 42);
  const tCh13 = on(b, 'ch13', 40);
  const tSrc = on(b, 'sourceS', 46);
  const wMix = on(b, 'mixEq', 48);
  const tMixMat = on(b, 'mixMat', 44);
  const tUnmixW = on(b, 'unmixW', 62);
  const wUnmix = on(b, 'unmixEq', 48);
  const tClean = on(b, 'cleanVoice', 58);

  const timeSec = b.frame / 60;

  // --- TOP MASTER EQUATION ROW (Pure Black Velvet, ZERO PPT header!) ---
  if (wMix > 0.005) {
    g.tex(`\\textcolor{${P.lightCyan}}{x} = \\textcolor{${P.coral}}{A}\\,\\textcolor{${P.white}}{s}`, 495, 126, 50, 'formula', {a: clamp(wMix * 1.6), write: wMix, glow: 10});
  }
  if (tUnmixW > 0.1) {
    const arA = ease((tUnmixW - 0.1) / 0.5);
    g.line([820, 126, 1100, 126], P.gold, 2.8, arA * 0.92, true, false, false, 10);
    g.tex(`\\textcolor{${P.gold}}{W = A^{-1}}`, 960, 92, 32, 'formula', {a: arA, glow: 10});
  }
  if (wUnmix > 0.005) {
    g.tex(`\\textcolor{${P.green}}{s} = \\textcolor{${P.gold}}{W}\\,\\textcolor{${P.lightCyan}}{x}`, 1435, 126, 50, 'formula', {a: clamp(wUnmix * 1.6), write: wUnmix, glow: 12});
  }

  // --- STAGE 1 (Left): 5 Tangled Mixed Microphone Waveforms x_1..x_5 ---
  const leftX0 = 120;
  const leftX1 = 555;
  const leftW = leftX1 - leftX0;
  const trackYs = [245, 358, 471, 584, 697];

  for (let i = 0; i < 5; i++) {
    const cy = trackYs[i];
    const rowA = intro * mix(0.75, 1.0, Math.max(tSrc, wMix));
    g.line([leftX0, cy, leftX1, cy], P.axis, 1.1, rowA * 0.42, false, i === 0 || i === 4);

    const pts: Point[] = [];
    const steps = 88;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const val = mixedMicWave(i, u, timeSec);
      pts.push([leftX0 + u * leftW, cy - val * 37]);
    }
    g.path(pts, P.lightCyan, 2.4, rowA * 0.92, i === 0 || i === 4, false, 8);
    g.tex(`\\textcolor{${P.lightCyan}}{x_${i + 1}}`, leftX0 - 26, cy, 28, 'formula', {
      a: rowA * 0.95,
      align: 'right',
    });
  }
  safeText(g, 'Mixed Audio', (leftX0 + leftX1) * 0.5, 774, 22, 'gloss', {
    color: P.lightCyan,
    a: intro * 0.9,
  });

  // --- STAGE 2 (Center): Luminous 5x5 Matrix Prism (A -> W = A^{-1}) ---
  const matX = 768;
  const matY = 278;
  const matSz = 384;
  const cellSz = matSz / 5;

  if (tUnmixW > 0.05) {
    g.zoomRibbon([890, 1030, 154], [matX + 35, matX + matSz - 35, matY - 14], P.gold, {
      fill2: P.cyan,
      line: P.gold,
      st: 1.4,
      a: ease((tUnmixW - 0.05) / 0.65) * 0.72,
      fillAlpha: 0.14,
      main: false,
    });
  }

  const leftConeA = intro * mix(0.45, 0.88, Math.max(wMix, tUnmixW));
  g.poly(
    [
      [leftX1 + 8, trackYs[0] - 28],
      [matX - 18, matY + 12],
      [matX - 18, matY + matSz - 12],
      [leftX1 + 8, trackYs[4] + 28],
    ],
    {fill: P.blue, fill2: P.cyan, a: leftConeA, fillAlpha: 0.12, main: false},
  );
  for (let i = 0; i < 5; i++) {
    const sy = trackYs[i];
    const ty = matY + (i + 0.5) * cellSz;
    g.bezier([leftX1 + 8, sy], [leftX1 + 82, sy], [matX - 88, ty], [matX - 16, ty], P.lightCyan, {
      st: 2.2,
      a: leftConeA * 0.72,
      t: intro,
      glow: 6,
    });
  }

  const outFlow = Math.max(tUnmixW * 0.85, wUnmix, tClean);
  const rightX0 = 1365;
  const rightX1 = 1800;
  const rightW = rightX1 - rightX0;

  if (outFlow > 0.01) {
    g.poly(
      [
        [matX + matSz + 18, matY + 12],
        [rightX0 - 12, trackYs[0] - 28],
        [rightX0 - 12, trackYs[4] + 28],
        [matX + matSz + 18, matY + matSz - 12],
      ],
      {fill: P.gold, fill2: P.green, a: outFlow, fillAlpha: 0.11, main: false},
    );
    for (let j = 0; j < 5; j++) {
      const sy = matY + (j + 0.5) * cellSz;
      const ty = trackYs[j];
      const col = SPEAKER_COLORS[j];
      g.bezier(
        [matX + matSz + 18, sy],
        [matX + matSz + 88, sy],
        [rightX0 - 92, ty],
        [rightX0 - 20, ty],
        col,
        {
          st: 2.8,
          a: outFlow * 0.92,
          t: clamp(outFlow * 1.15),
          arrow: true,
          glow: 10,
          main: j === 0 || j === 4,
        },
      );
    }
  }

  // Luminous 5x5 Matrix Heatmap Prism: Mixing Matrix A -> Unmixing Matrix W = A^{-1}
  const [matAAlpha, matWAlpha] = crossfade(tUnmixW);
  const prismA = intro * mix(0.65, 1.0, Math.max(tIca, tMixMat, tUnmixW));

  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const cx = matX + c * cellSz + 4;
      const cy = matY + r * cellSz + 4;
      const cw = cellSz - 8;
      const ch = cellSz - 8;
      const isDiag = r === c;

      if (matAAlpha > 0.01) {
        const valA = ICA_MIX_A[r][c];
        g.gradRect([cx, cy, cw, ch], isDiag ? P.coral : P.orange, P.purple, {
          dir: 'y',
          line: isDiag ? P.coral : P.axis,
          st: isDiag ? 1.5 : 0.8,
          a: prismA * matAAlpha * mix(0.22, 0.88, valA),
          glow: isDiag ? 8 * matAAlpha : 0,
          main: r === 0 || r === 4,
        });
        if (isDiag || Math.abs(r - c) === 1) {
          g.text(valA.toFixed(2), cx + cw * 0.5, cy + ch * 0.5, 20, 'number', {
            color: P.white,
            a: prismA * matAAlpha * (isDiag ? 0.95 : 0.62),
            weight: isDiag ? 700 : 400,
          });
        }
      }

      if (matWAlpha > 0.01) {
        const valW = ICA_UNMIX_W[r][c];
        const mag = clamp(Math.abs(valW) / 1.65);
        if (valW >= 0) {
          g.gradRect([cx, cy, cw, ch], P.gold, P.cyan, {
            dir: 'y',
            line: P.gold,
            st: 1.8,
            a: prismA * matWAlpha * mix(0.35, 0.92, mag),
            glow: 12 * matWAlpha,
            main: r === 0 || r === 4,
          });
        } else {
          g.gradRect([cx, cy, cw, ch], P.purple, P.blue, {
            dir: 'y',
            line: P.lightCyan,
            st: 0.9,
            a: prismA * matWAlpha * mix(0.20, 0.72, mag),
            main: r === 0 || r === 4,
          });
        }
        if (isDiag || Math.abs(r - c) === 1) {
          g.text(valW.toFixed(2), cx + cw * 0.5, cy + ch * 0.5, 20, 'number', {
            color: isDiag ? P.white : P.lightCyan,
            a: prismA * matWAlpha * (isDiag ? 0.98 : 0.78),
            weight: isDiag ? 700 : 400,
          });
        }
      }
    }
  }

  drawBracket(g, matX - 10, matY - 6, matY + matSz + 6, 'left', {
    color: P.white,
    st: 3.0,
    a: prismA * 0.95,
    hook: 18,
    glow: 10,
    main: true,
  });
  drawBracket(g, matX + matSz + 10, matY - 6, matY + matSz + 6, 'right', {
    color: P.white,
    st: 3.0,
    a: prismA * 0.95,
    hook: 18,
    glow: 10,
    main: true,
  });
  if (matAAlpha > 0.01) {
    g.rect([matX - 4, matY - 4, matSz + 8, matSz + 8], P.coral, 1.6, prismA * matAAlpha * 0.65, false, false, 10);
  }
  if (matWAlpha > 0.01) {
    g.rect([matX - 4, matY - 4, matSz + 8, matSz + 8], P.gold, 2.0, prismA * matWAlpha * 0.85, false, false, 14);
  }

  // Mutually exclusive minimal matrix label directly below prism
  const [lblAOut, lblWIn] = phaseSwap(tUnmixW);
  if (prismA * lblAOut > 0.01) {
    safeText(g, 'Mixing Matrix A', 960, 720, 24, 'anchor', {
      color: P.coral,
      a: prismA * lblAOut,
      weight: 700,
    });
  }
  if (lblWIn > 0.01) {
    safeText(g, 'Unmixing Matrix W', 960, 720, 24, 'anchor', {
      color: P.gold,
      a: lblWIn,
      weight: 700,
    });
  }

  // --- STAGE 3 (Right): 5 Crystal-Clear Separated Pure Voices s_1..s_5 ---
  const pureA = Math.max(tUnmixW * 0.55, wUnmix, tClean);
  if (pureA > 0.01) {
    for (let j = 0; j < 5; j++) {
      const cy = trackYs[j];
      const col = SPEAKER_COLORS[j];
      const chA = ease((pureA - j * 0.07) / 0.65);
      if (chA <= 0.005) continue;

      g.line([rightX0, cy, rightX1, cy], P.axis, 1.1, chA * 0.42, false, j === 0 || j === 4);

      const pts: Point[] = [];
      const steps = 88;
      const drawT = clamp(chA * 1.15);
      const maxS = Math.max(2, Math.floor(steps * drawT));
      for (let s = 0; s <= maxS; s++) {
        const u = s / steps;
        const val = pureVoiceWave(j, u, timeSec);
        pts.push([rightX0 + u * rightW, cy - val * 39]);
      }
      g.path(pts, col, 3.0, chA * 0.98, j === 0 || j === 4, false, mix(8, 14, tClean));
      g.tex(`\\textcolor{${col}}{\\hat{s}_${j + 1}}`, rightX1 + 26, cy, 28, 'formula', {
        a: chA * 0.98,
        align: 'left',
        glow: 8,
      });
    }
    safeText(g, 'Pure Voices', (rightX0 + rightX1) * 0.5, 774, 22, 'anchor', {
      color: P.green,
      a: pureA * 0.96,
    });
  }

  // Subtle academic source credit at bottom-left
  if (tCh13 > 0.05) {
    safeText(g, 'CS229 Notes · Ch. 13 · ICA', 120, 838, 19, 'source', {
      color: P.gloss,
      a: tCh13 * 0.72,
      align: 'left',
    });
  }
}

// ===========================================================================
// s08 (#32) · unlabeled_text_and_value (2719f) — 3D Word Vectors + Value Bars!
// ===========================================================================
function unlabeledTextAndValue(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tWeb = on(b, 'webText', 42);
  const tAnalogy = on(b, 'analogy', 46);
  const tKing = on(b, 'kingQueen', 64);
  const tTokyo = on(b, 'tokyoUs', 64);
  const tJudge = on(b, 'ngJudge', 48);
  const tSup = on(b, 'supValue', 62);
  const tUnsup = on(b, 'unsupFront', 62);

  const shiftLeft = tJudge;
  const stageCx = mix(960, 560, shiftLeft);
  const camScale = mix(1060, 740, shiftLeft);

  const yaw = -0.58 + (b.frame / 2719) * 0.36;
  const cam = makeCam3D({
    yaw,
    pitch: 0.24,
    dist: 5.8,
    cx: stageCx,
    cy: 458,
    scale: camScale,
    target: [0.05, 0.0, 0.14],
  });

  // Top floating semantic vector analogy equation (NO PPT header!)
  if (tAnalogy > 0.005 && tKing > 0.15) {
    const eqX = mix(960, 560, shiftLeft);
    const ka = ease((tKing - 0.15) / 0.6);
    g.tex(`\\textcolor{${P.gold}}{v_{\\text{king}}} - \\textcolor{${P.cyan}}{v_{\\text{man}}} + \\textcolor{${P.cyan}}{v_{\\text{woman}}} \\approx \\textcolor{${P.gold}}{v_{\\text{queen}}}`, eqX, 118, 34, 'formula', {a: ka * 0.96, glow: 8});
  }

  // 3D Semantic Space Floor Grid & Axes
  const gridHalfX = mix(2.2, 1.85, shiftLeft);
  const gridHalfY = mix(1.15, 1.10, shiftLeft);
  drawGrid3D(g, cam, {
    xRange: [-gridHalfX, gridHalfX],
    yRange: [-gridHalfY, gridHalfY],
    z: -0.72,
    stepX: gridHalfX / 3,
    stepY: gridHalfY / 2,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.26,
    borderAlpha: intro * 0.68,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-gridHalfX, gridHalfX],
    yRange: [-gridHalfY, gridHalfY],
    zRange: [-0.72, 1.28],
    origin: [-gridHalfX, -gridHalfY, -0.72],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.58,
    main: true,
  });

  // 34 ambient unlabeled corpus vocabulary stars
  const starA = Math.max(intro * 0.5, tWeb);
  for (const p3 of CORPUS_STARS_3D) {
    const pr = cam.project(p3);
    if (!pr.visible || pr.y < 175 || pr.y > 835 || pr.x < 65 || pr.x > 1130 + (1 - shiftLeft) * 680) continue;
    g.dot(pr.x, pr.y, 2.4, P.lightCyan, starA * 0.38, false, 4);
  }

  const drawParallelogram3D = (
    pA: Vec3,
    pB: Vec3,
    pC: Vec3,
    pD: Vec3,
    colMain: string,
    colAlt: string,
    prog: number,
  ) => {
    if (prog <= 0.005) return;
    const sA = cam.project(pA);
    const sB = cam.project(pB);
    const sC = cam.project(pC);
    const sD = cam.project(pD);
    if (!sA.visible || !sB.visible || !sC.visible || !sD.visible) return;

    g.poly(
      [
        [sA.x, sA.y],
        [sB.x, sB.y],
        [sD.x, sD.y],
        [sC.x, sC.y],
      ],
      {fill: colMain, fill2: colAlt, a: prog, fillAlpha: 0.14, main: true},
    );

    g.line([sA.x, sA.y, sC.x, sC.y], colAlt, 1.6, prog * 0.52, false, false, true);
    g.line([sB.x, sB.y, sD.x, sD.y], colAlt, 1.6, prog * 0.52, false, false, true);

    const abX = mix(sA.x, sB.x, prog);
    const abY = mix(sA.y, sB.y, prog);
    const cdX = mix(sC.x, sD.x, prog);
    const cdY = mix(sC.y, sD.y, prog);
    g.line([sA.x, sA.y, abX, abY], colMain, 3.4, prog, true, true, false, 12);
    g.line([sC.x, sC.y, cdX, cdY], colAlt, 3.4, prog, true, true, false, 12);
  };

  drawParallelogram3D(
    WORD_VECS_3D[0].pos,
    WORD_VECS_3D[1].pos,
    WORD_VECS_3D[2].pos,
    WORD_VECS_3D[3].pos,
    P.cyan,
    P.gold,
    tKing,
  );

  drawParallelogram3D(
    WORD_VECS_3D[4].pos,
    WORD_VECS_3D[5].pos,
    WORD_VECS_3D[6].pos,
    WORD_VECS_3D[7].pos,
    P.green,
    P.purple,
    tTokyo,
  );

  const labelOffsets: readonly (readonly [number, number, 'left' | 'right' | 'center'])[] = [
    [-18, -14, 'right'], // Man (cleanly above-left of cyan dot, clear of z-axis & Washington DC!)
    [18, -16, 'left'], // Woman
    [-18, -22, 'right'], // King
    [18, -22, 'left'], // Queen
    [-18, 22, 'right'], // Tokyo
    [18, 22, 'left'], // Japan
    [-18, -22, 'right'], // Washington DC (cleanly above-left of dot, clear of floor grid!)
    [18, 16, 'left'], // US
  ];

  WORD_VECS_3D.forEach((w, idx) => {
    const wa = w.pair === 0 ? tKing : tTokyo;
    if (wa <= 0.01) return;
    const pr = cam.project(w.pos);
    if (!pr.visible || pr.y > 845) return;
    const col = w.pair === 0 ? (idx < 2 ? P.cyan : P.gold) : idx < 6 ? P.green : P.purple;
    drawGlowDot(g, pr.x, pr.y, 8.2, col, {a: wa, glow: 12, coreRatio: 0.45, main: true});
    const [ox, oy, align] = labelOffsets[idx];
    safeText(g, w.en, pr.x + ox, pr.y + oy, 22, 'anchor', {
      color: col,
      a: wa * 0.96,
      align,
      weight: 700,
      minX: 52,
      maxX: shiftLeft > 0.5 ? 1130 : 1860,
    });
  });

  // Subtle vertical separator when right Economic Value stage opens
  if (tJudge > 0.05) {
    g.line([1155, 175, 1155, 795], P.axis, 1.2, tJudge * 0.34, false, false, true);
  }

  // --- RIGHT STAGE: Clean Pragmatic Industry Value Comparison (ZERO cluttered prose!) ---
  if (tJudge > 0.005) {
    const barX = 1215;

    // Upper Bar: Unsupervised Learning — Research Frontier
    if (tUnsup > 0.005) {
      const uY = 328;
      const uW = 365 * tUnsup;
      const uH = 64;
      safeText(g, 'Unsupervised', barX, uY - 34, 24, 'anchor', {
        color: P.purple,
        a: tUnsup,
        align: 'left',
        weight: 700,
      });
      g.gradRect([barX, uY, uW, uH], P.purple, P.gold, {
        dir: 'x',
        line: P.gold,
        st: 2.0,
        a: tUnsup * 0.92,
        glow: 12,
        main: true,
      });
      const tipX = barX + uW;
      const tipY = uY + uH * 0.5;
      const unsupF = cueFrame(b, 'unsupFront');
      for (let k = 0; k < 3; k++) {
        const rp = (((b.frame - unsupF) / 70 + k / 3) % 1 + 1) % 1;
        const rr = 14 + rp * 64;
        const ra = tUnsup * (1 - rp) * 0.72;
        if (ra > 0.01) {
          drawRing(g, tipX, tipY, rr, P.gold, {st: 2.0, a: ra, glow: 8});
        }
      }
      drawGlowDot(g, tipX, tipY, 7.5, P.gold, {a: tUnsup, glow: 14});
      safeText(g, 'Research Frontier', barX, uY + uH + 34, 21, 'gloss', {
        color: P.gold,
        a: tUnsup * 0.94,
        align: 'left',
      });
    }

    // Lower Bar: Supervised Learning — Primary Economic Value
    if (tSup > 0.005) {
      const sY = 582;
      const sW = 610 * tSup;
      const sH = 80;
      safeText(g, 'Supervised', barX, sY - 34, 24, 'anchor', {
        color: P.cyan,
        a: tSup,
        align: 'left',
        weight: 700,
      });
      g.gradRect([barX, sY, sW, sH], P.cyan, P.green, {
        dir: 'x',
        line: P.lightCyan,
        st: 2.2,
        a: tSup * 0.94,
        glow: 12,
        main: true,
      });
      safeText(g, 'Economic Value', barX, sY + sH + 34, 21, 'gloss', {
        color: P.green,
        a: tSup * 0.95,
        align: 'left',
      });
    }
  }
}

// ===========================================================================
// Exported Act 4 Painter Map
// ===========================================================================
const scenes: Record<string, Draw> = {
  unlabeled_data_kmeans: unlabeledDataKmeans,
  google_news_clustering: googleNewsClustering,
  genes_and_clusters: genesAndClusters,
  social_market_galaxies: socialMarketGalaxies,
  not_just_clustering: notJustClustering,
  cocktail_party_setup: cocktailPartySetup,
  ica_unmixing_matrix: icaUnmixingMatrix,
  unlabeled_text_and_value: unlabeledTextAndValue,
};

export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
