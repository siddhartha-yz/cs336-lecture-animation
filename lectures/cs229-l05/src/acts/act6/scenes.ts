// Stanford CS229 Lecture 5 (cs229-l05) — Act 6 (Scenes 51–60)
// Laplace Smoothing, Bernoulli vs. Multinomial Event Models, Generative Panorama & SVM Bridge.
// 100% True 3Blue1Brown v4 Pure-English Standard (VISUAL_CONSTITUTION_v4.md compliant):
// Zero CJK on canvas, zero bottom banners, zero idle camera/sine jitter, 300gsm archival cotton-paper plate on #52.
import {
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  drawSurfaces3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  crossfade,
  drawBracket,
  drawGlowDot,
  drawRing,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  MINI_SPAM_DOCS,
  MULT_EMAIL_TOKENS,
  NEURIPS_CHAIN,
  SIMPLEX_COLORS,
  SIMPLEX_COUNTS,
  SIMPLEX_K,
  SIMPLEX_M,
  SPAM_FIVE_BUYS,
  SVM_NEG_PTS,
  SVM_POS_PTS,
  VOCAB_SLOTS,
  drawPillars3D,
  gauss2D,
  lerpPt,
  sigmoidCliff,
  simplexProbs,
  type Pillar3D,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Scene 51: l05_51_zero_over_zero_collapse (2845f) — 3D Stage #4
// Dual-track 3D Naive Bayes probability chain crashing into the #35,000 Zero Wall -> 0 / 0
// ---------------------------------------------------------------------------
function s51_zero_over_zero_collapse(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const prodT = on(b, 'prod', 44);
  const cluesT = on(b, 'clues', 52);
  const zeroWallT = on(b, 'zeroFactor', 48);
  const posCrashT = on(b, 'posZero', 52);
  const negCrashT = on(b, 'focus', 52);
  const [eq1Out, eq2In] = phaseSwap(on(b, 'bayesCrash', 62));
  const zeroGlowT = on(b, 'zeroOverZero', 44);

  // Top unified LaTeX equation (strictly mutually exclusive phaseSwap)
  if (eq1Out > 0.01 && prodT > 0) {
    g.tex(`p(x \\mid y) = \\prod_{j=1}^{50000} p(x_j \\mid y) = \\cdots \\cdot \\textcolor{${P.cyan}}{p(x_{14210} \\mid y)} \\cdot \\textcolor{${P.coral}}{p(x_{35000} \\mid y)} \\cdots`,
      960,
      108,
      36,
      'formula',
      {a: eq1Out * clamp(prodT * 1.4), write: prodT, glow: zeroWallT * 4},
    );
  }
  if (eq2In > 0.01) {
    const w2 = on(b, 'bayesCrash', 48, 34);
    g.tex(`p(y=1 \\mid x) = \\frac{\\textcolor{${P.coral}}{0} \\cdot p(y=1)}{\\textcolor{${P.coral}}{0} \\cdot p(y=1) + \\textcolor{${P.coral}}{0} \\cdot p(y=0)} = \\frac{\\textcolor{${P.coral}}{0}}{\\textcolor{${P.coral}}{0 + 0}} = \\textcolor{${P.coral}}{\\frac{0}{0}}`,
      960,
      112,
      38,
      'formula',
      {a: eq2In, write: w2, glow: 6 + zeroGlowT * 10},
    );
  }

  // Deterministic ease-to-rest 3D perspective camera (zero idle oscillation; settles before stableFrames)
  const yaw = mix(-0.40, -0.32, ease((b.frame - 220) / 560));
  const cam = makeCam3D({
    yaw,
    pitch: 0.43,
    dist: 6.2,
    cx: 956,
    cy: 525,
    scale: 1050,
    target: [0, 0, 0.34],
  });

  drawGrid3D(g, cam, {
    xRange: [-2.85, 2.85],
    yRange: [-1.35, 1.35],
    z: 0,
    stepX: 0.95,
    stepY: 0.675,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.24 * intro,
    borderAlpha: 0.68 * intro,
    main: true,
  });

  // Track formula labels anchored cleanly at left edge of 3D stage
  const spamLbl = cam.project([-3.12, 0.72, 0.14]);
  const hamLbl = cam.project([-3.12, -0.72, 0.14]);
  if (spamLbl.visible) {
    g.tex('y = 1', Math.max(96, spamLbl.x - 14), spamLbl.y - 6, 28, 'formula', {
      color: P.cyan,
      a: intro * 0.94,
      align: 'right',
    });
  }
  if (hamLbl.visible) {
    g.tex('y = 0', Math.max(96, hamLbl.x - 14), hamLbl.y + 4, 28, 'formula', {
      color: P.lightCyan,
      a: intro * 0.94,
      align: 'right',
    });
  }

  // 3D probability pillars along both likelihood tracks
  const pillars: Pillar3D[] = [];
  const xs = NEURIPS_CHAIN.map((_, i) => mix(-2.25, 2.25, i / (NEURIPS_CHAIN.length - 1)));
  const neuripsIdx = 4; // #35,000 "neurips"
  const xWall = xs[neuripsIdx];

  for (let i = 0; i < NEURIPS_CHAIN.length; i++) {
    const cw = NEURIPS_CHAIN[i];
    const x = xs[i];
    const afterWall = i > neuripsIdx;
    const grow = onAt(b, 48 + i * 28, 42);

    const spamDim = afterWall ? mix(1, 0.22, posCrashT) : mix(1, 0.58, posCrashT * 0.48);
    if (!cw.unseen) {
      pillars.push({
        cx: x,
        cy: 0.72,
        w: 0.44,
        d: 0.42,
        z0: 0,
        z1: cw.pSpam * 1.52 * grow * (afterWall ? mix(1, 0.12, posCrashT) : 1),
        fillTop: P.lightCyan,
        fillFront: P.cyan,
        fillSide: P.blue,
        line: P.white,
        a: intro * spamDim * 0.94,
        main: true,
      });
    }

    const hamDim = afterWall ? mix(1, 0.22, negCrashT) : mix(1, 0.58, negCrashT * 0.48);
    if (!cw.unseen) {
      pillars.push({
        cx: x,
        cy: -0.72,
        w: 0.44,
        d: 0.42,
        z0: 0,
        z1: cw.pHam * 1.52 * grow * (afterWall ? mix(1, 0.12, negCrashT) : 1),
        fillTop: P.cyan,
        fillFront: P.blue,
        fillSide: P.purple,
        line: P.lightCyan,
        a: intro * hamDim * 0.94,
        main: true,
      });
    }
  }
  drawPillars3D(g, cam, pillars);

  // Translucent glowing coral Zero Wall at x = xWall (#35,000 "neurips")
  if (zeroWallT > 0.01) {
    drawSurface3D(
      g,
      cam,
      (u, v) => [xWall, u, v],
      [-1.32, 1.32],
      [0, 1.58 * zeroWallT],
      {
        nu: 12,
        nv: 10,
        color: P.coral,
        color2: P.orange,
        wireColor: P.coral,
        wireSt: 0.85,
        a: 0.44 * zeroWallT,
        shadeStrength: 0.25,
        main: true,
      },
    );

    for (const ty of [0.72, -0.72]) {
      const p0 = cam.project([xWall, ty, 0.02]);
      if (p0.visible) {
        drawRing(g, p0.x, p0.y, 15 * zeroWallT, P.coral, {
          st: 3.0,
          a: zeroWallT,
          glow: 12,
        });
      }
    }
  }

  // Deterministic product signal racing rightward and flatlining into z = 0 past the Zero Wall
  const racePos = mix(-2.75, 2.72, ease((b.frame - 420) / 560));
  const drawSignalTrack = (y3: number, col: string, crashT: number) => {
    const pts: Vec3[] = [];
    const steps = 44;
    for (let s = 0; s <= steps; s++) {
      const xv = mix(-2.75, racePos, s / steps);
      const pastWall = xv >= xWall;
      let zv = 0.64 + 0.14 * Math.sin(xv * 2.3);
      if (pastWall) {
        const drop = clamp((xv - xWall) / 0.26);
        zv = mix(zv, 0.02, clamp(drop * crashT));
      }
      pts.push([xv, y3, zv]);
    }
    const [okA, deadA] = crossfade(crashT);
    if (okA > 0.01 && cluesT > 0) {
      drawCurve3D(g, cam, pts, col, {st: 3.6, a: cluesT * okA * 0.92, glow: 10});
    }
    if (deadA > 0.01) {
      const prePts = pts.filter(p => p[0] <= xWall + 0.02);
      const postPts = pts.filter(p => p[0] >= xWall - 0.02);
      if (prePts.length >= 2) {
        drawCurve3D(g, cam, prePts, col, {st: 3.0, a: deadA * 0.72, glow: 6});
      }
      if (postPts.length >= 2) {
        drawCurve3D(g, cam, postPts, P.coral, {st: 3.8, a: deadA * 0.96, glow: 12});
      }
    }
  };
  drawSignalTrack(0.72, P.cyan, posCrashT);
  drawSignalTrack(-0.72, P.lightCyan, negCrashT);

  // Sparse word labels along front edge of 3D stage
  for (let i = 0; i < NEURIPS_CHAIN.length; i++) {
    const cw = NEURIPS_CHAIN[i];
    const lp = cam.project([xs[i], -1.78, 0]);
    if (!lp.visible) continue;
    const isZero = Boolean(cw.unseen);
    const [normA, alertA] = isZero ? crossfade(zeroWallT) : [1, 0];
    if (normA > 0.01) {
      safeText(g, cw.word, lp.x, Math.min(812, lp.y + 18), 23, 'anchor', {
        color: P.gloss,
        a: intro * normA * 0.9,
      });
    }
    if (alertA > 0.01) {
      safeText(g, '"neurips"', lp.x, Math.min(796, lp.y + 12), 25, 'anchor', {
        color: P.coral,
        a: intro * alertA,
        weight: 700,
      });
      safeText(g, '#35,000', lp.x, Math.min(830, lp.y + 44), 21, 'number', {
        color: P.coral,
        a: intro * alertA * 0.92,
      });
    }
  }

  // Callout directly above the coral Zero Wall
  const wallTop = cam.project([xWall, 0, 1.76]);
  if (wallTop.visible && zeroWallT > 0.01) {
    g.tex('p(x_{35000}=1 \\mid y) = 0', wallTop.x, Math.max(206, wallTop.y - 42), 29, 'formula', {
      color: P.coral,
      a: zeroWallT,
      glow: 6,
    });
  }

  // Sparse geometric label at right output end once collapsed
  const outPt = cam.project([2.95, 0, 0.24]);
  if (outPt.visible && zeroGlowT > 0.01) {
    safeText(g, '0 / 0 Collapse', Math.min(1820, outPt.x + 18), outPt.y - 6, 24, 'anchor', {
      color: P.coral,
      a: zeroGlowT,
      align: 'left',
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 52: l05_52_laplace_smoothing_card (2745f) — 300gsm Archival Cotton-Paper Card #3
// Pure-English museum-grade plate: General k-class (+1/+k) & Binary Naive Bayes (+1/+2)
// ---------------------------------------------------------------------------
function s52_laplace_smoothing_card(g: Stage, b: Clock) {
  const cardIn = onAt(b, 0, 40);
  const titleT = on(b, 'titleIn', 38);
  const genT = on(b, 'general', 40);
  const mleT = on(b, 'mle', 42);
  const lapT = on(b, 'focus', 44);
  const addOneT = on(b, 'addOne', 36);
  const addKT = on(b, 'addK', 36);
  const binT = on(b, 'binary', 40);
  const k2T = on(b, 'k2', 36);
  const nbT = on(b, 'nbFormulas', 48);

  // 300gsm warm archival cotton-paper plate (y = 74..818 <= 860, height 83.6%, spotless y = 890..1080)
  const px = 148;
  const py = 74;
  const pw = 1624;
  const ph = 744;
  g.paper([px, py, pw, ph], cardIn, 5201);

  // Subtle archival watercolor underline under epigraph title + classic double booktabs rule
  const headA = cardIn * mix(0.35, 1, titleT);
  g.watercolor([740, 130, 440, 14], PAPER_INK.goldWash, {
    a: headA * 0.42,
    t: titleT,
    style: 'underline',
    seed: 5202,
  });
  safeText(g, 'Laplace Smoothing', 960, 116, 34, 'anchor', {
    color: PAPER_INK.carbon,
    a: headA,
    weight: 700,
  });
  g.booktabsRule(px + 68, px + pw - 68, 152, PAPER_INK.faintRule, {
    a: cardIn * 0.85,
    t: cardIn,
    double: true,
    seed: 5203,
  });

  // ---- UPPER SECTION: General k-Class Multinomial (+1 / +k) ----
  const sec1A = cardIn * genT;
  if (sec1A > 0.01) {
    safeText(g, 'Laplace (+1 / +k)', px + 76, 192, 24, 'anchor', {
      color: PAPER_INK.prussian,
      a: sec1A,
      align: 'left',
      weight: 700,
    });
    g.tex('z \\in \\{1, 2, \\dots, k\\}', px + pw - 76, 192, 28, 'formula', {
      color: PAPER_INK.sepia,
      a: sec1A,
      align: 'right',
      ink: 'fountain',
    });
  }

  // Left: Unsmoothed MLE (dims smoothly to sepia once Laplace smoothing enters)
  if (mleT > 0.01) {
    const [freshA, dimA] = crossfade(lapT);
    const mleLatex = '\\phi_j = \\frac{\\sum_{i=1}^{m} \\mathbf{1}\\{z^{(i)} = j\\}}{m}';
    if (freshA > 0.01) {
      g.tex(mleLatex, 488, 322, 38, 'formula', {
        color: PAPER_INK.carbon,
        a: mleT * freshA,
        write: mleT,
        ink: 'fountain',
      });
    }
    if (dimA > 0.01) {
      g.tex(mleLatex, 488, 322, 38, 'formula', {
        color: PAPER_INK.sepia,
        a: mleT * dimA * 0.78,
        ink: 'fountain',
      });
    }
    safeText(g, 'Standard MLE', 488, 412, 21, 'gloss', {
      color: PAPER_INK.sepia,
      a: mleT * 0.88,
    });
  }

  // Hand-drawn fountain-pen transformation arrow (+1 / +k)
  if (lapT > 0.01) {
    g.inkBezier([742, 322], [790, 316], [838, 316], [886, 322], PAPER_INK.vermilion, {
      st: 2.8,
      a: lapT * 0.92,
      t: lapT,
      arrow: true,
      seed: 5204,
      wobble: 0.75,
    });
    safeText(g, '+1 / +k', 814, 286, 23, 'number', {
      color: PAPER_INK.vermilion,
      a: lapT,
      weight: 700,
    });
  }

  // Right: Laplace-smoothed general k-class MLE with delicate watercolor wash highlight
  if (lapT > 0.01) {
    g.watercolor([966, 250, 676, 146], PAPER_INK.emeraldWash, {
      a: lapT * 0.16,
      t: lapT,
      style: 'wash',
      seed: 5205,
    });
    g.tex(`\\phi_j = \\frac{\\textcolor{${PAPER_INK.vermilion}}{1} + \\sum_{i=1}^{m} \\mathbf{1}\\{z^{(i)} = j\\}}{\\textcolor{${PAPER_INK.iris}}{k} + m}`,
      1304,
      322,
      44,
      'formula',
      {
        color: PAPER_INK.carbon,
        a: lapT,
        write: lapT,
        ink: 'fountain',
      },
    );

    if (addOneT > 0.01) {
      g.inkBezier([1166, 258], [1144, 240], [1124, 228], [1102, 224], PAPER_INK.vermilion, {
        st: 1.9,
        a: addOneT * 0.9,
        t: addOneT,
        seed: 5206,
        wobble: 0.6,
      });
      g.dot(1166, 258, 4.0, PAPER_INK.vermilion, addOneT);
      safeText(g, '+1 pseudo-count', 1086, 222, 21, 'anchor', {
        color: PAPER_INK.vermilion,
        a: addOneT,
        align: 'right',
        weight: 700,
      });
    }
    if (addKT > 0.01) {
      g.inkBezier([1302, 384], [1318, 404], [1334, 414], [1356, 418], PAPER_INK.iris, {
        st: 1.9,
        a: addKT * 0.9,
        t: addKT,
        seed: 5207,
        wobble: 0.6,
      });
      g.dot(1302, 384, 4.0, PAPER_INK.iris, addKT);
      safeText(g, '+k outcomes', 1370, 418, 21, 'anchor', {
        color: PAPER_INK.iris,
        a: addKT,
        align: 'left',
        weight: 700,
      });
    }
  }

  // Mid-page archival booktabs rule
  g.booktabsRule(px + 68, px + pw - 68, 466, PAPER_INK.faintRule, {
    a: cardIn * mix(0.28, 0.78, binT),
    t: clamp(cardIn * 0.6 + binT * 0.4),
    double: false,
    seed: 5208,
  });

  // ---- LOWER SECTION: Binary Naive Bayes (k = 2, +1 / +2) ----
  const sec2A = cardIn * binT;
  if (sec2A > 0.01) {
    safeText(g, 'Binary (+1 / +2)', px + 76, 508, 24, 'anchor', {
      color: PAPER_INK.emerald,
      a: sec2A,
      align: 'left',
      weight: 700,
    });
    g.tex(`k = \\textcolor{${PAPER_INK.iris}}{2} \\quad (x_j \\in \\{0, 1\\})`, px + pw - 76, 508, 28, 'formula', {
      color: PAPER_INK.carbon,
      a: sec2A * mix(0.45, 1, k2T),
      align: 'right',
      ink: 'fountain',
    });
  }

  // Side-by-side binary Naive Bayes smoothed estimators
  if (nbT > 0.01) {
    // Left: Spam (y = 1)
    g.watercolor([474, 548, 176, 32], PAPER_INK.prussianWash, {
      a: nbT * 0.2,
      t: nbT,
      style: 'wash',
      seed: 5209,
    });
    safeText(g, 'Spam (y = 1)', 562, 562, 22, 'anchor', {
      color: PAPER_INK.prussian,
      a: nbT,
      weight: 700,
    });
    g.tex(`\\phi_{j \\mid y=1} = \\frac{\\textcolor{${PAPER_INK.vermilion}}{1} + \\sum_{i=1}^{m} \\mathbf{1}\\{x_j^{(i)}=1 \\wedge y^{(i)}=1\\}}{\\textcolor{${PAPER_INK.iris}}{2} + \\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)}=1\\}}`,
      562,
      664,
      32,
      'formula',
      {
        color: PAPER_INK.carbon,
        a: nbT,
        write: nbT,
        ink: 'fountain',
      },
    );

    // Fountain-pen vertical divider
    g.inkLine([960, 550, 960, 756], PAPER_INK.faintRule, {
      st: 1.4,
      a: nbT * 0.68,
      t: nbT,
      seed: 5210,
      wobble: 0.45,
    });

    // Right: Non-Spam (y = 0)
    g.watercolor([1252, 548, 212, 32], PAPER_INK.emeraldWash, {
      a: nbT * 0.2,
      t: nbT,
      style: 'wash',
      seed: 5211,
    });
    safeText(g, 'Non-Spam (y = 0)', 1358, 562, 22, 'anchor', {
      color: PAPER_INK.emerald,
      a: nbT,
      weight: 700,
    });
    g.tex(`\\phi_{j \\mid y=0} = \\frac{\\textcolor{${PAPER_INK.vermilion}}{1} + \\sum_{i=1}^{m} \\mathbf{1}\\{x_j^{(i)}=1 \\wedge y^{(i)}=0\\}}{\\textcolor{${PAPER_INK.iris}}{2} + \\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)}=0\\}}`,
      1358,
      664,
      32,
      'formula',
      {
        color: PAPER_INK.carbon,
        a: nbT,
        write: nbT,
        ink: 'fountain',
      },
    );
  }

  // Bottom-right scholarly archival signature
  safeText(g, 'Ma & Ng, CS229 Notes §4.2.1, pp. 46–47', px + pw - 48, 792, 19, 'source', {
    color: PAPER_INK.sepia,
    a: cardIn * 0.9,
    align: 'right',
  });
}

// ---------------------------------------------------------------------------
// Scene 53: l05_53_laplace_properties_and_simplex (2494f) — 3D Stage #4
// 3D probability pillar array lifted by luminous emerald floor + live Sum = 1.00 Simplex gauge
// ---------------------------------------------------------------------------
function s53_laplace_properties_and_simplex(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const liftT = on(b, 'twoRules', 84);
  const rule1W = on(b, 'rule1', 48);
  const sumHitT = on(b, 'focus', 44);
  const [eq1Out, eq2In] = phaseSwap(on(b, 'rule2', 56));
  const [eq2Out, eq3In] = phaseSwap(on(b, 'prior', 56));

  // Top unified formula with clean 3-phase mutually exclusive handoff
  const eq1A = eq1Out * clamp(rule1W * 1.4);
  if (eq1A > 0.01 && rule1W > 0) {
    g.tex(`\\sum_{j=1}^{k} \\phi_j = \\frac{\\textcolor{${P.green}}{k} + \\textcolor{${P.cyan}}{m}}{\\textcolor{${P.purple}}{k} + \\textcolor{${P.cyan}}{m}} = \\textcolor{${P.gold}}{1.00}`,
      960,
      106,
      44,
      'formula',
      {a: eq1A, write: rule1W, glow: sumHitT * 10},
    );
  }
  const eq2A = eq2In * eq2Out;
  if (eq2A > 0.01) {
    const w2 = on(b, 'rule2', 46, 32);
    g.tex(`\\forall j \\in \\{1, \\dots, k\\}, \\quad \\phi_j = \\frac{\\textcolor{${P.green}}{1} + c_j}{\\textcolor{${P.purple}}{k} + m} \\ge \\frac{1}{k + m} \\; \\textcolor{${P.green}}{> 0}`,
      960,
      106,
      38,
      'formula',
      {a: eq2A, write: w2, glow: 8},
    );
  }
  if (eq3In > 0.01) {
    const w3 = on(b, 'prior', 46, 32);
    g.tex(`\\phi_y = \\frac{\\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)}=1\\}}{m} \\approx \\frac{1 + \\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)}=1\\}}{2 + m}`,
      960,
      106,
      36,
      'formula',
      {a: eq3In, write: w3, glow: 5},
    );
  }

  // Deterministic ease-to-rest 3D camera (settles completely before stableFrames)
  const yaw = mix(-0.42, -0.34, liftT);
  const cam = makeCam3D({
    yaw,
    pitch: 0.44,
    dist: 6.1,
    cx: 690,
    cy: 545,
    scale: 960,
    target: [0, 0, 0.52],
  });

  drawGrid3D(g, cam, {
    xRange: [-2.6, 2.6],
    yRange: [-0.95, 0.95],
    z: 0,
    stepX: 0.866,
    stepY: 0.475,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.26 * intro,
    borderAlpha: 0.68 * intro,
    main: true,
  });

  const probs = simplexProbs(liftT);
  const denom = SIMPLEX_M + liftT * SIMPLEX_K;
  const floorZ = (liftT / denom) * 3.65;

  // Translucent emerald Laplace floor sheet lifting every category strictly above zero
  if (liftT > 0.01) {
    drawSurface3D(
      g,
      cam,
      (u, v) => [u, v, floorZ],
      [-2.52, 2.52],
      [-0.86, 0.86],
      {
        nu: 14,
        nv: 6,
        color: P.green,
        color2: P.lightCyan,
        wireColor: P.green,
        wireSt: 0.75,
        a: 0.30 * liftT,
        shadeStrength: 0.22,
        main: false,
      },
    );
  }

  // 3D stacked pillars: emerald Laplace +1 floor + cyan empirical block
  const pillars: Pillar3D[] = [];
  for (let j = 0; j < SIMPLEX_K; j++) {
    const x = mix(-2.05, 2.05, j / (SIMPLEX_K - 1));
    const empH = (SIMPLEX_COUNTS[j] / denom) * 3.65;
    const isZeroBin = SIMPLEX_COUNTS[j] === 0;

    if (floorZ > 0.01) {
      pillars.push({
        cx: x,
        cy: 0,
        w: 0.50,
        d: 0.56,
        z0: 0,
        z1: floorZ,
        fillTop: P.green,
        fillFront: P.green,
        fillSide: P.blue,
        line: P.white,
        a: intro * clamp(liftT * 1.4) * (isZeroBin ? 1.0 : 0.92),
        glow: isZeroBin ? 10 * eq2In : 0,
        main: true,
      });
    }
    if (empH > 0.01) {
      pillars.push({
        cx: x,
        cy: 0,
        w: 0.50,
        d: 0.56,
        z0: floorZ,
        z1: floorZ + empH,
        fillTop: P.lightCyan,
        fillFront: P.cyan,
        fillSide: P.blue,
        line: P.white,
        a: intro * 0.94,
        main: true,
      });
    }
  }
  drawPillars3D(g, cam, pillars);

  // Pillar category labels & live probability readouts
  for (let j = 0; j < SIMPLEX_K; j++) {
    const x = mix(-2.05, 2.05, j / (SIMPLEX_K - 1));
    const totalZ = probs[j] * 3.65;
    const topP = cam.project([x, 0, totalZ + 0.16]);
    const botP = cam.project([x, -1.16, 0]);
    const isZeroBin = SIMPLEX_COUNTS[j] === 0;
    if (topP.visible) {
      const [zColOut, zColIn] = isZeroBin ? crossfade(liftT) : [0, 1];
      const txt = probs[j].toFixed(2);
      if (isZeroBin && zColOut > 0.01) {
        safeText(g, txt, topP.x, topP.y - 16, 22, 'number', {color: P.coral, a: intro * zColOut});
      }
      if (zColIn > 0.01) {
        safeText(g, txt, topP.x, topP.y - 16, 22, 'number', {
          color: isZeroBin ? P.green : P.white,
          a: intro * zColIn,
          weight: isZeroBin ? 700 : 400,
        });
      }
    }
    if (botP.visible) {
      g.tex(`z=${j + 1}`, botP.x, Math.min(804, botP.y + 10), 23, 'formula', {
        color: P.gloss,
        a: intro * 0.92,
      });
    }
  }

  // Sparse label anchored beside the lifted green floor
  const floorEdge = cam.project([-2.68, -0.5, floorZ + 0.05]);
  if (floorEdge.visible && liftT > 0.25) {
    g.tex(`+1 \\text{ floor}`, Math.max(120, floorEdge.x - 16), floorEdge.y, 24, 'formula', {
      color: P.green,
      a: ease((liftT - 0.25) / 0.75),
      align: 'right',
      glow: 6 * eq2In,
    });
  }

  // Right Side: Live Simplex Conservation Column pinned to Sum = 1.00
  const bx = 1488;
  const bw = 136;
  const byBot = 772;
  const byTop = 272;
  const bh = byBot - byTop;

  g.line([bx - 36, byTop, bx + bw + 34, byTop], P.gold, 2.4, intro * 0.95, false, true, false, sumHitT * 10);
  g.line([bx - 36, byBot, bx + bw + 34, byBot], P.axis, 1.8, intro * 0.85, false, true);
  safeText(g, '1.00', bx + bw + 50, byTop, 26, 'number', {
    color: P.gold,
    a: intro,
    align: 'left',
    weight: 700,
  });
  safeText(g, '0.00', bx + bw + 50, byBot, 22, 'number', {color: P.gloss, a: intro * 0.82, align: 'left'});

  let accY = byBot;
  for (let j = 0; j < SIMPLEX_K; j++) {
    const segH = probs[j] * bh;
    if (segH > 1.5) {
      const col = SIMPLEX_COLORS[j];
      const nextCol = j % 2 === 0 ? P.blue : P.cyan;
      g.gradRect([bx, accY - segH, bw, segH - 1.5], col, nextCol, {
        dir: 'x',
        line: P.white,
        st: 1.0,
        a: intro * 0.92,
        main: true,
      });
      if (segH >= 28) {
        g.tex(`\\phi_${j + 1}`, bx + bw * 0.5, accY - segH * 0.5, 22, 'formula', {
          color: P.bg,
          a: intro * 0.94,
        });
      }
    }
    accY -= segH;
  }

  g.tex('\\sum_{j=1}^{k} \\phi_j = 1.00', bx + bw * 0.5, byTop - 38, 26, 'formula', {
    color: P.gold,
    a: intro,
    glow: sumHitT * 8,
  });

  // Sparse label under column only when class prior note enters
  if (eq3In > 0.01) {
    safeText(g, 'Safe Prior', bx + bw * 0.5, byBot + 42, 22, 'anchor', {
      color: P.lightCyan,
      a: eq3In * 0.95,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 54: l05_54_neurips_rescued_walkthrough (2541f) — 3D Stage #4 Climax
// Zero Wall Dissolves, Laplace Floor Lifts #35,000, Posterior Restored
// ---------------------------------------------------------------------------
function s54_neurips_rescued_walkthrough(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const floorT = on(b, 'floorLift', 64);
  const spamEqT = on(b, 'focus', 40);
  const hamEqT = on(b, 'nonSpamProb', 40);
  const [eq1Out, eq2In] = phaseSwap(on(b, 'wallVanish', 56));
  const wallGoneT = on(b, 'wallVanish', 56);
  const restoredT = on(b, 'restored', 44);

  // Top unified formula (phaseSwap between lifted +1/+2 estimates and restored Bayes posterior)
  const w1 = on(b, 'floorLift', 46);
  if (eq1Out > 0.01 && w1 > 0) {
    g.tex(`\\phi_{35000 \\mid y=1} = \\frac{\\textcolor{${P.green}}{1}}{\\textcolor{${P.gold}}{2} + m_1} > 0 \\qquad \\phi_{35000 \\mid y=0} = \\frac{\\textcolor{${P.green}}{1}}{\\textcolor{${P.gold}}{2} + m_0} > 0`,
      960,
      106,
      36,
      'formula',
      {a: eq1Out * clamp(w1 * 1.4), write: w1, glow: 4 + (spamEqT + hamEqT) * 3},
    );
  }
  if (eq2In > 0.01) {
    const w2 = on(b, 'wallVanish', 46, 32);
    g.tex(`p(y=1 \\mid x) = \\frac{\\textcolor{${P.cyan}}{\\prod p(x_j \\mid y=1)p(y=1)}}{\\textcolor{${P.cyan}}{\\prod p(x_j \\mid y=1)p(y=1)} + \\textcolor{${P.green}}{\\prod p(x_j \\mid y=0)p(y=0)}} \\in (0, 1)`,
      960,
      108,
      33,
      'formula',
      {a: eq2In, write: w2, glow: 6 + restoredT * 6},
    );
  }

  // Deterministic ease-to-rest 3D dual-track stage (callback to s51, now rescued)
  const yaw = mix(-0.38, -0.30, floorT);
  const cam = makeCam3D({
    yaw,
    pitch: 0.44,
    dist: 6.3,
    cx: 745,
    cy: 530,
    scale: 960,
    target: [0, 0, 0.35],
  });

  drawGrid3D(g, cam, {
    xRange: [-2.75, 2.75],
    yRange: [-1.32, 1.32],
    z: 0,
    stepX: 0.916,
    stepY: 0.66,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.24 * intro,
    borderAlpha: 0.66 * intro,
    main: true,
  });

  // Rising emerald Laplace floor sheet across entire 3D grid
  const liftZ = 0.28 * floorT;
  if (floorT > 0.01) {
    drawSurface3D(
      g,
      cam,
      (u, v) => [u, v, liftZ],
      [-2.7, 2.7],
      [-1.26, 1.26],
      {
        nu: 14,
        nv: 8,
        color: P.green,
        color2: P.lightCyan,
        wireColor: P.green,
        wireSt: 0.7,
        a: 0.26 * floorT,
        shadeStrength: 0.22,
        main: false,
      },
    );
  }

  const xs = NEURIPS_CHAIN.map((_, i) => mix(-2.15, 2.15, i / (NEURIPS_CHAIN.length - 1)));
  const neuripsIdx = 4;
  const xWall = xs[neuripsIdx];

  const sLbl = cam.project([-3.0, 0.72, 0.16]);
  const hLbl = cam.project([-3.0, -0.72, 0.16]);
  if (sLbl.visible) {
    g.tex('y=1', Math.max(84, sLbl.x - 10), sLbl.y - 4, 25, 'formula', {color: P.cyan, a: intro * 0.94, align: 'right'});
  }
  if (hLbl.visible) {
    g.tex('y=0', Math.max(84, hLbl.x - 10), hLbl.y + 4, 25, 'formula', {color: P.green, a: intro * 0.94, align: 'right'});
  }

  // 3D Pillars: #35,000 "neurips" rises smoothly into luminous emerald pedestals
  const pillars: Pillar3D[] = [];
  for (let i = 0; i < NEURIPS_CHAIN.length; i++) {
    const cw = NEURIPS_CHAIN[i];
    const x = xs[i];
    const isNeurips = Boolean(cw.unseen);

    const sTop = isNeurips ? liftZ + 0.08 * floorT : liftZ + cw.pSpam * 1.30;
    if (sTop > 0.02) {
      pillars.push({
        cx: x,
        cy: 0.72,
        w: 0.42,
        d: 0.40,
        z0: isNeurips ? 0 : liftZ,
        z1: sTop,
        fillTop: isNeurips ? P.green : P.lightCyan,
        fillFront: isNeurips ? P.green : P.cyan,
        fillSide: P.blue,
        line: P.white,
        a: intro * 0.94,
        glow: isNeurips ? 12 * floorT : 0,
        main: true,
      });
    }
    if (!isNeurips && liftZ > 0.01) {
      pillars.push({
        cx: x,
        cy: 0.72,
        w: 0.42,
        d: 0.40,
        z0: 0,
        z1: liftZ,
        fillTop: P.green,
        fillFront: P.green,
        fillSide: P.blue,
        a: intro * floorT * 0.85,
        main: false,
      });
    }

    const hTop = isNeurips ? liftZ + 0.10 * floorT : liftZ + cw.pHam * 1.34;
    if (hTop > 0.02) {
      pillars.push({
        cx: x,
        cy: -0.72,
        w: 0.42,
        d: 0.40,
        z0: isNeurips ? 0 : liftZ,
        z1: hTop,
        fillTop: isNeurips ? P.green : P.cyan,
        fillFront: isNeurips ? P.green : P.blue,
        fillSide: P.purple,
        line: P.lightCyan,
        a: intro * 0.94,
        glow: isNeurips ? 12 * floorT : 0,
        main: true,
      });
    }
    if (!isNeurips && liftZ > 0.01) {
      pillars.push({
        cx: x,
        cy: -0.72,
        w: 0.42,
        d: 0.40,
        z0: 0,
        z1: liftZ,
        fillTop: P.green,
        fillFront: P.green,
        fillSide: P.blue,
        a: intro * floorT * 0.85,
        main: false,
      });
    }
  }
  drawPillars3D(g, cam, pillars);

  // Coral Zero Wall dissolving smoothly away
  const wallAlpha = intro * (1 - clamp(floorT * 0.55 + wallGoneT * 0.45));
  if (wallAlpha > 0.02) {
    drawSurface3D(
      g,
      cam,
      (u, v) => [xWall, u, v],
      [-1.25, 1.25],
      [0, 1.50 * wallAlpha],
      {
        nu: 10,
        nv: 8,
        color: P.coral,
        wireColor: P.coral,
        wireSt: 0.8,
        a: 0.40 * wallAlpha,
        shadeStrength: 0.25,
        main: false,
      },
    );
  }

  // Deterministic evidence trajectories sailing cleanly over lifted #35,000 + one-shot golden pulse
  const flowProg = clamp(mix(0.68, 1.0, wallGoneT));
  const pulseT = on(b, 'wallVanish', 150, 12); // one-shot traversal 1974..2124, settles cleanly to 1
  const drawRescuedCurve = (y3: number, col: string) => {
    const pts: Vec3[] = [];
    const steps = 42;
    const xEnd = mix(-2.65, 2.70, flowProg);
    for (let s = 0; s <= steps; s++) {
      const xv = mix(-2.65, xEnd, s / steps);
      const dip = Math.exp(-Math.pow((xv - xWall) / 0.36, 2));
      const baseZ = 0.68 + 0.14 * Math.sin(xv * 2.2);
      const zv = mix(baseZ, liftZ + 0.14, dip * mix(0.95, 0.45, floorT));
      pts.push([xv, y3, zv]);
    }
    drawCurve3D(g, cam, pts, col, {st: 3.4, a: intro * (0.45 + 0.52 * floorT), glow: 10});
    if (pulseT > 0.01 && pulseT < 0.99) {
      const px3 = mix(-2.6, 2.65, pulseT);
      const dip = Math.exp(-Math.pow((px3 - xWall) / 0.36, 2));
      const pz3 = mix(0.68 + 0.14 * Math.sin(px3 * 2.2), liftZ + 0.14, dip * 0.45);
      const pr = cam.project([px3, y3, pz3]);
      if (pr.visible) {
        drawGlowDot(g, pr.x, pr.y, 7.5, P.gold, {a: Math.sin(pulseT * Math.PI), glow: 14});
      }
    }
  };
  drawRescuedCurve(0.72, P.cyan);
  drawRescuedCurve(-0.72, P.green);

  // Word labels along front edge
  for (let i = 0; i < NEURIPS_CHAIN.length; i++) {
    const cw = NEURIPS_CHAIN[i];
    const lp = cam.project([xs[i], -1.78, 0]);
    if (!lp.visible) continue;
    const isNeurips = Boolean(cw.unseen);
    if (isNeurips) {
      const [cOut, gIn] = crossfade(floorT);
      if (cOut > 0.01) {
        safeText(g, '"neurips"', lp.x, Math.min(792, lp.y + 14), 24, 'anchor', {color: P.coral, a: intro * cOut, weight: 700});
      }
      if (gIn > 0.01) {
        safeText(g, '"neurips"', lp.x, Math.min(792, lp.y + 14), 24, 'anchor', {color: P.green, a: intro * gIn, weight: 700});
        safeText(g, '#35,000 (+1/+2)', lp.x, Math.min(828, lp.y + 46), 20, 'number', {color: P.green, a: intro * gIn * 0.94});
      }
    } else {
      safeText(g, cw.word, lp.x, Math.min(792, lp.y + 14), 22, 'anchor', {color: P.gloss, a: intro * 0.9});
    }
  }

  // Sparse label above lifted emerald pedestal
  const floorCall = cam.project([xWall, 0.72, liftZ + 0.72]);
  if (floorCall.visible && floorT > 0.3 && wallGoneT < 0.99) {
    safeText(g, 'Floor Lifted', floorCall.x, Math.max(210, floorCall.y - 44), 22, 'anchor', {
      color: P.green,
      a: ease((floorT - 0.3) / 0.7) * (1 - wallGoneT * 0.45),
      weight: 700,
    });
  }

  // Right Side: Restored Posterior Gauge
  const gx = 1438;
  const gw = 340;
  const gBaseY = 736;
  const gMaxH = 400;
  const gaugeA = intro * clamp(0.28 + 0.72 * floorT);

  g.line([gx, gBaseY, gx + gw, gBaseY], P.axis, 2, gaugeA, false, true);
  g.line([gx, gBaseY - gMaxH, gx + gw, gBaseY - gMaxH], P.axis, 1.2, gaugeA * 0.45, false, false, true);
  safeText(g, 'Posterior', gx + gw * 0.5, gBaseY - gMaxH - 38, 25, 'anchor', {
    color: P.white,
    a: gaugeA,
    weight: 700,
  });

  const risePosterior = ease(wallGoneT * 0.82 + restoredT * 0.18);
  const spamH = gMaxH * mix(0.0, 0.14, risePosterior);
  const hamH = gMaxH * mix(0.0, 0.86, risePosterior);
  const barW = 94;
  const xSpamBar = gx + 48;
  const xHamBar = gx + 198;

  if (spamH > 2) {
    g.gradRect([xSpamBar, gBaseY - spamH, barW, spamH], P.cyan, P.blue, {
      dir: 'y',
      line: P.lightCyan,
      st: 1.4,
      a: gaugeA,
      main: true,
    });
  }
  if (hamH > 2) {
    g.gradRect([xHamBar, gBaseY - hamH, barW, hamH], P.green, P.lightCyan, {
      dir: 'y',
      line: P.white,
      st: 1.6,
      a: gaugeA,
      glow: 10 * risePosterior,
      main: true,
    });
  }

  g.tex('p(y=1 \\mid x)', xSpamBar + barW * 0.5, gBaseY + 38, 23, 'formula', {color: P.cyan, a: gaugeA});
  g.tex('p(y=0 \\mid x)', xHamBar + barW * 0.5, gBaseY + 38, 23, 'formula', {color: P.green, a: gaugeA});

  const crashWarnA = intro * (1 - clamp(floorT * 1.2));
  if (crashWarnA > 0.01) {
    g.tex('\\frac{0}{0}', gx + gw * 0.5, gBaseY - gMaxH * 0.5, 48, 'formula', {
      color: P.coral,
      a: crashWarnA,
      glow: 8,
    });
  }
  if (wallGoneT > 0.15) {
    safeText(g, 'Non-Spam', xHamBar + barW * 0.5, gBaseY - hamH - 30, 22, 'anchor', {
      color: P.green,
      a: ease((wallGoneT - 0.15) / 0.85),
      weight: 700,
    });
  }
  if (restoredT > 0.01) {
    safeText(g, 'Posterior Restored', gx + gw * 0.5, gBaseY + 86, 22, 'anchor', {
      color: P.gold,
      a: restoredT,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 55: l05_55_bernoulli_event_model_review (2237f)
// Multivariate Bernoulli generative coin-flip vocabulary sweep + 5x "buy" crushed to single 1
// ---------------------------------------------------------------------------
function s55_bernoulli_event_model_review(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const priorT = on(b, 'priorCoin', 44);
  const sweepProg = ease((b.frame - 1002) / 358); // smooth sweep across 1002..1360, settled before stableFrames[0]=1440
  const [topAncOut, topEqIn] = phaseSwap(on(b, 'jointFormula', 56));
  const blindT = on(b, 'blindspot', 46);
  const fiveT = on(b, 'repeatFive', 46);

  // Top zone: sparse pure-English model label cleanly swaps into unified joint formula
  if (topAncOut > 0.01) {
    safeText(g, 'Bernoulli Event Model', 960, 104, 34, 'anchor', {
      color: P.cyan,
      a: intro * topAncOut,
      weight: 700,
    });
  }
  if (topEqIn > 0.01) {
    const wEq = on(b, 'jointFormula', 44, 32);
    g.tex(`p(x, y) = \\textcolor{${P.gold}}{p(y)} \\prod_{j=1}^{\\textcolor{${P.purple}}{|V|}} \\textcolor{${P.cyan}}{p(x_j \\mid y)} \\qquad x_j \\in \\{0, 1\\}`,
      960,
      106,
      40,
      'formula',
      {a: topEqIn, write: wEq, glow: 5},
    );
  }

  // ---- UPPER-MIDDLE TIER: Generative Vocabulary Sweep (y = 225..470) ----
  const coinX = 230;
  const coinY = 336;
  drawRing(g, coinX, coinY, 66, P.gold, {st: 3.4, a: intro * (0.35 + 0.65 * priorT), glow: 12 * priorT, main: true});
  g.dot(coinX, coinY, 56, P.gold, intro * 0.14 * priorT);
  g.tex('p(y)', coinX, coinY - 4, 34, 'formula', {color: P.gold, a: intro * (0.45 + 0.55 * priorT)});
  safeText(g, 'Spam (y = 1)', coinX, coinY + 94, 21, 'anchor', {color: P.gold, a: intro * priorT * 0.92});

  g.bezier([coinX + 76, coinY], [356, coinY], [382, coinY], [440, coinY], P.gold, {
    st: 2.8,
    a: intro * priorT * 0.85,
    t: priorT,
    arrow: true,
    glow: 6,
  });

  // Horizontal dictionary slots (8 representative words across 1..50,000) + coin bias meters
  const tapeX0 = 466;
  const tapeW = 1324;
  const slotStep = tapeW / VOCAB_SLOTS.length;
  const cellW = slotStep - 16;
  const cellY = 240;
  const cellH = 156;
  const coinBiases = [0.78, 0.04, 0.03, 0.86, 0.12, 0.02, 0.72, 0.03];

  const scanX = mix(tapeX0, tapeX0 + tapeW - 16, sweepProg);
  if (sweepProg > 0.01 && sweepProg < 0.99) {
    g.line([scanX, cellY - 22, scanX, cellY + cellH + 54], P.gold, 2.8, 0.85 * Math.sin(sweepProg * Math.PI), false, false, false, 12);
  }

  for (let i = 0; i < VOCAB_SLOTS.length; i++) {
    const slot = VOCAB_SLOTS[i];
    const sx = tapeX0 + i * slotStep;
    const cx = sx + cellW * 0.5;
    const slotReached = ease((sweepProg * VOCAB_SLOTS.length - i + 0.4) / 0.8);
    const active = slot.bit === 1;

    if (active) {
      g.gradRect([sx, cellY, cellW, cellH], P.cyan, P.blue, {
        dir: 'y',
        line: P.lightCyan,
        st: 1.8,
        a: intro * (0.28 + 0.68 * slotReached),
        glow: slot.highlight ? 12 * blindT : 4 * slotReached,
        main: true,
      });
    } else {
      g.rect([sx, cellY, cellW, cellH], P.axis, 1.5, intro * (0.35 + 0.35 * slotReached), true);
    }

    const barW = cellW - 22;
    const barH = 10;
    g.rect([sx + 11, cellY + cellH - 22, barW, barH], P.axis, 1.0, intro * 0.45);
    g.gradRect([sx + 11, cellY + cellH - 22, barW * coinBiases[i], barH], active ? P.gold : P.blue, P.cyan, {
      dir: 'x',
      st: 0,
      a: intro * (0.45 + 0.5 * slotReached),
      main: false,
    });

    safeText(g, `#${slot.idx}`, cx, cellY - 22, 20, 'number', {color: P.gloss, a: intro * 0.8});
    safeText(g, slot.word, cx, cellY + 44, 22, 'anchor', {
      color: active ? P.white : P.gloss,
      a: intro * (active ? 0.98 : 0.72),
      weight: active ? 700 : 400,
    });
    safeText(g, String(slot.bit), cx, cellY + 96, 36, 'number', {
      color: active ? P.gold : P.axis,
      a: intro * (0.35 + 0.65 * slotReached),
      weight: 700,
    });
  }

  safeText(g, 'Loop Vocabulary', tapeX0 + tapeW * 0.5, cellY + cellH + 36, 23, 'anchor', {
    color: P.gloss,
    a: intro * 0.88,
  });

  // ---- LOWER TIER: 5x "buy" spam email compressed into a single binary 1 ----
  const stripA = intro * (0.42 + 0.58 * blindT);
  const lowA = intro * blindT;
  const stripX0 = 132;
  const tokW = 104;
  const tokGap = 12;
  const stripY = 636;
  const stripH = 82;

  for (let i = 0; i < SPAM_FIVE_BUYS.length; i++) {
    const tk = SPAM_FIVE_BUYS[i];
    const tx = stripX0 + i * (tokW + tokGap);
    if (tk.isBuy) {
      g.gradRect([tx, stripY, tokW, stripH], P.coral, P.orange, {
        dir: 'y',
        line: P.gold,
        st: 1.8,
        a: stripA * (0.55 + 0.45 * fiveT),
        glow: 10 * fiveT,
        main: true,
      });
      safeText(g, tk.word, tx + tokW * 0.5, stripY + stripH * 0.5, 25, 'anchor', {
        color: P.white,
        a: stripA,
        weight: 700,
      });
    } else {
      g.rect([tx, stripY, tokW, stripH], P.axis, 1.3, stripA * 0.65, true);
      safeText(g, tk.word, tx + tokW * 0.5, stripY + stripH * 0.5, 22, 'anchor', {
        color: P.gloss,
        a: stripA * 0.85,
      });
    }
  }

  // Converging coral compression funnel (5 occurrences -> 1 flat bit)
  const fx0 = 964;
  const fx1 = 1142;
  const fyMid = stripY + stripH * 0.5;
  if (lowA > 0.01) {
    g.poly(
      [
        [fx0, stripY - 12],
        [fx1, fyMid - 14],
        [fx1, fyMid + 14],
        [fx0, stripY + stripH + 12],
      ],
      {fill: P.coral, fill2: P.orange, line: P.coral, st: 1.4, a: lowA * 0.38, fillAlpha: 0.72, main: true},
    );
    g.bezier([fx0, fyMid], [fx0 + 70, fyMid], [fx1 - 50, fyMid], [fx1 + 14, fyMid], P.coral, {
      st: 3.0,
      a: lowA,
      t: fiveT,
      arrow: true,
      glow: 8,
    });
  }

  // Right: Single binary bit x_{2087} = 1
  const resX = 1184;
  g.gradRect([resX, stripY - 8, 128, stripH + 16], P.coral, P.magenta, {
    dir: 'y',
    line: P.white,
    st: 1.8,
    a: stripA * 0.92,
    glow: 8 * fiveT,
    main: true,
  });
  safeText(g, '1', resX + 64, fyMid, 44, 'number', {color: P.white, a: stripA, weight: 700});

  if (fiveT > 0.01) {
    g.tex(`5 \\times \\text{"buy"} \\;\\longrightarrow\\; \\textcolor{${P.coral}}{x_{2087} = 1}`,
      resX + 158,
      fyMid,
      32,
      'formula',
      {a: fiveT, align: 'left', write: fiveT},
    );
    safeText(g, 'Ignores Counts', resX + 320, stripY + stripH + 46, 23, 'anchor', {
      color: P.coral,
      a: lowA * fiveT,
      weight: 700,
    });
  } else {
    g.tex('x_{2087} = 1', resX + 158, fyMid, 30, 'formula', {
      color: P.gloss,
      a: intro * 0.72 * (1 - lowA),
      align: 'left',
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 56: l05_56_multinomial_event_model (2722f)
// Variable-length word index sequence (x_1=1, x_2=35000, ..., x_d) drawn from shared |V|-way multinomial
// ---------------------------------------------------------------------------
function s56_multinomial_event_model(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const seqT = on(b, 'seqModel', 44);
  const docLenW = on(b, 'docLen', 46);
  const exT = on(b, 'example', 48);
  const genT = on(b, 'genProcess', 54);
  const [eq1Out, eq2In] = phaseSwap(on(b, 'jointMult', 56));

  // Top unified formula: sequence representation -> joint multinomial product over d
  if (eq1Out > 0.01 && docLenW > 0) {
    g.tex(`x = (x_1, x_2, \\dots, x_{\\textcolor{${P.green}}{d}}), \\qquad x_j \\in \\{1, 2, \\dots, \\textcolor{${P.purple}}{|V|}\\}`,
      960,
      104,
      40,
      'formula',
      {a: eq1Out * clamp(docLenW * 1.4), write: docLenW, glow: 4},
    );
  }
  if (eq2In > 0.01) {
    const w2 = on(b, 'jointMult', 46, 32);
    g.tex(`p(x, y) = \\textcolor{${P.gold}}{p(y)} \\prod_{j=1}^{\\textcolor{${P.green}}{d}} \\textcolor{${P.purple}}{p(x_j \\mid y)}`,
      960,
      104,
      44,
      'formula',
      {a: eq2In, write: w2, glow: 8},
    );
  }

  // ---- UPPER-CENTER: Variable-Length Document Token Sequence (y = 266..406) ----
  const seqX0 = 156;
  const seqW = 1608;
  const nTok = MULT_EMAIL_TOKENS.length;
  const step = seqW / nTok;
  const boxW = step - 26;
  const boxY = 266;
  const boxH = 136;

  drawBracket(g, seqX0 - 24, boxY - 12, boxY + boxH + 12, 'left', {
    color: P.green,
    st: 2.8,
    a: intro * seqT,
    hook: 18,
    glow: 6,
  });
  drawBracket(g, seqX0 + seqW - 2, boxY - 12, boxY + boxH + 12, 'right', {
    color: P.green,
    st: 2.8,
    a: intro * seqT,
    hook: 18,
    glow: 6,
  });

  const tokCenters: number[] = [];
  for (let i = 0; i < nTok; i++) {
    const tk = MULT_EMAIL_TOKENS[i];
    const tx = seqX0 + i * step;
    const cx = tx + boxW * 0.5;
    tokCenters.push(cx);
    const appear = onAt(b, 200 + i * 32, 38);
    const isExFocus = i === 0 || i === 1;
    const isRepeat = i === 3 || i === 4;

    g.gradRect([tx, boxY, boxW, boxH], tk.accent, P.blue, {
      dir: 'y',
      line: isExFocus ? P.gold : P.white,
      st: isExFocus ? 2.2 : 1.4,
      a: intro * appear * (0.72 + 0.25 * (isExFocus ? exT : 1)),
      glow: isExFocus ? 12 * exT : isRepeat ? 8 * genT : 0,
      main: true,
    });

    const posLatex = i === nTok - 1 ? 'x_d' : `x_${tk.pos}`;
    g.tex(posLatex, cx, boxY - 30, 27, 'formula', {color: P.green, a: intro * appear});

    safeText(g, `"${tk.word}"`, cx, boxY + 46, 27, 'anchor', {
      color: P.white,
      a: intro * appear,
      weight: 700,
    });
    safeText(g, `= ${tk.vocabId.toLocaleString('en-US')}`, cx, boxY + 96, 25, 'number', {
      color: P.gold,
      a: intro * appear * (isExFocus ? 0.5 + 0.5 * exT : 0.92),
      weight: 700,
    });
  }

  // Highlight bar above x_4 & x_5 showing repeats preserved
  const repX0 = tokCenters[3] - boxW * 0.44;
  const repX1 = tokCenters[4] + boxW * 0.44;
  if (exT > 0.01) {
    g.line([repX0, boxY - 56, repX1, boxY - 56], P.green, 2.6, exT * 0.95, false, false, false, 8);
    safeText(g, 'Keeps Counts', (repX0 + repX1) * 0.5, boxY - 80, 22, 'anchor', {
      color: P.green,
      a: exT,
      weight: 700,
    });
  }

  // ---- LOWER-CENTER: Shared |V|-Way Multinomial Distribution Spectrum (y = 580..792) ----
  const specX0 = 240;
  const specW = 1440;
  const specBaseY = 788;
  const specMaxH = 160;
  const nBars = 32;
  const specStep = specW / nBars;

  g.line([specX0 - 18, specBaseY, specX0 + specW + 18, specBaseY], P.purple, 2.2, intro * (0.4 + 0.6 * genT), false, true);

  for (let k = 0; k < nBars; k++) {
    const bx = specX0 + k * specStep + 3;
    const bw = specStep - 6;
    const hFrac = 0.22 + 0.72 * Math.pow(Math.sin(((k + 1) * 1.37) % Math.PI), 2) * Math.exp(-k * 0.028);
    const bh = specMaxH * hFrac * (0.35 + 0.65 * genT);
    const isHighlight = k === 0 || k === 7 || k === 21;
    g.gradRect([bx, specBaseY - bh, bw, bh], isHighlight ? P.gold : P.purple, isHighlight ? P.orange : P.magenta, {
      dir: 'y',
      line: isHighlight ? P.white : P.purple,
      st: 1.0,
      a: intro * (0.35 + 0.6 * genT),
      glow: isHighlight ? 10 * genT : 0,
      main: true,
    });
  }

  // Pure math label beneath spectrum
  g.tex('p(x_j \\mid y), \\quad |V| = 50{,}000', 960, 826, 26, 'formula', {
    color: P.purple,
    a: intro * (0.5 + 0.5 * genT),
  });

  // Sampling bezier arcs rising from shared |V|-way multinomial into each token position
  if (genT > 0.01) {
    const srcAnchors = [
      specX0 + 18,
      specX0 + 21 * specStep,
      specX0 + 14 * specStep,
      specX0 + 7 * specStep,
      specX0 + 7 * specStep,
      specX0 + 25 * specStep,
    ];
    for (let i = 0; i < nTok; i++) {
      const sx = srcAnchors[i];
      const tx = tokCenters[i];
      const arcT = ease((genT * 1.35 - i * 0.06) / 0.85);
      g.bezier(
        [sx, specBaseY - specMaxH * 0.68],
        [sx, 530],
        [tx, 505],
        [tx, boxY + boxH + 10],
        MULT_EMAIL_TOKENS[i].accent,
        {st: 2.3, a: arcT * 0.8, t: arcT, arrow: true, glow: 6},
      );
    }
  }
}

// ---------------------------------------------------------------------------
// Scene 57: l05_57_multinomial_mle_and_laplace (2696f)
// Multinomial MLE + Laplace (+1 / +|V|) & Bernoulli (+2) vs Multinomial (+|V|)
// ---------------------------------------------------------------------------
function s57_multinomial_mle_and_laplace(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const paramW = on(b, 'params', 44);
  const [eq1Out, eq2In] = phaseSwap(on(b, 'focus', 56));
  const numerT = on(b, 'numer', 44);
  const denomT = on(b, 'denom', 44);
  const diffT = on(b, 'keyDiff', 52);

  // ---- TOP HERO FORMULA ZONE (y = 85..325) ----
  if (eq1Out > 0.01 && paramW > 0) {
    g.tex('\\phi_{k \\mid y=1} = p(x_j = k \\mid y = 1), \\qquad \\phi_{k \\mid y=0} = p(x_j = k \\mid y = 0)',
      960,
      192,
      38,
      'formula',
      {a: eq1Out * clamp(paramW * 1.4), write: paramW, glow: 4},
    );
  }
  if (eq2In > 0.01) {
    const w2 = on(b, 'focus', 48, 32);
    g.tex(`\\phi_{k \\mid y=1} = \\frac{\\textcolor{${P.green}}{1} + \\sum_{i=1}^{m} \\sum_{j=1}^{d_i} \\mathbf{1}\\{x_j^{(i)} = k \\wedge y^{(i)} = 1\\}}{\\textcolor{${P.purple}}{|V|} + \\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)} = 1\\}\\, d_i}`,
      960,
      194,
      44,
      'formula',
      {a: eq2In, write: w2, glow: 5 + denomT * 4},
    );

    if (numerT > 0.01) {
      safeText(g, 'Token Counts (+1)', 1055, 92, 22, 'anchor', {
        color: P.green,
        a: eq2In * numerT,
        weight: 700,
      });
    }
    if (denomT > 0.01) {
      safeText(g, 'Total Length (+|V|)', 1055, 304, 22, 'anchor', {
        color: P.purple,
        a: eq2In * denomT,
        weight: 700,
      });
    }
  }

  g.line([200, 350, 1720, 350], P.axis, 1.4, intro * 0.45, false, true);
  if (eq2In > 0.01) {
    g.bezier([494, 200], [420, 248], [464, 330], [520, 386], P.green, {
      st: 2.2,
      a: eq2In * (0.35 + 0.6 * numerT),
      t: clamp(0.45 + 0.55 * numerT),
      arrow: true,
      glow: 6 * numerT,
      main: true,
    });
    g.bezier([1308, 226], [1420, 262], [1425, 330], [1390, 386], P.purple, {
      st: 2.2,
      a: eq2In * (0.35 + 0.6 * denomT),
      t: clamp(0.45 + 0.55 * denomT),
      arrow: true,
      glow: 6 * denomT,
      main: true,
    });
  }

  // ---- LOWER LEFT: Concrete Mini Spam Corpus Token Counting ----
  const cX0 = 110;
  const cY0 = 452;
  const rowGap = 104;
  const tokW = 108;
  const tokH = 64;
  const tokGap = 12;

  safeText(g, 'Spam Corpus ("buy")', 520, 412, 24, 'anchor', {
    color: P.cyan,
    a: intro * 0.94,
    weight: 700,
  });

  for (let r = 0; r < MINI_SPAM_DOCS.length; r++) {
    const doc = MINI_SPAM_DOCS[r];
    const ry = cY0 + r * rowGap;
    g.tex(`d_${doc.idx} = ${doc.len}`, cX0 + 56, ry + tokH * 0.5, 26, 'formula', {
      color: P.gloss,
      a: intro * 0.92,
    });

    for (let c = 0; c < doc.tokens.length; c++) {
      const tk = doc.tokens[c];
      const tx = cX0 + 132 + c * (tokW + tokGap);
      const isHit = Boolean(tk.hit);
      if (isHit) {
        g.gradRect([tx, ry, tokW, tokH], P.green, P.cyan, {
          dir: 'x',
          line: P.gold,
          st: 2.0,
          a: intro * (0.65 + 0.35 * numerT),
          glow: 10 * numerT,
          main: true,
        });
      } else {
        g.gradRect([tx, ry, tokW, tokH], P.blue, P.purple, {
          dir: 'x',
          line: P.lightCyan,
          st: 1.2,
          a: intro * 0.42,
          main: true,
        });
      }
      safeText(g, tk.w, tx + tokW * 0.5, ry + tokH * 0.5, 22, 'anchor', {
        color: isHit ? P.white : P.gloss,
        a: intro * (isHit ? 1.0 : 0.88),
        weight: isHit ? 700 : 400,
      });
    }
  }

  g.tex(`\\frac{\\textcolor{${P.green}}{1} + 5}{\\textcolor{${P.purple}}{|V|} + (4 + 5 + 4)} = \\frac{6}{|V| + 13}`,
    492,
    802,
    30,
    'formula',
    {
      color: P.white,
      a: intro * (0.45 + 0.55 * numerT),
    },
  );

  // Vertical divider
  g.line([974, 412, 974, 818], P.axis, 1.3, intro * 0.42, false, true);

  // ---- LOWER RIGHT: Smoothing Denominator Contrast: Bernoulli (+2) vs Multinomial (+|V|) ----
  const rX0 = 1036;
  const rBarMaxW = 630;
  const rAlpha = intro * (0.35 + 0.65 * diffT);

  safeText(g, '+1 / +|V| Laplace', rX0 + 360, 412, 24, 'anchor', {
    color: P.gold,
    a: rAlpha,
    weight: 700,
  });

  // Top bar: Bernoulli (+2)
  const bY = 504;
  safeText(g, 'Bernoulli', rX0, bY - 30, 23, 'anchor', {
    color: P.cyan,
    a: rAlpha,
    align: 'left',
  });
  g.gradRect([rX0, bY, 92, 66], P.gold, P.orange, {
    dir: 'x',
    line: P.white,
    st: 1.6,
    a: rAlpha * 0.92,
    main: true,
  });
  g.tex('+2', rX0 + 114, bY + 33, 34, 'formula', {color: P.gold, a: rAlpha, align: 'left'});
  safeText(g, '2 states', rX0 + 196, bY + 33, 22, 'gloss', {
    color: P.gloss,
    a: rAlpha * 0.86,
    align: 'left',
  });

  // Bottom bar: Multinomial (+|V|)
  const mY = 668;
  safeText(g, 'Multinomial', rX0, mY - 30, 23, 'anchor', {
    color: P.purple,
    a: rAlpha,
    align: 'left',
    weight: 700,
  });
  const multBarW = mix(140, rBarMaxW, diffT);
  g.gradRect([rX0, mY, multBarW, 70], P.purple, P.magenta, {
    dir: 'x',
    line: P.white,
    st: 1.8,
    a: rAlpha * 0.96,
    glow: 12 * diffT,
    main: true,
  });
  g.tex('+|V|', rX0 + multBarW + 18, mY + 35, 34, 'formula', {
    color: P.purple,
    a: rAlpha,
    align: 'left',
    glow: 8 * diffT,
  });
  safeText(g, '50,000 words', rX0, mY + 104, 22, 'gloss', {
    color: P.lightCyan,
    a: rAlpha * 0.92,
    align: 'left',
  });
}

// ---------------------------------------------------------------------------
// Scene 58: l05_58_bernoulli_vs_multinomial_text (2616f)
// Frameless dual-track showdown separated by thin gold hairline
// ---------------------------------------------------------------------------
function s58_bernoulli_vs_multinomial_text(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 36);
  const bernT = on(b, 'bern', 44);
  const multT = on(b, 'mult', 44);
  const winT = on(b, 'winner', 52);
  const baseT = on(b, 'baseline', 48);

  const leftA = intro * mix(0.96, 0.56, winT * 0.65);
  const rightA = intro * mix(0.28, 1.0, clamp(multT * 1.1));

  // Central delicate golden vertical spine (x = 960)
  g.line([960, 108, 960, 756], P.gold, 1.8, intro * 0.55, false, true);

  // ---- COLUMN HEADINGS (borderless with crisp accent hairlines) ----
  safeText(g, 'Bernoulli (+2)', 510, 114, 32, 'anchor', {
    color: P.cyan,
    a: leftA,
    weight: 700,
  });
  g.line([130, 152, 890, 152], P.cyan, 2.2, leftA * 0.74, false, true);

  safeText(g, 'Multinomial (+|V|)', 1410, 114, 32, 'anchor', {
    color: P.green,
    a: rightA,
    weight: 700,
  });
  g.line([1030, 152, 1790, 152], P.green, 2.8, rightA * 0.94, false, true, false, 10 * winT);

  // ---- ROW 1: Feature Representation ----
  const r1Y = 238;
  g.tex('x \\in \\{0, 1\\}^{|V|}', 296, r1Y, 32, 'formula', {color: P.cyan, a: leftA});
  const bits = [1, 0, 0, 1, 0, 1, 0, 0];
  for (let i = 0; i < bits.length; i++) {
    const bx = 468 + i * 48;
    if (bits[i]) {
      g.gradRect([bx, r1Y - 22, 38, 44], P.cyan, P.blue, {dir: 'y', line: P.lightCyan, st: 1.2, a: leftA, main: true});
    } else {
      g.rect([bx, r1Y - 22, 38, 44], P.axis, 1.2, leftA * 0.6, true);
    }
    safeText(g, String(bits[i]), bx + 19, r1Y, 22, 'number', {color: bits[i] ? P.white : P.axis, a: leftA});
  }

  g.tex('x \\in \\{1,\\dots,|V|\\}^{d_i}', 1210, r1Y, 32, 'formula', {color: P.green, a: rightA});
  const ids = ['1', '35000', '2087', '2087'];
  for (let i = 0; i < ids.length; i++) {
    const bx = 1412 + i * 94;
    g.gradRect([bx, r1Y - 22, 84, 44], P.purple, P.green, {dir: 'x', line: P.white, st: 1.2, a: rightA * 0.92, main: true});
    safeText(g, ids[i], bx + 42, r1Y, 20, 'number', {color: P.white, a: rightA, weight: 700});
  }

  // ---- ROW 2: Repeated Word Weighting (5x "buy") ----
  const r2Y = 382;
  safeText(g, 'Presence Only', 310, r2Y, 24, 'anchor', {color: P.coral, a: leftA * (0.5 + 0.5 * bernT)});
  g.gradRect([505, r2Y - 18, 84, 36], P.coral, P.orange, {dir: 'x', line: P.white, st: 1.2, a: leftA * 0.85, main: true});
  safeText(g, '5× "buy" → 1', 715, r2Y, 23, 'number', {color: P.coral, a: leftA});

  safeText(g, 'Keeps Counts', 1210, r2Y, 24, 'anchor', {color: P.green, a: rightA, weight: 700});
  for (let k = 0; k < 5; k++) {
    const h = 14 + k * 9;
    g.gradRect([1418 + k * 34, r2Y + 24 - h, 24, h], P.green, P.lightCyan, {
      dir: 'y',
      line: P.white,
      st: 1.0,
      a: rightA,
      glow: 6 * winT,
      main: true,
    });
  }
  safeText(g, '5× "buy" → ×5', 1694, r2Y, 23, 'number', {color: P.green, a: rightA, weight: 700});

  // ---- ROW 3: Joint Product Scope ----
  const r3Y = 526;
  g.tex(`p(y) \\prod_{j=1}^{\\textcolor{${P.cyan}}{|V|}} p(x_j \\mid y)`, 340, r3Y, 32, 'formula', {a: leftA});
  safeText(g, 'Fixed |V|', 700, r3Y, 23, 'gloss', {color: P.gloss, a: leftA * 0.9});

  g.tex(`p(y) \\prod_{j=1}^{\\textcolor{${P.green}}{d_i}} p(x_j \\mid y)`, 1240, r3Y, 32, 'formula', {a: rightA});
  g.tex('\\text{Variable } d_i', 1600, r3Y, 24, 'formula', {color: P.lightCyan, a: rightA * 0.95});

  // ---- ROW 4: Laplace Smoothing Denominator ----
  const r4Y = 670;
  g.tex(`\\frac{1 + \\text{count}}{\\textcolor{${P.gold}}{2} + m_y}`, 310, r4Y, 32, 'formula', {a: leftA});
  g.gradRect([505, r4Y - 22, 74, 44], P.gold, P.orange, {dir: 'x', line: P.white, st: 1.3, a: leftA * 0.9, main: true});
  safeText(g, '+2', 636, r4Y, 25, 'number', {color: P.gold, a: leftA, weight: 700});

  g.tex(`\\frac{1 + \\text{count}}{\\textcolor{${P.purple}}{|V|} + \\sum d_i}`, 1220, r4Y, 32, 'formula', {a: rightA});
  g.gradRect([1418, r4Y - 22, 240, 44], P.purple, P.green, {
    dir: 'x',
    line: P.white,
    st: 1.5,
    a: rightA * 0.95,
    glow: 8 * winT,
    main: true,
  });
  safeText(g, '+|V|', 1712, r4Y, 26, 'number', {color: P.purple, a: rightA, weight: 700});

  // Winner luminous emerald underline on right track
  if (winT > 0.01) {
    g.line([1030, 748, 1790, 748], P.green, 3.0, winT * 0.95, false, false, false, 12);
    safeText(g, 'Higher Text Accuracy', 1410, 782, 24, 'anchor', {
      color: P.green,
      a: winT,
      weight: 700,
    });
  }

  // Closing sparse golden baseline callout
  if (baseT > 0.01) {
    g.line([620, 818, 1300, 818], P.gold, 1.6, baseT * 0.68);
    safeText(g, 'First Thing to Try', 960, 846, 25, 'anchor', {
      color: P.gold,
      a: baseT,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 59: l05_59_generative_vs_discriminative_panorama (2797f)
// Frameless constellation: Discriminative Wing <-> Golden Bayes' Bridge <-> Generative Wing (GDA + NB)
// ---------------------------------------------------------------------------
function s59_generative_vs_discriminative_panorama(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 38);
  const discT = on(b, 'discrim', 48);
  const discPropT = on(b, 'discrimProps', 42);
  const genT = on(b, 'focus', 48);
  const bridgeT = on(b, 'bayesBridge', 50);
  const gdaT = on(b, 'gdaBranch', 48);
  const nbT = on(b, 'nbBranch', 48);
  const effT = on(b, 'efficiency', 42);

  // ---- LEFT WING: Discriminative Family ----
  const lA = intro * (0.25 + 0.75 * discT);
  safeText(g, 'Discriminative', 420, 108, 32, 'anchor', {
    color: P.coral,
    a: lA,
    weight: 700,
  });
  g.tex('p(y \\mid x)', 420, 168, 44, 'formula', {color: P.coral, a: lA, glow: 8 * discT});

  const dX0 = 180;
  const dY0 = 244;
  const dW = 480;
  const dH = 300;
  g.line([dX0, dY0 + dH, dX0 + dW, dY0 + dH], P.axis, 1.8, lA * 0.75, true, true);
  g.line([dX0, dY0 + dH, dX0, dY0], P.axis, 1.8, lA * 0.75, true, true);

  const dPos: readonly Point[] = [[265, 314], [315, 286], [358, 340], [240, 364], [392, 294], [295, 386]];
  const dNeg: readonly Point[] = [[478, 454], [532, 428], [568, 482], [446, 496], [600, 448], [516, 504]];
  for (const [px, py] of dPos) drawGlowDot(g, px, py, 7.5, P.cyan, {a: lA, glow: 7});
  for (const [px, py] of dNeg) drawGlowDot(g, px, py, 7.5, P.coral, {a: lA, glow: 7});

  g.line([230, 508, 608, 272], P.gold, 3.2, lA, false, true, false, 10 * discT);

  const sigPts: Point[] = [];
  for (let i = 0; i <= 32; i++) {
    const u = mix(-4.5, 4.5, i / 32);
    const sx = mix(220, 620, i / 32);
    const sy = mix(522, 266, 1 / (1 + Math.exp(-u)));
    sigPts.push([sx, sy]);
  }
  g.path(sigPts, P.green, 2.2, lA * 0.58, false, true);

  safeText(g, 'Logistic · Softmax · Perceptron', 420, 598, 23, 'anchor', {
    color: P.white,
    a: lA,
    weight: 700,
  });
  safeText(g, 'Weaker Assumptions', 420, 646, 21, 'gloss', {
    color: P.orange,
    a: lA * (0.35 + 0.65 * discPropT),
  });

  // ---- CENTRAL GOLDEN BAYES' BRIDGE ----
  if (bridgeT > 0.01) {
    g.bezier([1165, 348], [1040, 292], [880, 292], [740, 348], P.gold, {
      st: 3.4,
      a: bridgeT * 0.95,
      t: bridgeT,
      arrow: true,
      glow: 12,
      main: true,
    });
    g.bezier([1165, 476], [1040, 526], [880, 526], [740, 476], P.gold, {
      st: 2.0,
      a: bridgeT * 0.52,
      t: bridgeT,
      dashed: true,
    });

    // One-shot golden photon gliding cleanly along Bayes' Bridge (settles to 0, zero idle shimmer)
    const ph = on(b, 'bayesBridge', 120, 24);
    if (ph > 0.01 && ph < 0.99) {
      const bx = mix(1150, 755, ph);
      const by = 348 - 42 * Math.sin(ph * Math.PI);
      drawGlowDot(g, bx, by, 6.5, P.gold, {a: Math.sin(ph * Math.PI), glow: 14});
    }

    g.tex(`p(y \\mid x) = \\frac{\\textcolor{${P.cyan}}{p(x \\mid y)}\\,\\textcolor{${P.gold}}{p(y)}}{\\textcolor{${P.purple}}{p(x)}}`,
      960,
      412,
      31,
      'formula',
      {a: bridgeT, write: bridgeT, glow: 6},
    );
    safeText(g, "Bayes' Bridge", 960, 476, 22, 'anchor', {
      color: P.gold,
      a: bridgeT,
      weight: 700,
    });
  }

  // ---- RIGHT WING: Generative Family ----
  const rA = intro * (0.22 + 0.78 * genT);
  safeText(g, 'Generative', 1500, 108, 32, 'anchor', {
    color: P.cyan,
    a: rA,
    weight: 700,
  });
  g.tex('p(x \\mid y), \\; p(y)', 1500, 168, 42, 'formula', {color: P.cyan, a: rA, glow: 8 * genT});

  g.bezier([1435, 206], [1345, 224], [1285, 250], [1258, 286], P.cyan, {
    st: 2.2,
    a: rA * gdaT * 0.85,
    t: gdaT,
  });
  g.bezier([1408, 204], [1202, 232], [1198, 494], [1310, 554], P.purple, {
    st: 2.2,
    a: rA * nbT * 0.85,
    t: nbT,
  });

  // Upper-Right Sub-branch: Continuous GDA
  const gA = rA * (0.25 + 0.75 * gdaT);
  const drawEllipse = (cx: number, cy: number, rx: number, ry: number, rot: number, col: string, alpha: number) => {
    const pts: Point[] = [];
    for (let k = 0; k <= 36; k++) {
      const th = (k / 36) * Math.PI * 2;
      const lx = Math.cos(th) * rx;
      const ly = Math.sin(th) * ry;
      pts.push([cx + lx * Math.cos(rot) - ly * Math.sin(rot), cy + lx * Math.sin(rot) + ly * Math.cos(rot)]);
    }
    g.path(pts, col, 2.0, alpha, true);
  };
  drawEllipse(1286, 340, 58, 31, -0.45, P.cyan, gA * 0.92);
  drawEllipse(1286, 340, 31, 17, -0.45, P.lightCyan, gA * 0.72);
  drawEllipse(1396, 412, 58, 31, -0.45, P.coral, gA * 0.92);
  drawEllipse(1396, 412, 31, 17, -0.45, P.orange, gA * 0.72);
  g.line([1248, 440, 1432, 312], P.green, 2.6, gA, false, false, false, 8 * gdaT);

  safeText(g, 'GDA', 1620, 322, 25, 'anchor', {
    color: P.cyan,
    a: gA,
    weight: 700,
  });
  g.tex('x \\mid y \\sim \\mathcal{N}(\\mu_y, \\Sigma)', 1620, 374, 27, 'formula', {color: P.lightCyan, a: gA});
  g.tex('\\Sigma \\;\\to\\; \\text{Sigmoid}', 1620, 424, 22, 'formula', {color: P.green, a: gA * 0.92});

  // Lower-Right Sub-branch: Discrete Naive Bayes
  const nA = rA * (0.2 + 0.8 * nbT);
  const hubX = 1340;
  const hubY = 562;
  const leaves: readonly [number, number][] = [[1244, 656], [1308, 656], [1372, 656], [1436, 656]];
  for (const [lx, ly] of leaves) {
    g.line([hubX, hubY + 20, lx, ly - 18], P.purple, 2.0, nA * 0.85, true);
    drawRing(g, lx, ly, 16, P.purple, {st: 2.2, a: nA, glow: 4});
  }
  drawRing(g, hubX, hubY, 20, P.gold, {st: 2.6, a: nA, glow: 8, main: true});
  g.tex('y', hubX, hubY, 22, 'formula', {color: P.gold, a: nA});
  g.line([1226, 686, 1454, 686], P.green, 2.8, nA * 0.95, false, false, false, 8);

  safeText(g, 'Naive Bayes', 1626, 568, 25, 'anchor', {
    color: P.purple,
    a: nA,
    weight: 700,
  });
  g.tex('p(x \\mid y) = \\prod_j p(x_j \\mid y)', 1626, 622, 26, 'formula', {color: P.purple, a: nA});
  safeText(g, '+1 / +|V| Laplace', 1626, 670, 21, 'gloss', {color: P.green, a: nA * 0.92});

  // ---- BOTTOM UNIFYING TRADE-OFF SCALE ----
  const scaleA = intro * (0.68 + 0.32 * effT);
  g.line([220, 796, 1700, 796], P.gold, 2.0, scaleA * 0.72, false, true);
  drawGlowDot(g, 220, 796, 7, P.coral, {a: scaleA, glow: 8});
  drawGlowDot(g, 1700, 796, 7, P.cyan, {a: scaleA, glow: 8});
  safeText(g, 'Large-Data Robustness', 380, 838, 22, 'anchor', {
    color: P.coral,
    a: scaleA,
  });
  safeText(g, 'Closed-Form Speed', 1540, 838, 22, 'anchor', {
    color: P.cyan,
    a: scaleA,
  });
}

// ---------------------------------------------------------------------------
// Scene 60: l05_60_closing_and_svm_preview (2614f + 90f hold = 2704f)
// 3D GDA Gaussians & Sigmoid recede -> Pure Golden Maximum Margin & SVM Geometry
// ---------------------------------------------------------------------------
function s60_closing_and_svm_preview(g: Stage, b: Clock) {
  const intro = onAt(b, 0, 40);
  const boundaryT = on(b, 'focus', 52);
  const farewellT = on(b, 'farewell', 80); // 3D density mist fades gracefully into velvet darkness
  const marginT = on(b, 'margin', 60);
  const svmT = on(b, 'svm', 52);
  const [ancOut, ancIn] = phaseSwap(on(b, 'farewell', 64));

  // ---- LAYER 1: Receding 3D Dual Gaussians + Sigmoid Cliff (settles cleanly before stableFrames[0]=1260) ----
  const surfA = intro * (1 - farewellT);
  if (surfA > 0.015) {
    const yaw = mix(-0.62, -0.48, ease(b.frame / 900));
    const pitch = mix(0.46, 0.72, farewellT);
    const cam = makeCam3D({
      yaw,
      pitch,
      dist: mix(6.4, 7.6, farewellT),
      cx: 960,
      cy: 440,
      scale: 900,
      target: [0, 0, 0.38],
    });

    drawGrid3D(g, cam, {
      xRange: [-2.1, 2.1],
      yRange: [-2.1, 2.1],
      z: 0,
      stepX: 0.7,
      stepY: 0.7,
      color: P.blue,
      borderColor: P.cyan,
      a: 0.22 * surfA,
      borderAlpha: 0.56 * surfA,
      main: true,
    });

    drawSurfaces3D(g, cam, [
      {
        fn: (u, v) => gauss2D(u, v, 0.95, 0.88),
        uRange: [-2.0, 2.0],
        vRange: [-2.0, 2.0],
        opts: {
          nu: 16,
          nv: 16,
          color: P.cyan,
          color2: P.lightCyan,
          wireColor: P.cyan,
          wireSt: 0.55,
          a: 0.44 * surfA,
          yMaxScreen: 830,
          main: true,
        },
      },
      {
        fn: (u, v) => gauss2D(u, v, -0.95, -0.88),
        uRange: [-2.0, 2.0],
        vRange: [-2.0, 2.0],
        opts: {
          nu: 16,
          nv: 16,
          color: P.coral,
          color2: P.orange,
          wireColor: P.coral,
          wireSt: 0.55,
          a: 0.44 * surfA,
          yMaxScreen: 830,
          main: true,
        },
      },
      {
        fn: (u, v) => sigmoidCliff(u, v),
        uRange: [-1.85, 1.85],
        vRange: [-1.85, 1.85],
        opts: {
          nu: 14,
          nv: 14,
          color: P.green,
          wireColor: P.green,
          wireSt: 0.5,
          a: 0.25 * surfA,
          yMaxScreen: 830,
          main: false,
        },
      },
    ]);
  }

  // ---- LAYER 2: Iconic Maximum-Margin Linear Boundary & Support Vectors ----
  const cx = 960;
  const cy = 446;
  const spanX = 560;
  const spanY = 312;
  const toScreen = (u: number, v: number): Point => [cx + u * spanX, cy - v * spanY];

  const geomA = intro * clamp(0.18 + 0.82 * boundaryT);

  // Delicate purple curved kernel contours emerging softly on outer wings at `svm`
  if (svmT > 0.01) {
    for (let ring = 0; ring < 3; ring++) {
      const rScale = 0.72 + ring * 0.16;
      const pts: Point[] = [];
      for (let s = 0; s <= 48; s++) {
        const th = mix(-Math.PI * 0.28, Math.PI * 0.42, s / 48);
        const ux = 0.28 + rScale * Math.cos(th) * 0.78;
        const vy = 0.22 + rScale * Math.sin(th) * 0.78;
        const [sx, sy] = toScreen(ux, vy);
        if (sx >= 90 && sx <= 1830 && sy >= 70 && sy <= 795) {
          pts.push([sx, sy]);
        }
      }
      if (pts.length >= 2) {
        g.path(pts, P.purple, 1.6, svmT * (0.30 - ring * 0.06), false, true);
      }
    }
  }

  // Soft emerald translucent margin street cleanly matching parallel margin lines
  if (marginT > 0.01) {
    const halfOff = 0.52 * marginT;
    const uTopA = Math.max(-0.42, halfOff - 0.94);
    const uTopB = Math.min(0.96, halfOff + 0.94);
    const uBotA = Math.max(-0.96, -halfOff - 0.94);
    const uBotB = Math.min(0.46, -halfOff + 0.94);
    const topA = toScreen(uTopA, halfOff - uTopA);
    const topB = toScreen(uTopB, halfOff - uTopB);
    const botA = toScreen(uBotA, -halfOff - uBotA);
    const botB = toScreen(uBotB, -halfOff - uBotB);

    g.poly([topA, topB, botB, botA], {
      fill: P.gold,
      fill2: P.green,
      a: 0.12 * marginT,
      fillAlpha: 1,
      main: true,
    });

    g.line([topA[0], topA[1], topB[0], topB[1]], P.green, 2.8, marginT * 0.92, false, true, true, 8);
    g.line([botA[0], botA[1], botB[0], botB[1]], P.green, 2.8, marginT * 0.92, false, true, true, 8);
  }

  // Radiant central golden linear decision hyperplane
  if (boundaryT > 0.01) {
    const pA = toScreen(-0.88, 0.88);
    const pB = toScreen(0.88, -0.88);
    const curA = lerpPt([cx, cy], pA, boundaryT);
    const curB = lerpPt([cx, cy], pB, boundaryT);
    g.line([curA[0], curA[1], curB[0], curB[1]], P.gold, 4.0, boundaryT, false, true, false, 14);
  }

  // Scattered class samples & ringed Support Vectors
  for (const pt of SVM_POS_PTS) {
    const [sx, sy] = toScreen(pt.u, pt.v);
    drawGlowDot(g, sx, sy, pt.sv ? 9.5 : 7.5, P.cyan, {
      a: geomA * (pt.sv ? 1.0 : 0.78),
      glow: pt.sv ? 14 : 8,
      main: true,
    });
    if (pt.sv && marginT > 0.01) {
      drawRing(g, sx, sy, 18 * marginT, P.gold, {st: 2.8, a: marginT, glow: 12});
    }
  }
  for (const pt of SVM_NEG_PTS) {
    const [sx, sy] = toScreen(pt.u, pt.v);
    drawGlowDot(g, sx, sy, pt.sv ? 9.5 : 7.5, P.coral, {
      a: geomA * (pt.sv ? 1.0 : 0.78),
      glow: pt.sv ? 14 : 8,
      main: true,
    });
    if (pt.sv && marginT > 0.01) {
      drawRing(g, sx, sy, 18 * marginT, P.gold, {st: 2.8, a: marginT, glow: 12});
    }
  }

  // Perpendicular maximum-margin geometric gap arrow (centered symmetrically between support vectors) & unified LaTeX callouts
  if (marginT > 0.01) {
    const mCenter = toScreen(0, 0);
    const mPos = toScreen(0.26 * marginT, 0.26 * marginT);
    const mNeg = toScreen(-0.26 * marginT, -0.26 * marginT);
    g.line([mCenter[0], mCenter[1], mPos[0], mPos[1]], P.gold, 2.8, marginT, true, false, false, 10);
    g.line([mCenter[0], mCenter[1], mNeg[0], mNeg[1]], P.gold, 2.8, marginT, true, false, false, 10);

    g.tex(`\\max_{w, b} \\; \\textcolor{${P.gold}}{\\gamma} \\qquad \\text{s.t. } y^{(i)}(w^T x^{(i)} + b) \\ge 1`,
      440,
      110,
      30,
      'formula',
      {a: marginT, write: on(b, 'margin', 44), glow: 5},
    );
  }

  // Top-right Kernel Trick equation & sparse Support Vectors label
  if (svmT > 0.01) {
    g.tex(`K(x, z) = \\textcolor{${P.purple}}{\\phi(x)^T \\phi(z)}`, 1470, 110, 32, 'formula', {
      a: svmT,
      write: on(b, 'svm', 44),
      glow: 8,
    });
    safeText(g, 'Support Vectors', 1605, 492, 24, 'anchor', {
      color: P.gold,
      a: svmT * 0.94,
      weight: 700,
    });
  }

  // Sparse closing labels (strictly phaseSwap, zero meta signposts)
  if (ancOut > 0.01) {
    safeText(g, 'Probabilistic Closure', 960, 838, 25, 'anchor', {
      color: P.cyan,
      a: intro * ancOut,
      weight: 700,
    });
  }
  if (ancIn > 0.01) {
    safeText(g, 'Maximum Margin & SVMs', 960, 838, 26, 'anchor', {
      color: P.gold,
      a: ancIn,
      weight: 700,
    });
  }
}

const scenes: Record<string, Draw> = {
  l05_51_zero_over_zero_collapse: s51_zero_over_zero_collapse,
  l05_52_laplace_smoothing_card: s52_laplace_smoothing_card,
  l05_53_laplace_properties_and_simplex: s53_laplace_properties_and_simplex,
  l05_54_neurips_rescued_walkthrough: s54_neurips_rescued_walkthrough,
  l05_55_bernoulli_event_model_review: s55_bernoulli_event_model_review,
  l05_56_multinomial_event_model: s56_multinomial_event_model,
  l05_57_multinomial_mle_and_laplace: s57_multinomial_mle_and_laplace,
  l05_58_bernoulli_vs_multinomial_text: s58_bernoulli_vs_multinomial_text,
  l05_59_generative_vs_discriminative_panorama: s59_generative_vs_discriminative_panorama,
  l05_60_closing_and_svm_preview: s60_closing_and_svm_preview,
};

export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
