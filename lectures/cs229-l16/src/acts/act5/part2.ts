// CS229-L16 Act 5 Part 2: Scenes s46..s50 (True 3B1B v4 · Pure English Minimalist Canvas).
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  offAt,
  onAt,
  phaseSwap,
} from '../../kit';
import {
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {PALETTE as P} from '../../theme/palette';
import {
  drawCrossOut,
  drawFlowBeads,
  drawFramePanel,
  drawLlmCore,
  drawPadlock,
  drawTokenChip,
} from './helpers';

// ============================================================================
// s46 · Teaching by Subtle Examples (2618f · stable: 1210, 2225)
// ============================================================================
export function s46TeachingBySubtleExamples(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const scatterIn = onAt(b, 260, 56);
  const fuzzyIn = onAt(b, 440, 54);
  const proseIn = onAt(b, 920, 54);

  // Five borderline worked examples dropping cleanly between 1272..1490
  const pinTs: readonly number[] = [
    onAt(b, 1280, 36),
    onAt(b, 1326, 36),
    onAt(b, 1372, 36),
    onAt(b, 1418, 36),
    onAt(b, 1464, 36),
  ];
  const sharpenT = ease((b.frame - 1300) / 260); // 1300..1560 collapses fuzzy band into sharp spline
  const rightSwap = ease((b.frame - 1570) / 140); // swaps prose card -> worked-example card
  const genPulse = onAt(b, 2060, 72);
  const wonderHint = onAt(b, 2328, 60);

  // Left: 2D Semantic Boundary Space
  const ax = createAxes2D({
    x0: 150,
    y0: 780,
    x1: 1170,
    y1: 145,
    xRange: [0, 10],
    yRange: [0, 10],
  });

  drawFramePanel(g, 118, 118, 1084, 696, {
    borderColor: P.axis,
    accentColor: P.lightCyan,
    a: intro * 0.78,
    st: 1.6,
    tick: 18,
    main: true,
  });

  drawAxes2D(g, ax, {
    a: intro * 0.85,
    xTicks: [2, 4, 6, 8],
    yTicks: [2, 4, 6, 8],
    xFmt: () => '',
    yFmt: () => '',
    gridAlpha: 0.12,
    main: true,
  });

  // Subtle region labels in opposite corners
  g.text('Billing', ax.px(1.7), ax.py(8.85), 28, 'anchor', {
    color: P.gold,
    a: intro * mix(0.6, 1, fuzzyIn),
    weight: 700,
  });
  g.text('Customer Service', ax.px(7.9), ax.py(1.15), 28, 'anchor', {
    color: P.cyan,
    a: intro * mix(0.6, 1, fuzzyIn),
    weight: 700,
  });

  // True nuanced enterprise boundary y = f(x)
  const trueBoundary = (x: number) => 1.6 + 0.74 * x + 0.92 * Math.sin(x * 0.82 - 0.9);

  // Translucent shaded uncertainty band that collapses smoothly as pins drop
  const bandHalf = mix(1.42, 0.08, sharpenT);
  const bandA = intro * fuzzyIn * mix(0.24, 0.05, sharpenT);
  if (bandA > 0.005) {
    const polyPts: Point[] = [];
    const steps = 42;
    for (let i = 0; i <= steps; i++) {
      const xv = mix(0.4, 9.6, i / steps);
      const yv = Math.min(9.7, trueBoundary(xv) + bandHalf);
      polyPts.push([ax.px(xv), ax.py(yv)]);
    }
    for (let i = steps; i >= 0; i--) {
      const xv = mix(0.4, 9.6, i / steps);
      const yv = Math.max(0.3, trueBoundary(xv) - bandHalf);
      polyPts.push([ax.px(xv), ax.py(yv)]);
    }
    g.poly(polyPts, {fill: P.coral, fill2: P.gold, a: bandA, fillAlpha: 0.72, main: false});
  }

  // Competing fuzzy candidate boundaries fading out as pins sharpen the spline
  const fuzzyLinesA = intro * fuzzyIn * (1 - sharpenT);
  if (fuzzyLinesA > 0.01) {
    const offsets: readonly [number, number, string][] = [
      [0.85, 0.35, P.gold],
      [-0.75, -0.45, P.cyan],
      [0.25, 0.7, P.coral],
    ];
    offsets.forEach(([dy, tilt, col]) => {
      drawCurve2D(g, ax, x => trueBoundary(x) + dy + tilt * Math.cos(x * 0.55), {
        color: col,
        st: 2.2,
        a: fuzzyLinesA * 0.65,
        dashed: true,
        glow: 0,
        xMin: 0.5,
        xMax: 9.5,
        main: false,
      });
    });
  }

  // Razor-sharp resolved enterprise decision spline emerging cleanly
  if (sharpenT > 0.01) {
    drawCurve2D(g, ax, trueBoundary, {
      color: P.green,
      st: 3.8,
      a: intro * sharpenT,
      t: mix(0.15, 1, sharpenT),
      glow: 14,
      xMin: 0.45,
      xMax: 9.55,
      main: true,
    });
  }

  // Background domain tickets (glowing dots classified cleanly once boundary locks)
  const tickets: readonly [number, number, boolean][] = [
    [1.2, 6.2, true],
    [2.1, 7.6, true],
    [2.9, 5.1, true],
    [4.4, 7.9, true],
    [5.8, 8.2, true],
    [3.5, 4.9, true],
    [6.8, 8.7, true],
    [2.6, 1.8, false],
    [4.6, 2.4, false],
    [6.1, 3.6, false],
    [7.4, 4.2, false],
    [8.4, 5.4, false],
    [8.9, 3.0, false],
    [5.4, 4.5, false],
  ];
  tickets.forEach(([tx, ty, isBilling], idx) => {
    const ta = intro * scatterIn * ease((b.frame - 260 - idx * 14) / 36);
    if (ta <= 0.01) return;
    const col = isBilling ? P.gold : P.cyan;
    const [dimA, sharpA] = crossfade(genPulse);
    drawGlowDot(g, ax.px(tx), ax.py(ty), 6.2, col, {a: ta * (0.48 * dimA + 0.95 * sharpA), glow: 8 * sharpA});
    if (genPulse > 0.05) {
      drawRing(g, ax.px(tx), ax.py(ty), mix(8, 13, genPulse), col, {
        st: 1.6,
        a: ta * genPulse * 0.55,
        glow: 4,
      });
    }
  });

  // Five Bright Borderline Worked-Example Pins (3 gold Billing, 2 cyan Service)
  const pins: readonly [number, number, boolean][] = [
    [1.8, 3.35, true],
    [3.8, 4.75, false],
    [5.1, 6.08, true],
    [6.8, 5.75, false],
    [8.1, 8.15, true],
  ];
  pins.forEach(([pxv, pyv, isBilling], idx) => {
    const pt = pinTs[idx];
    if (pt <= 0.01) return;
    const col = isBilling ? P.gold : P.cyan;
    const sx = ax.px(pxv);
    const sy = ax.py(pyv);
    const dropY = mix(sy - 36, sy, pt);
    drawRing(g, sx, dropY, 16, col, {st: 2.8, a: intro * pt, glow: 12});
    drawGlowDot(g, sx, dropY, 8.5, col, {a: intro * pt, glow: 14, coreRatio: 0.45});
  });

  // Right Panel: Swaps cleanly from Abstract Prose Rules -> Worked Examples (phaseSwap!)
  const rx = 1254;
  const ry = 148;
  const rw = 556;
  const rh = 620;
  drawFramePanel(g, rx, ry, rw, rh, {
    borderColor: P.axis,
    accentColor: P.gold,
    a: intro * mix(0.42, 1, proseIn),
    st: 1.8,
    tick: 18,
    main: true,
  });

  const [proseA, exA] = phaseSwap(rightSwap);

  // Phase 1: Tangled Abstract Prose Rules
  const pA = intro * proseIn * proseA;
  if (pA > 0.01) {
    g.text('Subtle Boundaries', rx + rw * 0.5, ry + 48, 28, 'anchor', {
      color: P.coral,
      a: pA,
      weight: 700,
    });
    const ruleBars: readonly [string, number][] = [
      ['Rule: Refund -> Billing', 265],
      ['Unless: Promo Inquiry', 345],
      ['Except: Renewal Dispute', 425],
      ['Edge: Account Hold?', 505],
    ];
    ruleBars.forEach(([txt, by], idx) => {
      const ba = pA * onAt(b, 940 + idx * 45, 36);
      drawTokenChip(g, rx + 32, by - 26, rw - 64, 56, P.coral, {
        a: ba * 0.85,
        fillAlpha: 0.12,
        st: 1.6,
        dashed: true,
        main: false,
      });
      g.text(txt, rx + 54, by + 2, 22, 'sample', {color: P.gloss, a: ba, align: 'left', font: 'mono'});
    });
    g.text('Hard to Specify in Prose', rx + rw * 0.5, ry + rh - 52, 24, 'anchor', {
      color: P.coral,
      a: pA * onAt(b, 1140, 42),
    });
  }

  // Phase 2: Worked Examples (3-5 Borderline Pins)
  const wA = intro * exA;
  if (wA > 0.01) {
    g.text('Worked Examples', rx + rw * 0.5, ry + 48, 28, 'anchor', {
      color: P.green,
      a: wA,
      weight: 700,
    });
    const exItems: readonly [string, string, string, number][] = [
      ['"Renewal hold"', 'Billing', P.gold, 268],
      ['"Plan question"', 'Service', P.cyan, 360],
      ['"Promo credit"', 'Billing', P.gold, 452],
      ['"Cancel steps"', 'Service', P.cyan, 544],
    ];
    exItems.forEach(([txt, tag, col, by]) => {
      drawTokenChip(g, rx + 32, by - 28, rw - 64, 60, col, {
        a: wA,
        fillAlpha: 0.16,
        st: 2.0,
        glow: 6,
        main: false,
      });
      g.text(txt, rx + 52, by + 2, 22, 'sample', {color: P.white, a: wA, align: 'left', font: 'mono'});
      g.text(tag, rx + rw - 52, by + 2, 22, 'anchor', {color: col, a: wA, align: 'right', weight: 700});
    });

    // Generalization readout
    const gA = wA * genPulse;
    if (gA > 0.01) {
      g.text('3–5 Borderline Pins', rx + rw * 0.5, ry + rh - 78, 25, 'anchor', {
        color: P.green,
        a: gA,
        weight: 700,
      });
      g.text('Clean Generalization', rx + rw * 0.5, ry + rh - 38, 23, 'anchor', {
        color: P.lightCyan,
        a: gA,
      });
    }
  }

  // Subtle closing golden horizon shimmer hinting at student's question
  if (wonderHint > 0.01) {
    drawRing(g, ax.px(5.1), ax.py(6.08), mix(18, 34, wonderHint), P.gold, {
      st: 2.2,
      a: wonderHint * 0.55,
      glow: 12,
    });
  }
}

// ============================================================================
// s47 · Question #4: ICL Without Gradients (2291f + 180f hold · stable: 1084, 1947)
// CRITICAL: Keep (860..1060, 750..885) 100% CLEAN for #FFD43B countdown arc!
// ============================================================================
export function s47IclWithoutGradientsQuestion(g: Stage, b: Clock): void {
  // Clamp motion cleanly by f = 2245 so post-speech 180f hold has static-shimmer = 0
  const cf = Math.min(b.frame, 2245);
  const intro = b.intro(0.55);

  const chip1In = onAt(b, 330, 44);
  const chip2In = onAt(b, 520, 44);
  const chip3In = onAt(b, 670, 44);

  const freezeT = ease((cf - 1220) / 260); // 1220..1480 crystallizes 3D weight manifold
  const lockIn = onAt(b, 1460, 48);
  const gradFadeOut = onAt(b, 1580, 48);
  const probesIn = onAt(b, 1890, 56);

  // Upper Rail (y: 94..250): Rich Demonstrations Streaming Through Prompt Context Window
  const railX = 134;
  const railY = 96;
  const railW = 1652;
  const railH = 148;
  drawFramePanel(g, railX, railY, railW, railH, {
    borderColor: P.cyan,
    accentColor: P.gold,
    a: intro * 0.9,
    st: 2.0,
    tick: 18,
    glow: 8,
    main: true,
  });

  g.text('Prompt Context Window', railX + 28, railY + 32, 23, 'anchor', {
    color: P.lightCyan,
    a: intro,
    align: 'left',
    weight: 700,
  });

  const promptChips: readonly [string, number, string, number][] = [
    ['Q: 2 ~ 3 = ?  A: 5', 385, P.gold, chip1In],
    ['Opaque Labels: A · B · C', 960, P.cyan, chip2In],
    ['{"label": "account"}', 1535, P.green, chip3In],
  ];
  promptChips.forEach(([txt, cx, col, tin]) => {
    const ca = intro * mix(0.28, 1, tin);
    drawTokenChip(g, cx - 218, railY + 54, 436, 68, col, {
      a: ca,
      fillAlpha: 0.18,
      st: 2.0,
      glow: 8 * tin,
      main: false,
    });
    g.text(txt, cx, railY + 88, 25, 'sample', {
      color: col,
      a: ca,
      font: 'mono',
      weight: 700,
    });
  });

  // Forward-pass rays descending from prompt rail into the 3D frozen weight manifold
  const rayTargets: readonly number[] = [660, 960, 1260];
  rayTargets.forEach((rx, idx) => {
    const topX = promptChips[idx][1];
    g.bezier([topX, railY + railH + 4], [topX, 286], [rx, 286], [rx, 336], P.cyan, {
      st: 2.4,
      a: intro * 0.72,
      arrow: true,
      glow: 6,
    });
  });

  // Lower-Center Core (y: 318..725, keeping (860..1060, 750..885) 100% spotless for #FFD43B countdown arc!)
  // 3D Crystalline Weight Manifold theta using cinema3d.ts!
  const camYaw = mix(-0.62, -0.44, ease(cf / 1550)); // smooth gentle turn that settles completely still before 1550!
  const cam = makeCam3D({
    yaw: camYaw,
    pitch: 0.50,
    dist: 6.1,
    cx: 960,
    cy: 492,
    scale: 770,
    target: [0, 0, 0.2],
  });

  // Base 3D coordinate grid under the parameter lattice
  drawGrid3D(g, cam, {
    xRange: [-1.85, 1.85],
    yRange: [-1.45, 1.45],
    z: -0.35,
    stepX: 0.62,
    stepY: 0.58,
    color: P.blue,
    borderColor: P.lightCyan,
    a: intro * 0.32,
    borderAlpha: intro * 0.75,
    main: true,
  });

  // Crossfade warm active surface -> cool crystalline frozen weight lattice
  const [warmA, iceA] = crossfade(freezeT);
  const waveAmp = mix(0.28, 0.22, freezeT);
  const surfaceFn = (u: number, v: number): number =>
    0.22 + waveAmp * Math.cos(u * 1.45) * Math.cos(v * 1.45) + 0.12 * Math.sin((u + v) * 1.1);

  if (warmA > 0.01) {
    drawSurface3D(g, cam, surfaceFn, [-1.55, 1.55], [-1.2, 1.2], {
      nu: 14,
      nv: 12,
      color: P.cyan,
      color2: P.purple,
      wireColor: P.white,
      wireSt: 0.85,
      a: intro * warmA * 0.78,
      yMaxScreen: 736,
      main: true,
    });
  }
  if (iceA > 0.01) {
    drawSurface3D(g, cam, surfaceFn, [-1.55, 1.55], [-1.2, 1.2], {
      nu: 14,
      nv: 12,
      color: P.blue,
      color2: P.lightCyan,
      wireColor: P.lightCyan,
      wireSt: 1.0,
      a: intro * iceA * 0.82,
      yMaxScreen: 736,
      main: true,
    });
  }

  // Highlight crystalline vertices on the 3D manifold
  const crystalPts: readonly Vec3[] = [
    [-1.1, -0.8, surfaceFn(-1.1, -0.8)],
    [0, 0, surfaceFn(0, 0)],
    [1.1, 0.8, surfaceFn(1.1, 0.8)],
    [-0.9, 0.9, surfaceFn(-0.9, 0.9)],
    [0.9, -0.9, surfaceFn(0.9, -0.9)],
  ];
  crystalPts.forEach(p3 => {
    const pr = cam.project(p3);
    if (pr.visible && pr.y <= 734) {
      drawGlowDot(g, pr.x, pr.y, 5.2, P.lightCyan, {a: intro * mix(0.45, 0.95, freezeT), glow: 10});
    }
  });

  // Left Flank (x: 134..465, y: 365..670): Zero Gradient Update + Steering Question Probe
  drawFramePanel(g, 134, 368, 344, 152, {
    borderColor: P.axis,
    accentColor: P.coral,
    a: intro * mix(0.35, 0.9, gradFadeOut),
    st: 1.6,
    tick: 14,
    main: true,
  });
  g.tex('\\nabla_{\\theta}\\mathcal{L} = 0', 306, 428, 32, 'formula', {
    color: P.coral,
    a: intro * mix(0.35, 0.95, gradFadeOut),
  });
  g.text('0 Weight Updates', 306, 486, 22, 'anchor', {
    color: P.gloss,
    a: intro * mix(0.35, 0.92, gradFadeOut),
  });
  if (gradFadeOut > 0.01) {
    drawCrossOut(g, 180, 428, 14, P.coral, {a: intro * gradFadeOut * 0.9, st: 2.8});
  }

  if (probesIn > 0.01) {
    drawTokenChip(g, 134, 560, 344, 108, P.green, {
      a: intro * probesIn,
      fillAlpha: 0.16,
      st: 2.2,
      glow: 10,
      main: true,
    });
    g.text('What Can ICL Achieve?', 306, 614, 24, 'anchor', {
      color: P.green,
      a: intro * probesIn,
      weight: 700,
    });
  }

  // Right Flank (x: 1442..1786, y: 365..670): Frozen Padlock + Delta theta = 0 + Fundamental Wall Probe
  drawFramePanel(g, 1442, 368, 344, 152, {
    borderColor: P.lightCyan,
    accentColor: P.cyan,
    a: intro * mix(0.35, 1, lockIn),
    st: 1.8,
    tick: 14,
    glow: 8 * lockIn,
    main: true,
  });
  drawPadlock(g, 1512, 444, 1.0, {
    color: P.lightCyan,
    a: intro * mix(0.35, 1, lockIn),
    locked: lockIn,
    glow: 10,
  });
  g.tex(`\\textcolor{${P.lightCyan}}{\\Delta\\theta = 0}`, 1656, 426, 32, 'formula', {
    a: intro * mix(0.3, 1, lockIn),
    write: onAt(b, 1515, 45), // finishes 1560 << 1947
  });
  g.text('Frozen Weights', 1656, 484, 22, 'anchor', {
    color: P.lightCyan,
    a: intro * mix(0.35, 0.95, lockIn),
  });

  if (probesIn > 0.01) {
    drawTokenChip(g, 1442, 560, 344, 108, P.coral, {
      a: intro * probesIn,
      fillAlpha: 0.16,
      st: 2.2,
      glow: 10,
      main: true,
    });
    g.text('Limits of Prompting', 1614, 614, 24, 'anchor', {
      color: P.coral,
      a: intro * probesIn,
      weight: 700,
    });
  }
}

// ============================================================================
// s48 · Frozen Weights & Biomedical Limit (2610f · stable: 1210, 2218)
// ============================================================================
export function s48FrozenWeightsBiomedicalLimit(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const leftIn = onAt(b, 522, 54);
  const styleIn = onAt(b, 786, 42);
  const jsonIn = onAt(b, 858, 42);
  const defIn = onAt(b, 942, 42);
  const circuitFlow = onAt(b, 1020, 56);

  const rightIn = onAt(b, 1250, 54);
  const scanIn = onAt(b, 1480, 64);
  const bounceIn = onAt(b, 1800, 64);
  const wallHit = onAt(b, 2088, 56);
  const tuneReveal = onAt(b, 2450, 52);

  // Top center anchor equation
  g.tex(`\\textcolor{${P.lightCyan}}{\\theta \\text{ frozen}} \\quad (\\textcolor{${P.gold}}{\\Delta\\theta = 0})`, 960, 112, 34, 'formula', {
    a: intro,
    write: onAt(b, 36, 48), // finishes 84 << 1210
    glow: 6,
  });

  // Central hairline divider
  g.line([960, 160, 960, 825], P.axis, 1.6, intro * 0.65, false, false, true);

  // ==========================================================================
  // LEFT ZONE: Prompting Excels (Green / Cyan — Steering Frozen Pretrained Circuitry)
  // ==========================================================================
  const lx = 96;
  const ly = 166;
  const lw = 820;
  const lh = 656;
  drawFramePanel(g, lx, ly, lw, lh, {
    borderColor: P.green,
    accentColor: P.green,
    a: intro * mix(0.42, 1, leftIn),
    st: 2.0,
    tick: 18,
    glow: 8 * leftIn,
    main: true,
  });
  g.text('Prompting Excels', lx + 30, ly + 40, 27, 'anchor', {
    color: P.green,
    a: intro * mix(0.5, 1, leftIn),
    align: 'left',
    weight: 700,
  });
  g.text('Style & Format', lx + lw - 30, ly + 40, 22, 'anchor', {
    color: P.lightCyan,
    a: intro * mix(0.4, 1, styleIn),
    align: 'right',
  });

  // Three context steering rays entering pretrained circuitry from top
  const steerNodes: readonly [string, number, string, number][] = [
    ['Style', lx + 175, P.cyan, styleIn],
    ['JSON', lx + 410, P.green, jsonIn],
    ['Light Rules', lx + 645, P.gold, defIn],
  ];
  steerNodes.forEach(([txt, sx, col, tin]) => {
    const ta = intro * tin;
    if (ta <= 0.01) return;
    drawTokenChip(g, sx - 96, ly + 86, 192, 54, col, {
      a: ta,
      fillAlpha: 0.2,
      st: 2.0,
      glow: 8,
      main: false,
    });
    g.text(txt, sx, ly + 113, 22, 'anchor', {color: col, a: ta, weight: 700});
    g.line([sx, ly + 144, sx, ly + 236], col, 2.6, ta, true, false, false, 8);
  });

  // Frozen Pretrained Circuitry Network inside Left Zone
  const netX = lx + 56;
  const netY = ly + 244;
  const netW = lw - 112;
  const netH = 342;
  drawFramePanel(g, netX, netY, netW, netH, {
    borderColor: P.blue,
    accentColor: P.cyan,
    a: intro * mix(0.4, 0.95, leftIn),
    st: 1.6,
    tick: 14,
    main: false,
  });

  const nodes: readonly Point[] = [
    [netX + 125, netY + 95],
    [netX + 354, netY + 80],
    [netX + 585, netY + 95],
    [netX + 175, netY + 235],
    [netX + 354, netY + 258],
    [netX + 535, netY + 235],
  ];
  const edges: readonly [number, number][] = [
    [0, 1], [1, 2], [0, 3], [1, 3], [1, 4], [1, 5], [2, 5], [3, 4], [4, 5],
  ];
  edges.forEach(([i, j]) => {
    const a = nodes[i];
    const d = nodes[j];
    g.line([a[0], a[1], d[0], d[1]], P.green, 2.2, intro * mix(0.25, 0.85, circuitFlow), false, false, false, 8 * circuitFlow);
  });
  nodes.forEach((pt, idx) => {
    const col = idx % 2 === 0 ? P.green : P.cyan;
    drawRing(g, pt[0], pt[1], 18, col, {st: 2.2, a: intro * mix(0.4, 1, circuitFlow), glow: 10 * circuitFlow});
    drawGlowDot(g, pt[0], pt[1], 8.5, col, {a: intro * mix(0.45, 1, circuitFlow), glow: 12 * circuitFlow});
  });

  if (circuitFlow > 0.05) {
    drawFlowBeads(g, nodes[0], nodes[1], nodes[4], nodes[5], b.frame * 0.011, P.green, {
      count: 3,
      r: 5.5,
      a: intro * circuitFlow,
    });
  }
  g.text('Activates Pretrained Circuits', lx + lw * 0.5, ly + lh - 34, 23, 'anchor', {
    color: P.green,
    a: intro * circuitFlow,
    weight: 700,
  });

  // ==========================================================================
  // RIGHT ZONE: Prompting Hits Wall (Coral / Orange — Specialized Biomedical Imaging)
  // ==========================================================================
  const rx = 1004;
  const ry = 166;
  const rw = 820;
  const rh = 656;
  drawFramePanel(g, rx, ry, rw, rh, {
    borderColor: P.coral,
    accentColor: P.coral,
    a: intro * mix(0.38, 1, rightIn),
    st: 2.0,
    tick: 18,
    glow: 8 * wallHit,
    main: true,
  });
  g.text('Prompting Hits Wall', rx + 30, ry + 40, 27, 'anchor', {
    color: P.coral,
    a: intro * mix(0.45, 1, rightIn),
    align: 'left',
    weight: 700,
  });
  g.text('Biomedical Limit', rx + rw - 30, ry + 40, 22, 'anchor', {
    color: P.orange,
    a: intro * mix(0.35, 1, scanIn),
    align: 'right',
  });

  // Stylized Biomedical Scan Viewport (High-Frequency Waveform + Tissue Contour Rings)
  const vpX = rx + 46;
  const vpY = ry + 82;
  const vpW = rw - 92;
  const vpH = 222;
  drawFramePanel(g, vpX, vpY, vpW, vpH, {
    borderColor: P.orange,
    accentColor: P.coral,
    a: intro * mix(0.25, 0.95, scanIn),
    st: 1.6,
    tick: 14,
    main: false,
  });

  // Tissue contour rings on left side of diagnostic viewport
  const scanCx = vpX + 128;
  const scanCy = vpY + 112;
  if (scanIn > 0.01) {
    [72, 52, 34, 16].forEach((rad, idx) => {
      drawRing(g, scanCx, scanCy, rad, idx === 3 ? P.coral : P.orange, {
        st: idx === 3 ? 2.8 : 1.6,
        a: intro * scanIn * (0.45 + idx * 0.16),
        glow: idx === 3 ? 12 : 4,
      });
    });
    g.line([scanCx - 82, scanCy, scanCx + 82, scanCy], P.axis, 1.0, intro * scanIn * 0.65);
    g.line([scanCx, scanCy - 82, scanCx, scanCy + 82], P.axis, 1.0, intro * scanIn * 0.65);

    // Multi-harmonic high-frequency biomedical scan waveform on right side of viewport
    const wfPts: Point[] = [];
    const wfX0 = vpX + 245;
    const wfX1 = vpX + vpW - 28;
    const wfCy = vpY + 128;
    const nPts = 110;
    for (let i = 0; i <= nPts; i++) {
      const f = i / nPts;
      const x = mix(wfX0, wfX1, f);
      const env = Math.sin(f * Math.PI);
      const spike = Math.exp(-Math.pow((f - 0.52) * 14, 2)) * 38;
      const y =
        wfCy -
        (spike +
          env * (22 * Math.sin(f * 36) + 12 * Math.cos(f * 74) + 8 * Math.sin(f * 112)));
      wfPts.push([x, y]);
    }
    g.path(wfPts, P.coral, 2.4, intro * scanIn, false, false, 8);
    g.text('Cancer Imaging Signal', vpX + 470, vpY + 30, 21, 'anchor', {
      color: P.orange,
      a: intro * scanIn,
      weight: 700,
    });
  }

  // Rigid Frozen Weight Barrier Wall below viewport
  const wallY = ry + 432;
  drawTokenChip(g, rx + 64, wallY, rw - 128, 86, P.blue, {
    a: intro * mix(0.35, 1, rightIn),
    fillAlpha: 0.22,
    st: 2.6,
    glow: 8,
    main: true,
  });
  drawPadlock(g, rx + 126, wallY + 43, 0.9, {color: P.lightCyan, a: intro * mix(0.35, 1, rightIn)});
  g.text('Frozen Weights', rx + rw * 0.5, wallY + 43, 27, 'anchor', {
    color: P.lightCyan,
    a: intro * mix(0.4, 1, rightIn),
    weight: 700,
  });

  // Ricocheting Coral Prompt Arrows bouncing off the Frozen Wall!
  if (bounceIn > 0.01) {
    const bounceXs: readonly number[] = [rx + 230, rx + 410, rx + 590];
    bounceXs.forEach((bx, idx) => {
      // Incoming arrow from scan to wall
      g.bezier([bx, vpY + vpH + 6], [bx, wallY - 60], [bx, wallY - 35], [bx, wallY - 6], P.coral, {
        st: 2.8,
        a: intro * bounceIn,
        t: clamp(bounceIn * 1.6),
        arrow: true,
        glow: 10,
      });
      // Deflected ricochet path curving outward in coral
      const dir = idx === 0 ? -1 : idx === 2 ? 1 : 0.7;
      g.bezier(
        [bx, wallY - 6],
        [bx + dir * 48, wallY - 68],
        [bx + dir * 92, wallY - 76],
        [bx + dir * 112, wallY - 36],
        P.orange,
        {
          st: 2.4,
          a: intro * wallHit * 0.9,
          t: wallHit,
          arrow: true,
          dashed: true,
          glow: 8,
        },
      );
      drawCrossOut(g, bx, wallY - 12, 11, P.coral, {a: intro * wallHit * 0.85, st: 2.6});
    });
  }

  // Bottom Reveal: Must Tune Weights (gradient update formula foreshadowing SFT)
  if (tuneReveal > 0.01) {
    drawTokenChip(g, rx + 115, ry + rh - 108, rw - 230, 72, P.purple, {
      a: intro * tuneReveal,
      fillAlpha: 0.2,
      st: 2.2,
      glow: 12,
      main: false,
    });
    g.tex(
      `\\textcolor{${P.purple}}{\\theta \\leftarrow \\theta - \\eta\\,\\nabla_{\\theta}\\mathcal{L}}`,
      rx + rw * 0.5,
      ry + rh - 72,
      30,
      'formula',
      {
        a: intro * tuneReveal,
        write: onAt(b, 2455, 45), // finishes 2500 >> 2218
        glow: 8,
      },
    );
  }
}

// ============================================================================
// s49 · Zero-Shot Prompting & GPT-3 Shift (2833f · stable: 1300, 2408)
// ============================================================================
export function s49ZeroShotAndGpt3Shift(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const sweepT = ease((b.frame - 48) / 110); // 48..158 sweeps away few-shot demos
  const zeroPromptIn = onAt(b, 210, 54);
  const speedTextIn = onAt(b, 690, 48);
  const yesOutIn = onAt(b, 905, 44);
  const probFormulaIn = onAt(b, 1020, 44);

  const gpt3In = onAt(b, 1248, 52);
  const oldEraIn = onAt(b, 1824, 56);
  const oldStepsIn = onAt(b, 1956, 56);
  const newEraIn = onAt(b, 2340, 56);
  const fanOutIn = onAt(b, 2520, 60);

  // ==========================================================================
  // UPPER PANEL (y: 102..342): Zero-Shot Prompting (§17.7)
  // ==========================================================================
  drawFramePanel(g, 96, 104, 1728, 240, {
    borderColor: P.axis,
    accentColor: P.gold,
    a: intro * 0.85,
    st: 1.8,
    tick: 18,
    main: true,
  });
  g.text('Zero-Shot Prompting', 126, 140, 26, 'anchor', {
    color: P.gold,
    a: intro,
    align: 'left',
    weight: 700,
  });
  g.text('CS229 Notes §17.7', 1794, 140, 20, 'source', {
    color: P.gloss,
    a: intro * 0.85,
    align: 'right',
  });

  // Transient few-shot demo blocks sweeping smoothly leftward off stage
  const demoAlpha = intro * (1 - sweepT);
  if (demoAlpha > 0.01) {
    const slideDx = -mix(0, 140, sweepT);
    for (let i = 0; i < 3; i++) {
      const dx = 160 + i * 196 + slideDx;
      if (dx >= 52) {
        drawTokenChip(g, dx, 182, 172, 72, P.cyan, {
          a: demoAlpha * 0.78,
          fillAlpha: 0.14,
          st: 1.8,
          dashed: true,
          main: false,
        });
        g.text(`Demo ${i + 1}`, dx + 86, 218, 21, 'anchor', {color: P.cyan, a: demoAlpha});
      }
    }
  }

  // Clean Zero-Shot Prompt Bar sliding into place
  const barX = mix(790, 136, sweepT);
  const barW = mix(720, 992, sweepT);
  drawTokenChip(g, barX, 186, barW, 84, P.gold, {
    a: intro * mix(0.45, 1, zeroPromptIn),
    fillAlpha: 0.16,
    st: 2.2,
    glow: 10 * zeroPromptIn,
    main: true,
  });
  const [descA, speedA] = phaseSwap(ease((b.frame - 620) / 110));
  if (descA > 0.01) {
    g.text('Task Description + Format Only', barX + 26, 228, 25, 'sample', {
      color: P.gold,
      a: intro * zeroPromptIn * descA,
      align: 'left',
      font: 'mono',
    });
  }
  if (speedA > 0.01) {
    g.text('"Speed of light constant? Answer yes or no."', barX + 26, 228, 25, 'sample', {
      color: P.white,
      a: intro * speedA,
      align: 'left',
      font: 'mono',
    });
  }
  void speedTextIn;

  // Arrow -> Green "Yes" + Decoding Formula p_theta(. | x_task)
  if (yesOutIn > 0.01) {
    g.line([1142, 228, 1226, 228], P.green, 2.8, intro * yesOutIn, true, false, false, 10);
    drawTokenChip(g, 1236, 192, 140, 72, P.green, {
      a: intro * yesOutIn,
      fillAlpha: 0.24,
      st: 2.4,
      glow: 12,
      main: false,
    });
    g.text('Yes', 1306, 228, 32, 'sample', {
      color: P.green,
      a: intro * yesOutIn,
      font: 'mono',
      weight: 700,
    });
  }
  if (probFormulaIn > 0.01) {
    g.tex(
      `\\textcolor{${P.cyan}}{p_{\\theta}(\\cdot \\mid x_{\\mathrm{task}})}`,
      1604,
      228,
      36,
      'formula',
      {
        a: intro * probFormulaIn,
        write: onAt(b, 1050, 48), // finishes 1098 << 1300
        glow: 8,
      },
    );
  }

  // Center Milestone Bridge: GPT-3 Zero Weight Updates
  if (gpt3In > 0.01) {
    drawTokenChip(g, 662, 392, 596, 48, P.cyan, {
      a: intro * gpt3In,
      fillAlpha: 0.16,
      st: 1.8,
      glow: 10,
      main: false,
    });
    g.text('GPT-3 Shift · Zero Weight Updates', 960, 416, 24, 'anchor', {
      color: P.lightCyan,
      a: intro * gpt3In,
      weight: 700,
    });
  }

  // ==========================================================================
  // LOWER SPLIT (y: 462..834): Old Era (N Models) vs Post-GPT-3 (1 Model · Many Prompts)
  // ==========================================================================
  // Left Panel: Pre-GPT-3 Isolated Enterprise Pipelines
  const lx = 96;
  const ly = 462;
  const lw = 824;
  const lh = 372;
  drawFramePanel(g, lx, ly, lw, lh, {
    borderColor: P.axis,
    accentColor: P.coral,
    a: intro * mix(0.32, 0.95, oldEraIn),
    st: 1.8,
    tick: 16,
    main: true,
  });
  g.text('Pre-GPT-3 · Separate Models', lx + 28, ly + 36, 24, 'anchor', {
    color: P.coral,
    a: intro * mix(0.35, 1, oldEraIn),
    align: 'left',
    weight: 700,
  });

  const companies: readonly [string, string, number][] = [
    ['Company A', 'Model A', lx + 148],
    ['Company B', 'Model B', lx + 412],
    ['Company C', 'Model C', lx + 676],
  ];
  companies.forEach(([coName, modName, cx], idx) => {
    const ca = intro * oldEraIn * onAt(b, 1840 + idx * 45, 42);
    if (ca <= 0.01) return;
    // Company box
    drawTokenChip(g, cx - 104, ly + 72, 208, 46, P.gloss, {
      a: ca,
      fillAlpha: 0.12,
      st: 1.5,
      main: false,
    });
    g.text(coName, cx, ly + 95, 21, 'anchor', {color: P.white, a: ca});

    // Pipeline steps: Data -> Split -> Tune
    const sa = ca * oldStepsIn;
    const pipeLabels: readonly string[] = ['Labeled Data', 'Train / Dev', 'Tune + Serve'];
    pipeLabels.forEach((pl, pIdx) => {
      const py = ly + 146 + pIdx * 54;
      g.line([cx, py - 24, cx, py - 4], P.axis, 1.5, sa, true);
      g.rect([cx - 94, py, 188, 34], P.axis, 1.3, sa * 0.8);
      g.text(pl, cx, py + 17, 20, 'anchor', {color: P.gloss, a: sa});
    });

    // Custom Checkpoint box at bottom
    const my = ly + 306;
    drawTokenChip(g, cx - 104, my, 208, 46, P.coral, {
      a: sa,
      fillAlpha: 0.16,
      st: 1.8,
      main: false,
    });
    g.text(modName, cx, my + 23, 22, 'anchor', {color: P.coral, a: sa, weight: 700});
  });

  // Right Panel: Post-GPT-3 One Off-the-Shelf LLM -> Many Prompts & Workflows
  const rx = 1000;
  const ry = 462;
  const rw = 824;
  const rh = 372;
  drawFramePanel(g, rx, ry, rw, rh, {
    borderColor: P.cyan,
    accentColor: P.green,
    a: intro * mix(0.32, 1, newEraIn),
    st: 2.0,
    tick: 16,
    glow: 8 * newEraIn,
    main: true,
  });
  g.text('One Model · Many Prompts', rx + 28, ry + 36, 24, 'anchor', {
    color: P.green,
    a: intro * mix(0.35, 1, newEraIn),
    align: 'left',
    weight: 700,
  });

  // Single luminous central LLM core on left of Right Panel
  const coreX = rx + 36;
  const coreY = ry + 94;
  const coreW = 248;
  const coreH = 228;
  drawLlmCore(g, coreX, coreY, coreW, coreH, {
    color: P.cyan,
    color2: P.blue,
    a: intro * mix(0.35, 1, newEraIn),
    layers: 4,
    glow: 12 * newEraIn,
    formula: 'p_{\\theta}',
    formulaSize: 38,
    subLabel: 'Off-the-Shelf',
    subColor: P.lightCyan,
    pulse: (b.frame * 0.006) % 1,
  });

  // Fan-out beams to lightweight workflows on right
  const workflows: readonly [string, string, number, number][] = [
    ['Written Prompts', P.gold, ry + 112, onAt(b, 2550, 44)],
    ['Onboarding Docs', P.lightCyan, ry + 208, onAt(b, 2625, 44)],
    ['Agentic Workflows', P.green, ry + 304, onAt(b, 2710, 44)],
  ];
  workflows.forEach(([wfTxt, col, wy, win]) => {
    const wa = intro * fanOutIn * win;
    if (wa <= 0.01) return;
    const p0: Point = [coreX + coreW + 6, coreY + coreH * 0.5];
    const c1: Point = [coreX + coreW + 80, coreY + coreH * 0.5];
    const c2: Point = [rx + 408, wy];
    const p1: Point = [rx + 468, wy];
    g.bezier(p0, c1, c2, p1, col, {st: 2.8, a: wa, t: win, arrow: true, glow: 10});
    drawFlowBeads(g, p0, c1, c2, p1, b.frame * 0.01, col, {count: 2, r: 5, a: wa});
    drawTokenChip(g, rx + 478, wy - 32, 312, 64, col, {
      a: wa,
      fillAlpha: 0.18,
      st: 2.0,
      glow: 8,
      main: false,
    });
    g.text(wfTxt, rx + 634, wy + 1, 24, 'anchor', {color: col, a: wa, weight: 700});
  });
}

// ============================================================================
// s50 · Emergence, Distillation & SFT Segue (2511f · stable: 1186, 2134)
// ============================================================================
export function s50EmergenceDistillationSegue(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const axesIn = onAt(b, 140, 48);
  const emergentCurveT = onAt(b, 620, 120); // 620..740
  const threshIn = onAt(b, 850, 52);
  const frontierIn = onAt(b, 920, 48);

  const compactBaseIn = onAt(b, 1146, 52);
  const distillFlowT = onAt(b, 1550, 90); // 1550..1640 golden ribbon sweeps leftward
  const compactLiftT = ease((b.frame - 1660) / 190); // 1660..1850 lifts small model & modern curve
  const instrStreamT = onAt(b, 2150, 72); // 2150..2222 purple instruction data boosts further
  const sftBeaconIn = onAt(b, 2340, 54);

  // Full-stage 2D Scaling Plot
  const ax = createAxes2D({
    x0: 215,
    y0: 752,
    x1: 1690,
    y1: 152,
    xRange: [8, 12], // log10(Parameters): 10^8 .. 10^12
    yRange: [0, 100], // Zero-Shot Accuracy (%)
  });

  drawAxes2D(g, ax, {
    a: intro * mix(0.4, 1, axesIn),
    xTicks: [8, 9, 10, 11, 12],
    yTicks: [0, 25, 50, 75, 100],
    xFmt: v => (v === 8 ? '100M' : v === 9 ? '1B' : v === 10 ? '10B' : v === 11 ? '100B' : '1T'),
    yFmt: v => `${v}%`,
    gridAlpha: 0.13,
    main: true,
  });

  // Axis Labels
  g.text('Model Scale (Parameters)', 952, 822, 25, 'anchor', {
    color: P.gloss,
    a: intro * mix(0.4, 1, axesIn),
  });
  g.text('Zero-Shot Accuracy', 215, 106, 25, 'anchor', {
    color: P.lightCyan,
    a: intro * mix(0.4, 1, axesIn),
    align: 'left',
    weight: 700,
  });

  // Classic GPT-3 Emergent Step-Jump Curve (sharp sigmoid near 10^10.8)
  const emergentFn = (x: number) => 8 + 82 / (1 + Math.exp(-(x - 10.65) * 4.4));
  if (emergentCurveT > 0.01) {
    drawCurve2D(g, ax, emergentFn, {
      color: P.cyan,
      st: 3.8,
      a: intro * mix(1, 0.55, compactLiftT),
      t: emergentCurveT,
      glow: 12 * (1 - compactLiftT * 0.5),
      main: true,
    });
  }

  // Dashed Emergent Threshold Vertical Line at x = 10.65 (label cleanly placed in open right pocket!)
  if (threshIn > 0.01) {
    const tx = ax.px(10.65);
    g.line([tx, ax.y0, tx, ax.py(92)], P.gold, 2.0, intro * threshIn * 0.72, false, false, true);
    g.text('Emergence at Scale', tx + 20, ax.py(46), 24, 'anchor', {
      color: P.gold,
      a: intro * threshIn * mix(1, 0.85, compactLiftT),
      align: 'left',
      weight: 700,
    });
  }

  // Giant Frontier Model Node at upper-right summit (x = 11.65)
  const fx = ax.px(11.65);
  const fy = ax.py(emergentFn(11.65));
  if (frontierIn > 0.01) {
    drawRing(g, fx, fy, 34, P.gold, {st: 2.8, a: intro * frontierIn, glow: 16});
    drawGlowDot(g, fx, fy, 18, P.gold, {a: intro * frontierIn, glow: 18, coreRatio: 0.42});
    g.text('Frontier LLM', fx, 114, 25, 'anchor', {
      color: P.gold,
      a: intro * frontierIn,
      weight: 700,
    });
  }

  // Modern Distilled + Instruction-Tuned Curve lifting small models high!
  const instrBoost = 10 * instrStreamT;
  const modernFn = (x: number) =>
    mix(
      emergentFn(x),
      Math.min(96, 16 + (70 + instrBoost) / (1 + Math.exp(-(x - 8.75) * 2.35))),
      compactLiftT,
    );
  if (compactLiftT > 0.01) {
    drawCurve2D(g, ax, modernFn, {
      color: P.green,
      st: 4.0,
      a: intro * compactLiftT,
      t: 1,
      glow: 14,
      main: true,
    });
  }

  // Compact Small Model Node (x = 9.25, rises smoothly from classic low curve up to lifted modern curve!)
  const cx = ax.px(9.25);
  const cyBase = ax.py(emergentFn(9.25));
  const cyLifted = ax.py(modernFn(9.25));
  if (compactBaseIn > 0.01) {
    // Vertical lift track arrow
    if (compactLiftT > 0.04) {
      g.line([cx, cyBase - 14, cx, cyLifted + 18], P.green, 3.0, intro * compactLiftT * 0.9, true, false, false, 10);
    }
    const [dimColA, liftColA] = crossfade(compactLiftT);
    drawGlowDot(g, cx, cyLifted, 13, P.cyan, {a: intro * compactBaseIn * dimColA, glow: 10});
    drawRing(g, cx, cyLifted, 24, P.green, {st: 2.6, a: intro * compactBaseIn * liftColA, glow: 14});
    drawGlowDot(g, cx, cyLifted, 13, P.green, {a: intro * compactBaseIn * liftColA, glow: 16, coreRatio: 0.45});
    g.text('Compact Model', cx - 28, cyLifted - 34, 24, 'anchor', {
      color: P.lightCyan,
      a: intro * compactBaseIn * dimColA,
      align: 'right',
      weight: 700,
    });
    g.text('Compact Model', cx - 28, cyLifted - 34, 24, 'anchor', {
      color: P.green,
      a: intro * compactBaseIn * liftColA,
      align: 'right',
      weight: 700,
    });
  }

  // Luminous Golden Distillation Transfer Ribbon flowing leftward from Frontier -> Compact Model
  if (distillFlowT > 0.01) {
    const dp0: Point = [fx - 34, fy + 4];
    const dc1: Point = [fx - 260, fy - 56];
    const dc2: Point = [cx + 260, cyLifted - 72];
    const dp1: Point = [cx + 28, cyLifted - 10];
    g.bezier(dp0, dc1, dc2, dp1, P.gold, {
      st: 4.0,
      a: intro * distillFlowT,
      t: distillFlowT,
      arrow: true,
      glow: 16,
      main: true,
    });
    drawFlowBeads(g, dp0, dc1, dc2, dp1, b.frame * 0.012, P.gold, {
      count: 4,
      r: 6.5,
      a: intro * distillFlowT,
    });
    g.text('Distillation', (fx + cx) * 0.5, 114, 26, 'anchor', {
      color: P.gold,
      a: intro * distillFlowT,
      weight: 700,
    });
  }

  // Second Reason: Instruction-Following Data Stream feeding upward cleanly from top of chip!
  if (instrStreamT > 0.01) {
    const ix = ax.px(9.95);
    const iyTop = ax.py(modernFn(9.95)) + 16;
    const chipTopY = ax.y0 - 76;
    const ip0: Point = [ix, chipTopY - 6];
    const ic1: Point = [ix - 34, mix(chipTopY, iyTop, 0.35)];
    const ic2: Point = [ix + 30, mix(chipTopY, iyTop, 0.7)];
    const ip1: Point = [ix, iyTop];
    g.bezier(ip0, ic1, ic2, ip1, P.purple, {
      st: 3.4,
      a: intro * instrStreamT,
      t: instrStreamT,
      arrow: true,
      glow: 12,
    });
    drawFlowBeads(g, ip0, ic1, ic2, ip1, b.frame * 0.011, P.purple, {
      count: 3,
      r: 5.5,
      a: intro * instrStreamT,
    });
    drawTokenChip(g, ix - 146, chipTopY, 292, 50, P.purple, {
      a: intro * instrStreamT,
      fillAlpha: 0.2,
      st: 2.0,
      glow: 8,
      main: false,
    });
    g.text('Instruction Data', ix, chipTopY + 25, 23, 'anchor', {
      color: P.purple,
      a: intro * instrStreamT,
      weight: 700,
    });
  }

  // Clean Bridge Beacon to Supervised Finetuning (zero banned "Next:" / "Act 6" text!)
  if (sftBeaconIn > 0.01) {
    const bx = 1368;
    const by = 602;
    drawTokenChip(g, bx, by, 308, 78, P.purple, {
      a: intro * sftBeaconIn,
      fillAlpha: 0.24,
      st: 2.4,
      glow: 14,
      main: false,
    });
    g.text('Supervised Finetuning', bx + 154, by + 39, 25, 'anchor', {
      color: P.white,
      a: intro * sftBeaconIn,
      weight: 700,
    });
    g.bezier([ax.px(9.95) + 150, ax.y0 - 50], [1240, 690], [1290, by + 39], [bx - 10, by + 39], P.purple, {
      st: 2.6,
      a: intro * sftBeaconIn,
      t: sftBeaconIn,
      arrow: true,
      glow: 10,
    });
  }
}
