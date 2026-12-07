// Stanford CS229 L01 · Act 4 (Unsupervised Learning) — Refined 3B1B Cinema v3 Implementation.
// 8 scenes: Unlabeled Data & K-Means Centroids, Google News BP Macondo Clustering,
// Gene Microarray & Compute Clusters, Social/Market/3D Galaxies (Andrew Moore),
// Student Q&A "Unsupervised != Clustering", Cocktail Party 5-Speaker Acoustic Setup,
// ICA Mixing x = As & Unmixing Matrix Prism s = Wx, 3D Word Vector Analogies & Economic Value.
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  bilingualAnchor,
  breatheCam,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCross,
  drawGlowDot,
  drawRing,
  on,
  onAt,
  phaseSwap,
  safeText,
  windowAt,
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
// s01 (#25) · unlabeled_data_kmeans (1858f)
// ===========================================================================
const KMEANS_AX = createAxes2D({
  x0: 135,
  y0: 755,
  x1: 1055,
  y1: 160,
  xRange: [0, 1],
  yRange: [15, 85],
});

function unlabeledDataKmeans(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.5);
  const tErase = on(b, 'eraseLabels', 64);
  const wUnlab = on(b, 'unlabeledX', 48);
  const tUnlab = on(b, 'unlabeledX', 40);
  const tNoTeach = on(b, 'noTeacher', 44);
  const tStruct = on(b, 'structure', 48);
  const tTwo = on(b, 'twoClusters', 52);
  const tKmeans = on(b, 'kmeans', 46);
  const wAssign = on(b, 'assignMu', 48);
  const wRecomp = on(b, 'recompute', 48);

  // Smooth 3-iteration K-means schedule (pure floating-point continuous motion, zero hard snaps!)
  // Iter 0 (init drop): 1320..1385
  // Iter 1 (assign -> move): assign 1390..1455, move1 1455..1545
  // Iter 2 (assign -> move): assign 1555..1615, move2 1625..1715
  // Iter 3 (lock & breathe): 1715..1858
  const tCentDrop = onAt(b, 1325, 48);
  const tMove1 = onAt(b, 1450, 82);
  const tMove2 = onAt(b, 1625, 80);
  const moveProg = (tMove1 + tMove2) / 3; // maps cleanly over indices 0 -> 1 -> 2
  const mu1Data = samplePath2D(KMEANS_MU1_PATH, moveProg);
  const mu2Data = samplePath2D(KMEANS_MU2_PATH, moveProg);
  const mu1Px: Point = [KMEANS_AX.px(mu1Data[0]), KMEANS_AX.py(mu1Data[1])];
  const mu2Px: Point = [KMEANS_AX.px(mu2Data[0]), KMEANS_AX.py(mu2Data[1])];

  // Smooth clustering tint ramp (starts gentle after centroids land)
  const tAssignColor = onAt(b, 1395, 68);

  // 2D Coordinate Axes (recalling Act 2's 2D tumor scatter)
  drawAxes2D(g, KMEANS_AX, {
    a: intro,
    xTicks: [],
    yTicks: [],
    gridAlpha: 0,
    main: true,
  });
  g.tex(`\\textcolor{${P.gloss}}{x_1}`, KMEANS_AX.x1 + 36, KMEANS_AX.y0, 30, 'formula', {
    a: intro * 0.9,
    align: 'left',
  });
  g.tex(`\\textcolor{${P.gloss}}{x_2}`, KMEANS_AX.x0, KMEANS_AX.y1 - 36, 30, 'formula', {
    a: intro * 0.9,
  });

  // Translucent soft nebula halos hinting at "two natural clusters" before K-means formalization
  const nebulaA = tTwo * (1 - 0.55 * tAssignColor);
  if (nebulaA > 0.005) {
    const c1x = KMEANS_AX.px(0.31);
    const c1y = KMEANS_AX.py(36.5);
    const c2x = KMEANS_AX.px(0.70);
    const c2y = KMEANS_AX.py(61.0);
    drawRing(g, c1x, c1y, 178, P.cyan, {st: 2.0, a: nebulaA * 0.42, glow: 12});
    drawRing(g, c2x, c2y, 182, P.green, {st: 2.0, a: nebulaA * 0.42, glow: 12});
  }

  // Dynamic Voronoi perpendicular bisector & soft half-space tints tracking (mu1, mu2) in real time!
  if (tAssignColor > 0.01) {
    const mx = (mu1Px[0] + mu2Px[0]) * 0.5;
    const my = (mu1Px[1] + mu2Px[1]) * 0.5;
    const vx = mu2Px[0] - mu1Px[0];
    const vy = mu2Px[1] - mu1Px[1];
    // Perpendicular direction (-vy, vx)
    const len = Math.hypot(vx, vy) || 1;
    const px = -vy / len;
    const py = vx / len;

    // Intersect line (mx + s*px, my + s*py) with KMEANS_AX box [x0,x1]x[y1,y0]
    const clipPts: Point[] = [];
    const xMin = KMEANS_AX.x0 + 8;
    const xMax = KMEANS_AX.x1 - 8;
    const yTop = KMEANS_AX.y1 + 8;
    const yBot = KMEANS_AX.y0 - 8;
    const tryS = (s: number) => {
      const ix = mx + s * px;
      const iy = my + s * py;
      if (ix >= xMin - 0.5 && ix <= xMax + 0.5 && iy >= yTop - 0.5 && iy <= yBot + 0.5) {
        clipPts.push([clamp((ix - xMin) / (xMax - xMin)) * (xMax - xMin) + xMin,
                      clamp((iy - yTop) / (yBot - yTop)) * (yBot - yTop) + yTop]);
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
      // Pick the two most distant clipped boundary intersections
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
      // Subtle translucent Voronoi shading on each side of the bisector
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
        g.poly(poly1, {fill: P.cyan, a: tAssignColor, fillAlpha: 0.065, main: false});
      }
      if (poly2.length >= 3) {
        g.poly(poly2, {fill: P.green, a: tAssignColor, fillAlpha: 0.065, main: false});
      }
      g.line([bestA[0], bestA[1], bestB[0], bestB[1]], P.gold, 2.4, tAssignColor * 0.72, false, false, true, 6);
    }
  }

  // 14 data points: smoothly morph from labeled O / x -> pure luminous white unlabeled dots -> Voronoi cluster glow!
  const [symA, dotA] = crossfade(tErase);
  KMEANS_POINTS.forEach(([size, age, origLabel], idx) => {
    const sx = KMEANS_AX.px(size);
    const sy = KMEANS_AX.py(age);
    const appear = ease((intro - idx * 0.025) / 0.65);
    if (appear <= 0.005) return;

    // Layer 1: Original supervised symbols O / x fading away at eraseLabels
    if (symA > 0.01) {
      if (origLabel === 0) {
        drawRing(g, sx, sy, 13, P.cyan, {st: 3.1, a: appear * symA, glow: 8, main: true});
      } else {
        drawCross(g, sx, sy, 13, P.coral, {st: 3.3, a: appear * symA, glow: 8, main: true});
      }
    }

    // Layer 2: Pure white unlabeled star dots smoothly crossfading into cluster 1 (cyan) or cluster 2 (green)
    if (dotA > 0.01) {
      // Soft continuous distance membership (zero 1-frame snap even as bisector sweeps across!)
      const d1 = Math.hypot((sx - mu1Px[0]) / 240, (sy - mu1Px[1]) / 240);
      const d2 = Math.hypot((sx - mu2Px[0]) / 240, (sy - mu2Px[1]) / 240);
      const pCluster2 = 1 / (1 + Math.exp(-(d1 - d2) * 10));
      const pCluster1 = 1 - pCluster2;

      const whiteA = appear * dotA * (1 - tAssignColor * 0.88);
      const c1A = appear * dotA * tAssignColor * pCluster1;
      const c2A = appear * dotA * tAssignColor * pCluster2;

      // Subtle assignment tether lines from each point to its centroid during assign steps
      if (tAssignColor > 0.05) {
        if (pCluster1 > 0.15) {
          g.line([sx, sy, mu1Px[0], mu1Px[1]], P.cyan, 1.3, c1A * 0.34, false, false, true);
        }
        if (pCluster2 > 0.15) {
          g.line([sx, sy, mu2Px[0], mu2Px[1]], P.green, 1.3, c2A * 0.34, false, false, true);
        }
      }

      const pulseR = 8.6 + 1.4 * tStruct * Math.sin(b.frame * 0.045 + idx * 0.7);
      if (whiteA > 0.01) {
        drawGlowDot(g, sx, sy, pulseR, P.white, {a: whiteA, glow: 9, coreRatio: 0.45, main: true});
      }
      if (c1A > 0.01) {
        drawGlowDot(g, sx, sy, 9.2, P.cyan, {a: c1A, glow: 11, coreRatio: 0.38, main: true});
      }
      if (c2A > 0.01) {
        drawGlowDot(g, sx, sy, 9.2, P.green, {a: c2A, glow: 11, coreRatio: 0.38, main: true});
      }
    }
  });

  // Centroid motion trails & luminous crosshair stars mu_1, mu_2
  if (tCentDrop > 0.005) {
    // Delicate dotted migration trails showing centroid convergence path
    const mu1InitPx: Point = [KMEANS_AX.px(KMEANS_MU1_PATH[0][0]), KMEANS_AX.py(KMEANS_MU1_PATH[0][1])];
    const mu2InitPx: Point = [KMEANS_AX.px(KMEANS_MU2_PATH[0][0]), KMEANS_AX.py(KMEANS_MU2_PATH[0][1])];
    if (tMove1 > 0.02) {
      g.line([mu1InitPx[0], mu1InitPx[1], mu1Px[0], mu1Px[1]], P.cyan, 2.0, tMove1 * 0.55, false, false, true);
      g.line([mu2InitPx[0], mu2InitPx[1], mu2Px[0], mu2Px[1]], P.green, 2.0, tMove1 * 0.55, false, false, true);
      g.dot(mu1InitPx[0], mu1InitPx[1], 4.2, P.cyan, tMove1 * 0.45);
      g.dot(mu2InitPx[0], mu2InitPx[1], 4.2, P.green, tMove1 * 0.45);
    }

    const dropScale = mix(1.5, 1.0, tCentDrop);
    drawCentroidStar(g, mu1Px[0], mu1Px[1], 16 * dropScale, P.cyan, {a: tCentDrop, glow: 14, main: true});
    drawCentroidStar(g, mu2Px[0], mu2Px[1], 16 * dropScale, P.green, {a: tCentDrop, glow: 14, main: true});

    g.tex(`\\textcolor{${P.gold}}{\\mu_1}`, mu1Px[0] - 28, mu1Px[1] - 32, 30, 'formula', {
      a: tCentDrop,
      glow: 10,
    });
    g.tex(`\\textcolor{${P.gold}}{\\mu_2}`, mu2Px[0] + 30, mu2Px[1] - 32, 30, 'formula', {
      a: tCentDrop,
      glow: 10,
    });
  }

  // --- Right Floating Mathematical Stage (Pure Black Velvet, ZERO Cards!) ---
  const rx = 1475;
  if (tUnlab > 0.005) {
    bilingualAnchor(g, 'Unsupervised Learning', '无监督学习 · 无标签数据', rx, 175, tUnlab, {
      size: 25,
      enColor: P.lightCyan,
      zhColor: P.gloss,
      weight: 700,
    });
  }
  if (wUnlab > 0.005) {
    g.tex(`\\mathcal{D} = \\left\\{\\, \\textcolor{${P.white}}{x^{(1)}},\\; \\textcolor{${P.white}}{x^{(2)}},\\; \\dots,\\; \\textcolor{${P.white}}{x^{(n)}} \\,\\right\\}`, rx, 268, 36, 'formula', {a: clamp(wUnlab * 1.6), write: wUnlab, glow: 10});
  }

  // Gently struck-out y^{(i)} contrast ("No teacher tells you 0 or 1")
  const noTeachA = tNoTeach * (1 - 0.38 * tKmeans);
  if (noTeachA > 0.005) {
    g.tex(`\\textcolor{${P.axis}}{y^{(i)} \\in \\{0, 1\\}}`, rx, 356, 30, 'formula', {a: noTeachA * 0.78});
    g.line([rx - 95, 362, rx + 95, 350], P.coral, 2.8, noTeachA * 0.9, false, true, false, 8);
    safeText(g, '无标签 · No Labels', rx, 402, 21, 'gloss', {color: P.coral, a: noTeachA * 0.92});
  }

  // K-Means Clustering equations blooming cleanly below y = 475 with generous vertical breathing room
  if (tKmeans > 0.005) {
    bilingualAnchor(g, 'K-Means Clustering', 'K均值聚类 · 交替迭代', rx, 476, tKmeans, {
      size: 25,
      enColor: P.gold,
      zhColor: P.white,
      weight: 700,
    });
  }
  if (wAssign > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{c^{(i)}} := \\arg\\min_{j} \\left\\|\\, x^{(i)} - \\textcolor{${P.gold}}{\\mu_j} \\,\\right\\|^2`, rx, 566, 34, 'formula', {a: clamp(wAssign * 1.6), write: wAssign, glow: 10});
    safeText(g, '指派最近簇中心 · Assign', rx, 636, 20, 'gloss', {
      color: P.cyan,
      a: ease((wAssign - 0.3) / 0.7) * 0.92,
    });
  }
  if (wRecomp > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\mu_j} := \\frac{\\sum_{i=1}^{n} \\mathbf{1}\\{c^{(i)} = j\\}\\, x^{(i)}}{\\sum_{i=1}^{n} \\mathbf{1}\\{c^{(i)} = j\\}}`, rx, 738, 34, 'formula', {a: clamp(wRecomp * 1.6), write: wRecomp, glow: 10});
    safeText(g, '重算簇均值 · Update Centroids', rx, 818, 20, 'gloss', {
      color: P.green,
      a: ease((wRecomp - 0.3) / 0.7) * 0.92,
    });
  }
}

// ===========================================================================
// s02 (#26) · google_news_clustering (1622f)
// ===========================================================================
function googleNewsClustering(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tGnews = on(b, 'gnews', 40);
  const tCrawl = on(b, 'crawl', 56);
  const tNoLab = on(b, 'noLabels', 40);
  const tClust = on(b, 'autoCluster', 86);
  const tBp = on(b, 'bpEvent', 56);
  const tMedia = on(b, 'mediaNodes', 54);
  const tCmp = on(b, 'compareView', 48);

  // Subtle camera push toward the hero BP Macondo Oil Spill cluster
  const push = tBp * 0.032;
  breatheCam(g, b, {
    scale: 1 + push,
    dx: -tBp * 24,
    ampScale: 0.004,
    ampY: 1.6,
    pivot: [1080, 445],
  });

  // 3 Cluster gravitational centers
  const centers: readonly Point[] = [
    [1045, 448], // 0: BP Macondo Oil Spill (hero golden cluster)
    [1610, 265], // 1: Tech & Science (cyan cluster)
    [1600, 645], // 2: World Economy (purple cluster)
  ];
  const clusterColors: readonly string[] = [P.gold, P.cyan, P.purple];

  // Top understated bilingual anchor (NO PPT header bar!)
  if (tGnews > 0.005) {
    bilingualAnchor(g, 'Google News', '每日全网新闻自动聚合', 960, 112, tGnews, {
      size: 28,
      enColor: P.lightCyan,
      zhColor: P.white,
      weight: 700,
    });
  }

  // Left web-crawler ingress stream guide (subtle flowing arcs from left edge -> cluster space)
  const streamDim = mix(1, 0.35, tBp);
  for (let lane = 0; lane < 5; lane++) {
    const sy = 210 + lane * 120;
    const targetC = centers[lane % 3];
    g.bezier(
      [90, sy],
      [340, sy + (lane - 2) * 14],
      [620, mix(sy, targetC[1], 0.55)],
      [targetC[0] - 115, targetC[1]],
      P.blue,
      {
        st: 1.5,
        a: intro * mix(0.2, 0.45, tCrawl) * streamDim,
        t: clamp(intro * 0.5 + tCrawl * 0.5),
        dashed: true,
        main: lane === 0 || lane === 4,
      },
    );
  }
  safeText(g, '数万篇每日新闻 · Unlabeled Stream', 255, 792, 21, 'gloss', {
    color: P.lightCyan,
    a: Math.max(intro * 0.7, tCrawl) * streamDim,
  });

  // Zero-manual-label badge subtly placed on left stream
  if (tNoLab > 0.005) {
    safeText(g, '0 人工标签 · Zero Manual Tags', 255, 162, 21, 'anchor', {
      color: P.green,
      a: tNoLab * mix(0.95, 0.45, tBp),
    });
  }

  // Cluster halo rings blooming as articles converge
  if (tClust > 0.05) {
    const haloBase = ease((tClust - 0.05) / 0.7);
    centers.forEach(([cx, cy], ci) => {
      const spot = ci === 0 ? 1 : mix(0.88, 0.28, tBp);
      const rad = ci === 0 ? mix(145, 225, tBp) : 118;
      const col = clusterColors[ci];
      drawRing(g, cx, cy, rad, col, {
        st: ci === 0 ? 2.8 : 1.8,
        a: haloBase * spot * (ci === 0 ? 0.75 : 0.48),
        glow: ci === 0 ? 14 : 6,
        main: true,
      });
      if (ci === 0) {
        // Inner golden core aura
        drawRing(g, cx, cy, 62, P.gold, {st: 2.0, a: haloBase * 0.55, glow: 12});
        drawGlowDot(g, cx, cy, 12, P.gold, {a: haloBase * 0.95, glow: 16, coreRatio: 0.45});
      } else {
        drawGlowDot(g, cx, cy, 7, col, {a: haloBase * spot * 0.8, glow: 8});
      }
    });

    // Secondary cluster subtle labels
    const secSpot = haloBase * mix(0.85, 0.30, tBp);
    safeText(g, '科技与AI · Tech', centers[1][0], centers[1][1] - 138, 20, 'gloss', {
      color: P.cyan,
      a: secSpot,
    });
    safeText(g, '全球经济 · Economy', centers[2][0], centers[2][1] + 138, 20, 'gloss', {
      color: P.purple,
      a: secSpot,
    });
  }

  // 36 news article luminous particles migrating smoothly from left stream -> cluster orbits!
  NEWS_ARTICLES.forEach((art, idx) => {
    const appear = ease((Math.max(intro * 0.45, tCrawl) - (idx / 36) * 0.45) / 0.55);
    if (appear <= 0.005) return;

    const cT = ease((tClust - (idx % 12) * 0.03) / 0.72);
    const [cx, cy] = centers[art.cluster];
    // Expand hero BP cluster slightly at bpEvent so outlet labels have generous breathing room
    const radScale = art.cluster === 0 ? mix(1.0, 1.48, tBp) : 1.0;
    const orbitDrift = Math.sin(b.frame * 0.015 + idx * 0.8) * 0.06;
    const targetX = cx + Math.cos(art.angle + orbitDrift) * art.radius * radScale;
    const targetY = cy + Math.sin(art.angle + orbitDrift) * art.radius * radScale * 0.86;

    const px = mix(art.startX, targetX, cT);
    const py = mix(art.startY, targetY, cT);
    const spot = art.cluster === 0 ? 1 : mix(0.88, 0.26, tBp);

    // Gravitational filament to cluster core once converging
    if (cT > 0.3) {
      const filA = ease((cT - 0.3) / 0.6) * spot * (art.outlet ? 0.62 : 0.24);
      g.line([cx, cy, px, py], clusterColors[art.cluster], art.outlet ? 1.8 : 1.1, filA, false, false, !art.outlet);
    }

    // Smooth white -> cluster color crossfade (ZERO ternary hard cut!)
    const [wA, colA] = crossfade(cT);
    const r = art.outlet ? mix(5.5, 9.5, tMedia) : 5.2;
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

    // Crisp media outlet labels radiating cleanly OUTSIDE the outer golden ring (zero ring/label crossing!)
    if (art.outlet && tMedia > 0.01) {
      const cosA = Math.cos(art.angle);
      const sinA = Math.sin(art.angle);
      const outDx = cosA * 46;
      const outDy = sinA * 40;
      const align: 'left' | 'right' | 'center' =
        cosA > 0.25 ? 'left' : cosA < -0.25 ? 'right' : 'center';
      safeText(g, art.outlet, px + outDx, py + outDy, 21, 'anchor', {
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
        cx + Math.cos(a1.angle) * a1.radius * 1.48,
        cy + Math.sin(a1.angle) * a1.radius * 1.48 * 0.86,
      ];
      const p2: Point = [
        cx + Math.cos(a2.angle) * a2.radius * 1.48,
        cy + Math.sin(a2.angle) * a2.radius * 1.48 * 0.86,
      ];
      const mx = (p1[0] + p2[0]) * 0.5 + (cx - (p1[0] + p2[0]) * 0.5) * 0.22;
      const my = (p1[1] + p2[1]) * 0.5 + (cy - (p1[1] + p2[1]) * 0.5) * 0.22;
      g.bezier(p1, [mx, my], [mx, my], p2, P.gold, {
        st: 1.8,
        a: tCmp * 0.55,
        t: tCmp,
        dashed: true,
        glow: 6,
      });
    }
  }

  // Hero BP Macondo Oil Spill title cleanly positioned above the hero cluster
  if (tBp > 0.01) {
    safeText(g, 'BP Macondo Oil Spill', centers[0][0], 178, 25, 'anchor', {
      color: P.gold,
      a: tBp,
      weight: 700,
    });
    safeText(g, '墨西哥湾马孔多油井泄漏 · 同事件自动归簇', centers[0][0], 210, 20, 'gloss', {
      color: P.gloss,
      a: tBp * 0.92,
    });
  }

  // Bottom right anchor
  if (tClust > 0.2) {
    bilingualAnchor(g, 'Event Clustering', '多源视角自动归并', 1045, 795, ease((tClust - 0.2) / 0.6), {
      size: 23,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }
}

// ===========================================================================
// s03 (#27) · genes_and_clusters (1602f)
// ===========================================================================
function genesAndClusters(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.6});
  const intro = b.intro(0.5);
  const tGen = on(b, 'genomics', 42);
  const tMicro = on(b, 'microarray', 52);
  const tSort = on(b, 'focus', 96); // columns smoothly glide into 3 expression subgroups!
  const tSub = on(b, 'subgroups', 44);
  const tDc = on(b, 'datacenter', 48);
  const tClust = on(b, 'computeClust', 86);
  const tCorr = on(b, 'correlate', 48);
  const tSched = on(b, 'schedule', 44);

  // Subtle spotlight choreography between left (Genomics) and right (Data Center)
  const leftSpot = intro * mix(1, 0.54, tDc);
  const rightSpot = intro * mix(0.24, 1.0, tDc);

  // --- LEFT STAGE: Authentic 12 x 18 Gene Microarray Expression Heatmap Matrix ---
  const matX = 132;
  const matY = 225;
  const cellW = 38;
  const cellH = 38;
  const gap = 3;
  const matW = GENE_COLS * cellW; // 684 -> x: 115..799
  const matH = GENE_ROWS * cellH; // 456 -> y: 225..681

  // Top label above gene matrix
  bilingualAnchor(g, 'Gene Microarray', '基因微阵列 · 表达矩阵', matX + matW * 0.5, 132, Math.max(intro * 0.7, tGen) * leftSpot, {
    size: 25,
    enColor: P.green,
    zhColor: P.white,
    weight: 700,
  });

  // Render every individual column smoothly gliding from its shuffled index -> sorted subgroup column!
  const matrixAppear = Math.max(intro * 0.5, tMicro);
  for (let sortedCol = 0; sortedCol < GENE_COLS; sortedCol++) {
    const initCol = GENE_INIT_PERM.indexOf(sortedCol);
    // Subtle per-column stagger so the permutation reads like a living 3B1B choreography!
    const colT = ease((tSort - (sortedCol % 6) * 0.04) / 0.76);
    const curCol = mix(initCol, sortedCol, colT);
    // Add slight visual breathing gap between the 3 subgroups once sorted!
    const grp = sortedCol < 6 ? 0 : sortedCol < 12 ? 1 : 2;
    const grpGap = grp * 14 * colT;
    const cx = matX + curCol * cellW + grpGap;

    for (let r = 0; r < GENE_ROWS; r++) {
      const expr = geneExpression(r, sortedCol); // [-1, +1]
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

  // Axis annotations for gene matrix (Genes x Individuals)
  safeText(g, '12 基因', matX - 24, matY + matH * 0.5, 20, 'gloss', {
    color: P.gloss,
    a: matrixAppear * leftSpot * 0.88,
    align: 'right',
  });
  safeText(g, '样本个体 · Individuals (n = 18)', matX + matW * 0.5 + 14 * tSort, matY + matH + 34, 21, 'gloss', {
    color: P.gloss,
    a: matrixAppear * leftSpot * 0.9,
  });

  // Expression color scale bar cleanly below matrix
  const legX = matX + 120;
  const legY = 768;
  g.gradRect([legX, legY, 120, 12], P.coral, P.axis, {dir: 'x', line: P.coral, st: 0.6, a: matrixAppear * leftSpot * 0.8, main: false});
  g.gradRect([legX + 120, legY, 120, 12], P.axis, P.green, {dir: 'x', line: P.green, st: 0.6, a: matrixAppear * leftSpot * 0.8, main: false});
  safeText(g, '低表达', legX - 14, legY + 6, 20, 'gloss', {color: P.coral, a: matrixAppear * leftSpot * 0.85, align: 'right'});
  safeText(g, '高表达', legX + 254, legY + 6, 20, 'gloss', {color: P.green, a: matrixAppear * leftSpot * 0.85, align: 'left'});

  // 3 Subgroup brackets appearing above the sorted gene columns
  if (tSub > 0.01) {
    const subNames = ['亚群 1', '亚群 2', '亚群 3'];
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

  // Subtle vertical breathing divider line in center negative space (x = 960)
  g.line([960, 185, 960, 775], P.axis, 1.2, intro * 0.28, false, false, true);

  // --- RIGHT STAGE: Large-Scale Data Center Server Constellation & Compute Clusters ---
  const clustCenters: readonly Point[] = [
    [1220, 310],
    [1640, 325],
    [1430, 625],
  ];
  const clustCols = [P.cyan, P.gold, P.purple];
  const clustNames = ['Cluster A', 'Cluster B', 'Cluster C'];

  bilingualAnchor(g, 'Computing Clusters', '大规模计算集群编组', 1430, 132, Math.max(intro * 0.35, tDc) * rightSpot, {
    size: 25,
    enColor: P.cyan,
    zhColor: P.white,
    weight: 700,
  });

  // Compute live floating-point server positions
  const livePos: Point[] = SERVER_NODES.map((node, i) => {
    const stT = ease((tClust - (i % 6) * 0.03) / 0.78);
    return [
      mix(node.initPos[0], node.clustPos[0], stT),
      mix(node.initPos[1], node.clustPos[1], stT),
    ];
  });

  // Cluster halo enclosures emerging as servers group together
  if (tClust > 0.25) {
    const ha = ease((tClust - 0.25) / 0.6) * rightSpot;
    clustCenters.forEach(([cx, cy], ci) => {
      drawRing(g, cx, cy, 126, clustCols[ci], {st: 2.2, a: ha * 0.65, glow: 10, main: true});
      safeText(g, clustNames[ci], cx, cy + 148, 20, 'anchor', {
        color: clustCols[ci],
        a: ha * 0.92,
      });
    });
  }

  // Communication load links & traveling correlation pulses between servers
  for (const [u, v, intra] of SERVER_EDGES) {
    const pA = livePos[u];
    const pB = livePos[v];
    const col = intra ? clustCols[SERVER_NODES[u].cluster] : P.axis;
    const edgeA = rightSpot * (intra ? mix(0.28, 0.72, Math.max(tClust, tCorr)) : mix(0.25, 0.08, tClust));
    g.line([pA[0], pA[1], pB[0], pB[1]], col, intra ? 1.8 : 1.0, edgeA, false, false, !intra, intra ? 6 * tCorr : 0);

    // Smooth traveling workload correlation pulses along intra-cluster edges!
    if (intra && tCorr > 0.05) {
      const ph = ((b.frame * 0.018 + (u * 0.17 + v * 0.29)) % 1);
      const px = mix(pA[0], pB[0], ph);
      const py = mix(pA[1], pB[1], ph);
      g.dot(px, py, 3.4, P.gold, rightSpot * tCorr * 0.85 * Math.sin(ph * Math.PI), false, 8);
    }
  }

  // 18 geometric server rack nodes (crisp luminous micro-chips, zero glass cards)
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

  if (tSched > 0.01) {
    safeText(g, '高相关负载协同调度 · Correlated Workloads', 1430, 818, 21, 'gloss', {
      color: P.gold,
      a: tSched * rightSpot * 0.94,
    });
  }
}

// ===========================================================================
// s04 (#28) · social_market_galaxies (1727f) — Includes cinema3d.ts 3D Galaxies!
// ===========================================================================
function socialMarketGalaxies(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.5});
  const intro = b.intro(0.5);
  const tSoc = on(b, 'social', 44);
  const tSocClust = on(b, 'socialClust', 66);
  const tMkt = on(b, 'market', 46);
  const tFour = on(b, 'fourSegs', 62);
  const tPers = on(b, 'personas', 44);
  const tMoore = on(b, 'moore', 54);
  const tGal = on(b, 'galaxies', 56);

  // Horizontal sequential spotlight choreography (active = 1.0, dimmed = 0.24)
  const spot1 = Math.max(intro * 0.85, tSoc) * mix(1, 0.24, tMkt);
  const spot2 = mix(0.18, 1.0, tMkt) * mix(1, 0.24, tMoore);
  const spot3 = mix(0.18, 1.0, tMoore);

  // --- PANEL 1 (Left, x = 85..565): Social Network Friend Communities ---
  const socCols = [P.cyan, P.gold, P.green];
  const socCenters: readonly Point[] = [
    [225, 340],
    [420, 355],
    [315, 595],
  ];

  bilingualAnchor(g, 'Social Networks', '社交社群', 320, 148, spot1, {
    size: 24,
    enColor: P.cyan,
    zhColor: P.white,
    weight: 700,
  });
  safeText(g, 'LinkedIn · Facebook', 320, 184, 20, 'gloss', {
    color: P.lightCyan,
    a: spot1 * 0.85,
  });

  // Community halos
  if (tSocClust > 0.05) {
    const ha = ease((tSocClust - 0.05) / 0.65) * spot1;
    socCenters.forEach(([cx, cy], ci) => {
      drawRing(g, cx, cy, 94, socCols[ci], {st: 2.0, a: ha * 0.62, glow: 10, main: true});
    });
  }

  // Social edges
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

  // Social nodes
  SOCIAL_NODES.forEach((n, idx) => {
    const [wA, cA] = crossfade(tSocClust);
    if (wA > 0.01) {
      drawGlowDot(g, n.x, n.y, 7.2, P.white, {a: spot1 * wA * 0.9, glow: 6, main: idx % 3 === 0});
    }
    if (cA > 0.01) {
      drawGlowDot(g, n.x, n.y, 8.2, socCols[n.comm], {a: spot1 * cA, glow: 10, main: idx % 3 === 0});
    }
  });
  safeText(g, '自动发现紧密好友圈', 320, 748, 20, 'gloss', {color: P.gloss, a: spot1 * tSocClust * 0.92});

  // --- PANEL 2 (Center, x = 670..1240): 4-Segment Market Segmentation ---
  const mktCols = [P.cyan, P.gold, P.green, P.purple];
  bilingualAnchor(g, 'Market Segmentation', '市场细分', 960, 148, spot2, {
    size: 24,
    enColor: P.gold,
    zhColor: P.white,
    weight: 700,
  });
  safeText(g, '4 Segments · 4 类用户画像', 960, 184, 20, 'anchor', {
    color: P.gold,
    a: spot2 * Math.max(0.35, tFour),
  });

  // Subtle quadrant separator crosshair
  if (tFour > 0.05) {
    const qa = ease((tFour - 0.05) / 0.6) * spot2;
    g.line([960, 245, 960, 690], P.axis, 1.5, qa * 0.55, false, true, true);
    g.line([725, 468, 1195, 468], P.axis, 1.5, qa * 0.55, false, true, true);
    // Soft translucent segment quadrants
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

  // 48 Customer dots smoothly lighting up by segment
  MARKET_CUSTOMERS.forEach(([mx, my, seg], idx) => {
    const [wA, cA] = crossfade(tFour);
    if (wA > 0.01) {
      drawGlowDot(g, mx, my, 5.2, P.white, {a: spot2 * wA * 0.78, glow: 5, main: idx % 6 === 0});
    }
    if (cA > 0.01) {
      drawGlowDot(g, mx, my, 6.2, mktCols[seg], {a: spot2 * cA * 0.95, glow: 8, main: idx % 6 === 0});
    }
  });

  // Authentic Andrew Ng persona labels (职场青年, 父母群体, etc.) cleanly positioned outside dot clusters
  if (tPers > 0.01) {
    const pa = tPers * spot2;
    safeText(g, '职场青年', 835, 246, 20, 'anchor', {color: P.cyan, a: pa, weight: 700});
    safeText(g, '父母群体', 1085, 246, 20, 'anchor', {color: P.gold, a: pa, weight: 700});
    safeText(g, '进阶学习者', 835, 704, 20, 'gloss', {color: P.green, a: pa * 0.9});
    safeText(g, '专业决策者', 1085, 704, 20, 'gloss', {color: P.purple, a: pa * 0.9});
  }

  // --- PANEL 3 (Right, x = 1280..1860): True cinema3d.ts 3D Astronomical Galaxies! ---
  bilingualAnchor(g, 'Astronomical Galaxies', '天文星系聚类', 1575, 148, spot3, {
    size: 24,
    enColor: P.purple,
    zhColor: P.white,
    weight: 700,
  });
  safeText(g, 'Andrew Moore · 安德鲁·摩尔', 1575, 184, 20, 'gloss', {
    color: P.gold,
    a: spot3 * Math.max(0.45, tMoore),
  });

  // Rotating 3D deep-space orbital camera
  const yaw = -0.52 + (b.frame / 1727) * 1.15;
  const cam = makeCam3D({
    yaw,
    pitch: 0.36,
    dist: 4.5,
    cx: 1575,
    cy: 446,
    scale: 645,
    target: [0, 0, -0.05],
  });

  // Subtle 3D celestial reference grid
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

  // 3D cluster orbital separator rings around the 3 galaxy families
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

  // Depth-sorted 106 luminous 3D galaxy stars (spiral arms + golden elliptical + purple dwarf)
  const projStars = GALAXY_STARS_3D.map(([x, y, z, kind, sz]) => ({
    pr: cam.project([x, y, z]),
    kind,
    sz,
  })).sort((a, c) => c.pr.depth - a.pr.depth);

  const [starWhiteA, starColA] = crossfade(Math.max(tMoore * 0.65, tGal));
  for (const st of projStars) {
    if (!st.pr.visible || st.pr.y < 215 || st.pr.y > 760 || st.pr.x < 1265 || st.pr.x > 1865) continue;
    const depthScale = clamp(4.6 / Math.max(2.0, st.pr.depth));
    const r = st.sz * depthScale;
    if (starWhiteA > 0.01) {
      g.dot(st.pr.x, st.pr.y, r, P.white, spot3 * starWhiteA * 0.85, false, 6);
    }
    if (starColA > 0.01) {
      g.dot(st.pr.x, st.pr.y, r * 1.15, galColors[st.kind], spot3 * starColA * 0.94, false, st.sz > 3 ? 10 : 5);
    }
  }

  // Glowing galactic cores
  galCenters.forEach((gc, gi) => {
    const pr = cam.project(gc);
    if (pr.visible && pr.y <= 760) {
      drawGlowDot(g, pr.x, pr.y, 7.5, galColors[gi], {a: spot3 * 0.95, glow: 14, coreRatio: 0.5, main: true});
    }
  });

  if (tGal > 0.05 || tMoore > 0.4) {
    const ga = Math.max(ease((tMoore - 0.4) / 0.5) * 0.7, tGal) * spot3;
    safeText(g, '旋涡星系 · 椭圆星系自动归类', 1575, 796, 20, 'gloss', {
      color: P.lightCyan,
      a: ga * 0.95,
    });
  }
}

// ===========================================================================
// s05 (#29) · not_just_clustering (1654f)
// ===========================================================================
function notJustClustering(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.6});
  const intro = b.intro(0.5);
  const tEq = on(b, 'eqCluster', 44);
  const tNo = on(b, 'ngNo', 68);
  const wDef = on(b, 'unlabDef', 48);
  const tStruct = on(b, 'structure', 46);
  const tSub = on(b, 'subset', 52);
  const tNotAll = on(b, 'notAll', 58);
  const tWave = on(b, 'cocktailHint', 58);

  // Outer Unsupervised Learning Universe Ellipse (expands right into vast unknown territory!)
  const univCx = mix(960, 820, tWave);
  const univCy = 478;
  const univRx = mix(320, 520, tNo);
  const univRy = 278;

  // Top floating mathematical definition: Unsupervised Learning = {x^(1), ..., x^(n)} -> Hidden Structure
  if (wDef > 0.005) {
    g.tex(`\\left\\{\\, \\textcolor{${P.cyan}}{x^{(1)}},\\; \\dots,\\; \\textcolor{${P.cyan}}{x^{(n)}} \\,\\right\\} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{\\text{Structure}}`, 960, 104, 36, 'formula', {a: clamp(wDef * 1.6), write: wDef, glow: 10});
  }

  // Translucent dark-cyan cosmic interior of the Unsupervised universe ellipse
  const segs = 72;
  const univPts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    univPts.push([univCx + Math.cos(th) * univRx, univCy + Math.sin(th) * univRy]);
  }
  g.poly(univPts, {fill: P.cyan, fill2: P.blue, a: intro, fillAlpha: 0.06, main: false});
  g.path(univPts, P.cyan, 3.4, intro * 0.94, true, false, 14);

  bilingualAnchor(g, 'Unsupervised Learning', '无监督学习', univCx, univCy - univRy + 52, intro, {
    size: 26,
    enColor: P.lightCyan,
    zhColor: P.white,
    weight: 700,
  });

  // Inner Clustering Circle: starts large (posing "Unsupervised = Clustering?") then contracts left into a proper subset!
  const clR = mix(218, 126, tNo);
  const clCx = mix(univCx, univCx - 285, tNo);
  const clCy = mix(univCy + 16, univCy + 22, tNo);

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
  safeText(g, 'Clustering', clCx, clCy - 14, 24, 'anchor', {
    color: P.green,
    a: Math.max(intro * 0.85, tEq),
    weight: 700,
  });
  safeText(g, '聚类', clCx, clCy + 18, 22, 'gloss', {
    color: P.white,
    a: Math.max(intro * 0.85, tEq) * 0.92,
  });

  // Strict mutually-exclusive phaseSwap between `=` (student hypothesis) and `\neq` (Ng's crisp negation!)
  const [eqOut, neqIn] = phaseSwap(tNo);
  const symX = univCx - 85;
  const symY = univCy + 22;
  if (tEq * eqOut > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{=}`, univCx, univCy - 125, 58, 'formula', {
      a: tEq * eqOut,
      glow: 12,
    });
  }
  if (neqIn > 0.005) {
    g.tex(`\\textcolor{${P.coral}}{\\neq}`, symX, symY, 56, 'formula', {
      a: neqIn,
      glow: 14,
    });
  }

  // Vast newly revealed Unsupervised territories inside the right expanse of the cyan universe!
  const terrA = Math.max(tStruct * 0.45, tNotAll);
  if (terrA > 0.01) {
    const nodes: readonly [number, number, string, string, string, number][] = [
      [univCx + 128, univCy - 102, 'Density', '密度估计', P.purple, 64],
      [univCx + 308, univCy + 20, 'ICA', '鸡尾酒会分离', P.gold, 78],
      [univCx + 128, univCy + 132, 'Embeddings', '语义表征', P.lightCyan, 70],
    ];
    nodes.forEach(([nx, ny, en, zh, col, baseR], i) => {
      const na = ease((terrA - i * 0.14) / 0.65);
      if (na <= 0.005) return;
      const isIca = i === 1;
      const r = isIca ? mix(baseR, baseR + 6, tWave) : baseR;
      drawRing(g, nx, ny, r, col, {
        st: isIca ? 2.8 : 2.0,
        a: na * (isIca ? 0.95 : 0.76),
        glow: isIca ? 14 : 7,
        main: true,
      });
      safeText(g, en, nx, ny - 12, 20, 'anchor', {color: col, a: na, weight: isIca ? 700 : 400});
      safeText(g, zh, nx, ny + 16, 20, 'gloss', {color: P.gloss, a: na * 0.92});
    });
  }

  // Golden acoustic wave ripples emerging on the right edge at `cocktailHint@1554`!
  if (tWave > 0.005) {
    const wx = 1585;
    const wy = 478;
    for (let k = 0; k < 5; k++) {
      const rp = ((b.frame - 1554) / 72 + k / 5) % 1;
      const rr = 22 + rp * 215;
      const ra = tWave * (1 - rp) * 0.82;
      if (ra > 0.01) {
        drawRing(g, wx, wy, rr, k % 2 === 0 ? P.gold : P.cyan, {st: 2.4, a: ra, glow: 10});
      }
    }
    drawGlowDot(g, wx, wy, 10, P.gold, {a: tWave, glow: 16, main: true});
    bilingualAnchor(g, 'Cocktail Party', '鸡尾酒会问题', wx, wy + 285, tWave, {
      size: 25,
      enColor: P.gold,
      zhColor: P.white,
      weight: 700,
    });
  }

  // Bottom understated takeaway anchor
  if (tNotAll > 0.1) {
    bilingualAnchor(g, 'Beyond Clustering', '不止于聚类 · 探索隐藏结构', univCx, 822, ease((tNotAll - 0.1) / 0.6), {
      size: 23,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }
}

// ===========================================================================
// s06 (#30) · cocktail_party_setup (1775f)
// ===========================================================================
function cocktailPartySetup(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.5});
  const intro = b.intro(0.5);
  const tParty = on(b, 'party', 40);
  const tSpk = on(b, 'speakers', 52);
  const tMic = on(b, 'micArray', 52);
  const tDist = on(b, 'distance', 54);
  const tMix = on(b, 'focus', 56);
  const tNoPure = on(b, 'noPure', 44);
  const tFive = on(b, 'fiveSpk', 48);
  const tGoal = on(b, 'separateGoal', 52);

  const timeSec = b.frame / 60;

  // --- Left & Center-Left: Minimalist Top-Down Acoustic Room (x: 115..925, y: 155..755) ---
  const roomX = 120;
  const roomY = 165;
  const roomW = 805;
  const roomH = 585;

  g.rect([roomX, roomY, roomW, roomH], P.axis, 1.8, intro * 0.72, true);
  bilingualAnchor(g, 'Cocktail Party', '鸡尾酒会 · 声学空间', roomX + roomW * 0.5, 118, Math.max(intro * 0.7, tParty), {
    size: 26,
    enColor: P.gold,
    zhColor: P.white,
    weight: 700,
  });

  // 5 Speakers aligned along left side of room (x = 205), 5 Microphones staggered along right side (x = 740..845)
  const spkPositions: readonly Point[] = [
    [215, 228],
    [200, 344],
    [225, 458],
    [200, 572],
    [218, 688],
  ];
  const micPositions: readonly Point[] = [
    [790, 228],
    [840, 344],
    [770, 458],
    [835, 572],
    [785, 688],
  ];

  // Expanding concentric acoustic wave arcs from all 5 speakers!
  const waveVis = Math.max(intro * 0.4, tSpk);
  spkPositions.forEach(([sx, sy], si) => {
    const spkA = ease((waveVis - si * 0.08) / 0.55);
    if (spkA <= 0.005) return;
    const col = SPEAKER_COLORS[si];
    // 3 expanding translucent wave arcs moving rightward across the room
    for (let k = 0; k < 3; k++) {
      const rp = ((timeSec * (0.48 + si * 0.07) + k / 3) % 1);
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

  // Physical distance attenuation rays (speaker j -> mic i) lighting up at `distance@504`
  if (tDist > 0.01) {
    for (let i = 0; i < 5; i++) {
      const [mx, my] = micPositions[i];
      for (let j = 0; j < 5; j++) {
        const [sx, sy] = spkPositions[j];
        const weight = ICA_MIX_A[i][j]; // stronger line for closer speaker!
        const rayA = tDist * mix(0.10, 0.44, weight);
        g.line([sx + 18, sy, mx - 18, my], SPEAKER_COLORS[j], mix(0.9, 2.2, weight), rayA, false, false, weight < 0.4);
      }
    }
  }

  // Render 5 luminous Speaker nodes + crisp g.tex labels s_1..s_5
  spkPositions.forEach(([sx, sy], si) => {
    const spkA = ease((waveVis - si * 0.08) / 0.55);
    if (spkA <= 0.005) return;
    const col = SPEAKER_COLORS[si];
    const pulse = 1 + 0.14 * Math.sin(timeSec * (5 + si * 1.3));
    drawRing(g, sx, sy, 17 * pulse, col, {st: 2.6, a: spkA * 0.9, glow: 10, main: true});
    drawGlowDot(g, sx, sy, 8.5, col, {a: spkA, glow: 12, coreRatio: 0.42});
    g.tex(`\\textcolor{${col}}{s_${si + 1}}`, sx - 44, sy, 26, 'formula', {a: spkA, glow: 6});
  });
  safeText(g, '5 Speakers · 5 位说话人', 220, 788, 21, 'anchor', {
    color: P.lightCyan,
    a: Math.max(tSpk * 0.8, tFive),
  });

  // Render 5 Microphone Array nodes
  if (tMic > 0.01) {
    micPositions.forEach(([mx, my], mi) => {
      const ma = ease((tMic - mi * 0.07) / 0.6);
      if (ma <= 0.005) return;
      // Clean geometric microphone capsule (diamond / ring + stem)
      drawRing(g, mx, my, 14, P.white, {st: 2.4, a: ma * 0.92, glow: 8, main: true});
      g.dot(mx, my, 5.5, P.gold, ma, false, 8);
      g.line([mx, my + 14, mx, my + 24], P.gloss, 2.2, ma * 0.85);
      g.line([mx - 8, my + 24, mx + 8, my + 24], P.gloss, 2.2, ma * 0.85);
    });
    safeText(g, 'Mic Array · 麦克风阵列', 800, 788, 21, 'anchor', {
      color: P.gold,
      a: tMic * 0.95,
    });
  }

  // --- Right Zone: 5 Live Mixed Oscilloscope Traces (x: 1035..1825, y: 175..745) ---
  const scopeX0 = 1055;
  const scopeX1 = 1815;
  const scopeW = scopeX1 - scopeX0;
  const scopeA = Math.max(tMic * 0.45, tMix);

  if (scopeA > 0.01) {
    safeText(g, 'Mixed Recordings · 混叠录音波形', (scopeX0 + scopeX1) * 0.5, 118, 25, 'anchor', {
      color: P.lightCyan,
      a: scopeA,
      weight: 700,
    });

    for (let mi = 0; mi < 5; mi++) {
      const cy = 228 + mi * 115;
      const [mx, my] = micPositions[mi];

      // Subtle connector wire from mic -> oscilloscope channel
      g.bezier([mx + 18, my], [mx + 70, my], [scopeX0 - 90, cy], [scopeX0 - 44, cy], P.gloss, {
        st: 1.6,
        a: scopeA * 0.48,
        t: scopeA,
      });

      // Zero-amplitude baseline
      g.line([scopeX0, cy, scopeX1, cy], P.axis, 1.2, scopeA * 0.45, false, mi === 0 || mi === 4);

      // Tangled composite waveform x_i(t): draw a rich bright white-cyan core + subtle multi-color ghost components!
      const ptsMain: Point[] = [];
      const steps = 110;
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const val = mixedMicWave(mi, u, timeSec);
        ptsMain.push([scopeX0 + u * scopeW, cy - val * 42]);
      }
      // Subtle colored interference echo underneath to emphasize 5-voice superposition
      const echoPts: Point[] = [];
      for (let s = 0; s <= 72; s++) {
        const u = s / 72;
        const val = pureVoiceWave((mi + 2) % 5, u, timeSec) * 0.55;
        echoPts.push([scopeX0 + u * scopeW, cy - val * 36]);
      }
      g.path(echoPts, SPEAKER_COLORS[(mi + 2) % 5], 1.5, scopeA * 0.34, false, false, 4);
      g.path(ptsMain, P.lightCyan, 2.4, scopeA * 0.94, mi === 0 || mi === 4, false, 8);

      // Crisp mathematical channel label x_1 .. x_5
      g.tex(`\\textcolor{${P.white}}{x_${mi + 1}}`, scopeX0 - 24, cy, 26, 'formula', {
        a: scopeA * 0.95,
        align: 'right',
      });
    }

    // Smooth status caption below oscilloscopes: No pure labels -> Unmix into 5 clean voices
    const [noPureOut, goalIn] = phaseSwap(tGoal);
    if (tNoPure * noPureOut > 0.01) {
      bilingualAnchor(g, '5 Overlapping Voices', '零纯净标签 · 五路混叠语音', (scopeX0 + scopeX1) * 0.5, 788, tNoPure * noPureOut, {
        size: 22,
        enColor: P.coral,
        zhColor: P.gloss,
      });
    }
    if (goalIn > 0.01) {
      bilingualAnchor(g, 'Blind Source Separation', '零标签剥离为 5 路纯净人声', (scopeX0 + scopeX1) * 0.5, 788, goalIn, {
        size: 22,
        enColor: P.gold,
        zhColor: P.white,
      });
    }
  }
}

// ===========================================================================
// s07 (#31) · ica_unmixing_matrix (2034f) — Act 4 Cinema v3 Visual Showpiece!
// ===========================================================================
function icaUnmixingMatrix(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.5});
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

  // --- TOP MATHEMATICAL MASTER EQUATION STAGE (Pure Black Velvet, y = 112..170) ---
  if (tIca > 0.005) {
    bilingualAnchor(g, 'Independent Component Analysis (ICA)', '独立成分分析', 960, 74, tIca, {
      size: 25,
      enColor: P.gold,
      zhColor: P.white,
      weight: 700,
    });
  }

  // Left-top equation: Linear Mixing Model  x = A s
  if (wMix > 0.005) {
    g.tex(`\\textcolor{${P.lightCyan}}{x} = \\textcolor{${P.coral}}{A}\\,\\textcolor{${P.white}}{s}`, 495, 146, 44, 'formula', {a: clamp(wMix * 1.6), write: wMix, glow: 10});
  }
  // Center arrow linking Mixing -> Unmixing
  if (tUnmixW > 0.1) {
    const arA = ease((tUnmixW - 0.1) / 0.5);
    g.line([835, 146, 1085, 146], P.gold, 2.8, arA * 0.9, true, false, false, 10);
    g.tex(`\\textcolor{${P.gold}}{W = A^{-1}}`, 960, 120, 26, 'formula', {a: arA, glow: 10});
  }
  // Right-top equation: ICA Unmixing Model  s = W x
  if (wUnmix > 0.005) {
    g.tex(`\\textcolor{${P.green}}{s} = \\textcolor{${P.gold}}{W}\\,\\textcolor{${P.lightCyan}}{x}`, 1435, 146, 44, 'formula', {a: clamp(wUnmix * 1.6), write: wUnmix, glow: 12});
  }

  // --- STAGE 1 (Left, x = 110..565, y = 235..735): 5 Tangled Mixed Microphone Waveforms x_1..x_5 ---
  const leftX0 = 120;
  const leftX1 = 555;
  const leftW = leftX1 - leftX0;
  const trackYs = [255, 365, 475, 585, 695];

  for (let i = 0; i < 5; i++) {
    const cy = trackYs[i];
    const rowA = intro * mix(0.75, 1.0, Math.max(tSrc, wMix));
    g.line([leftX0, cy, leftX1, cy], P.axis, 1.1, rowA * 0.42, false, i === 0 || i === 4);

    // Multi-frequency tangled mixed waveform
    const pts: Point[] = [];
    const steps = 88;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const val = mixedMicWave(i, u, timeSec);
      pts.push([leftX0 + u * leftW, cy - val * 36]);
    }
    g.path(pts, P.lightCyan, 2.4, rowA * 0.92, i === 0 || i === 4, false, 8);
    g.tex(`\\textcolor{${P.lightCyan}}{x_${i + 1}}`, leftX0 - 26, cy, 26, 'formula', {
      a: rowA * 0.95,
      align: 'right',
    });
  }
  safeText(g, 'Mixed Mic Signals · 混叠观测信号', (leftX0 + leftX1) * 0.5, 764, 21, 'gloss', {
    color: P.lightCyan,
    a: intro * 0.9,
  });

  // --- STAGE 2 (Center, x = 755..1165, y = 275..675): Luminous 5x5 Matrix Prism (A -> W = A^{-1})! ---
  const matX = 768;
  const matY = 282;
  const matSz = 384; // 5 x 5 cells -> 76.8px each!
  const cellSz = matSz / 5;

  // Vertical golden zoomRibbon linking top `W = A^{-1}` into the glowing center matrix prism!
  if (tUnmixW > 0.05) {
    g.zoomRibbon([890, 1030, 168], [matX + 35, matX + matSz - 35, matY - 12], P.gold, {
      fill2: P.cyan,
      line: P.gold,
      st: 1.4,
      a: ease((tUnmixW - 0.05) / 0.65) * 0.72,
      fillAlpha: 0.14,
      main: false,
    });
  }

  // Translucent horizontal optical funnel cones entering & exiting the matrix prism!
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
  // 5 flowing optical curves entering the prism from x_1..x_5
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

  // Right optical dispersion cone & 5 pure-color voice beams emerging from prism W!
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

  // Luminous 5x5 Matrix Heatmap Prism: smoothly crossfades from Mixing Matrix A (coral-amber) -> Unmixing Prism W = A^{-1} (cyan-gold)!
  const [matAAlpha, matWAlpha] = crossfade(tUnmixW);
  const prismA = intro * mix(0.6, 1.0, Math.max(tMixMat, tUnmixW));

  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const cx = matX + c * cellSz + 4;
      const cy = matY + r * cellSz + 4;
      const cw = cellSz - 8;
      const ch = cellSz - 8;
      const isDiag = r === c;

      // Layer A: Mixing matrix A entries (all positive distance weights)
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

      // Layer W: Unmixing matrix W = A^{-1} (bright cyan-gold positive diagonal + deep purple-coral negative cancellation!)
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

  // Crisp luminous square matrix brackets `[ ... ]` framing the 5x5 matrix prism
  const bCol = matWAlpha > 0.5 ? P.gold : P.coral;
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
  // Smooth outer prism rim glow (dual layer coral -> gold, zero ternary cut!)
  if (matAAlpha > 0.01) {
    g.rect([matX - 4, matY - 4, matSz + 8, matSz + 8], P.coral, 1.6, prismA * matAAlpha * 0.65, false, false, 10);
  }
  if (matWAlpha > 0.01) {
    g.rect([matX - 4, matY - 4, matSz + 8, matSz + 8], P.gold, 2.0, prismA * matWAlpha * 0.85, false, false, 14);
  }

  // Mutually exclusive matrix label directly below prism (y = 720)
  const [lblAOut, lblWIn] = phaseSwap(tUnmixW);
  if (prismA * lblAOut > 0.01) {
    bilingualAnchor(g, 'Mixing Matrix A', '未知混合矩阵 A', 960, 720, prismA * lblAOut, {
      size: 23,
      enColor: P.coral,
      zhColor: P.gloss,
      weight: 700,
    });
  }
  if (lblWIn > 0.01) {
    bilingualAnchor(g, 'Unmixing Matrix W', '解混矩阵棱镜', 960, 720, lblWIn, {
      size: 23,
      enColor: P.gold,
      zhColor: P.white,
      weight: 700,
    });
  }
  void bCol;

  // --- STAGE 3 (Right, x = 1365..1800, y = 235..735): 5 Crystal-Clear Separated Pure Voices s_1..s_5! ---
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
      // Smoothly sweeps from left to right as unmixing activates!
      const drawT = clamp(chA * 1.15);
      const maxS = Math.max(2, Math.floor(steps * drawT));
      for (let s = 0; s <= maxS; s++) {
        const u = s / steps;
        const val = pureVoiceWave(j, u, timeSec);
        pts.push([rightX0 + u * rightW, cy - val * 38]);
      }
      g.path(pts, col, 3.0, chA * 0.98, j === 0 || j === 4, false, mix(8, 14, tClean));
      g.tex(`\\textcolor{${col}}{\\hat{s}_${j + 1}}`, rightX1 + 26, cy, 26, 'formula', {
        a: chA * 0.98,
        align: 'left',
        glow: 8,
      });
    }
    safeText(g, 'Pure Voices · 独立纯净人声', (rightX0 + rightX1) * 0.5, 764, 21, 'anchor', {
      color: P.green,
      a: pureA * 0.96,
    });
  }

  // Subtle academic source credit at bottom-left (strictly y <= 840 << 890)
  if (tCh13 > 0.05) {
    safeText(g, 'CS229 Notes · Ch. 13 · ICA (Bell & Sejnowski)', 120, 836, 19, 'source', {
      color: P.gloss,
      a: tCh13 * 0.72,
      align: 'left',
    });
  }
}

// ===========================================================================
// s08 (#32) · unlabeled_text_and_value (1779f) — 3D Word Vectors + Value Bars!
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

  // Subtle shift of 3D semantic space leftward when right-side Economic Value assessment opens
  const shiftLeft = tJudge;
  const stageCx = mix(960, 565, shiftLeft);
  const camScale = mix(1060, 740, shiftLeft);

  // Smooth orbital 3D camera showcasing parallel glowing vector parallelograms!
  const yaw = -0.58 + (b.frame / 1779) * 0.36;
  const cam = makeCam3D({
    yaw,
    pitch: 0.24,
    dist: 5.8,
    cx: stageCx,
    cy: 448,
    scale: camScale,
    target: [0.05, 0.0, 0.14],
  });

  // Top floating semantic vector analogy equation (above 3D space)
  if (tAnalogy > 0.005) {
    const eqX = mix(960, 565, shiftLeft);
    bilingualAnchor(g, 'Word Vector Analogies', '无标签语义向量类比', eqX, 86, tAnalogy, {
      size: 25,
      enColor: P.lightCyan,
      zhColor: P.white,
      weight: 700,
    });
    if (tKing > 0.15) {
      const ka = ease((tKing - 0.15) / 0.6);
      g.tex(`\\textcolor{${P.gold}}{v_{\\text{king}}} - \\textcolor{${P.cyan}}{v_{\\text{man}}} + \\textcolor{${P.cyan}}{v_{\\text{woman}}} \\approx \\textcolor{${P.gold}}{v_{\\text{queen}}}`, eqX, 144, 29, 'formula', {a: ka * 0.96, glow: 8});
    }
  }

  // 3D Semantic Space Floor Grid & Axes (expansive widescreen grid safely inside y <= 845!)
  const gridHalfX = mix(2.2, 1.5, shiftLeft);
  const gridHalfY = mix(1.15, 1.05, shiftLeft);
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

  // 34 ambient unlabeled corpus vocabulary stars drifting softly in 3D embedding space
  const starA = Math.max(intro * 0.5, tWeb);
  for (const p3 of CORPUS_STARS_3D) {
    const pr = cam.project(p3);
    if (!pr.visible || pr.y < 185 || pr.y > 835 || pr.x < 65 || pr.x > 1135 + (1 - shiftLeft) * 680) continue;
    g.dot(pr.x, pr.y, 2.4, P.lightCyan, starA * 0.38, false, 4);
  }

  // Helper to draw a luminous 3D vector parallelogram (facet + 2 parallel glowing arrows + 2 dashed guides)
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

    // Translucent parallelogram facet showing exact geometric parallelism!
    g.poly(
      [
        [sA.x, sA.y],
        [sB.x, sB.y],
        [sD.x, sD.y],
        [sC.x, sC.y],
      ],
      {fill: colMain, fill2: colAlt, a: prog, fillAlpha: 0.13, main: true},
    );

    // Subtle dashed connecting sides (Man--King & Woman--Queen)
    g.line([sA.x, sA.y, sC.x, sC.y], colAlt, 1.6, prog * 0.52, false, false, true);
    g.line([sB.x, sB.y, sD.x, sD.y], colAlt, 1.6, prog * 0.52, false, false, true);

    // Two parallel glowing vector arrows (growing smoothly from base -> target!)
    const abX = mix(sA.x, sB.x, prog);
    const abY = mix(sA.y, sB.y, prog);
    const cdX = mix(sC.x, sD.x, prog);
    const cdY = mix(sC.y, sD.y, prog);
    g.line([sA.x, sA.y, abX, abY], colMain, 3.4, prog, true, true, false, 12);
    g.line([sC.x, sC.y, cdX, cdY], colAlt, 3.4, prog, true, true, false, 12);
  };

  // Parallelogram 1: Man -> Woman || King -> Queen (Cyan & Gold)
  drawParallelogram3D(
    WORD_VECS_3D[0].pos,
    WORD_VECS_3D[1].pos,
    WORD_VECS_3D[2].pos,
    WORD_VECS_3D[3].pos,
    P.cyan,
    P.gold,
    tKing,
  );

  // Parallelogram 2: Tokyo -> Japan || Washington DC -> US (Green & Purple)
  drawParallelogram3D(
    WORD_VECS_3D[4].pos,
    WORD_VECS_3D[5].pos,
    WORD_VECS_3D[6].pos,
    WORD_VECS_3D[7].pos,
    P.green,
    P.purple,
    tTokyo,
  );

  // Depth-sorted luminous word nodes & crisp non-overlapping labels (cleanly separated across all yaws!)
  const labelOffsets: readonly (readonly [number, number, 'left' | 'right' | 'center'])[] = [
    [-18, -14, 'right'], // Man (upper-left of cyan base)
    [18, -16, 'left'], // Woman (upper-right of cyan target)
    [-18, -22, 'right'], // King (above-left of gold base)
    [18, -22, 'left'], // Queen (above-right of gold target)
    [-18, 22, 'right'], // Tokyo (below-left of green base)
    [18, 22, 'left'], // Japan (below-right of green target)
    [-16, 22, 'right'], // Washington DC (cleanly below-left of purple base)
    [18, 16, 'left'], // US (cleanly below-right of purple target)
  ];

  WORD_VECS_3D.forEach((w, idx) => {
    const wa = w.pair === 0 ? tKing : tTokyo;
    if (wa <= 0.01) return;
    const pr = cam.project(w.pos);
    if (!pr.visible || pr.y > 845) return;
    const col =
      w.pair === 0 ? (idx < 2 ? P.cyan : P.gold) : idx < 6 ? P.green : P.purple;
    drawGlowDot(g, pr.x, pr.y, 8.2, col, {a: wa, glow: 12, coreRatio: 0.45, main: true});
    const [ox, oy, align] = labelOffsets[idx];
    safeText(g, `${w.en} · ${w.zh}`, pr.x + ox, pr.y + oy, 20, 'anchor', {
      color: col,
      a: wa * 0.96,
      align,
      weight: 700,
      minX: 52,
      maxX: shiftLeft > 0.5 ? 1130 : 1860,
    });
  });

  // Subtle vertical separator when right Economic Value stage appears
  if (tJudge > 0.05) {
    g.line([1155, 165, 1155, 795], P.axis, 1.2, tJudge * 0.35, false, false, true);
  }

  // --- RIGHT STAGE (x = 1205..1845): Andrew Ng's Pragmatic Industry Value Assessment ---
  if (tJudge > 0.005) {
    const rx = 1525;
    bilingualAnchor(g, 'Economic Value & Frontier', '产业价值与研究前沿', rx, 185, tJudge, {
      size: 24,
      enColor: P.gold,
      zhColor: P.white,
      weight: 700,
    });

    const barX = 1215;

    // Upper Bar: Unsupervised Learning — Critical Applications & Exciting Research Frontier
    if (tUnsup > 0.005) {
      const uY = 342;
      const uW = 365 * tUnsup;
      const uH = 62;
      safeText(g, 'Unsupervised Learning · 无监督学习', barX, uY - 34, 22, 'anchor', {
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
      // Radiant frontier starflare rays expanding beyond the tip of the unsupervised bar!
      const tipX = barX + uW;
      const tipY = uY + uH * 0.5;
      for (let k = 0; k < 3; k++) {
        const rp = ((b.frame - 1470) / 70 + k / 3) % 1;
        const rr = 14 + rp * 64;
        const ra = tUnsup * (1 - rp) * 0.72;
        if (ra > 0.01) {
          drawRing(g, tipX, tipY, rr, P.gold, {st: 2.0, a: ra, glow: 8});
        }
      }
      drawGlowDot(g, tipX, tipY, 7.5, P.gold, {a: tUnsup, glow: 14});
      safeText(g, '重要实用场景 · 最激动人心的研究前沿', barX, uY + uH + 34, 20, 'gloss', {
        color: P.gold,
        a: tUnsup * 0.94,
        align: 'left',
      });
    }

    // Lower Bar: Supervised Learning — Broad Primary Commercial Economic Value Today
    if (tSup > 0.005) {
      const sY = 588;
      const sW = 610 * tSup;
      const sH = 78;
      safeText(g, 'Supervised Learning · 监督学习', barX, sY - 34, 22, 'anchor', {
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
      safeText(g, '当前绝大部分商业经济价值 · Primary Value Today', barX, sY + sH + 34, 20, 'gloss', {
        color: P.green,
        a: tSup * 0.95,
        align: 'left',
      });
    }

    // Subtle balanced closing reflection
    const endA = windowAt(b, 1520, 1779, 40, 1);
    if (endA > 0.01) {
      safeText(g, '务实价值 × 前沿突破 · Pragmatism & Frontier', rx, 792, 20, 'gloss', {
        color: P.gloss,
        a: endA * 0.85,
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
