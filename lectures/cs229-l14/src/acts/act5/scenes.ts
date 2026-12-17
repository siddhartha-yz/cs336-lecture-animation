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
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  makeCam3D,
  type Cam3D,
  type Vec3,
} from '../../cinema3d';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

// Deterministic PRNG for repeatable 3D vector clouds (zero shimmer / zero flicker).
function hash01(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

// Helper: painter-sorted 3D luminous point cloud.
type CloudPt = {p: Vec3; color: string; r: number; a: number; glow?: number; main?: boolean};

function drawCloud3D(g: Stage, cam: Cam3D, pts: readonly CloudPt[]): void {
  const projected = pts
    .map(pt => ({pt, pr: cam.project(pt.p)}))
    .filter(({pr, pt}) => pr.visible && pt.a > 0.005 && pr.y <= 875 && pr.y >= 55 && pr.x >= 55 && pr.x <= 1865);
  projected.sort((a, b) => b.pr.depth - a.pr.depth);
  for (const {pt, pr} of projected) {
    const depthScale = clamp((7.5 - pr.depth) / 4.2);
    const radius = pt.r * mix(0.68, 1.25, depthScale);
    const alpha = pt.a * mix(0.45, 1, depthScale);
    drawGlowDot(g, pr.x, pr.y, radius, pt.color, {
      a: alpha,
      glow: pt.glow ?? 6,
      coreRatio: 0.32,
      main: pt.main ?? false,
    });
  }
}

// Helper: smooth vector neural encoder trapezoid (phi_theta).
function drawEncoderBlock(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  a: number,
  texLabel = '\\phi_\\theta',
): void {
  if (a <= 0.005) return;
  const inset = h * 0.14;
  g.poly(
    [
      [x, y],
      [x + w, y + inset],
      [x + w, y + h - inset],
      [x, y + h],
    ],
    {
      fill: color,
      fill2: P.blue,
      line: P.white,
      st: 2.2,
      a,
      fillAlpha: 0.24,
      glow: 8,
      main: true,
    },
  );
  g.tex(texLabel, x + w * 0.48, y + h * 0.5, 34, 'formula', {color: P.white, a});
}

// Helper: clean token pill (no g.glass, crisp bordered gradRect + text).
function drawTokenBox(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  labelText: string,
  accent: string,
  a: number,
  {
    fillAlpha = 0.22,
    textColor = P.white,
    fontSize = 23,
    glow = 0,
    main = true,
  }: {fillAlpha?: number; textColor?: string; fontSize?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.005) return;
  g.poly(
    [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ],
    {fill: accent, line: accent, st: 2, a, fillAlpha, glow, main},
  );
  g.text(labelText, x + w * 0.5, y + h * 0.5, fontSize, 'anchor', {
    color: textColor,
    a,
    weight: 700,
  });
}

// ============================================================================
// s41: Semantic Retrieval Beyond Keyword Overlap (2697f)
// ============================================================================
type S41Doc = {p: Vec3; mod: number; score: number; rank: number};
const S41_MOD_COLORS = [P.cyan, P.blue, P.purple, P.green, P.magenta] as const;
const S41_DOCS: readonly S41Doc[] = (() => {
  const out: S41Doc[] = [];
  const centers: Vec3[] = [
    [-0.95, 0.72, 0.55],
    [0.85, 0.55, 0.22],
    [0.25, -0.82, 0.48],
    [-0.75, -0.58, -0.35],
    [0.92, -0.45, -0.42],
  ];
  // 5 top-k target hits clustered near the query ray direction [-0.72, 0.55, 0.48]
  const topHits: readonly [Vec3, number, number][] = [
    [[-0.68, 0.62, 0.58], 0, 0.96],
    [[-0.86, 0.48, 0.44], 1, 0.92],
    [[-0.52, 0.74, 0.38], 0, 0.87],
    [[-0.98, 0.78, 0.62], 2, 0.83],
    [[-0.62, 0.36, 0.66], 3, 0.79],
  ];
  topHits.forEach(([p, mod, score], idx) => {
    out.push({p, mod, score, rank: idx + 1});
  });
  for (let i = 0; i < 68; i++) {
    const mod = i % 5;
    const c = centers[mod];
    const p: Vec3 = [
      c[0] + (hash01(i * 3 + 1) - 0.5) * 1.15,
      c[1] + (hash01(i * 3 + 2) - 0.5) * 1.15,
      c[2] + (hash01(i * 3 + 3) - 0.5) * 0.95,
    ];
    out.push({p, mod, score: 0.15 + 0.45 * hash01(i + 90), rank: 0});
  }
  return out;
})();

const drawS41: Draw = (g, b) => {
  const intro = b.intro(0.6);
  const tCorpus = on(b, 'corpus', 48);
  const tMod = on(b, 'modalities', 42);
  const tQuery = on(b, 'query', 44);
  const tScore = on(b, 'score', 48);
  const tRanked = on(b, 'ranked', 52);
  const tZero = on(b, 'zeroKw', 38);

  // Top equation: smooth mutually exclusive phaseSwap from D = {d_1..d_N} to s(q, d) -> top-k
  const [eq1Out, eq2In] = phaseSwap(on(b, 'score', 48));
  if (tCorpus > 0.005 && eq1Out > 0.005) {
    g.tex(`\\mathcal{D} = \\{\\textcolor{${P.cyan}}{d_1},\\, \\textcolor{${P.blue}}{d_2},\\, \\dots,\\, \\textcolor{${P.purple}}{d_N}\\}`, 960, 86, 40, 'formula', {
      color: P.white,
      a: intro * eq1Out,
      write: tCorpus,
    });
  }
  if (eq2In > 0.005) {
    g.tex(`s(\\textcolor{${P.gold}}{q},\\, \\textcolor{${P.cyan}}{d}) \\;\\longrightarrow\\; (\\textcolor{${P.gold}}{d_{i_1}},\\, \\textcolor{${P.gold}}{d_{i_2}},\\, \\dots,\\, \\textcolor{${P.gold}}{d_{i_k}})`, 960, 86, 38, 'formula', {
      color: P.white,
      a: eq2In,
      write: on(b, 'score', 52, 24),
    });
  }

  // Dominant 3D semantic corpus cloud spanning the stage
  const orbit = ease(b.frame / 1950);
  const cam = makeCam3D({
    yaw: mix(-0.62, -0.36, orbit),
    pitch: 0.34,
    dist: 5.2,
    cx: mix(1040, 910, tRanked),
    cy: 472,
    scale: 840,
  });

  drawGrid3D(g, cam, {
    xRange: [-2.15, 2.15],
    yRange: [-1.25, 1.25],
    z: -0.78,
    stepX: 0.86,
    stepY: 0.5,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.24,
    borderAlpha: intro * 0.58,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-2.15, 2.15],
    yRange: [-1.25, 1.25],
    zRange: [-0.78, 0.96],
    origin: [-2.15, -1.25, -0.78],
    ticks: 4,
    color: P.axis,
    a: intro * 0.68,
    st: 1.8,
    main: true,
  });

  // Corpus label floating near top-right of cloud
  g.tex(`\\mathcal{D}`, 1425, 190, 34, 'formula', {color: P.lightCyan, a: intro * mix(0.5, 1, tCorpus)});
  safeText(g, 'N Corpus Objects', 1425, 232, 21, 'gloss', {color: P.gloss, a: intro * mix(0.45, 0.9, tCorpus)});

  // Modality legend dots (compact column at lower-left)
  const modNames = ['Documents', 'Passages', 'Products', 'Code', 'Images'];
  if (intro > 0.005) {
    const modFade = intro * mix(0.35, 1, tMod) * (1 - 0.55 * tRanked);
    for (let m = 0; m < 5; m++) {
      const mx = 118;
      const my = 656 + m * 38;
      drawGlowDot(g, mx, my, 7, S41_MOD_COLORS[m], {a: modFade, glow: 6, main: true});
      safeText(g, modNames[m], mx + 18, my, 20, 'gloss', {
        color: P.gloss,
        a: modFade * 0.9,
        align: 'left',
      });
    }
  }

  // Incoming golden query point q on the left
  const qx = mix(115, 220, tQuery);
  const qy = 395;
  if (tQuery > 0.005) {
    drawRing(g, qx, qy, 44, P.gold, {st: 2.6, a: tQuery * 0.85, glow: 12, main: true});
    drawGlowDot(g, qx, qy, 16, P.gold, {a: tQuery, glow: 18, main: true});
    g.tex(`\\textcolor{${P.gold}}{q}`, qx, qy - 68, 34, 'formula', {a: tQuery});
    safeText(g, 'Query', qx, qy + 68, 22, 'anchor', {color: P.gold, a: tQuery, weight: 700});
  }

  // Project top-k target hits for relevance cone & ranked ribbon
  const topProj = S41_DOCS.slice(0, 5).map(d => ({doc: d, pr: cam.project(d.p)}));

  // Translucent relevance cone beam from query q into top-k neighborhood
  if (tScore > 0.005) {
    const minY = Math.min(...topProj.map(h => h.pr.y)) - 34;
    const maxY = Math.max(...topProj.map(h => h.pr.y)) + 34;
    const avgX = topProj.reduce((s, h) => s + h.pr.x, 0) / topProj.length;
    g.poly(
      [
        [qx + 18, qy],
        [mix(qx + 18, avgX, tScore), mix(qy, minY, tScore)],
        [mix(qx + 18, avgX, tScore), mix(qy, maxY, tScore)],
      ],
      {
        fill: P.gold,
        fill2: P.cyan,
        line: P.gold,
        st: 1.4,
        a: tScore * 0.34,
        fillAlpha: 0.28,
        glow: 10,
      },
    );
    for (let i = 0; i < topProj.length; i++) {
      const h = topProj[i];
      const rayT = on(b, 'score', 34, i * 6);
      g.bezier(
        [qx + 22, qy],
        [mix(qx, h.pr.x, 0.45), qy - 28 + i * 14],
        [mix(qx, h.pr.x, 0.72), h.pr.y],
        [h.pr.x, h.pr.y],
        P.gold,
        {st: 2.2, a: rayT * 0.78, t: rayT, glow: 8},
      );
    }
  }

  // Render 3D corpus cloud
  const cloudPts: CloudPt[] = S41_DOCS.map((d, idx) => {
    const isHit = d.rank > 0;
    const [dimA, hiA] = crossfade(tScore);
    const baseCol = S41_MOD_COLORS[d.mod];
    const col = isHit && hiA > 0.5 ? P.gold : baseCol;
    const alpha = intro * (isHit ? mix(0.85, 1, hiA) : mix(0.75, 0.32, hiA * 0.75));
    const r = isHit ? mix(6.5, 10.5, hiA) : 5.2 + (idx % 3) * 0.9;
    return {
      p: d.p,
      color: col,
      r,
      a: alpha,
      glow: isHit ? mix(6, 16, hiA) : 4,
      main: idx < 18,
    };
  });
  drawCloud3D(g, cam, cloudPts);

  // Highlight rings around top-k hits
  if (tScore > 0.005) {
    for (let i = 0; i < topProj.length; i++) {
      const h = topProj[i];
      const ringA = on(b, 'score', 30, i * 6);
      drawRing(g, h.pr.x, h.pr.y, 17, P.gold, {st: 2.4, a: ringA * 0.9, glow: 10});
    }
  }

  // Ordered Top-k Ranked List ribbon on the right (x = 1480..1830)
  if (tRanked > 0.005) {
    const rx = 1475;
    const rw = 355;
    safeText(g, 'Top-k Ranked List', rx + rw * 0.5, 286, 24, 'anchor', {
      color: P.gold,
      a: tRanked,
      weight: 700,
    });
    for (let i = 0; i < 5; i++) {
      const itemT = on(b, 'ranked', 34, i * 10);
      if (itemT <= 0.005) continue;
      const ry = 325 + i * 96;
      const h = topProj[i];
      const score = h.doc.score;

      // Extraction bezier from 3D hit to ranked slot
      g.bezier(
        [h.pr.x, h.pr.y],
        [mix(h.pr.x, rx, 0.55), h.pr.y - 18],
        [rx - 85, ry + 30],
        [rx - 6, ry + 30],
        P.lightCyan,
        {st: 1.8, a: itemT * 0.52, t: itemT, dashed: true},
      );

      // Ranked bar container + score fill
      g.rect([rx, ry, rw, 62], i === 0 ? P.gold : P.cyan, i === 0 ? 2.4 : 1.6, itemT * 0.85, true);
      g.gradRect([rx + 86, ry + 14, (rw - 165) * score * itemT, 34], P.gold, P.cyan, {
        dir: 'x',
        line: P.gold,
        st: 1,
        a: itemT * 0.88,
        glow: i === 0 ? 10 : 4,
        main: true,
      });
      g.tex(`d_{i_${i + 1}}`, rx + 42, ry + 31, 26, 'formula', {
        color: i === 0 ? P.gold : P.white,
        a: itemT,
      });
      g.text(score.toFixed(2), rx + rw - 16, ry + 31, 22, 'number', {
        color: i === 0 ? P.gold : P.lightCyan,
        a: itemT,
        align: 'right',
      });
    }
  }

  // Zero-keyword bridge pulse at the end
  if (tZero > 0.005) {
    safeText(g, 'Zero Exact Keywords', 220, 520, 22, 'anchor', {
      color: P.green,
      a: tZero,
      weight: 700,
    });
    drawRing(g, qx, qy, mix(44, 62, tZero), P.green, {st: 2.2, a: tZero * 0.72, glow: 10});
  }
};

// ============================================================================
// s42: Memorizing vs Overfitting & Regularization (2507f)
// ============================================================================
const drawS42: Draw = (g, b) => {
  const intro = b.intro(0.55);
  const tQuery = on(b, 'query', 36);
  const tKw = on(b, 'keyword', 40);
  const tEmpty = on(b, 'empty', 36);
  const tFocus = on(b, 'focus', 40);
  const tSem = on(b, 'semantic', 46);
  const tEuclid = on(b, 'euclid', 48);

  // Horizontal lane separator
  g.line([80, 428, 1840, 428], P.axis, 1.5, intro * 0.45, false, false, true);

  // --- TOP LANE (y = 95..405): Classical Keyword Search -> 0 Hits ---
  const topDim = mix(1, 0.48, tSem);
  safeText(g, 'Keyword: 0 Overlap', 110, 108, 26, 'anchor', {
    color: tEmpty > 0.5 ? P.coral : P.gloss,
    a: intro * mix(0.75, 1, tKw) * topDim,
    align: 'left',
    weight: 700,
  });

  // Left: Student Query tokens
  const qTokens = ['stop', 'model', 'memorizing', 'training set'];
  const qWidths = [104, 122, 184, 178];
  let qCurX = 110;
  for (let i = 0; i < qTokens.length; i++) {
    const isKey = i === 2;
    const tokA = intro * mix(0.55, 1, tQuery) * topDim;
    drawTokenBox(g, qCurX, 168, qWidths[i], 58, qTokens[i], isKey ? P.gold : P.axis, tokA, {
      fillAlpha: isKey ? 0.28 : 0.14,
      textColor: isKey ? P.gold : P.gloss,
      fontSize: 22,
      glow: isKey ? 10 : 0,
      main: true,
    });
    qCurX += qWidths[i] + 14;
  }
  safeText(g, 'Student Query', 110, 252, 20, 'gloss', {
    color: P.gloss,
    a: intro * mix(0.5, 0.9, tQuery) * topDim,
    align: 'left',
  });

  // Right: Textbook Passage tokens
  const dTokens = ['overfitting', 'regularization', 'generalization', 'penalty'];
  const dWidths = [166, 204, 206, 126];
  let dCurX = 1095;
  for (let i = 0; i < dTokens.length; i++) {
    const isConcept = i === 0 || i === 1;
    const col = isConcept && tFocus > 0.5 ? P.cyan : P.blue;
    const tokA = intro * mix(0.55, 1, tKw) * topDim;
    drawTokenBox(g, dCurX, 168, dWidths[i], 58, dTokens[i], col, tokA, {
      fillAlpha: isConcept ? 0.24 : 0.14,
      textColor: isConcept ? P.lightCyan : P.gloss,
      fontSize: 22,
      glow: isConcept && tFocus > 0.5 ? 8 : 0,
      main: true,
    });
    dCurX += dWidths[i] + 14;
  }
  safeText(g, 'Textbook Chapter', 1095, 252, 20, 'gloss', {
    color: P.gloss,
    a: intro * mix(0.5, 0.9, tKw) * topDim,
    align: 'left',
  });

  // Keyword mismatch beams from "memorizing" (x ~ 450, y = 197) to textbook tokens (x = 1095)
  if (tKw > 0.005) {
    const mCenterX = 450;
    for (let i = 0; i < 4; i++) {
      const tx = 1178 + i * 185;
      const scanT = on(b, 'keyword', 34, i * 10);
      g.bezier(
        [mCenterX, 228],
        [mix(mCenterX, tx, 0.38), 322 + i * 14],
        [mix(mCenterX, tx, 0.72), 322 + i * 14],
        [Math.min(1760, tx), 228],
        P.coral,
        {st: 2.0, a: scanT * 0.65 * topDim, t: scanT, dashed: true},
      );
    }
  }

  // Coral 0 Hits flash
  if (tEmpty > 0.005) {
    const cx = 902;
    const cy = 200;
    drawCross(g, cx, cy, 24, P.coral, {st: 4, a: tEmpty * topDim, glow: 12, main: true});
    safeText(g, '0 Hits', cx, cy + 48, 25, 'anchor', {
      color: P.coral,
      a: tEmpty * topDim,
      weight: 700,
    });
  }

  // --- BOTTOM LANE (y = 458..855): Semantic Retrieval in Euclidean Space ---
  const semA = mix(0.18, 1, tSem);
  safeText(g, 'Semantic Retrieval', 110, 474, 26, 'anchor', {
    color: P.cyan,
    a: intro * semA,
    align: 'left',
    weight: 700,
  });

  // Two compact source pills feeding into encoder phi_theta
  drawTokenBox(g, 110, 535, 280, 62, 'memorizing', P.gold, intro * semA, {
    fillAlpha: 0.24,
    textColor: P.gold,
    fontSize: 24,
    glow: tSem > 0.5 ? 8 : 0,
    main: true,
  });
  drawTokenBox(g, 110, 695, 340, 62, 'Overfitting · Regularization', P.cyan, intro * semA, {
    fillAlpha: 0.24,
    textColor: P.lightCyan,
    fontSize: 22,
    glow: tSem > 0.5 ? 8 : 0,
    main: true,
  });

  // Encoder block phi_theta
  const encX = 560;
  const encY = 566;
  drawEncoderBlock(g, encX, encY, 152, 166, P.cyan, intro * semA);

  // Input flow curves to encoder
  g.bezier([394, 566], [472, 566], [492, 616], [encX - 4, 616], P.gold, {
    st: 2.8,
    a: intro * semA * 0.9,
    t: Math.max(0.25, tSem),
    arrow: true,
    glow: 6,
  });
  g.bezier([454, 726], [506, 726], [516, 682], [encX - 4, 682], P.cyan, {
    st: 2.8,
    a: intro * semA * 0.9,
    t: Math.max(0.25, tSem),
    arrow: true,
    glow: 6,
  });

  // Euclidean Space 2D axes on right (x = 920..1810, y = 485..835)
  const ax = createAxes2D({
    x0: 940,
    y0: 825,
    x1: 1790,
    y1: 485,
    xRange: [-1.2, 1.2],
    yRange: [-0.2, 1.15],
  });
  drawAxes2D(g, ax, {
    a: intro * semA * 0.9,
    xTicks: [-1, 0, 1],
    yTicks: [0, 0.5, 1],
    gridAlpha: 0.14,
    axisColor: P.axis,
    main: true,
  });
  safeText(g, 'Euclidean Space', 1055, 505, 21, 'gloss', {
    color: P.gloss,
    a: intro * semA * 0.85,
  });

  // Unrelated distractor corpus points scattered across the embedding plane
  const distractors: readonly [number, number][] = [
    [-0.92, 0.78],
    [-0.78, 0.25],
    [-0.45, 0.18],
    [-0.22, 0.88],
    [0.05, 0.24],
    [0.88, 0.16],
    [0.98, 0.36],
    [-0.64, 0.58],
    [-0.12, 0.45],
    [0.24, 0.12],
  ];
  for (let i = 0; i < distractors.length; i++) {
    const [dx, dy] = distractors[i];
    drawGlowDot(g, ax.px(dx), ax.py(dy), 5.5, P.axis, {a: intro * semA * 0.65, glow: 2});
  }

  // Mapped embeddings phi_theta(q) & phi_theta(d) landing right next to each other!
  const qTarget: Point = [ax.px(0.56), ax.py(0.84)];
  const dTarget: Point = [ax.px(0.68), ax.py(0.76)];
  const originPt: Point = [ax.px(0), ax.py(0)];

  // Smooth arrival from encoder exit into Euclidean coordinates
  const fly = ease(clamp((b.frame - 1510) / 140));
  const qPos: Point = [mix(encX + 154, qTarget[0], fly), mix(encY + 62, qTarget[1], fly)];
  const dPos: Point = [mix(encX + 154, dTarget[0], fly), mix(encY + 106, dTarget[1], fly)];

  if (tSem > 0.005) {
    // Trajectory curves from encoder
    g.bezier(
      [encX + 154, encY + 62],
      [820, 560],
      [mix(860, qTarget[0], 0.5), qTarget[1] - 25],
      qTarget,
      P.gold,
      {st: 2.2, a: tSem * 0.55, t: fly, dashed: true},
    );
    g.bezier(
      [encX + 154, encY + 106],
      [830, 700],
      [mix(860, dTarget[0], 0.5), dTarget[1] + 25],
      dTarget,
      P.cyan,
      {st: 2.2, a: tSem * 0.55, t: fly, dashed: true},
    );

    // Vector arrows from origin once landed
    if (fly > 0.3) {
      const vecA = ease((fly - 0.3) / 0.7) * tSem;
      g.line([originPt[0], originPt[1], qPos[0], qPos[1]], P.gold, 3.0, vecA * 0.9, true, true, false, 8);
      g.line([originPt[0], originPt[1], dPos[0], dPos[1]], P.cyan, 3.0, vecA * 0.9, true, true, false, 8);
    }

    drawGlowDot(g, qPos[0], qPos[1], 11, P.gold, {a: tSem, glow: 14, main: true});
    drawGlowDot(g, dPos[0], dPos[1], 11, P.cyan, {a: tSem, glow: 14, main: true});

    if (fly > 0.7) {
      const lblA = ease((fly - 0.7) / 0.3);
      g.tex(`\\textcolor{${P.gold}}{\\phi_\\theta(q)}`, qTarget[0] - 58, qTarget[1] - 32, 26, 'formula', {
        a: lblA,
        align: 'right',
      });
      g.tex(`\\textcolor{${P.cyan}}{\\phi_\\theta(d)}`, dTarget[0] + 62, dTarget[1] + 24, 26, 'formula', {
        a: lblA,
        align: 'left',
      });
    }
  }

  // Luminous emerald neighborhood ring + cosine similarity 0.91
  if (tEuclid > 0.005) {
    const midX = (qTarget[0] + dTarget[0]) * 0.5;
    const midY = (qTarget[1] + dTarget[1]) * 0.5;
    drawRing(g, midX, midY, 74, P.green, {st: 3.0, a: tEuclid * 0.92, glow: 14, main: true});
    g.tex(`\\cos(\\theta) = \\textcolor{${P.green}}{0.91}`, 1635, 720, 32, 'formula', {
      color: P.white,
      a: tEuclid,
      write: on(b, 'euclid', 42),
    });
    safeText(g, 'Instant Match', 1635, 770, 22, 'anchor', {
      color: P.green,
      a: tEuclid,
      weight: 700,
    });
  }
};

// ============================================================================
// s43: Offline Corpus Encoding & Online Vector Search (2294f)
// ============================================================================
const S43_POINTS: readonly Vec3[] = Array.from({length: 56}, (_, i) => {
  const phi = Math.acos(1 - (2 * (i + 0.5)) / 56);
  const theta = Math.PI * (1 + Math.sqrt(5)) * i;
  const r = 0.85 + 0.25 * hash01(i + 17);
  return [r * Math.sin(phi) * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta), r * Math.cos(phi)];
});

const drawS43: Draw = (g, b) => {
  const intro = b.intro(0.55);
  const tOff = on(b, 'offline', 38);
  const tEnc = on(b, 'encode', 44);
  const tDb = on(b, 'db', 44);
  const tOnline = on(b, 'focus', 44);
  const tOne = on(b, 'onePass', 44);
  const tArg = on(b, 'argmax', 48);
  const tCos = on(b, 'cosine', 44);

  // Top center focal equation
  if (tArg > 0.005) {
    g.tex(`\\arg\\max_{i}\\; \\textcolor{${P.gold}}{\\phi_\\theta(q)^\\top} \\textcolor{${P.cyan}}{\\phi_\\theta(d_i)}`, 960, 88, 40, 'formula', {
      color: P.white,
      a: tArg,
      write: on(b, 'argmax', 48),
    });
  }
  if (tCos > 0.005) {
    g.tex(`= \\cos(\\theta_i) \\quad (\\|\\phi_\\theta(\\cdot)\\|_2 = 1)`, 1545, 88, 25, 'formula', {
      color: P.lightCyan,
      a: tCos,
    });
  }

  // Center vertical dashed divider between Offline (Left) and Online (Right)
  g.line([960, 152, 960, 845], P.axis, 2, intro * 0.55, false, false, true);

  // --- LEFT SIDE: Offline Index (Once) ---
  const leftDim = mix(1, 0.45, tOne);
  safeText(g, 'Offline Index', 490, 174, 28, 'anchor', {
    color: P.cyan,
    a: intro * mix(0.65, 1, tOff) * leftDim,
    weight: 700,
  });
  safeText(g, 'Computed Once', 490, 212, 20, 'gloss', {
    color: P.gloss,
    a: intro * mix(0.5, 0.9, tOff) * leftDim,
  });

  // Stack of corpus docs d_1 .. d_N
  const docSub = ['1', '2', '3', 'N'];
  for (let i = 0; i < 4; i++) {
    const dy = 290 + i * 114;
    const da = intro * mix(0.55, 1, tOff) * leftDim;
    g.gradRect([98, dy, 128, 72], P.blue, P.cyan, {
      dir: 'x',
      line: P.lightCyan,
      st: 1.8,
      a: da * 0.85,
      main: true,
    });
    g.tex(`d_${docSub[i]}`, 162, dy + 36, 28, 'formula', {color: P.white, a: da});
    // Flow to frozen encoder
    g.bezier([230, dy + 36], [288, dy + 36], [298, 498], [344, 498], P.cyan, {
      st: 2.2,
      a: da * mix(0.3, 0.85, tEnc),
      t: Math.max(0.2, tEnc),
      arrow: i === 1,
    });
  }

  // Frozen encoder phi_theta on left
  drawEncoderBlock(g, 350, 412, 138, 172, P.blue, intro * mix(0.5, 1, tEnc) * leftDim);
  safeText(g, 'Frozen', 419, 616, 20, 'gloss', {
    color: P.lightCyan,
    a: intro * tEnc * leftDim,
  });

  // Clean glowing transfer arrow from frozen encoder to Vector DB
  g.line([492, 498, 570, 498], P.cyan, 3.2, intro * tDb * leftDim, true, false, false, 10);

  // Crystalline Vector DB box + 3D embedded cloud on left-right
  const dbX = 576;
  const dbY = 285;
  const dbW = 325;
  const dbH = 420;
  g.rect([dbX, dbY, dbW, dbH], P.cyan, 2.4, intro * mix(0.35, 0.92, tDb) * leftDim, true, false, 8);
  safeText(g, 'Vector DB', dbX + dbW * 0.5, dbY + 32, 24, 'anchor', {
    color: P.cyan,
    a: intro * mix(0.4, 1, tDb) * leftDim,
    weight: 700,
  });
  g.tex(`\\{\\phi_\\theta(d_i)\\} \\subset \\mathbb{R}^m`, dbX + dbW * 0.5, dbY + dbH - 36, 24, 'formula', {
    color: P.lightCyan,
    a: intro * tDb * leftDim,
  });

  const leftCam = makeCam3D({
    yaw: mix(-0.5, -0.2, ease(b.frame / 1100)),
    pitch: 0.35,
    dist: 4.5,
    cx: dbX + dbW * 0.5,
    cy: dbY + 208,
    scale: 460,
  });
  drawCloud3D(
    g,
    leftCam,
    S43_POINTS.map((p, i) => ({
      p,
      color: i % 3 === 0 ? P.lightCyan : P.cyan,
      r: 4.6,
      a: intro * tDb * leftDim * 0.85,
      glow: 4,
    })),
  );

  // --- RIGHT SIDE: Online Per-Query Lookup ---
  const rightA = mix(0.22, 1, tOnline);
  safeText(g, '1 Forward Pass', 1435, 174, 28, 'anchor', {
    color: P.gold,
    a: intro * rightA,
    weight: 700,
  });
  safeText(g, 'Online Per Query', 1435, 212, 20, 'gloss', {
    color: P.gloss,
    a: intro * rightA * 0.9,
  });

  // Query node q
  const qX = 1045;
  const qY = 498;
  drawRing(g, qX, qY, 34, P.gold, {st: 2.6, a: intro * rightA, glow: 10, main: true});
  drawGlowDot(g, qX, qY, 13, P.gold, {a: intro * rightA, glow: 14, main: true});
  g.tex(`\\textcolor{${P.gold}}{q}`, qX, qY - 54, 32, 'formula', {a: intro * rightA});

  // Single online encoder pass
  g.line([qX + 38, qY, 1146, qY], P.gold, 3, intro * mix(0.3, 1, tOne), true, false, false, 8);
  drawEncoderBlock(g, 1152, 424, 128, 148, P.gold, intro * mix(0.35, 1, tOne));

  // Right 3D Vector Cloud receiving query ray
  const rightCam = makeCam3D({
    yaw: mix(-0.62, -0.22, ease(clamp((b.frame - 900) / 1100))),
    pitch: 0.36,
    dist: 4.6,
    cx: 1595,
    cy: 495,
    scale: 610,
  });
  drawGrid3D(g, rightCam, {
    xRange: [-1.15, 1.15],
    yRange: [-1.15, 1.15],
    z: -0.95,
    stepX: 0.575,
    stepY: 0.575,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * rightA * 0.25,
    borderAlpha: intro * rightA * 0.55,
    main: true,
  });

  const qVec3: Vec3 = [0.62, 0.54, 0.42];
  const qPr = rightCam.project(qVec3);
  const winIdx = 12;
  const winPt = S43_POINTS[winIdx];
  const winPr = rightCam.project(winPt);

  // Incoming query arrow from online encoder into 3D point qVec3
  if (tOne > 0.005) {
    g.bezier([1284, 498], [1375, 498], [mix(1375, qPr.x, 0.5), qPr.y], [qPr.x, qPr.y], P.gold, {
      st: 3.0,
      a: tOne * 0.92,
      t: tOne,
      arrow: true,
      glow: 10,
    });
  }

  // Inner-product rays to top nearby points in 3D cloud
  if (tArg > 0.005) {
    const scored = S43_POINTS.map((p, idx) => ({
      idx,
      p,
      pr: rightCam.project(p),
      dot: p[0] * qVec3[0] + p[1] * qVec3[1] + p[2] * qVec3[2],
    })).sort((a, b2) => b2.dot - a.dot);

    for (let k = 0; k < 6; k++) {
      const item = scored[k];
      const isWinner = k === 0;
      const rayA = on(b, 'argmax', 32, k * 6);
      g.line(
        [qPr.x, qPr.y, item.pr.x, item.pr.y],
        isWinner ? P.green : P.gold,
        isWinner ? 3.2 : 1.6,
        rayA * (isWinner ? 0.95 : 0.45),
        false,
        false,
        !isWinner,
        isWinner ? 12 : 4,
      );
      if (isWinner) {
        drawRing(g, item.pr.x, item.pr.y, 18, P.green, {st: 3, a: rayA, glow: 14});
      }
    }
  }

  // Render right 3D cloud + embedded query
  drawCloud3D(g, rightCam, [
    ...S43_POINTS.map((p, idx) => {
      const isClose = p[0] * qVec3[0] + p[1] * qVec3[1] + p[2] * qVec3[2] > 0.72;
      return {
        p,
        color: idx === winIdx && tArg > 0.5 ? P.green : isClose ? P.lightCyan : P.cyan,
        r: isClose ? 6.5 : 4.8,
        a: intro * rightA * (isClose ? 0.95 : 0.55),
        glow: isClose ? 8 : 3,
        main: idx < 16,
      };
    }),
    {
      p: qVec3,
      color: P.gold,
      r: 10.5,
      a: tOne,
      glow: 18,
      main: true,
    },
  ]);

  if (tOne > 0.4) {
    g.tex(`\\textcolor{${P.gold}}{\\phi_\\theta(q)}`, qPr.x + 28, qPr.y - 44, 25, 'formula', {
      a: ease((tOne - 0.4) / 0.6),
      align: 'left',
    });
  }
  if (tArg > 0.4 && winPr.visible) {
    safeText(g, 'Nearest Hit', winPr.x - 28, Math.max(255, winPr.y - 44), 21, 'anchor', {
      color: P.green,
      a: ease((tArg - 0.4) / 0.6),
      align: 'right',
      weight: 700,
    });
  }
};

// ============================================================================
// s44: Brute-Force O(Nm) Cost vs ANN Speedup (2395f)
// ============================================================================
const S44_CLOUD: readonly {p: Vec3; angle: number; dist: number}[] = Array.from({length: 120}, (_, i) => {
  const th = (i / 120) * Math.PI * 2 + (hash01(i + 5) - 0.5) * 0.14;
  const rad = 0.25 + 1.22 * Math.sqrt(hash01(i * 7 + 3));
  const z = (hash01(i * 11 + 2) - 0.5) * 1.15;
  const p: Vec3 = [rad * Math.cos(th), rad * Math.sin(th), z];
  const dist = Math.hypot(p[0] - 0.68, p[1] - 0.55, p[2] - 0.28);
  return {p, angle: (th + Math.PI * 2) % (Math.PI * 2), dist};
});

const drawS44: Draw = (g, b) => {
  const intro = b.intro(0.55);
  const tBrute = on(b, 'brute', 38);
  const tScan = on(b, 'scan', 36);
  const tCost = on(b, 'focus', 44);
  const tScale = on(b, 'scale', 48);
  const tAnn = on(b, 'ann', 48);
  const [bruteA, annA] = crossfade(tAnn);

  // Left dominant 3D point cloud (cx = 585, cy = 465)
  const cam = makeCam3D({
    yaw: mix(-0.72, -0.35, ease(b.frame / 2100)),
    pitch: 0.36,
    dist: 5.2,
    cx: 585,
    cy: 465,
    scale: 750,
  });

  drawGrid3D(g, cam, {
    xRange: [-1.5, 1.5],
    yRange: [-1.5, 1.5],
    z: -0.68,
    stepX: 0.6,
    stepY: 0.6,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.24,
    borderAlpha: intro * 0.55,
    main: true,
  });

  // Mode header above 3D cloud using phaseSwap (zero overlap)
  const [lblOut, lblIn] = phaseSwap(tAnn);
  if (lblOut > 0.005) {
    safeText(g, 'Brute-Force Scan', 590, 96, 30, 'anchor', {
      color: P.coral,
      a: intro * mix(0.65, 1, tBrute) * lblOut,
      weight: 700,
    });
  }
  if (lblIn > 0.005) {
    safeText(g, 'ANN Index', 590, 96, 30, 'anchor', {
      color: P.green,
      a: lblIn,
      weight: 700,
    });
  }

  const q3: Vec3 = [0.68, 0.55, 0.28];
  const qPr = cam.project(q3);

  // Continuous radar angle sweep during brute-force phase (smooth, zero hard-cut)
  const sweepProg = clamp((b.frame - 384) / 1450);
  const sweepAngle = sweepProg * Math.PI * 2;
  const originPr = cam.project([0, 0, 0]);

  if (tBrute > 0.005 && bruteA > 0.005) {
    const tip3: Vec3 = [1.5 * Math.cos(sweepAngle), 1.5 * Math.sin(sweepAngle), 0.05];
    const tipPr = cam.project(tip3);
    const trail3: Vec3 = [1.5 * Math.cos(sweepAngle - 0.38), 1.5 * Math.sin(sweepAngle - 0.38), 0.05];
    const trailPr = cam.project(trail3);
    g.poly(
      [
        [originPr.x, originPr.y],
        [trailPr.x, trailPr.y],
        [tipPr.x, tipPr.y],
      ],
      {fill: P.coral, fill2: P.orange, line: P.coral, st: 1.5, a: tBrute * bruteA * 0.32, fillAlpha: 0.34, glow: 8},
    );
    g.line([originPr.x, originPr.y, tipPr.x, tipPr.y], P.coral, 3.0, tBrute * bruteA * 0.92, false, false, false, 12);
  }

  // ANN hierarchical beam straight to local neighborhood
  if (annA > 0.005) {
    const wp1 = cam.project([-0.85, -0.55, 0.45]);
    const wp2 = cam.project([0.12, 0.15, 0.36]);
    const hop1 = ease(clamp((b.frame - 1992) / 35));
    const hop2 = ease(clamp((b.frame - 2022) / 35));
    g.bezier([wp1.x, wp1.y], [mix(wp1.x, wp2.x, 0.5), wp1.y - 45], [wp2.x - 20, wp2.y - 20], [wp2.x, wp2.y], P.cyan, {
      st: 3.4,
      a: annA * 0.92,
      t: hop1,
      arrow: true,
      glow: 12,
    });
    g.bezier([wp2.x, wp2.y], [mix(wp2.x, qPr.x, 0.5), wp2.y - 35], [qPr.x - 25, qPr.y - 18], [qPr.x, qPr.y], P.green, {
      st: 3.6,
      a: annA * 0.95,
      t: hop2,
      arrow: true,
      glow: 14,
    });
    drawRing(g, qPr.x, qPr.y, 78, P.green, {st: 2.8, a: annA * hop2 * 0.9, glow: 14, main: true});
    safeText(g, 'Local Neighborhood', qPr.x + 88, qPr.y - 62, 20, 'anchor', {
      color: P.green,
      a: annA * hop2,
      align: 'left',
      weight: 700,
    });
  }

  // Render 3D cloud points with smooth color transitions
  const cloudPts: CloudPt[] = [];
  for (let i = 0; i < S44_CLOUD.length; i++) {
    const item = S44_CLOUD[i];
    const scanned = clamp((sweepAngle - item.angle) / 0.25) * tScan;
    const isNear = item.dist < 0.64;
    // Brute-force layer
    if (bruteA > 0.005) {
      cloudPts.push({
        p: item.p,
        color: scanned > 0.5 ? P.coral : P.cyan,
        r: scanned > 0.5 ? 6.2 : 4.6,
        a: intro * bruteA * mix(0.45, 0.92, scanned),
        glow: scanned > 0.5 ? 8 : 3,
        main: i < 24,
      });
    }
    // ANN layer
    if (annA > 0.005) {
      cloudPts.push({
        p: item.p,
        color: isNear ? P.green : P.axis,
        r: isNear ? 7.8 : 3.8,
        a: intro * annA * (isNear ? 0.98 : 0.22),
        glow: isNear ? 12 : 0,
        main: isNear,
      });
    }
  }
  cloudPts.push({p: q3, color: P.gold, r: 10.5, a: intro, glow: 16, main: true});
  drawCloud3D(g, cam, cloudPts);
  g.tex(`\\textcolor{${P.gold}}{\\phi_\\theta(q)}`, qPr.x + 16, qPr.y - 34, 25, 'formula', {
    a: intro,
    align: 'left',
  });

  // --- RIGHT PANEL: Cost Formula O(Nm) + Latency Scaling Plot (x = 1170..1820) ---
  if (tCost > 0.005) {
    g.tex(
      `\\text{Cost} = O(\\textcolor{${P.coral}}{N}\\,\\textcolor{${P.gold}}{m})`,
      1505,
      160,
      38,
      'formula',
      {color: P.white, a: tCost, write: on(b, 'focus', 44)},
    );
  }

  // Scaling chart: Latency vs Corpus Size N (10^3 -> 10^9)
  const ax = createAxes2D({
    x0: 1210,
    y0: 760,
    x1: 1810,
    y1: 310,
    xRange: [0, 6],
    yRange: [0, 10],
  });
  const plotA = intro * mix(0.35, 1, tCost);
  drawAxes2D(g, ax, {
    a: plotA,
    xTicks: [0, 2, 4, 6],
    yTicks: [0, 5, 10],
    xFmt: () => '',
    yFmt: v => (v === 0 ? '0' : v === 5 ? '1s' : '10s+'),
    gridAlpha: 0.14,
    axisColor: P.axis,
    main: true,
  });
  // Crisp TeX powers of 10 on x-axis (no raw ASCII ^!)
  [0, 2, 4, 6].forEach((xv, idx) => {
    g.tex(`10^${3 + idx * 2}`, ax.px(xv), ax.y0 + 30, 22, 'number', {color: P.gloss, a: plotA});
  });
  safeText(g, 'Corpus Size N', 1510, 825, 22, 'gloss', {color: P.gloss, a: plotA});
  safeText(g, 'Latency', 1205, 282, 22, 'gloss', {color: P.gloss, a: plotA});

  // Brute-force blowing-up curve
  const bfGrow = mix(0.28, 1, tScale);
  drawCurve2D(g, ax, x => 0.14 * Math.pow(2.04, x), {
    color: P.coral,
    st: 4.0,
    a: plotA * mix(1, 0.55, annA),
    t: bfGrow,
    glow: 12,
    main: true,
  });
  if (tScale > 0.25) {
    safeText(g, 'Brute Force', 1680, 355, 22, 'anchor', {
      color: P.coral,
      a: ease((tScale - 0.25) / 0.75) * mix(1, 0.55, annA),
      weight: 700,
    });
  }

  // Flat logarithmic ANN speedup curve
  if (annA > 0.005) {
    drawCurve2D(g, ax, x => 0.35 + 0.22 * Math.log2(x + 1.5), {
      color: P.green,
      st: 4.2,
      a: annA,
      t: annA,
      glow: 14,
      main: true,
    });
    safeText(g, 'ANN Index', 1690, 678, 23, 'anchor', {
      color: P.green,
      a: annA,
      weight: 700,
    });
  }
};

// ============================================================================
// s45: Question #4 — Avoiding Random Storage Round Trips (2438f + 180f hold)
// CRITICAL: Keep (880..1040, 770..885) 100% PURE BLACK for #FFD43B arc!
// ============================================================================
const S45_RAM_NODES: readonly Point[] = [
  [215, 275],
  [370, 245],
  [510, 315],
  [245, 430],
  [410, 415],
  [535, 485],
  [290, 565],
  [460, 580],
];
const S45_RAM_EDGES: readonly [number, number][] = [
  [0, 1], [1, 2], [0, 3], [1, 4], [2, 4], [2, 5], [3, 4], [4, 5], [3, 6], [4, 7], [5, 7], [6, 7],
];

const drawS45: Draw = (g, b) => {
  const intro = b.intro(0.55);
  const tHnsw = on(b, 'hnsw', 40);
  const tStore = on(b, 'storage', 44);
  const tHops = on(b, 'hops', 44);
  const tQ = on(b, 'question', 44);

  // Upper-stage hardware tiers strictly inside y ∈ [110, 725] (well clear of y=770..885!)
  // --- LEFT TIER: Fast RAM (x = 110..625, y = 175..645) ---
  const ramX = 110;
  const ramY = 175;
  const ramW = 515;
  const ramH = 470;
  g.poly(
    [
      [ramX, ramY],
      [ramX + ramW, ramY],
      [ramX + ramW, ramY + ramH],
      [ramX, ramY + ramH],
    ],
    {fill: P.cyan, line: P.cyan, st: 2.6, a: intro * 0.92, fillAlpha: 0.08, glow: 8, main: true},
  );
  safeText(g, 'RAM', ramX + ramW * 0.5, ramY - 28, 30, 'anchor', {
    color: P.cyan,
    a: intro,
    weight: 700,
  });

  // In-RAM HNSW graph edges & nodes
  const graphA = intro * mix(0.45, 1, tHnsw);
  for (const [u, v] of S45_RAM_EDGES) {
    const pu = S45_RAM_NODES[u];
    const pv = S45_RAM_NODES[v];
    g.line([pu[0], pu[1], pv[0], pv[1]], P.blue, 2.0, graphA * 0.65);
  }
  // Fast local HNSW hop path inside RAM (0 -> 1 -> 4 -> 5)
  const localPath = [0, 1, 4, 5];
  if (tHnsw > 0.005) {
    for (let k = 0; k < localPath.length - 1; k++) {
      const segT = on(b, 'hnsw', 28, k * 24);
      const p0 = S45_RAM_NODES[localPath[k]];
      const p1 = S45_RAM_NODES[localPath[k + 1]];
      g.line(
        [p0[0], p0[1], mix(p0[0], p1[0], segT), mix(p0[1], p1[1], segT)],
        P.gold,
        3.4,
        segT * mix(1, 0.35, tHops),
        true,
        false,
        false,
        10,
      );
    }
  }
  for (let i = 0; i < S45_RAM_NODES.length; i++) {
    const [nx, ny] = S45_RAM_NODES[i];
    const isActive = localPath.includes(i) && tHnsw > 0.3;
    drawGlowDot(g, nx, ny, isActive ? 9.5 : 7, isActive ? P.gold : P.cyan, {
      a: graphA,
      glow: isActive ? 12 : 5,
    });
  }
  safeText(g, 'Fast Local Hops', ramX + ramW * 0.5, ramY + ramH + 34, 22, 'gloss', {
    color: P.lightCyan,
    a: graphA * mix(1, 0.45, tHops),
  });

  // --- CENTER NETWORK BOUNDARY (x = 875, y = 165..670) ---
  const netX = 875;
  const netA = intro * mix(0.22, 0.9, tStore);
  g.line([netX, 165, netX, 665], P.coral, 2.4, netA * 0.72, false, false, true);
  safeText(g, 'Network Boundary', netX, 134, 21, 'gloss', {
    color: P.coral,
    a: netA,
  });

  // --- RIGHT TIER: Massive Object Storage Reservoir (x = 1120..1825, y = 155..670) ---
  const stX = 1120;
  const stY = 155;
  const stW = 705;
  const stH = 515;
  const storeA = intro * mix(0.28, 1, tStore);
  g.poly(
    [
      [stX, stY],
      [stX + stW, stY],
      [stX + stW, stY + stH],
      [stX, stY + stH],
    ],
    {fill: P.blue, line: P.axis, st: 2.6, a: storeA, fillAlpha: 0.1, main: true},
  );
  safeText(g, 'Object Storage', stX + stW * 0.5, stY - 28, 30, 'anchor', {
    color: P.gloss,
    a: storeA,
    weight: 700,
  });

  // Dense grid of vector blocks inside Object Storage
  const cols = 10;
  const rows = 7;
  const padX = 28;
  const padY = 28;
  const cellW = (stW - padX * 2) / cols;
  const cellH = (stH - padY * 2) / rows;
  const hitCells: readonly [number, number][] = [
    [1, 2],
    [4, 7],
    [2, 5],
    [5, 2],
    [3, 8],
    [6, 5],
  ];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const bx = stX + padX + c * cellW + 4;
      const by = stY + padY + r * cellH + 4;
      const hitIdx = hitCells.findIndex(([hr, hc]) => hr === r && hc === c);
      const hitT = hitIdx >= 0 ? on(b, 'hops', 30, hitIdx * 24) : 0;
      g.data([bx, by, cellW - 10, cellH - 10], hitT > 0.5 ? P.coral : P.blue, storeA * mix(0.22, 0.88, hitT), hitT * 10);
    }
  }
  safeText(g, 'Billions of Vectors', stX + stW * 0.5, stY + stH + 34, 22, 'gloss', {
    color: P.gloss,
    a: storeA,
  });

  // --- RANDOM ROUND TRIPS ZIG-ZAGGING ACROSS NETWORK BOUNDARY ---
  if (tHops > 0.005) {
    const startPt: Point = [535, 340];
    for (let k = 0; k < hitCells.length; k++) {
      const [hr, hc] = hitCells[k];
      const tx = stX + padX + (hc + 0.5) * cellW;
      const ty = stY + padY + (hr + 0.5) * cellH;
      const hopT = on(b, 'hops', 32, k * 24);
      const backT = on(b, 'hops', 32, k * 24 + 14);
      const midYOut = mix(startPt[1], ty, 0.5) - 54 + (k % 2) * 28;
      const midYBack = mix(startPt[1], ty, 0.5) + 52;
      g.bezier(
        [startPt[0], startPt[1] + k * 22],
        [740, midYOut],
        [990, midYOut],
        [tx, ty],
        P.coral,
        {st: 2.8, a: hopT * 0.88, t: hopT, arrow: true, glow: 10},
      );
      g.bezier(
        [tx, ty],
        [990, midYBack],
        [740, midYBack],
        [startPt[0], startPt[1] + k * 22 + 12],
        P.orange,
        {st: 2.2, a: backT * 0.72, t: backT, dashed: true, arrow: true},
      );
    }

    safeText(g, 'Random Round Trips', 875, 700, 26, 'anchor', {
      color: P.coral,
      a: tHops,
      weight: 700,
    });
  }

  // --- SOCRATIC QUESTION CONSTRAINTS (strictly upper center, y <= 105, leaving y=770..885 spotless) ---
  if (tQ > 0.005) {
    // Left crossed-out O(Nm)
    g.tex(`O(Nm)`, 620, 76, 30, 'formula', {color: P.coral, a: tQ * 0.9});
    g.line([552, 76, 688, 76], P.coral, 3.2, tQ, false, false, false, 8);

    // Center golden question beacon
    g.text('?', 960, 74, 46, 'question', {color: P.gold, a: tQ, weight: 700});

    // Right crossed-out Random Hops
    safeText(g, 'Random Hops', 1295, 76, 26, 'anchor', {color: P.coral, a: tQ * 0.9, weight: 700});
    g.line([1195, 76, 1395, 76], P.coral, 3.2, tQ, false, false, false, 8);
  }
};

// ============================================================================
// s46: HNSW, Quantization, IVF & Centroid-Based ANN (3002f)
// ============================================================================
type S46Cluster = {c: Vec3; color: string; pts: Vec3[]; selected: boolean};
const S46_CLUSTERS: readonly S46Cluster[] = (() => {
  const specs: readonly [Vec3, string, boolean][] = [
    [[-1.05, 0.78, 0.35], P.blue, false],
    [[0.78, 0.72, 0.42], P.gold, true],
    [[-0.95, -0.78, -0.15], P.purple, false],
    [[0.15, -0.92, 0.25], P.blue, false],
    [[0.92, -0.22, -0.25], P.cyan, true],
    [[-0.12, 0.12, -0.58], P.magenta, false],
  ];
  return specs.map(([c, color, selected], ci) => {
    const pts: Vec3[] = [];
    for (let k = 0; k < 18; k++) {
      pts.push([
        c[0] + (hash01(ci * 37 + k * 3 + 1) - 0.5) * 0.54,
        c[1] + (hash01(ci * 37 + k * 3 + 2) - 0.5) * 0.54,
        c[2] + (hash01(ci * 37 + k * 3 + 3) - 0.5) * 0.42,
      ]);
    }
    return {c, color, pts, selected};
  });
})();

const drawS46: Draw = (g, b) => {
  const intro = b.intro(0.55);
  const tIntro = on(b, 'centroidIntro', 40);
  const tClass = on(b, 'classics', 44);
  const tPart = on(b, 'focus', 48);
  const tCent = on(b, 'centroids', 44);
  const tQ = on(b, 'query', 44);
  const tFetch = on(b, 'fetch', 50);
  const tRerank = on(b, 'rerank', 48);

  // Vertical subtle divider between classic in-memory ANN (left) and Centroid ANN (right)
  g.line([675, 110, 675, 845], P.axis, 1.6, intro * 0.45, false, false, true);

  // === LEFT COMPACT COLUMN (x = 76..630): HNSW & Quantization / IVF ===
  const leftDim = mix(1, 0.46, tFetch);
  const classA = intro * mix(0.25, 1, tClass) * leftDim;

  // Upper-left: 3-Layer HNSW Skip-Graph (y = 115..455)
  safeText(g, 'HNSW', 352, 114, 26, 'anchor', {color: P.cyan, a: classA, weight: 700});
  const layerYs = [180, 290, 405];
  const layerNodes: Point[][] = [
    [[165, 180], [365, 180], [545, 180]],
    [[125, 290], [240, 290], [365, 290], [475, 290], [575, 290]],
    [[105, 405], [175, 405], [245, 405], [315, 405], [385, 405], [455, 405], [525, 405], [595, 405]],
  ];
  for (let l = 0; l < 3; l++) {
    const ly = layerYs[l];
    g.poly(
      [
        [92, ly - 24],
        [612, ly - 24],
        [596, ly + 24],
        [76, ly + 24],
      ],
      {fill: P.blue, line: P.axis, st: 1.3, a: classA * 0.72, fillAlpha: 0.12, main: true},
    );
    const nodes = layerNodes[l];
    for (let i = 0; i < nodes.length - 1; i++) {
      g.line([nodes[i][0], nodes[i][1], nodes[i + 1][0], nodes[i + 1][1]], P.cyan, 1.6, classA * 0.55);
    }
    for (const [nx, ny] of nodes) {
      drawGlowDot(g, nx, ny, l === 0 ? 7.5 : l === 1 ? 6 : 4.8, P.cyan, {a: classA, glow: 5});
    }
  }
  // Glowing golden descent trajectory across HNSW layers
  const hnswPath: Point[] = [[165, 180], [365, 180], [365, 290], [475, 290], [455, 405], [525, 405]];
  for (let i = 0; i < hnswPath.length - 1; i++) {
    const ptA = hnswPath[i];
    const ptB = hnswPath[i + 1];
    const segT = on(b, 'classics', 26, i * 10);
    g.line(
      [ptA[0], ptA[1], mix(ptA[0], ptB[0], segT), mix(ptA[1], ptB[1], segT)],
      P.gold,
      3.0,
      segT * classA,
      true,
      false,
      false,
      8,
    );
  }

  // Lower-left: Quantization & IVF (y = 505..820)
  safeText(g, 'Quantization & IVF', 352, 502, 26, 'anchor', {color: P.purple, a: classA, weight: 700});
  const ivfCells = [0, 1, 2, 3];
  for (const c of ivfCells) {
    const cy = 546 + c * 66;
    // Quantized centroid key
    g.gradRect([98, cy, 118, 46], P.purple, P.blue, {dir: 'x', line: P.purple, st: 1.6, a: classA * 0.9, main: true});
    g.tex(`c_${c + 1}`, 157, cy + 23, 24, 'formula', {color: P.white, a: classA});
    g.line([222, cy + 23, 268, cy + 23], P.gloss, 2, classA * 0.75, true);
    // Inverted posting list of quantized codes
    for (let j = 0; j < 4; j++) {
      const bx = 278 + j * 82;
      g.data([bx, cy + 6, 70, 34], c === 1 ? P.cyan : P.blue, classA * (c === 1 ? 0.75 : 0.36));
    }
  }

  // === RIGHT DOMINANT STAGE (x = 720..1855): Centroid-Based ANN ===
  safeText(g, 'Centroid ANN', 1285, 86, 32, 'anchor', {
    color: P.gold,
    a: intro * mix(0.65, 1, tIntro),
    weight: 700,
  });

  // Compact RAM Centroid Index bar (top-right, y = 128..226)
  const ramX = 760;
  const ramY = 128;
  const ramW = 1045;
  const ramH = 92;
  const centBarA = intro * mix(0.28, 1, tCent);
  g.poly(
    [
      [ramX, ramY],
      [ramX + ramW, ramY],
      [ramX + ramW, ramY + ramH],
      [ramX, ramY + ramH],
    ],
    {fill: P.cyan, line: P.cyan, st: 2.2, a: centBarA, fillAlpha: 0.1, glow: 6, main: true},
  );
  safeText(g, 'RAM Centroids', ramX + 118, ramY + 46, 22, 'anchor', {
    color: P.cyan,
    a: centBarA,
    weight: 700,
  });

  // 6 compact centroid slots inside RAM
  const centSlotPos: Point[] = [];
  for (let ci = 0; ci < 6; ci++) {
    const sx = ramX + 275 + ci * 128;
    const sy = ramY + 46;
    centSlotPos.push([sx, sy]);
    const cl = S46_CLUSTERS[ci];
    const isSel = cl.selected && tQ > 0.3;
    drawRing(g, sx, sy, isSel ? 24 : 18, isSel ? P.gold : P.lightCyan, {
      st: isSel ? 3.0 : 1.8,
      a: centBarA * (isSel ? 1 : 0.6),
      glow: isSel ? 12 : 4,
    });
    g.tex(`\\mu_${ci + 1}`, sx, sy, 23, 'formula', {
      color: isSel ? P.gold : P.white,
      a: centBarA,
    });
  }

  // Incoming query q hitting RAM centroid index first
  if (tQ > 0.005) {
    const qx = 735;
    const qy = 290;
    drawGlowDot(g, qx, qy, 13, P.gold, {a: tQ, glow: 16, main: true});
    g.tex(`\\textcolor{${P.gold}}{q}`, qx, qy + 34, 28, 'formula', {a: tQ});
    for (const selIdx of [1, 4]) {
      const [tx, ty] = centSlotPos[selIdx];
      g.bezier([qx + 12, qy - 8], [mix(qx, tx, 0.45), 255], [tx, 240], [tx, ty + 24], P.gold, {
        st: 2.8,
        a: tQ * 0.92,
        t: tQ,
        arrow: true,
        glow: 10,
      });
    }
  }

  // 3D Clustered Object Storage Cloud (y = 285..805)
  const cam = makeCam3D({
    yaw: mix(-0.68, -0.34, ease(clamp((b.frame - 900) / 1600))),
    pitch: 0.36,
    dist: 5.3,
    cx: 1270,
    cy: 520,
    scale: 710,
  });
  drawGrid3D(g, cam, {
    xRange: [-1.45, 1.45],
    yRange: [-1.35, 1.35],
    z: -0.72,
    stepX: 0.58,
    stepY: 0.54,
    color: P.blue,
    borderColor: P.axis,
    a: intro * 0.24,
    borderAlpha: intro * 0.52,
    main: true,
  });
  safeText(g, 'Object Storage Clusters', 1020, 822, 21, 'gloss', {
    color: P.gloss,
    a: intro * mix(0.45, 0.9, tPart),
  });

  // Render 3D clustered points + glowing cluster centroids
  const allPts: CloudPt[] = [];
  const centProjs: Point[] = [];
  for (let ci = 0; ci < S46_CLUSTERS.length; ci++) {
    const cl = S46_CLUSTERS[ci];
    const cPr = cam.project(cl.c);
    centProjs.push([cPr.x, cPr.y]);
    const dimOthers = cl.selected ? 1 : mix(1, 0.16, tFetch);
    for (let k = 0; k < cl.pts.length; k++) {
      allPts.push({
        p: cl.pts[k],
        color: cl.selected && tFetch > 0.4 ? (ci === 1 ? P.gold : P.cyan) : cl.color,
        r: cl.selected ? mix(5.2, 6.8, tFetch) : 4.8,
        a: intro * mix(0.4, 0.92, tPart) * dimOthers,
        glow: cl.selected && tFetch > 0.4 ? 10 : 3,
        main: k < 4,
      });
    }
    allPts.push({
      p: cl.c,
      color: cl.selected ? P.gold : P.white,
      r: cl.selected ? 10 : 7.5,
      a: intro * mix(0.3, 1, tCent) * dimOthers,
      glow: cl.selected ? 16 : 6,
      main: true,
    });
  }
  drawCloud3D(g, cam, allPts);

  // Rings around the 2 selected clusters in 3D space
  if (tQ > 0.005) {
    for (const selIdx of [1, 4]) {
      const [cx, cy] = centProjs[selIdx];
      drawRing(g, cx, cy, 74, selIdx === 1 ? P.gold : P.cyan, {
        st: 2.8,
        a: tQ * 0.85,
        glow: 12,
        main: true,
      });
    }
  }

  // 2 Thick Golden Sequential Block-Read Streams from Object Storage -> RAM Rerank
  if (tFetch > 0.005) {
    for (let k = 0; k < 2; k++) {
      const selIdx = k === 0 ? 1 : 4;
      const [cx, cy] = centProjs[selIdx];
      const [rx, ry] = centSlotPos[selIdx];
      const streamT = on(b, 'fetch', 42, k * 14);
      g.zoomRibbon([cx - 26, cx + 26, cy - 28], [rx - 14, rx + 14, ry + 26], P.gold, {
        fill2: P.cyan,
        line: P.gold,
        st: 2.4,
        a: streamT * 0.62,
        fillAlpha: 0.34,
        t: streamT,
        glow: 12,
      });
    }
    safeText(g, 'Sequential Reads', 1710, 345, 24, 'anchor', {
      color: P.gold,
      a: tFetch,
      weight: 700,
    });
  }

  // Smooth reranked top-3 badge strip on lower-right
  if (tRerank > 0.005) {
    const rx = 1560;
    const ry = 675;
    safeText(g, 'Exact Rerank', rx + 125, ry - 26, 22, 'anchor', {
      color: P.green,
      a: tRerank,
      weight: 700,
    });
    const scores = [0.95, 0.91, 0.86];
    for (let i = 0; i < 3; i++) {
      const y = ry + i * 44;
      const barT = on(b, 'rerank', 30, i * 10);
      g.gradRect([rx, y, 240 * scores[i] * barT, 32], P.green, P.cyan, {
        dir: 'x',
        line: P.green,
        st: 1.4,
        a: barT * 0.92,
        glow: i === 0 ? 10 : 4,
        main: true,
      });
      g.text(`#${i + 1}`, rx - 14, y + 16, 21, 'number', {color: P.gold, a: barT, align: 'right'});
    }
  }
};

// ============================================================================
// s47: Formal Retrieval Evaluation Setup (2465f)
// ============================================================================
const drawS47: Draw = (g, b) => {
  const intro = b.intro(0.55);
  const tBench = on(b, 'bench', 40);
  const tGold = on(b, 'gold', 40);
  const tPred = on(b, 'pred', 44);
  const tMatch = on(b, 'match', 46);

  // Top center benchmark notation: Corpus D + Test Query q
  g.tex(
    `\\mathcal{D} \\;\\times\\; \\textcolor{${P.gold}}{q}`,
    960,
    92,
    40,
    'formula',
    {color: P.white, a: intro * mix(0.6, 1, tBench)},
  );
  safeText(g, 'Evaluation Benchmark', 960, 140, 21, 'gloss', {
    color: P.gloss,
    a: intro * mix(0.5, 0.9, tBench),
  });

  // --- LEFT SET: Gold-Standard Relevant Set R(q) (x = 180..690, y = 225..810) ---
  const goldA = intro * mix(0.35, 1, tGold);
  const gx = 185;
  const gy = 250;
  const gw = 490;
  const gh = 550;
  g.poly(
    [
      [gx, gy],
      [gx + gw, gy],
      [gx + gw, gy + gh],
      [gx, gy + gh],
    ],
    {fill: P.green, line: P.green, st: 2.6, a: goldA, fillAlpha: 0.08, glow: 8, main: true},
  );
  safeText(g, 'Gold Set', gx + gw * 0.5, gy - 58, 25, 'anchor', {
    color: P.green,
    a: goldA,
    weight: 700,
  });
  if (tGold > 0.005) {
    g.tex(`\\textcolor{${P.green}}{R(q)}`, gx + gw * 0.5, gy - 22, 34, 'formula', {
      a: goldA,
      write: on(b, 'gold', 40),
    });
  }

  // 5 Gold relevant documents on the left
  const goldMatched = [true, true, false, true, false];
  const goldPts: Point[] = [];
  for (let i = 0; i < 5; i++) {
    const iy = gy + 44 + i * 98;
    const isHit = goldMatched[i];
    const dimMiss = !isHit ? mix(1, 0.42, tMatch) : 1;
    g.gradRect([gx + 46, iy, gw - 92, 68], P.green, P.cyan, {
      dir: 'x',
      line: isHit ? P.green : P.axis,
      st: isHit ? 2.2 : 1.4,
      a: goldA * dimMiss * 0.85,
      glow: isHit && tMatch > 0.5 ? 10 : 0,
      main: true,
    });
    g.tex(`d^*_${i + 1}`, gx + gw * 0.5, iy + 34, 28, 'formula', {
      color: P.white,
      a: goldA * dimMiss,
    });
    goldPts.push([gx + gw - 42, iy + 34]);
  }

  // --- RIGHT LIST: Predicted Ordered Top-k List R_hat(q) (x = 1230..1740, y = 250..800) ---
  const predA = intro * mix(0.25, 1, tPred);
  const px = 1235;
  const py = 250;
  const pw = 490;
  const ph = 550;
  g.poly(
    [
      [px, py],
      [px + pw, py],
      [px + pw, py + ph],
      [px, py + ph],
    ],
    {fill: P.cyan, line: P.cyan, st: 2.6, a: predA, fillAlpha: 0.08, glow: 8, main: true},
  );
  safeText(g, 'Ranked List', px + pw * 0.5, py - 58, 25, 'anchor', {
    color: P.cyan,
    a: predA,
    weight: 700,
  });
  if (tPred > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{\\hat{R}(q)} = (d_{i_1}(q),\\, \\dots,\\, d_{i_k}(q))`, px + pw * 0.5, py - 22, 30, 'formula', {
      color: P.white,
      a: predA,
      write: on(b, 'pred', 44),
    });
  }

  // 6 ordered ranked list items (ranks 1..6; hits at 1, 3, 5)
  const predHitGoldIdx = [0, -1, 1, -1, 3, -1];
  const predPts: Point[] = [];
  for (let j = 0; j < 6; j++) {
    const jy = py + 24 + j * 86;
    const isHit = predHitGoldIdx[j] >= 0;
    const [baseA, hiA] = crossfade(tMatch);
    const col = isHit && hiA > 0.5 ? P.green : P.cyan;
    const itemAlpha = predA * (isHit ? mix(0.85, 0.96, hiA) : mix(0.75, 0.32, hiA));
    g.gradRect([px + 30, jy, pw - 102, 62], col, P.blue, {
      dir: 'x',
      line: isHit && hiA > 0.5 ? P.gold : P.lightCyan,
      st: isHit && hiA > 0.5 ? 2.4 : 1.5,
      a: itemAlpha,
      glow: isHit && hiA > 0.5 ? 10 : 0,
      main: true,
    });
    g.text(`#${j + 1}`, px + pw - 36, jy + 31, 23, 'number', {
      color: isHit ? P.gold : P.gloss,
      a: predA * mix(0.8, 1, baseA),
    });
    g.tex(`d_{i_${j + 1}}(q)`, px + 30 + (pw - 102) * 0.5, jy + 31, 26, 'formula', {
      color: P.white,
      a: itemAlpha,
    });
    predPts.push([px + 26, jy + 31]);
  }

  // --- BIPARTITE MATCHING LINKS ---
  if (tMatch > 0.005) {
    const pairs: readonly [number, number][] = [
      [0, 0],
      [1, 2],
      [3, 4],
    ];
    pairs.forEach(([gi, pj], k) => {
      const linkT = on(b, 'match', 32, k * 10);
      const p0 = goldPts[gi];
      const p1 = predPts[pj];
      g.bezier(
        p0,
        [mix(p0[0], p1[0], 0.42), p0[1]],
        [mix(p0[0], p1[0], 0.58), p1[1]],
        p1,
        P.gold,
        {st: 3.4, a: linkT * 0.92, t: linkT, arrow: true, glow: 12},
      );
    });
    safeText(g, '3 Hits', 960, 415, 28, 'anchor', {color: P.gold, a: tMatch, weight: 700});
    safeText(g, '2 Missed', 960, 685, 22, 'gloss', {color: P.gloss, a: tMatch * 0.85});
  }
};

// ============================================================================
// s48: Recall@k and Its Order Blind Spot (2443f)
// ============================================================================
const drawS48: Draw = (g, b) => {
  const intro = b.intro(0.55);
  const tForm = on(b, 'formula', 52);
  const tEx = on(b, 'example', 44);
  const tFocus = on(b, 'focus', 40);
  const tBlind = on(b, 'blindspot', 48);
  const tBuried = on(b, 'buried', 44);

  // Top center single-call Recall@k equation
  if (tForm > 0.005) {
    g.tex(`\\mathrm{Recall@}k(q) = \\frac{\\left|\\textcolor{${P.green}}{R(q)} \\cap \\{\\textcolor{${P.cyan}}{d_{i_1},\\, \\dots,\\, d_{i_k}}\\}\\right|}{\\left|\\textcolor{${P.green}}{R(q)}\\right|}`, 960, 118, 40, 'formula', {
      color: P.white,
      a: intro * tForm,
      write: on(b, 'formula', 52),
    });
  }

  // Helper to draw a 10-slot top-10 ranked bar
  const drawRankBar = (
    y: number,
    title: string,
    hitIndices: readonly number[],
    a: number,
    warnAccent: boolean,
  ) => {
    if (a <= 0.005) return;
    const x0 = 195;
    const slotW = 114;
    const gap = 12;
    const slotH = 104;

    safeText(g, title, x0, y - 34, 24, 'anchor', {
      color: warnAccent ? P.coral : P.cyan,
      a,
      align: 'left',
      weight: 700,
    });

    for (let j = 0; j < 10; j++) {
      const sx = x0 + j * (slotW + gap);
      const isHit = hitIndices.includes(j);
      if (isHit) {
        g.gradRect([sx, y, slotW, slotH], P.green, P.cyan, {
          dir: 'y',
          line: warnAccent ? P.coral : P.gold,
          st: 2.6,
          a: a * 0.94,
          glow: 10,
          main: true,
        });
      } else {
        g.poly(
          [
            [sx, y],
            [sx + slotW, y],
            [sx + slotW, y + slotH],
            [sx, y + slotH],
          ],
          {fill: P.blue, line: P.axis, st: 1.6, a: a * 0.65, fillAlpha: 0.1, main: true},
        );
      }
      g.text(`${j + 1}`, sx + slotW * 0.5, y + slotH + 24, 20, 'number', {
        color: isHit ? (warnAccent ? P.coral : P.gold) : P.gloss,
        a: a * 0.9,
      });
      if (isHit) {
        g.tex(`\\in R`, sx + slotW * 0.5, y + slotH * 0.5, 24, 'formula', {
          color: P.white,
          a,
        });
      }
    }

    // Score badge on the right
    const badgeX = 1520;
    g.poly(
      [
        [badgeX, y + 6],
        [badgeX + 265, y + 6],
        [badgeX + 265, y + slotH - 6],
        [badgeX, y + slotH - 6],
      ],
      {
        fill: warnAccent ? P.coral : P.green,
        line: warnAccent ? P.coral : P.gold,
        st: 2.4,
        a: a * 0.92,
        fillAlpha: 0.16,
        glow: 8,
        main: true,
      },
    );
    g.tex(
      `\\frac{3}{5} = \\textcolor{${warnAccent ? P.coral : P.gold}}{0.60}`,
      badgeX + 132,
      y + slotH * 0.5,
      32,
      'formula',
      {color: P.white, a},
    );
  };

  // --- BAR A: Gold hits at Ranks 1, 2, 3 ---
  const barAA = intro * mix(0.32, 1, tEx);
  drawRankBar(295, 'Ranking A · Top Ranks', [0, 1, 2], barAA, false);

  // Subtle gold set count readout |R(q)| = 5
  if (tFocus > 0.005) {
    g.tex(`|\\textcolor{${P.green}}{R(q)}| = 5`, 1325, 261, 26, 'formula', {
      color: P.white,
      a: tFocus,
    });
  }

  // --- BAR B: Standby slot track -> Gold hits buried at Ranks 8, 9, 10 ---
  const barBA = intro * mix(0.18, 1, tBlind);
  drawRankBar(565, 'Ranking B · Buried Hits', tBlind > 0.01 ? [7, 8, 9] : [], barBA, tBlind > 0.01);

  if (tBlind > 0.005) {
    // Sweeping arrow showing shift from Rank 1 to Rank 10
    const arrowT = on(b, 'blindspot', 42, 18);
    g.bezier([315, 435], [760, 505], [1040, 505], [1340, 548], P.coral, {
      st: 3.0,
      a: arrowT * 0.9,
      t: arrowT,
      arrow: true,
      dashed: true,
      glow: 10,
    });

    // Equal sign connecting both 0.60 badges -> Order Blind!
    g.tex(`=`, 1652, 480, 44, 'formula', {color: P.coral, a: tBlind});
    safeText(g, 'Order Blind', 1652, 738, 28, 'anchor', {
      color: P.coral,
      a: tBlind * mix(0.75, 1, tBuried),
      weight: 700,
    });
  }
};

// ============================================================================
// s49: Discounted Cumulative Gain (DCG@k) (2769f)
// ============================================================================
const S49_BASE_GRADES = [1, 2, 0, 1, 0, 1, 0, 0, 1, 3] as const;

const drawS49: Draw = (g, b) => {
  const intro = b.intro(0.55);
  const tIntro = on(b, 'ndcgIntro', 44);
  const tGrade = on(b, 'focus', 44);
  const tEq = on(b, 'dcgEq', 54);
  const tLog = on(b, 'logDisc', 48);
  const tExp = on(b, 'expGain', 44);

  // Top center Eq. 16.1 DCG@k formula
  if (tEq > 0.005) {
    g.tex(`\\mathrm{DCG@}k(q) = \\sum_{j=1}^{k} \\frac{\\textcolor{${P.gold}}{s^*(q, d_{i_j(q)})}}{\\textcolor{${P.cyan}}{\\log_2(j + 1)}}`, 935, 110, 40, 'formula', {
      color: P.white,
      a: tEq,
      write: on(b, 'dcgEq', 54),
    });
  } else {
    // Clean initial header cue before DCG formula writes (mutually exclusive)
    safeText(g, 'Eq. 16.1 · DCG@k', 935, 110, 32, 'anchor', {
      color: P.gold,
      a: intro * tIntro * (1 - on(b, 'dcgEq', 26, -26)),
      weight: 700,
    });
  }

  // Main 2D coordinate plot: Rank j = 1..10 vs Log Discount Weight 1 / log_2(j+1)
  const ax = createAxes2D({
    x0: 165,
    y0: 785,
    x1: 1475,
    y1: 275,
    xRange: [0.4, 10.6],
    yRange: [0, 1.15],
  });
  drawAxes2D(g, ax, {
    a: intro * mix(0.55, 1, tIntro),
    xTicks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    yTicks: [0, 0.25, 0.5, 0.75, 1.0],
    yFmt: v => v.toFixed(2),
    gridAlpha: 0.14,
    axisColor: P.axis,
    main: true,
  });
  safeText(g, 'Rank j', 820, 848, 23, 'gloss', {color: P.gloss, a: intro});
  safeText(g, 'Weight', 165, 244, 22, 'gloss', {color: P.cyan, a: intro});

  // Smooth swap of grade 3 from rank 10 to rank 1 during logDisc cue!
  const swapT = ease(clamp((b.frame - 2256) / 140));
  const weightAt = (j: number) => 1 / Math.log2(j + 1);

  // Draw the smooth logarithmic discount curve 1 / log_2(j+1)
  drawCurve2D(g, ax, x => 1 / Math.log2(x + 1), {
    xMin: 1,
    xMax: 10,
    color: P.cyan,
    st: 4.0,
    a: intro * mix(0.35, 0.96, Math.max(tIntro, tEq)),
    t: mix(0.35, 1, Math.max(tIntro, tEq)),
    glow: 12,
    main: true,
  });
  if (tEq > 0.4) {
    g.tex(`\\frac{1}{\\log_2(j+1)}`, ax.px(5.8), ax.py(weightAt(5.8)) - 60, 28, 'formula', {
      color: P.cyan,
      a: ease((tEq - 0.4) / 0.6),
    });
  }

  // Weighted pillars at each rank j = 1..10
  let totalDcg = 0;
  for (let idx = 0; idx < 10; idx++) {
    const j = idx + 1;
    // Rank 1 and Rank 10 swap their relevance grades smoothly (1 <-> 3)
    const grade =
      j === 1
        ? mix(S49_BASE_GRADES[0], S49_BASE_GRADES[9], swapT)
        : j === 10
          ? mix(S49_BASE_GRADES[9], S49_BASE_GRADES[0], swapT)
          : S49_BASE_GRADES[idx];

    const w = weightAt(j);
    const contrib = grade * w;
    totalDcg += contrib;

    const sx = ax.px(j);
    const pillarW = 64;
    const hVal = Math.min(1.08, (contrib / 3.0) * 1.04);
    const topY = ax.py(hVal);
    const barH = Math.max(0, ax.y0 - topY);

    if (barH > 2 && tGrade > 0.005) {
      const isSwapped = j === 1 || j === 10;
      g.gradRect(
        [sx - pillarW * 0.5, topY, pillarW, barH],
        isSwapped ? P.gold : P.cyan,
        P.blue,
        {
          dir: 'y',
          line: isSwapped ? P.gold : P.lightCyan,
          st: isSwapped ? 2.4 : 1.5,
          a: tGrade * 0.9,
          glow: isSwapped && swapT > 0.2 ? 12 : 4,
          main: true,
        },
      );
    }

    // Weight dot on the log curve
    drawGlowDot(g, sx, ax.py(w), 6, P.cyan, {a: intro * 0.9, glow: 6});

    // Grade pill s* above each bar
    if (tGrade > 0.005 && grade > 0.05) {
      const displayGrade = j === 1 || j === 10 ? grade.toFixed(1) : String(S49_BASE_GRADES[idx]);
      g.text(displayGrade, sx, Math.min(ax.y0 - 22, topY - 18), 21, 'number', {
        color: j === 1 || j === 10 ? P.gold : P.lightCyan,
        a: tGrade,
      });
    }
  }

  // Smooth arc showing grade 3 gliding from rank 10 to rank 1
  if (tLog > 0.005) {
    g.bezier(
      [ax.px(10), ax.py(0.32)],
      [ax.px(7.2), 295],
      [ax.px(3.5), 295],
      [ax.px(1), ax.py(1.02)],
      P.gold,
      {st: 2.8, a: tLog * 0.85, t: swapT, arrow: true, dashed: true, glow: 10},
    );
  }

  // --- RIGHT COLUMN: Live DCG Total Meter + Footnote 4 Exponential Gain ---
  const mx = 1585;
  const my = 290;
  const mw = 195;
  const mh = 335;
  const meterA = intro * mix(0.25, 1, tGrade);
  g.rect([mx, my, mw, mh], P.axis, 2, meterA * 0.85, true);
  safeText(g, 'DCG Total', mx + mw * 0.5, my - 26, 23, 'anchor', {
    color: P.gold,
    a: meterA,
    weight: 700,
  });

  const fillFrac = clamp(totalDcg / 7.5);
  const fillH = mh * fillFrac;
  g.gradRect([mx + 14, my + mh - fillH, mw - 28, fillH], P.gold, P.cyan, {
    dir: 'y',
    line: P.gold,
    st: 2,
    a: meterA * 0.92,
    glow: 10,
    main: true,
  });
  g.text(totalDcg.toFixed(2), mx + mw * 0.5, my + mh + 34, 30, 'number', {
    color: P.gold,
    a: meterA,
    weight: 700,
  });

  // Footnote 4: Exponential Gain Variant 2^s - 1
  if (tExp > 0.005) {
    safeText(g, 'Exp. Gain', mx + mw * 0.5, 720, 21, 'gloss', {color: P.purple, a: tExp});
    g.tex(`2^{s^*} - 1`, mx + mw * 0.5, 764, 30, 'formula', {
      color: P.purple,
      a: tExp,
      write: on(b, 'expGain', 44),
    });
  }
};

// ============================================================================
// s50: Ideal Ordering & Normalized DCG (NDCG@k) (2562f)
// ============================================================================
const S50_ITEMS = [
  {id: 'a', grade: 1, startIdx: 0, sortedIdx: 3, color: P.cyan},
  {id: 'b', grade: 3, startIdx: 1, sortedIdx: 0, color: P.gold},
  {id: 'c', grade: 0, startIdx: 2, sortedIdx: 5, color: P.axis},
  {id: 'd', grade: 2, startIdx: 3, sortedIdx: 2, color: P.green},
  {id: 'e', grade: 3, startIdx: 4, sortedIdx: 1, color: P.gold},
  {id: 'f', grade: 1, startIdx: 5, sortedIdx: 4, color: P.cyan},
] as const;

const drawS50: Draw = (g, b) => {
  const intro = b.intro(0.55);
  const tR1 = on(b, 'r1', 34);
  const tR3 = on(b, 'r3', 34);
  const tR7 = on(b, 'r7', 34);
  const tSort = on(b, 'sort', 100);
  const tIdcg = on(b, 'idcg', 44);
  const tNdcg = on(b, 'ndcgEq', 50);
  const tZero = on(b, 'zeroCase', 36);

  // Top center NDCG@k equation (Eqs. 16.2-16.3)
  if (tNdcg > 0.005) {
    g.tex(
      `\\mathrm{NDCG@}k(q) = \\frac{\\textcolor{${P.cyan}}{\\mathrm{DCG@}k(q)}}{\\textcolor{${P.gold}}{\\mathrm{IDCG@}k(q)}} \\in [0, 1]`,
      960,
      102,
      40,
      'formula',
      {color: P.white, a: tNdcg, write: on(b, 'ndcgEq', 50)},
    );
  }

  // === LEFT STAGE (x = 95..760, y = 240..790): Logarithmic Discount Checkpoints ===
  const leftDim = mix(1, 0.55, tSort);
  const ax = createAxes2D({
    x0: 145,
    y0: 770,
    x1: 725,
    y1: 270,
    xRange: [0.5, 8.2],
    yRange: [0, 1.15],
  });
  drawAxes2D(g, ax, {
    a: intro * leftDim,
    xTicks: [1, 3, 5, 7],
    yTicks: [0, 0.33, 0.5, 1.0],
    yFmt: v => (v === 1 ? '1' : v === 0.5 ? '1/2' : v === 0 ? '0' : '1/3'),
    gridAlpha: 0.14,
    axisColor: P.axis,
    main: true,
  });
  safeText(g, 'Log Discount', 435, 224, 25, 'anchor', {
    color: P.cyan,
    a: intro * leftDim,
    weight: 700,
  });
  drawCurve2D(g, ax, x => 1 / Math.log2(x + 1), {
    xMin: 1,
    xMax: 8,
    color: P.cyan,
    st: 3.8,
    a: intro * leftDim,
    glow: 10,
    main: true,
  });

  // Checkpoints: j=1 (1.0), j=3 (0.5), j=7 (1/3)
  if (tR1 > 0.005) {
    drawProbe2D(g, ax, 1, 1.0, {a: tR1 * leftDim, vProgress: tR1, hProgress: tR1, color: P.gold});
    safeText(g, 'Full Credit', ax.px(1) + 22, ax.py(1.0) - 24, 21, 'anchor', {
      color: P.gold,
      a: tR1 * leftDim,
      align: 'left',
      weight: 700,
    });
  }
  if (tR3 > 0.005) {
    drawProbe2D(g, ax, 3, 0.5, {a: tR3 * leftDim, vProgress: tR3, hProgress: tR3, color: P.cyan});
    safeText(g, 'Half Credit', ax.px(3) + 22, ax.py(0.5) - 24, 21, 'anchor', {
      color: P.lightCyan,
      a: tR3 * leftDim,
      align: 'left',
      weight: 700,
    });
  }
  if (tR7 > 0.005) {
    drawProbe2D(g, ax, 7, 1 / 3, {a: tR7 * leftDim, vProgress: tR7, hProgress: tR7, color: P.purple});
    safeText(g, 'One Third', ax.px(7) - 10, ax.py(1 / 3) - 34, 21, 'anchor', {
      color: P.purple,
      a: tR7 * leftDim,
      align: 'center',
      weight: 700,
    });
  }

  // === CENTER STAGE (x = 835..1435, y = 260..790): Animated Ideal Sorting -> IDCG@k ===
  const sortA = intro * mix(0.28, 1, on(b, 'focus', 44));
  const baseX = 855;
  const colStep = 94;
  const barW = 68;
  const baseY = 745;

  safeText(g, tSort > 0.5 ? 'Ideal Ordering' : 'Current Ranking', 1125, 224, 25, 'anchor', {
    color: tSort > 0.5 ? P.gold : P.lightCyan,
    a: sortA,
    weight: 700,
  });

  // Baseline axis for the 6 rank slots
  g.line([baseX - 24, baseY, baseX + 5 * colStep + barW + 24, baseY], P.axis, 2.2, sortA, false, true);
  for (let j = 0; j < 6; j++) {
    g.text(`${j + 1}`, baseX + j * colStep + barW * 0.5, baseY + 28, 21, 'number', {
      color: P.gloss,
      a: sortA,
    });
  }

  // Smoothly animate each grade pillar from startIdx -> sortedIdx along a gentle arc
  let curDcg = 0;
  let idealDcg = 0;
  for (const it of S50_ITEMS) {
    curDcg += it.grade / Math.log2(it.startIdx + 2);
    idealDcg += it.grade / Math.log2(it.sortedIdx + 2);

    const posIdx = mix(it.startIdx, it.sortedIdx, tSort);
    const sx = baseX + posIdx * colStep;
    const liftArc = Math.sin(tSort * Math.PI) * (it.sortedIdx < it.startIdx ? -32 : 18);
    const hPx = it.grade === 0 ? 18 : it.grade * 112;
    const sy = baseY - hPx + liftArc;

    g.gradRect([sx, sy, barW, hPx], it.color, P.blue, {
      dir: 'y',
      line: it.grade === 3 ? P.gold : it.color,
      st: it.grade === 3 ? 2.4 : 1.6,
      a: sortA * (it.grade === 0 ? 0.35 : 0.92),
      glow: it.grade === 3 && tSort > 0.4 ? 12 : 4,
      main: true,
    });
    g.text(`${it.grade}`, sx + barW * 0.5, sy - 20, 23, 'number', {
      color: it.grade === 3 ? P.gold : P.white,
      a: sortA,
      weight: 700,
    });
  }

  if (tIdcg > 0.005) {
    g.tex(
      `s^*_{(1)} \\ge s^*_{(2)} \\ge \\dots \\ge s^*_{(k)}`,
      1125,
      820,
      27,
      'formula',
      {color: P.gold, a: tIdcg},
    );
  }

  // === RIGHT STAGE (x = 1520..1830, y = 260..810): NDCG Ratio Gauge [0, 1] ===
  const gx = 1560;
  const gy = 275;
  const gw = 190;
  const gh = 415;
  const gaugeA = intro * mix(0.22, 1, tIdcg);
  const ratio = curDcg / idealDcg; // exact: ~0.779

  safeText(g, 'Normalized', gx + gw * 0.5, 224, 25, 'anchor', {
    color: P.green,
    a: gaugeA,
    weight: 700,
  });

  // Outer golden ceiling frame (= IDCG = 1.0)
  g.rect([gx, gy, gw, gh], P.gold, 2.8, gaugeA * 0.92, true, false, 8);
  g.text('1.0', gx - 16, gy + 4, 21, 'number', {color: P.gold, a: gaugeA, align: 'right'});
  g.text('0.0', gx - 16, gy + gh, 21, 'number', {color: P.gloss, a: gaugeA, align: 'right'});

  // Filled NDCG bar rising cleanly to ratio
  const fillFrac = ratio * on(b, 'ndcgEq', 48);
  const fillH = gh * fillFrac;
  if (fillH > 2) {
    g.gradRect([gx + 16, gy + gh - fillH, gw - 32, fillH], P.green, P.cyan, {
      dir: 'y',
      line: P.green,
      st: 2.2,
      a: gaugeA * 0.94,
      glow: 12,
      main: true,
    });
  }
  if (tNdcg > 0.35) {
    g.text(ratio.toFixed(2), gx + gw * 0.5, gy + gh - fillH - 26, 30, 'number', {
      color: P.green,
      a: ease((tNdcg - 0.35) / 0.65),
      weight: 700,
    });
  }

  // Edge case: IDCG = 0 => 0
  if (tZero > 0.005) {
    g.tex(`\\mathrm{IDCG}=0 \\Rightarrow 0`, gx + gw * 0.5, 760, 24, 'formula', {
      color: P.gloss,
      a: tZero,
    });
  }
};

const scenes: Record<string, Draw> = {
  s41: drawS41,
  s42: drawS42,
  s43: drawS43,
  s44: drawS44,
  s45: drawS45,
  s46: drawS46,
  s47: drawS47,
  s48: drawS48,
  s49: drawS49,
  s50: drawS50,
};

export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
