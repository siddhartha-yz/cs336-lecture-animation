import {Stage, Clock, P, type Point, ease, on, between, along, heading, label,
  chip, wire, current, light} from './drawing';

const left = 231, top = 370, pitchX = 295, pitchY = 241, width = 217, height = 132;
const node = (r: number, c: number): Point => [left + c * pitchX, top + r * pitchY];
const candidates: Point[] = [[407, 261], [737, 261], [1067, 261]];
const locked: Point[] = [[337, 313], [220, 556], [883, 286]];
const names = ['TP', 'PP', 'FSDP'];
const colors = [P.lightCyan, P.gold, P.green];

type Activity = {gpu: number; bus: number; ib: number; vertical: number; horizontal: number};
function cluster(g: Stage, b: Clock, a: Activity, reveal = 1) {
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
    const [x, y] = node(r, c), mid = y + height / 2;
    const present = .22 + .78 * ease(8 * reveal - (4 * r + c));
    if (c < 3) {
      const start: Point = [x + width + 5, mid], end: Point = [x + pitchX - 5, mid];
      wire(g, start, end, P.purple, .19 + .77 * a.ib, 2);
      current(g, start, end, b.frame, 101, P.green, a.horizontal, c / 3, 5);
    }
    if (r === 0) {
      const start: Point = [x + width / 2, y + height + 6];
      const end: Point = [start[0], top + pitchY - 6];
      wire(g, start, end, P.purple, .19 + .77 * a.ib, 2);
      current(g, start, end, b.frame, 125, P.gold, a.vertical, .14 * c);
    }
    g.rect([x, y, width, height], P.lightCyan, 1.8, present * (.53 + .34 * a.bus), true);
    const xs = [x + 34, x + 84, x + 134, x + 184];
    wire(g, [xs[0] - 11, mid], [xs[3] + 11, mid], P.lightCyan, present * (.35 + .62 * a.bus), 5);
    for (const xx of xs) {
      for (const sign of [-1, 1]) {
        const gy = mid + sign * 37;
        wire(g, [xx, gy - sign * 12], [xx, mid], P.lightCyan, present * (.22 + .60 * a.bus), 1.8);
        g.glass([xx - 16, gy - 10, 32, 20], P.cyan, present * (.39 + .58 * a.gpu));
      }
    }
    current(g, [xs[0] - 10, mid], [xs[3] + 10, mid], b.frame, 105, P.lightCyan, a.bus * .85, c * .16);
  }
}
function fabricKey(g: Stage, bus: number, ib: number, count: number) {
  label(g, '8 × 8 = 64', 1431, 322, 46, P.white, count, 'left');
  wire(g, [1431, 423], [1675, 423], P.lightCyan, .44 + .55 * bus, 6);
  label(g, 'NVSwitch', 1431, 471, 33, P.lightCyan, .46 + .54 * bus, 'left');
  label(g, '1.8 TB/s', 1431, 523, 31, P.white, bus, 'left');
  wire(g, [1431, 616], [1675, 616], P.purple, .36 + .64 * ib, 2);
  label(g, 'InfiniBand', 1431, 665, 33, P.purple, .52 + .48 * ib, 'left');
}

export function mappingQuestion(g: Stage, b: Clock) {
  heading(g, b);
  const inside = on(b, 'speed'), outside = on(b, 'racks');
  const count = on(b, 'sixtyFour');
  cluster(g, b, {gpu: count, bus: inside, ib: outside, vertical: 0, horizontal: 0},
    between(b, 'open', 'nodes'));
  fabricKey(g, inside, on(b, 'ib'), count);
  candidates.forEach((p, i) => {
    const called = on(b, ['tp', 'pp', 'fsdp'][i]);
    chip(g, p, 150, 63, colors[i], names[i], .57 + .43 * called, 33);
    g.path([[p[0] - 22, 307], [p[0], 319], [p[0] + 22, 307]], colors[i], 2, called * .76);
  });
  // No independent clock or picture mark in the shared question-ring lane.
}

function placeStrategy(g: Stage, i: number, u: number) {
  // PP slides through the free margin before descending between the node rows.
  let p = along(candidates[i], locked[i], u);
  if (i === 1) {
    const above: Point = [737, 234], margin: Point = [159, 234], bottom: Point = [159, locked[i][1]];
    if (u < .12) p = along(candidates[i], above, ease(u / .12));
    else if (u < .56) p = along(above, margin, ease((u - .12) / .44));
    else if (u < .86) p = along(margin, bottom, ease((u - .56) / .30));
    else p = along(bottom, locked[i], ease((u - .86) / .14));
  }
  chip(g, p, i === 1 ? 100 : 150, i === 2 ? 62 : 58, colors[i], names[i], 1, 31);
}
export function mappingReveal(g: Stage, b: Clock) {
  heading(g, b);
  const local = on(b, 'lock', 55), pp = on(b, 'pp', 65), fsdp = on(b, 'fsdp', 65);
  cluster(g, b, {gpu: 1, bus: .48 + .5 * local, ib: .33 + .66 * on(b, 'cross'),
    vertical: pp, horizontal: fsdp});
  placeStrategy(g, 0, local);
  placeStrategy(g, 1, between(b, 'pp', 'boundary'));
  placeStrategy(g, 2, between(b, 'fsdp', 'hide'));
  // The node rim is the tensor group. The two orthogonal external brackets
  // span pipeline stages (down) and replicas of a given stage (across).
  wire(g, [337, 344], [337, 362], P.lightCyan, local, 3);
  const y = top + height + (pitchY - height) / 2;
  wire(g, [274, y], [330, y], P.gold, on(b, 'boundary'), 2.5, true);
  g.path([[436, 352], [436, 336], [1225, 336], [1225, 352]], P.green, 2, on(b, 'hide'), true);
  for (const x of [635, 930]) wire(g, [x, 336], [x, 352], P.green, on(b, 'hide'), 2);
  const right = 1420;
  label(g, 'TP = 8', right, 300, 42, P.lightCyan, .40 + .60 * local, 'left');
  label(g, 'SP · NVSwitch', right, 365, 29, P.white, on(b, 'sp'), 'left');
  label(g, '1.8 TB/s', right, 415, 32, P.lightCyan, on(b, 'fast'), 'left');
  label(g, 'PP · FSDP / DDP', right, 489, 29, P.purple, pp, 'left');
  const flip = on(b, 'flip', 38);
  g.rect([1401, 552, 324, 223], P.coral, 1.6, flip, true);
  label(g, 'TP over IB', 1430, 589, 27, P.white, flip, 'left');
  label(g, 'MFU', 1430, 638, 23, P.gloss, flip, 'left');
  const drop = between(b, 'flip', 'stalls');
  const profile: Point[] = [[1440, 683], [1500, 683], [1530, 689 + 18 * drop],
    [1559, 689 + 18 * drop], [1590, 693 + 47 * drop], [1658, 693 + 47 * drop]];
  g.path(profile, P.coral, 3.5, flip, true);
  light(g, profile[profile.length - 1], P.coral, flip, 5);
}
