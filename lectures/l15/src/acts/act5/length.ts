import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  P,
  caption,
  clamp,
  ease,
  gradBar,
  heroDot,
  mix,
  node,
  number,
  panelGrad,
  sourceNote,
  subtleCamera,
  type Scene,
} from './geometry';

// ODIN Win-Rate Surface W(L, Q): apparent win rate climbs strongly with length L even at Q = 0.
function odinWinRate(L: number, Q: number): number {
  return 0.16 + 0.46 * Math.pow(Math.max(0, L), 0.88) + 0.34 * Q;
}

export const lengthBias: Scene = (g, b) => {
  subtleCamera(g, b, 1.012);
  const len = b.fade('length', 0.9);
  const opt = b.fade('optimize', 0.9);
  const gain = b.fade('gain', 1.8);
  const bed = b.fade('bed', 0.9);
  const before = b.fade('before', 0.9);
  const after = b.fade('after', 1.5);
  const odin = b.fade('odin', 1.0);
  const fit = b.fade('fit', 1.2);
  const turbo = b.fade('turbo', 1.0);
  const residual = b.fade('residual', 1.3);

  // Left Panel (x: 115..755): Singhal et al., 2023 Concrete Length Explosion (59 -> 243 tokens).
  panelGrad(g, [115, 130, 640, 405], P.blue, P.cyan, P.axis, 0.88, 'y', 0.1);
  caption(g, '成年人为什么不会滚下床？', 148, 178, 28, 0.48 + 0.52 * bed, 'left', P.white);

  const barLeft = 265;
  const maxW = 450;
  const unit = maxW / 260;

  // Row 0: Before RLHF (59 tokens)
  const y0 = 248;
  const w0 = 59 * unit;
  caption(g, 'RLHF 前', 148, y0 + 22, 24, 0.9, 'left', P.lightCyan);
  g.line([barLeft, y0 + 44, barLeft + maxW, y0 + 44], P.axis, 1.2, 0.55, false, true);
  gradBar(g, [barLeft, y0, w0, 44], P.blue, P.cyan, 0.35 + 0.65 * before, 'x', P.white);
  for (let k = 10; k < 59; k += 10) {
    const tx = barLeft + k * unit;
    g.line([tx, y0 + 2, tx, y0 + 42], P.bg, 1.4, 0.55 * before, false, false);
  }
  number(g, '59 tokens', barLeft + w0 + 18, y0 + 20, 25, 0.35 + 0.65 * before, P.lightCyan, 'left');

  // Row 1: After RLHF (59 -> 243 tokens)
  const y1 = 368;
  const curTok = mix(59, 243, after);
  const w1 = curTok * unit;
  caption(g, 'RLHF 后', 148, y1 + 22, 24, 0.9, 'left', P.coral);
  g.line([barLeft, y1 + 22, barLeft + maxW, y1 + 22], P.axis, 1.4, 0.65, false, true);
  gradBar(g, [barLeft, y1, w1, 44], P.orange, P.coral, 0.35 + 0.65 * after, 'x', P.white);
  for (let k = 10; k < 243; k += 10) {
    const tx = barLeft + k * unit;
    const vis = clamp((w1 - k * unit) / 8);
    g.line([tx, y1 + 2, tx, y1 + 42], P.bg, 1.4, 0.52 * vis * after, false, false);
  }
  number(g, Math.round(curTok) + ' tokens', barLeft + maxW, y1 + 66, 26, 0.25 + 0.75 * after, P.coral, 'right');

  // Luminous zoomRibbon linking 59-token bar to expanded 243-token bar.
  g.zoomRibbon([barLeft, barLeft + w0, y0 + 44], [barLeft, barLeft + w1, y1], P.orange, {
    fill2: P.coral,
    line: P.coral,
    st: 1.4,
    a: 0.22 + 0.55 * after,
    fillAlpha: 0.2,
    t: clamp(0.15 + 0.85 * after),
    main: false,
  });

  g.tex('59 \\to 243\\;\\text{tokens}', 148, 482, 30, 'formula', {
    color: P.gold,
    a: after,
    align: 'left',
    write: after,
  });
  sourceNote(g, 'Singhal et al., 2023', 730, 506, 0.35 + 0.65 * opt, 'right');

  // Bottom-Left: ODIN Decomposition Formula Panel (pure LaTeX with color linkage).
  panelGrad(g, [115, 578, 640, 210], P.blue, P.purple, P.lightCyan, 0.35 + 0.65 * odin, 'x', 0.14);
  caption(g, 'ODIN 胜率分解', 148, 622, 26, 0.45 + 0.55 * odin, 'left', P.white);
  g.tex(
    `W(L, Q) = \\textcolor{${P.coral}}{W_{\\text{len}}(L)} + \\textcolor{${P.green}}{\\Delta_{\\text{quality}}(Q)}`,
    435,
    696,
    31,
    'formula',
    {color: P.white, a: 0.25 + 0.75 * odin, write: odin},
  );
  caption(g, '剥离长度红利，识别真实质量增量', 435, 756, 22, 0.25 + 0.75 * residual, 'center', P.green);

  // Expressive 3D Stage #2 (Right Main Stage): 3D Length-Bias vs. True-Quality Win-Rate Surface.
  const orbitU = ease(b.frame / Math.max(1, b.row.frames));
  const cam = makeCam3D({
    yaw: mix(-0.78, -0.58, orbitU),
    pitch: 0.40,
    dist: 4.15,
    cx: 1300,
    cy: 472,
    scale: 1580,
    target: [0.52, 0.5, 0.46],
  });

  drawGrid3D(g, cam, {
    xRange: [0, 1.0],
    yRange: [0, 1.0],
    z: 0,
    stepX: 0.2,
    stepY: 0.25,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.28,
    borderAlpha: 0.72,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [0, 1.08],
    yRange: [0, 1.08],
    zRange: [0, 1.06],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.gloss,
    a: 0.88,
    st: 2.3,
    main: true,
  });

  // Painter-sorted translucent 3D ODIN win-rate surface W(L, Q).
  drawSurface3D(
    g,
    cam,
    (L, Q) => [L, Q, odinWinRate(L, Q)],
    [0, 1],
    [0, 1],
    {
      nu: 14,
      nv: 10,
      color: P.cyan,
      color2: P.blue,
      wireColor: P.lightCyan,
      wireSt: 0.7,
      a: 0.4 + 0.28 * Math.max(len, fit),
      shadeStrength: 0.52,
      yMaxScreen: 855,
      main: true,
    },
  );

  // Length-Hacking Ridge at Q = 0 (pure verbosity climb without quality improvement).
  const ridgePts: Vec3[] = Array.from({length: 25}, (_, i) => {
    const L = i / 24;
    return [L, 0, odinWinRate(L, 0)];
  });
  drawCurve3D(g, cam, ridgePts, P.coral, {st: 4.2, a: 0.6 + 0.4 * Math.max(len, fit), main: true});

  // ODIN scatter models hugging the Q ≈ 0.08 length baseline.
  const scatter: readonly [number, number, number][] = [
    [0.14, 0.06, 0.01], [0.24, 0.11, -0.02], [0.35, 0.05, 0.02],
    [0.46, 0.10, -0.01], [0.58, 0.08, 0.015], [0.71, 0.04, -0.015], [0.83, 0.09, 0.01],
  ];
  scatter.forEach(([L, Q, dz]) => {
    const p = cam.project([L, Q, odinWinRate(L, Q) + dz]);
    if (p.visible) g.dot(p.x, p.y, 5.5, P.gloss, 0.28 + 0.65 * fit, true);
  });

  // Focal hero dot #1 sliding up the pure-length Q = 0 slope as RLHF optimizes length.
  const hackL = mix(0.14, 0.84, gain);
  const hackP = cam.project([hackL, 0, odinWinRate(hackL, 0)]);
  if (hackP.visible) {
    heroDot(g, hackP.x, hackP.y, 9, P.coral, 0.45 + 0.55 * Math.max(len, gain), 7);
  }

  // GPT-3.5-turbo lifted vertically above the length baseline by true quality Q = 0.85.
  const tL = 0.62;
  const tQ = 0.85;
  const zBase = odinWinRate(tL, 0);
  const zObs = odinWinRate(tL, tQ);
  const zCur = mix(zBase, zObs, residual);
  const pBase = cam.project([tL, tQ, zBase]);
  const pObs = cam.project([tL, tQ, zCur]);
  const pRidgeRef = cam.project([tL, 0, zBase]);

  if (pRidgeRef.visible && pBase.visible) {
    g.line([pRidgeRef.x, pRidgeRef.y, pBase.x, pBase.y], P.gold, 2.0, 0.6 * residual, false, false, true);
  }
  if (pBase.visible && pObs.visible) {
    g.line([pBase.x, pBase.y, pObs.x, pObs.y], P.green, 4.0, residual, true, true);
    node(g, pBase.x, pBase.y, 6, P.gold, residual);
    heroDot(g, pObs.x, pObs.y, 10, P.green, turbo, 7);
    // Leader callout cleanly to the upper-right of the 3D surface (zero overlap).
    g.line([pObs.x + 12, pObs.y - 6, 1595, 198], P.green, 1.8, turbo * 0.85, false, false, true);
    number(g, 'GPT-3.5-turbo', 1608, 196, 26, turbo, P.green, 'left');
    g.tex('+\\Delta_{\\text{quality}}', 1608, 240, 27, 'formula', {
      color: P.green,
      a: residual,
      align: 'left',
      write: residual,
    });
  }

  // 3D Axis labels with generous clearance outside the surface.
  const lblL = cam.project([1.08, -0.18, 0]);
  const lblQ = cam.project([-0.18, 1.08, 0]);
  const lblW = cam.project([0, 0, 1.18]);
  if (lblL.visible) caption(g, '回答长度 L', lblL.x + 16, Math.min(820, lblL.y + 24), 24, 0.92, 'center', P.coral);
  if (lblQ.visible) caption(g, '真实质量 Q', lblQ.x - 18, Math.min(820, lblQ.y + 12), 24, 0.92, 'right', P.green);
  if (lblW.visible) caption(g, '评测胜率 W', lblW.x - 16, Math.max(102, lblW.y - 24), 24, 0.92, 'right', P.white);

  sourceNote(g, 'ODIN (Chen et al., 2024)', 1795, 845, 0.35 + 0.65 * odin, 'right');
};
