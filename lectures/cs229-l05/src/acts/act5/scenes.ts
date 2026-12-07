// Stanford CS229 Lecture 5 · Act 5 (l05_41 .. l05_50): Naive Bayes & Text Classification.
// True 3Blue1Brown v4 Pure-English Standard:
// - Pure #000000 velvet stage, zero on-screen CJK, zero bilingualAnchor banners, zero prose clutter.
// - Locked 0-jitter 2D camera (zero breatheCam / idle oscillation), finite cue-driven transitions (60f shimmer = 0).
// - Unified color-coded g.tex formulas, smooth crossfades, cinema3d.ts 3D Stage #4 inauguration in Q#3 (#50).
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  off,
  on,
  phaseSwap,
  safeText,
} from '../../kit';
import {drawGrid3D, makeCam3D, type Cam3D, type Vec3} from '../../cinema3d';
import {texBounds} from '../../tex';
import {
  HAM_CORPUS,
  HAM_SPARK,
  LIVING_AREA_BINS,
  PILLAR_WORDS,
  SPAM_CORPUS,
  SPAM_SPARK,
  VOCAB_ROWS,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local True 3B1B v4 geometric & typography helpers (100% PALETTE compliant)
// ---------------------------------------------------------------------------

/** Ultra-sparse 1-3 word pure-English entity label (True 3B1B v4). */
function tag(
  g: Stage,
  text: string,
  x: number,
  y: number,
  a: number,
  color: string = P.gloss,
  {
    size = 23,
    align = 'center' as 'left' | 'center' | 'right',
    weight = 400 as 400 | 700,
  } = {},
): void {
  if (a <= 0.005) return;
  safeText(g, text, x, y, size, 'anchor', {color, a, align, weight});
}

/** Evaluate a point on a cubic Bezier curve at parameter u in [0, 1]. */
function evalCubic(p0: Point, c1: Point, c2: Point, p1: Point, u: number): Point {
  const t = clamp(u);
  const k = 1 - t;
  return [
    k * k * k * p0[0] + 3 * k * k * t * c1[0] + 3 * k * t * t * c2[0] + t * t * t * p1[0],
    k * k * k * p0[1] + 3 * k * k * t * c1[1] + 3 * k * t * t * c2[1] + t * t * t * p1[1],
  ];
}

/** Smooth horizontal luminous funnel connecting left span [y0..y1] at x0 to right span [Y0..Y1] at x1. */
function hFunnel(
  g: Stage,
  x0: number,
  y0: number,
  y1: number,
  x1: number,
  Y0: number,
  Y1: number,
  color: string,
  {fill2, a = 1, fillAlpha = 0.22, t = 1, glow = 8, main = true}: {
    fill2?: string;
    a?: number;
    fillAlpha?: number;
    t?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0 || u <= 0.01) return;
  const xm = (x0 + x1) * 0.5;
  const steps = 16;
  const pts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    pts.push(evalCubic([x0, y0], [xm, y0], [xm, Y0], [x1, Y0], (i / steps) * u));
  }
  for (let i = steps; i >= 0; i--) {
    pts.push(evalCubic([x0, y1], [xm, y1], [xm, Y1], [x1, Y1], (i / steps) * u));
  }
  g.poly(pts, {fill: color, fill2, a, fillAlpha, st: 0, main});
  g.bezier([x0, y0], [xm, y0], [xm, Y0], [x1, Y0], color, {st: 2.2, a: a * 0.9, t: u, glow, main});
  g.bezier([x0, y1], [xm, y1], [xm, Y1], [x1, Y1], fill2 ?? color, {st: 2.2, a: a * 0.9, t: u, glow, main});
}

/** Bounded single-pass luminous photon traveling once along a cubic Bezier stream (0 residual motion when u>=1). */
function drawPulsePhoton(
  g: Stage,
  p0: Point,
  c1: Point,
  c2: Point,
  p1: Point,
  u: number,
  color: string,
  a: number,
): void {
  if (a <= 0 || u <= 0.01 || u >= 0.99) return;
  const env = 4 * u * (1 - u);
  const [px, py] = evalCubic(p0, c1, c2, p1, u);
  drawGlowDot(g, px, py, 5.4, color, {a: a * env, glow: 14, coreRatio: 0.45});
}

/** Draw a painter-sorted 3D rectangular pillar prism [cx+/-hx, cy+/-hy, 0..h] on a Cam3D stage. */
function drawPillar3D(
  g: Stage,
  cam: Cam3D,
  cx: number,
  cy: number,
  hx: number,
  hy: number,
  h: number,
  color: string,
  colorTop: string,
  a: number,
  main = true,
): void {
  if (a <= 0) return;
  const b0: Vec3 = [cx - hx, cy - hy, 0];
  const b1: Vec3 = [cx + hx, cy - hy, 0];
  const b2: Vec3 = [cx + hx, cy + hy, 0];
  const b3: Vec3 = [cx - hx, cy + hy, 0];

  if (h <= 0.015) {
    // Collapsed flat footprint on z=0 floor (unseen word 0-count warning).
    const p = [b0, b1, b2, b3].map(v => cam.project(v));
    if (p.every(q => q.visible)) {
      g.poly(
        p.map(q => [q.x, q.y] as Point),
        {fill: color, line: colorTop, st: 2.2, a, fillAlpha: 0.48, glow: 12, main},
      );
    }
    return;
  }

  const t0: Vec3 = [cx - hx, cy - hy, h];
  const t1: Vec3 = [cx + hx, cy - hy, h];
  const t2: Vec3 = [cx + hx, cy + hy, h];
  const t3: Vec3 = [cx - hx, cy + hy, h];

  const faces: {verts: readonly Vec3[]; fill: string; fill2?: string; alpha: number; line: string}[] = [
    {verts: [b0, b1, t1, t0], fill: color, fill2: colorTop, alpha: 0.78, line: colorTop},
    {verts: [b1, b2, t2, t1], fill: color, fill2: colorTop, alpha: 0.62, line: color},
    {verts: [b2, b3, t3, t2], fill: color, fill2: colorTop, alpha: 0.56, line: color},
    {verts: [b3, b0, t0, t3], fill: color, fill2: colorTop, alpha: 0.70, line: colorTop},
    {verts: [t0, t1, t2, t3], fill: colorTop, alpha: 0.94, line: P.white},
  ];

  const projected = faces
    .map(f => {
      const pts = f.verts.map(v => cam.project(v));
      if (!pts.every(q => q.visible)) return null;
      const depth = pts.reduce((s, q) => s + q.depth, 0) / pts.length;
      return {
        pts: pts.map(q => [q.x, q.y] as Point),
        depth,
        fill: f.fill,
        fill2: f.fill2,
        alpha: f.alpha,
        line: f.line,
      };
    })
    .filter((f): f is NonNullable<typeof f> => f !== null);

  projected.sort((u, v) => v.depth - u.depth);
  for (const f of projected) {
    g.poly(f.pts, {
      fill: f.fill,
      fill2: f.fill2,
      line: f.line,
      st: 1.2,
      a: a * f.alpha,
      fillAlpha: 0.88,
      main,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 41 · Text Classification & First Foray into NLP
// ---------------------------------------------------------------------------
const draw41: Draw = (g, b) => {
  const intro = b.intro(0.45);

  const tDisc = on(b, 'discrete', 40);
  const tSpam = on(b, 'spam', 38);
  const tTw = on(b, 'twitter', 38);
  const tEbay = on(b, 'ebay', 38);
  const tFocus = on(b, 'focus', 36);

  // Bounded single-pass photons firing once on each stream reveal (settle cleanly to 0)
  const phSpam = on(b, 'spam', 76, 10);
  const phTw = on(b, 'twitter', 76, 10);
  const phEbay = on(b, 'ebay', 76, 10);

  // Clean top domain transition: continuous R^n -> discrete {0, 1}^n
  const [contA, discA] = phaseSwap(tDisc);
  if (contA > 0.01) {
    g.tex(`x \\in \\textcolor{${P.gloss}}{\\mathbb{R}^n}`, 960, 92, 36, 'formula', {
      a: intro * contA * 0.92,
    });
    tag(g, 'Continuous', 960, 138, intro * contA * 0.72, P.gloss, {size: 21});
  }
  if (discA > 0.01) {
    g.tex(`x \\in \\textcolor{${P.cyan}}{\\{0, 1\\}^n}`, 960, 92, 38, 'formula', {
      a: intro * discA,
      glow: 8,
      write: on(b, 'discrete', 42, 14),
    });
    tag(g, 'Discrete Text', 960, 138, intro * discA * 0.85, P.cyan, {size: 21});
  }

  // Three authentic text classification streams on pure velvet black
  type StreamRow = {
    y: number;
    reveal: number;
    pulseU: number;
    accent: string;
    accent2: string;
    sender: string;
    tokens: readonly {txt: string; lit?: boolean}[];
    targets: readonly {dy: number; label: string; col: string; active: boolean}[];
  };

  const rows: readonly StreamRow[] = [
    {
      y: 280,
      reveal: mix(intro * 0.45, 1, tSpam) * intro,
      pulseU: phSpam,
      accent: P.cyan,
      accent2: P.blue,
      sender: 'Spam Filter',
      tokens: [
        {txt: '"URGENT:'},
        {txt: 'Buy', lit: true},
        {txt: 'discount meds now — special'},
        {txt: 'price!"', lit: true},
      ],
      targets: [
        {dy: -48, label: 'Spam', col: P.cyan, active: true},
        {dy: 48, label: 'Non-Spam', col: P.coral, active: false},
      ],
    },
    {
      y: 515,
      reveal: mix(0.24, 1, tTw) * intro,
      pulseU: phTw,
      accent: P.green,
      accent2: P.cyan,
      sender: 'Twitter',
      tokens: [
        {txt: '"@stanford:'},
        {txt: 'Loved', lit: true},
        {txt: "today's CS229 lecture on Naive Bayes!\""},
      ],
      targets: [
        {dy: -46, label: 'Positive', col: P.green, active: true},
        {dy: 46, label: 'Negative', col: P.coral, active: false},
      ],
    },
    {
      y: 745,
      reveal: mix(0.24, 1, tEbay) * intro,
      pulseU: phEbay,
      accent: P.purple,
      accent2: P.pink,
      sender: 'eBay',
      tokens: [
        {txt: '"Used'},
        {txt: 'Roomba', lit: true},
        {txt: 'robotic vacuum, works great, charger incl."'},
      ],
      targets: [
        {dy: -56, label: 'Electronics', col: P.purple, active: true},
        {dy: 0, label: 'TV', col: P.gloss, active: false},
        {dy: 56, label: 'Clothing', col: P.gloss, active: false},
      ],
    },
  ];

  const streamStartX = 1070;
  const streamEndX = 1480;

  for (let rIdx = 0; rIdx < rows.length; rIdx++) {
    const row = rows[rIdx];
    const ra = row.reveal;
    if (ra <= 0.005) continue;

    // Luminous left vertical hairline anchoring floating text tokens
    g.gradRect([104, row.y - 44, 5, 88], row.accent, row.accent2, {
      dir: 'y',
      line: row.accent,
      st: 0,
      a: ra,
      glow: 10,
      main: true,
    });
    tag(g, row.sender, 130, row.y - 26, ra * 0.94, row.accent, {
      size: 22,
      align: 'left',
      weight: 700,
    });

    // Crisp raw monospace tokens
    let curX = 130;
    const tokY = row.y + 18;
    for (const tok of row.tokens) {
      const approxW = tok.txt.length * 14.8;
      const litColor = tok.lit ? row.accent : P.white;
      g.text(tok.txt, curX, tokY, 24, 'sample', {
        color: litColor,
        a: ra * (tok.lit ? 1 : 0.88),
        align: 'left',
        font: 'mono',
        weight: tok.lit ? 700 : 400,
      });
      if (tok.lit) {
        g.line([curX, tokY + 18, curX + approxW - 4, tokY + 18], row.accent, 2.4, ra * 0.85, false, false, false, 8);
      }
      curX += approxW + 14;
    }

    drawGlowDot(g, streamStartX, row.y, 5.5, row.accent, {a: ra, glow: 10, main: true});

    // Cubic Bezier light-filaments fanning out to discrete class labels
    for (let tIdx = 0; tIdx < row.targets.length; tIdx++) {
      const tg = row.targets[tIdx];
      const ty = row.y + tg.dy;
      const p0: Point = [streamStartX + 8, row.y];
      const c1: Point = [mix(streamStartX, streamEndX, 0.45), row.y];
      const c2: Point = [mix(streamStartX, streamEndX, 0.55), ty];
      const p1: Point = [streamEndX - 10, ty];

      const extraFocus = rIdx === 0 && !tg.active ? tFocus : 0;
      const wireA = ra * (tg.active ? 0.95 : mix(0.42, 0.82, extraFocus));
      g.bezier(p0, c1, c2, p1, tg.col, {
        st: tg.active ? 3.2 : mix(1.8, 2.5, extraFocus),
        a: wireA,
        t: clamp(ra * 1.15),
        arrow: true,
        glow: tg.active ? 10 : 6 * extraFocus,
        main: true,
      });

      if (tg.active) {
        drawPulsePhoton(g, p0, c1, c2, p1, row.pulseU, tg.col, ra * 0.95);
      }

      drawGlowDot(g, streamEndX + 12, ty, tg.active ? 7.5 : 5.2, tg.col, {
        a: ra * (tg.active ? 1 : mix(0.62, 0.95, extraFocus)),
        glow: tg.active ? 12 : 8 * extraFocus,
        main: true,
      });

      const labelA = ra * (tg.active ? 1 : mix(0.65, 0.95, extraFocus));
      tag(g, tg.label, streamEndX + 36, ty, labelA, tg.active ? tg.col : P.gloss, {
        size: tg.active ? 26 : 23,
        align: 'left',
        weight: tg.active ? 700 : 400,
      });
    }
  }
};

// ---------------------------------------------------------------------------
// Scene 42 · Vocabulary Binary Feature Vector (Showcase PNG #1)
// ---------------------------------------------------------------------------
const draw42: Draw = (g, b) => {
  const intro = b.intro(0.45);

  const tVecX = on(b, 'vecX', 38);
  const tDict = on(b, 'dictStart', 38);
  const tBuy = on(b, 'buyWord', 36);
  const tZym = on(b, 'zymurgy', 36);
  const tFocus = on(b, 'focus', 38);
  const tOne = on(b, 'setOne', 36);
  const t10k = on(b, 'top10k', 38);
  const tCs229 = on(b, 'cs229', 36);
  const tStop = on(b, 'stopwords', 38);

  // Bounded single-pass photons on setOne (settle cleanly to 0 before stableFrames[0]=1520)
  const phOneA = on(b, 'setOne', 72, 8);
  const phOneB = on(b, 'setOne', 72, 22);

  // Top-left indicator formula
  g.tex(`\\textcolor{${P.cyan}}{x_j} = \\mathbf{1}\\{\\text{word } j \\text{ in email}\\}`, 360, 100, 32, 'formula', {
    a: intro * tVecX * mix(0.62, 1, tFocus),
    write: on(b, 'vecX', 44),
  });

  // Left: Sleek miniature email sculpture (borderless vertical accent bar + crisp monospace copy)
  const emailX = 96;
  const emailY = 192;
  const emailW = 540;
  const emailH = 420;
  g.gradRect([emailX, emailY, 5, emailH], P.cyan, P.blue, {
    dir: 'y',
    line: P.cyan,
    st: 0,
    a: intro,
    glow: 10,
    main: true,
  });
  g.line([emailX + 20, emailY + 86, emailX + emailW, emailY + 86], P.axis, 1.4, intro * 0.55, false, true);

  safeText(g, 'From: deals@promo.net', emailX + 24, emailY + 24, 22, 'sample', {
    color: P.gloss,
    a: intro * 0.85,
    align: 'left',
    font: 'mono',
  });
  safeText(g, 'Subject: Win a free trip', emailX + 24, emailY + 60, 23, 'sample', {
    color: P.white,
    a: intro * 0.95,
    align: 'left',
    font: 'mono',
    weight: 700,
  });

  type EmailToken = {txt: string; x: number; y: number; kind?: 'a' | 'buy' | 'stop'};
  const bodyTokens: readonly EmailToken[] = [
    {txt: 'Claim', x: 120, y: 322},
    {txt: 'a', x: 215, y: 322, kind: 'a'},
    {txt: 'special', x: 248, y: 322},
    {txt: 'deal', x: 374, y: 322},
    {txt: 'of', x: 452, y: 322, kind: 'stop'},
    {txt: 'the', x: 496, y: 322, kind: 'stop'},
    {txt: 'day:', x: 556, y: 322},

    {txt: 'Click', x: 120, y: 382},
    {txt: 'and', x: 214, y: 382, kind: 'stop'},
    {txt: 'buy', x: 280, y: 382, kind: 'buy'},
    {txt: 'today', x: 348, y: 382},
    {txt: 'for', x: 442, y: 382},

    {txt: 'instant', x: 120, y: 442},
    {txt: '50%', x: 244, y: 442},
    {txt: 'savings', x: 312, y: 442},
    {txt: 'now!', x: 440, y: 442},

    {txt: 'See', x: 120, y: 502},
    {txt: 'the', x: 184, y: 502, kind: 'stop'},
    {txt: 'best', x: 244, y: 502},
    {txt: 'offer', x: 324, y: 502},
    {txt: 'of', x: 416, y: 502, kind: 'stop'},
    {txt: 'all.', x: 460, y: 502},
  ];

  for (const tok of bodyTokens) {
    const approxW = tok.txt.length * 15.2;
    if (tok.kind === 'a' || tok.kind === 'buy') {
      const lit = tok.kind === 'a' ? tDict : tBuy;
      const [baseA, litA] = crossfade(lit);
      g.text(tok.txt, tok.x, tok.y, 26, 'sample', {
        color: P.white,
        a: intro * baseA * 0.85,
        align: 'left',
        font: 'mono',
      });
      g.text(tok.txt, tok.x, tok.y, 26, 'sample', {
        color: P.cyan,
        a: intro * litA,
        align: 'left',
        font: 'mono',
        weight: 700,
      });
      if (lit > 0.01) {
        g.gradRect([tok.x - 6, tok.y - 19, approxW + 14, 38], P.cyan, P.blue, {
          dir: 'x',
          line: P.cyan,
          st: 1.6,
          a: intro * lit * 0.32,
          glow: 10,
          main: false,
        });
        g.line([tok.x - 4, tok.y + 18, tok.x + approxW + 4, tok.y + 18], P.cyan, 2.6, intro * lit, false, false, false, 10);
      }
    } else if (tok.kind === 'stop') {
      const [baseA, strikeA] = crossfade(tStop);
      g.text(tok.txt, tok.x, tok.y, 26, 'sample', {
        color: P.white,
        a: intro * baseA * 0.82,
        align: 'left',
        font: 'mono',
      });
      g.text(tok.txt, tok.x, tok.y, 26, 'sample', {
        color: P.coral,
        a: intro * strikeA * 0.55,
        align: 'left',
        font: 'mono',
      });
      if (tStop > 0.01) {
        const endX = mix(tok.x - 2, tok.x + approxW + 4, tStop);
        g.line([tok.x - 2, tok.y + 1, endX, tok.y + 1], P.coral, 2.6, intro * tStop * 0.92, false, false, false, 6);
      }
    } else {
      g.text(tok.txt, tok.x, tok.y, 26, 'sample', {
        color: P.white,
        a: intro * 0.82,
        align: 'left',
        font: 'mono',
      });
    }
  }

  // Bottom-left ultra-sparse pure-English corpus callouts
  if (t10k > 0.01) {
    g.line([emailX + 20, 668, emailX + emailW, 668], P.gold, 1.8, intro * t10k * 0.65, false, false, false, 6);
    tag(g, 'Top 10,000 Words', emailX + 24, 708, intro * t10k, P.gold, {
      size: 25,
      align: 'left',
      weight: 700,
    });
    if (tCs229 > 0.01) {
      safeText(g, '+ CS229', emailX + 24, 754, 24, 'sample', {
        color: P.green,
        a: intro * tCs229,
        align: 'left',
        font: 'mono',
        weight: 700,
      });
    }
    if (tStop > 0.01) {
      safeText(g, '− the, of, and', emailX + 24, 796, 24, 'sample', {
        color: P.coral,
        a: intro * tStop,
        align: 'left',
        font: 'mono',
      });
    }
  }

  // Center luminous mapping funnel from email -> binary column vector
  const vecLeft = 1095;
  const vecRight = 1215;
  const vecTop = 166;
  const vecBot = 784;
  hFunnel(g, emailX + emailW + 16, 256, 556, vecLeft - 95, vecTop + 26, vecBot - 26, P.cyan, {
    fill2: P.purple,
    a: intro * tVecX,
    fillAlpha: 0.16,
    t: tVecX,
    glow: 10,
    main: true,
  });

  // Direct luminous word-to-slot Bezier rays for "a" -> row 0 and "buy" -> row 4
  // Routed cleanly through inter-line gaps so rays never strike through email body text.
  const rowY = (i: number) => mix(208, 744, i / (VOCAB_ROWS.length - 1));
  if (tOne > 0.01) {
    const pa0: Point = [224, 300];
    const pa1: Point = [vecLeft - 14, rowY(0)];
    g.bezier(pa0, [420, 294], [700, rowY(0)], pa1, P.cyan, {
      st: 2.8,
      a: intro * tOne * 0.9,
      t: tOne,
      arrow: true,
      glow: 12,
      main: true,
    });
    const pb0: Point = [308, 404];
    const pb1: Point = [vecLeft - 14, rowY(4)];
    g.bezier(pb0, [480, 418], [820, rowY(4)], pb1, P.cyan, {
      st: 2.8,
      a: intro * tOne * 0.9,
      t: tOne,
      arrow: true,
      glow: 12,
      main: true,
    });
    drawPulsePhoton(g, pa0, [420, 294], [700, rowY(0)], pa1, phOneA, P.cyan, intro * tOne);
    drawPulsePhoton(g, pb0, [480, 418], [820, rowY(4)], pb1, phOneB, P.cyan, intro * tOne);
  }

  // Right: Binary column vector x in {0, 1}^n with crisp mathematical brackets
  const vecA = intro * mix(0.22, 1, tVecX);
  g.tex(`\\textcolor{${P.cyan}}{x} \\in \\{0, 1\\}^{\\textcolor{${P.purple}}{n}}`, 1155, 112, 38, 'formula', {
    a: intro * tVecX,
    write: on(b, 'vecX', 42),
  });
  drawBracket(g, vecLeft, vecTop, vecBot, 'left', {color: P.white, st: 3, a: vecA, hook: 20, glow: 4, main: true});
  drawBracket(g, vecRight, vecTop, vecBot, 'right', {color: P.white, st: 3, a: vecA, hook: 20, glow: 4, main: true});

  for (let i = 0; i < VOCAB_ROWS.length; i++) {
    const item = VOCAB_ROWS[i];
    const y = rowY(i);
    let rowRev = tDict;
    if (item.word === 'buy') rowRev = tBuy;
    else if (item.word === 'zymurgy') rowRev = tZym;
    else if (item.word === 'CS229') rowRev = mix(tZym * 0.55, 1, tCs229);
    const ra = intro * mix(0.15, 1, rowRev);

    if (item.highlight === 'ellipsis') {
      g.text('⋮', 1155, y, 28, 'number', {color: P.axis, a: ra * 0.85});
      g.text('⋮', 1350, y, 24, 'gloss', {color: P.axis, a: ra * 0.65});
      continue;
    }

    const isOne = item.bit === 1;
    const isCs = item.highlight === 'cs229';
    const bitA = intro * mix(0.2, 1, tFocus);

    if (isOne) {
      const [dimA, hiA] = crossfade(tOne);
      g.text('1', 1155, y, 36, 'number', {color: P.white, a: bitA * dimA * 0.7, weight: 700});
      g.text('1', 1155, y, 36, 'number', {color: P.cyan, a: bitA * hiA, weight: 700});
      if (tOne > 0.01) {
        g.gradRect([vecLeft + 18, y - 22, vecRight - vecLeft - 36, 44], P.cyan, P.blue, {
          dir: 'x',
          line: P.cyan,
          st: 1.8,
          a: bitA * tOne * 0.28,
          glow: 10,
          main: false,
        });
      }
    } else {
      g.text('0', 1155, y, 34, 'number', {color: P.gloss, a: bitA * 0.78});
    }

    const idxX = vecRight + 32;
    const wordX = vecRight + 148;
    g.text(item.idx, idxX, y, 22, 'number', {
      color: isOne ? P.cyan : isCs ? P.gold : P.axis,
      a: ra * 0.9,
      align: 'left',
      font: 'mono',
    });
    g.text(item.word, wordX, y, 28, 'sample', {
      color: isOne ? P.cyan : isCs ? P.green : P.white,
      a: ra * (isOne || isCs ? 1 : 0.85),
      align: 'left',
      font: 'mono',
      weight: isOne || isCs ? 700 : 400,
    });

    if (item.tag) {
      const tagA = isCs ? intro * tCs229 : intro * tZym;
      if (tagA > 0.01) {
        safeText(g, item.tag, wordX + 168, y, 21, 'gloss', {
          color: isCs ? P.green : P.gloss,
          a: tagA * 0.95,
          align: 'left',
        });
      }
    }
  }
};

// ---------------------------------------------------------------------------
// Scene 43 · Curse of Exponential Parameters (2^{50,000} - 1 vs 10^{80} Atoms)
// ---------------------------------------------------------------------------
const draw43: Draw = (g, b) => {
  const intro = b.intro(0.45);

  const tMod = on(b, 'model', 36);
  const tDis = on(b, 'disaster', 42);
  const t10k = on(b, 'n10k', 38);
  const t50k = on(b, 'n50k', 38);
  const tComb10k = on(b, 'comb10k', 42);
  const tComb50k = on(b, 'comb50k', 42);
  const tParams = on(b, 'params50k', 46);
  const tAtoms = on(b, 'atoms', 42);

  // Top binary slot ribbon: finite cue-driven crossfade settling into crisp binary pattern (0 shimmer!)
  const bitY = 110;
  const bitStartX = 140;
  const bitPattern: readonly (0 | 1)[] = [1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1];
  for (let i = 0; i < bitPattern.length; i++) {
    const bx = bitStartX + i * 62;
    const isOne = bitPattern[i] === 1;
    const slotT = on(b, 'disaster', 28, i * 10);
    const [offA, onA] = crossfade(isOne ? slotT : 0);
    const ba = intro * mix(0.4, 1, tDis);

    // Base dormant tile
    g.gradRect([bx, bitY - 22, 46, 44], P.axis, P.axis, {
      dir: 'y',
      line: P.axis,
      st: 1.4,
      a: ba * offA * 0.18,
      main: i === 0 || i === bitPattern.length - 1,
    });
    g.text('0', bx + 23, bitY, 26, 'number', {
      color: P.gloss,
      a: ba * offA,
      font: 'mono',
    });

    // Illuminated active bit tile
    if (onA > 0.01) {
      g.gradRect([bx, bitY - 22, 46, 44], P.cyan, P.blue, {
        dir: 'y',
        line: P.cyan,
        st: 1.8,
        a: ba * onA * 0.34,
        glow: 8,
        main: i === 0 || i === bitPattern.length - 1,
      });
      g.text('1', bx + 23, bitY, 26, 'number', {
        color: P.cyan,
        a: ba * onA,
        font: 'mono',
        weight: 700,
      });
    }
    if (i < 5) {
      g.text('×2', bx + 54, bitY - 36, 20, 'number', {color: P.gold, a: intro * tDis * 0.85});
    }
  }
  g.text('···', bitStartX + bitPattern.length * 62 + 12, bitY, 30, 'number', {color: P.gloss, a: intro * 0.85});

  // Left: Log-scale exponential explosion plot (x = vocabulary size n, y = log10(2^n))
  const ax = createAxes2D({
    x0: 150,
    y0: 760,
    x1: 920,
    y1: 230,
    xRange: [0, 52000],
    yRange: [0, 16000],
  });

  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [10000, 25000, 50000],
    yTicks: [5000, 10000, 15000],
    xFmt: v => (v === 10000 ? '10k' : v === 25000 ? '25k' : '50k'),
    yFmt: v => (v === 5000 ? '10⁵⁰⁰⁰' : v === 10000 ? '10¹⁰⁰⁰⁰' : '10¹⁵⁰⁰⁰'),
    gridAlpha: 0.14,
    main: true,
  });
  tag(g, 'Vocabulary Size', 535, 830, intro * 0.88, P.gloss, {size: 22});
  g.tex(`\\log_{10}(2^n)`, 150, 198, 26, 'formula', {color: P.coral, a: intro * 0.95});

  const curveT = clamp(mix(0.06, 0.22, t10k) + 0.78 * t50k);
  const maxN = mix(2000, 50000, curveT);
  if (curveT > 0.02) {
    const areaPts: Point[] = [[ax.px(0), ax.py(0)]];
    for (let i = 0; i <= 32; i++) {
      const nv = mix(0, maxN, i / 32);
      areaPts.push([ax.px(nv), ax.py(0.30103 * nv)]);
    }
    areaPts.push([ax.px(maxN), ax.py(0)]);
    g.poly(areaPts, {fill: P.coral, fill2: P.orange, a: intro * 0.26, fillAlpha: 0.9, st: 0, main: false});
  }
  drawCurve2D(g, ax, nv => 0.30103 * nv, {
    xMin: 0,
    xMax: 50000,
    t: curveT,
    color: P.coral,
    st: 4.2,
    a: intro,
    glow: 16,
    main: true,
  });

  if (t10k > 0.05) {
    const mx = ax.px(10000);
    const my = ax.py(3010.3);
    drawGlowDot(g, mx, my, 7.5, P.orange, {a: intro * t10k, glow: 12});
    g.tex(`\\textcolor{${P.orange}}{2^{10,000}}`, mx - 14, my - 36, 26, 'formula', {
      a: intro * t10k,
      align: 'right',
    });
  }
  if (t50k > 0.05) {
    const mx = ax.px(50000);
    const my = ax.py(15051.5);
    drawGlowDot(g, mx, my, 9.5, P.coral, {a: intro * t50k, glow: 18, main: true});
    g.tex(`\\textcolor{${P.coral}}{2^{50,000} \\approx 10^{15,051}}`, mx - 18, my - 34, 27, 'formula', {
      a: intro * t50k,
      align: 'right',
    });
  }

  // Observable universe atoms baseline near floor (10^80)
  if (tAtoms > 0.01) {
    const atomY = ax.py(80) - 4;
    g.line([ax.x0, atomY, ax.x1, atomY], P.cyan, 2.6, intro * tAtoms, false, false, true, 10);
    g.tex(`\\textcolor{${P.cyan}}{10^{80}}`, ax.x1 - 8, atomY - 26, 26, 'formula', {
      a: intro * tAtoms,
      align: 'right',
    });
    tag(g, 'Universe Atoms', ax.x1 - 92, atomY - 26, intro * tAtoms, P.lightCyan, {
      size: 21,
      align: 'right',
    });
  }

  // Right Hero Stage: Generative Goal -> PhaseSwap -> Exponential Wall
  const rx = 1435;
  const [goalA, boomA] = phaseSwap(tDis);
  if (goalA > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{p(x \\mid y)}, \\quad \\textcolor{${P.gold}}{p(y)}`, rx, 440, 54, 'formula', {
      a: intro * goalA * tMod,
      write: on(b, 'model', 40),
    });
    tag(g, 'Generative Model', rx, 518, intro * goalA * tMod, P.cyan, {size: 24});
  }

  if (boomA > 0.01) {
    if (tComb10k > 0.01) {
      g.tex(`n = 10,000 \\;\\Longrightarrow\\; \\textcolor{${P.orange}}{2^{10,000}}`, rx, 276, 36, 'formula', {
        a: intro * boomA * tComb10k,
        write: on(b, 'comb10k', 42),
      });
    }

    // Smooth phaseSwap from 2^{50,000} states (comb50k) -> 2^{50,000} - 1 parameters (params50k)
    const frameA = intro * boomA * Math.max(tComb50k * 0.72, tParams);
    if (frameA > 0.01) {
      g.gradRect([1085, 368, 700, 4], P.coral, P.orange, {
        dir: 'x',
        line: P.coral,
        st: 0,
        a: frameA * 0.85,
        glow: 12,
        main: true,
      });
      g.gradRect([1085, 550, 700, 4], P.orange, P.coral, {
        dir: 'x',
        line: P.coral,
        st: 0,
        a: frameA * 0.85,
        glow: 12,
        main: true,
      });
    }

    const [statesA, paramsA] = phaseSwap(tParams);
    if (tComb50k > 0.01 && statesA > 0.01) {
      g.tex(`n = 50,000 \\;\\Longrightarrow\\; \\textcolor{${P.coral}}{2^{50,000}}`, rx, 462, 46, 'formula', {
        a: intro * boomA * tComb50k * statesA,
        glow: 12,
        write: on(b, 'comb50k', 42),
      });
      tag(g, 'Possible Vectors', rx, 594, intro * boomA * tComb50k * statesA, P.gloss, {size: 24});
    }

    if (paramsA > 0.01) {
      const bigA = intro * boomA * paramsA;
      g.tex(`\\textcolor{${P.coral}}{2^{50,000} - 1}`, rx, 462, 74, 'formula', {
        a: bigA,
        glow: 18,
        write: on(b, 'params50k', 46),
      });
      tag(g, 'Full Multinomial', rx, 594, bigA, P.coral, {size: 24, weight: 700});
    }

    if (tAtoms > 0.01) {
      g.tex(`\\textcolor{${P.coral}}{2^{50,000} - 1} \\;\\gg\\; \\textcolor{${P.cyan}}{10^{80}}`, rx, 708, 42, 'formula', {
        a: intro * tAtoms,
        write: on(b, 'atoms', 40),
      });
      tag(g, 'Intractable', rx, 774, intro * tAtoms, P.gold, {size: 24, weight: 700});
    }
  }
};

// ---------------------------------------------------------------------------
// Scene 44 · Exact Chain Rule -> Naive Bayes Assumption & Star Graph (Showcase PNG #2)
// ---------------------------------------------------------------------------
const draw44: Draw = (g, b) => {
  const intro = b.intro(0.45);

  const tCond = on(b, 'condTitle', 36);
  const tChain = on(b, 'chainStart', 38);
  const tLhs = on(b, 'lhs', 44);
  const tExact = on(b, 'exact', 36);
  const tGivenY = on(b, 'givenY', 38);
  const tSlash = on(b, 'slash', 42);
  const tCollapse = on(b, 'collapse', 46);

  // Clean phase-swapped top minimal tag (never overlaps!)
  const [nbIntroA, exactPhaseA] = phaseSwap(tExact);
  if (nbIntroA > 0.01 && tCond > 0.01) {
    tag(g, 'NB Assumption', 960, 86, intro * tCond * nbIntroA, P.gold, {size: 23, weight: 700});
  }
  if (exactPhaseA > 0.01) {
    const [exA, colA] = phaseSwap(tCollapse);
    if (exA > 0.01) {
      tag(g, 'Chain Rule (Exact)', 960, 86, intro * exactPhaseA * exA, P.green, {size: 23, weight: 700});
    }
    if (colA > 0.01) {
      tag(g, 'Factorized Product', 960, 86, intro * exactPhaseA * colA, P.cyan, {size: 23, weight: 700});
    }
  }

  // Row 1 (y=166): Unified single-call Exact Chain Rule formula
  const chainDim = mix(1, 0.48, tCollapse);
  const chainA = intro * tLhs * chainDim;
  if (chainA > 0.01) {
    g.tex(`p(\\textcolor{${P.cyan}}{x_1}, \\dots, \\textcolor{${P.cyan}}{x_n} \\mid \\textcolor{${P.gold}}{y}) = p(\\textcolor{${P.cyan}}{x_1} \\mid \\textcolor{${P.gold}}{y})\\, p(\\textcolor{${P.cyan}}{x_2} \\mid \\textcolor{${P.gold}}{y}, \\textcolor{${P.coral}}{x_1})\\, p(\\textcolor{${P.cyan}}{x_3} \\mid \\textcolor{${P.gold}}{y}, \\textcolor{${P.coral}}{x_1, x_2}) \\cdots p(\\textcolor{${P.cyan}}{x_n} \\mid \\textcolor{${P.gold}}{y}, \\textcolor{${P.coral}}{x_1, \\dots, x_{n-1}})`, 960, 166, 30, 'formula', {a: chainA, write: on(b, 'lhs', 54)});
    g.line([210, 206, 1710, 206], P.axis, 1.4, chainA * 0.45, false, true);
  }

  // Coral slash strokes across redundant conditioning terms x_1, (x_1,x_2), (x_1..x_{n-1})
  if (tSlash > 0.01) {
    const slashSpans: readonly [number, number][] = [
      [908, 948],
      [1080, 1152],
      [1316, 1468],
    ];
    for (let i = 0; i < slashSpans.length; i++) {
      const [sx0, sx1] = slashSpans[i];
      const st = ease((tSlash - i * 0.14) / 0.72);
      if (st > 0.01) {
        const ex = mix(sx0, sx1, st);
        const ey = mix(186, 146, st);
        g.line([sx0, 186, ex, ey], P.coral, 3.2, intro * st * mix(1, 0.55, tCollapse), false, false, false, 10);
      }
    }
  }

  // Vertical golden compression funnel -> Factorized Product
  if (tCollapse > 0.01) {
    g.zoomRibbon([320, 1600, 212], [690, 1230, 276], P.gold, {
      fill2: P.cyan,
      line: P.gold,
      st: 1.8,
      a: intro * tCollapse,
      fillAlpha: 0.18,
      t: tCollapse,
      glow: 8,
      main: true,
    });

    g.tex(`p(\\textcolor{${P.cyan}}{x_1}, \\dots, \\textcolor{${P.cyan}}{x_n} \\mid \\textcolor{${P.gold}}{y}) \\;\\approx\\; \\prod_{j=1}^{n} p(\\textcolor{${P.cyan}}{x_j} \\mid \\textcolor{${P.gold}}{y})`, 960, 344, 46, 'formula', {a: intro * tCollapse, glow: 12, write: on(b, 'collapse', 46)});
  }

  // Bottom Stage (y=486..775): PGM — Tangled Chain-Rule Web -> Pure Star Graph
  const hubX = 960;
  const hubY = 502;
  const nodeSpecs: readonly {x: number; y: number; latex: string; idx: number}[] = [
    {x: 290, y: 740, latex: 'x_1', idx: 0},
    {x: 615, y: 766, latex: 'x_2', idx: 1},
    {x: 960, y: 778, latex: 'x_3', idx: 2},
    {x: 1305, y: 766, latex: '\\dots', idx: 3},
    {x: 1630, y: 740, latex: 'x_n', idx: 4},
  ];
  const graphA = intro * mix(0.22, 1, tChain);

  // Tangled coral word-to-word dependency arcs (fade smoothly out on slash)
  const crossEdgeA = graphA * off(b, 'slash', 44);
  if (crossEdgeA > 0.01) {
    const pairs: readonly [number, number, number][] = [
      [0, 1, 692],
      [1, 2, 718],
      [0, 2, 646],
      [2, 3, 718],
      [3, 4, 692],
      [0, 4, 602],
      [1, 4, 640],
    ];
    for (const [i, j, archY] of pairs) {
      const aNode = nodeSpecs[i];
      const bNode = nodeSpecs[j];
      const mx = (aNode.x + bNode.x) * 0.5;
      g.bezier(
        [aNode.x + 26, aNode.y - 8],
        [mx - 40, archY],
        [mx + 40, archY],
        [bNode.x - 28, bNode.y - 8],
        P.coral,
        {st: 2.2, a: crossEdgeA * 0.72, arrow: true, dashed: true, glow: 6, main: true},
      );
    }
  }

  // Radiant golden star beams from class hub y -> every word node x_j
  for (let i = 0; i < nodeSpecs.length; i++) {
    const nd = nodeSpecs[i];
    if (nd.latex === '\\dots') continue;
    const dx = nd.x - hubX;
    const dy = nd.y - hubY;
    const dist = Math.hypot(dx, dy);
    const ux = dx / dist;
    const uy = dy / dist;
    const sx = hubX + ux * 42;
    const sy = hubY + uy * 42;
    const ex = nd.x - ux * 38;
    const ey = nd.y - uy * 38;
    const beamBright = mix(0.65, 1, Math.max(tGivenY, tCollapse));
    g.line(
      [sx, sy, ex, ey],
      P.gold,
      mix(2.4, 3.6, tCollapse),
      graphA * beamBright,
      true,
      true,
      false,
      mix(4, 14, tCollapse),
    );

    // Bounded single-pass golden pulse along star beam on collapse (settles to 0 before stableFrames[1]=2300)
    const pulseU = on(b, 'collapse', 64, i * 6);
    if (pulseU > 0.01 && pulseU < 0.99) {
      const env = 4 * pulseU * (1 - pulseU);
      drawGlowDot(g, mix(sx, ex, pulseU), mix(sy, ey, pulseU), 5.0, P.gold, {
        a: graphA * env,
        glow: 12,
      });
    }
  }

  // Static settled hub node y (bounded bloom ring on givenY, zero idle oscillation)
  const hubRingR = mix(38, 41, tGivenY);
  drawRing(g, hubX, hubY, hubRingR, P.gold, {st: 3.4, a: graphA, glow: 16, main: true});
  drawRing(g, hubX, hubY, 50, P.gold, {st: 1.4, a: graphA * 0.38 * Math.max(tGivenY, tCollapse), glow: 8});
  g.dot(hubX, hubY, 34, P.bg, graphA);
  g.tex(`\\textcolor{${P.gold}}{y}`, hubX, hubY, 36, 'formula', {a: graphA});

  for (const nd of nodeSpecs) {
    if (nd.latex === '\\dots') {
      g.tex('\\cdots', nd.x, nd.y, 34, 'formula', {color: P.gloss, a: graphA * 0.85});
      continue;
    }
    drawRing(g, nd.x, nd.y, 32, P.cyan, {st: 3.0, a: graphA, glow: mix(6, 14, tCollapse), main: true});
    g.dot(nd.x, nd.y, 28, P.bg, graphA);
    g.tex(`\\textcolor{${P.cyan}}{${nd.latex}}`, nd.x, nd.y, 29, 'formula', {a: graphA});
  }
};

// ---------------------------------------------------------------------------
// Scene 45 · Conditional Independence vs. Marginal Independence (buy #2087 vs price #39831)
// ---------------------------------------------------------------------------
const draw45: Draw = (g, b) => {
  const intro = b.intro(0.45);

  const tCond = on(b, 'condIntro', 38);
  const tMarg = on(b, 'margIntro', 38);
  const tBuy = on(b, 'buyIdx', 36);
  const tPrice = on(b, 'priceIdx', 36);
  const tGiven = on(b, 'givenSpam', 38);
  const tFocus = on(b, 'focus', 38);
  const tMargEq = on(b, 'margEq', 38);
  const tStar = on(b, 'starGraph', 38);
  const tNoEdge = on(b, 'noEdge', 36);
  const tWorks = on(b, 'worksWell', 38);

  // Left Stage (x=100..875): CS228 Star PGM with y core & highlighted buy (#2087) / price (#39831)
  const hubX = 485;
  const hubY = 238;
  const starA = intro * mix(0.28, 1, Math.max(tBuy, tStar));

  const leaves: readonly {x: number; y: number; latex: string; word?: string; idx?: string; col: string; hi: number}[] = [
    {x: 155, y: 584, latex: 'x_1', col: P.gloss, hi: 0},
    {x: 345, y: 604, latex: 'x_{2087}', word: '"buy"', idx: '#2,087', col: P.cyan, hi: tBuy},
    {x: 500, y: 604, latex: '\\dots', col: P.axis, hi: 0},
    {x: 655, y: 604, latex: 'x_{39831}', word: '"price"', idx: '#39,831', col: P.lightCyan, hi: tPrice},
    {x: 825, y: 584, latex: 'x_n', col: P.gloss, hi: 0},
  ];

  for (const lf of leaves) {
    if (lf.latex === '\\dots') continue;
    const dx = lf.x - hubX;
    const dy = lf.y - hubY;
    const dist = Math.hypot(dx, dy);
    const sx = hubX + (dx / dist) * 44;
    const sy = hubY + (dy / dist) * 44;
    const ex = lf.x - (dx / dist) * 42;
    const ey = lf.y - (dy / dist) * 42;
    const isKey = lf.word !== undefined;
    g.line(
      [sx, sy, ex, ey],
      isKey ? P.gold : P.axis,
      isKey ? 3.2 : 1.8,
      starA * (isKey ? mix(0.55, 1, lf.hi) : 0.55),
      true,
      true,
      false,
      isKey ? 10 : 0,
    );
  }

  // Blocked dashed coral edge between buy (#2087) and price (#39831)
  const blockA = intro * Math.max(tGiven * 0.55, tNoEdge);
  if (blockA > 0.01) {
    g.bezier([386, 616], [460, 668], [540, 668], [614, 616], P.coral, {
      st: 2.2,
      a: blockA * 0.65,
      dashed: true,
      main: false,
    });
    drawCross(g, 500, 654, 15, P.coral, {st: 3.4, a: blockA, glow: 10});
    tag(g, 'No Word Edges', 500, 742, blockA, P.coral, {size: 21});
  }

  // Star hub node y
  drawRing(g, hubX, hubY, 40, P.gold, {st: 3.6, a: starA, glow: mix(8, 18, tGiven), main: true});
  if (tGiven > 0.01) {
    drawRing(g, hubX, hubY, 52, P.gold, {st: 1.6, a: starA * tGiven * 0.45, glow: 10});
    g.tex(`\\textcolor{${P.gold}}{y = 1}`, hubX, hubY - 76, 30, 'formula', {a: intro * tGiven});
    tag(g, 'Spam Observed', hubX, hubY - 114, intro * tGiven, P.gold, {size: 21});
  }
  g.dot(hubX, hubY, 36, P.bg, starA);
  g.tex(`\\textcolor{${P.gold}}{y}`, hubX, hubY, 38, 'formula', {a: starA});

  for (const lf of leaves) {
    if (lf.latex === '\\dots') {
      g.tex('\\cdots', lf.x, lf.y, 32, 'formula', {color: P.axis, a: starA * 0.8});
      continue;
    }
    const isKey = lf.word !== undefined;
    const rad = isKey ? 36 : 26;
    drawRing(g, lf.x, lf.y, rad, lf.col, {
      st: isKey ? 3.2 : 2,
      a: starA * (isKey ? mix(0.45, 1, lf.hi) : 0.65),
      glow: isKey ? 12 * lf.hi : 0,
      main: true,
    });
    g.dot(lf.x, lf.y, rad - 3, P.bg, starA);
    g.tex(`\\textcolor{${lf.col}}{${lf.latex}}`, lf.x, lf.y, isKey ? 24 : 22, 'formula', {
      a: starA * (isKey ? mix(0.5, 1, lf.hi) : 0.7),
    });
    if (lf.word && lf.hi > 0.01) {
      safeText(g, lf.word, lf.x, lf.y + 56, 25, 'sample', {
        color: lf.col,
        a: intro * lf.hi,
        font: 'mono',
        weight: 700,
      });
      safeText(g, lf.idx!, lf.x, lf.y + 88, 20, 'number', {
        color: P.gloss,
        a: intro * lf.hi * 0.85,
        font: 'mono',
      });
    }
  }

  tag(g, 'Star Graph', hubX, 810, intro * Math.max(tStar, 0.35), P.gold, {size: 23, weight: 700});

  // Subtle vertical divider
  g.line([928, 120, 928, 800], P.axis, 1.4, intro * 0.38, false, false);

  // Right Stage (x=982..1810): Two spacious mathematical comparison bands (ZERO prose sentences)
  const condA = intro * tCond;
  if (condA > 0.01) {
    g.gradRect([982, 168, 5, 224], P.green, P.cyan, {
      dir: 'y',
      line: P.green,
      st: 0,
      a: condA,
      glow: 10,
      main: true,
    });
    tag(g, 'Conditional Indep', 1012, 196, condA, P.green, {size: 26, align: 'left', weight: 700});
    g.tex(
      `p(\\textcolor{${P.cyan}}{x_{2087}} \\mid \\textcolor{${P.gold}}{y}) = p(\\textcolor{${P.cyan}}{x_{2087}} \\mid \\textcolor{${P.gold}}{y}, \\textcolor{${P.lightCyan}}{x_{39831}})`,
      1012,
      284,
      36,
      'formula',
      {a: condA, align: 'left', write: on(b, 'condIntro', 44)},
    );
    if (tFocus > 0.01) {
      g.tex(
        `\\textcolor{${P.cyan}}{x_{2087}} \\;\\perp\\; \\textcolor{${P.lightCyan}}{x_{39831}} \\;\\mid\\; \\textcolor{${P.gold}}{y}`,
        1012,
        356,
        30,
        'formula',
        {a: condA * tFocus, align: 'left', write: on(b, 'focus', 40)},
      );
    }
    g.line([982, 396, 1795, 396], P.green, 1.4, condA * 0.38, false, true);
  }

  const margA = intro * tMarg;
  if (margA > 0.01) {
    g.gradRect([982, 466, 5, 224], P.coral, P.orange, {
      dir: 'y',
      line: P.coral,
      st: 0,
      a: margA,
      glow: 10,
      main: true,
    });
    tag(g, 'Not Marginal', 1012, 494, margA, P.coral, {size: 26, align: 'left', weight: 700});
    g.tex(
      `p(\\textcolor{${P.cyan}}{x_{2087}}) \\;\\textcolor{${P.coral}}{\\neq}\\; p(\\textcolor{${P.cyan}}{x_{2087}} \\mid \\textcolor{${P.lightCyan}}{x_{39831}})`,
      1012,
      582,
      38,
      'formula',
      {a: margA, align: 'left', write: on(b, 'margIntro', 44)},
    );
    if (tMargEq > 0.01) {
      g.tex(
        `\\textcolor{${P.cyan}}{x_{2087}} \\;\\textcolor{${P.coral}}{\\not\\perp}\\; \\textcolor{${P.lightCyan}}{x_{39831}}`,
        1012,
        654,
        30,
        'formula',
        {a: margA * tMargEq, align: 'left', write: on(b, 'margEq', 40)},
      );
    }
    g.line([982, 694, 1795, 694], P.coral, 1.4, margA * 0.38, false, true);
  }

  if (tWorks > 0.01) {
    tag(g, 'Effective in Practice', 1390, 788, intro * tWorks, P.green, {size: 25, weight: 700});
  }
};

// ---------------------------------------------------------------------------
// Scene 46 · Parameter Linear Savings (2^{50,000}-1 -> 2n+1 = 100,001)
// ---------------------------------------------------------------------------
const draw46: Draw = (g, b) => {
  const intro = b.intro(0.45);

  const tThree = on(b, 'threeGroups', 36);
  const tSpam = on(b, 'phiSpam', 38);
  const tHam = on(b, 'phiHam', 38);
  const tPrior = on(b, 'phiPrior', 38);
  const tExp = on(b, 'expDrop', 40);
  const tLin = on(b, 'lin2n1', 42);
  const t100k = on(b, 'num100k', 40);

  // Upper Stage (y=108..405): Three sculpted parameter columns
  const cols: readonly {
    cx: number;
    a: number;
    col: string;
    col2: string;
    latex: string;
    writeCue: string;
    label: string;
    countLabel: string;
    sparks?: readonly number[];
  }[] = [
    {
      cx: 355,
      a: intro * mix(tThree * 0.25, 1, tSpam),
      col: P.cyan,
      col2: P.blue,
      latex: `\\textcolor{${P.cyan}}{\\phi_{j \\mid y=1}} = p(x_j = 1 \\mid y = 1)`,
      writeCue: 'phiSpam',
      label: 'Spam Words',
      countLabel: '50,000 params',
      sparks: SPAM_SPARK,
    },
    {
      cx: 960,
      a: intro * mix(tThree * 0.25, 1, tHam),
      col: P.coral,
      col2: P.orange,
      latex: `\\textcolor{${P.coral}}{\\phi_{j \\mid y=0}} = p(x_j = 1 \\mid y = 0)`,
      writeCue: 'phiHam',
      label: 'Non-Spam Words',
      countLabel: '50,000 params',
      sparks: HAM_SPARK,
    },
    {
      cx: 1565,
      a: intro * mix(tThree * 0.25, 1, tPrior),
      col: P.gold,
      col2: P.yellow,
      latex: `\\textcolor{${P.gold}}{\\phi_y} = p(y = 1)`,
      writeCue: 'phiPrior',
      label: 'Spam Prior',
      countLabel: '1 scalar',
    },
  ];

  for (const c of cols) {
    if (c.a <= 0.01) continue;
    g.gradRect([c.cx - 220, 108, 440, 5], c.col, c.col2, {
      dir: 'x',
      line: c.col,
      st: 0,
      a: c.a,
      glow: 10,
      main: true,
    });
    g.tex(c.latex, c.cx, 178, 30, 'formula', {a: c.a, write: on(b, c.writeCue, 42)});

    if (c.sparks) {
      const barBaseY = 310;
      const barMaxH = 74;
      const startX = c.cx - 172;
      for (let i = 0; i < c.sparks.length; i++) {
        const bh = c.sparks[i] * barMaxH;
        const bx = startX + i * 35;
        g.gradRect([bx, barBaseY - bh, 22, bh], c.col, c.col2, {
          dir: 'y',
          line: c.col,
          st: 1,
          a: c.a * 0.82,
          glow: 6,
          main: i === 0 || i === c.sparks.length - 1,
        });
      }
      g.line([startX - 8, barBaseY + 2, startX + c.sparks.length * 35, barBaseY + 2], P.axis, 1.4, c.a * 0.65);
    } else {
      const barY = 278;
      g.rect([c.cx - 140, barY - 12, 280, 24], P.axis, 1.6, c.a * 0.7, false);
      g.gradRect([c.cx - 138, barY - 10, 112, 20], P.gold, P.orange, {
        dir: 'x',
        line: P.gold,
        st: 0,
        a: c.a * 0.92,
        glow: 10,
        main: true,
      });
      safeText(g, '0.40', c.cx + 12, barY, 22, 'number', {color: P.gold, a: c.a, font: 'mono', weight: 700});
    }

    tag(g, c.label, c.cx, 354, c.a, c.col, {size: 24, weight: 700});
    safeText(g, c.countLabel, c.cx, 392, 21, 'number', {color: P.gloss, a: c.a * 0.88, font: 'mono'});
  }

  // Lower Stage (y=495..790): Dramatic Compression Bar Comparison + Vertical ZoomRibbon Funnel
  const barX = 160;
  const fullW = 1600;
  const compactW = 280;
  const topBarY = 515;
  const botBarY = 696;
  const barH = 72;

  const expA = intro * mix(0.18, 1, tExp);
  const expW = mix(360, fullW, tExp);
  g.gradRect([barX, topBarY, expW, barH], P.coral, P.orange, {
    dir: 'x',
    line: P.coral,
    st: 1.8,
    a: expA * 0.82,
    glow: 14,
    main: true,
  });
  tag(g, 'Full Multinomial', barX + 24, topBarY + 36, expA, P.white, {
    size: 24,
    align: 'left',
    weight: 700,
  });
  if (tExp > 0.05) {
    g.tex(`\\textcolor{${P.white}}{2^{50,000} - 1}`, barX + expW - 28, topBarY + 36, 36, 'formula', {
      a: expA * tExp,
      align: 'right',
      write: on(b, 'expDrop', 40),
    });
  }

  if (tLin > 0.01) {
    g.zoomRibbon([barX, barX + fullW, topBarY + barH + 4], [barX, barX + compactW, botBarY - 4], P.green, {
      fill2: P.cyan,
      line: P.green,
      st: 2.0,
      a: intro * tLin,
      fillAlpha: 0.2,
      t: tLin,
      glow: 10,
      main: true,
    });

    g.gradRect([barX, botBarY, compactW * tLin, barH], P.green, P.cyan, {
      dir: 'x',
      line: P.green,
      st: 2.0,
      a: intro * tLin,
      glow: 16,
      main: true,
    });
    safeText(g, 'Naive Bayes', barX + 24, botBarY + 36, 24, 'anchor', {
      color: P.bg,
      a: intro * tLin,
      align: 'left',
      weight: 700,
    });

    // Clean separated g.tex terms (zero discontinuous string swap!)
    const linX = barX + compactW + 44;
    const linLatex = `\\textcolor{${P.green}}{2n + 1}`;
    g.tex(linLatex, linX, botBarY + 36, 48, 'formula', {
      a: intro * tLin,
      align: 'left',
      glow: 10,
      write: on(b, 'lin2n1', 42),
    });
    if (t100k > 0.01) {
      const [, , linRight] = texBounds(linLatex, linX, botBarY + 36, 48, 'left');
      g.tex(`= \\textcolor{${P.gold}}{100,001}`, linRight + 22, botBarY + 36, 48, 'formula', {
        a: intro * t100k,
        align: 'left',
        glow: 12,
        write: on(b, 'num100k', 40),
      });
    }
  }
};

// ---------------------------------------------------------------------------
// Scene 47 · Joint MLE & Pure Counting Formulas (Showcase PNG #3)
// ---------------------------------------------------------------------------
const draw47: Draw = (g, b) => {
  const intro = b.intro(0.45);

  const tLik = on(b, 'jointLik', 38);
  const tCount = on(b, 'pureCount', 44);
  const tPrior = on(b, 'priorEq', 38);
  const tDenom = on(b, 'denomSpam', 38);
  const tAnd = on(b, 'conjAnd', 38);
  const tBuy = on(b, 'buyScan', 46);
  const tHam = on(b, 'hamEq', 38);

  // Left Stage (x=96..730): Miniature Luminous Training Email Corpus
  const leftX = 96;
  const spamTopY = 178;
  const hamTopY = 516;

  g.tex(`\\textcolor{${P.cyan}}{\\text{Spam } (y = 1)}`, leftX, spamTopY - 36, 26, 'formula', {
    a: intro,
    align: 'left',
  });

  // Cue-locked laser scan sweeps during buyScan (1950..2090 -> settles long before stableFrames[1]=2450)
  const scanProgress = on(b, 'buyScan', 140);
  const tileW = 148;
  const tileH = 62;
  const gapX = 14;
  const gapY = 14;

  for (let i = 0; i < SPAM_CORPUS.length; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const tx = leftX + col * (tileW + gapX);
    const ty = spamTopY + row * (tileH + gapY);
    const em = SPAM_CORPUS[i];
    const colFrac = (col + 0.5) / 4;
    const scanned = clamp((scanProgress - colFrac * 0.65) / 0.35);
    const lit = em.hasBuy ? mix(0.45, 1, Math.max(tAnd * 0.5, scanned)) : 0.24;

    g.gradRect([tx, ty, tileW, tileH], em.hasBuy ? P.cyan : P.blue, P.blue, {
      dir: 'x',
      line: em.hasBuy ? P.cyan : P.axis,
      st: em.hasBuy ? 2.0 : 1.2,
      a: intro * lit * 0.36,
      glow: em.hasBuy ? 8 * scanned : 0,
      main: i === 0 || i === SPAM_CORPUS.length - 1,
    });
    g.rect(
      [tx, ty, tileW, tileH],
      em.hasBuy ? P.cyan : P.axis,
      em.hasBuy ? 1.8 : 1.1,
      intro * lit,
      i === 0 || i === SPAM_CORPUS.length - 1,
    );
    g.text(em.snippet, tx + tileW * 0.5, ty + tileH * 0.5, 20, 'sample', {
      color: em.hasBuy ? P.cyan : P.gloss,
      a: intro * (em.hasBuy ? mix(0.7, 1, scanned) : 0.55),
      font: 'mono',
      weight: em.hasBuy ? 700 : 400,
    });
  }

  if (scanProgress > 0.01 && scanProgress < 0.99) {
    const beamX = mix(leftX - 8, leftX + 4 * tileW + 3 * gapX + 8, scanProgress);
    const beamEnv = 4 * scanProgress * (1 - scanProgress);
    g.line(
      [beamX, spamTopY - 12, beamX, spamTopY + 3 * tileH + 2 * gapY + 12],
      P.gold,
      3.6,
      intro * beamEnv,
      false,
      false,
      false,
      16,
    );
  }
  if (tBuy > 0.05) {
    g.tex(`\\textcolor{${P.cyan}}{\\text{"buy"}: \\; 9 / 12 = 0.75}`, leftX + 634, spamTopY - 36, 25, 'formula', {
      a: intro * tBuy,
      align: 'right',
    });
  }

  g.tex(`\\textcolor{${P.coral}}{\\text{Non-Spam } (y = 0)}`, leftX, hamTopY - 36, 26, 'formula', {
    a: intro,
    align: 'left',
  });
  const hW = 96;
  const hH = 58;
  const hGapX = 11;
  const hGapY = 14;
  for (let i = 0; i < HAM_CORPUS.length; i++) {
    const col = i % 6;
    const row = Math.floor(i / 6);
    const tx = leftX + col * (hW + hGapX);
    const ty = hamTopY + row * (hH + hGapY);
    const em = HAM_CORPUS[i];
    const lit = em.hasBuy ? mix(0.5, 1, tHam) : 0.24;

    g.gradRect([tx, ty, hW, hH], em.hasBuy ? P.coral : P.axis, P.coral, {
      dir: 'x',
      line: em.hasBuy ? P.coral : P.axis,
      st: em.hasBuy ? 1.8 : 1.1,
      a: intro * lit * 0.34,
      glow: em.hasBuy ? 8 * tHam : 0,
      main: i === 0 || i === HAM_CORPUS.length - 1,
    });
    g.rect(
      [tx, ty, hW, hH],
      em.hasBuy ? P.coral : P.axis,
      em.hasBuy ? 1.8 : 1.1,
      intro * lit,
      i === 0 || i === HAM_CORPUS.length - 1,
    );
    g.text(em.snippet, tx + hW * 0.5, ty + hH * 0.5, 20, 'sample', {
      color: em.hasBuy ? P.coral : P.gloss,
      a: intro * (em.hasBuy ? 1 : 0.5),
      font: 'mono',
      weight: em.hasBuy ? 700 : 400,
    });
  }
  if (tHam > 0.05) {
    g.tex(`\\textcolor{${P.coral}}{\\text{"buy"}: \\; 2 / 18 = 0.11}`, leftX + 634, hamTopY - 36, 25, 'formula', {
      a: intro * tHam,
      align: 'right',
    });
  }

  g.line([785, 120, 785, 795], P.axis, 1.4, intro * 0.35);

  // Right Stage (x=835..1820): Joint Likelihood -> PhaseSwap -> Pure Counting Closed-Form MLEs
  const rx = 1335;
  const [likA, mleA] = phaseSwap(tCount);

  if (likA > 0.01) {
    tag(g, 'Joint MLE', rx, 290, intro * likA * tLik, P.purple, {size: 27, weight: 700});
    g.tex(
      `\\mathcal{L}(\\phi_y, \\phi_{j\\mid y=0}, \\phi_{j\\mid y=1}) = \\prod_{i=1}^{m} p(x^{(i)}, y^{(i)})`,
      rx,
      410,
      36,
      'formula',
      {a: intro * likA * tLik, write: on(b, 'jointLik', 46)},
    );
    g.tex(`\\nabla \\log \\mathcal{L} = 0`, rx, 514, 38, 'formula', {
      color: P.gold,
      a: intro * likA * tLik,
    });
  }

  if (mleA > 0.01) {
    // 1. Spam prior phi_y
    const r1A = intro * mleA * tPrior;
    if (r1A > 0.01) {
      g.gradRect([835, 148, 5, 134], P.gold, P.yellow, {dir: 'y', line: P.gold, st: 0, a: r1A, glow: 8, main: true});
      tag(g, 'Spam Prior', 862, 168, r1A, P.gold, {size: 23, align: 'left', weight: 700});
      g.tex(`\\textcolor{${P.gold}}{\\phi_y} = \\frac{\\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)} = 1\\}}{m}`, 1330, 230, 38, 'formula', {
        a: r1A,
        write: on(b, 'priorEq', 42),
      });
      g.line([835, 294, 1785, 294], P.gold, 1.2, r1A * 0.34, false, true);
    }

    // 2. Spam word conditional frequency phi_{j|y=1}
    const r2A = intro * mleA * tDenom;
    if (r2A > 0.01) {
      g.gradRect([835, 356, 5, 170], P.cyan, P.blue, {dir: 'y', line: P.cyan, st: 0, a: r2A, glow: 10, main: true});
      tag(g, 'Spam Ratio', 862, 378, r2A, P.cyan, {size: 23, align: 'left', weight: 700});
      g.tex(`\\textcolor{${P.cyan}}{\\phi_{j \\mid y=1}} = \\frac{\\sum_{i=1}^{m} \\mathbf{1}\\{x_j^{(i)} = 1 \\;\\textcolor{${P.gold}}{\\wedge}\\; y^{(i)} = 1\\}}{\\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)} = 1\\}}`, 1330, 462, 36, 'formula', {a: r2A, glow: tAnd > 0.5 ? 6 : 0, write: on(b, 'denomSpam', 42)});
      g.line([835, 536, 1785, 536], P.cyan, 1.2, r2A * 0.34, false, true);
    }

    // 3. Non-Spam word conditional frequency phi_{j|y=0}
    const r3A = intro * mleA * tHam;
    if (r3A > 0.01) {
      g.gradRect([835, 594, 5, 170], P.coral, P.orange, {dir: 'y', line: P.coral, st: 0, a: r3A, glow: 8, main: true});
      tag(g, 'Non-Spam Ratio', 862, 616, r3A, P.coral, {size: 23, align: 'left', weight: 700});
      g.tex(`\\textcolor{${P.coral}}{\\phi_{j \\mid y=0}} = \\frac{\\sum_{i=1}^{m} \\mathbf{1}\\{x_j^{(i)} = 1 \\;\\textcolor{${P.gold}}{\\wedge}\\; y^{(i)} = 0\\}}{\\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)} = 0\\}}`, 1330, 700, 36, 'formula', {a: r3A, write: on(b, 'hamEq', 42)});
      g.line([835, 774, 1785, 774], P.coral, 1.2, r3A * 0.34, false, true);
    }
  }
};

// ---------------------------------------------------------------------------
// Scene 48 · Bayes Prediction & Instant +1 Online Update Speed
// ---------------------------------------------------------------------------
const draw48: Draw = (g, b) => {
  const intro = b.intro(0.45);

  const tBayes = on(b, 'bayesIn', 38);
  const tDenom = on(b, 'denom', 36);
  const tDecide = on(b, 'decide', 36);
  const tLr = on(b, 'lrEdge', 38);
  const tSpeed = on(b, 'nbSpeed', 38);
  const tMark = on(b, 'markSpam', 36);
  const tPlus = on(b, 'plusOne', 38);

  // Upper Stage (y=80..340): Unified Bayes Posterior Prediction Fraction
  tag(g, 'Posterior Product', 960, 88, intro * mix(0.3, 1, tBayes), P.green, {size: 25, weight: 700});

  g.tex(`p(\\textcolor{${P.green}}{y=1} \\mid \\textcolor{${P.cyan}}{x}) = \\frac{\\left(\\prod_{j=1}^{n} p(\\textcolor{${P.cyan}}{x_j} \\mid \\textcolor{${P.cyan}}{y=1})\\right)\\textcolor{${P.gold}}{p(y=1)}}{\\left(\\prod_{j=1}^{n} p(\\textcolor{${P.cyan}}{x_j} \\mid \\textcolor{${P.cyan}}{y=1})\\right)\\textcolor{${P.gold}}{p(y=1)} + \\left(\\prod_{j=1}^{n} p(\\textcolor{${P.coral}}{x_j} \\mid \\textcolor{${P.coral}}{y=0})\\right)\\textcolor{${P.gold}}{p(y=0)}}`, 960, 220, 34, 'formula', {a: intro * tBayes, glow: 8 * tDecide, write: on(b, 'bayesIn', 52)});

  if (tDenom > 0.05) {
    g.line([360, 344, 1560, 344], P.axis, 1.4, intro * tDenom * 0.4, false, true);
  }

  // Lower Stage (y=425..780): Incoming Email -> Online +1 Counters -> LR vs NB Speed
  const leftX = 104;
  const emailY = 448;
  g.gradRect([leftX, emailY, 5, 250], P.cyan, P.coral, {
    dir: 'y',
    line: P.cyan,
    st: 0,
    a: intro,
    glow: 10,
    main: true,
  });
  tag(g, 'New Email', leftX + 24, emailY + 22, intro, P.cyan, {size: 23, align: 'left', weight: 700});
  safeText(g, '"Special offer: buy now!"', leftX + 24, emailY + 68, 25, 'sample', {
    color: P.white,
    a: intro * 0.92,
    align: 'left',
    font: 'mono',
  });

  // Posterior bar verdict
  const barY = emailY + 114;
  g.rect([leftX + 24, barY, 370, 22], P.axis, 1.4, intro * 0.65);
  g.gradRect([leftX + 26, barY + 2, 342 * mix(0.2, 1, tDecide), 18], P.green, P.cyan, {
    dir: 'x',
    line: P.green,
    st: 0,
    a: intro * mix(0.4, 1, tDecide),
    glow: 8,
    main: true,
  });
  safeText(g, '0.94  →  Spam', leftX + 24, barY + 46, 22, 'number', {
    color: P.green,
    a: intro * tDecide,
    align: 'left',
    font: 'mono',
    weight: 700,
  });

  // User clicks "Mark as Spam"
  const btnX = leftX + 24;
  const btnY = emailY + 196;
  const btnW = 310;
  const btnH = 50;
  const [idleBtn, hotBtn] = crossfade(tMark);
  g.rect([btnX, btnY, btnW, btnH], P.axis, 1.6, intro * idleBtn * 0.75, false);
  g.gradRect([btnX, btnY, btnW, btnH], P.coral, P.orange, {
    dir: 'x',
    line: P.gold,
    st: 2.2,
    a: intro * hotBtn * 0.36,
    glow: 14,
    main: true,
  });
  g.rect([btnX, btnY, btnW, btnH], P.gold, 2.2, intro * hotBtn, false);
  tag(g, 'Mark as Spam', btnX + btnW * 0.5, btnY + 25, intro * mix(0.68, 1, tMark), P.white, {
    size: 23,
    weight: 700,
  });
  if (tMark > 0.02 && tMark < 0.98) {
    drawRing(g, btnX + btnW - 26, btnY + 25, mix(10, 34, tMark), P.gold, {
      st: 2.8,
      a: intro * 4 * tMark * (1 - tMark),
      glow: 12,
    });
  }

  // Center: Glowing flow rays -> Instant +1 Online Counter Table (smooth crossfade on counter increment)
  const counters: readonly {label: string; base: number; y: number; col: string}[] = [
    {label: 'count("buy", y=1)', base: 412, y: 478, col: P.cyan},
    {label: 'count("offer", y=1)', base: 287, y: 568, col: P.lightCyan},
    {label: 'count(y=1)', base: 500, y: 658, col: P.gold},
  ];
  const [oldValA, newValA] = crossfade(tPlus);

  for (let i = 0; i < counters.length; i++) {
    const ct = counters[i];
    const p0: Point = [btnX + btnW + 10, btnY + 25];
    const p1: Point = [678, ct.y];
    g.bezier(p0, [548, btnY + 25], [576, ct.y], p1, P.green, {
      st: 2.4,
      a: intro * mix(0.2, 0.95, tMark),
      t: mix(0.3, 1, tMark),
      arrow: true,
      glow: 10 * tPlus,
      main: true,
    });
    const pulseU = on(b, 'markSpam', 72, i * 8);
    drawPulsePhoton(g, p0, [548, btnY + 25], [576, ct.y], p1, pulseU, P.green, intro * tMark);

    safeText(g, ct.label, 694, ct.y, 22, 'sample', {
      color: ct.col,
      a: intro * 0.92,
      align: 'left',
      font: 'mono',
    });
    if (oldValA > 0.01) {
      safeText(g, String(ct.base), 1030, ct.y, 28, 'number', {
        color: P.white,
        a: intro * oldValA,
        align: 'right',
        font: 'mono',
        weight: 700,
      });
    }
    if (newValA > 0.01) {
      safeText(g, String(ct.base + 1), 1030, ct.y, 28, 'number', {
        color: P.green,
        a: intro * newValA,
        align: 'right',
        font: 'mono',
        weight: 700,
      });
    }
    if (tPlus > 0.01) {
      const riseY = ct.y - mix(0, 14, tPlus);
      safeText(g, '+1', 1072, riseY, 26, 'number', {
        color: P.green,
        a: intro * tPlus,
        align: 'left',
        font: 'mono',
        weight: 700,
      });
    }
    g.line([694, ct.y + 28, 1110, ct.y + 28], P.axis, 1.2, intro * 0.4);
  }

  // Right: Logistic Regression vs Naive Bayes Speed Comparison
  const cmpX = 1200;
  const cmpW = 590;
  const cmpA = intro * mix(0.22, 1, tLr);

  tag(g, 'Logistic Regression', cmpX, 462, cmpA, P.gloss, {size: 24, align: 'left', weight: 700});
  g.gradRect([cmpX, 488, cmpW, 44], P.purple, P.coral, {
    dir: 'x',
    line: P.purple,
    st: 1.5,
    a: cmpA * 0.55,
    main: true,
  });
  for (let k = 1; k < 12; k++) {
    const tx = cmpX + (cmpW * k) / 12;
    g.line([tx, 488, tx, 532], P.bg, 2.0, cmpA * 0.85);
  }
  tag(g, 'Iterative · Higher Accuracy', cmpX, 558, cmpA * 0.9, P.gloss, {size: 21, align: 'left'});

  const nbA = intro * mix(0.22, 1, tSpeed);
  tag(g, 'Naive Bayes', cmpX, 628, nbA, P.green, {size: 24, align: 'left', weight: 700});
  g.gradRect([cmpX, 654, 92, 44], P.green, P.cyan, {
    dir: 'x',
    line: P.green,
    st: 2.0,
    a: nbA,
    glow: 14,
    main: true,
  });
  safeText(g, '0 Iterations · Online +1', cmpX + 114, 676, 23, 'anchor', {
    color: P.green,
    a: nbA,
    align: 'left',
    font: 'mono',
    weight: 700,
  });
  tag(g, 'Count & Multiply', cmpX, 724, nbA * 0.92, P.white, {size: 21, align: 'left'});
};

// ---------------------------------------------------------------------------
// Scene 49 · Discretizing Continuous Features (Living Area 5 Bins, 890 sq. ft. -> Bin 3)
// ---------------------------------------------------------------------------
const draw49: Draw = (g, b) => {
  const intro = b.intro(0.45);

  const tMulti = on(b, 'multival', 38);
  const tMultinom = on(b, 'multinom', 38);
  const tArea = on(b, 'livingArea', 38);
  const tSlice = on(b, 'sliceCuts', 40);
  const tB400 = on(b, 'bin400', 30);
  const tB800 = on(b, 'bin800', 30);
  const tB1200 = on(b, 'bin1200', 30);
  const tB1600 = on(b, 'bin1600', 30);
  const t890 = on(b, 'sample890', 42);
  const tBin3 = on(b, 'bin3Hit', 38);
  const tGda = on(b, 'beatGda', 34);

  // Top formula transition: Bernoulli {0,1} -> Multinomial {1,...,k_j}
  g.tex(`\\textcolor{${P.cyan}}{x_j \\in \\{0, 1\\}} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{x_j \\in \\{1, 2, \\dots, k_j\\}}`, 640, 102, 36, 'formula', {a: intro * tMulti, write: on(b, 'multival', 42)});
  tag(g, 'Bernoulli → Multinomial', 1420, 102, intro * tMultinom, P.gold, {size: 25, weight: 700});

  // Middle Stage (y=190..435): Continuous Living Area Axis + Bimodal Non-Gaussian Density + 4 Golden Slicers
  const ax = createAxes2D({
    x0: 160,
    y0: 360,
    x1: 1760,
    y1: 205,
    xRange: [0, 2000],
    yRange: [0, 1.15],
  });
  const areaA = intro * mix(0.28, 1, tArea);

  const skewedPdf = (sq: number) => {
    const g1 = 0.72 * Math.exp(-0.5 * ((sq - 560) / 210) ** 2);
    const g2 = 0.88 * Math.exp(-0.5 * ((sq - 1180) / 290) ** 2);
    const tail = 0.16 * Math.exp(-0.5 * ((sq - 1780) / 170) ** 2);
    return g1 + g2 + tail;
  };
  drawCurve2D(g, ax, skewedPdf, {
    color: P.purple,
    st: 3.4,
    a: areaA * 0.82,
    glow: 10,
    main: true,
  });
  g.line([ax.x0, ax.y0, ax.x1 + 22, ax.y0], P.white, 2.6, areaA, true, true);
  tag(g, 'Living Area (sq. ft.)', ax.x0, 248, areaA * 0.9, P.purple, {size: 22, align: 'left'});

  const cuts = [
    {val: 400, t: Math.max(tSlice * 0.35, tB400)},
    {val: 800, t: Math.max(tSlice * 0.35, tB800)},
    {val: 1200, t: Math.max(tSlice * 0.35, tB1200)},
    {val: 1600, t: Math.max(tSlice * 0.35, tB1600)},
  ];
  for (const cut of cuts) {
    if (cut.t <= 0.01) continue;
    const cx = ax.px(cut.val);
    const cyEnd = mix(198, 412, cut.t);
    g.line([cx, 198, cx, cyEnd], P.gold, 2.8, intro * cut.t * 0.92, false, true, false, 10);
    g.text(String(cut.val), cx, 182, 21, 'number', {color: P.gold, a: intro * cut.t, font: 'mono'});
  }

  // Five textbook bin ranges along axis (smooth crossfade on Bin 3 highlight)
  const [b3IdleA, b3HotA] = crossfade(tBin3);
  const binW = (ax.x1 - ax.x0) / 5;
  for (let i = 0; i < LIVING_AREA_BINS.length; i++) {
    const bin = LIVING_AREA_BINS[i];
    const bx0 = ax.x0 + i * binW;
    const bxMid = bx0 + binW * 0.5;
    const isBin3 = bin.bin === 3;
    const binRev = i === 0 ? tB400 : i === 1 ? tB800 : i === 2 ? tB1200 : tB1600;
    const ba = intro * mix(tSlice * 0.25, 1, binRev);
    if (ba <= 0.01) continue;

    if (isBin3 && tBin3 > 0.01) {
      g.gradRect([bx0 + 3, 210, binW - 6, 148], P.cyan, P.green, {
        dir: 'y',
        line: P.cyan,
        st: 1.6,
        a: intro * tBin3 * 0.22,
        glow: 10,
        main: false,
      });
    }

    if (isBin3) {
      if (b3IdleA > 0.01) {
        safeText(g, bin.range, bxMid, 392, 22, 'number', {color: P.gloss, a: ba * b3IdleA, font: 'mono'});
        tag(g, `Bin ${bin.bin}`, bxMid, 426, ba * 0.92 * b3IdleA, P.white, {size: 22});
      }
      if (b3HotA > 0.01) {
        safeText(g, bin.range, bxMid, 392, 22, 'number', {color: P.cyan, a: ba * b3HotA, font: 'mono', weight: 700});
        tag(g, `Bin ${bin.bin}`, bxMid, 426, ba * b3HotA, P.gold, {size: 22, weight: 700});
      }
    } else {
      safeText(g, bin.range, bxMid, 392, 22, 'number', {color: P.gloss, a: ba, font: 'mono'});
      tag(g, `Bin ${bin.bin}`, bxMid, 426, ba * 0.92, P.white, {size: 22});
    }
  }

  // 890 sq. ft. glowing cyan marker dropping into Bin 3
  if (t890 > 0.01) {
    const sx = ax.px(890);
    const sy = mix(226, ax.y0, t890);
    g.line([sx, 226, sx, sy], P.cyan, 2.4, intro * t890 * 0.85, false, false, true, 8);
    drawGlowDot(g, sx, sy, 9.5, P.cyan, {a: intro * t890, glow: 16, main: true});
    drawRing(g, sx, sy, 16, P.gold, {st: 2.2, a: intro * tBin3, glow: 10});
    safeText(g, '890 sq. ft.', sx + 18, 212, 26, 'number', {
      color: P.cyan,
      a: intro * t890,
      align: 'left',
      font: 'mono',
      weight: 700,
    });
    if (tBin3 > 0.01) {
      g.tex(`\\textcolor{${P.gold}}{x_j = 3}`, sx + 18, 294, 30, 'formula', {
        a: intro * tBin3,
        align: 'left',
        write: on(b, 'bin3Hit', 38),
      });
    }
  }

  // Lower Stage (y=495..810): Smooth zoomRibbon from Bin 3 + 5-Bin Multinomial p(x_j | y) bar pairs
  const multA = intro * mix(0.18, 1, tB1600);
  const baseY = 774;
  const maxBarH = 228;

  if (tBin3 > 0.01) {
    const b3x0 = ax.x0 + 2 * binW + 18;
    const b3x1 = ax.x0 + 3 * binW - 18;
    g.zoomRibbon([b3x0, b3x1, 446], [b3x0 + 20, b3x1 - 20, 520], P.cyan, {
      fill2: P.green,
      line: P.cyan,
      st: 1.8,
      a: intro * tBin3,
      fillAlpha: 0.22,
      t: tBin3,
      glow: 10,
      main: true,
    });
  }

  g.line([ax.x0, baseY, ax.x1, baseY], P.axis, 2.0, multA, false, true);
  for (let i = 0; i < LIVING_AREA_BINS.length; i++) {
    const bin = LIVING_AREA_BINS[i];
    const bxMid = ax.x0 + (i + 0.5) * binW;
    const isBin3 = bin.bin === 3;
    const focusBoost = isBin3 ? mix(0.75, 1, tBin3) : mix(0.75, 0.48, tBin3);

    const h1 = (bin.pSpam / 0.42) * maxBarH * multA;
    const h0 = (bin.pHam / 0.42) * maxBarH * multA;

    g.gradRect([bxMid - 54, baseY - h1, 46, h1], P.cyan, P.blue, {
      dir: 'y',
      line: isBin3 ? P.gold : P.cyan,
      st: isBin3 ? 2.2 : 1.4,
      a: multA * focusBoost,
      glow: isBin3 ? 14 * tBin3 : 4,
      main: true,
    });
    g.gradRect([bxMid + 8, baseY - h0, 46, h0], P.coral, P.orange, {
      dir: 'y',
      line: P.coral,
      st: 1.4,
      a: multA * focusBoost * 0.85,
      glow: isBin3 ? 8 * tBin3 : 2,
      main: true,
    });

    if (isBin3) {
      if (b3IdleA > 0.01) {
        g.text(String(bin.bin), bxMid, baseY + 28, 23, 'number', {color: P.gloss, a: multA * b3IdleA, font: 'mono'});
      }
      if (b3HotA > 0.01) {
        g.text(String(bin.bin), bxMid, baseY + 28, 23, 'number', {
          color: P.gold,
          a: multA * b3HotA,
          font: 'mono',
          weight: 700,
        });
      }
    } else {
      g.text(String(bin.bin), bxMid, baseY + 28, 23, 'number', {color: P.gloss, a: multA, font: 'mono'});
    }
  }

  g.tex(`p(x_j \\mid \\textcolor{${P.cyan}}{y=1}) \\quad \\text{vs.} \\quad p(x_j \\mid \\textcolor{${P.coral}}{y=0})`, 1745, 535, 26, 'formula', {
    a: multA,
    align: 'right',
  });

  if (tGda > 0.01) {
    tag(g, 'Often Beats GDA', 1745, 582, intro * tGda, P.green, {size: 24, align: 'right', weight: 700});
  }
};

// ---------------------------------------------------------------------------
// Scene 50 · Q#3: Unseen Word "neurips" (#35,000) Crash Question (3D Stage #4!)
// STRICT CLEARANCE: Everything stays at y <= 765 so (960, 843) r=34 is 100% spotless for 180f #FFD43B arc!
// ZERO IDLE MOTION: Bounded 3D yaw settles at f=1226, guaranteeing 0 shimmer across stableFrames & 3.0s hold!
// ---------------------------------------------------------------------------
const draw50: Draw = (g, b) => {
  const intro = b.intro(0.45);

  const tProj = on(b, 'cs229Proj', 38);
  const tConf = on(b, 'neuripsConf', 38);
  const tFocus = on(b, 'focus', 38);
  const t35k = on(b, 'word35k', 38);
  const tNever = on(b, 'neverSeen', 40);
  const tPhi1 = on(b, 'phi1Zero', 38);
  const tPhi0 = on(b, 'phi0Zero', 38);
  const tCrash = on(b, 'bayesCrash', 44);

  // Top Stage (y=70..250): Suspended Bayes Product Equation & Zero-Count Culprits
  if (tCrash > 0.01) {
    g.tex(`p(y=1 \\mid x) = \\frac{\\left(\\prod_{j=1}^{n} p(x_j \\mid y=1)\\right) p(y=1)}{\\left(\\prod_{j=1}^{n} p(x_j \\mid y=1)\\right) p(y=1) + \\left(\\prod_{j=1}^{n} p(x_j \\mid y=0)\\right) p(y=0)} = \\textcolor{${P.gold}}{?}`, 960, 128, 33, 'formula', {a: intro * tCrash, glow: 8 * tCrash, write: on(b, 'bayesCrash', 46)});
  }

  if (tPhi1 > 0.01) {
    g.tex(`\\textcolor{${P.coral}}{\\phi_{35000 \\mid y=1} = 0}`, 740, 250, 34, 'formula', {
      a: intro * tPhi1,
      glow: 10,
      write: on(b, 'phi1Zero', 40),
    });
  }
  if (tPhi0 > 0.01) {
    g.tex(`\\textcolor{${P.coral}}{\\phi_{35000 \\mid y=0} = 0}`, 1180, 250, 34, 'formula', {
      a: intro * tPhi0,
      glow: 10,
      write: on(b, 'phi0Zero', 40),
    });
  }

  // Left Stage (x=96..490, y=328..580): Incoming May NeurIPS Submission Confirmation Email
  const mailA = intro * mix(0.24, 1, tProj);
  const mailX = 96;
  const mailY = 328;
  g.gradRect([mailX, mailY, 5, 250], P.gold, P.coral, {
    dir: 'y',
    line: P.gold,
    st: 0,
    a: mailA,
    glow: 12,
    main: true,
  });
  safeText(g, 'May · Submission Confirmed', mailX + 24, mailY + 24, 21, 'anchor', {
    color: P.gold,
    a: mailA,
    align: 'left',
    font: 'mono',
    weight: 700,
  });
  safeText(g, 'Your CS229 project paper', mailX + 24, mailY + 74, 23, 'sample', {
    color: P.white,
    a: mailA * 0.9,
    align: 'left',
    font: 'mono',
  });
  safeText(g, 'was submitted to', mailX + 24, mailY + 114, 23, 'sample', {
    color: P.white,
    a: mailA * 0.9,
    align: 'left',
    font: 'mono',
  });

  const [nDim, nHot] = crossfade(tConf);
  g.text('"neurips" (NIPS)', mailX + 24, mailY + 162, 26, 'sample', {
    color: P.white,
    a: mailA * nDim * 0.85,
    align: 'left',
    font: 'mono',
  });
  g.text('"neurips" (NIPS)', mailX + 24, mailY + 162, 26, 'sample', {
    color: P.coral,
    a: mailA * nHot,
    align: 'left',
    font: 'mono',
    weight: 700,
  });
  if (tConf > 0.01) {
    g.line([mailX + 24, mailY + 182, mailX + 168, mailY + 182], P.coral, 2.8, mailA * tConf, false, false, false, 10);
  }
  if (t35k > 0.01) {
    tag(g, 'Word #35,000 · Unseen', mailX + 24, mailY + 224, intro * t35k, P.coral, {
      size: 22,
      align: 'left',
      weight: 700,
    });
  }

  // Center-Right Cinema3D Stage #4 (y strictly <= 760!): 3D Word Probability Pillar Array
  // Bounded smooth perspective glide during focus (1086..1226) -> 100% locked motionless through hold!
  const camOrbit = on(b, 'focus', 140);
  const cam: Cam3D = makeCam3D({
    yaw: mix(-0.46, -0.32, camOrbit),
    pitch: 0.42,
    dist: 8.6,
    cx: 1185,
    cy: 535,
    scale: 1120,
    target: [0, 0, 0.42],
  });

  const gridA = intro * 0.88;
  drawGrid3D(g, cam, {
    xRange: [-3.6, 3.6],
    yRange: [-1.15, 1.15],
    z: 0,
    stepX: 1.03,
    stepY: 1.15,
    color: P.blue,
    borderColor: P.cyan,
    a: gridA * 0.34,
    borderAlpha: gridA * 0.72,
    main: true,
  });

  const colXs = [-3.0, -2.0, -1.0, 0.0, 1.0, 2.0, 3.0];
  const pillarGrow = intro * mix(0.35, 1, Math.max(tFocus, 0.5));
  const order = [6, 5, 4, 3, 2, 1, 0];

  for (const rowSpec of [
    {cy: 0.55, isSpam: true, col: P.blue, top: P.cyan},
    {cy: -0.55, isSpam: false, col: P.green, top: P.lightCyan},
  ]) {
    for (const idx of order) {
      const pw = PILLAR_WORDS[idx];
      const cx = colXs[idx];
      if (pw.unseen) {
        const zeroA = intro * mix(0.28, 1, Math.max(t35k, tNever));
        drawPillar3D(g, cam, cx, rowSpec.cy, 0.32, 0.32, 0, P.coral, P.gold, zeroA, true);
      } else {
        const hVal = (rowSpec.isSpam ? pw.phi1 : pw.phi0) * 1.48 * pillarGrow;
        const dimOthers = mix(1, 0.62, tNever);
        drawPillar3D(g, cam, cx, rowSpec.cy, 0.28, 0.28, hVal, rowSpec.col, rowSpec.top, intro * dimOthers, true);
      }
    }
  }

  const lblSpam = cam.project([3.85, 0.55, 0.25]);
  const lblHam = cam.project([3.85, -0.55, 0.25]);
  if (lblSpam.visible) {
    g.tex(`\\textcolor{${P.cyan}}{y=1}`, Math.min(1815, lblSpam.x + 12), Math.min(735, lblSpam.y), 26, 'formula', {
      a: intro * 0.92,
      align: 'left',
    });
  }
  if (lblHam.visible) {
    g.tex(`\\textcolor{${P.green}}{y=0}`, Math.min(1815, lblHam.x + 12), Math.min(735, lblHam.y), 26, 'formula', {
      a: intro * 0.92,
      align: 'left',
    });
  }

  // Word labels along front edge of 3D floor (strictly clamped y <= 756, generous clearance above (960, 843))
  for (let i = 0; i < PILLAR_WORDS.length; i++) {
    const pw = PILLAR_WORDS[i];
    const pr = cam.project([colXs[i], -1.42, 0]);
    if (!pr.visible) continue;
    const ly = Math.min(736, pr.y);
    if (pw.unseen) {
      safeText(g, '"neurips"', pr.x, ly + 14, 24, 'sample', {
        color: P.coral,
        a: intro * mix(0.5, 1, t35k),
        font: 'mono',
        weight: 700,
      });
      safeText(g, '#35,000', pr.x, Math.min(756, ly + 42), 20, 'number', {
        color: P.gold,
        a: intro * t35k,
        font: 'mono',
      });
    } else if (i === 0 || i === 1 || i === 4 || i === 6) {
      safeText(g, pw.word, pr.x, ly + 10, 20, 'sample', {
        color: P.gloss,
        a: intro * 0.78,
        font: 'mono',
      });
    }
  }

  // Glowing coral vertical beacon & crisp "0" markers above dead-flat #35,000 slot
  const slotSpam = cam.project([0, 0.55, 0.04]);
  const slotHam = cam.project([0, -0.55, 0.04]);
  const slotTop = cam.project([0, 0, 1.52]);
  if (slotSpam.visible && slotHam.visible && slotTop.visible) {
    if (t35k > 0.01) {
      const p0: Point = [mailX + 296, mailY + 162];
      const p1: Point = [slotHam.x - 20, slotHam.y - 4];
      g.bezier(p0, [650, 442], [880, 580], p1, P.coral, {
        st: 2.8,
        a: intro * t35k * 0.9,
        t: t35k,
        arrow: true,
        glow: 12,
        main: true,
      });
    }
    if (tNever > 0.01) {
      g.line(
        [slotSpam.x, slotSpam.y - 46, slotTop.x, slotTop.y + 16],
        P.coral,
        2.2,
        intro * tNever * 0.85,
        false,
        false,
        true,
        10,
      );
      g.text('0', slotSpam.x, slotSpam.y - 20, 32, 'number', {
        color: P.coral,
        a: intro * Math.max(tNever, tPhi1),
        font: 'mono',
        weight: 700,
      });
      g.text('0', slotHam.x, slotHam.y - 20, 32, 'number', {
        color: P.coral,
        a: intro * Math.max(tNever, tPhi0),
        font: 'mono',
        weight: 700,
      });
      tag(g, '0 Seen in Training', slotTop.x, slotTop.y - 6, intro * tNever, P.coral, {
        size: 22,
        weight: 700,
      });
    }
  }
};

const scenes: Record<string, Draw> = {
  l05_41_text_classification_motivation: draw41,
  l05_42_vocabulary_feature_vector: draw42,
  l05_43_curse_of_exponential_params: draw43,
  l05_44_chain_rule_and_nb_assumption: draw44,
  l05_45_conditional_vs_marginal_indep: draw45,
  l05_46_nb_parameters_linear_savings: draw46,
  l05_47_nb_joint_mle_counting: draw47,
  l05_48_nb_prediction_and_speed: draw48,
  l05_49_discretizing_continuous_features: draw49,
  l05_50_unseen_word_crash_question: draw50,
};

export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
