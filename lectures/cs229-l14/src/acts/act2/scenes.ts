// CS229-L14 Act 2 (s11..s20): Contrastive Intuition, Augmentations & Balancing Forces.
// True 3B1B v4 Gold Standard: 100% pure English canvas, zero CJK, zero camera jitter, zero clutter.
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {drawBracket, drawGlowDot, drawRing, offAt, onAt, phaseSwap, safeText} from '../../kit';
import {drawAxes3D, drawGrid3D, makeCam3D, type Vec3} from '../../cinema3d';
import {PALETTE as P} from '../../theme/palette';
import {
  drawAirplaneGlyph,
  drawCatGlyph,
  drawEllipseContour,
  drawEncoderPrism,
  drawGeodesic3D,
  drawHypersphere3D,
  drawNode3D,
  drawRepelPair,
  drawSpring,
  drawStageFrame,
  drawVectorPhoto,
  hash01,
  norm3,
  slerp3,
} from './helpers';

type Draw = (g: Stage, b: Clock) => void;

// ============================================================================
// s11: Self-Supervised Contrastive Philosophy (2606f, stableFrames: [1204, 2215])
// 3D hypersphere S^{d-1}: two Huskies pull close via golden geodesic bond,
// Elephant pushed across hemisphere; supervised rings dissolve to pure unlabeled geometry.
// ============================================================================
function drawS11(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  // Smooth deterministic 3D orbit settling gently before reading holds
  const orbitT = ease(b.frame / 2200);
  const yaw = mix(-0.24, 0.14, orbitT);
  const cam = makeCam3D({yaw, pitch: 0.27, dist: 7.0, cx: 960, cy: 468, scale: 980});
  const R = 1.62;

  // Base 3D floor grid + coordinate triad (anchors apparatus scale cleanly)
  drawGrid3D(g, cam, {
    xRange: [-3.8, 3.8],
    yRange: [-1.0, 1.0],
    z: -1.55,
    stepX: 0.76,
    stepY: 0.5,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.22,
    borderAlpha: intro * 0.45,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-2.1, 2.1],
    yRange: [-1.6, 1.6],
    zRange: [-1.55, 1.85],
    origin: [0, 0, 0],
    ticks: 0,
    color: P.axis,
    a: intro * 0.45,
    st: 1.5,
    main: true,
  });

  // 3D hypersphere wireframe
  drawHypersphere3D(g, cam, R, {a: intro * 0.85, color: P.blue, equatorColor: P.cyan, main: true});

  // Background unlabeled manifold points (ambient unlabeled data cloud)
  const bgShow = onAt(b, 280, 48);
  const bgCount = 18;
  for (let i = 0; i < bgCount; i++) {
    const u = hash01(i * 19.3 + 3) * Math.PI * 2;
    const z = hash01(i * 41.7 + 11) * 1.6 - 0.8;
    const rxy = Math.sqrt(Math.max(0.05, 1 - z * z));
    const p: Vec3 = [Math.cos(u) * rxy * R, Math.sin(u) * rxy * R, z * R];
    const pr = cam.project(p);
    if (pr.visible) {
      g.dot(pr.x, pr.y, 4.2, P.gloss, intro * bgShow * 0.34);
    }
  }

  // Hero semantic trajectories on S^{d-1}
  const attractT = onAt(b, 940, 220); // pulls Huskies together by f=1160 (before stableFrame 1204)
  const repelT = onAt(b, 1340, 180);  // pushes Elephant away by f=1520
  const supRingA = onAt(b, 1660, 42) * offAt(b, 2320, 48); // supervised class halos appear then vanish
  const unlabGlow = onAt(b, 2380, 48);

  const h1Start: Vec3 = norm3([-0.92, -0.36, 0.42]);
  const h2Start: Vec3 = norm3([-0.38, -0.78, -0.24]);
  const h1End: Vec3 = norm3([-0.74, -0.46, 0.48]);
  const h2End: Vec3 = norm3([-0.60, -0.60, 0.38]);
  const h1Dir = slerp3(h1Start, h1End, attractT);
  const h2Dir = slerp3(h2Start, h2End, attractT);
  const h1Pos: Vec3 = [h1Dir[0] * R, h1Dir[1] * R, h1Dir[2] * R];
  const h2Pos: Vec3 = [h2Dir[0] * R, h2Dir[1] * R, h2Dir[2] * R];

  // Secondary Persian cat pair pulling close in upper hemisphere
  const c1Dir = slerp3(norm3([-0.15, 0.62, 0.72]), norm3([-0.12, 0.42, 0.88]), attractT);
  const c2Dir = slerp3(norm3([0.36, 0.55, 0.62]), norm3([0.08, 0.46, 0.86]), attractT);
  const c1Pos: Vec3 = [c1Dir[0] * R, c1Dir[1] * R, c1Dir[2] * R];
  const c2Pos: Vec3 = [c2Dir[0] * R, c2Dir[1] * R, c2Dir[2] * R];

  // Elephant node repelled across to far right-lower hemisphere
  const elStart: Vec3 = norm3([0.16, -0.52, 0.30]);
  const elEnd: Vec3 = norm3([0.92, 0.24, -0.32]);
  const elDir = slerp3(elStart, elEnd, repelT);
  const elPos: Vec3 = [elDir[0] * R, elDir[1] * R, elDir[2] * R];

  // Elastic golden geodesic bond between Husky 1 and Husky 2
  const bondA = onAt(b, 920, 48);
  drawGeodesic3D(g, cam, h1Dir, h2Dir, R, P.gold, {st: 3.6, a: intro * bondA, glow: 12});
  drawGeodesic3D(g, cam, c1Dir, c2Dir, R, P.lightCyan, {st: 2.6, a: intro * onAt(b, 1090, 42) * 0.85, glow: 8});

  // Repulsion coral geodesic from Husky 1 to Elephant
  const repelArcA = onAt(b, 1320, 48);
  drawGeodesic3D(g, cam, h1Dir, elDir, R, P.coral, {
    st: 2.8,
    a: intro * repelArcA * 0.88,
    dashed: true,
    glow: 10,
  });

  // Render hero 3D nodes
  const pH1 = drawNode3D(g, cam, h1Pos, 13, P.cyan, {a: intro * onAt(b, 860, 36), glow: 16, main: true});
  const pH2 = drawNode3D(g, cam, h2Pos, 13, P.cyan, {a: intro * onAt(b, 890, 36), glow: 16, main: true});
  const pC1 = drawNode3D(g, cam, c1Pos, 10, P.lightCyan, {a: intro * onAt(b, 1080, 36), glow: 12});
  const pC2 = drawNode3D(g, cam, c2Pos, 10, P.lightCyan, {a: intro * onAt(b, 1100, 36), glow: 12});
  const pEl = drawNode3D(g, cam, elPos, 14, P.coral, {a: intro * onAt(b, 1300, 36), glow: 16, main: true});

  // Supervised class halos (briefly shown during "human class labels", then removed for unlabeled breakthrough)
  if (supRingA > 0.01) {
    const hMx = (pH1.x + pH2.x) * 0.5;
    const hMy = (pH1.y + pH2.y) * 0.5;
    drawEllipseContour(g, hMx, hMy, 92, 68, P.gold, {st: 2.2, a: supRingA * 0.85, dashed: true, glow: 8});
    drawEllipseContour(g, pEl.x, pEl.y, 58, 58, P.coral, {st: 2.2, a: supRingA * 0.85, dashed: true, glow: 8});
    safeText(g, 'Class Labels', hMx - 90, hMy + 84, 24, 'anchor', {color: P.gold, a: supRingA});
  }
  if (unlabGlow > 0.01) {
    const hMx = (pH1.x + pH2.x) * 0.5;
    const hMy = (pH1.y + pH2.y) * 0.5;
    drawRing(g, hMx, hMy, 58, P.green, {st: 2.4, a: unlabGlow * 0.85, glow: 10});
    safeText(g, 'Zero Labels', hMx - 70, hMy + 84, 24, 'anchor', {color: P.green, a: unlabGlow});
  }

  // Sparse 1-2 word English labels anchored cleanly near nodes
  const huskyLblA = intro * onAt(b, 1030, 36);
  safeText(g, 'Husky', pH1.x - 68, pH1.y - 24, 26, 'anchor', {color: P.cyan, a: huskyLblA, weight: 700});
  safeText(g, 'Husky', pH2.x - 62, pH2.y + 38, 26, 'anchor', {color: P.cyan, a: huskyLblA});
  const catLblA = intro * onAt(b, 1110, 36);
  safeText(g, 'Cats', (pC1.x + pC2.x) * 0.5, Math.min(pC1.y, pC2.y) - 34, 24, 'anchor', {color: P.lightCyan, a: catLblA});
  const elLblA = intro * onAt(b, 1410, 36);
  safeText(g, 'Elephant', pEl.x + 84, pEl.y + 6, 28, 'anchor', {color: P.coral, a: elLblA, weight: 700});

  // Top-center single-call LaTeX philosophy equation (writes f=780..844, well before stableFrame 1204)
  const eqWrite = onAt(b, 780, 64);
  g.tex(`\\phi_\\theta(\\textcolor{${P.cyan}}{x_1}) \\approx \\phi_\\theta(\\textcolor{${P.cyan}}{x_2}),\\qquad \\phi_\\theta(\\textcolor{${P.cyan}}{x_1}) \\not\\approx \\phi_\\theta(\\textcolor{${P.coral}}{z})`, 960, 114, 42, 'formula', {color: P.white, a: intro * onAt(b, 770, 20), write: eqWrite});
}

// ============================================================================
// s12: Data Augmentation as Semantic Invariance (2755f, stableFrames: [1288, 2342])
// Vector scene x at left; two animated crop reticles slice top-right & bottom-left,
// then demonstrate horizontal flip, Gaussian blur, Gaussian noise, and color shift.
// ============================================================================
function drawS12(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);

  // Original photograph x at left-center
  const srcX = 140;
  const srcY = 235;
  const srcW = 470;
  const srcH = 470;
  drawVectorPhoto(g, srcX, srcY, srcW, srcH, {a: intro, borderColor: P.white, main: true});
  g.tex('x', srcX + srcW * 0.5, srcY - 38, 40, 'formula', {color: P.white, a: intro});

  // Two animated crop reticles on source image
  const cropShow = onAt(b, 1160, 48);
  const cropSlide = onAt(b, 1210, 66); // locked cleanly before stableFrame 1288!
  // Top-right crop box normalized: [0.34, 0.08, 0.94, 0.68]
  const c1u0 = mix(0.12, 0.34, cropSlide);
  const c1v0 = mix(0.12, 0.08, cropSlide);
  const c1u1 = c1u0 + 0.60;
  const c1v1 = c1v0 + 0.60;

  // Bottom-left crop box normalized: [0.06, 0.32, 0.66, 0.92]
  const c2u0 = mix(0.28, 0.06, cropSlide);
  const c2v0 = mix(0.28, 0.32, cropSlide);
  const c2u1 = c2u0 + 0.60;
  const c2v1 = c2v0 + 0.60;

  const r1x = srcX + c1u0 * srcW;
  const r1y = srcY + c1v0 * srcH;
  const r1w = (c1u1 - c1u0) * srcW;
  const r1h = (c1v1 - c1v0) * srcH;

  const r2x = srcX + c2u0 * srcW;
  const r2y = srcY + c2v0 * srcH;
  const r2w = (c2u1 - c2u0) * srcW;
  const r2h = (c2v1 - c2v0) * srcH;

  if (cropShow > 0.01) {
    g.rect([r1x, r1y, r1w, r1h], P.cyan, 3.0, intro * cropShow, false, true, 10);
    g.rect([r2x, r2y, r2w, r2h], P.gold, 3.0, intro * cropShow, false, true, 10);
  }

  // Destination frames on the right (top patch & bottom patch)
  const patchX = 1140;
  const patchW = 340;
  const patchH = 290;
  const p1Y = 155;
  const p2Y = 515;

  const stageRightA = intro * onAt(b, 500, 48);
  // Flowing extraction ribbons from crop reticles to right views
  const flowT = onAt(b, 1200, 72);
  g.bezier(
    [r1x + r1w, r1y + r1h * 0.45],
    [820, r1y + r1h * 0.3],
    [940, p1Y + patchH * 0.5],
    [patchX - 18, p1Y + patchH * 0.5],
    P.cyan,
    {st: 3.0, a: stageRightA * 0.9, t: Math.max(0.01, onAt(b, 520, 48)), arrow: true, glow: 8, main: true},
  );
  g.bezier(
    [r2x + r2w, r2y + r2h * 0.55],
    [820, r2y + r2h * 0.7],
    [940, p2Y + patchH * 0.5],
    [patchX - 18, p2Y + patchH * 0.5],
    P.gold,
    {st: 3.0, a: stageRightA * 0.9, t: Math.max(0.01, onAt(b, 560, 48)), arrow: true, glow: 8, main: true},
  );

  // Transformations timed precisely to narration words:
  // horizontal flips@1830, Gaussian blur@1938, Gaussian noise@2046, color shift / grayscale@2124..2352
  const flipT = onAt(b, 1820, 72);
  const blurT = onAt(b, 1930, 64);
  const noiseT = onAt(b, 2030, 64);
  const grayT = onAt(b, 2140, 120);

  // Interpolate crop from full view to sliced patch smoothly as cropSlide engages
  const topCrop: readonly [number, number, number, number] = [
    mix(0, c1u0, flowT),
    mix(0, c1v0, flowT),
    mix(1, c1u1, flowT),
    mix(1, c1v1, flowT),
  ];
  const botCrop: readonly [number, number, number, number] = [
    mix(0, c2u0, flowT),
    mix(0, c2v0, flowT),
    mix(1, c2u1, flowT),
    mix(1, c2v1, flowT),
  ];

  // Top augmented patch: Random Crop + Horizontal Flip + Gaussian Blur
  drawVectorPhoto(g, patchX, p1Y, patchW, patchH, {
    a: stageRightA,
    borderColor: P.cyan,
    crop: topCrop,
    flipT,
    blurT,
    main: true,
  });

  // Bottom augmented patch: Random Crop + Gaussian Noise + Color Shift/Grayscale
  drawVectorPhoto(g, patchX, p2Y, patchW, patchH, {
    a: stageRightA,
    borderColor: P.gold,
    crop: botCrop,
    noiseT,
    grayT,
    main: true,
  });

  // View math symbols beside right frames (always write=1 with smooth fade-in)
  g.tex('\\hat{x}', patchX + patchW + 52, p1Y + patchH * 0.5, 40, 'formula', {color: P.cyan, a: stageRightA});
  g.tex('\\tilde{x}', patchX + patchW + 52, p2Y + patchH * 0.5, 40, 'formula', {color: P.gold, a: stageRightA});

  // Clean augmentation stage callouts (1-2 word English labels, zero clutter, zero overlap)
  const [cropLblOut, flipLblIn] = phaseSwap(onAt(b, 1800, 48));
  const [cropLbl2Out, colorLblIn] = phaseSwap(onAt(b, 2040, 48));

  const cropTagA = stageRightA * onAt(b, 1210, 36);
  safeText(g, 'Random Crop', 865, 255, 28, 'anchor', {color: P.cyan, a: cropTagA * cropLblOut, weight: 700});
  safeText(g, 'Flip & Blur', 865, 255, 28, 'anchor', {color: P.cyan, a: stageRightA * flipLblIn, weight: 700});

  safeText(g, 'Random Crop', 865, 675, 28, 'anchor', {color: P.gold, a: cropTagA * cropLbl2Out, weight: 700});
  safeText(g, 'Color Shift', 865, 675, 28, 'anchor', {color: P.gold, a: stageRightA * colorLblIn, weight: 700});

  // Top-right visual transformation indicators (compact icons/dots, zero prose)
  const augOpA = intro * onAt(b, 800, 42);
  g.tex('\\mathcal{A}(\\cdot)', 865, 465, 36, 'formula', {color: P.white, a: augOpA});
}

// ============================================================================
// s13: Positive Pairs Through a Shared Encoder (2499f, stableFrames: [1150, 2124])
// Parallel lanes x -> (Seed 1, Seed 2) -> (\hat{x}, \tilde{x}) -> Shared \phi_\theta
// -> embedding space with teal spring pulling \phi_\theta(\hat{x}) & \phi_\theta(\tilde{x}) together.
// ============================================================================
function drawS13(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);

  // Far-left original photo x
  const x0 = 96;
  const y0 = 365;
  const sz = 188;
  drawVectorPhoto(g, x0, y0, sz, sz, {a: intro, borderColor: P.white, main: true});
  g.tex('x', x0 + sz * 0.5, y0 - 34, 36, 'formula', {color: P.white, a: intro});

  // Two stochastic augmentation branches (Seed 1 -> top, Seed 2 -> bottom)
  const branchA = intro * onAt(b, 210, 48);
  const topY = 278;
  const botY = 638;
  const viewX = 438;
  const viewSz = 160;

  g.bezier(
    [x0 + sz + 8, y0 + sz * 0.35],
    [340, y0 + sz * 0.2],
    [360, topY],
    [viewX - 12, topY],
    P.cyan,
    {st: 2.6, a: branchA, arrow: true, glow: 6, main: true},
  );
  g.bezier(
    [x0 + sz + 8, y0 + sz * 0.65],
    [340, y0 + sz * 0.8],
    [360, botY],
    [viewX - 12, botY],
    P.lightCyan,
    {st: 2.6, a: branchA, arrow: true, glow: 6, main: true},
  );

  safeText(g, 'Seed 1', 318, 286, 22, 'anchor', {color: P.cyan, a: branchA});
  safeText(g, 'Seed 2', 318, 634, 22, 'anchor', {color: P.lightCyan, a: branchA});

  // Augmented views \hat{x} and \tilde{x}
  const viewA = intro * onAt(b, 470, 48);
  drawVectorPhoto(g, viewX, topY - viewSz * 0.5, viewSz, viewSz, {
    a: viewA,
    borderColor: P.cyan,
    crop: [0.30, 0.08, 0.94, 0.72],
    flipT: 1,
    main: true,
  });
  drawVectorPhoto(g, viewX, botY - viewSz * 0.5, viewSz, viewSz, {
    a: viewA,
    borderColor: P.lightCyan,
    crop: [0.06, 0.30, 0.70, 0.94],
    grayT: 0.7,
    main: true,
  });
  g.tex('\\hat{x}', viewX + viewSz * 0.5, topY - viewSz * 0.5 - 30, 34, 'formula', {
    color: P.cyan,
    a: intro * onAt(b, 600, 36),
  });
  g.tex('\\tilde{x}', viewX + viewSz * 0.5, botY + viewSz * 0.5 + 34, 34, 'formula', {
    color: P.lightCyan,
    a: intro * onAt(b, 640, 36),
  });

  // Golden Positive Pair bracket linking both views (positive pair@1524)
  const pairA = intro * onAt(b, 1450, 42);
  drawBracket(g, viewX - 24, topY - 40, botY + 40, 'left', {color: P.gold, st: 2.4, a: pairA, hook: 14, glow: 8});
  safeText(g, 'Positive Pair', viewX + viewSz * 0.5, 458, 25, 'anchor', {color: P.gold, a: pairA, weight: 700});

  // Shared Encoder prisms (present softly from f=900 so stableFrame 1150 has full pipeline width, illuminates brightly at f=1720)
  const encBaseA = intro * onAt(b, 880, 56);
  const encActive = onAt(b, 1680, 54);
  const encA = encBaseA * mix(0.36, 1.0, encActive);
  const encX = 875;
  const encW = 190;
  const encH = 128;

  // Signal arrows into encoders
  g.line([viewX + viewSz + 10, topY, encX - encW * 0.5 - 12, topY], P.cyan, 2.6, encA, true, true, false, 6 * encActive);
  g.line([viewX + viewSz + 10, botY, encX - encW * 0.5 - 12, botY], P.lightCyan, 2.6, encA, true, true, false, 6 * encActive);

  // Smooth travelling pulse through both shared prisms
  const pulse = clamp((b.frame - 1780) / 140);
  drawEncoderPrism(g, encX, topY, encW, encH, P.cyan, {a: encA, pulseT: pulse, glow: 10 * encActive, main: true});
  drawEncoderPrism(g, encX, botY, encW, encH, P.cyan, {a: encA, pulseT: pulse, glow: 10 * encActive, main: true});

  // Shared weights vertical tie between the two encoders (split cleanly around label)
  const sharedA = intro * onAt(b, 1730, 42);
  g.line([encX - 10, topY + encH * 0.5 + 8, encX - 10, 430], P.gold, 2.2, sharedA, false, false, true, 6);
  g.line([encX + 10, topY + encH * 0.5 + 8, encX + 10, 430], P.gold, 2.2, sharedA, false, false, true, 6);
  g.line([encX - 10, 486, encX - 10, botY - encH * 0.5 - 8], P.gold, 2.2, sharedA, false, false, true, 6);
  g.line([encX + 10, 486, encX + 10, botY - encH * 0.5 - 8], P.gold, 2.2, sharedA, false, false, true, 6);
  safeText(g, 'Shared Encoder', encX, 458, 24, 'anchor', {color: P.gold, a: sharedA, weight: 700});

  // Right embedding plane stage (x in [1210, 1810], y in [185, 745])
  const embX0 = 1210;
  const embX1 = 1810;
  const embY0 = 190;
  const embY1 = 740;
  const embStageA = intro * onAt(b, 920, 56);
  drawStageFrame(g, embX0, embY0, embX1, embY1, embStageA * mix(0.45, 1, encActive), {grid: true, main: true});

  // Output arrows from encoders into embedding space
  const outA = intro * onAt(b, 1940, 48);
  const pullT = onAt(b, 2240, 190); // spring pulls vectors together smoothly
  const z1: Point = [mix(1395, 1475, pullT), mix(310, 422, pullT)];
  const z2: Point = [mix(1615, 1540, pullT), mix(620, 502, pullT)];

  g.bezier(
    [encX + encW * 0.5 + 10, topY],
    [1120, topY],
    [1160, z1[1]],
    [z1[0] - 24, z1[1]],
    P.cyan,
    {st: 2.5, a: outA * 0.85, arrow: true, glow: 6},
  );
  g.bezier(
    [encX + encW * 0.5 + 10, botY],
    [1120, botY],
    [1160, z2[1]],
    [z2[0] - 24, z2[1]],
    P.lightCyan,
    {st: 2.5, a: outA * 0.85, arrow: true, glow: 6},
  );

  // Teal attraction spring pulling \phi_\theta(\hat{x}) and \phi_\theta(\tilde{x}) close
  const springT = onAt(b, 2210, 54);
  drawSpring(g, z1, z2, {coils: 7, amp: 12, color: P.green, st: 3.0, a: outA, t: springT, glow: 12, lead: 18});

  // Glowing embedding points & vector labels
  drawGlowDot(g, z1[0], z1[1], 13, P.cyan, {a: outA, glow: 16, main: true});
  drawGlowDot(g, z2[0], z2[1], 13, P.lightCyan, {a: outA, glow: 16, main: true});
  g.tex('\\phi_\\theta(\\hat{x})', z1[0] + 18, z1[1] - 34, 30, 'formula', {color: P.cyan, a: outA, align: 'left'});
  g.tex('\\phi_\\theta(\\tilde{x})', z2[0] + 18, z2[1] + 38, 30, 'formula', {color: P.lightCyan, a: outA, align: 'left'});

  // Single-call top objective writes f=2230..2296 (strictly after stableFrame 2124!)
  const objWrite = onAt(b, 2230, 66);
  g.tex(`\\|\\textcolor{${P.cyan}}{\\phi_\\theta(\\hat{x})} - \\textcolor{${P.lightCyan}}{\\phi_\\theta(\\tilde{x})}\\|_2 \\downarrow`, 1510, 122, 38, 'formula', {color: P.white, a: intro * onAt(b, 2220, 20), write: objWrite});
}

// ============================================================================
// Shared deterministic 30-point (15 positive pairs) dataset for s14 -> s15 continuity
// ============================================================================
type PairNode = {
  cat: 0 | 1 | 2 | 3; // 0: Cats (cyan), 1: Airplanes (gold), 2: Chairs (purple), 3: Buildings (green)
  p1: Point;
  p2: Point;
};

const CAT_COLORS = [P.cyan, P.gold, P.purple, P.green] as const;
const CAT_NAMES = ['Cats', 'Airplanes', 'Chairs', 'Buildings'] as const;

const COLLAPSE_PAIRS: readonly PairNode[] = [
  // Cats (upper-left quadrant, 4 pairs = 8 pts)
  {cat: 0, p1: [345, 290], p2: [460, 260]},
  {cat: 0, p1: [425, 385], p2: [550, 355]},
  {cat: 0, p1: [305, 425], p2: [395, 485]},
  {cat: 0, p1: [665, 255], p2: [790, 305]},
  // Airplanes (upper-right quadrant, 4 pairs = 8 pts)
  {cat: 1, p1: [1110, 270], p2: [1240, 310]},
  {cat: 1, p1: [1455, 240], p2: [1585, 290]},
  {cat: 1, p1: [1315, 385], p2: [1455, 370]},
  {cat: 1, p1: [1515, 435], p2: [1625, 385]},
  // Chairs (lower-left quadrant, 4 pairs = 8 pts)
  {cat: 2, p1: [320, 575], p2: [445, 555]},
  {cat: 2, p1: [495, 650], p2: [615, 610]},
  {cat: 2, p1: [350, 675], p2: [440, 695]},
  {cat: 2, p1: [715, 540], p2: [835, 585]},
  // Buildings (lower-right quadrant, 3 pairs = 6 pts) -> total 15 pairs = 30 points
  {cat: 3, p1: [1085, 560], p2: [1215, 525]},
  {cat: 3, p1: [1415, 605], p2: [1545, 560]},
  {cat: 3, p1: [1310, 675], p2: [1460, 685]},
];

// ============================================================================
// s14: The Representation Collapse Trap (QUESTION #1, 2441f + 180f hold)
// stableFrames: [1138, 2075]
// STRICTLY keep (860..1060, 755..890) 100% CLEAR for engine's #FFD43B countdown arc!
// ============================================================================
function drawS14(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);

  // Clean embedding field strictly in y in [195, 738] so bottom-center (860..1060, 755..890) is spotless
  drawStageFrame(g, 210, 195, 1710, 738, intro * 0.9, {grid: true, main: true});

  const springDraw = onAt(b, 690, 84);
  // Subtle inward tension tease as "fails catastrophically" / "zero loss" arrives (settles calmly by f=2340)
  const tense = onAt(b, 1720, 260) * 0.24;

  // Draw 15 positive pairs (30 diverse colorful points) connected ONLY by inward teal attraction springs
  for (let i = 0; i < COLLAPSE_PAIRS.length; i++) {
    const pair = COLLAPSE_PAIRS[i];
    const col = CAT_COLORS[pair.cat];
    const delay = i * 8;
    const ptA = intro * onAt(b, 260 + delay, 40);

    // Pull gently toward pair midpoint + slight drift toward center (teasing collapse without revealing it)
    const mx = (pair.p1[0] + pair.p2[0]) * 0.5;
    const my = (pair.p1[1] + pair.p2[1]) * 0.5;
    const cx = 960;
    const cy = 466;
    const x1 = mix(mix(pair.p1[0], mx, tense), cx, tense * 0.35);
    const y1 = mix(mix(pair.p1[1], my, tense), cy, tense * 0.35);
    const x2 = mix(mix(pair.p2[0], mx, tense), cx, tense * 0.35);
    const y2 = mix(mix(pair.p2[1], my, tense), cy, tense * 0.35);

    // Inward teal spring ONLY (zero outward arrows anywhere)
    drawSpring(g, [x1, y1], [x2, y2], {
      coils: 5,
      amp: 7.5,
      color: P.green,
      st: 2.2,
      a: ptA * 0.88,
      t: springDraw,
      glow: 6,
      lead: 10,
    });

    drawGlowDot(g, x1, y1, 9.5, col, {a: ptA, glow: 11, main: true});
    drawGlowDot(g, x2, y2, 9.5, col, {a: ptA, glow: 11, main: true});
  }

  // Subtle quadrant category tags well inside safe zone (far from (960, 831))
  const catLblA = intro * onAt(b, 520, 42);
  safeText(g, 'Cats', 290, 232, 24, 'anchor', {color: P.cyan, a: catLblA});
  safeText(g, 'Airplanes', 1610, 224, 24, 'anchor', {color: P.gold, a: catLblA});
  safeText(g, 'Chairs', 290, 712, 24, 'anchor', {color: P.purple, a: catLblA});
  safeText(g, 'Buildings', 1610, 712, 24, 'anchor', {color: P.green, a: catLblA});

  // Top-left and top-right sparse 2-word suspense labels
  safeText(g, 'Attraction Only', 235, 114, 26, 'anchor', {
    color: P.green,
    a: intro * onAt(b, 350, 42),
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Zero Loss', 1685, 114, 26, 'anchor', {
    color: P.gold,
    a: intro * onAt(b, 2020, 42),
    align: 'right',
    weight: 700,
  });

  // Single-call amber/gold objective equation at top center
  // Writes f=1160..1232: strictly AFTER stableFrame 1138 and LONG BEFORE stableFrame 2075!
  const eqWrite = onAt(b, 1160, 72);
  const eqGlow = mix(6, 14, onAt(b, 1880, 60));
  g.tex('\\min_\\theta\\; \\mathbb{E}\\big[\\|\\phi_\\theta(\\hat{x}) - \\phi_\\theta(\\tilde{x})\\|_2^2\\big]', 960, 114, 40, 'formula', {color: P.gold, a: intro * onAt(b, 1150, 20), write: eqWrite, glow: eqGlow});
}

// ============================================================================
// s15: Collapse Revealed & The Repulsive Counterbalance (2503f, stableFrames: [1168, 2128])
// All 30 points implode into single white singularity c (L=0, I=0); then smooth
// rewind + coral shockwave radiates outward introducing opposing repulsive force!
// ============================================================================
function drawS15(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const cx = 960;
  const cy = 475;

  // Stage frame stays visible (ensures stableFrame 1168 has full 78%x63% apparatus even at singularity!)
  drawStageFrame(g, 210, 195, 1710, 755, intro * 0.9, {grid: true, main: true});

  // Phase 1: Implosion to singularity (f=680..1120, fully collapsed before stableFrame 1168!)
  // Phase 2: Rewind & expansion into repulsive equilibrium (f=1840..2110, settled before stableFrame 2128!)
  const implodeT = onAt(b, 680, 440);
  const rewindT = onAt(b, 1840, 270);
  const collapseFrac = implodeT * (1 - rewindT);

  // Subtle collapse trails converging to singularity
  const trailA = implodeT * (1 - rewindT * 0.9) * 0.35;

  // Compute each point's trajectory: from s14 position -> singularity (cx,cy) -> cleanly separated cluster!
  const quadCenters: readonly Point[] = [
    [450, 325],   // Cats
    [1470, 325],  // Airplanes
    [450, 625],   // Chairs
    [1470, 625],  // Buildings
  ];

  for (let i = 0; i < COLLAPSE_PAIRS.length; i++) {
    const pair = COLLAPSE_PAIRS[i];
    const col = CAT_COLORS[pair.cat];
    const qc = quadCenters[pair.cat];
    const angle = (i % 4) * 1.55 + pair.cat * 0.7;
    const sepX1 = qc[0] + Math.cos(angle) * 62 - 22;
    const sepY1 = qc[1] + Math.sin(angle) * 44 - 14;
    const sepX2 = qc[0] + Math.cos(angle) * 62 + 22;
    const sepY2 = qc[1] + Math.sin(angle) * 44 + 14;

    const base1X = mix(pair.p1[0], sepX1, rewindT);
    const base1Y = mix(pair.p1[1], sepY1, rewindT);
    const base2X = mix(pair.p2[0], sepX2, rewindT);
    const base2Y = mix(pair.p2[1], sepY2, rewindT);

    const x1 = mix(base1X, cx, collapseFrac);
    const y1 = mix(base1Y, cy, collapseFrac);
    const x2 = mix(base2X, cx, collapseFrac);
    const y2 = mix(base2Y, cy, collapseFrac);

    if (trailA > 0.01) {
      g.line([pair.p1[0], pair.p1[1], x1, y1], col, 1.4, intro * trailA, false, false, true);
      g.line([pair.p2[0], pair.p2[1], x2, y2], col, 1.4, intro * trailA, false, false, true);
    }

    // Positive springs visible before collapse and after rewind
    const sprA = intro * (1 - collapseFrac);
    if (sprA > 0.02) {
      drawSpring(g, [x1, y1], [x2, y2], {coils: 4, amp: 6, color: P.green, st: 2.0, a: sprA * 0.85, glow: 5, lead: 8});
    }

    const ptA = intro * mix(1, 0.15, collapseFrac);
    drawGlowDot(g, x1, y1, mix(9.5, 4.5, collapseFrac), col, {a: ptA, glow: 10});
    drawGlowDot(g, x2, y2, mix(9.5, 4.5, collapseFrac), col, {a: ptA, glow: 10});
  }

  // Dead white singularity c at center during collapse state
  const singA = intro * ease((collapseFrac - 0.55) / 0.45);
  if (singA > 0.01) {
    drawRing(g, cx, cy, 48, P.coral, {st: 2.2, a: singA * 0.75, glow: 12});
    drawRing(g, cx, cy, 26, P.white, {st: 2.6, a: singA * 0.9, glow: 16});
    drawGlowDot(g, cx, cy, 14, P.white, {a: singA, glow: 22});
    g.tex('\\phi_\\theta(x) \\equiv c', cx, cy + 78, 38, 'formula', {color: P.white, a: singA});
  }

  // Collapse metrics: L = 0 (green) & I(x;\phi) = 0 (coral)
  // Write f=1060..1120 (fully written before stableFrame 1168!), fade out cleanly before rewind
  const statVis = intro * onAt(b, 1050, 24) * offAt(b, 1800, 48);
  const statWrite = onAt(b, 1060, 60);
  if (statVis > 0.01) {
    g.tex('\\mathcal{L} = 0', 540, 475, 42, 'formula', {color: P.green, a: statVis, write: statWrite});
    g.tex('I(x;\\,\\phi) = 0', 1380, 475, 42, 'formula', {color: P.coral, a: statVis, write: statWrite});
  }

  // Coral repulsive shockwave radiating outward during rewind (f=1900..2130)
  const shockT = onAt(b, 1900, 170);
  if (shockT > 0.01 && shockT < 0.99) {
    const srx = mix(28, 560, shockT);
    const sry = mix(20, 315, shockT);
    const sa = Math.sin(shockT * Math.PI) * 0.85;
    drawEllipseContour(g, cx, cy, srx, sry, P.coral, {st: 3.4, a: sa, dashed: false, glow: 14});
    drawEllipseContour(g, cx, cy, srx * 0.72, sry * 0.72, P.orange, {st: 2.0, a: sa * 0.55, dashed: false, glow: 8});
  }

  // Opposing repulsive arrows between the 4 quadrants once separated
  const repelShow = intro * onAt(b, 2060, 56);
  if (repelShow > 0.01) {
    // Horizontal & vertical & diagonal repulsions across center
    drawRepelPair(g, [560, 325], [1360, 325], {color: P.coral, st: 2.8, a: repelShow * 0.9, glow: 10, gap: 36, pad: 42});
    drawRepelPair(g, [560, 625], [1360, 625], {color: P.coral, st: 2.8, a: repelShow * 0.9, glow: 10, gap: 36, pad: 42});
    drawRepelPair(g, [450, 390], [450, 560], {color: P.coral, st: 2.4, a: repelShow * 0.8, glow: 8, gap: 18, pad: 22});
    drawRepelPair(g, [1470, 390], [1470, 560], {color: P.coral, st: 2.4, a: repelShow * 0.8, glow: 8, gap: 18, pad: 22});

    // Cluster contours
    for (let c = 0; c < 4; c++) {
      drawEllipseContour(g, quadCenters[c][0], quadCenters[c][1], 132, 92, CAT_COLORS[c], {
        st: 1.8,
        a: repelShow * 0.55,
        dashed: true,
      });
      safeText(g, CAT_NAMES[c], quadCenters[c][0], quadCenters[c][1] + (c < 2 ? -108 : 112), 24, 'anchor', {
        color: CAT_COLORS[c],
        a: repelShow,
      });
    }
  }

  // Top-center phase-swapped title indicator (zero overlap!)
  const [collapseOut, repelIn] = phaseSwap(onAt(b, 1820, 64));
  safeText(g, 'Collapse', 960, 118, 38, 'anchor', {
    color: P.coral,
    a: intro * onAt(b, 120, 42) * collapseOut,
    weight: 700,
  });
  safeText(g, 'Attract vs Repel', 960, 118, 38, 'anchor', {
    color: P.white,
    a: intro * repelIn,
    weight: 700,
  });
}

// ============================================================================
// s16: Negative Pairs & Augmentation Type Check (2294f, stableFrames: [1072, 1950])
// Upper branch: x -> (\hat{x}, \tilde{x}); Lower branch: z -> [Type Check] -> \hat{z}.
// Shared encoder \phi_\theta -> embedding space with teal spring & dual coral repulsions.
// ============================================================================
function drawS16(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);

  // Upper branch: source x -> \hat{x} & \tilde{x}
  const xPos = 104;
  const xY = 235;
  const imgSz = 128;
  drawVectorPhoto(g, xPos, xY, imgSz, imgSz, {a: intro, borderColor: P.cyan, variant: 'cat', main: true});
  g.tex('x', xPos + imgSz * 0.5, xY - 26, 32, 'formula', {color: P.cyan, a: intro});

  const viewX = 435;
  const vSz = 112;
  const v1Y = 175;
  const v2Y = 335;
  const upFlowA = intro * onAt(b, 140, 42);
  g.bezier([xPos + imgSz + 8, xY + 45], [320, xY + 30], [345, v1Y + vSz * 0.5], [viewX - 10, v1Y + vSz * 0.5], P.cyan, {
    st: 2.2,
    a: upFlowA,
    arrow: true,
  });
  g.bezier([xPos + imgSz + 8, xY + 85], [320, xY + 100], [345, v2Y + vSz * 0.5], [viewX - 10, v2Y + vSz * 0.5], P.lightCyan, {
    st: 2.2,
    a: upFlowA,
    arrow: true,
  });
  drawVectorPhoto(g, viewX, v1Y, vSz, vSz, {
    a: upFlowA,
    borderColor: P.cyan,
    crop: [0.3, 0.08, 0.94, 0.72],
    flipT: 1,
    main: true,
  });
  drawVectorPhoto(g, viewX, v2Y, vSz, vSz, {
    a: upFlowA,
    borderColor: P.lightCyan,
    crop: [0.06, 0.30, 0.70, 0.94],
    grayT: 0.65,
    main: true,
  });
  g.tex('\\hat{x}', viewX + vSz * 0.5, v1Y - 24, 28, 'formula', {color: P.cyan, a: upFlowA});
  g.tex('\\tilde{x}', viewX + vSz * 0.5, v2Y + vSz + 28, 28, 'formula', {color: P.lightCyan, a: upFlowA});

  // Lower branch: random different image z -> Type Check augmentation gate -> \hat{z}
  const zA = intro * onAt(b, 390, 48);
  const zY = 585;
  drawVectorPhoto(g, xPos, zY, imgSz, imgSz, {a: zA, borderColor: P.coral, variant: 'building', main: true});
  g.tex('z', xPos + imgSz * 0.5, zY + imgSz + 30, 32, 'formula', {color: P.coral, a: zA});

  // Explicit Type Check augmentation gate box between z and \hat{z}
  const tcA = intro * onAt(b, 710, 48);
  const gateX = 278;
  const gateY = 602;
  const gateW = 114;
  const gateH = 94;
  g.line([xPos + imgSz + 8, zY + imgSz * 0.5, gateX - 8, gateY + gateH * 0.5], P.coral, 2.4, tcA, true);
  g.rect([gateX, gateY, gateW, gateH], P.gold, 2.4, tcA, false, true, 10);
  g.tex('\\mathcal{A}', gateX + gateW * 0.5, gateY + gateH * 0.5, 32, 'formula', {color: P.gold, a: tcA});
  safeText(g, 'Type Check', gateX + gateW * 0.5, gateY - 24, 22, 'anchor', {color: P.gold, a: tcA, weight: 700});

  // Augmented z hat (\hat{z})
  const zHatA = intro * onAt(b, 810, 48);
  const v3Y = 593;
  g.line([gateX + gateW + 8, gateY + gateH * 0.5, viewX - 10, v3Y + vSz * 0.5], P.coral, 2.4, zHatA, true);
  drawVectorPhoto(g, viewX, v3Y, vSz, vSz, {
    a: zHatA,
    borderColor: P.coral,
    variant: 'building',
    crop: [0.18, 0.14, 0.86, 0.86],
    flipT: 1,
    main: true,
  });
  // Write \hat{z} = \mathcal{A}(z) cleanly at f=840..900 (finished long before stableFrame 1072!)
  g.tex('\\hat{z} = \\mathcal{A}(z)', viewX + vSz * 0.5, v3Y + vSz + 34, 28, 'formula', {
    color: P.coral,
    a: zHatA,
    write: onAt(b, 840, 60),
  });

  // Shared Encoder column (x=820, 3 weight-tied prisms)
  const encVis = intro * onAt(b, 920, 48);
  const encActive = onAt(b, 1240, 48);
  const encX = 815;
  const encW = 160;
  const encH = 98;
  const eY1 = v1Y + vSz * 0.5;
  const eY2 = v2Y + vSz * 0.5;
  const eY3 = v3Y + vSz * 0.5;

  const pPulse = clamp((b.frame - 1280) / 140);
  drawEncoderPrism(g, encX, eY1, encW, encH, P.cyan, {a: encVis * mix(0.45, 1, encActive), pulseT: pPulse, main: true});
  drawEncoderPrism(g, encX, eY2, encW, encH, P.cyan, {a: encVis * mix(0.45, 1, encActive), pulseT: pPulse, main: true});
  drawEncoderPrism(g, encX, eY3, encW, encH, P.coral, {a: encVis * mix(0.45, 1, encActive), pulseT: pPulse, main: true});

  g.line([viewX + vSz + 10, eY1, encX - encW * 0.5 - 10, eY1], P.cyan, 2.2, encVis, true);
  g.line([viewX + vSz + 10, eY2, encX - encW * 0.5 - 10, eY2], P.lightCyan, 2.2, encVis, true);
  g.line([viewX + vSz + 10, eY3, encX - encW * 0.5 - 10, eY3], P.coral, 2.2, encVis * zHatA, true);

  // Dashed shared weight vertical link (split cleanly around Shared label)
  const midSharedY = (eY2 + eY3) * 0.5;
  g.line([encX, eY1 + encH * 0.5 + 6, encX, eY2 - encH * 0.5 - 6], P.gold, 2.0, encVis, false, false, true);
  g.line([encX, eY2 + encH * 0.5 + 6, encX, midSharedY - 22], P.gold, 2.0, encVis, false, false, true);
  g.line([encX, midSharedY + 22, encX, eY3 - encH * 0.5 - 6], P.gold, 2.0, encVis, false, false, true);
  safeText(g, 'Shared', encX, midSharedY, 22, 'anchor', {color: P.gold, a: encVis * encActive});

  // Right embedding plane (x in [1145, 1815], y in [165, 765])
  const embA = intro * onAt(b, 940, 48);
  drawStageFrame(g, 1145, 165, 1815, 765, embA, {grid: true, main: true});

  const embPtsA = intro * onAt(b, 1340, 48);
  const posPull = onAt(b, 1840, 140);
  const negPush = onAt(b, 1850, 170);

  const pXhat: Point = [mix(1275, 1320, posPull), mix(260, 295, posPull)];
  const pXtil: Point = [mix(1540, 1485, posPull), mix(345, 315, posPull)];
  const pZhat: Point = [mix(1530, 1665, negPush), mix(545, 665, negPush)];

  // Arrows from encoders into embedding space
  g.bezier([encX + encW * 0.5 + 10, eY1], [1040, eY1], [1090, pXhat[1]], [pXhat[0] - 24, pXhat[1]], P.cyan, {
    st: 2.2,
    a: embPtsA * 0.72,
    arrow: true,
  });
  g.bezier([encX + encW * 0.5 + 10, eY2], [1040, eY2], [1090, pXtil[1] + 24], [pXtil[0] - 24, pXtil[1] + 6], P.lightCyan, {
    st: 2.2,
    a: embPtsA * 0.72,
    arrow: true,
  });
  g.bezier([encX + encW * 0.5 + 10, eY3], [1040, eY3], [1090, pZhat[1]], [pZhat[0] - 24, pZhat[1]], P.coral, {
    st: 2.2,
    a: embPtsA * 0.72,
    arrow: true,
  });

  // Teal positive attraction spring
  drawSpring(g, pXhat, pXtil, {coils: 5, amp: 8, color: P.green, st: 2.8, a: embPtsA, t: onAt(b, 1520, 48), glow: 10, lead: 14});

  // Dual coral repulsion arrows driving both x views away from \hat{z}
  const repA = intro * onAt(b, 1740, 54);
  drawRepelPair(g, pXhat, pZhat, {color: P.coral, st: 2.6, a: repA * 0.85, glow: 10, gap: 18, pad: 24});
  drawRepelPair(g, pXtil, pZhat, {color: P.coral, st: 2.8, a: repA, glow: 12, gap: 18, pad: 24});

  // Embedding points & labels
  drawGlowDot(g, pXhat[0], pXhat[1], 12, P.cyan, {a: embPtsA, glow: 14, main: true});
  drawGlowDot(g, pXtil[0], pXtil[1], 12, P.lightCyan, {a: embPtsA, glow: 14, main: true});
  drawGlowDot(g, pZhat[0], pZhat[1], 13, P.coral, {a: embPtsA, glow: 16, main: true});

  g.tex('\\phi_\\theta(\\hat{x})', pXhat[0], pXhat[1] - 36, 28, 'formula', {color: P.cyan, a: embPtsA, align: 'center'});
  g.tex('\\phi_\\theta(\\tilde{x})', pXtil[0] + 22, pXtil[1] - 12, 28, 'formula', {color: P.lightCyan, a: embPtsA, align: 'left'});
  g.tex('\\phi_\\theta(\\hat{z})', pZhat[0] - 20, pZhat[1] + 40, 28, 'formula', {color: P.coral, a: embPtsA, align: 'right'});

  // Clean 2-word badges inside embedding stage
  safeText(g, 'Negative Pair', 1480, 114, 34, 'anchor', {color: P.coral, a: intro * onAt(b, 1720, 42), weight: 700});
  safeText(g, 'Attract', (pXhat[0] + pXtil[0]) * 0.5, 240, 22, 'anchor', {color: P.green, a: embPtsA * onAt(b, 1550, 36)});
  safeText(g, 'Repel', 1690, 492, 24, 'anchor', {color: P.coral, a: repA, weight: 700});
}

// ============================================================================
// s17: False-Negative Collision (2150f, stableFrames: [1000, 1828])
// Two Persian cats (x and randomly sampled z) sit side-by-side inside the same semantic
// region, yet a coral repulsive gradient erroneously shoves them apart!
// ============================================================================
function drawS17(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);

  // Focused 2D embedding plane
  drawStageFrame(g, 220, 185, 1700, 775, intro * 0.9, {grid: true, main: true});

  // Semantic Persian Cat neighborhood halo at center-left
  const haloCx = 820;
  const haloCy = 495;
  const catZoneA = intro * onAt(b, 680, 54);
  drawEllipseContour(g, haloCx, haloCy, 320, 200, P.cyan, {
    st: 2.2,
    a: catZoneA * 0.55,
    dashed: true,
    glow: 6,
    main: true,
  });
  safeText(g, 'Semantic Neighborhood', haloCx, haloCy - 224, 24, 'anchor', {color: P.gloss, a: catZoneA * 0.85});

  // Secondary Airplane neighborhood at upper-right (echoing lecture's second example @1230)
  const planeA = intro * onAt(b, 1180, 48);
  const pCx = 1445;
  const pCy = 340;
  drawEllipseContour(g, pCx, pCy, 165, 105, P.gold, {st: 1.8, a: planeA * 0.45, dashed: true});
  drawAirplaneGlyph(g, pCx - 48, pCy + 6, 26, P.gold, planeA * 0.85, 6);
  drawAirplaneGlyph(g, pCx + 48, pCy - 8, 26, P.gold, planeA * 0.85, 6);
  safeText(g, 'Airplanes', pCx, pCy - 124, 24, 'anchor', {color: P.gold, a: planeA});

  // Counterproductive repulsion erupts at f=1590..1920 pushing Cat 1 and Cat 2 apart!
  const collisionA = intro * onAt(b, 1590, 48);
  const shoveT = onAt(b, 1660, 190); // smooth outward drift
  const c1X = mix(690, 585, shoveT);
  const c2X = mix(950, 1055, shoveT);
  const cY = 495;

  // Cat 1 (x) and Cat 2 (z) nodes + crisp geometric cat icons
  const cat1A = intro * onAt(b, 740, 42);
  const cat2A = intro * onAt(b, 920, 42);

  // Soft true-affinity dashed link BEFORE collision (crossfades smoothly out when coral repulsion takes over)
  const affinityA = cat2A * (1 - collisionA * 0.72);
  if (affinityA > 0.01) {
    g.line([c1X + 52, cY, c2X - 52, cY], P.green, 2.2, affinityA * 0.8, false, false, true, 6);
  }

  // Erroneous coral repulsion arrow pair shoving Cat 1 & Cat 2 apart
  if (collisionA > 0.01) {
    drawRepelPair(g, [c1X + 46, cY], [c2X - 46, cY], {
      color: P.coral,
      st: 3.6,
      a: collisionA,
      t: onAt(b, 1610, 48),
      glow: 14,
      gap: 20,
      pad: 16,
      main: true,
    });
    // Warning ring around collision zone
    drawRing(g, haloCx, cY, 34, P.coral, {st: 2.6, a: collisionA * 0.9, glow: 12});
    // Cross mark inside warning ring (collision)
    g.line([haloCx - 12, cY - 12, haloCx + 12, cY + 12], P.coral, 3.0, collisionA, false, false, false, 8);
    g.line([haloCx + 12, cY - 12, haloCx - 12, cY + 12], P.coral, 3.0, collisionA, false, false, false, 8);
  }

  // Render Cat 1 & Cat 2
  drawRing(g, c1X, cY, 48, P.cyan, {st: 2.6, a: cat1A, glow: 10, main: true});
  drawCatGlyph(g, c1X, cY, 34, P.cyan, cat1A, 8);
  safeText(g, 'Cat 1', c1X, cY - 72, 26, 'anchor', {color: P.cyan, a: cat1A, weight: 700});
  g.tex('\\phi_\\theta(\\hat{x})', c1X, cY + 76, 30, 'formula', {color: P.cyan, a: cat1A});

  drawRing(g, c2X, cY, 48, P.lightCyan, {st: 2.6, a: cat2A, glow: 10, main: true});
  drawCatGlyph(g, c2X, cY, 34, P.lightCyan, cat2A, 8);
  safeText(g, 'Cat 2', c2X, cY - 72, 26, 'anchor', {color: P.lightCyan, a: cat2A, weight: 700});
  g.tex('\\phi_\\theta(\\hat{z})', c2X, cY + 76, 30, 'formula', {color: P.lightCyan, a: cat2A});

  // Erroneous gradient label (writes f=1650..1710, strictly between stableFrames 1000 and 1828!)
  g.tex('-\\nabla \\mathcal{L}_{\\text{neg}}', haloCx, cY + 82, 34, 'formula', {
    color: P.coral,
    a: collisionA,
    write: onAt(b, 1650, 60),
    glow: 10,
  });

  // Top-center label
  safeText(g, 'False Negative', 960, 114, 38, 'anchor', {
    color: P.coral,
    a: intro * onAt(b, 1600, 42),
    weight: 700,
  });
}

// ============================================================================
// s18: Why Collateral Damage Balances Out (2534f, stableFrames: [1174, 2154])
// 60-node diverse constellation: 58 strong valid coral repulsions vs 2 faint false-negative
// collisions, plus right-side analytical net-force balance chart showing dominance.
// ============================================================================
type PoolNode = {x: number; y: number; cat: number; isCollision: boolean};

const POOL_NODES: readonly PoolNode[] = (() => {
  const out: PoolNode[] = [];
  const centers: readonly Point[] = [
    [350, 480], // 0: Cats (only 2 other cats -> 2 collisions!)
    [830, 290], // 1: Airplanes
    [965, 470], // 2: Chairs
    [885, 665], // 3: Buildings
    [590, 260], // 4: Ships
    [605, 695], // 5: Trees
  ];
  // 2 neighbor cats (false-negative collisions)
  out.push({x: 295, y: 405, cat: 0, isCollision: true});
  out.push({x: 315, y: 560, cat: 0, isCollision: true});
  // 58 unrelated nodes distributed cleanly across the 5 other clusters (12, 12, 12, 11, 11)
  const counts = [0, 12, 12, 12, 11, 11];
  let idx = 0;
  for (let c = 1; c < centers.length; c++) {
    const [cx, cy] = centers[c];
    for (let k = 0; k < counts[c]; k++) {
      const ang = (k / counts[c]) * Math.PI * 2 + hash01(idx * 17.3) * 0.5;
      const rad = 26 + hash01(idx * 31.1 + 5) * 74;
      out.push({
        x: cx + Math.cos(ang) * rad,
        y: cy + Math.sin(ang) * rad * 0.85,
        cat: c,
        isCollision: false,
      });
      idx++;
    }
  }
  return out;
})();

const POOL_COLORS = [P.cyan, P.gold, P.purple, P.green, P.lightCyan, P.orange] as const;

function drawS18(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);

  // Left constellation stage (x in [125, 1130], y in [165, 795])
  drawStageFrame(g, 125, 165, 1130, 795, intro * 0.85, {grid: false, main: true});

  const anchor: Point = [395, 485];
  const validRayT = onAt(b, 1160, 180);
  const collRayA = intro * onAt(b, 1580, 48);

  // Draw 58 valid repulsion rays first (clean luminous fan)
  for (let i = 0; i < POOL_NODES.length; i++) {
    const n = POOL_NODES[i];
    const nodeA = intro * onAt(b, 320 + i * 7, 36);
    if (!n.isCollision) {
      const rT = clamp(validRayT * 1.15 - (i / 60) * 0.25);
      if (rT > 0.01) {
        const tx = mix(anchor[0], n.x, rT);
        const ty = mix(anchor[1], n.y, rT);
        g.line([anchor[0], anchor[1], tx, ty], P.coral, 1.35, nodeA * 0.34);
      }
    } else if (collRayA > 0.01) {
      // Only 2 faint dashed amber/pink false-negative collisions
      g.line([anchor[0], anchor[1], n.x, n.y], P.pink, 2.4, collRayA * 0.9, true, false, true, 8);
    }
    drawGlowDot(g, n.x, n.y, n.isCollision ? 8 : 6.5, POOL_COLORS[n.cat], {a: nodeA, glow: n.isCollision ? 10 : 5});
  }

  // Anchor Cat node
  drawRing(g, anchor[0], anchor[1], 24, P.cyan, {st: 2.6, a: intro, glow: 12, main: true});
  drawGlowDot(g, anchor[0], anchor[1], 11, P.white, {a: intro, glow: 14});
  safeText(g, 'Cats', 250, 485, 22, 'anchor', {color: P.cyan, a: intro * onAt(b, 860, 36), weight: 700});
  safeText(g, 'Airplanes', 835, 194, 22, 'anchor', {color: P.gold, a: intro * onAt(b, 1380, 36)});
  safeText(g, 'Chairs', 965, 376, 22, 'anchor', {color: P.purple, a: intro * onAt(b, 1440, 36)});
  safeText(g, 'Buildings', 885, 768, 22, 'anchor', {color: P.green, a: intro * onAt(b, 1500, 36)});

  // Right analytical statistical balance panel (x in [1205, 1815], y in [165, 795])
  const panelA = intro * onAt(b, 840, 48);
  drawStageFrame(g, 1205, 165, 1815, 795, panelA * 0.85, {grid: false, main: true});

  const barX = 1255;
  const barMaxW = 490;
  const validBarGrow = onAt(b, 1220, 96);
  const collBarGrow = onAt(b, 1580, 72);

  // Bar 1: Valid Negatives (58 / 60 = 96.7%)
  safeText(g, 'Valid Negatives', barX, 240, 26, 'anchor', {color: P.coral, a: panelA, align: 'left', weight: 700});
  safeText(g, '96.7%', barX + barMaxW, 240, 26, 'number', {color: P.white, a: panelA * validBarGrow, align: 'right'});
  g.rect([barX, 268, barMaxW, 38], P.axis, 1.4, panelA * 0.6);
  if (validBarGrow > 0.01) {
    g.gradRect([barX, 268, barMaxW * 0.967 * validBarGrow, 38], P.coral, P.orange, {
      line: P.coral,
      st: 1.5,
      a: panelA,
      glow: 10,
      main: true,
    });
  }

  // Bar 2: Rare Collisions (2 / 60 = 3.3%)
  safeText(g, 'Rare Collisions', barX, 372, 26, 'anchor', {color: P.pink, a: panelA, align: 'left', weight: 700});
  safeText(g, '3.3%', barX + barMaxW, 372, 26, 'number', {color: P.gloss, a: panelA * collBarGrow, align: 'right'});
  g.rect([barX, 400, barMaxW, 38], P.axis, 1.4, panelA * 0.6);
  if (collBarGrow > 0.01) {
    g.data([barX, 400, Math.max(14, barMaxW * 0.033 * collBarGrow), 38], P.pink, panelA, 8);
  }

  // Probability equation (writes f=1620..1684, strictly between stableFrames 1174 and 2154!)
  g.tex('P(\\text{collision}) \\ll 1', 1510, 520, 36, 'formula', {
    color: P.gold,
    a: panelA * onAt(b, 1610, 20),
    write: onAt(b, 1620, 64),
  });

  // Net-force vector sum visualization at bottom of right panel
  const netA = panelA * onAt(b, 1920, 56);
  const vecY = 665;
  const vStart = 1275;
  const vPosLen = 435 * netA;
  const vNegLen = 28 * netA;
  safeText(g, 'Net Force', 1510, 610, 24, 'anchor', {color: P.green, a: netA, weight: 700});
  if (netA > 0.02) {
    // Huge constructive signal vector pointing right
    g.line([vStart, vecY, vStart + vPosLen, vecY], P.green, 5.0, netA, true, true, false, 12);
    // Tiny opposing collateral vector pointing left at tip
    g.line([vStart + vPosLen, vecY + 26, vStart + vPosLen - vNegLen, vecY + 26], P.pink, 3.0, netA * 0.85, true);
    // Crisp resultant marker
    g.dot(vStart + vPosLen - vNegLen, vecY + 26, 5, P.white, netA);
  }
}

// ============================================================================
// s19: Clusters, Breeds & Emergent Hierarchy (2794f, stableFrames: [1300, 2375])
// cinema3d.ts 3D hypersphere comparison:
// 1) Refutes dim uniform random circle spacing (snaps positive pairs with huge loss)
// 2) Forms tight first-order sub-clusters (Breed A, Breed B inside Cats)
// 3) Secondary hierarchy: Dogs at moderate angular distance, Airplanes far opposite!
// ============================================================================
function drawS19(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const orbitT = ease(b.frame / 2500);
  const yaw = mix(-0.22, 0.14, orbitT);
  const cam = makeCam3D({yaw, pitch: 0.27, dist: 7.0, cx: 960, cy: 472, scale: 980});
  const R = 1.64;

  // 3D base floor grid (anchors apparatus size cleanly)
  drawGrid3D(g, cam, {
    xRange: [-3.8, 3.8],
    yRange: [-1.0, 1.0],
    z: -1.56,
    stepX: 0.76,
    stepY: 0.5,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.20,
    borderAlpha: intro * 0.42,
    main: true,
  });
  drawHypersphere3D(g, cam, R, {a: intro * 0.88, color: P.blue, equatorColor: P.cyan, main: true});

  // Phase 1 (f=240..1160): Dim ghost uniform random spacing around equator + stretched snapping positive cords
  const ghostIn = onAt(b, 260, 48);
  const ghostOut = offAt(b, 1120, 64);
  const ghostA = intro * ghostIn * ghostOut;
  if (ghostA > 0.01) {
    const nU = 12;
    const eqDirs: Vec3[] = [];
    for (let i = 0; i < nU; i++) {
      const th = (i / nU) * Math.PI * 2;
      eqDirs.push([Math.cos(th), Math.sin(th), 0]);
    }
    // Stretched orange/coral broken tension arcs across the sphere between positive twins
    const snapA = ghostA * onAt(b, 740, 48);
    if (snapA > 0.01) {
      drawGeodesic3D(g, cam, eqDirs[0], eqDirs[5], R, P.orange, {st: 3.0, a: snapA * 0.9, dashed: true, glow: 10});
      drawGeodesic3D(g, cam, eqDirs[2], eqDirs[8], R, P.coral, {st: 3.0, a: snapA * 0.9, dashed: true, glow: 10});
      drawGeodesic3D(g, cam, eqDirs[4], eqDirs[10], R, P.orange, {st: 2.6, a: snapA * 0.8, dashed: true, glow: 8});
    }
    for (let i = 0; i < nU; i++) {
      const d = eqDirs[i];
      drawNode3D(g, cam, [d[0] * R, d[1] * R, d[2] * R], 8.5, P.gloss, {a: ghostA * 0.72, glow: 4});
    }
    safeText(g, 'Uniform Spread', 960, 118, 34, 'anchor', {color: P.gloss, a: ghostA, weight: 700});
  }

  // Phase 2 (f=1160..2794): Tight first-order sub-clusters + secondary hierarchical geometry!
  const hierA = intro * onAt(b, 1180, 64);
  const settleT = onAt(b, 1260, 260);
  const dogShow = intro * onAt(b, 2120, 60);
  const planeShow = intro * onAt(b, 2180, 60);

  // Cluster anchors on S^{d-1}
  const breedACenter: Vec3 = norm3([-0.78, -0.34, 0.52]);
  const breedBCenter: Vec3 = norm3([-0.54, -0.56, 0.62]);
  const dogsCenter: Vec3 = norm3([0.08, -0.68, 0.72]);       // moderate angular distance from Cats (~45 deg)
  const planesCenter: Vec3 = norm3([0.84, 0.36, -0.40]);     // opposite hemisphere (~155 deg)

  const paintCluster = (
    center: Vec3,
    count: number,
    spread: number,
    color: string,
    alpha: number,
    seedBase: number,
  ) => {
    if (alpha <= 0.01) return;
    for (let i = 0; i < count; i++) {
      const dx = (hash01(seedBase + i * 7.1) - 0.5) * 2;
      const dy = (hash01(seedBase + i * 13.7) - 0.5) * 2;
      const dz = (hash01(seedBase + i * 23.3) - 0.5) * 2;
      const scattered = norm3([center[0] + dx * 0.65, center[1] + dy * 0.65, center[2] + dz * 0.65]);
      const tight = norm3([center[0] + dx * spread, center[1] + dy * spread, center[2] + dz * spread]);
      const dir = slerp3(scattered, tight, settleT);
      drawNode3D(g, cam, [dir[0] * R, dir[1] * R, dir[2] * R], 9.5, color, {a: alpha, glow: 12, main: i === 0});
    }
  };

  paintCluster(breedACenter, 5, 0.12, P.cyan, hierA, 101);
  paintCluster(breedBCenter, 5, 0.12, P.lightCyan, hierA, 202);
  paintCluster(dogsCenter, 5, 0.14, P.gold, hierA * dogShow, 303);
  paintCluster(planesCenter, 5, 0.14, P.coral, hierA * planeShow, 404);

  // Geodesic angular-distance arcs illustrating secondary hierarchy
  const arcCatsDogs = hierA * onAt(b, 2220, 60);
  const arcCatsPlanes = hierA * onAt(b, 2280, 60);
  if (arcCatsDogs > 0.01) {
    drawGeodesic3D(g, cam, breedBCenter, dogsCenter, R, P.gold, {st: 3.2, a: arcCatsDogs, glow: 10});
  }
  if (arcCatsPlanes > 0.01) {
    drawGeodesic3D(g, cam, breedACenter, planesCenter, R, P.coral, {st: 2.8, a: arcCatsPlanes * 0.88, dashed: true, glow: 10});
  }

  // Projected clean 1-2 word cluster labels
  const pA = cam.project([breedACenter[0] * R, breedACenter[1] * R, breedACenter[2] * R]);
  const pB = cam.project([breedBCenter[0] * R, breedBCenter[1] * R, breedBCenter[2] * R]);
  const pD = cam.project([dogsCenter[0] * R, dogsCenter[1] * R, dogsCenter[2] * R]);
  const pP = cam.project([planesCenter[0] * R, planesCenter[1] * R, planesCenter[2] * R]);

  if (hierA > 0.01) {
    // Dashed outer Cats family enclosure around Breed A + Breed B
    const catMx = (pA.x + pB.x) * 0.5;
    const catMy = (pA.y + pB.y) * 0.5;
    drawEllipseContour(g, catMx, catMy, 118, 86, P.cyan, {st: 1.8, a: hierA * 0.5, dashed: true});
    safeText(g, 'Breed A', pA.x - 86, pA.y + 8, 22, 'anchor', {color: P.cyan, a: hierA, weight: 700});
    safeText(g, 'Breed B', pB.x - 56, pB.y - 46, 22, 'anchor', {color: P.lightCyan, a: hierA, weight: 700});
    safeText(g, 'Same Breed', catMx - 24, catMy + 108, 22, 'anchor', {color: P.green, a: hierA * onAt(b, 1780, 42)});
  }
  if (dogShow > 0.01) {
    safeText(g, 'Dogs', pD.x + 16, pD.y - 54, 26, 'anchor', {color: P.gold, a: dogShow, weight: 700});
  }
  if (planeShow > 0.01) {
    safeText(g, 'Airplanes', pP.x + 86, pP.y + 12, 26, 'anchor', {color: P.coral, a: planeShow, weight: 700});
  }

  // Top hierarchy inequality (writes f=2230..2302, finishes cleanly BEFORE stableFrame 2375!)
  const ineqWrite = onAt(b, 2230, 72);
  g.tex(`\\theta(\\textcolor{${P.cyan}}{\\text{Cats}},\\,\\textcolor{${P.gold}}{\\text{Dogs}}) < \\theta(\\textcolor{${P.cyan}}{\\text{Cats}},\\,\\textcolor{${P.coral}}{\\text{Airplanes}})`, 960, 114, 38, 'formula', {color: P.white, a: intro * onAt(b, 2220, 20), write: ineqWrite});

  // Secondary hierarchy subtitle badge
  safeText(g, 'Secondary Hierarchy', 1355, 228, 24, 'anchor', {
    color: P.gold,
    a: intro * onAt(b, 2520, 48),
    weight: 700,
  });
}

// ============================================================================
// s20: Unlabeled Diversity & Force Equilibrium (2576f, stableFrames: [1204, 2190])
// Left: narrow single-species cat bubble (constant coral collisions).
// Right: vast multi-domain semantic universe settling into balanced equilibrium
// of positive attraction springs and soft negative repulsion halos.
// ============================================================================
function drawS20(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);

  // Left panel: Narrow single-species pool (x in [115, 810], y in [180, 785])
  const leftCx = 462;
  const leftCy = 490;
  const leftR = 205;
  drawStageFrame(g, 115, 180, 810, 785, intro * 0.85, {main: true});
  drawRing(g, leftCx, leftCy, leftR, P.coral, {st: 2.6, a: intro * 0.78, glow: 8, main: true});

  const leftPts: Point[] = [];
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2 + 0.25;
    const rad = 42 + hash01(i * 19.7 + 2) * (leftR - 72);
    leftPts.push([leftCx + Math.cos(ang) * rad, leftCy + Math.sin(ang) * rad]);
  }

  // Constant false-negative collision web inside the cats-only bubble
  const collWebA = intro * onAt(b, 520, 64);
  for (let i = 0; i < leftPts.length; i++) {
    const j = (i + 3) % leftPts.length;
    const k = (i + 5) % leftPts.length;
    g.line([leftPts[i][0], leftPts[i][1], leftPts[j][0], leftPts[j][1]], P.coral, 1.8, collWebA * 0.62, false, false, true);
    if (i % 2 === 0) {
      g.line([leftPts[i][0], leftPts[i][1], leftPts[k][0], leftPts[k][1]], P.pink, 1.5, collWebA * 0.45, false, false, true);
    }
  }
  for (let i = 0; i < leftPts.length; i++) {
    drawGlowDot(g, leftPts[i][0], leftPts[i][1], 8.5, P.cyan, {a: intro * onAt(b, 260 + i * 10, 36), glow: 9});
  }
  safeText(g, 'Narrow Pool', leftCx, 224, 30, 'anchor', {color: P.coral, a: intro * onAt(b, 220, 42), weight: 700});
  safeText(g, 'Cats Only', leftCx, 742, 24, 'anchor', {color: P.cyan, a: intro * onAt(b, 360, 42)});

  // Right panel: Vast luminous Diverse Universe settling into balanced islands (x in [895, 1815], y in [180, 785])
  const rightA = intro * onAt(b, 1060, 60);
  drawStageFrame(g, 895, 180, 1815, 785, rightA * 0.9, {grid: true, main: true});

  const islands: readonly {cx: number; cy: number; col: string; name: string}[] = [
    {cx: 1095, cy: 365, col: P.cyan, name: 'Cats'},
    {cx: 1355, cy: 365, col: P.gold, name: 'Dogs'},
    {cx: 1625, cy: 365, col: P.coral, name: 'Airplanes'},
    {cx: 1095, cy: 625, col: P.purple, name: 'Chairs'},
    {cx: 1355, cy: 645, col: P.green, name: 'Buildings'},
    {cx: 1625, cy: 625, col: P.lightCyan, name: 'Nature'},
  ];

  // Smooth convergence from scattered raw web photos into clean semantic islands
  const eqT = onAt(b, 1820, 280);
  const forceA = rightA * onAt(b, 2220, 56);

  // Soft inter-island repulsion lines (equilibrium spacing)
  if (forceA > 0.01) {
    const pairs: readonly [number, number][] = [
      [0, 1], [1, 2], [3, 4], [4, 5], [0, 3], [1, 4], [2, 5],
    ];
    for (const [aIdx, bIdx] of pairs) {
      const ia = islands[aIdx];
      const ib = islands[bIdx];
      drawRepelPair(g, [ia.cx, ia.cy], [ib.cx, ib.cy], {
        color: P.coral,
        st: 1.8,
        a: forceA * 0.55,
        glow: 6,
        gap: 24,
        pad: 62,
      });
    }
  }

  for (let k = 0; k < islands.length; k++) {
    const isl = islands[k];
    const iA = rightA * onAt(b, 1100 + k * 28, 42);
    // Island aura
    drawEllipseContour(g, isl.cx, isl.cy, 74, 56, isl.col, {st: 1.8, a: iA * eqT * 0.55, dashed: true, glow: 6});

    // 4 points per island pulled together by crisp positive springs
    const pts: Point[] = [];
    for (let j = 0; j < 4; j++) {
      const ang = (j / 4) * Math.PI * 2 + k * 0.6;
      const sx = 1355 + (hash01(k * 23 + j * 7 + 1) - 0.5) * 620;
      const sy = 480 + (hash01(k * 41 + j * 11 + 3) - 0.5) * 440;
      const tx = isl.cx + Math.cos(ang) * 30;
      const ty = isl.cy + Math.sin(ang) * 22;
      pts.push([mix(sx, tx, eqT), mix(sy, ty, eqT)]);
    }
    // Positive attraction springs inside each island
    if (forceA > 0.01) {
      drawSpring(g, pts[0], pts[2], {coils: 4, amp: 5, color: P.green, st: 2.0, a: forceA * 0.9, glow: 6, lead: 6});
      drawSpring(g, pts[1], pts[3], {coils: 4, amp: 5, color: P.green, st: 2.0, a: forceA * 0.9, glow: 6, lead: 6});
    }
    for (const [px, py] of pts) {
      drawGlowDot(g, px, py, 7.5, isl.col, {a: iA, glow: 10});
    }
    safeText(g, isl.name, isl.cx, isl.cy + (k < 3 ? -74 : 78), 22, 'anchor', {color: isl.col, a: iA * eqT});
  }

  safeText(g, 'Diverse Universe', 1355, 214, 30, 'anchor', {color: P.green, a: rightA, weight: 700});

  // Top-center equilibrium equation (writes f=2240..2304, strictly AFTER stableFrame 2190!)
  g.tex(`\\textcolor{${P.green}}{F_{\\text{attract}}} + \\textcolor{${P.coral}}{F_{\\text{repel}}} = 0`, 960, 114, 40, 'formula', {color: P.white, a: intro * onAt(b, 2230, 20), write: onAt(b, 2240, 64)});
}

const scenes: Record<string, Draw> = {
  s11: drawS11,
  s12: drawS12,
  s13: drawS13,
  s14: drawS14,
  s15: drawS15,
  s16: drawS16,
  s17: drawS17,
  s18: drawS18,
  s19: drawS19,
  s20: drawS20,
};

export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
