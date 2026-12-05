// Act 4.4–4.6: two backward traversals, the exact 8× read ratio (Eq 14–16), and the Shared-KV atomic cut (Eq 17).
import {Clock, Stage, P, at, check, clamp, cycle, ink, mix, on, packet, ramp, tex, type XY} from './kit';

// ── 4.4 ─────────────────────────────────────────────────────────────────────
// Two mirrored panels. The centre column stays clear of the HOLD countdown at (960, 831).
type Side = {x:number; title:string; zh:string; wg:string; wgLabel:string; held:string; stream:string;
  streamColor:string; alt:string; local:string; atomic:string; tint:string};
const LEFT:Side = {x:145, title:'Q-Outer / KV-Inner', zh:'外层查询 · 内层流过 KV 块', wg:P.gold,
  wgLabel:'1 Query · 128 Heads', held:'qouter', stream:'Selected KV · 选中 KV 块', streamColor:P.lightCyan,
  alt:P.lightCyan, local:'dQ · 片上累加', atomic:'dK, dV · 全局原子写', tint:P.gold};
const RIGHT:Side = {x:1025, title:'KV-Outer / Q-Inner', zh:'外层 KV 块 · 内层重读 Q', wg:P.lightCyan,
  wgLabel:'1 KV Block · B_k = 16', held:'kvouter', stream:'Q, dO Reload · 重读', streamColor:P.gold,
  alt:P.purple, local:'dK, dV · 片上累加', atomic:'dQ · 全局原子写', tint:P.lightCyan};
function panel(g:Stage, b:Clock, s:Side, a:number, flow:number, out:number) {
  const x = s.x, f = b.frame;
  g.rect([x, 246, 750, 446], s.tint, 1.5, .8*a, true, true);
  ink(g, s.title, x+375, 283, 30, a, s.tint);
  ink(g, s.zh, x+375, 330, 24, a, P.gloss);
  // The workgroup and what it holds on chip.
  g.glass([x+40, 378, 330, 210], s.wg, .32*a);
  ink(g, 'Workgroup · 工作组', x+205, 412, 24, a);
  const cells = s === LEFT ? 16 : 16;
  for (let i = 0; i < cells; i++) {
    const cw = s === LEFT ? 28 : 15, gap = s === LEFT ? 6 : 3, cols = s === LEFT ? 8 : 16;
    const r = Math.trunc(i/cols), c = i%cols, w0 = cols*(cw+gap)-gap;
    g.data([x+205-w0/2+c*(cw+gap), 448+r*40, cw, s === LEFT ? 34 : 74], s.wg, .85*a);
  }
  ink(g, s.wgLabel, x+205, 554, 24, a, P.white);
  // Streamed operands on the inner loop.
  ink(g, s.stream, x+560, 382, 22, a, s.streamColor);
  for (let i = 0; i < 4; i++) {
    const y = 424+47*i;
    g.data([x+590, y, 80, 36], i%2 && s === RIGHT ? s.alt : s.streamColor, .85*a);
    const path:XY[] = [[x+586, y+18], [x+372, y+18]];
    const u = cycle(f, 96, i*.25);
    packet(g, path, u, i%2 && s === RIGHT ? s.alt : s.streamColor, flow, 6);
  }
  // Accumulated on chip vs written through global atomics.
  g.glass([x+40, 606, 330, 68], P.green, .4*out);
  tex(g, [s.local], x+205, 640, 24, out);
  g.glass([x+430, 606, 280, 68], P.coral, .45*out);
  tex(g, [s.atomic], x+570, 640, 24, out);
  g.line([x+372, 560, x+520, 606], P.coral, 2.5, out, true);
}
export function question(g:Stage, b:Clock) {
  const f = b.frame;
  ink(g, 'Backward Traversal Order · 反向遍历顺序', 960, 140, 34, b.intro(.45));
  ink(g, 'G = 128  ·  B_k = 16', 960, 200, 32, on(b, 'g128'), P.gold);
  const L = on(b, 'qouter'), R = on(b, 'kvouter');
  // Establish both alternative loop nests before following the first workgroup.
  g.rect([RIGHT.x, 246, 750, 446], RIGHT.tint, 1.5, .65*L*(1-R), true, true);
  ink(g, RIGHT.title, RIGHT.x+375, 283, 30, L*(1-R)*.7, RIGHT.tint);
  panel(g, b, LEFT, L, on(b, 'streams'), on(b, 'writes'));
  panel(g, b, RIGHT, R, on(b, 'reloads'), on(b, 'updates'));
  // Centre: a balance with the open ratio.
  const bal = on(b, 'loops'), tilt = .08*Math.sin((f-at(b, 'loops'))/40)*bal, cx = 960, cy = 330;
  const dx = 70*Math.cos(tilt), dy = 70*Math.sin(tilt);
  g.line([cx-dx, cy+dy, cx+dx, cy-dy], P.white, 3, bal, false, true);
  g.line([cx, cy, cx, 426], P.white, 3, bal, false, true);
  g.path([[cx-16, cy+22], [cx, cy], [cx+16, cy+22]], P.gold, 3, bal);
  g.line([cx-dx, cy+dy, cx-dx, cy+dy+40], P.gold, 1.5, bal);
  g.line([cx+dx, cy-dy, cx+dx, cy-dy+40], P.gold, 1.5, bal);
  g.line([cx-dx-22, cy+dy+40, cx-dx+22, cy+dy+40], P.gold, 3, bal);
  g.line([cx+dx-22, cy-dy+40, cx+dx+22, cy-dy+40], P.gold, 3, bal);
  const q = on(b, 'inner');
  g.path([[cx, 428], [cx+52, 480], [cx, 532], [cx-52, 480], [cx, 428]], P.gold, 2, q, true);
  ink(g, '?', cx, 480, 44, q, P.gold, 'center', 'question');
  ink(g, 'Inner Read Ratio = ?  ·  内循环读流量差几倍', 960, 730, 30, on(b, 'wrong'));
}

// ── 4.5 ─────────────────────────────────────────────────────────────────────
const BX = 400, UNIT = 70;
export function reveal(g:Stage, b:Clock) {
  const f = b.frame;
  ink(g, 'T = k B_k  ·  每个查询选中的词元数', 960, 150, 30, b.intro(.45), P.white);
  // Eq 14: Q-outer inner-loop K/V reads do not depend on B_k.
  const A = on(b, 'eq14'), B = on(b, 'eq15');
  g.rect([120, 194, 875, 566], P.axis, 1.5, A, true);
  ink(g, 'Eq 14 · Q-Outer', 150, 230, 28, A, P.green, 'left');
  ink(g, 'Read K, V · 读键值', 150, 302, 22, A, P.gloss, 'left');
  g.data([BX, 274, UNIT*A, 56], P.green, .88*A);
  ink(g, '1×', BX+UNIT/2, 302, 24, A, P.bg, 'center', 'number');
  ink(g, 'B_k-free · 与 B_k 无关', BX+UNIT+28, 302, 24, on(b, 'depend'), P.green, 'left');
  // Eq 15: KV-outer re-reads Q, dO once per block → × T / B_k; the slider walks B_k from 128 to 16.
  ink(g, 'Eq 15 · KV-Outer', 150, 410, 28, B, P.coral, 'left');
  ink(g, 'Re-read Q, dO · 重读', 150, 482, 22, B, P.gloss, 'left');
  const walk = ramp(f, at(b, 'scaling')-60, 200);
  const lg = mix(7, 4, walk), bk = Math.pow(2, lg), ratio = 128/bk;
  g.data([BX, 454, UNIT*ratio*B, 56], P.coral, .88*B);
  for (let i = 1; i < 8; i++) if (i !== 4 && i < ratio-.05) g.line([BX+UNIT*i, 456, BX+UNIT*i, 508], P.bg, 2, B*clamp(ratio-i));
  ink(g, '∝ T / B_k  ·  块越小越暴涨', BX, 548, 24, on(b, 'reloads'), P.coral, 'left');
  ink(g, '+ atomic dQ × T / B_k  ·  原子写同样放大', BX, 594, 22, on(b, 'atomically'), P.gloss, 'left');
  // B_k slider (MSA used 128; MSA2 uses 16).
  const S0 = BX, S1 = BX+UNIT*8, sl = on(b, 'scaling', 40);
  g.line([S0, 680, S1, 680], P.axis, 3, sl);
  [128, 64, 32, 16].forEach((v, i) => {
    const x = mix(S0, S1, i/3);
    g.line([x, 670, x, 690], P.white, 1.5, sl);
    ink(g, String(v), x, 724, 22, sl, v === 16 ? P.gold : P.gloss, 'center', 'number');
  });
  ink(g, 'B_k', S0-38, 680, 28, sl, P.white, 'right');
  g.dot(mix(S0, S1, (7-lg)/3), 680, 11, P.gold, sl, true);
  const eight = ramp(f, at(b, 'full'), 30);
  ink(g, '8×', BX+UNIT*4, 482, 26, eight, P.bg, 'center', 'number', 700);
  // Eq 16 on the right.
  const e = on(b, 'eq16', 36), r1 = on(b, 'ratio'), r2 = on(b, 'n128');
  g.rect([1030, 220, 760, 350], P.gold, 1.5, .65*B*(1-e), true, true);
  g.glass([1030, 220, 760, 350], P.gold, .28*e);
  ink(g, 'Eq 16', 1060, 254, 24, e, P.gloss, 'left');
  const fx = 1260;
  ink(g, 'KV-outer · Read Q, dO', fx, 318, 30, B);
  g.line([fx-174, 362, fx+174, 362], P.white, 2, B);
  ink(g, 'Q-outer · Read K, V', fx, 404, 30, B);
  ink(g, '= G / B_k', 1468, 362, 42, r1, P.white, 'left');
  ink(g, '= 128 / 16 = 8×', 1410, 490, 56, r2, P.gold);
  // Q-outer frees the tile size; KV-outer stays locked to one 16-token block.
  const pk = on(b, 'packs', 40), cut = on(b, 'cuts');
  ink(g, 'KV-Outer · 单块锁死', 1150, 640, 24, cut, P.coral);
  g.data([1060, 680, 180, 64], P.coral, .85*cut);
  ink(g, '16', 1150, 712, 24, cut, P.bg, 'center', 'number');
  ink(g, 'Q-Outer · 稀疏聚合成大瓦片', 1590, 640, 24, cut, P.green);
  g.rect([1450, 676, 280, 190], P.green, 2, cut, true);
  for (let i = 0; i < 4; i++) {
    const t = clamp(pk*1.3-i*.1);
    const x = mix(1300+((i*37)%60), 1464, t), y = mix(700+i*44, 688+i*44, t);
    g.data([x, y, mix(100, 252, t), 36], P.lightCyan, .85*cut);
  }
  check(g, 1752, 690, 22, P.green, pk);
}

// ── 4.6 ─────────────────────────────────────────────────────────────────────
const TILES = [260, 490, 720];
export function atomics(g:Stage, b:Clock) {
  const f = b.frame;
  ink(g, "Q-Outer's One Catch · 唯一代价", 130, 140, 30, b.intro(.45), P.white, 'left');
  // Left: concurrent query tiles push dK/dV into one shared KV position.
  const t = on(b, 'concurrent'), m = on(b, 'kernel', 40), buf = on(b, 'atomics');
  TILES.forEach((cx, i) => {
    g.glass([cx-85, 206, 170, 60], P.gold, .4*t);
    ink(g, 'Q Tile '+String(i+1), cx, 236, 24, t);
  });
  g.glass([150, 400, 680, 96], P.purple, .3*m);
  ink(g, 'On-Chip Merge · 片上寄存器合并', 490, 796, 24, m, P.purple);
  g.glass([150, 640, 680, 84], P.coral, .4*buf);
  tex(g, ['Global FP32 Atomics · 全局原子累加'], 490, 682, 26, buf);
  TILES.forEach((cx, i) => {
    const lanes:[number, string][] = [[-30, P.coral], [30, P.pink]];
    lanes.forEach(([o, c], j) => {
      const before:XY[] = [[cx+o, 268], [cx+o, 636]];
      const merged:XY[] = [[cx+o, 268], [cx+o, 410], [cx, 486]];
      g.path(before, c, 2, .5*t*(1-m));
      g.path(merged, c, 2, .5*t*m);
      packet(g, before, cycle(f, 110, i*.31+j*.5), c, t*(1-m), 6);
      packet(g, merged, cycle(f, 80, i*.31+j*.5), c, t*m, 6);
    });
    const single:XY[] = [[cx, 496], [cx, 636]];
    g.path(single, P.green, 3, .7*m);
    packet(g, single, cycle(f, 80, i*.31), P.green, m, 7);
  });
  ink(g, 'dK', TILES[0]-63, 330, 24, t*(1-m), P.coral, 'right');
  ink(g, 'dV', TILES[0]+63, 330, 24, t*(1-m), P.pink, 'left');
  ink(g, 'dK + dV', TILES[0]+44, 580, 24, m, P.green, 'left');
  // Right: one origin, one scale. Inner-loop K/V reads = 1 unit.
  const Y0 = 760, H1 = 116, cols = [1110, 1390, 1670], bw = 150;
  const ax = on(b, 'eq14');
  g.line([1010, Y0, 1790, Y0], P.white, 2, ax, false, true);
  const read = on(b, 'eq14', 30), four = on(b, 'four', 50), cut = ramp(f, at(b, 'down'), at(b, 'shrinking')+60-at(b, 'down'));
  g.data([cols[0]-bw/2, Y0-H1*read, bw, H1*read], P.cyan, .88*read);
  g.data([cols[1]-bw/2, Y0-4*H1*four, bw, 4*H1*four], P.coral, .88*four);
  ink(g, '1×', cols[0], Y0-H1-30, 28, read, P.white, 'center', 'number');
  ink(g, '4×', cols[1], Y0-4*H1-30, 30, four, P.gold, 'center', 'number');
  ink(g, '8 H_kv N T (d_k + d_v)', cols[1], Y0-4*H1-82, 28, on(b, 'four', 40), P.coral);
  const e17 = on(b, 'eq17');
  const hk = mix(4*H1, 4*H1*256/448, cut);
  g.rect([cols[2]-bw/2, Y0-4*H1, bw, 4*H1], P.coral, 1.5, .8*e17*cut, false, true);
  g.data([cols[2]-bw/2, Y0-hk*e17, bw, hk*e17], cut > .5 ? P.green : P.coral, .88*e17);
  ink(g, '8 H_kv N T d_k', cols[2]+12, Y0-4*H1-82, 28, on(b, 'shrinking'), P.green);
  ink(g, '57.1%', cols[2], Y0-4*H1*256/448-36, 30, on(b, 'p571'), P.gold, 'center', 'number');
  ink(g, 'K/V Read · 读键值', cols[0], Y0+34, 22, read, P.gloss);
  ink(g, 'Separate · 分离原子写', cols[1], Y0+34, 22, four, P.gloss);
  ink(g, 'Shared-KV · 合并原子写', cols[2], Y0+34, 22, e17, P.gloss);
  ink(g, 'Eq 17   d_k / (d_k + d_v) = 256 / 448 ≈ 57.1%', 1400, 846, 30, on(b, 'shrinking', 40));
}
