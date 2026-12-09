import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawGlowDot,
  drawRing,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

/** Compact vector padlock for frozen W_0 in s47 and s50. */
function drawLockBadge(g: Stage, cx: number, cy: number, size: number, color: string, a: number): void {
  if (a <= 0.01) return;
  const bw = size * 0.84;
  const bh = size * 0.6;
  const bx = cx - bw * 0.5;
  const by = cy - bh * 0.1;
  g.rect([bx, by, bw, bh], color, 2.2, a, false, false, 6);
  g.dot(cx, by + bh * 0.48, size * 0.08, color, a, false, 3);
  const sr = size * 0.24;
  const pts: Point[] = [];
  const archCy = by - size * 0.14;
  pts.push([cx - sr, by + 1]);
  for (let i = 0; i <= 12; i++) {
    const th = Math.PI + (i / 12) * Math.PI;
    pts.push([cx + Math.cos(th) * sr, archCy + Math.sin(th) * sr]);
  }
  pts.push([cx + sr, by + 1]);
  g.path(pts, color, 2.4, a, false, false, 4);
}

// ===========================================================================
// s46: Choosing Sparse Coordinate Subset vs Low-Rank Subspace
// ===========================================================================
const s46: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const subsetFocus = onAt(b, 340, 48);
  const dilemmaA = onAt(b, 860, 48);
  const lowRankIn = onAt(b, 1482, 56);
  const basisIn = onAt(b, 1820, 56);

  // Center divider
  g.line([960, 130, 960, 815], P.axis, 1.5, intro * 0.55, false, false, true);

  // --- LEFT MATRIX: Arbitrary Sparse Coordinate Subset (Impossible to Guess) ---
  const leftA = intro * mix(1, 0.72, lowRankIn);
  safeText(g, 'Arbitrary Subset?', 495, 102, 28, 'anchor', {color: P.coral, a: leftA, weight: 700});
  g.tex(`\\Delta W \\in \\mathbb{R}^{d \\times d}`, 495, 152, 26, 'formula', {
    color: P.gloss,
    a: leftA * 0.9,
  });

  const N = 10;
  const matSize = 440;
  const cell = matSize / N;
  const lx0 = 495 - matSize * 0.5;
  const ly0 = 208;
  g.rect([lx0 - 6, ly0 - 6, matSize + 12, matSize + 12], P.axis, 1.8, leftA * 0.75, true);

  // Two smooth crossfading random coordinate masks (zero snapping / zero hard cuts)
  const maskWave = 0.5 - 0.5 * Math.cos(clamp((b.frame - 360) / 1100) * Math.PI * 2);
  const maskA = new Set(['1,3', '2,7', '4,1', '5,8', '6,4', '7,2', '8,6', '3,5', '9,3', '0,8']);
  const maskB = new Set(['0,2', '2,4', '3,8', '4,6', '5,1', '6,9', '7,5', '8,2', '1,6', '9,7']);

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const k = `${r},${c}`;
      const inA = maskA.has(k) ? 1 : 0;
      const inB = maskB.has(k) ? 1 : 0;
      const hit = mix(inA, inB, maskWave) * subsetFocus;
      const cx = lx0 + c * cell + 3;
      const cy = ly0 + r * cell + 3;
      const cs = cell - 6;
      // Base frozen cell outline
      g.rect([cx, cy, cs, cs], P.axis, 1.0, leftA * 0.34, false);
      if (hit > 0.03) {
        g.data([cx + 1, cy + 1, cs - 2, cs - 2], P.coral, leftA * hit * 0.88, 6 * hit);
      }
    }
  }
  // Subtle floating '?' cues over left matrix during dilemma
  if (dilemmaA > 0.02) {
    safeText(g, '?', lx0 + cell * 2.5, ly0 + cell * 2.5, 34, 'question', {color: P.gold, a: leftA * dilemmaA * 0.9});
    safeText(g, '?', lx0 + cell * 7.5, ly0 + cell * 6.5, 34, 'question', {color: P.gold, a: leftA * dilemmaA * 0.9});
  }
  safeText(g, 'Which Coordinates Matter?', 495, 718, 25, 'gloss', {
    color: P.orange,
    a: leftA * dilemmaA,
  });

  // Transition arrow across center
  g.line([922, 428, 998, 428], P.gold, 3.2, lowRankIn, true, false, false, 8);

  // --- RIGHT MATRIX: Low-Rank Subspace (Every Entry Moves Coherently) ---
  const rightA = intro * mix(0.28, 1, lowRankIn);
  safeText(g, 'Low-Rank Subspace', 1425, 102, 28, 'anchor', {color: P.cyan, a: rightA, weight: 700});
  g.tex(`\\Delta W = \\sum_{i=1}^{r} \\textcolor{${P.cyan}}{u_i}\\, \\textcolor{${P.gold}}{v_i}^{\\top}`, 1425, 152, 26, 'formula', {
    a: rightA * basisIn,
    write: onAt(b, 1820, 48),
  });

  const rx0 = 1425 - matSize * 0.5;
  const ry0 = 208;
  g.rect([rx0 - 6, ry0 - 6, matSize + 12, matSize + 12], P.cyan, 2.0, rightA * 0.8, true);

  // Rank-2 basis vectors u_1, u_2 (left columns) and v_1, v_2 (top rows)
  const u1 = [0.88, 0.72, 0.45, 0.15, -0.22, -0.56, -0.78, -0.62, -0.28, 0.34];
  const u2 = [-0.25, 0.38, 0.78, 0.92, 0.65, 0.18, -0.35, -0.72, -0.84, -0.42];
  const v1 = [0.76, 0.92, 0.58, 0.12, -0.34, -0.72, -0.85, -0.48, 0.14, 0.64];
  const v2 = [0.42, -0.18, -0.68, -0.88, -0.52, 0.12, 0.64, 0.90, 0.56, -0.12];

  // Draw slender glowing rank-2 basis strips outside left and top of right matrix
  if (basisIn > 0.02) {
    const bw = 18;
    for (let r = 0; r < N; r++) {
      const cy = ry0 + r * cell + 3;
      const cs = cell - 6;
      const a1 = 0.25 + 0.68 * Math.abs(u1[r]);
      const a2 = 0.25 + 0.68 * Math.abs(u2[r]);
      g.data([rx0 - 58, cy, bw, cs], P.cyan, rightA * basisIn * a1);
      g.data([rx0 - 34, cy, bw, cs], P.lightCyan, rightA * basisIn * a2);
    }
    for (let c = 0; c < N; c++) {
      const cx = rx0 + c * cell + 3;
      const cs = cell - 6;
      const a1 = 0.25 + 0.68 * Math.abs(v1[c]);
      const a2 = 0.25 + 0.68 * Math.abs(v2[c]);
      g.data([cx, ry0 - 30, cs, 16], P.gold, rightA * basisIn * a1);
      g.data([cx, ry0 - 11, cs, 10], P.green, rightA * basisIn * a2 * 0.85);
    }
  }

  // Paint all 100 coherent rank-2 entries (every single entry moves!)
  const entryWave = 0.72 + 0.28 * Math.cos(clamp((b.frame - 1500) / 1000) * Math.PI * 2);
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const val = 0.55 * (u1[r] * v1[c] * entryWave + u2[r] * v2[c] * (1.2 - 0.35 * entryWave));
      const mag = clamp(Math.abs(val) * 1.15);
      const col = val >= 0 ? P.cyan : P.gold;
      const cx = rx0 + c * cell + 3;
      const cy = ry0 + r * cell + 3;
      const cs = cell - 6;
      g.data([cx, cy, cs, cs], col, rightA * (0.14 + 0.74 * mag), mag > 0.65 ? 4 : 0);
    }
  }

  // Bottom rank equation (written cleanly before stableFrame 2171)
  g.tex(`\\mathrm{rank}(\\textcolor{${P.gold}}{\\Delta W}) = \\textcolor{${P.cyan}}{r} \\ll d`, 1425, 720, 34, 'formula', {
    a: rightA * onAt(b, 1980, 36),
    write: onAt(b, 1980, 52),
  });
  safeText(g, 'Every Entry Moves · Few Degrees of Freedom', 1425, 782, 23, 'gloss', {
    color: P.green,
    a: rightA * onAt(b, 2240, 42),
  });
};

// ===========================================================================
// s47: LoRA Matrix Factorization (Eq. 15.7 — Parallel Hourglass Architecture)
// ===========================================================================
const s47: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const w0In = onAt(b, 640, 48);
  const denseIn = onAt(b, 1130, 52);
  const freezeIn = onAt(b, 1620, 48);
  const factorT = ease(onAt(b, 1780, 140));
  const scaleIn = onAt(b, 2412, 48);

  // Subtle attribution top-left (not a PPT header; sparse author tag)
  safeText(g, 'LoRA · Hu et al. (2022)', 225, 86, 23, 'gloss', {color: P.gloss, a: intro * 0.85, align: 'left'});

  // --- TOP HERO EQUATION (4 clean mutually exclusive phases via phaseSwap) ---
  const [eq1Out, eq2In] = phaseSwap(onAt(b, 1180, 58));
  const [eq2Out, eq3In] = phaseSwap(onAt(b, 1780, 58));
  const [eq3Out, eq4In] = phaseSwap(onAt(b, 2400, 56));

  const eqY = 90;
  // Phase 1: h = W_0 x
  const a1 = w0In * eq1Out;
  if (a1 > 0.01) {
    g.tex(`h = \\textcolor{${P.cyan}}{W_0}\\, x`, 960, eqY, 42, 'formula', {
      a: a1,
      write: onAt(b, 680, 52),
    });
  }
  // Phase 2: h = (W_0 + \Delta W) x (settled well before stableFrame 1358)
  const a2 = eq2In * eq2Out;
  if (a2 > 0.01) {
    g.tex(`h = (\\textcolor{${P.cyan}}{W_0} + \\textcolor{${P.coral}}{\\Delta W})\\, x`, 960, eqY, 42, 'formula', {
      a: a2,
    });
  }
  // Phase 3: h = W_0 x + B A x
  const a3 = eq3In * eq3Out;
  if (a3 > 0.01) {
    g.tex(`h = \\textcolor{${P.cyan}}{W_0}\\, x + \\textcolor{${P.gold}}{B}\\,\\textcolor{${P.green}}{A}\\, x`, 960, eqY, 42, 'formula', {a: a3});
  }
  // Phase 4: Eq. 15.7 (settled by f=2456, cleanly BEFORE stableFrame 2498!)
  if (eq4In > 0.01) {
    g.tex(`h = \\textcolor{${P.cyan}}{W_0}\\, x + \\textcolor{${P.orange}}{\\frac{\\alpha}{r}}\\,\\textcolor{${P.gold}}{B}\\,\\textcolor{${P.green}}{A}\\, x`, 960, eqY, 44, 'formula', {
      a: eq4In,
      glow: 6,
    });
  }

  // --- ARCHITECTURE COORDINATES ---
  const leftCx = 560;
  const rightCx = 1360;
  const matTop = 354;
  const matH = 320;
  const matBot = matTop + matH; // 674
  const matW = 336;
  const sumY = 244;
  const inY = 790;

  // Bottom Input Vector Bar x
  g.gradRect([800, inY - 22, 320, 44], P.blue, P.cyan, {
    dir: 'x',
    line: P.white,
    st: 1.8,
    a: intro * 0.9,
    main: true,
  });
  g.tex(`x \\in \\mathbb{R}^{d_{\\mathrm{in}}}`, 960, inY, 26, 'formula', {color: P.white, a: intro});

  // Left & Right Input Split Beziers
  g.bezier([860, inY - 22], [860, 725], [leftCx, 735], [leftCx, matBot + 6], P.cyan, {
    st: 3.0,
    a: intro * 0.88,
    arrow: true,
  });
  g.bezier([1060, inY - 22], [1060, 725], [rightCx, 735], [rightCx, matBot + 6], P.gold, {
    st: 3.0,
    a: intro * denseIn * 0.9,
    arrow: true,
  });

  // --- LEFT MAIN BRANCH: Frozen Pretrained W_0 (d_out x d_in) ---
  g.gradRect([leftCx - matW * 0.5, matTop, matW, matH], P.blue, P.cyan, {
    dir: 'y',
    line: P.lightCyan,
    st: 2.4,
    a: intro * 0.88,
    glow: 8 * freezeIn,
    main: true,
  });
  // Crisp internal 6x6 matrix gridlines inside W_0
  for (let i = 1; i < 6; i++) {
    const gx = leftCx - matW * 0.5 + (matW * i) / 6;
    const gy = matTop + (matH * i) / 6;
    g.line([gx, matTop + 4, gx, matBot - 4], P.white, 0.9, intro * 0.16);
    g.line([leftCx - matW * 0.5 + 4, gy, leftCx + matW * 0.5 - 4, gy], P.white, 0.9, intro * 0.16);
  }
  g.tex(`W_0`, leftCx, matTop + matH * 0.5, 48, 'formula', {color: P.white, a: intro});
  g.tex(`d_{\\mathrm{out}}`, leftCx - matW * 0.5 - 48, matTop + matH * 0.5, 25, 'formula', {
    color: P.lightCyan,
    a: intro * w0In,
  });
  g.tex(`d_{\\mathrm{in}}`, leftCx - 54, matBot + 32, 25, 'formula', {color: P.lightCyan, a: intro * w0In});

  // Padlock + Frozen label on W_0 once LoRA freezes it
  drawLockBadge(g, leftCx - 118, matTop + 46, 36, P.white, freezeIn);
  safeText(g, 'Frozen', leftCx - 66, matTop + 46, 22, 'anchor', {
    color: P.white,
    a: freezeIn,
    align: 'left',
    weight: 700,
  });

  // --- RIGHT BYPASS BRANCH: Dense \Delta W smoothly morphing into LoRA Hourglass (A -> r -> B) ---
  const [denseA, loraA] = crossfade(factorT);

  // Full dense coral \Delta W (visible during full-finetuning contrast, then crossfades out)
  if (denseIn * denseA > 0.01) {
    g.gradRect([rightCx - matW * 0.5, matTop, matW, matH], P.coral, P.orange, {
      dir: 'y',
      line: P.coral,
      st: 2.2,
      a: intro * denseIn * denseA * 0.85,
      main: true,
    });
    g.tex(`\\Delta W`, rightCx, matTop + matH * 0.5, 44, 'formula', {
      color: P.white,
      a: intro * denseIn * denseA,
    });
    safeText(g, 'Dense Update', rightCx, matTop - 26, 23, 'gloss', {
      color: P.coral,
      a: intro * denseIn * denseA,
    });
  }

  // Iconic LoRA Hourglass: A (r x d_in) -> bottleneck r -> B (d_out x r)
  if (loraA > 0.01) {
    const halfWide = 160;
    const halfNeck = 32;
    const midY = matTop + matH * 0.5; // 506
    const neckHalfH = 20;

    // Lower trapezoid: A (compresses d_in -> r)
    g.zoomRibbon(
      [rightCx - halfWide, rightCx + halfWide, matBot],
      [rightCx - halfNeck, rightCx + halfNeck, midY + neckHalfH],
      P.green,
      {fill2: P.cyan, line: P.green, st: 2.4, a: loraA, fillAlpha: 0.44, glow: 8, main: true},
    );
    g.tex(`A`, rightCx, midY + 96, 36, 'formula', {color: P.white, a: loraA});
    g.tex(`r \\times d_{\\mathrm{in}}`, rightCx + halfWide + 18, midY + 96, 25, 'formula', {
      color: P.green,
      a: loraA * onAt(b, 2060, 40),
      align: 'left',
    });

    // Bottleneck waist: narrow rank-r latent representation
    g.gradRect([rightCx - halfNeck, midY - neckHalfH, halfNeck * 2, neckHalfH * 2], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 2.2,
      a: loraA * 0.92,
      glow: 10,
      main: true,
    });
    g.tex(`r`, rightCx, midY, 26, 'formula', {color: P.bg, a: loraA});
    g.tex(`r \\ll d_{\\mathrm{in}}, d_{\\mathrm{out}}`, rightCx + halfNeck + 28, midY, 24, 'formula', {
      color: P.gold,
      a: loraA * onAt(b, 2200, 42),
      align: 'left',
    });

    // Upper trapezoid: B (expands r -> d_out)
    g.zoomRibbon(
      [rightCx - halfNeck, rightCx + halfNeck, midY - neckHalfH],
      [rightCx - halfWide, rightCx + halfWide, matTop],
      P.gold,
      {fill2: P.orange, line: P.gold, st: 2.4, a: loraA, fillAlpha: 0.42, glow: 8, main: true},
    );
    g.tex(`B`, rightCx, midY - 96, 36, 'formula', {color: P.white, a: loraA});
    g.tex(`d_{\\mathrm{out}} \\times r`, rightCx + halfWide + 18, midY - 96, 25, 'formula', {
      color: P.gold,
      a: loraA * onAt(b, 1980, 40),
      align: 'left',
    });

    // Scaling factor badge \alpha / r centered cleanly on the upper right branch
    if (scaleIn > 0.01) {
      const sy = 292;
      drawRing(g, rightCx, sy, 26, P.orange, {st: 2.6, a: scaleIn, glow: 10});
      g.tex(`\\frac{\\alpha}{r}`, rightCx + 46, sy, 30, 'formula', {
        color: P.orange,
        a: scaleIn,
        align: 'left',
      });
      safeText(g, 'Scale', rightCx, sy, 18, 'source', {color: P.orange, a: scaleIn * 0.9});
    }
  }

  // --- TOP SUMMATION NODE (+) & OUTPUT h ---
  g.bezier([leftCx, matTop - 4], [leftCx, 275], [928, sumY], [932, sumY], P.cyan, {
    st: 3.0,
    a: intro * 0.9,
    arrow: true,
  });
  // Right branch connects cleanly from top of B (or top of Scale ring once active) into (+)
  if (scaleIn > 0.05 && loraA > 0.05) {
    g.line([rightCx, matTop - 4, rightCx, 320], P.gold, 3.0, intro * loraA * scaleIn * 0.9);
    g.bezier([rightCx, 264], [rightCx - 40, 246], [1030, sumY], [988, sumY], P.gold, {
      st: 3.0,
      a: intro * denseIn * 0.9,
      arrow: true,
    });
  } else {
    g.bezier([rightCx, matTop - 4], [rightCx, 275], [992, sumY], [988, sumY], P.gold, {
      st: 3.0,
      a: intro * denseIn * 0.9,
      arrow: true,
    });
  }
  drawRing(g, 960, sumY, 24, P.white, {st: 2.4, a: intro * 0.95, glow: 8});
  g.tex(`+`, 960, sumY, 30, 'formula', {color: P.white, a: intro});
  g.line([960, sumY - 26, 960, 192], P.white, 2.6, intro * 0.9, true);
  g.tex(`h`, 960, 172, 32, 'formula', {color: P.white, a: intro});

  // Smooth luminous signal pulses flowing upward along both parallel paths
  const pulse = (b.frame % 150) / 150;
  const pyL = mix(matBot, matTop, pulse);
  drawGlowDot(g, leftCx, pyL, 5.5, P.lightCyan, {a: intro * Math.sin(pulse * Math.PI) * 0.85, glow: 10});
  if (denseIn > 0.2) {
    drawGlowDot(g, rightCx, pyL, 5.5, P.gold, {a: intro * denseIn * Math.sin(pulse * Math.PI) * 0.9, glow: 10});
  }
};

// ===========================================================================
// s48: LoRA Parameter Count — True-to-Scale 50x Compression (Eq. 15.8)
// ===========================================================================
const s48: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const denseCountIn = onAt(b, 620, 48);
  const loraStripIn = onAt(b, 940, 64);
  const eq158In = onAt(b, 1310, 42);
  const numSwap = onAt(b, 1810, 56);
  const millionIn = onAt(b, 2060, 48);
  const twentyKIn = onAt(b, 2320, 48);
  const badge50In = onAt(b, 2440, 48);

  // Top Eq. 15.8 inequality (written at f=1310..1362 — strictly between stableFrames 1192 & 2203!)
  g.tex(`\\textcolor{${P.gold}}{r(d_{\\mathrm{out}} + d_{\\mathrm{in}})} \\;\\ll\\; \\textcolor{${P.coral}}{d_{\\mathrm{out}} d_{\\mathrm{in}}}`, 960, 98, 40, 'formula', {
    a: eq158In,
    write: onAt(b, 1310, 52),
  });

  // --- LEFT SQUARE: Full Dense Update (1000 x 1000 = 1,000,000) ---
  const sq = 400;
  const sqY = 188;
  const lx = 240;
  g.gradRect([lx, sqY, sq, sq], P.coral, P.orange, {
    dir: 'y',
    line: P.coral,
    st: 2.4,
    a: intro * 0.82,
    main: true,
  });
  // 10x10 subgrid (each tiny cell = 10,000 params!)
  for (let i = 1; i < 10; i++) {
    const gx = lx + (sq * i) / 10;
    const gy = sqY + (sq * i) / 10;
    g.line([gx, sqY + 2, gx, sqY + sq - 2], P.white, 0.85, intro * 0.18);
    g.line([lx + 2, gy, lx + sq - 2, gy], P.white, 0.85, intro * 0.18);
  }
  // Dimension labels (sym -> numerical crossfade via phaseSwap)
  const [symOut, numIn] = phaseSwap(numSwap);
  if (symOut > 0.01) {
    g.tex(`d_{\\mathrm{in}}`, lx + sq * 0.5, sqY - 26, 26, 'formula', {color: P.coral, a: intro * symOut});
    g.tex(`d_{\\mathrm{out}}`, lx - 48, sqY + sq * 0.5, 26, 'formula', {color: P.coral, a: intro * symOut});
  }
  if (numIn > 0.01) {
    g.tex(`d = 1000`, lx + sq * 0.5, sqY - 26, 26, 'formula', {color: P.coral, a: intro * numIn});
    g.tex(`1000`, lx - 48, sqY + sq * 0.5, 26, 'formula', {color: P.coral, a: intro * numIn});
  }
  // Center count inside full matrix
  const [cSymOut, cNumIn] = phaseSwap(millionIn);
  if (denseCountIn * cSymOut > 0.01) {
    g.tex(`d_{\\mathrm{out}} d_{\\mathrm{in}}`, lx + sq * 0.5, sqY + sq * 0.5, 36, 'formula', {
      color: P.white,
      a: denseCountIn * cSymOut,
    });
  }
  if (cNumIn > 0.01) {
    g.tex(`d^2 = 1{,}000{,}000`, lx + sq * 0.5, sqY + sq * 0.5, 34, 'formula', {
      color: P.white,
      a: cNumIn,
      glow: 6,
    });
  }

  // --- RIGHT TRUE-SCALE FACTORIZATION: Razor-Thin B (1000x10) + A (10x1000) inside Ghost Square ---
  const rx = 1040;
  // Ghost reference square showing the 1,000,000 dense budget we AVOID training
  g.rect([rx, sqY, sq, sq], P.axis, 1.8, intro * loraStripIn * 0.65, true, true);
  // Subtle diagonal hatch inside saved 98% empty space
  g.line([rx + 40, sqY + sq - 40, rx + sq - 40, sqY + 40], P.axis, 1.1, intro * loraStripIn * 0.22, false, false, true);

  // True-proportion strips (r=10 vs d=1000 -> 1% width = 4px; drawn crisp 12px luminous ribbon so visibly razor-thin)
  const stripT = 12;
  // Tall thin B (d_out x r) along left edge
  g.gradRect([rx, sqY, stripT, sq * ease(loraStripIn)], P.gold, P.yellow, {
    dir: 'y',
    line: P.gold,
    st: 1.4,
    a: loraStripIn,
    glow: 10,
    main: true,
  });
  // Wide thin A (r x d_in) along top edge
  g.gradRect([rx, sqY, sq * ease(loraStripIn), stripT], P.green, P.cyan, {
    dir: 'x',
    line: P.green,
    st: 1.4,
    a: loraStripIn,
    glow: 10,
    main: true,
  });

  // Clean callouts for B and A to the right of the ghost square
  g.tex(`B`, rx - 30, sqY + sq * 0.5, 30, 'formula', {color: P.gold, a: loraStripIn});
  g.tex(`A`, rx + sq * 0.5, sqY - 26, 30, 'formula', {color: P.green, a: loraStripIn});
  if (numIn > 0.5) {
    g.tex(`B:\\, 1000 \\times 10`, 1505, 330, 26, 'formula', {color: P.gold, a: loraStripIn * numIn, align: 'left'});
    g.tex(`A:\\, 10 \\times 1000`, 1505, 392, 26, 'formula', {color: P.green, a: loraStripIn * numIn, align: 'left'});
  } else {
    g.tex(`B:\\, d_{\\mathrm{out}} \\times r`, 1505, 330, 26, 'formula', {color: P.gold, a: loraStripIn * symOut, align: 'left'});
    g.tex(`A:\\, r \\times d_{\\mathrm{in}}`, 1505, 392, 26, 'formula', {color: P.green, a: loraStripIn * symOut, align: 'left'});
  }
  // Count inside the vast empty interior
  const [rSymOut, rNumIn] = phaseSwap(twentyKIn);
  if (loraStripIn * rSymOut > 0.01) {
    g.tex(`r(d_{\\mathrm{out}} + d_{\\mathrm{in}})`, rx + sq * 0.52, sqY + sq * 0.54, 30, 'formula', {
      color: P.cyan,
      a: loraStripIn * rSymOut,
    });
  }
  if (rNumIn > 0.01) {
    g.tex(`2dr = 20{,}000`, rx + sq * 0.52, sqY + sq * 0.54, 34, 'formula', {
      color: P.cyan,
      a: rNumIn,
      glow: 6,
    });
  }
  safeText(g, '98% Saved', rx + sq * 0.52, sqY + sq * 0.72, 24, 'gloss', {
    color: P.green,
    a: rNumIn * 0.92,
  });

  // --- BOTTOM EXACT 50:1 PROPORTIONAL BAR COMPARISON ---
  const barX = 360;
  const barMaxW = 1200;
  const bar1Y = 674;
  const bar2Y = 752;
  const barA = intro * onAt(b, 1500, 48);

  safeText(g, 'Full FT', barX - 24, bar1Y + 20, 24, 'anchor', {color: P.coral, a: barA, align: 'right', weight: 700});
  g.gradRect([barX, bar1Y, barMaxW * ease(barA), 38], P.coral, P.orange, {
    dir: 'x',
    line: P.coral,
    st: 1.4,
    a: barA * 0.9,
    main: true,
  });
  safeText(g, '1,000,000', barX + barMaxW + 22, bar1Y + 20, 24, 'number', {
    color: P.coral,
    a: barA * millionIn,
    align: 'left',
  });

  safeText(g, 'LoRA', barX - 24, bar2Y + 20, 24, 'anchor', {color: P.cyan, a: barA, align: 'right', weight: 700});
  // Exact 1/50th of 1200px = 24px!
  g.gradRect([barX, bar2Y, 24 * ease(barA), 38], P.cyan, P.gold, {
    dir: 'x',
    line: P.gold,
    st: 1.8,
    a: barA,
    glow: 10 * badge50In,
    main: true,
  });
  safeText(g, '20,000', barX + 46, bar2Y + 20, 24, 'number', {
    color: P.cyan,
    a: barA * twentyKIn,
    align: 'left',
  });
  safeText(g, '50× Reduction', barX + 210, bar2Y + 20, 36, 'number', {
    color: P.gold,
    a: badge50In,
    align: 'left',
    weight: 700,
  });
};

// ===========================================================================
// s49: Three Subtle Mathematical Details (Zero Init · Full Rank · Low-Rank Bias)
// ===========================================================================
const s49: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const col1In = onAt(b, 330, 48);
  const col2In = onAt(b, 1170, 48);
  const col3In = onAt(b, 2010, 48);

  // Active column spotlighting (subtle dimming of non-active columns, zero boxes!)
  const a1 = intro * mix(0.45, 1, col1In) * mix(1, 0.72, col2In);
  const a2 = intro * mix(0.28, 1, col2In) * mix(1, 0.78, col3In);
  const a3 = intro * mix(0.25, 1, col3In);

  // Subtle vertical hairlines dividing the 3 borderless demonstrations
  g.line([660, 120, 660, 810], P.axis, 1.3, intro * 0.45, false, false, true);
  g.line([1260, 120, 1260, 810], P.axis, 1.3, intro * 0.45, false, false, true);

  // --- COLUMN 1 (cx=355): Zero Initialization (B = 0, A random -> BA = 0) ---
  const c1 = 355;
  safeText(g, 'Zero Init', c1, 108, 28, 'anchor', {color: P.cyan, a: a1, weight: 700});

  // Dashed empty B = 0 tall rectangle (generous inner padding around B = 0)
  g.rect([184, 200, 96, 210], P.gold, 2.2, a1 * 0.9, true, true);
  g.tex(`B = 0`, 232, 305, 24, 'formula', {color: P.gold, a: a1});

  // Multiplication dot
  g.tex(`\\times`, 308, 305, 28, 'formula', {color: P.gloss, a: a1});

  // Random speckled wide matrix A
  const ax0 = 338;
  const ay0 = 266;
  const aw = 180;
  const ah = 78;
  g.rect([ax0, ay0, aw, ah], P.green, 2.0, a1 * 0.9, true);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 6; c++) {
      const rnd = 0.25 + 0.65 * Math.abs(Math.sin((r + 1) * 3.7 + (c + 1) * 5.3));
      g.data([ax0 + 6 + c * 28, ay0 + 6 + r * 22, 22, 16], P.green, a1 * rnd * 0.85);
    }
  }
  g.tex(`A \\sim \\mathcal{N}`, ax0 + aw * 0.5, ay0 - 24, 23, 'formula', {color: P.green, a: a1});

  // Arrow down to exact pretrained identity map
  const initResA = a1 * onAt(b, 710, 45);
  g.line([c1, 430, c1, 498], P.cyan, 2.8, initResA, true);
  g.gradRect([225, 512, 260, 76], P.blue, P.cyan, {
    dir: 'x',
    line: P.lightCyan,
    st: 2.0,
    a: initResA * 0.85,
    main: true,
  });
  g.tex(`h = W_0 x`, c1, 550, 30, 'formula', {color: P.white, a: initResA});

  g.tex(`\\textcolor{${P.gold}}{B}\\textcolor{${P.green}}{A} = 0`, c1, 668, 30, 'formula', {
    a: a1 * onAt(b, 730, 42),
    write: onAt(b, 730, 48),
  });
  safeText(g, 'Exact Pretrained Start', c1, 742, 23, 'gloss', {
    color: P.lightCyan,
    a: a1 * onAt(b, 950, 42),
  });

  // --- COLUMN 2 (cx=960): Full-Rank Final Matrix (Singular Value Spectrum) ---
  const c2 = 960;
  safeText(g, 'Full-Rank Sum', c2, 108, 28, 'anchor', {color: P.green, a: a2, weight: 700});

  const sAx = createAxes2D({
    x0: 730,
    y0: 575,
    x1: 1190,
    y1: 215,
    xRange: [0, 13],
    yRange: [0, 1.15],
  });
  drawAxes2D(g, sAx, {a: a2 * 0.8, gridAlpha: 0.12, main: true});
  g.tex(`\\sigma_i`, 706, 224, 24, 'formula', {color: P.gloss, a: a2, align: 'right'});

  const addDeltaT = ease(onAt(b, 1330, 120));
  const fullRankSvs = [0.78, 0.72, 0.66, 0.59, 0.53, 0.48, 0.44, 0.39, 0.35, 0.31, 0.27, 0.24];
  const deltaBoost = [0.24, 0.19, 0.14, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < fullRankSvs.length; i++) {
    const bx = sAx.px(i + 0.65);
    const bw = 22;
    const baseY = sAx.py(fullRankSvs[i]);
    const baseH = sAx.y0 - baseY;
    g.gradRect([bx, baseY, bw, baseH], P.blue, P.cyan, {
      dir: 'y',
      line: P.lightCyan,
      st: 1.2,
      a: a2 * 0.9,
      main: true,
    });
    if (deltaBoost[i] > 0 && addDeltaT > 0.01) {
      const topY = sAx.py(fullRankSvs[i] + deltaBoost[i] * addDeltaT);
      const boostH = baseY - topY;
      g.gradRect([bx, topY, bw, boostH], P.gold, P.orange, {
        dir: 'y',
        line: P.gold,
        st: 1.4,
        a: a2 * addDeltaT,
        glow: 8,
        main: false,
      });
    }
  }

  g.tex(`\\mathrm{rank}(\\textcolor{${P.cyan}}{W_0} + \\textcolor{${P.gold}}{\\Delta W}) = d`, c2, 668, 29, 'formula', {
    a: a2 * onAt(b, 1540, 42),
    write: onAt(b, 1540, 52),
  });
  safeText(g, 'Only Change Is Low-Rank', c2, 742, 23, 'gloss', {
    color: P.gold,
    a: a2 * onAt(b, 1840, 42),
  });

  // --- COLUMN 3 (cx=1565): Distinct A and B -> Low-Rank Bias, Not Symmetry ---
  const c3 = 1565;
  safeText(g, 'Low-Rank Bias', c3, 108, 28, 'anchor', {color: P.purple, a: a3, weight: 700});

  // Two distinct independent vector angles producing an asymmetric 5x5 outer product
  const vCx = 1420;
  const vCy = 325;
  drawRing(g, vCx, vCy, 88, P.axis, {st: 1.4, a: a3 * 0.55, glow: 0});
  // Independent vector b (gold)
  g.line([vCx, vCy, vCx + 72, vCy - 42], P.gold, 3.6, a3, true, true, false, 8);
  g.tex(`b_1`, vCx + 92, vCy - 50, 24, 'formula', {color: P.gold, a: a3});
  // Independent vector a (purple/cyan at completely different direction)
  g.line([vCx, vCy, vCx - 26, vCy - 80], P.purple, 3.6, a3, true, true, false, 8);
  g.tex(`a_1`, vCx - 44, vCy - 92, 24, 'formula', {color: P.purple, a: a3});

  // Asymmetric 5x5 product block b_1 a_1^T on the right of col 3
  const asymX = 1565;
  const asymY = 232;
  const aCell = 38;
  const bVec = [0.95, 0.55, -0.25, -0.75, 0.4];
  const aVec = [0.3, -0.85, 0.9, 0.45, -0.6];
  g.rect([asymX - 4, asymY - 4, aCell * 5 + 8, aCell * 5 + 8], P.purple, 1.8, a3 * 0.78, true);
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const v = bVec[r] * aVec[c];
      const col = v >= 0 ? P.gold : P.purple;
      g.data([asymX + c * aCell + 2, asymY + r * aCell + 2, aCell - 4, aCell - 4], col, a3 * (0.2 + 0.72 * Math.abs(v)));
    }
  }
  // Highlight two off-diagonal mirrored cells (0,1) vs (1,0) to prove asymmetry
  g.rect([asymX + 1 * aCell + 1, asymY + 0 * aCell + 1, aCell - 2, aCell - 2], P.white, 2.2, a3 * onAt(b, 2240, 42));
  g.rect([asymX + 0 * aCell + 1, asymY + 1 * aCell + 1, aCell - 2, aCell - 2], P.white, 2.2, a3 * onAt(b, 2240, 42));

  // Diagonal dashed symmetry line showing mirrored entries differ
  g.line([asymX, asymY, asymX + aCell * 5, asymY + aCell * 5], P.white, 1.3, a3 * 0.45, false, false, true);

  g.tex(`\\textcolor{${P.gold}}{B} \\neq \\textcolor{${P.purple}}{A}^{\\top}`, c3, 542, 30, 'formula', {
    a: a3 * onAt(b, 2220, 42),
    write: onAt(b, 2220, 48),
  });
  g.tex(`(\\Delta W)_{ij} \\neq (\\Delta W)_{ji}`, c3, 668, 27, 'formula', {
    color: P.gloss,
    a: a3 * onAt(b, 2320, 42),
  });
  safeText(g, 'No Symmetry Bias', c3, 742, 23, 'gloss', {
    color: P.purple,
    a: a3 * onAt(b, 2440, 40),
  });
};

// ===========================================================================
// s50: Question #4 — Does 50x Fewer Params Mean Huge Training Compute Savings?
// (holdFrames = 180 -> engine renders #FFD43B countdown arc at (960, 831)!)
// Keep (880..1040, 770..885) 100% CLEAN & freeze motion at f >= 2297!
// ===========================================================================
function drawGauge(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  needleFrac: number, // 0 = left (1x), 1 = right (50x myth)
  accent: string,
  title: string,
  subLabel: string,
  a: number,
  subA: number,
): void {
  if (a <= 0.01) return;
  const startAng = Math.PI * 1.12;
  const endAng = -Math.PI * 0.12;
  const segs = 36;
  const track: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(startAng, endAng, i / segs);
    track.push([cx + Math.cos(th) * r, cy - Math.sin(th) * r]);
  }
  g.path(track, P.axis, 8, a * 0.5, true);

  // Colored active arc up to needle
  const actPts: Point[] = [];
  const u = clamp(needleFrac);
  const actSegs = Math.max(4, Math.round(segs * u));
  for (let i = 0; i <= actSegs; i++) {
    const th = mix(startAng, mix(startAng, endAng, u), i / actSegs);
    actPts.push([cx + Math.cos(th) * r, cy - Math.sin(th) * r]);
  }
  if (actPts.length >= 2) {
    g.path(actPts, accent, 8, a * 0.9, false, false, 10);
  }

  // Crisp radial ticks (5 ticks along arc)
  for (let k = 0; k <= 4; k++) {
    const th = mix(startAng, endAng, k / 4);
    g.line(
      [cx + Math.cos(th) * (r - 14), cy - Math.sin(th) * (r - 14), cx + Math.cos(th) * (r + 8), cy - Math.sin(th) * (r + 8)],
      P.gloss,
      2.0,
      a * 0.78,
    );
  }
  safeText(g, '1×', cx - r - 10, cy + 72, 20, 'number', {color: P.gloss, a: a * 0.85});
  safeText(g, '50×?', cx + r + 14, cy + 72, 20, 'number', {color: accent, a: a * 0.92});

  // Sweeping needle
  const nAng = mix(startAng, endAng, u);
  const nLen = r - 24;
  g.line([cx, cy, cx + Math.cos(nAng) * nLen, cy - Math.sin(nAng) * nLen], P.white, 4.0, a, true, false, false, 8);
  drawGlowDot(g, cx, cy, 10, accent, {a, glow: 10});

  // Floating '?' cleanly below pivot (never behind the needle!)
  safeText(g, '?', cx, cy + 48, 42, 'question', {color: P.gold, a: a * subA, weight: 700});

  // Gauge title above & myth sub-label below (strictly y <= 635!)
  safeText(g, title, cx, cy - r - 48, 28, 'anchor', {color: accent, a, weight: 700});
  safeText(g, subLabel, cx, cy + 104, 24, 'gloss', {color: P.gloss, a: a * subA});
}

const s50: Draw = (g, b) => {
  // Clamp frame during post-speech thinking hold so 60-frame static-shimmer = 0!
  const f = Math.min(b.frame, 2297);
  const intro = ease(f / 28);
  const recapIn = ease((f - 420) / 48);
  const mythIn = ease((f - 1170) / 54);
  const flopsIn = ease((f - 1390) / 54);
  const memIn = ease((f - 1540) / 54);
  const traceIn = ease((f - 1720) / 52);

  // --- LEFT VERIFIED FACT: 50x Fewer Trainable Params + Compact Forward/Backward Diagram ---
  const lx = 415;
  g.rect([120, 130, 590, 560], P.cyan, 2.0, intro * 0.62, true);
  safeText(g, '50×', lx, 198, 66, 'number', {color: P.cyan, a: intro * mix(0.45, 1, recapIn), weight: 700});
  safeText(g, 'Fewer Trainable Params', lx, 264, 25, 'anchor', {
    color: P.lightCyan,
    a: intro * recapIn,
    weight: 700,
  });
  g.tex(`1{,}000{,}000 \\to 20{,}000`, lx, 318, 28, 'formula', {
    color: P.gloss,
    a: intro * ease((f - 760) / 44),
  });

  // Mini LoRA schematic inside left frame showing Frozen W_0 & Low-Rank B A + Forward/Backward traces
  g.gradRect([185, 420, 210, 140], P.blue, P.cyan, {
    dir: 'y',
    line: P.lightCyan,
    st: 2.0,
    a: intro * 0.85,
    main: true,
  });
  g.tex(`W_0`, 290, 490, 34, 'formula', {color: P.white, a: intro});
  drawLockBadge(g, 220, 450, 28, P.white, intro * ease((f - 960) / 42));

  g.gradRect([465, 420, 180, 58], P.gold, P.orange, {
    dir: 'x',
    line: P.gold,
    st: 1.8,
    a: intro * 0.85,
    main: true,
  });
  g.tex(`B`, 555, 449, 28, 'formula', {color: P.white, a: intro});
  g.gradRect([465, 502, 180, 58], P.green, P.cyan, {
    dir: 'x',
    line: P.green,
    st: 1.8,
    a: intro * 0.85,
    main: true,
  });
  g.tex(`A`, 555, 531, 28, 'formula', {color: P.white, a: intro});

  // Forward (cyan right) & Backward (coral left) pass traces light up at f=1720
  g.line([175, 610, 655, 610], P.cyan, 3.0, intro * (0.35 + 0.65 * traceIn), true, false, false, 8 * traceIn);
  safeText(g, 'Forward Pass', 415, 592, 20, 'gloss', {color: P.cyan, a: intro * traceIn});
  g.line([655, 652, 175, 652], P.coral, 3.0, intro * traceIn, true, false, true, 8 * traceIn);
  safeText(g, 'Backward Pass', 415, 672, 20, 'gloss', {color: P.coral, a: intro * traceIn});

  // --- CENTER QUESTION BEAM (Branching from Verified Fact to Two Systems Gauges) ---
  g.bezier([716, 410], [820, 410], [860, 410], [998, 410], P.gold, {
    st: 3.4,
    a: mythIn * 0.9,
    t: mythIn,
    arrow: true,
    glow: 10,
  });
  safeText(g, '?', 858, 355, 56, 'question', {color: P.gold, a: mythIn, weight: 700});

  // --- RIGHT DUAL MYSTERY GAUGES (bottom strictly y <= 630 -> massive clearance above (960, 831)!) ---
  // Needles smoothly sweep toward 50x myth, then pull back into uncertain middle during traceIn, frozen cleanly by f=2250
  const flopsNeedle = mix(0.18, 0.88, ease((f - 1390) / 140)) - 0.36 * ease((f - 1780) / 280);
  const memNeedle = mix(0.18, 0.88, ease((f - 1540) / 140)) - 0.32 * ease((f - 1840) / 280);

  drawGauge(
    g,
    1205,
    465,
    138,
    flopsNeedle,
    P.gold,
    'Training FLOPs?',
    '50× Faster?',
    intro * mix(0.28, 1, flopsIn),
    flopsIn,
  );
  drawGauge(
    g,
    1605,
    465,
    138,
    memNeedle,
    P.purple,
    'GPU Memory?',
    '50× Less Memory?',
    intro * mix(0.28, 1, memIn),
    memIn,
  );

  // Clean question prompt strictly above y = 740 so (880..1040, 770..885) stays 100% open for #FFD43B timer!
  g.text('Does Freezing', 878, 738, 28, 'question', {color: P.gold, a: traceIn, align: 'right', weight: 700});
  g.tex('W_0', 912, 738, 30, 'formula', {color: P.cyan, a: traceIn, align: 'center'});
  g.text('Cut Training Compute?', 946, 738, 28, 'question', {color: P.gold, a: traceIn, align: 'left', weight: 700});
};

export const part2Scenes: Record<string, Draw> = {
  s46_choosing_subset_vs_low_rank: s46,
  s47_lora_matrix_factorization: s47,
  s48_lora_parameter_count_50x: s48,
  s49_lora_zero_init_full_rank: s49,
  s50_lora_compute_myth_question: s50,
};
