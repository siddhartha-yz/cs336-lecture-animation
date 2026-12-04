import { P, type Ink, type Point } from './graphics';

// Coordinates were read from the original figures embedded in the Stanford
// lecture_09.pdf (de53a9f), pp. 30–36. Calibrations below are relative to
// printed ticks. Preserve the samples and the limits of each measured series.
function readPairs(raw: Point[], decode: (x: number, y: number) => Point) { return raw.map(([x, y]) => decode(x, y)); }

// Kaplan et al. (2020), Fig. 7 left. The abscissa in print is N, not FLOPs.
// At equal D, C ≈ 6ND gives the relative compute proxy used in the lecture.
const kaplan7 = (pairs: Point[]) => readPairs(pairs, (x, y) => [
  5 + (x - 298) / 164, 3 * Math.exp((346 - y) / 535),
]);
export const recurrentRuns = [
  { name: 'Transformer', ink: P.cyan, xy: kaplan7([[256, 82], [298, 107], [384, 150], [425, 178], [445, 184], [473, 197], [493, 210], [523, 229], [544, 242], [572, 251], [621, 282], [630, 286], [670, 311], [691, 323], [723, 342], [769, 367], [778, 375], [818, 396], [868, 426], [928, 459], [979, 482]]) },
  { name: '1-layer LSTM', ink: P.coral, xy: kaplan7([[288, 55], [341, 91], [396, 129], [457, 156], [523, 181], [598, 206], [682, 243], [771, 277]]) },
  { name: '2-layer LSTM', ink: P.orange, xy: kaplan7([[295, 58], [353, 100], [416, 138], [488, 172], [569, 216], [655, 249], [747, 288], [842, 320]]) },
  { name: '4-layer LSTM', ink: P.magenta, xy: kaplan7([[526, 197], [614, 238], [709, 277], [803, 318]]) },
];

// Tay et al. (2022), upstream FLOPs panels e, h, i, j. Coordinate units are
// trillions of FLOPs as printed in that figure, and negative log perplexity.
const tay = (raw: Point[], xTick: number, pitch: number, yTop: number, yBottom: number) =>
  readPairs(raw, (x, y) => [1.1 * 2 ** ((x - xTick) / pitch), -1.4 - 1.6 * (y - yTop) / (yBottom - yTop)]);
export const t5 = tay([[214, 785], [243, 752], [270, 725], [327, 690], [382, 670], [414, 655]], 209, 35, 644, 854);
export const performer = tay([[210, 837], [267, 780], [324, 752], [380, 744]], 209, 35, 644, 854);
export const glu = tay([[70, 470], [123, 419], [179, 386], [236, 363], [265, 352]], 62, 35, 345, 555);
export const softmax = tay([[906, 469], [952, 415], [1003, 380], [1052, 360], [1108, 345]], 897, 36.4, 338, 554);
export const switchRuns = tay([[536, 721], [554, 700], [607, 673], [637, 660], [670, 669]], 480, 35.7, 639, 854);

// Hestness et al. (2017), Fig. 3 left. The final Adam observation precedes
// the last SGD shard. Dashed extensions use the paper's fits independently.
const characterLoss = (raw: Point[]) => readPairs(raw, (x, y) => [
  19 + (x - 232) / 87.6, Math.exp((501 - y) * Math.log(1.59) / 419),
]);
export const sgd = characterLoss([[181, 60], [268, 119], [356, 176], [472, 268], [559, 314], [647, 369], [734, 421], [850, 489], [938, 530]]);
export const adam = characterLoss([[181, 85], [268, 164], [356, 227], [472, 304], [559, 359], [647, 414]]);

// Fig. 6: left and right horizontal marker centres are paired by colour and
// ordinate. Each triple is ONE run (x with embedding, x without, shared y).
// The zero-layer table has no positive body size and belongs only on the left.
type DepthSeries = { layers: string; ink: Ink; runs: { total: number; body: number; loss: number }[] };
function depths(layers: string, ink: Ink, pixels: number[][]): DepthSeries {
  return {
    layers, ink, runs: pixels.map(([left, right, y]) => ({
      total: 6 + (left - 226) / 152, body: 3 + (right - 872) / 94, loss: 2 * (7 / 2) ** ((396 - y) / (396 - 27)),
    }))
  };
}
export const depthRuns = [
  depths('1', P.coral, [[168, 861, 53], [214, 918, 74], [306, 1031, 120], [353, 1087, 138], [401, 1144, 162], [450, 1200, 185], [502, 1257, 207], [560, 1314, 228]]),
  depths('2', P.purple, [[214, 946, 77], [288, 1036, 133], [308, 1059, 147], [355, 1116, 176], [404, 1172, 205], [457, 1229, 230], [514, 1285, 253], [579, 1342, 276]]),
  depths('3', P.blue, [[214, 963, 77], [261, 1019, 114], [308, 1076, 150], [339, 1109, 170], [356, 1132, 185], [409, 1189, 212], [463, 1245, 244], [524, 1302, 269], [593, 1358, 294]]),
  depths('6', P.cyan, [[362, 1160, 196], [417, 1217, 225], [478, 1274, 258], [548, 1330, 288], [623, 1387, 315], [712, 1447, 341]]),
  depths('> 6', P.green, [[487, 1285, 265], [509, 1302, 275], [545, 1334, 293], [578, 1358, 305], [615, 1387, 321], [666, 1421, 338], [712, 1452, 350]]),
];
export const embeddingOnly: Point[] = readPairs([[122, 26], [168, 40], [214, 53], [260, 64], [305, 70], [351, 75], [397, 79], [443, 81], [488, 82]],
  (x, y) => [6 + (x - 226) / 152, 2 * (7 / 2) ** ((396 - y) / 369)]);

// Kaplan Fig. 5 centre: d_model / n_layer and percent above minimum loss.
// The broad floor is not forced through a shared minimum.
function valley(raw: Point[]) { return readPairs(raw, (x, y) => [10 ** (1 + (x - 739) / 157.5), Math.max(0, (303 - y) / 26.2)]); }
export const valleys = [
  { name: '50M', ink: P.blue, xy: valley([[676, 233], [747, 267], [819, 291], [849, 303], [890, 302], [961, 284], [989, 248], [1032, 184]]) },
  { name: '274M', ink: P.cyan, xy: valley([[643, 275], [802, 303], [947, 290], [1092, 99]]) },
  { name: '1.5B', ink: P.green, xy: valley([[671, 249], [755, 290], [822, 303], [965, 288], [1032, 230]]) },
];
// The attention-head cross-check uses the d_model=512 trace in Fig. 5 right.
export const headValley: Point[] = [[16, .48], [32, .14], [64, .12], [128, 0], [256, 1.60]];

// Abnar et al. (2025), Fig. 2b,c, C = 10²⁰ FLOPs. Vertices and curvatures
// digitized from the authors' fitted isoFLOP slices (the stars denote optima).
// u on the left is log(N / 1.3B) in 1.65² folds; on the right it is
// log(N_active / 800M) in 1.65 folds. The surface is an interpolation of
// these published slices. Its interpolated values are never observation dots.
export const isoFits = [
  { s: 0, total: [.047, 2.445, .0532], active: [1.112, 2.440, .01385] },
  { s: .20, total: [.190, 2.422, .0527], active: [1.040, 2.418, .01381] },
  { s: .40, total: [.396, 2.396, .0527], active: [.933, 2.391, .01383] },
  { s: .50, total: [.519, 2.380, .0525], active: [.862, 2.375, .01380] },
  { s: .60, total: [.680, 2.360, .0529], active: [.768, 2.356, .01381] },
  { s: .70, total: [.871, 2.335, .0528], active: [.640, 2.332, .01382] },
  { s: .75, total: [.995, 2.320, .0527], active: [.552, 2.318, .01384] },
  { s: .80, total: [1.139, 2.301, .0528], active: [.441, 2.301, .01384] },
  { s: .85, total: [1.323, 2.279, .0529], active: [.291, 2.280, .01385] },
  { s: .90, total: [1.573, 2.249, .0531], active: [.061, 2.251, .01392] },
  { s: .95, total: [1.984, 2.209, .0532], active: [-.366, 2.206, .01397] },
];
export const fittedLoss = (u: number, [centre, height, curvature]: number[]) => height + curvature * (u - centre) ** 2;
