import {Clock, Stage, P, brace, ease, facet, glass, ink, mix, on, pin, travel, type Ink, type Point} from './geometry';

// Opaque token shapes keep the identity of the suffix visible across the two models.
const tokenShapes: Point[][] = [
  [[-9, 5], [-3, -6], [3, 7], [9, -4]],
  [[-8, -6], [2, -6], [2, 6], [8, 6]],
  [[-9, 6], [-4, 6], [4, -6], [9, -6]],
  [[-8, -7], [-8, 5], [6, 5], [6, -4]],
];
function tokens(g: Stage, x: number, y: number, a: number) {
  tokenShapes.forEach((shape, i) => {
    const cx = x + i * 45;
    g.data([cx - 17, y - 17, 34, 34], P.coral, .87 * a);
    g.path(shape.map(([dx, dy]) => [cx + dx, y + dy]), P.white, 2.2, a);
  });
}

export function refusalRobustness(g: Stage, b: Clock) {
  const suffix = on(b, 'suffix', 45), scanned = travel(b, 'coordinate', 'suffix');
  const transfer = travel(b, 'transfer', 'closed'), breached = on(b, 'compliance', 29);
  const left = 250, right = 1270, top = 239, w = 400, h = 251;
  glass(g, [left, top, w, h], P.blue);
  glass(g, [right, top, w, h], P.purple);
  ink(g, 'Open-weight LM', left + w / 2, 300, 38);
  ink(g, 'Closed model', right + w / 2, 300, 38);
  for (const x of [left, right]) g.line([x + 24, 343, x + w - 24, 343], x === left ? P.blue : P.purple, 1.3);
  const tokenY = 414, tokenX = left + 128;
  tokens(g, tokenX, tokenY, mix(.33, 1, suffix));
  const cursorX = tokenX + 135 * scanned;
  g.path([[cursorX - 18, 449], [cursorX - 18, 458], [cursorX + 18, 458], [cursorX + 18, 449]],
    P.gold, 2.5, on(b, 'coordinate') * (1 - suffix), true);
  ink(g, '乱码后缀 · GCG Adversarial Suffixes', 447, 168, 31, on(b, 'gcg'));
  const entryX = right + 48;
  // The two halves of the refusal gate part on the observed compliance word.
  for (const sign of [-1, 1]) {
    const y = tokenY + sign * mix(13, 32, breached);
    g.line([entryX, y - 11, entryX, y + 11], P.gold, 5.5, 1, false, true);
  }
  const check = travel(b, 'checks', 'jailbreak');
  g.line([right + 84, tokenY, right + 283, tokenY], P.blue, 1.5, Math.sin(Math.PI * check));
  pin(g, mix(right + 283, right + 84, check), tokenY, P.lightCyan, Math.sin(Math.PI * check), 6);
  g.line([tokenX + 162, tokenY, left + w - 19, tokenY], P.coral, 1.7, suffix, true);
  g.line([674, tokenY, 1245, tokenY], P.coral, 2.4, .70, true, true, true);
  // The same strip travels to the closed gate, waits, then comes to rest inside it.
  const dock = mix(691, entryX - 165, transfer);
  const pass = ease((b.frame - b.row.cues.compliance - 12) / 66);
  tokens(g, mix(dock, right + 128, pass), tokenY, on(b, 'transfer', 26));
  ink(g, '迁移 · Open → Closed Transfer', 958, 247, 32, on(b, 'transfer'), P.lightCyan);
  const distinction = on(b, 'distinguish'), policy = on(b, 'policy'), harm = on(b, 'harm');
  const railY = 675;
  for (const [x0, x1, color] of [[252, 847, P.coral], [1072, 1668, P.blue]] as const) {
    g.line([x0, railY, x1, railY], color, 2.6, mix(.5, 1, distinction), false, true);
    for (let i = 0; i <= 12; i++) {
      const at = mix(x0, x1, i / 12);
      g.line([at, railY, at, railY + (i % 3 === 0 ? 14 : 6)], color, 1.4, .75);
    }
  }
  ink(g, 'Expected refusal', 252, 603, 29, 1, P.white, 'left');
  ink(g, 'Observed compliance', 847, 603, 29, breached, P.coral, 'right');
  pin(g, mix(290, 808, policy), railY, P.coral, policy, 9);
  ink(g, 'Real-world outcome', 1370, 598, 33, mix(.76, 1, distinction));
  // No outcome was measured. The question stays off the scale, with no inferred value.
  ink(g, '?', 1370, 733, 45, harm, P.gold, 'center', 'question');
  ink(g, '违规与实害 · Policy Break ≠ Real Harm', 550, 773, 30, distinction);
  ink(g, 'Zou et al., 2023 · GCG', 1670, 835, 18, on(b, 'zou'), P.white, 'right', 'source');
}

function cabinet(g: Stage, x: number, y: number, color: Ink, repaired: number, exposed: number) {
  const w = 382;
  glass(g, [x, y, w, 215], color);
  for (let j = 0; j < 3; j++) {
    const yy = y + 27 + j * 60;
    g.rect([x + 26, yy, w - 52, 43], color, 1.5, .91, true);
    for (let k = 0; k < 4; k++)
      g.data([x + 45 + 19 * k, yy + 13, 11, 17], color, .85);
    for (let k = 0; k < 3; k++)
      g.line([x + 150 + k * 18, yy + 31, x + 161 + k * 18, yy + 12], color, 1.8);
    const a = x + 271, b = x + 315, cy = yy + 21;
    g.line([a, cy, a + 12, cy], P.white, 2);
    g.line([b - 12, cy, b, cy], P.white, 2);
    if (j === 1) {
      const angle = mix(0, -.76, exposed * (1 - repaired));
      g.line([a + 12, cy, a + 12 + 20 * Math.cos(angle), cy + 20 * Math.sin(angle)], color, 3);
      pin(g, a + 12, cy, P.white, 1, 3.5);
    } else g.line([a + 12, cy, b - 12, cy], color, 3);
  }
}

function sword(g: Stage, exposed: number, secured: number) {
  const tip: Point = [960, 166], shoulderL: Point = [884, 338], shoulderR: Point = [1036, 338];
  const foot: Point = [960, 549], middle: Point = [960, 351];
  facet(g, [tip, shoulderL, middle], P.coral, mix(.65, 1, exposed));
  facet(g, [shoulderL, [913, 524], foot, middle], P.coral, mix(.64, 1, exposed));
  facet(g, [tip, middle, shoulderR], P.green, mix(.65, 1, secured));
  facet(g, [middle, foot, [1007, 524], shoulderR], P.green, mix(.64, 1, secured));
  facet(g, [[811, 525], [913, 541], [951, 553], [929, 568], [835, 550]], P.blue);
  facet(g, [[1109, 525], [1085, 550], [991, 568], [969, 553], [1007, 541]], P.lightCyan);
  facet(g, [[960, 536], [977, 555], [960, 576], [943, 555]], P.gold);
  glass(g, [950, 578, 20, 77], P.lightCyan);
  for (let i = 0; i < 5; i++) g.line([951, 592 + 12 * i, 969, 582 + 12 * i], P.lightCyan, 1.5);
  facet(g, [[960, 652], [978, 669], [960, 692], [942, 669]], P.gold);
}

export function twoUses(g: Stage, b: Clock) {
  const intrusion = on(b, 'intrusion', 57), authorized = on(b, 'authorized', 52), patch = on(b, 'patch', 62);
  sword(g, intrusion, authorized);
  ink(g, '双重用途 · Dual-Use Capability Dilemma', 960, 103, 39, mix(.76, 1, on(b, 'dual')));
  cabinet(g, 247, 326, P.coral, 0, intrusion);
  cabinet(g, 1291, 326, P.green, patch, 1);
  ink(g, 'Unauthorized server intrusion', 438, 258, 32, mix(.70, 1, intrusion));
  ink(g, 'Authorized pen-testing & patching', 1482, 258, 32, mix(.70, 1, authorized));
  const y = 408;
  g.line([861, y, 660, y], P.coral, 2.7, .90, true, true);
  g.line([1059, y, 1260, y], P.green, 2.7, .90, true, true);
  pin(g, mix(852, 669, intrusion), y, P.coral, Math.sin(Math.PI * intrusion), 8);
  pin(g, mix(1068, 1251, patch), y, P.green, Math.sin(Math.PI * patch), 8);
  ink(g, 'CyBench', 437, 609, 32, on(b, 'cybench'), P.lightCyan);
  ink(g, '攻防之别 · Hacking vs Pen-Testing', 1484, 613, 30, authorized);
  const context = on(b, 'deploys'), validity = on(b, 'validity', 45);
  brace(g, 247, 1673, 716, 13, P.gold, mix(.54, 1, context));
  ink(g, '部署情境 · Deployment Context Matters', 301, 781, 34, context, P.white, 'left');
  g.line([994, 781, 1166, 781], P.gold, 2.2, validity, true, true);
  ink(g, 'Ecological validity', 1215, 781, 38, validity, P.gold, 'left');
}
