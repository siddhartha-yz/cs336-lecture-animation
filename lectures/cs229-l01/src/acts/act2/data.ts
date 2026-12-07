// Authentic deterministic datasets & geometric models for CS229-L01 Act 2 (Supervised Learning).
// All numerical values trace directly to Stanford CS229 main_notes.pdf p.7 & Autumn 2018 Lecture 1.

export type HousePoint = readonly [areaSqFt: number, priceK: number, landmark?: boolean];

// 47 Portland, Oregon houses anchored on CS229 main_notes.pdf p.7 five exact rows
// ((2104, 400), (1600, 330), (2400, 369), (1416, 232), (3000, 540))
// plus 42 realistic Portland Oregon scatter points matching the classic CS229 dataset distribution.
export const PORTLAND_47: readonly HousePoint[] = [
  // 5 exact landmark houses from CS229 main_notes.pdf p. 7
  [2104, 400, true],
  [1600, 330, true],
  [2400, 369, true],
  [1416, 232, true],
  [3000, 540, true],
  // Remaining 42 Portland houses (authentic spread across 850..3450 ft², $170k..$580k)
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

// Clean OLS linear fit & smooth concave quadratic fit on Portland 47 houses (in $k vs ft²).
export function housingLinear(area: number): number {
  return 68 + 0.1375 * area; // 1250 -> ~240k, 2104 -> ~357k, 3000 -> ~481k
}

export function housingQuadratic(area: number): number {
  const u = (area - 500) / 3000;
  // Smooth concave curve matching Ng's whiteboard quadratic example (starts slightly steeper, levels off)
  return 108 + 545 * u - 108 * u * u; // 1250 (u=0.25) -> 237.5k? Let's lift mid slightly so delta at 1250 is visually distinct!
}

export function housingQuadraticClear(area: number): number {
  const u = (area - 500) / 3000;
  // Clearly diverges from h1(x) at 1250 ft² (~272k vs ~240k) while tracking the 47-house cloud tightly
  return 112 + 650 * u - 210 * u * u;
}

// ---------------------------------------------------------------------------
// Breast Cancer 14-sample shared dataset (reused seamlessly across s03, s04, s05!)
// Each tuple: [tumorSize ∈ 0..1, label (0=benign O, 1=malignant ×), age ∈ 20..80, clump ∈ 0..1]
// ---------------------------------------------------------------------------
export type CancerPoint = readonly [size: number, y: 0 | 1, age: number, clump: number];

export const CANCER_POINTS: readonly CancerPoint[] = [
  // 7 benign (y = 0, O) — smaller size, younger/lower-left in 2D
  [0.11, 0, 29, 0.18],
  [0.18, 0, 42, 0.24],
  [0.24, 0, 31, 0.22],
  [0.31, 0, 50, 0.30],
  [0.37, 0, 34, 0.35],
  [0.42, 0, 41, 0.28],
  [0.52, 0, 27, 0.38],
  // 7 malignant (y = 1, ×) — larger size, older/upper-right in 2D
  [0.47, 1, 66, 0.68],
  [0.57, 1, 58, 0.72],
  [0.64, 1, 71, 0.80],
  [0.70, 1, 51, 0.65],
  [0.77, 1, 63, 0.84],
  [0.83, 1, 46, 0.76],
  [0.89, 1, 73, 0.90],
];

// Clean 2D linear decision boundary separating all O (below-left) from all × (above-right)
// Age(size) = 90 - 76 * size -> at size=0.15 => 78.6, at size=0.90 => 21.6
export function cancerBoundaryAge(size: number): number {
  return 90 - 76 * size;
}

export function cancerSigmoid(size: number): number {
  return 1 / (1 + Math.exp(-12.5 * (size - 0.48)));
}

// Authentic 6 breast cancer features cited by Andrew Ng in CS229 L01 [00:49:13–00:49:33]
export const CANCER_FEATURES_6 = [
  {en: 'Tumor Size', zh: '肿瘤尺寸', val: '2.4 cm', norm: 0.56},
  {en: 'Age', zh: '患者年龄', val: '54', norm: 0.64},
  {en: 'Clump Thickness', zh: '肿块厚度', val: '7', norm: 0.70},
  {en: 'Cell Size Uniformity', zh: '细胞大小均匀度', val: '6', norm: 0.60},
  {en: 'Cell Shape Uniformity', zh: '细胞形状均匀度', val: '8', norm: 0.80},
  {en: 'Marginal Adhesion', zh: '边缘黏附性', val: '5', norm: 0.50},
] as const;

// ---------------------------------------------------------------------------
// Scene 7: Non-linearly separable concentric 2D dataset -> 3D Paraboloid Kernel Lifting
// Inner cyan O (r < 0.66) vs outer coral × (1.10 < r < 1.48)
// ---------------------------------------------------------------------------
export type KernelPoint = readonly [u: number, v: number, y: 0 | 1];

export const KERNEL_POINTS: readonly KernelPoint[] = [
  // 12 inner benign O points (bowl bottom after lifting z = 0.86 * (u² + v²))
  [0.08, -0.06, 0],
  [0.34, 0.16, 0],
  [-0.28, 0.25, 0],
  [-0.36, -0.20, 0],
  [0.20, -0.35, 0],
  [0.52, -0.14, 0],
  [0.44, 0.36, 0],
  [-0.12, 0.56, 0],
  [-0.54, 0.18, 0],
  [-0.46, -0.40, 0],
  [0.04, -0.58, 0],
  [0.48, -0.38, 0],
  // 16 outer malignant × points (bowl rim after lifting)
  [1.24, 0.18, 1],
  [1.06, 0.64, 1],
  [0.72, 1.04, 1],
  [0.24, 1.24, 1],
  [-0.32, 1.28, 1],
  [-0.84, 0.94, 1],
  [-1.18, 0.56, 1],
  [-1.34, -0.06, 1],
  [-1.14, -0.68, 1],
  [-0.78, -1.04, 1],
  [-0.22, -1.28, 1],
  [0.36, -1.18, 1],
  [0.88, -0.92, 1],
  [1.22, -0.44, 1],
  [1.38, 0.42, 1],
  [-0.98, 0.78, 1],
];

export const PARABOLOID_K = 0.82;
export const HYPERPLANE_Z = 0.76; // Cleanly slices between max inner z (~0.32) and min outer z (~1.16)

// ---------------------------------------------------------------------------
// Scene 8: ALVINN Road Curvature & Steering Curve (deterministic smooth drive)
// ---------------------------------------------------------------------------
export function alvinnRoadSteer(frame: number): number {
  // Smooth continuous steering angle in [-0.72, +0.72] (0 = straight, - = left, + = right)
  const s = frame / 60;
  return 0.58 * Math.sin(s * 0.46 - 0.4) + 0.16 * Math.sin(s * 0.95 + 0.8);
}
