// CS229-L12 Act 1 Scenes s01..s05 (True 3B1B v4 Gold Standard · 100% Pure English · Zero CJK).
import {
  drawAxes3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
} from '../../cinema3d';
import {
  createAxes2D,
  drawAxes2D,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  onAt,
  phaseSwap,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {drawDiffusionSnapshot, drawEllipse, makeRng, randn} from './helpers';

// ---------------------------------------------------------------------------
// Precomputed deterministic data for s01..s05
// ---------------------------------------------------------------------------

// s02: 3D multimodal density p_data(x) with 3 Gaussian modes
function pDataSurface(u: number, v: number): number {
  const g1 = 1.48 * Math.exp(-((u + 0.95) ** 2 + (v + 0.55) ** 2) / 0.42);
  const g2 = 1.72 * Math.exp(-((u - 0.65) ** 2 + (v - 0.45) ** 2) / 0.52);
  const g3 = 1.15 * Math.exp(-((u - 0.25) ** 2 + (v + 1.05) ** 2) / 0.36);
  return g1 + g2 + g3;
}

const S02_SAMPLES: readonly {u: number; v: number; col: string; t0: number}[] = (() => {
  const rng = makeRng(22902);
  const centers: [number, number, string][] = [
    [-0.95, -0.55, P.gold],
    [0.65, 0.45, P.cyan],
    [0.25, -1.05, P.green],
  ];
  const pts: {u: number; v: number; col: string; t0: number}[] = [];
  for (let i = 0; i < 24; i++) {
    const [cu, cv, col] = centers[i % 3];
    pts.push({
      u: cu + randn(rng) * 0.34,
      v: cv + randn(rng) * 0.34,
      col,
      t0: 460 + i * 24,
    });
  }
  return pts;
})();

// s05: deterministic 2D Gaussian halo samples around shrunken tip
const S05_HALO_PTS: readonly {dx: number; dy: number; col: string; delay: number}[] = (() => {
  const rng = makeRng(22905);
  const pts: {dx: number; dy: number; col: string; delay: number}[] = [];
  for (let i = 0; i < 42; i++) {
    const dx = randn(rng);
    const dy = randn(rng);
    const r = Math.hypot(dx, dy);
    if (r > 2.35) continue;
    pts.push({
      dx,
      dy,
      col: r < 1.05 ? P.lightCyan : P.cyan,
      delay: (i / 42) * 120,
    });
  }
  return pts;
})();

// ---------------------------------------------------------------------------
// s01: Diffusion Models Overview — EM / ELBO Hub Unfurling 4 Vector Domains
// ---------------------------------------------------------------------------
export function paintS01(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  if (intro <= 0) return;

  // Left-center EM / ELBO glowing ring hub
  const hx = 365;
  const hy = 455;
  const ringR = 128;
  const hubA = intro;

  // Concentric geometric rings (main apparatus anchor on left)
  drawRing(g, hx, hy, ringR, P.gold, {st: 3.6, a: hubA * 0.92, glow: 14, segs: 56, main: true});
  drawRing(g, hx, hy, ringR - 26, P.cyan, {st: 2.0, a: hubA * 0.58, glow: 6, segs: 48, main: false});
  drawEllipse(g, hx, hy, ringR + 22, ringR + 22, P.axis, {st: 1.4, a: hubA * 0.45, dashed: true, main: false});

  // Smooth orbital EM ticks along the outer ring (settle cleanly by f=1000)
  const emA = hubA * onAt(b, 460, 40);
  if (emA > 0) {
    const rot = mix(0, Math.PI * 0.65, ease(b.frame / 1150));
    for (let i = 0; i < 6; i++) {
      const th = rot + (i / 6) * Math.PI * 2;
      const px = hx + Math.cos(th) * (ringR + 22);
      const py = hy + Math.sin(th) * (ringR + 22);
      drawGlowDot(g, px, py, 4.5, P.gold, {a: emA * 0.85, glow: 8});
    }
  }

  // Hub text & ELBO formula (clean phaseSwap from title to EM -> ELBO)
  const titleA = hubA * onAt(b, 48, 36);
  g.text('Diffusion Models', hx, hy - 186, 32, 'anchor', {
    color: P.white,
    a: titleA,
    weight: 700,
  });

  const emTextA = hubA * onAt(b, 468, 36);
  g.tex('\\text{EM}', hx, hy - 34, 30, 'formula', {
    color: P.gold,
    a: emTextA * 0.92,
    write: onAt(b, 468, 42),
  });

  const elboA = hubA * onAt(b, 828, 36);
  g.tex('\\mathcal{L}_{\\text{ELBO}}', hx, hy + 24, 38, 'formula', {
    color: P.lightCyan,
    a: elboA,
    write: onAt(b, 828, 48),
    glow: 8,
  });
  g.line([hx - 48, hy - 6, hx + 48, hy - 6], P.axis, 1.5, elboA * 0.7, false, false);

  // Subtle vertical domain spine coordinates on the right half
  const startX = hx + ringR + 24;
  const domX = 1020;
  const domW = 690;

  // Domain 1: Images (top, y=96..256)
  const imgFil = onAt(b, 1080, 75);
  const imgA = hubA * onAt(b, 1120, 45);
  if (imgFil > 0) {
    g.bezier([startX, hy - 42], [720, hy - 120], [770, 176], [domX - 18, 176], P.cyan, {
      st: 3.0,
      a: hubA * 0.9,
      t: imgFil,
      arrow: imgFil > 0.92,
      glow: 10,
      main: true,
    });
  }
  if (imgA > 0) {
    const bx = domX;
    const by = 96;
    const bh = 160;
    g.rect([bx, by, domW, bh], P.cyan, 1.8, imgA * 0.75, true, false, 4);
    // Crisp 6x6 stylized geometric pixel grid on the left of the card
    drawDiffusionSnapshot(g, bx + 92, by + 80, 126, 0, imgA, {
      borderColor: P.lightCyan,
      borderGlow: 6,
      main: false,
    });
    // Pixel channel bars beside the snapshot
    const barX = bx + 188;
    const cols = [P.coral, P.green, P.cyan];
    const barW = [210, 170, 245];
    for (let k = 0; k < 3; k++) {
      const yRow = by + 40 + k * 34;
      g.gradRect([barX, yRow, barW[k] * imgA, 16], cols[k], P.blue, {
        dir: 'x',
        line: cols[k],
        st: 1,
        a: imgA * 0.78,
        main: false,
      });
    }
    g.text('Images', bx + domW - 28, by + 80, 30, 'anchor', {
      color: P.white,
      a: imgA,
      align: 'right',
      weight: 700,
    });
  }

  // Domain 2: Video (second row, y=282..442)
  const vidFil = onAt(b, 1445, 70);
  const vidA = hubA * onAt(b, 1485, 45);
  if (vidFil > 0) {
    g.bezier([startX, hy - 14], [730, hy - 42], [780, 362], [domX - 18, 362], P.lightCyan, {
      st: 3.0,
      a: hubA * 0.9,
      t: vidFil,
      arrow: vidFil > 0.92,
      glow: 10,
      main: true,
    });
  }
  if (vidA > 0) {
    const bx = domX;
    const by = 282;
    const bh = 160;
    g.rect([bx, by, domW, bh], P.lightCyan, 1.8, vidA * 0.75, true, false, 4);
    // 4-frame cinema filmstrip with smoothly rolling orb trajectory
    const phase = clamp((b.frame - 1485) / 900);
    for (let k = 0; k < 4; k++) {
      const fx = bx + 26 + k * 116;
      const fy = by + 30;
      const fw = 98;
      const fh = 100;
      g.rect([fx, fy, fw, fh], P.blue, 1.5, vidA * 0.85, false, false);
      // Sprocket ticks
      g.line([fx + 10, fy - 7, fx + 24, fy - 7], P.axis, 2, vidA * 0.7, false, false);
      g.line([fx + fw - 24, fy - 7, fx + fw - 10, fy - 7], P.axis, 2, vidA * 0.7, false, false);
      g.line([fx + 10, fy + fh + 7, fx + 24, fy + fh + 7], P.axis, 2, vidA * 0.7, false, false);
      g.line([fx + fw - 24, fy + fh + 7, fx + fw - 10, fy + fh + 7], P.axis, 2, vidA * 0.7, false, false);
      // Evolving wave & glowing orb inside each frame
      const tVal = (k + phase * 1.4) * 0.72;
      const ox = fx + 18 + ((k * 0.24 + phase * 0.35) % 0.72) * (fw - 28);
      const oy = fy + fh * 0.52 - Math.sin(tVal) * 22;
      const wavePts: Point[] = [];
      for (let s = 0; s <= 12; s++) {
        const u = s / 12;
        wavePts.push([fx + 8 + u * (fw - 16), fy + fh * 0.55 - Math.sin(u * Math.PI * 2 + k * 0.85) * 18]);
      }
      g.path(wavePts, P.cyan, 1.8, vidA * 0.75, false, false);
      drawGlowDot(g, ox, oy, 6.5, P.gold, {a: vidA * 0.95, glow: 8});
    }
    g.text('Video', bx + domW - 28, by + 80, 30, 'anchor', {
      color: P.white,
      a: vidA,
      align: 'right',
      weight: 700,
    });
  }

  // Domain 3: Robotics VLA (third row, y=468..628)
  const robFil = onAt(b, 1620, 75);
  const robA = hubA * onAt(b, 1670, 48);
  if (robFil > 0) {
    g.bezier([startX, hy + 14], [730, hy + 42], [780, 548], [domX - 18, 548], P.green, {
      st: 3.0,
      a: hubA * 0.9,
      t: robFil,
      arrow: robFil > 0.92,
      glow: 10,
      main: true,
    });
  }
  if (robA > 0) {
    const bx = domX;
    const by = 468;
    const bh = 160;
    g.rect([bx, by, domW, bh], P.green, 1.8, robA * 0.75, true, false, 4);
    // Articulated 3-link robotic arm tracing continuous action trajectory
    const reach = ease((b.frame - 1720) / 360);
    const base: Point = [bx + 54, by + 132];
    const th1 = mix(-1.25, -0.78, reach);
    const th2 = mix(0.65, 0.28, reach);
    const j1: Point = [base[0] + Math.cos(th1) * 78, base[1] + Math.sin(th1) * 78];
    const j2: Point = [j1[0] + Math.cos(th1 + th2) * 74, j1[1] + Math.sin(th1 + th2) * 74];
    const eff: Point = [j2[0] + 46, j2[1] - 12];
    // Continuous trajectory curve ahead of end-effector
    const trajPts: Point[] = [];
    for (let s = 0; s <= 24; s++) {
      const u = s / 24;
      trajPts.push([
        mix(eff[0], bx + 448, u),
        eff[1] - Math.sin(u * Math.PI) * 42 + u * 26,
      ]);
    }
    g.path(trajPts, P.green, 2.8, robA * 0.88, false, false, 8);
    // Waypoint dots along trajectory
    for (const frac of [0.25, 0.5, 0.75, 1.0]) {
      const idx = Math.min(trajPts.length - 1, Math.round(frac * 24));
      drawGlowDot(g, trajPts[idx][0], trajPts[idx][1], frac === 1 ? 7 : 4.5, frac === 1 ? P.gold : P.green, {
        a: robA * 0.92,
        glow: 8,
      });
    }
    // Arm links & joints
    g.line([bx + 26, by + 132, bx + 84, by + 132], P.gloss, 3, robA * 0.8, false, false);
    g.line([base[0], base[1], j1[0], j1[1]], P.white, 4.2, robA * 0.92, false, false);
    g.line([j1[0], j1[1], j2[0], j2[1]], P.lightCyan, 3.6, robA * 0.92, false, false);
    g.line([j2[0], j2[1], eff[0], eff[1]], P.gold, 3.0, robA * 0.95, false, false);
    drawGlowDot(g, base[0], base[1], 6, P.gloss, {a: robA, glow: 0});
    drawGlowDot(g, j1[0], j1[1], 6.5, P.cyan, {a: robA, glow: 6});
    drawGlowDot(g, j2[0], j2[1], 6, P.cyan, {a: robA, glow: 6});
    drawGlowDot(g, eff[0], eff[1], 6.5, P.gold, {a: robA, glow: 10});

    g.text('Robotics VLA', bx + domW - 28, by + 80, 28, 'anchor', {
      color: P.white,
      a: robA,
      align: 'right',
      weight: 700,
    });
  }

  // Domain 4: Parallel Language (bottom row, y=654..814)
  const lmFil = onAt(b, 2040, 80);
  const lmA = hubA * onAt(b, 2110, 48);
  if (lmFil > 0) {
    g.bezier([startX, hy + 42], [720, hy + 125], [770, 734], [domX - 18, 734], P.gold, {
      st: 3.0,
      a: hubA * 0.9,
      t: lmFil,
      arrow: lmFil > 0.92,
      glow: 10,
      main: true,
    });
  }
  if (lmA > 0) {
    const bx = domX;
    const by = 654;
    const bh = 160;
    g.rect([bx, by, domW, bh], P.gold, 1.8, lmA * 0.75, true, false, 4);

    // Top row: dim sequential autoregressive token chain (lighting one by one)
    const arProg = clamp((b.frame - 2200) / 480) * 6;
    for (let k = 0; k < 6; k++) {
      const tx = bx + 34 + k * 66;
      const ty = by + 26;
      const lit = ease(arProg - k);
      g.rect([tx, ty, 44, 34], P.axis, 1.5, lmA * (0.35 + 0.35 * lit), false, false);
      if (lit > 0.05) {
        g.data([tx + 3, ty + 3, 38, 28], P.gloss, lmA * lit * 0.38, 0);
      }
      if (k < 5) {
        g.line([tx + 46, ty + 17, tx + 64, ty + 17], P.axis, 1.5, lmA * 0.45, true, false);
      }
    }
    g.text('Sequential', bx + 448, by + 43, 20, 'gloss', {
      color: P.gloss,
      a: lmA * 0.65,
      align: 'left',
    });

    // Bottom row: glowing parallel diffusion tokens pulsing simultaneously
    const parOn = onAt(b, 2410, 42);
    for (let k = 0; k < 6; k++) {
      const tx = bx + 34 + k * 66;
      const ty = by + 92;
      g.gradRect([tx, ty, 44, 40], P.cyan, P.green, {
        dir: 'y',
        line: P.gold,
        st: 1.8,
        a: lmA * (0.28 + 0.72 * parOn),
        glow: 10 * parOn,
        main: false,
      });
    }
    g.text('Parallel LM', bx + domW - 28, by + 112, 28, 'anchor', {
      color: P.gold,
      a: lmA * (0.55 + 0.45 * parOn),
      align: 'right',
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// s02: Supervised x -> y vs 3D Multimodal p_data(x) & Diffusion Timeline
// ---------------------------------------------------------------------------
export function paintS02(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  if (intro <= 0) return;

  // Left zone: Supervised mapping x -> y (bright early, dims gently when pivoting to p_data)
  const supDim = mix(1, 0.32, onAt(b, 290, 65));
  const supA = intro * supDim;
  const lx0 = 135;
  const lx1 = 495;
  const ly = 365;

  if (supA > 0) {
    // Input space circle x and output label circle y
    drawRing(g, lx0 + 68, ly, 62, P.gloss, {st: 2.6, a: supA * 0.88, glow: 6, main: true});
    drawRing(g, lx1 - 42, ly, 46, P.gold, {st: 2.6, a: supA * 0.88, glow: 6, main: true});
    g.bezier([lx0 + 136, ly], [lx0 + 215, ly - 38], [lx1 - 165, ly - 38], [lx1 - 94, ly], P.gold, {
      st: 3.2,
      a: supA * 0.92,
      t: onAt(b, 60, 50),
      arrow: true,
      glow: 8,
      main: true,
    });
    g.tex('x', lx0 + 68, ly, 38, 'formula', {color: P.white, a: supA, write: 1});
    g.tex('y', lx1 - 42, ly, 38, 'formula', {color: P.gold, a: supA, write: 1});
    g.text('Supervised', (lx0 + lx1) * 0.5 + 12, ly - 122, 26, 'anchor', {
      color: P.gloss,
      a: supA * 0.9,
    });
  }

  // Subtle vertical divider between supervised & generative worlds
  const genA = intro * onAt(b, 270, 55);
  g.line([590, 120, 590, 650], P.axis, 1.4, genA * 0.45, false, false);

  // Right hero: 3D multimodal probability landscape p_data(x) over R^d
  if (genA > 0) {
    const yaw = mix(-0.78, -0.44, ease(b.frame / 2500));
    const cam = makeCam3D({
      yaw,
      pitch: 0.48,
      dist: 7.4,
      cx: 1215,
      cy: 405,
      scale: 880,
      target: [0, 0, 0.35],
    });

    drawGrid3D(g, cam, {
      xRange: [-2.1, 2.1],
      yRange: [-2.1, 2.1],
      z: 0,
      stepX: 0.7,
      stepY: 0.7,
      color: P.blue,
      borderColor: P.cyan,
      a: genA * 0.32,
      borderAlpha: genA * 0.72,
      main: true,
    });

    drawAxes3D(g, cam, {
      xRange: [-2.1, 2.1],
      yRange: [-2.1, 2.1],
      zRange: [0, 2.0],
      origin: [-2.1, -2.1, 0],
      ticks: 4,
      color: P.gloss,
      a: genA * 0.72,
      main: true,
    });

    drawSurface3D(g, cam, pDataSurface, [-2.0, 2.0], [-2.0, 2.0], {
      nu: 18,
      nv: 18,
      color: P.cyan,
      color2: P.purple,
      wireColor: P.lightCyan,
      wireSt: 0.7,
      a: genA * 0.76,
      shadeStrength: 0.52,
      yMaxScreen: 685,
      main: true,
    });

    // Luminous sample dots emerging from the density peaks
    for (const s of S02_SAMPLES) {
      const sp = onAt(b, s.t0, 42);
      if (sp <= 0) continue;
      const zPeak = pDataSurface(s.u, s.v);
      const lift = mix(0.0, 0.28, sp);
      const pr = cam.project([s.u, s.v, zPeak + lift]);
      if (pr.visible && pr.y < 680) {
        drawGlowDot(g, pr.x, pr.y, 5.2 * sp, s.col, {a: genA * sp * 0.95, glow: 10});
      }
    }

    // Equation p_data(x) on R^d (written cleanly before stableFrame 1210)
    g.tex(`\\textcolor{${P.cyan}}{p_{\\text{data}}(x)} \\;\\text{on}\\; \\mathbb{R}^d`, 1215, 104, 38, 'formula', {
      color: P.white,
      a: genA * onAt(b, 990, 36),
      write: onAt(b, 1005, 60),
      glow: 6,
    });
  }

  // Bottom horizontal paradigm timeline (y = 775, well above y = 890)
  const tlA = intro * onAt(b, 1240, 45);
  if (tlA > 0) {
    const ty = 775;
    const tx0 = 200;
    const tx1 = 1720;
    g.line([tx0, ty, tx1, ty], P.axis, 2.0, tlA * 0.65, false, true);

    // Older paradigms dimming softly once diffusion arrives
    const oldDim = mix(1, 0.36, onAt(b, 1650, 60));
    const ganA = tlA * onAt(b, 1380, 36) * oldDim;
    const vaeA = tlA * onAt(b, 1490, 36) * oldDim;
    if (ganA > 0) {
      drawGlowDot(g, 330, ty, 6.5, P.gloss, {a: ganA, glow: 4});
      g.text('GANs', 330, ty + 34, 24, 'gloss', {color: P.gloss, a: ganA});
    }
    if (vaeA > 0) {
      drawGlowDot(g, 520, ty, 6.5, P.gloss, {a: vaeA, glow: 4});
      g.text('VAEs', 520, ty + 34, 24, 'gloss', {color: P.gloss, a: vaeA});
    }

    // Bright gold diffusion milestones illuminating sequentially
    const m1 = tlA * onAt(b, 1940, 40);
    const m2 = tlA * onAt(b, 2120, 40);
    const m3 = tlA * onAt(b, 2265, 40);

    // Luminous gold wave along the diffusion portion of the rail
    const waveEnd = mix(840, 1590, ease((b.frame - 1940) / 380));
    if (m1 > 0) {
      g.line([840, ty, waveEnd, ty], P.gold, 3.4, m1 * 0.92, false, false, false, 10);
    }

    const milestones: [number, string, string, number][] = [
      [840, '2015', 'Sohl-Dickstein', m1],
      [1215, '2020', 'DDPM · Ho et al.', m2],
      [1590, '2021', 'Score SDE · Song et al.', m3],
    ];
    for (const [mx, yr, name, ma] of milestones) {
      if (ma <= 0) continue;
      drawRing(g, mx, ty, 13 * ma, P.gold, {st: 2.4, a: ma * 0.85, glow: 10});
      drawGlowDot(g, mx, ty, 6.5 * ma, P.gold, {a: ma, glow: 12});
      g.text(yr, mx, ty - 34, 24, 'number', {color: P.gold, a: ma, weight: 700});
      g.text(name, mx, ty + 36, 22, 'anchor', {color: P.white, a: ma * 0.95});
    }
  }
}

// ---------------------------------------------------------------------------
// s03: Reverse Denoising Inference Chain x_T -> x_{T-1} -> ... -> x_0
// ---------------------------------------------------------------------------
export function paintS03(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  if (intro <= 0) return;

  const xs = [230, 595, 960, 1325, 1690];
  const cy = 468;
  const sz = 196;

  // Structural top & bottom reverse-chain guide rails (main: true for balanced height at both stableFrames)
  g.line([230, 228, 1690, 228], P.axis, 1.4, intro * 0.35, false, true);
  g.line([230, 725, 1690, 725], P.axis, 1.6, intro * 0.45, false, true);

  // Top-center reverse Markov chain equation (starts after stableFrame 1138, finishes before 2082)
  const revEqA = intro * onAt(b, 1480, 36);
  g.tex(`\\textcolor{${P.cyan}}{p_\\theta(x_{t-1} \\mid x_t)} \\;: \\; x_T \\to x_{T-1} \\to \\cdots \\to x_0`, 960, 134, 40, 'formula', {
    color: P.white,
    a: revEqA,
    write: onAt(b, 1490, 62),
    glow: 6,
  });

  // Clean data point x_0 on left (f=340), pure noise x_T on right (f=840), intermediate snapshots on reverse sweep
  const a0 = intro * onAt(b, 320, 48);
  const aT = intro * onAt(b, 820, 50);
  const aTm1 = intro * onAt(b, 1740, 48);
  const aMid = intro * onAt(b, 1880, 48);
  const a1 = intro * onAt(b, 1980, 48);

  // Subtle dashed standby outlines for intermediate frames so stage geometry is legible early
  for (let i = 1; i <= 3; i++) {
    g.rect([xs[i] - sz * 0.5, cy - sz * 0.5, sz, sz], P.axis, 1.4, intro * 0.28, true, true);
  }

  // Paint the 5 progressive diffusion snapshots
  drawDiffusionSnapshot(g, xs[0], cy, sz, 0.0, a0, {
    borderColor: P.green,
    borderGlow: 10 * onAt(b, 2040, 40),
    seedOffset: 0,
    main: true,
  });
  drawDiffusionSnapshot(g, xs[1], cy, sz, 0.22, a1, {
    borderColor: P.lightCyan,
    borderGlow: 4,
    seedOffset: 1,
    main: true,
  });
  drawDiffusionSnapshot(g, xs[2], cy, sz, 0.52, aMid, {
    borderColor: P.cyan,
    borderGlow: 4,
    seedOffset: 2,
    main: true,
  });
  drawDiffusionSnapshot(g, xs[3], cy, sz, 0.80, aTm1, {
    borderColor: P.cyan,
    borderGlow: 4,
    seedOffset: 3,
    main: true,
  });
  drawDiffusionSnapshot(g, xs[4], cy, sz, 1.0, aT, {
    borderColor: P.gold,
    borderGlow: 8,
    seedOffset: 4,
    main: true,
  });

  // Top-left & top-right distribution anchors (written before stableFrame 1138)
  g.tex(`x_0 \\sim \\textcolor{${P.green}}{p_{\\text{data}}},\\; x_0 \\in \\mathbb{R}^d`, xs[0] + 55, 290, 28, 'formula', {
    color: P.white,
    a: a0,
    write: onAt(b, 430, 56),
  });
  g.tex(`x_T \\sim \\textcolor{${P.gold}}{\\mathcal{N}(0, I)}`, xs[4] - 20, 290, 28, 'formula', {
    color: P.white,
    a: aT,
    write: onAt(b, 990, 56),
  });

  // Glowing cyan reverse Markov arrows stepping right-to-left
  const arrowWindows: [number, number][] = [
    [1680, 75], // x_T -> x_{T-1}
    [1825, 70], // x_{T-1} -> x_t
    [1935, 65], // x_t -> x_1
    [2015, 60], // x_1 -> x_0
  ];
  for (let k = 0; k < 4; k++) {
    const rightIdx = 4 - k;
    const leftIdx = 3 - k;
    const [stFrame, dur] = arrowWindows[k];
    const t = onAt(b, stFrame, dur);
    if (t <= 0) continue;
    const p0: Point = [xs[rightIdx] - sz * 0.5 - 12, cy - 34];
    const p1: Point = [xs[leftIdx] + sz * 0.5 + 12, cy - 34];
    const mx = (p0[0] + p1[0]) * 0.5;
    g.bezier(p0, [mx + 18, cy - 110], [mx - 18, cy - 110], p1, P.cyan, {
      st: 3.4,
      a: intro * 0.94,
      t,
      arrow: t > 0.88,
      glow: 12,
      main: false,
    });
  }

  // Labels beneath each snapshot
  const nodeLabels: {idx: number; latex: string; la: number}[] = [
    {idx: 0, latex: 'x_0', la: a0},
    {idx: 1, latex: 'x_1', la: a1},
    {idx: 2, latex: 'x_t', la: aMid},
    {idx: 3, latex: 'x_{T-1}', la: aTm1},
    {idx: 4, latex: 'x_T', la: aT},
  ];
  for (const {idx, latex, la} of nodeLabels) {
    if (la <= 0) continue;
    g.tex(latex, xs[idx], cy + sz * 0.5 + 40, 30, 'formula', {
      color: idx === 0 ? P.green : idx === 4 ? P.gold : P.lightCyan,
      a: la,
      write: 1,
    });
  }

  // Bottom leftward denoising progress wave
  const sweepT = ease((b.frame - 1660) / 560);
  if (sweepT > 0) {
    const xCur = mix(1690, 230, sweepT);
    g.line([1690, 725, xCur, 725], P.cyan, 3.6, intro * 0.9, true, false, false, 12);
    drawGlowDot(g, xCur, 725, 7, P.cyan, {a: intro, glow: 14});
  }
  g.text('Reverse Denoising', 960, 772, 26, 'anchor', {
    color: P.lightCyan,
    a: intro * onAt(b, 1340, 42),
  });
}

// ---------------------------------------------------------------------------
// s04: Mirror Symmetry of Fig. 14.1 — Forward q (top) & Reverse p_theta (bottom)
// ---------------------------------------------------------------------------
export function paintS04(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  if (intro <= 0) return;

  const xs = [240, 600, 960, 1320, 1680];
  const cy = 472;
  const sz = 152;
  const noiseLevels = [0.0, 0.24, 0.52, 0.80, 1.0];

  // Top-center headline equation with clean phaseSwap before stableFrame 1150
  const swapT = onAt(b, 990, 90);
  const [outA, inA] = phaseSwap(swapT);
  if (outA > 0) {
    g.tex(`\\text{Train } \\textcolor{${P.cyan}}{p_\\theta(x_{t-1} \\mid x_t)} \\;\\text{ so } x_0 \\sim \\textcolor{${P.gold}}{p_{\\text{data}}}`, 960, 118, 38, 'formula', {
      color: P.white,
      a: intro * outA * onAt(b, 120, 36),
      write: onAt(b, 130, 58),
    });
  }
  if (inA > 0) {
    g.tex(`x_0 \\xrightarrow{\\;\\textcolor{${P.coral}}{q}\\;} x_1 \\xrightarrow{\\;\\textcolor{${P.coral}}{q}\\;} x_2 \\xrightarrow{\\;\\textcolor{${P.coral}}{q}\\;} \\cdots \\xrightarrow{\\;\\textcolor{${P.coral}}{q}\\;} x_T`, 960, 118, 40, 'formula', {
      color: P.white,
      a: intro * inA,
      write: 1,
      glow: 6,
    });
  }

  // Central 5 state nodes (always visible, forward coral highlight smoothly crossfades in)
  const fwdReach = ease((b.frame - 1390) / 560);
  for (let i = 0; i < 5; i++) {
    const lit = ease((fwdReach * 4.5 - i + 0.6) / 0.8);
    const baseBorder = i === 0 ? P.green : i === 4 ? P.gold : P.cyan;
    drawDiffusionSnapshot(g, xs[i], cy, sz, noiseLevels[i], intro, {
      borderColor: baseBorder,
      borderGlow: 4,
      seedOffset: i + 10,
      main: true,
    });
    if (i > 0 && i < 4 && lit > 0.01) {
      g.rect([xs[i] - sz * 0.5, cy - sz * 0.5, sz, sz], P.coral, 2.6, intro * lit * 0.95, false, false, 10 * lit);
    }
  }

  // Node symbols directly below each box
  const syms: {latex: string}[] = [{latex: 'x_0'}, {latex: 'x_1'}, {latex: 'x_2'}, {latex: 'x_{T-1}'}, {latex: 'x_T'}];
  for (let i = 0; i < 5; i++) {
    g.tex(syms[i].latex, xs[i], cy + sz * 0.5 + 32, 26, 'formula', {
      color: P.white,
      a: intro * 0.92,
      write: 1,
    });
  }

  // Lower Cyan Reverse Chain p_theta(x_{t-1} | x_t): dims to 0.35 during forward reveal, brightens at end
  const revDim = mix(1.0, 0.36, onAt(b, 930, 60));
  const revRebright = mix(revDim, 0.95, onAt(b, 2180, 65));
  const revA = intro * revRebright;
  for (let k = 0; k < 4; k++) {
    const xR = xs[k + 1] - 28;
    const xL = xs[k] + 28;
    const mx = (xL + xR) * 0.5;
    g.bezier([xR, cy + sz * 0.5 + 56], [mx + 34, 718], [mx - 34, 718], [xL, cy + sz * 0.5 + 56], P.cyan, {
      st: 3.0,
      a: revA,
      t: 1,
      arrow: true,
      glow: 8 * revRebright,
      main: true,
    });
  }
  g.tex(`\\textcolor{${P.cyan}}{p_\\theta(x_{t-1} \\mid x_t)} \\quad \\text{(learned reverse)}`, 960, 774, 30, 'formula', {
    color: P.gloss,
    a: revA,
    write: 1,
  });

  // Upper Coral/Gold Forward Chain q(x_t | x_{t-1}): draws progressively left-to-right
  const fwdRailA = intro * onAt(b, 1080, 45) * (1 - onAt(b, 1190, 40));
  // Subtle guide rail at top for early height balance, fading out cleanly before label appears
  if (fwdRailA > 0) {
    g.line([xs[0], 222, xs[4], 222], P.axis, 1.3, fwdRailA * 0.35, false, true);
  }

  const fwdArcs: [number, number][] = [
    [1460, 85],
    [1640, 80],
    [1760, 75],
    [1860, 75],
  ];
  for (let k = 0; k < 4; k++) {
    const [stFrame, dur] = fwdArcs[k];
    const t = onAt(b, stFrame, dur);
    if (t <= 0) continue;
    const xL = xs[k] + 28;
    const xR = xs[k + 1] - 28;
    const mx = (xL + xR) * 0.5;
    g.bezier([xL, cy - sz * 0.5 - 14], [mx - 34, 246], [mx + 34, 246], [xR, cy - sz * 0.5 - 14], P.coral, {
      st: 3.4,
      a: intro * 0.95,
      t,
      arrow: t > 0.88,
      glow: 12,
      main: true,
    });
    // Noise injection droplet at midpoint when arc reaches destination
    if (t > 0.72) {
      const da = ease((t - 0.72) / 0.28);
      drawGlowDot(g, mx, 276, 5.5 * da, P.gold, {a: intro * da, glow: 10});
    }
  }

  g.tex(`\\textcolor{${P.coral}}{q(x_t \\mid x_{t-1})} \\quad \\text{(fixed forward)}`, 960, 214, 30, 'formula', {
    color: P.gloss,
    a: intro * onAt(b, 1210, 40),
    write: onAt(b, 1220, 56),
  });
}

// ---------------------------------------------------------------------------
// s05: One-Step Forward Transition — Vector Contraction & Isotropic Halo
// ---------------------------------------------------------------------------
export function paintS05(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  if (intro <= 0) return;

  // Top-center single-call explicit sampling equation (written f=1075..1138, done BEFORE stableFrame 1168)
  g.tex(`x_t = \\textcolor{${P.gold}}{\\sqrt{1 - \\beta_t}\\,x_{t-1}} + \\textcolor{${P.cyan}}{\\sqrt{\\beta_t}\\,\\epsilon_t}, \\quad \\epsilon_t \\sim \\mathcal{N}(0, I)`, 960, 112, 40, 'formula', {
    color: P.white,
    a: intro * onAt(b, 1065, 36),
    write: onAt(b, 1075, 62),
    glow: 6,
  });

  // Left-center 2D geometric vector plane (x = 150..1210, y = 215..805)
  const ox = 290;
  const oy = 715;
  const xPrev: Point = [1010, 315]; // original vector x_{t-1}
  const shrinkFrac = 0.80; // visual contraction factor sqrt(1 - beta_t)
  const xShrunk: Point = [
    mix(ox, xPrev[0], shrinkFrac),
    mix(oy, xPrev[1], shrinkFrac),
  ]; // (866, 395)
  const xNext: Point = [988, 286]; // x_t = xShrunk + sqrt(beta_t) * eps_t

  // Minimalist 2D coordinate grid & axes anchored at origin O
  g.line([165, oy, 1185, oy], P.axis, 2.0, intro * 0.72, true, true);
  g.line([ox, 795, ox, 215], P.axis, 2.0, intro * 0.72, true, true);
  for (let gx = 450; gx <= 1130; gx += 170) {
    g.line([gx, 235, gx, 780], P.axis, 1.0, intro * 0.16, false, false);
  }
  for (let gy = 275; gy <= 615; gy += 140) {
    g.line([185, gy, 1165, gy], P.axis, 1.0, intro * 0.16, false, false);
  }
  drawGlowDot(g, ox, oy, 6, P.white, {a: intro * 0.85, glow: 4});
  g.text('0', ox - 24, oy + 24, 22, 'number', {color: P.gloss, a: intro * 0.85});

  // Vector x_{t-1} draws smoothly from origin
  const prevT = onAt(b, 260, 58);
  const prevDim = mix(1.0, 0.38, onAt(b, 510, 55));
  if (prevT > 0) {
    const px = mix(ox, xPrev[0], prevT);
    const py = mix(oy, xPrev[1], prevT);
    g.line([ox, oy, px, py], P.white, 3.2, intro * prevDim, true, true, false, 6 * prevDim);
    drawGlowDot(g, px, py, 6.5, P.white, {a: intro * prevDim, glow: 8 * prevDim});
    if (prevT > 0.8) {
      g.tex('x_{t-1}', xPrev[0] + 46, xPrev[1] + 6, 32, 'formula', {
        color: P.white,
        a: intro * prevDim * ease((prevT - 0.8) / 0.2),
        write: 1,
      });
    }
  }

  // Gold contraction ray from origin to xShrunk (slides back smoothly from xPrev along ray)
  const shrinkT = onAt(b, 490, 85);
  if (shrinkT > 0) {
    const tipX = mix(xPrev[0], xShrunk[0], shrinkT);
    const tipY = mix(xPrev[1], xShrunk[1], shrinkT);
    g.line([ox, oy, tipX, tipY], P.gold, 4.2, intro * 0.96, true, true, false, 12);
    drawGlowDot(g, tipX, tipY, 7.5, P.gold, {a: intro, glow: 14});

    // Contraction bracket along the upper-left side of the shrunk vector
    const brA = intro * onAt(b, 560, 40);
    const nx = -0.48;
    const ny = -0.87;
    const off = 28;
    g.line(
      [xPrev[0] + nx * off, xPrev[1] + ny * off, xShrunk[0] + nx * off, xShrunk[1] + ny * off],
      P.gold,
      2.2,
      brA * 0.85,
      true,
      false,
    );
    g.tex(`\\textcolor{${P.gold}}{\\sqrt{1 - \\beta_t}\\,x_{t-1}}`, 695, 575, 30, 'formula', {
      color: P.gold,
      a: brA,
      write: onAt(b, 575, 55),
    });
  }

  // Isotropic cyan Gaussian noise halo centered at xShrunk
  const haloT = onAt(b, 775, 75);
  if (haloT > 0) {
    const r1 = 88 * haloT;
    const r2 = 152 * haloT;
    drawEllipse(g, xShrunk[0], xShrunk[1], r2, r2, P.blue, {
      st: 1.5,
      a: intro * haloT * 0.42,
      dashed: true,
      main: false,
    });
    drawEllipse(g, xShrunk[0], xShrunk[1], r1, r1, P.cyan, {
      st: 2.6,
      a: intro * haloT * 0.85,
      glow: 10,
      main: true,
    });
    // Deterministic 2D isotropic Gaussian scatter cloud around shrunken tip
    for (const pt of S05_HALO_PTS) {
      const pa = onAt(b, 795 + pt.delay, 36);
      if (pa <= 0) continue;
      const sx = xShrunk[0] + pt.dx * 78;
      const sy = xShrunk[1] + pt.dy * 78;
      if (sy > 215 && sy < 795) {
        g.dot(sx, sy, 3.2, pt.col, intro * pa * 0.62, false, 4);
      }
    }
    // Radius callout sqrt(beta_t)
    const radA = intro * onAt(b, 920, 38);
    g.line([xShrunk[0], xShrunk[1], xShrunk[0] + r1 * 0.92, xShrunk[1] + r1 * 0.39], P.lightCyan, 2.0, radA * 0.85, true, false, true);
    g.tex(`\\textcolor{${P.cyan}}{\\sqrt{\\beta_t}}`, xShrunk[0] + 132, xShrunk[1] + 68, 28, 'formula', {
      color: P.cyan,
      a: radA,
      write: 1,
    });
  }

  // Jitter vector sqrt(beta_t) eps_t & final resultant x_t
  const jitT = onAt(b, 1495, 75);
  if (jitT > 0) {
    const jx = mix(xShrunk[0], xNext[0], jitT);
    const jy = mix(xShrunk[1], xNext[1], jitT);
    g.line([xShrunk[0], xShrunk[1], jx, jy], P.cyan, 3.8, intro * 0.96, true, false, false, 12);
    if (jitT > 0.65) {
      const ra = ease((jitT - 0.65) / 0.35);
      g.line([ox, oy, mix(ox, xNext[0], ra), mix(oy, xNext[1], ra)], P.green, 4.0, intro * ra * 0.94, true, true, false, 12);
      drawGlowDot(g, xNext[0], xNext[1], 8 * ra, P.green, {a: intro * ra, glow: 14});
      g.tex(`\\textcolor{${P.green}}{x_t}`, xNext[0] + 34, xNext[1] - 18, 34, 'formula', {
        color: P.green,
        a: intro * ra,
        write: 1,
      });
    }
  }

  // Right-side beta_t noise schedule gauge (x = 1325..1790, y = 290..750)
  const schedA = intro * onAt(b, 1980, 48);
  if (schedA > 0) {
    const ax = createAxes2D({
      x0: 1355,
      y0: 715,
      x1: 1775,
      y1: 315,
      xRange: [0, 1000],
      yRange: [0, 0.012],
    });
    drawAxes2D(g, ax, {
      a: schedA,
      xTicks: [0, 500, 1000],
      yTicks: [0.004, 0.008, 0.012],
      yFmt: v => v.toFixed(3),
      gridAlpha: 0.16,
      main: true,
    });
    // Linear noise variance schedule from 1e-4 to 1e-2
    drawCurve2D(g, ax, t => 0.0001 + (0.01 - 0.0001) * (t / 1000), {
      color: P.gold,
      st: 3.6,
      a: schedA,
      t: onAt(b, 2030, 70),
      glow: 10,
      main: true,
    });
    // Highlight band [10^-4, 10^-2]
    const yLo = ax.py(0.0001);
    const yHi = ax.py(0.01);
    g.line([ax.x0, yHi, ax.x1, yHi], P.coral, 1.8, schedA * 0.65, false, false, true);
    drawGlowDot(g, ax.px(0), yLo, 5.5, P.gold, {a: schedA, glow: 8});
    drawGlowDot(g, ax.px(1000), yHi, 6.5, P.gold, {a: schedA, glow: 10});

    g.tex('t', ax.x1 + 28, ax.y0 + 4, 24, 'formula', {color: P.gloss, a: schedA, write: 1});
    g.tex(`\\textcolor{${P.gold}}{\\beta_t \\in [10^{-4},\\; 10^{-2}]}`, 1565, 258, 30, 'formula', {
      color: P.gold,
      a: schedA * onAt(b, 2215, 36),
      write: onAt(b, 2225, 56),
    });
  }
}
