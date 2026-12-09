// CS229-L16 Act 6 · Scenes 56–60 (True 3B1B v4 Gold · 100% Pure English Canvas, ZERO CJK).
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  crossfade,
  drawCross,
  drawGlowDot,
  drawRing,
  offAt,
  onAt,
  phaseSwap,
  safeText,
  windowAt,
} from '../../kit';
import {texWithGloss} from '../../instruments';
import {
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {PALETTE as P} from '../../theme/palette';
import {
  drawBezierPulse,
  drawPadlock,
  drawWeightLattice,
} from './helpers';

type Draw = (g: Stage, b: Clock) => void;

// ===========================================================================
// s56: Instruction Tuning Convention (frames=2639, stable=[1216, 2243])
// ===========================================================================
function s56_instruction_tuning_convention(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const citeIn = onAt(b, 420, 44); // Wei et al. 2021@432 & Ouyang et al. 2022@552
  const sumOn = onAt(b, 1074, 40); // summarizing@1074
  const clsOn = onAt(b, 1224, 40); // classifying@1224
  const pyOn = onAt(b, 1520, 40); // Python function@1542
  const genOn = onAt(b, 1890, 52); // Instruction tuning teaches@1914
  const unseenIn = onAt(b, 2120, 48); // executable commands@2160
  const execTrace = onAt(b, 2360, 54); // zero-shot assistant@2418

  // Left Column: 3 Diverse Natural-Language Instruction Tasks (x = 100..560, y = 200..735)
  const cardX = 104;
  const cardW = 452;
  const cardH = 142;
  const cards = [
    {y: 202, title: 'Summarize', color: P.cyan, act: sumOn, sub: 'Paragraph -> 1 Sentence'},
    {y: 396, title: 'Classify', color: P.gold, act: clsOn, sub: 'Billing · Tech · Account'},
    {y: 590, title: 'Write Python', color: P.green, act: pyOn, sub: 'Sort a List'},
  ] as const;

  const coreCx = 920;
  const coreCy = 468;

  for (let i = 0; i < cards.length; i++) {
    const c = cards[i];
    const ca = intro * mix(0.42, 1, c.act);
    g.gradRect([cardX, c.y, cardW, cardH], c.color, P.bg, {
      dir: 'x',
      line: c.color,
      st: 2.0,
      a: ca * 0.28,
      main: true,
    });
    g.rect([cardX, c.y, cardW, cardH], c.color, 2.2, ca * 0.92, true, false, 10 * c.act);
    safeText(g, c.title, cardX + 24, c.y + 34, 24, 'anchor', {
      color: c.color,
      a: ca,
      align: 'left',
      weight: 700,
    });
    safeText(g, c.sub, cardX + 24, c.y + 114, 20, 'gloss', {
      color: P.gloss,
      a: ca * 0.88,
      align: 'left',
    });

    // Pure geometric miniature icons inside each card (no prose clutter)
    const gx = cardX + 250;
    const gy = c.y + 32;
    if (i === 0) {
      // Summarize: 3 dense bars compressing into 1 crisp glowing bar
      g.data([gx, gy + 4, 82, 8], P.gloss, ca * 0.65);
      g.data([gx, gy + 20, 74, 8], P.gloss, ca * 0.65);
      g.data([gx, gy + 36, 86, 8], P.gloss, ca * 0.65);
      g.line([gx + 96, gy + 24, gx + 122, gy + 24], P.cyan, 2.2, ca, true, false);
      g.data([gx + 130, gy + 16, 48, 16], P.cyan, ca, 8 * c.act);
    } else if (i === 1) {
      // Classify: 1 node routing to 3 category dots (middle glowing)
      g.dot(gx + 16, gy + 24, 9, P.gloss, ca * 0.8);
      for (let d = 0; d < 3; d++) {
        const dy = gy + 4 + d * 20;
        const active = d === 1;
        g.line([gx + 26, gy + 24, gx + 112, dy], active ? P.gold : P.axis, active ? 2.4 : 1.4, ca * (active ? 0.95 : 0.55), true, false);
        g.dot(gx + 128, dy, active ? 8 : 6, active ? P.gold : P.axis, ca, false, active ? 10 * c.act : 0);
      }
    } else {
      // Write Python: unsorted bars smoothly permuting into sorted ascending bars
      const rawVals = [0.78, 0.28, 0.94, 0.46, 0.64];
      const sortedVals = [0.28, 0.46, 0.64, 0.78, 0.94];
      for (let k = 0; k < 5; k++) {
        const bh = mix(rawVals[k], sortedVals[k], c.act) * 44;
        g.data([gx + 14 + k * 30, gy + 50 - bh, 18, bh], P.green, ca * 0.9, 6 * c.act);
      }
    }

    // Converging Bezier stream from card right edge into Central SFT Engine
    const p0: Point = [cardX + cardW + 8, c.y + cardH * 0.5];
    const p1: Point = [coreCx - 168, coreCy + (i - 1) * 52];
    const c1: Point = [p0[0] + 95, p0[1]];
    const c2: Point = [p1[0] - 95, p1[1]];
    g.bezier(p0, c1, c2, p1, c.color, {
      st: 2.6,
      a: ca * 0.85,
      t: mix(0.45, 1, c.act),
      arrow: true,
      glow: 8 * c.act,
    });
    const flowWin = windowAt(b, 1050 + i * 160, 2100, 30, 40);
    if (flowWin > 0.01) {
      const pt = ((b.frame - 1050 + i * 33) % 96) / 96;
      drawBezierPulse(g, p0, c1, c2, p1, pt, c.color, intro * flowWin, 6);
    }
  }

  // Center: SFT Instruction Tuning Engine (x = 755..1085, y = 300..635)
  safeText(g, 'Instruction Tuning', coreCx, 198, 28, 'anchor', {
    color: P.white,
    a: intro,
    weight: 700,
  });
  if (citeIn > 0.01) {
    safeText(g, 'Wei et al. 2021 · Ouyang et al. 2022', coreCx, 720, 19, 'source', {
      color: P.gloss,
      a: intro * citeIn * 0.88,
    });
  }
  drawWeightLattice(g, coreCx - 155, coreCy - 155, 310, 310, 5, 5, {
    baseColor: P.blue,
    activeColor: P.gold,
    mixT: Math.max(sumOn * 0.35, genOn),
    wavePhase: clamp(((b.frame - 1600) % 140) / 140),
    waveStrength: windowAt(b, 1650, 2450, 36, 48) * 0.85,
    a: intro,
    main: true,
  });
  drawRing(g, coreCx, coreCy, 48, P.gold, {
    st: 3.0,
    a: intro * mix(0.45, 0.95, genOn),
    glow: 12 * genOn,
  });
  g.tex('\\theta', coreCx, coreCy, 36, 'formula', {
    color: P.white,
    a: intro,
    glow: 8 * genOn,
  });

  // Right Zone: Unseen Test Instruction -> Organized Zero-Shot Execution Trace (x = 1265..1815, y = 202..732)
  const rx = 1270;
  const ry = 202;
  const rw = 540;
  const rh = 530;
  const rightA = intro * mix(0.28, 1, genOn);
  g.rect([rx, ry, rw, rh], P.purple, 2.2, rightA * 0.82, true, true, 6 * unseenIn);
  safeText(g, 'General Zero-Shot Following', rx + rw * 0.5, 168, 24, 'anchor', {
    color: P.lightCyan,
    a: intro * mix(0.32, 1, genOn),
    weight: 700,
  });

  // Bridge from Center Engine -> Right Test Chamber
  const bP0: Point = [coreCx + 162, coreCy];
  const bP1: Point = [rx - 12, coreCy];
  g.line([bP0[0], bP0[1], bP1[0], bP1[1]], P.gold, 3.2, rightA, true, false, false, 10 * unseenIn);

  // Unseen Task Crystal entering top of right chamber (magenta/purple — new color!)
  const unseenY = mix(228, 266, unseenIn);
  const uBoxW = 436;
  const uBoxH = 92;
  const uBoxX = rx + (rw - uBoxW) * 0.5;
  if (unseenIn > 0.01) {
    g.gradRect([uBoxX, unseenY, uBoxW, uBoxH], P.purple, P.bg, {
      dir: 'x',
      line: P.purple,
      st: 2.4,
      a: intro * unseenIn * 0.42,
      main: false,
    });
    g.rect([uBoxX, unseenY, uBoxW, uBoxH], P.magenta, 2.6, intro * unseenIn, false, false, 12);
    safeText(g, 'Unseen Test Instruction', rx + rw * 0.5, unseenY + 34, 23, 'anchor', {
      color: P.white,
      a: intro * unseenIn,
      weight: 700,
    });
    safeText(g, 'Never Seen in SFT Mixture', rx + rw * 0.5, unseenY + 66, 20, 'gloss', {
      color: P.pink,
      a: intro * unseenIn * 0.9,
    });
  }

  // Convention Arrow: Instruction -> Command (tex written cleanly at 2070..2118, done before 2243!)
  const cmdWrite = onAt(b, 2070, 48);
  if (cmdWrite > 0.005) {
    g.line([rx + rw * 0.5, unseenY + uBoxH + 10, rx + rw * 0.5, 444], P.gold, 2.8, intro * unseenIn, true, false, false, 8);
    g.tex(`\\textcolor{${P.magenta}}{\\mathrm{Instruction}} \\longrightarrow \\textcolor{${P.green}}{\\mathrm{Command}}`, rx + rw * 0.5, 476, 26, 'formula', {color: P.white, a: intro * onAt(b, 2060, 24), write: cmdWrite, glow: 6});
  }

  // Organized Glowing Execution Trace at bottom of right chamber (y = 524..696)
  if (execTrace > 0.01) {
    const traceWidths = [350, 405, 310, 380];
    for (let k = 0; k < traceWidths.length; k++) {
      const kt = onAt(b, 2360 + k * 34, 34);
      const ty = 526 + k * 42;
      const tw = traceWidths[k] * kt;
      if (tw > 2) {
        g.gradRect([rx + 56, ty, tw, 24], P.green, P.cyan, {
          dir: 'x',
          line: P.green,
          st: 1.5,
          a: intro * kt * 0.9,
          glow: 8,
          main: false,
        });
      }
    }
    safeText(g, 'Zero-Shot Assistant Response', rx + rw * 0.5, 708, 21, 'anchor', {
      color: P.green,
      a: intro * onAt(b, 2440, 36),
    });
  }
}

// ===========================================================================
// s57: Training vs Inference Clarification (frames=2495, stable=[1150, 2121])
// ===========================================================================
function s57_training_vs_inference_clarification(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const offUpdate = onAt(b, 480, 48); // modifies weights theta@498
  const liveChat = onAt(b, 1002, 48); // ChatGPT@1002
  const lockedWrite = onAt(b, 1464, 44); // not immediately retrain@1452 -> done 1508 (before 2121)
  const stageFocus = onAt(b, 1680, 48); // SFT classically@1716
  const blurBoundary = onAt(b, 2150, 72); // frontier labs increasingly blur@2166 (starts AFTER stableFrame[1]=2121!)

  const neqWrite = onAt(b, 498, 44); // done 542 (before stableFrame[0]=1150)

  // Glowing Vertical Deployment Boundary at x = 1128 (y = 152..760, main:true)
  const boundX = 1128;
  g.line([boundX, 165, boundX, 760], P.white, 2.8, intro * 0.92, false, true, true, 8);
  safeText(g, 'Deploy Checkpoint', boundX, 134, 22, 'anchor', {
    color: P.white,
    a: intro * 0.95,
    weight: 700,
  });

  // -------------------------------------------------------------------------
  // LEFT ZONE: Offline Weight Update (x = 96..1076, y = 215..735)
  // -------------------------------------------------------------------------
  const lx = 96;
  const lw = 980;
  g.rect([lx, 215, lw, 520], P.gold, 2.0, intro * 0.55, true, false);
  safeText(g, 'Offline Weight Update', lx + lw * 0.5, 186, 26, 'anchor', {
    color: P.gold,
    a: intro,
    weight: 700,
  });

  // Stage 1 (Web Pretraining) & Stage 2 (SFT / Instruction)
  const s1X = 136;
  const s1W = 420;
  const s2X = 616;
  const s2W = 420;
  const sY = 264;
  const sH = 176;

  // Classic crisp separation dissolves into blended cyan->green ribbon at blurBoundary
  const sepAlpha = intro * (1 - blurBoundary);
  if (sepAlpha > 0.01) {
    g.gradRect([s1X, sY, s1W, sH], P.blue, P.cyan, {
      dir: 'x',
      line: P.cyan,
      st: 2.2,
      a: sepAlpha * 0.34,
      main: true,
    });
    g.rect([s1X, sY, s1W, sH], P.cyan, 2.4, sepAlpha * 0.92, true, false, 6 * stageFocus);
    g.gradRect([s2X, sY, s2W, sH], P.gold, P.green, {
      dir: 'x',
      line: P.green,
      st: 2.2,
      a: sepAlpha * 0.34,
      main: true,
    });
    g.rect([s2X, sY, s2W, sH], P.green, 2.4, sepAlpha * 0.95, true, false, 8 * Math.max(offUpdate, stageFocus));
    g.line([s1X + s1W + 10, sY + sH * 0.5, s2X - 10, sY + sH * 0.5], P.white, 2.8, sepAlpha * 0.9, true, false);
  }
  if (blurBoundary > 0.01) {
    // Merged continuous Pretraining + Mixed Instruction stream
    g.gradRect([s1X, sY, s2X + s2W - s1X, sH], P.cyan, P.green, {
      dir: 'x',
      line: P.lightCyan,
      st: 2.6,
      a: intro * blurBoundary * 0.42,
      main: true,
    });
    g.rect([s1X, sY, s2X + s2W - s1X, sH], P.lightCyan, 2.6, intro * blurBoundary, true, false, 12);
    // Mixed instruction emerald/gold tokens drifting into early pretraining zone
    for (let k = 0; k < 7; k++) {
      const mx = mix(s2X + 40 + k * 48, s1X + 48 + k * 124, blurBoundary);
      const my = sY + 124 + (k % 2) * 20;
      drawGlowDot(g, mx, my, 6.5, k % 2 === 0 ? P.gold : P.green, {a: intro * blurBoundary, glow: 8});
    }
    safeText(g, 'Mixed Instruction + Pretraining', lx + lw * 0.5, sY + 34, 23, 'anchor', {
      color: P.white,
      a: intro * blurBoundary,
      weight: 700,
    });
  }

  // Labels inside classic boxes (fade smoothly when blurred)
  if (sepAlpha > 0.01) {
    safeText(g, 'Web Pretraining', s1X + s1W * 0.5, sY + 52, 24, 'anchor', {
      color: P.cyan,
      a: sepAlpha,
      weight: 700,
    });
    safeText(g, 'Raw Corpus Tokens', s1X + s1W * 0.5, sY + 104, 20, 'gloss', {
      color: P.gloss,
      a: sepAlpha * 0.88,
    });
    safeText(g, 'SFT Post-Training', s2X + s2W * 0.5, sY + 52, 24, 'anchor', {
      color: P.green,
      a: sepAlpha,
      weight: 700,
    });
    safeText(g, 'Instruction Pairs', s2X + s2W * 0.5, sY + 104, 20, 'gloss', {
      color: P.gloss,
      a: sepAlpha * 0.88,
    });
  }

  // Active Weight Lattice below training pipeline (y = 504..688)
  const wX = 336;
  const wY = 504;
  const wW = 500;
  const wH = 166;
  const trainPulse = windowAt(b, 480, 2420, 36, 48);
  drawWeightLattice(g, wX, wY, wW, wH, 8, 3, {
    baseColor: P.blue,
    activeColor: P.gold,
    mixT: offUpdate,
    wavePhase: clamp(((b.frame - 480) % 130) / 130),
    waveStrength: trainPulse * 0.9,
    a: intro,
    main: true,
  });
  // Downward gradient update arrows from pipeline into weights \theta
  g.line([346, sY + sH + 8, 460, wY - 8], P.cyan, 2.4, intro * 0.85, true, false);
  g.line([826, sY + sH + 8, 712, wY - 8], P.gold, 2.8, intro * mix(0.45, 1, offUpdate), true, false, false, 8 * offUpdate);

  if (neqWrite > 0.005) {
    texWithGloss(g, 'Weights Actively Updated', `\\textcolor{${P.gold}}{\\Delta \\theta \\neq 0}`, lx + lw * 0.5, 704, 22, {
      texSize: 28,
      glossColor: P.gold,
      texColor: P.gold,
      a: intro * offUpdate,
      write: neqWrite,
      gap: 14,
    });
  }

  // Checkpoint transfer arrow across Deployment Boundary (label sits cleanly left of dashed line)
  g.line([wX + wW + 14, 586, 1344, 586], P.lightCyan, 2.8, intro * mix(0.45, 1, liveChat), true, false, false, 8 * liveChat);
  safeText(g, 'Freeze & Ship', 980, 558, 20, 'gloss', {
    color: P.lightCyan,
    a: intro * mix(0.4, 0.95, liveChat),
  });

  // -------------------------------------------------------------------------
  // RIGHT ZONE: Locked Inference Serving (x = 1178..1824, y = 215..735)
  // -------------------------------------------------------------------------
  const rx = 1178;
  const rw = 646;
  const rA = intro * mix(0.5, 1, liveChat);
  g.rect([rx, 215, rw, 520], P.lightCyan, 2.0, rA * 0.65, true, false);
  safeText(g, 'Locked Inference Serving', rx + rw * 0.5, 186, 26, 'anchor', {
    color: P.lightCyan,
    a: rA,
    weight: 700,
  });

  // User Chat Prompt & Response stream at top of right zone (y = 264..408)
  const uX = 1236;
  const uW = 530;
  g.gradRect([uX, 264, uW, 64], P.cyan, P.bg, {
    dir: 'x',
    line: P.cyan,
    st: 2.0,
    a: rA * 0.3,
    main: false,
  });
  g.rect([uX, 264, uW, 64], P.cyan, 2.2, rA * 0.9, false, false);
  safeText(g, 'Live User Prompt (Chat)', uX + uW * 0.5, 296, 22, 'anchor', {
    color: P.white,
    a: rA,
  });

  // Forward & Response vertical arrows between User Chat and Locked Checkpoint
  const ckX = 1356;
  const ckY = 472;
  const ckW = 290;
  const ckH = 196;
  const downP0: Point = [1430, 334];
  const downP1: Point = [1430, ckY - 12];
  const upP0: Point = [1572, ckY - 12];
  const upP1: Point = [1572, 334];

  g.line([downP0[0], downP0[1], downP1[0], downP1[1]], P.cyan, 2.6, rA, true, false);
  g.line([upP0[0], upP0[1], upP1[0], upP1[1]], P.green, 2.6, rA, true, false);
  safeText(g, 'Prompt', 1372, 404, 20, 'gloss', {color: P.cyan, a: rA * 0.9});
  safeText(g, 'Answer', 1632, 404, 20, 'gloss', {color: P.green, a: rA * 0.9});

  // Animated inference signal dots traveling down & up without touching weights!
  const chatWin = windowAt(b, 1020, 1650, 30, 42);
  if (chatWin > 0.01) {
    const ct = ((b.frame - 1020) % 100) / 100;
    if (ct < 0.5) {
      const sy = mix(downP0[1], downP1[1], ct * 2);
      drawGlowDot(g, downP0[0], sy, 6, P.cyan, {a: rA * chatWin, glow: 10});
    } else {
      const sy = mix(upP0[1], upP1[1], (ct - 0.5) * 2);
      drawGlowDot(g, upP0[0], sy, 6, P.green, {a: rA * chatWin, glow: 10});
    }
  }

  // Deployed Locked Checkpoint \theta^* (never unlocked!)
  drawWeightLattice(g, ckX, ckY, ckW, ckH, 5, 3, {
    baseColor: P.blue,
    activeColor: P.cyan,
    mixT: 0,
    wavePhase: 0,
    waveStrength: 0,
    a: rA,
    main: true,
  });
  drawPadlock(g, ckX + ckW * 0.5, ckY + ckH * 0.5, 1.15, 0, P.lightCyan, rA, 10);
  g.tex('\\theta^{*}', ckX + 26, ckY - 24, 28, 'formula', {
    color: P.lightCyan,
    a: rA,
  });

  if (lockedWrite > 0.005) {
    texWithGloss(g, 'No Live Retraining', `\\textcolor{${P.lightCyan}}{\\Delta \\theta = 0}`, rx + rw * 0.5, 704, 22, {
      texSize: 28,
      glossColor: P.gloss,
      texColor: P.lightCyan,
      a: rA * onAt(b, 1452, 28),
      write: lockedWrite,
      gap: 14,
    });
  }
}

// ===========================================================================
// s58: CoT Micromanagement Tension — 3D Solution-Space Landscape
// (frames=2625, stable=[1228, 2231]) · cinema3d.ts
// ===========================================================================
function s58_cot_micromanagement_tension(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const formatOnly = onAt(b, 894, 48); // high-level instructions@894
  const cotClamp = onAt(b, 1482, 54); // chain-of-thought@1482
  const rlRelease = onAt(b, 2082, 58); // Model-generated@2082 & RL@2226
  const railActive = cotClamp * (1 - rlRelease); // 1 during CoT micromanagement, 0 before & after!

  // Locked 3D perspective camera (zero sinusoidal jitter, 60-frame static-shimmer = 0)
  const cam = makeCam3D({
    yaw: -0.24,
    pitch: 0.38,
    fov: 1.0,
    dist: 6.1,
    cx: 960,
    cy: 462,
    scale: 1360,
    target: [0, 0, 0.24],
    lightDir: [0.45, -0.55, 0.72],
  });

  // Sculpted 3D mathematical reasoning terrain: ridges separating 3 valleys between x=(-2.5,0) and a=(+2.5,0)
  const terrainZ = (u: number, v: number): number => {
    const endFade = Math.max(0, 1 - (u * u) / 6.6);
    // Two internal ridges creating 3 navigable corridors (v ≈ +1.05, -0.1, -1.1)
    const ridge1 = 0.58 * Math.exp(-((v - 0.46) ** 2) / 0.14) * endFade;
    const ridge2 = 0.54 * Math.exp(-((v + 0.62) ** 2) / 0.14) * endFade;
    // Gentle rising target summit around answer peak a = (+2.5, 0)
    const summit = 0.46 * Math.exp(-((u - 2.5) ** 2 + v * v) / 0.95);
    // Subtle start plateau at x = (-2.5, 0)
    const startPlat = 0.18 * Math.exp(-((u + 2.5) ** 2 + v * v) / 0.95);
    return ridge1 + ridge2 + summit + startPlat;
  };

  // Base 3D reference grid
  drawGrid3D(g, cam, {
    xRange: [-2.7, 2.7],
    yRange: [-1.6, 1.6],
    z: -0.04,
    stepX: 0.6,
    stepY: 0.53,
    color: P.blue,
    borderColor: P.axis,
    a: intro * 0.25,
    borderAlpha: intro * 0.55,
    st: 1.1,
    main: false,
  });

  // Painter-sorted 3D Reasoning Landscape Surface (main:true)
  drawSurface3D(g, cam, terrainZ, [-2.65, 2.65], [-1.52, 1.52], {
    nu: 26,
    nv: 22,
    color: P.blue,
    color2: P.cyan,
    wireColor: P.lightCyan,
    wireSt: 0.65,
    a: intro * 0.46,
    shadeStrength: 0.55,
    yMaxScreen: 855,
    main: true,
  });

  // Helper to sample a smooth 3D geodesic path connecting x=(-2.5, 0) to a=(+2.5, 0) via lateral offset vAmp
  const buildPath3D = (vAmp: number, skew = 0, zLift = 0.055): Vec3[] => {
    const pts: Vec3[] = [];
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const u = mix(-2.5, 2.5, t);
      const env = Math.sin(t * Math.PI);
      const v = vAmp * env + skew * Math.sin(t * Math.PI * 2) * env;
      pts.push([u, v, terrainZ(u, v) + zLift]);
    }
    return pts;
  };

  // Path 1 (Upper cramped canyon): Human-Written CoT SFT rail (P.coral)
  const humanPath = buildPath3D(1.06, 0.14, 0.06);
  const humanRailL = buildPath3D(1.22, 0.14, 0.24);
  const humanRailR = buildPath3D(0.90, 0.14, 0.24);

  // Path 2 & 3 (Natural valleys): Model's natural reasoning paths (P.cyan & P.green)
  const natPath1 = buildPath3D(-0.1, -0.05, 0.06);
  const natPath2 = buildPath3D(-1.12, 0.08, 0.06);
  const natPath3 = buildPath3D(-0.56, 0.26, 0.06); // Extra RL exploration arc

  // Natural valleys dim when coral SFT rail clamps down, then blaze radiantly under RL!
  const natAlpha = intro * mix(0.75, 0.16, railActive) * mix(1, 1.0, rlRelease);
  const rlBoost = rlRelease;

  drawCurve3D(g, cam, natPath1, P.cyan, {
    st: mix(3.2, 4.4, rlBoost),
    a: clamp(natAlpha + rlBoost * 0.4),
    glow: mix(8, 16, rlBoost),
    main: false,
  });
  drawCurve3D(g, cam, natPath2, P.green, {
    st: mix(3.2, 4.4, rlBoost),
    a: clamp(natAlpha + rlBoost * 0.4),
    glow: mix(8, 16, rlBoost),
    main: false,
  });
  if (rlRelease > 0.01) {
    drawCurve3D(g, cam, natPath3, P.gold, {
      st: 3.8,
      a: intro * rlRelease * 0.95,
      glow: 14,
      main: false,
    });
  }

  // Rigid Coral Micromanagement Canyon Walls (clamp down during CoT SFT, lift away under RL!)
  const coralPathA = intro * mix(0.45, 0.98, railActive);
  drawCurve3D(g, cam, humanPath, P.coral, {
    st: mix(2.4, 4.4, railActive),
    a: coralPathA * mix(1, 0.32, rlRelease),
    glow: 12 * railActive,
    main: false,
  });
  if (railActive > 0.01) {
    const liftZ = mix(0.45, 0, cotClamp) + 0.55 * rlRelease;
    const liftPts = (pts: Vec3[]): Vec3[] => pts.map(([u, v, z]) => [u, v, z + liftZ]);
    const rL = liftPts(humanRailL);
    const rR = liftPts(humanRailR);
    drawCurve3D(g, cam, rL, P.coral, {st: 2.8, a: intro * railActive * 0.9, glow: 8});
    drawCurve3D(g, cam, rR, P.coral, {st: 2.8, a: intro * railActive * 0.9, glow: 8});
    // Vertical fence posts emphasizing rigid micromanagement constraint
    for (let k = 4; k <= 44; k += 5) {
      const aL = cam.project([rL[k][0], rL[k][1], terrainZ(rL[k][0], rL[k][1])]);
      const bL = cam.project(rL[k]);
      const aR = cam.project([rR[k][0], rR[k][1], terrainZ(rR[k][0], rR[k][1])]);
      const bR = cam.project(rR[k]);
      if (aL.visible && bL.visible) g.line([aL.x, aL.y, bL.x, bL.y], P.coral, 1.8, intro * railActive * 0.72, false, false);
      if (aR.visible && bR.visible) g.line([aR.x, aR.y, bR.x, bR.y], P.coral, 1.8, intro * railActive * 0.72, false, false);
    }

    // Cramped traveler bead forced along human CoT canyon
    const cotWin = windowAt(b, 1520, 2060, 28, 36);
    if (cotWin > 0.01) {
      const idx = Math.floor(clamp(((b.frame - 1520) % 120) / 120) * (humanPath.length - 1));
      const sp = cam.project(humanPath[idx]);
      if (sp.visible) drawGlowDot(g, sp.x, sp.y, 8, P.coral, {a: intro * cotWin, glow: 14});
    }
  }

  // Radiant exploration beads fanning along all 3 natural valleys during RL!
  const rlWin = windowAt(b, 2140, 2590, 30, 36);
  if (rlWin > 0.01) {
    const f0 = clamp(((b.frame - 2140) % 110) / 110);
    const f1 = clamp(((b.frame - 2105) % 110) / 110);
    const f2 = clamp(((b.frame - 2175) % 110) / 110);
    const pA = cam.project(natPath1[Math.floor(f0 * (natPath1.length - 1))]);
    const pB = cam.project(natPath2[Math.floor(f1 * (natPath2.length - 1))]);
    const pC = cam.project(natPath3[Math.floor(f2 * (natPath3.length - 1))]);
    if (pA.visible) drawGlowDot(g, pA.x, pA.y, 7.5, P.cyan, {a: intro * rlWin, glow: 14});
    if (pB.visible) drawGlowDot(g, pB.x, pB.y, 7.5, P.green, {a: intro * rlWin, glow: 14});
    if (pC.visible) drawGlowDot(g, pC.x, pC.y, 7.5, P.gold, {a: intro * rlWin, glow: 14});
  }

  // Start Node x=(-2.5, 0) & Target Answer Peak a=(+2.5, 0) Beacons
  const pStart = cam.project([-2.5, 0, terrainZ(-2.5, 0) + 0.08]);
  const pGoal = cam.project([2.5, 0, terrainZ(2.5, 0) + 0.08]);
  if (pStart.visible) {
    drawRing(g, pStart.x, pStart.y, 18, P.cyan, {st: 3.0, a: intro, glow: 10});
    drawGlowDot(g, pStart.x, pStart.y, 7, P.white, {a: intro, glow: 10});
    g.tex(`\\textcolor{${P.cyan}}{x}`, pStart.x - 42, pStart.y - 34, 34, 'formula', {color: P.cyan, a: intro});
    safeText(g, 'Problem', pStart.x - 42, pStart.y + 42, 21, 'gloss', {color: P.lightCyan, a: intro * 0.9});
  }
  if (pGoal.visible) {
    const goalRingR = mix(20, 30, formatOnly * (1 - railActive));
    drawRing(g, pGoal.x, pGoal.y, goalRingR, P.gold, {st: 3.4, a: intro, glow: 14});
    drawGlowDot(g, pGoal.x, pGoal.y, 8, P.gold, {a: intro, glow: 14});
    g.tex(`\\textcolor{${P.gold}}{a}`, pGoal.x + 42, pGoal.y - 38, 34, 'formula', {color: P.gold, a: intro});
    safeText(g, 'Correct Answer', pGoal.x + 68, pGoal.y + 42, 21, 'anchor', {color: P.gold, a: intro * 0.95});
  }

  // Phase-swapped sparse top-center geometric state label (zero overlap, <= 32 chars)
  const [phase1Out, phase2In] = phaseSwap(onAt(b, 1440, 60));
  const [phase2Out, phase3In] = phaseSwap(onAt(b, 2060, 60));
  if (phase1Out > 0.01) {
    safeText(g, 'Format Target · Free Strategy', 960, 126, 26, 'anchor', {
      color: P.lightCyan,
      a: intro * phase1Out * mix(0.55, 1, formatOnly),
      weight: 700,
    });
  }
  const midLabelA = phase2In * phase2Out;
  if (midLabelA > 0.01) {
    safeText(g, 'Imitation Micromanagement', 960, 126, 28, 'anchor', {
      color: P.coral,
      a: intro * midLabelA,
      weight: 700,
    });
    const cotWrite = onAt(b, 1572, 42); // done 1614 (after 1228, before 2231)
    if (cotWrite > 0.005) {
      texWithGloss(g, 'Rigid CoT', `\\textcolor{${P.coral}}{y}`, 960, 174, 22, {
        texSize: 28,
        glossColor: P.coral,
        texColor: P.coral,
        a: intro * midLabelA,
        write: cotWrite,
        gap: 10,
      });
    }
  }
  if (phase3In > 0.01) {
    safeText(g, 'Multiple Valid Paths · RL Exploration', 960, 126, 28, 'anchor', {
      color: P.green,
      a: intro * phase3In,
      weight: 700,
    });
  }

  // Subtle projected valley labels
  const pHumanLbl = cam.project([0.1, 1.38, terrainZ(0.1, 1.38) + 0.42]);
  if (pHumanLbl.visible && railActive > 0.05) {
    safeText(g, 'Human-Written CoT', pHumanLbl.x, Math.max(198, pHumanLbl.y - 18), 21, 'anchor', {
      color: P.coral,
      a: intro * railActive,
    });
  }
  const pNatLbl = cam.project([0.1, -1.28, terrainZ(0.1, -1.28) + 0.1]);
  if (pNatLbl.visible) {
    safeText(g, 'Natural Reasoning Valleys', pNatLbl.x, Math.min(826, pNatLbl.y + 44), 22, 'anchor', {
      color: P.green,
      a: intro * mix(0.95, 0.25, railActive),
      weight: 700,
    });
  }
}

// ===========================================================================
// s59: Finetuning MoE & PEFT / LoRA Note (frames=2424, stable=[1138, 2060])
// ===========================================================================
function s59_finetuning_moe_and_peft_note(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const gWrite = onAt(b, 260, 38); // done 298 (well before stableFrame[0]=1138)
  const subsetShow = onAt(b, 540, 44); // chosen subset@564
  const rejectSubset = onAt(b, 920, 44); // rarely seen@1032
  const syncAll = onAt(b, 1180, 56); // fine-tune across all experts@1200
  const loraIn = onAt(b, 1660, 54); // small data@1662 & parameter-efficient@2052
  const loraWrite = onAt(b, 2130, 48); // starts AFTER stableFrame[1]=2060 -> done 2178!

  const [subPhaseA, syncPhaseA] = phaseSwap(onAt(b, 1104, 64));

  // Left: MoE Router Gate G(x) (x = 136..328, y = 392..544)
  const rX = 136;
  const rY = 392;
  const rW = 192;
  const rH = 152;
  const routerCol = syncAll > 0.5 ? P.gold : P.cyan;
  // Crossfade router outline cleanly from cyan to gold
  const [rCoolA, rWarmA] = crossfade(syncAll);
  if (rCoolA > 0.01) {
    g.gradRect([rX, rY, rW, rH], P.cyan, P.bg, {dir: 'y', line: P.cyan, st: 2.2, a: intro * rCoolA * 0.35, main: true});
    g.rect([rX, rY, rW, rH], P.cyan, 2.4, intro * rCoolA, true, false, 6);
  }
  if (rWarmA > 0.01) {
    g.gradRect([rX, rY, rW, rH], P.gold, P.bg, {dir: 'y', line: P.gold, st: 2.4, a: intro * rWarmA * 0.38, main: true});
    g.rect([rX, rY, rW, rH], P.gold, 2.6, intro * rWarmA, true, false, 12);
  }
  safeText(g, 'Router', rX + rW * 0.5, rY + 42, 22, 'anchor', {
    color: routerCol === P.gold ? P.gold : P.lightCyan,
    a: intro,
    weight: 700,
  });
  if (gWrite > 0.005) {
    g.tex('G(x)', rX + rW * 0.5, rY + 98, 30, 'formula', {
      color: P.white,
      a: intro,
      write: gWrite,
    });
  }

  // Center: Fan of 6 MoE Experts E_1 .. E_6 (x = 584..1074, y = 186..752)
  const expX = 584;
  const expW = 490;
  const expH = 74;
  const expGap = 21;
  const expStartY = 188;

  // Top label above MoE fan (phase-swapped cleanly)
  if (subPhaseA > 0.01) {
    safeText(g, 'Selective Subset Freeze', expX + expW * 0.5, 138, 26, 'anchor', {
      color: P.coral,
      a: intro * subPhaseA * mix(0.45, 1, subsetShow),
      weight: 700,
    });
  }
  if (syncPhaseA > 0.01) {
    safeText(g, 'Tune All Experts Together', expX + expW * 0.5, 138, 26, 'anchor', {
      color: P.gold,
      a: intro * syncPhaseA,
      weight: 700,
    });
  }

  for (let i = 0; i < 6; i++) {
    const ey = expStartY + i * (expH + expGap);
    const eCy = ey + expH * 0.5;
    const isSubset = i < 2;

    // Routing Bezier curve from Router G(x) -> Expert E_{i+1}
    const p0: Point = [rX + rW + 8, rY + rH * 0.5 + (i - 2.5) * 14];
    const p1: Point = [expX - 10, eCy];
    const c1: Point = [p0[0] + 100, p0[1]];
    const c2: Point = [p1[0] - 100, p1[1]];

    // During subset phase: E_1..E_2 coral, E_3..E_6 dim frozen; during sync phase: ALL luminous gold!
    const coolAlpha = intro * (1 - syncAll);
    const warmAlpha = intro * syncAll;

    if (coolAlpha > 0.01) {
      const col = isSubset ? P.coral : P.axis;
      g.bezier(p0, c1, c2, p1, col, {
        st: isSubset ? 2.6 : 1.6,
        a: coolAlpha * (isSubset ? 0.9 : 0.45),
        dashed: !isSubset,
        arrow: true,
      });
      g.rect([expX, ey, expW, expH], col, isSubset ? 2.4 : 1.8, coolAlpha * (isSubset ? 0.92 : 0.55), true, !isSubset);
      if (!isSubset && subsetShow > 0.1) {
        drawPadlock(g, expX + expW - 44, eCy, 0.58, 0, P.gloss, coolAlpha * subsetShow * 0.72, 0);
      }
    }
    if (warmAlpha > 0.01) {
      g.bezier(p0, c1, c2, p1, P.gold, {
        st: 2.6,
        a: warmAlpha * 0.9,
        arrow: true,
        glow: 8,
      });
      g.gradRect([expX, ey, expW, expH], P.gold, P.bg, {
        dir: 'x',
        line: P.gold,
        st: 2.0,
        a: warmAlpha * 0.3,
        main: true,
      });
      g.rect([expX, ey, expW, expH], P.gold, 2.4, warmAlpha * 0.95, true, false, 8);

      // Synchronized golden gradient pulse traveling along all 6 router-expert links!
      const syncWin = windowAt(b, 1240, 1780, 30, 42);
      if (syncWin > 0.01) {
        const st = ((b.frame - 1240) % 95) / 95;
        drawBezierPulse(g, p0, c1, c2, p1, st, P.gold, warmAlpha * syncWin, 5.5);
      }
    }

    // Expert vector label & internal weight micro-bars
    g.tex(`E_${i + 1}`, expX + 46, eCy, 26, 'formula', {
      color: syncAll > 0.5 ? P.white : isSubset ? P.coral : P.gloss,
      a: intro,
    });
    for (let k = 0; k < 6; k++) {
      const bx = expX + 108 + k * 48;
      const bw = 34;
      const bh = 26 + ((i * 7 + k * 11) % 24);
      const col = syncAll > 0.5 ? P.gold : isSubset ? P.coral : P.axis;
      g.data([bx, eCy - bh * 0.5, bw, bh], col, intro * (syncAll > 0.5 ? 0.72 : isSubset ? 0.65 : 0.3));
    }
  }

  // Gentle Coral Cross over the Selective Subset anti-pattern ("rarely seen in practice")
  if (rejectSubset > 0.01 && subPhaseA > 0.01) {
    drawCross(g, expX + expW * 0.5, 272, 62 * rejectSubset, P.coral, {
      st: 4.8,
      a: intro * rejectSubset * subPhaseA * 0.92,
      glow: 12,
    });
    safeText(g, 'Rarely Used in Practice', expX + expW * 0.5, 796, 22, 'anchor', {
      color: P.coral,
      a: intro * rejectSubset * subPhaseA,
    });
  }
  if (syncPhaseA > 0.01) {
    safeText(g, 'Router & Experts Stay Synchronized', expX + expW * 0.5, 796, 22, 'anchor', {
      color: P.gold,
      a: intro * syncPhaseA * 0.95,
    });
  }

  // Right Panel: Low-Data Adaptation — Parameter-Efficient Finetuning / LoRA Ribbon (x = 1234..1796, y = 212..736)
  const pX = 1234;
  const pY = 212;
  const pW = 562;
  const pH = 524;
  const lA = intro * mix(0.24, 1, loraIn);
  g.rect([pX, pY, pW, pH], P.green, 2.2, lA * 0.85, true, true, 8 * loraIn);
  safeText(g, 'Low-Data Adaptation', pX + pW * 0.5, 168, 25, 'anchor', {
    color: P.green,
    a: intro * mix(0.3, 1, loraIn),
    weight: 700,
  });

  // Frozen Base Matrix W (left inside panel)
  const wBoxX = pX + 44;
  const wBoxY = pY + 76;
  const wBoxW = 196;
  const wBoxH = 276;
  g.gradRect([wBoxX, wBoxY, wBoxW, wBoxH], P.blue, P.bg, {
    dir: 'y',
    line: P.blue,
    st: 2.0,
    a: lA * 0.34,
    main: false,
  });
  g.rect([wBoxX, wBoxY, wBoxW, wBoxH], P.blue, 2.2, lA * 0.9, false, false);
  g.tex('W', wBoxX + wBoxW * 0.5, wBoxY + 52, 34, 'formula', {color: P.lightCyan, a: lA});
  drawPadlock(g, wBoxX + wBoxW * 0.5, wBoxY + 168, 0.95, 0, P.lightCyan, lA * 0.9, 6);
  safeText(g, 'Frozen Base', wBoxX + wBoxW * 0.5, wBoxY + wBoxH + 26, 20, 'gloss', {color: P.gloss, a: lA * 0.9});

  // Plus sign between W and Low-Rank Adapter B A
  g.tex('+', wBoxX + wBoxW + 38, wBoxY + wBoxH * 0.5, 34, 'formula', {color: P.white, a: lA});

  // Slender Low-Rank Adapter Hourglass Ribbon (B * A, rank r << d)
  const adCx = pX + 414;
  const adTop = wBoxY;
  const adBot = wBoxY + wBoxH;
  const adMid = (adTop + adBot) * 0.5;
  // Upper trapezoid B (d -> r) and lower trapezoid A (r -> d)
  g.poly(
    [
      [adCx - 96, adTop],
      [adCx + 96, adTop],
      [adCx + 24, adMid - 8],
      [adCx - 24, adMid - 8],
    ],
    {fill: P.green, fill2: P.cyan, line: P.green, st: 2.4, a: lA, fillAlpha: 0.42, glow: 10 * loraIn, main: false},
  );
  g.poly(
    [
      [adCx - 24, adMid + 8],
      [adCx + 24, adMid + 8],
      [adCx + 96, adBot],
      [adCx - 96, adBot],
    ],
    {fill: P.gold, fill2: P.green, line: P.gold, st: 2.4, a: lA, fillAlpha: 0.42, glow: 10 * loraIn, main: false},
  );
  g.tex('B', adCx, adTop + 50, 28, 'formula', {color: P.white, a: lA});
  g.tex('A', adCx, adBot - 50, 28, 'formula', {color: P.white, a: lA});
  g.tex('r', adCx + 44, adMid, 24, 'formula', {color: P.gold, a: lA});
  safeText(g, 'Low-Rank Adapter', adCx, adBot + 26, 20, 'anchor', {color: P.green, a: lA});

  // Single-call LoRA equation at bottom of right panel (writes at 2130..2178, AFTER stableFrame[1]=2060!)
  if (loraWrite > 0.005) {
    g.tex(`\\Delta W = \\textcolor{${P.green}}{B}\\textcolor{${P.gold}}{A},\\quad r \\ll d`, pX + pW * 0.5, pY + pH - 64, 30, 'formula', {color: P.white, a: intro * onAt(b, 2120, 24), write: loraWrite, glow: 6});
  }
}

// ===========================================================================
// s60: Unified LLM Stack & Bridge to RL (frames=2712, holdFrames=90, stable=[1258, 2305])
// ===========================================================================
function s60_unified_llm_stack_and_rl_bridge(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  // Peaceful fade to velvet black in the final 58 frames before closing 90f hold
  const endFade = offAt(b, 2652, 58);
  const masterA = intro * endFade;
  if (masterA <= 0.005) return;

  // Exact word-timed tier activations
  const gqaOn = onAt(b, 516, 40); // Grouped-Query@516
  const swaOn = onAt(b, 660, 40); // Sliding-Window@660
  const qknOn = onAt(b, 864, 40); // QK-Norm@864
  const moeOn = onAt(b, 1044, 42); // Mixture-of-Experts@1044

  const midOn = onAt(b, 1410, 52); // in-context learning@1422 & zero-shot@1518
  const midTexWrite = onAt(b, 1686, 36); // frozen weights@1698 -> done 1722 (before 2305)

  const topOn = onAt(b, 1764, 52); // Supervised Finetuning@1764 & instruction tuning@1842
  const topTexWrite = onAt(b, 1896, 38); // update weights@1896 -> done 1934 (before 2305)

  const rlOn = onAt(b, 2240, 64); // closing insight@2226 -> RL@2508

  // -------------------------------------------------------------------------
  // BASE TIER (y = 638..788, x = 160..1760): Architecture Layer
  // -------------------------------------------------------------------------
  const baseBlocks = [
    {title: 'GQA', sub: 'KV-Cache Memory', col: P.cyan, act: gqaOn},
    {title: 'Sliding Window', sub: 'Linear Context', col: P.blue, act: swaOn},
    {title: 'QK-Norm', sub: 'Logit Stability', col: P.lightCyan, act: qknOn},
    {title: 'Sparse MoE', sub: 'Capacity vs FLOPs', col: P.cyan, act: moeOn},
  ] as const;
  const bStartX = 160;
  const bGap = 24;
  const bW = (1600 - 3 * bGap) / 4; // 382px
  const bY = 638;
  const bH = 148;

  for (let i = 0; i < 4; i++) {
    const blk = baseBlocks[i];
    const ba = masterA * mix(0.28, 1, blk.act);
    const bx = bStartX + i * (bW + bGap);
    g.gradRect([bx, bY, bW, bH], blk.col, P.bg, {
      dir: 'y',
      line: blk.col,
      st: 2.0,
      a: ba * 0.34,
      main: true,
    });
    g.rect([bx, bY, bW, bH], blk.col, 2.4, ba * 0.94, true, false, 10 * blk.act);
    safeText(g, blk.title, bx + bW * 0.5, bY + 52, 26, 'anchor', {
      color: P.white,
      a: ba,
      weight: 700,
    });
    safeText(g, blk.sub, bx + bW * 0.5, bY + 104, 20, 'gloss', {
      color: blk.col,
      a: ba * 0.95,
    });
  }
  // Silicon Foundation Rail at bottom (y = 810..842)
  g.line([160, 810, 1760, 810], P.blue, 2.2, masterA * 0.72, false, true);
  safeText(g, 'Modern LLM Stack · Silicon to Alignment', 960, 840, 20, 'gloss', {
    color: P.gloss,
    a: masterA * 0.82,
  });

  // -------------------------------------------------------------------------
  // MIDDLE TIER (y = 458..582, x = 280..1640): Frozen-Weight Prompting & ICL
  // -------------------------------------------------------------------------
  const mY = 458;
  const mH = 124;
  const mA = masterA * mix(0.22, 1, midOn);
  // Upward luminous zoomRibbon linking Base Architecture -> Middle Prompting Tier
  g.zoomRibbon([320, 1600, bY - 4], [380, 1540, mY + mH + 4], P.blue, {
    fill2: P.gold,
    line: P.gold,
    st: 1.4,
    a: mA * 0.55,
    fillAlpha: 0.2,
    main: false,
  });
  const mW = 656;
  const mLeftX = 280;
  const mRightX = 984;
  for (const [mx, title, sub] of [
    [mLeftX, 'Few-Shot ICL', 'In-Context Adaptation'],
    [mRightX, 'Zero-Shot Prompting', 'Frozen Pretrained Engine'],
  ] as const) {
    g.gradRect([mx, mY, mW, mH], P.gold, P.bg, {
      dir: 'y',
      line: P.gold,
      st: 2.0,
      a: mA * 0.3,
      main: true,
    });
    g.rect([mx, mY, mW, mH], P.gold, 2.4, mA * 0.94, true, false, 10 * midOn);
    safeText(g, title, mx + mW * 0.5, mY + 44, 26, 'anchor', {
      color: P.gold,
      a: mA,
      weight: 700,
    });
    safeText(g, sub, mx + mW * 0.5, mY + 88, 20, 'gloss', {
      color: P.gloss,
      a: mA * 0.92,
    });
  }
  if (midTexWrite > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\Delta \\theta = 0}`, 1732, mY + mH * 0.5, 24, 'formula', {
      color: P.gold,
      a: masterA * midOn,
      write: midTexWrite,
    });
  }

  // -------------------------------------------------------------------------
  // UPPER TIER (y = 284..404, x = 400..1520): Masked-Loss SFT & Instruction Tuning
  // -------------------------------------------------------------------------
  const uY = 284;
  const uH = 120;
  const uA = masterA * mix(0.22, 1, topOn);
  g.zoomRibbon([420, 1500, mY - 4], [480, 1440, uY + uH + 4], P.gold, {
    fill2: P.green,
    line: P.green,
    st: 1.4,
    a: uA * 0.55,
    fillAlpha: 0.2,
    main: false,
  });
  const uW = 536;
  const uLeftX = 400;
  const uRightX = 984;
  for (const [ux, title, sub] of [
    [uLeftX, 'Masked-Loss SFT', 'Conditional Log-Likelihood'],
    [uRightX, 'Instruction Tuning', 'Reliable Zero-Shot Assistants'],
  ] as const) {
    g.gradRect([ux, uY, uW, uH], P.green, P.bg, {
      dir: 'y',
      line: P.green,
      st: 2.0,
      a: uA * 0.32,
      main: true,
    });
    g.rect([ux, uY, uW, uH], P.green, 2.4, uA * 0.95, true, false, 10 * topOn);
    safeText(g, title, ux + uW * 0.5, uY + 42, 26, 'anchor', {
      color: P.green,
      a: uA,
      weight: 700,
    });
    safeText(g, sub, ux + uW * 0.5, uY + 86, 20, 'gloss', {
      color: P.gloss,
      a: uA * 0.92,
    });
  }
  if (topTexWrite > 0.005) {
    g.tex(`\\textcolor{${P.green}}{\\theta \\leftarrow \\hat{\\theta}}`, 1626, uY + uH * 0.5, 24, 'formula', {
      color: P.green,
      a: masterA * topOn,
      write: topTexWrite,
    });
  }

  // -------------------------------------------------------------------------
  // CROWN HORIZON (y = 92..252): Luminous Bridge into RL & Reasoning Models
  // -------------------------------------------------------------------------
  const rlA = masterA * rlOn;
  if (rlA > 0.01) {
    // Graceful luminous horizon arc arching above the stack
    const arcPts: Point[] = [];
    const segs = 64;
    for (let i = 0; i <= segs; i++) {
      const f = i / segs;
      const ax = mix(340, 1580, f);
      const ay = 236 - 104 * Math.sin(f * Math.PI);
      arcPts.push([ax, ay]);
    }
    g.path(arcPts, P.purple, 3.6, rlA * 0.92, true, false, 16);
    g.path(arcPts, P.gold, 1.8, rlA * 0.85, false, false, 10);

    // Rising symmetric exploration trajectory arrows flanking the center label cleanly (zero overlap!)
    const riseStarts = [620, 770, 1150, 1300];
    const riseEnds: Point[] = [
      [680, 180],
      [810, 158],
      [1110, 158],
      [1240, 180],
    ];
    for (let k = 0; k < 4; k++) {
      const sx = riseStarts[k];
      const [ex, ey] = riseEnds[k];
      const rt = onAt(b, 2285 + k * 24, 42);
      const isInner = k === 1 || k === 2;
      if (rt > 0.01) {
        g.bezier([sx, uY - 8], [sx, 228], [ex, 214], [ex, ey], isInner ? P.gold : P.purple, {
          st: 2.6,
          a: rlA * 0.9,
          t: rt,
          arrow: true,
          glow: 10,
        });
      }
    }

    drawGlowDot(g, 960, 132, 9, P.gold, {a: rlA, glow: 18});
    safeText(g, 'Reinforcement Learning & Reasoning Models', 960, 92, 28, 'anchor', {
      color: P.white,
      a: rlA,
      weight: 700,
    });
    safeText(g, 'RL & Reasoning Frontier', 960, 212, 22, 'anchor', {
      color: P.purple,
      a: rlA * 0.96,
      weight: 700,
    });
  }
}

export const scenesB: Record<string, Draw> = {
  s56_instruction_tuning_convention,
  s57_training_vs_inference_clarification,
  s58_cot_micromanagement_tension,
  s59_finetuning_moe_and_peft_note,
  s60_unified_llm_stack_and_rl_bridge,
};
