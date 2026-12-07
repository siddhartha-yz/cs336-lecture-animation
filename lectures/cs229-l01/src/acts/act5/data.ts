// Deterministic 3D flight paths, quadruped kinematics, 5-pillar map, and Portland 47 / quadratic bowl models
// for Stanford CS229 L01 Act 5 (Reinforcement Learning, 5-Pillar Synthesis & Bridge to Linear Regression).
import type {Vec3} from '../../cinema3d';
import {clamp, ease, mix} from '../../stage';

export type HeliFrame3D = {
  pos: Vec3;
  fwd: Vec3; // unit nose direction
  up: Vec3; // unit rotor mast direction (points downward during inverted loop!)
  right: Vec3; // unit starboard direction
};

function norm3(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function cross3(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

/**
 * Smooth 3D Stanford Autonomous Helicopter aerobatic vertical loop + gentle S-bank ribbon.
 * Parameter u in [0, 1]:
 *   u = 0.00..0.18: level approach & hover entry
 *   u = 0.18..0.82: sweeping vertical aerobatic loop (apex u = 0.50 is FULLY INVERTED!)
 *   u = 0.82..1.00: recovery glide & crisp level exit
 */
export function heliLoopPos(u: number): Vec3 {
  const t = clamp(u);
  if (t < 0.18) {
    const f = t / 0.18;
    return [mix(-2.35, -0.95, f), -0.42 + 0.12 * Math.sin(f * Math.PI), -0.22 + 0.06 * Math.sin(f * Math.PI)];
  }
  if (t <= 0.82) {
    const f = (t - 0.18) / 0.64; // 0..1 around the 360° vertical loop
    const ang = -Math.PI * 0.5 + f * Math.PI * 2; // starts bottom (-pi/2), apex at +pi/2 (f=0.5), returns bottom
    const R = 1.12;
    const cx = mix(-0.95, 0.85, f);
    const cy = mix(-0.30, 0.36, f) + 0.28 * Math.sin(f * Math.PI * 2);
    const cz = 0.90;
    return [cx + Math.cos(ang) * R * 1.15, cy, cz + Math.sin(ang) * R];
  }
  const f = (t - 0.82) / 0.18;
  return [mix(0.85, 2.35, f), 0.36 - 0.08 * Math.sin(f * Math.PI), -0.22 + 0.08 * ease(f)];
}

/** Smooth orientation frame (pos, fwd, up, right) with real inverted pitch around the loop apex. */
export function heliLoopFrame(u: number): HeliFrame3D {
  const t = clamp(u);
  const eps = 0.004;
  const p0 = heliLoopPos(Math.max(0, t - eps));
  const p1 = heliLoopPos(Math.min(1, t + eps));
  const pos = heliLoopPos(t);
  const fwd = norm3([p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]]);

  // Smooth inward centripetal normal around the loop -> naturally flips helicopter upside down at apex!
  let targetUp: Vec3 = [0, 0, 1];
  if (t > 0.14 && t < 0.86) {
    const blend = ease(Math.min((t - 0.14) / 0.10, (0.86 - t) / 0.10));
    const f = clamp((t - 0.18) / 0.64);
    const ang = -Math.PI * 0.5 + f * Math.PI * 2;
    // Centripetal vector pointing toward loop center: (-cos(ang), 0, -sin(ang))
    const loopUp: Vec3 = [-Math.cos(ang) * 0.92, 0.24 * Math.sin(f * Math.PI * 2), -Math.sin(ang)];
    targetUp = norm3([
      mix(0, loopUp[0], blend),
      mix(0, loopUp[1], blend),
      mix(1, loopUp[2], blend),
    ]);
  }

  const right = norm3(cross3(fwd, targetUp));
  const up = norm3(cross3(right, fwd));
  return {pos, fwd, up, right};
}

/** Pre-sampled full 3D loop points for ribbon rendering. */
export function sampleHeliLoop(steps = 110, uMax = 1): Vec3[] {
  const pts: Vec3[] = [];
  const end = clamp(uMax);
  for (let i = 0; i <= steps; i++) {
    pts.push(heliLoopPos((i / steps) * end));
  }
  return pts;
}

/** Continuous smooth dual control-stick histories in [-0.85, +0.85]^2 for Q#2 (`s02`). */
export function stick1XY(frame: number): readonly [number, number] {
  const t = frame / 60;
  return [
    0.58 * Math.sin(t * 2.1 + 0.3) + 0.22 * Math.cos(t * 4.7),
    0.52 * Math.cos(t * 1.8 - 0.5) + 0.24 * Math.sin(t * 3.9),
  ];
}

export function stick2XY(frame: number): readonly [number, number] {
  const t = frame / 60;
  return [
    0.46 * Math.cos(t * 1.55 + 1.1) + 0.26 * Math.sin(t * 3.4),
    0.62 * Math.sin(t * 1.9 - 0.9) + 0.18 * Math.cos(t * 4.2),
  ];
}

/**
 * Trial-to-mastery RL flight curves for Scene 3 (`good_dog_reward_signal`).
 * trialIdx: 0 (crash dive), 1 (wobbly dip), 2 (near loop), 3 (smooth optimal loop).
 */
export function heliTrialPoint(trialIdx: number, u: number): Vec3 {
  const t = clamp(u);
  const opt = heliLoopPos(t);
  if (trialIdx === 0) {
    // Early trial: veers off and nose-dives straight into the -R ground hazard
    const dive = ease((t - 0.15) / 0.55);
    return [
      mix(-1.9, 0.35, t),
      mix(-0.25, -0.78, dive),
      mix(0.25, -1.04, dive),
    ];
  }
  if (trialIdx === 1) {
    // Second trial: oscillating recovery attempt, dips dangerously close to ground
    const wobble = Math.sin(t * Math.PI * 5) * 0.36;
    return [opt[0], opt[1] + wobble * 0.8, Math.max(-0.96, opt[2] - 0.58 * Math.sin(t * Math.PI) + wobble * 0.45)];
  }
  if (trialIdx === 2) {
    // Third trial: nearly completes the smooth aerobatic loop with minor drift
    const drift = Math.sin(t * Math.PI * 3) * 0.16;
    return [opt[0] + drift * 0.3, opt[1] + drift, opt[2] - 0.18 * Math.sin(t * Math.PI)];
  }
  return opt;
}

/** Sparse glowing +R beacons distributed along the optimal 3D loop (u parameters). */
export const HELI_REWARD_US: readonly number[] = [0.22, 0.36, 0.50, 0.64, 0.78];

// ---------------------------------------------------------------------------
// Scene 4: Articulated Quadruped Robot Dog Climbing Stepped Terrain (Paper Card #3)
// ---------------------------------------------------------------------------
export type StepProfile = readonly [x: number, y: number];

/** Stepped obstacle terrain in screen pixels inside left half of #F2F1EC paper card. */
export const TERRAIN_STEPS: readonly StepProfile[] = [
  [215, 680],
  [380, 680],
  [380, 622],
  [545, 622],
  [545, 560],
  [715, 560],
  [715, 502],
  [855, 502],
];

export function terrainYAt(x: number): number {
  if (x < 380) return 680;
  if (x < 545) return 622;
  if (x < 715) return 560;
  return 502;
}

/** 2-link planar inverse kinematics for a quadruped leg (hip -> knee -> foot). */
export function solveLegIK(
  hipX: number,
  hipY: number,
  footX: number,
  footY: number,
  l1: number,
  l2: number,
  bendSign: 1 | -1,
): readonly [kneeX: number, kneeY: number] {
  const dx = footX - hipX;
  const dy = footY - hipY;
  const d = Math.max(18, Math.min(l1 + l2 - 2, Math.hypot(dx, dy)));
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const mx = hipX + (a * dx) / d;
  const my = hipY + (a * dy) / d;
  return [mx + (bendSign * -h * dy) / d, my + (bendSign * h * dx) / d];
}

// ---------------------------------------------------------------------------
// Scene 5: AlphaGo 9x9 deterministic stone sequence [col, row, color(0=black/cyan, 1=white/gold)]
// ---------------------------------------------------------------------------
export const GO_STONES: readonly (readonly [number, number, 0 | 1])[] = [
  [2, 2, 0],
  [6, 6, 1],
  [6, 2, 0],
  [2, 6, 1],
  [4, 4, 0],
  [4, 2, 1],
  [5, 4, 0],
  [3, 5, 1],
  [6, 4, 0],
  [5, 6, 1],
  [3, 3, 0],
  [2, 4, 1],
  [4, 6, 0],
  [6, 5, 1],
];

// ---------------------------------------------------------------------------
// Scene 8: Authentic Portland 47-house scatter (CS229 main_notes.pdf p.7) + 3D Quadratic Cost Bowl
// ---------------------------------------------------------------------------
export type HousePoint = readonly [areaSqFt: number, priceK: number, landmark?: boolean];

export const PORTLAND_47: readonly HousePoint[] = [
  [2104, 400, true],
  [1600, 330, true],
  [2400, 369, true],
  [1416, 232, true],
  [3000, 540, true],
  [1985, 300],
  [1534, 315],
  [1427, 199],
  [1380, 212],
  [1494, 243],
  [1940, 240],
  [2000, 347],
  [1890, 330],
  [1268, 260],
  [2300, 450],
  [1320, 300],
  [1236, 200],
  [2609, 500],
  [3031, 599],
  [1767, 253],
  [1888, 255],
  [1604, 243],
  [1962, 259],
  [3190, 574],
  [1100, 250],
  [1458, 465],
  [2526, 469],
  [2200, 475],
  [2637, 300],
  [1839, 350],
  [1000, 170],
  [2040, 315],
  [3137, 580],
  [1811, 286],
  [1437, 250],
  [1239, 230],
  [2132, 345],
  [2890, 518],
  [2162, 287],
  [1664, 369],
  [2238, 330],
  [2567, 314],
  [1200, 299],
  [852, 180],
  [1852, 300],
  [1203, 240],
  [3350, 560],
];

export function housingLinear(area: number): number {
  return 68 + 0.1375 * area;
}

/** Smooth convex quadratic bowl J(theta0, theta1) with mild elliptical conditioning. */
export function costBowlZ(t0: number, t1: number): number {
  return 0.44 * (t0 * t0 + 0.72 * t1 * t1 + 0.34 * t0 * t1) + 0.14;
}

/** Exact smooth gradient-descent curve on costBowlZ from rim (1.18, -1.06) down toward global min (0, 0). */
export function gradientDescentPt(u: number): Vec3 {
  const s = clamp(u);
  // Analytical exponential decay along principal eigen-directions of the quadratic bowl
  const t0 = 1.18 * Math.exp(-2.85 * s) * Math.cos(0.45 * s);
  const t1 = -1.06 * Math.exp(-2.10 * s) + 0.22 * Math.sin(1.4 * s) * Math.exp(-2.2 * s);
  return [t0, t1, costBowlZ(t0, t1) + 0.03];
}
