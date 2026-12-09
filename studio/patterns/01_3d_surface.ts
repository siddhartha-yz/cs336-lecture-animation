// Golden Pattern 01: 3D Mathematical Surface & Contours (cinema3d.ts)
// Demonstrates: Pure velvet-black 3D stage, smooth surface + iso-contours, trajectory glow,
// single color-coded floating g.tex equation, sparse 1-3 word English labels, zero camera jitter.
import {
  Clock,
  PALETTE as P,
  Stage,
  clamp,
  drawAxes3D,
  drawCurve3D,
  drawGlowDot,
  drawGrid3D,
  drawSurface3D,
  ease,
  makeCam3D,
  mix,
  on,
  safeText,
  type Vec3,
} from '../core';

export function pattern3DSurface(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tSurf = on(b, 'surface', 48);
  const tContour = on(b, 'contours', 48);
  const tPath = on(b, 'descent', 64);

  // Subtle deterministic yaw rotation only during active animation; zero idle sinusoidal drift.
  const cam = makeCam3D({
    cx: 860,
    cy: 560,
    scale: 880,
    yaw: mix(-0.78, -0.56, ease(tPath)),
    pitch: 0.52,
  });

  // Hero floating equation centered cleanly at top (single g.tex call, write from 0 -> 1)
  g.tex(
    `\\textcolor{${P.coral}}{J(\\theta_0, \\theta_1)} = \\frac{1}{2}\\sum_{i=1}^{m}\\bigl(\\textcolor{${P.green}}{h_\\theta(x^{(i)})} - \\textcolor{${P.cyan}}{y^{(i)}}\\bigr)^2`,
    960,
    102,
    42,
    'formula',
    {a: clamp(intro * 1.4), write: intro, glow: 8},
  );

  // 3D base grid + axes
  drawGrid3D(g, cam, {xRange: [-1.5, 1.5], yRange: [-1.5, 1.5], z: 0, stepX: 0.5, stepY: 0.5, a: intro * 0.25, color: P.axis});
  drawAxes3D(g, cam, {xRange: [-1.5, 1.5], yRange: [-1.5, 1.5], zRange: [0, 1.8], a: intro * 0.85, main: true});

  const pX = cam.project([1.72, -1.5, 0]);
  const pY = cam.project([-1.5, 1.72, 0]);
  const pZ = cam.project([-1.5, -1.5, 2.02]);
  g.tex(`\\textcolor{${P.gold}}{\\theta_0}`, pX.x, pX.y, 24, 'formula', {a: intro * 0.9});
  g.tex(`\\textcolor{${P.gold}}{\\theta_1}`, pY.x, pY.y, 24, 'formula', {a: intro * 0.9});
  g.tex(`\\textcolor{${P.coral}}{J(\\theta)}`, pZ.x, pZ.y, 24, 'formula', {a: intro * 0.9});

  // 3D paraboloid surface z = 0.12 + 0.62 * (0.8*u^2 + 1.1*v^2)
  const bowl = (u: number, v: number) => 0.12 + 0.62 * (0.8 * u * u + 1.1 * v * v);
  if (tSurf > 0.01) {
    drawSurface3D(g, cam, bowl, [-1.25, 1.25], [-1.25, 1.25], {
      nu: 16,
      nv: 16,
      color: P.blue,
      color2: P.gold,
      wireColor: P.cyan,
      a: tSurf * 0.62,
      main: true,
    });
  }

  // Projected iso-cost contour ellipses on z = 0 plane
  if (tContour > 0.01) {
    const levels = [0.35, 0.72, 1.15];
    levels.forEach((zVal, idx) => {
      const rU = Math.sqrt(Math.max(0.01, (zVal - 0.12) / (0.62 * 0.8)));
      const rV = Math.sqrt(Math.max(0.01, (zVal - 0.12) / (0.62 * 1.1)));
      const pts: Vec3[] = [];
      for (let i = 0; i <= 48; i++) {
        const th = (i / 48) * Math.PI * 2;
        pts.push([Math.cos(th) * rU, Math.sin(th) * rV, 0.01]);
      }
      drawCurve3D(g, cam, pts, idx === 0 ? P.gold : P.lightCyan, {
        st: idx === 0 ? 2.4 : 1.5,
        a: tContour * (idx === 0 ? 0.92 : 0.55),
      });
    });
  }

  // Steepest-descent path gliding into global minimum
  if (tPath > 0.01) {
    const steps = 28;
    const traj: Vec3[] = [];
    for (let i = 0; i <= steps; i++) {
      const frac = (i / steps) * tPath;
      const u = 1.15 * Math.pow(1 - frac, 1.7);
      const v = -0.95 * Math.pow(1 - frac, 2.2);
      traj.push([u, v, bowl(u, v) + 0.03]);
    }
    drawCurve3D(g, cam, traj, P.gold, {st: 3.4, a: 0.96, glow: 10});
    const head = cam.project(traj[traj.length - 1]);
    drawGlowDot(g, head.x, head.y, 7, P.gold, {a: 1, glow: 14, main: true});
  }

  // Sparse right-side callout (strictly <= 3 words, zero clutter, y <= 880)
  if (tPath > 0.25) {
    const aCall = ease((tPath - 0.25) / 0.5);
    safeText(g, 'Global Minimum', 1520, 440, 26, 'anchor', {color: P.gold, a: aCall, weight: 700});
    g.tex(`\\nabla_\\theta J(\\theta^*) = \\mathbf{0}`, 1520, 512, 34, 'formula', {
      color: P.green,
      a: aCall,
      glow: 6,
    });
  }
}
