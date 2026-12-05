// Act 1.1–1.2: the sparse 2.74T tower, the dual objective, and the HBM capacity wall.
import {Clock, Stage, P, at, clamp, hash, ink, lin, mix, on, off, plaque, ramp, downArrow} from './kit';

// ── 1.1 ─────────────────────────────────────────────────────────────────────
// One strip per layer; a token's front lights 1 shared (gold) + 4 routed (coral) expert slots per strip.
const TX0 = 250, TX1 = 990, ROWS = 34, ROW_TOP = 212, PITCH = 16, SLOTS = 40;
const SLOT_W = (TX1-TX0)/SLOTS, SWEEP = 110, PERIOD = 230;
function routed(row:number, k:number) {
  const picks:number[] = [];
  for (let n = 0; picks.length < 4 && n < 64; n++) {
    const s = 4+Math.trunc(hash(row*7+k*131, n)*(SLOTS-4));
    if (!picks.includes(s)) picks.push(s);
  }
  return picks;
}
function tower(g:Stage, b:Clock) {
  const f = b.frame, all = on(b, 'total', 40)*(1-on(b, 'active', 40));
  const frame = ramp(f, 0, 40);
  g.glass([TX0-24, ROW_TOP-26, TX1-TX0+48, ROWS*PITCH+36], P.cyan, .42*frame);
  for (let r = 0; r < ROWS; r++) {
    const y = ROW_TOP+r*PITCH, a = ramp(f, 3*r, 30);
    g.rect([TX0, y, TX1-TX0, 8], P.axis, 1, a, true);
    // "All 2.74T": every strip briefly carries cyan ink before sparsity is shown.
    g.rect([TX0, y, TX1-TX0, 8], P.cyan, 1.5, all*.95);
  }
  const first = at(b, 'active');
  for (let k = 0; first+k*PERIOD < b.row.frames; k++) {
    const start = first+k*PERIOD, u = (f-start)/SWEEP;
    if (f < start-2 || f > start+SWEEP+200) continue;
    if (u > 0 && u < 1) {
      const y = mix(ROW_TOP-12, ROW_TOP+ROWS*PITCH+4, u), env = clamp(u/.08)*clamp((1-u)/.08);
      g.line([TX0-6, y, TX1+6, y], P.gold, 2, .7*env);
    }
    for (let r = 0; r < ROWS; r++) {
      const pass = start+SWEEP*(r+.5)/ROWS, y = ROW_TOP+r*PITCH+4;
      const a = ramp(f, pass, 8)*(1-ramp(f, pass+150, 40));
      if (a <= 0) continue;
      g.dot(TX0+SLOT_W*2.5, y, 4.6, P.gold, a, true);
      for (const s of routed(r, k)) g.dot(TX0+SLOT_W*(s+.5), y, 4.6, P.coral, a, true);
    }
  }
  // Context ruler: 0 → 1M tokens.
  const grow = ramp(f, at(b, 'ctx')-30, 70), y = 146;
  g.line([TX0, y, mix(TX0+40, TX1, grow), y], P.lightCyan, 2.5, ramp(f, 20, 30), false, true);
  g.line([TX0, y-9, TX0, y+9], P.lightCyan, 2, ramp(f, 20, 30));
  g.line([TX1, y-9, TX1, y+9], P.lightCyan, 2, grow);
  ink(g, '0', TX0-20, y, 26, ramp(f, 20, 30), P.lightCyan, 'right', 'number');
  ink(g, '1M', TX1+20, y, 28, grow, P.lightCyan, 'left', 'number');
  ink(g, '1M 词元上下文 · Context Window', (TX0+TX1)/2, 104, 30, grow, P.lightCyan);
  ink(g, '2.74T 总参数 · Total', TX0, 808, 32, on(b, 'total'), P.cyan, 'left', 'number');
  ink(g, '66B 激活 / 词元 · Active', TX1, 808, 32, on(b, 'active'), P.gold, 'right', 'number');
}
export function opening(g:Stage, b:Clock) {
  tower(g, b);
  const cx = 1435, A = on(b, 'report', 30)*off(b, 'dual', 30), B = on(b, 'dual', 30);
  // Before the dual objective: what the model is.
  ink(g, 'MiniMax-M4', cx, 262, 76, A, P.white, 'center', 'anchor');
  ink(g, 'Technical Report · 技术报告上半部', cx, 338, 28, A, P.gloss);
  const chips:[string, string, string][] = [
    ['open', 'Open-Weight · 开源权重', P.green],
    ['multi', 'Native Multimodal · 原生多模态', P.lightCyan],
    ['moe', 'Mixture-of-Experts · 混合专家', P.cyan],
    ['agents', 'Long-Horizon Agents · 长程智能体', P.orange],
  ];
  chips.forEach(([cue, s, c], i) => {
    const a = on(b, cue)*off(b, 'dual', 30), y = 410+i*86;
    g.glass([cx-260, y, 520, 66], c, .5*a);
    ink(g, s, cx, y+33, 28, a);
  });
  if (B <= 0) return;
  // The dual objective is a balance resting on a model–system–hardware stack.
  const tilt = .06*(on(b, 'push', 40)-on(b, 'compute', 40)), L = 245, py = 236;
  const lx = cx-L*Math.cos(tilt), ly = py+L*Math.sin(tilt);
  const rx = cx+L*Math.cos(tilt), ry = py-L*Math.sin(tilt);
  ink(g, 'Dual Objective · 双重目标', cx, 172, 30, B, P.gold);
  g.line([lx, ly, rx, ry], P.white, 3, B, false, true);
  g.line([cx, py, cx, 560], P.white, 3, B, false, true);
  g.path([[cx-16, py+22], [cx, py], [cx+16, py+22]], P.gold, 3, B);
  g.dot(cx, py, 6, P.gold, B, true);
  const pans:[number, number, string, string, string, string][] = [
    [lx, ly, 'push', 'Open Intelligence', '开源智能边界', P.green],
    [rx, ry, 'compute', 'Intelligence / Compute', '单位算力智能', P.gold],
  ];
  for (const [x, y, cue, en, zh, c] of pans) {
    const a = on(b, cue)*B;
    g.line([x, y, x, y+64], P.gloss, 1.5, a);
    plaque(g, [x-150, y+64, 300, 112], c, en, zh, a, [26, 22]);
  }
  const slabs:[string, string, string][] = [
    ['model', 'Model · 模型', P.cyan], ['system', 'System · 系统', P.gold], ['hardware', 'Hardware · 硬件', P.coral],
  ];
  slabs.forEach(([cue, s, c], i) => {
    const y = 560+i*82, frame = on(b, 'codesign')*B, lit = on(b, cue);
    g.rect([cx-210, y, 420, 66], P.axis, 1.5, frame*(1-lit), true);
    g.glass([cx-210, y, 420, 66], c, .55*lit*B);
    ink(g, s, cx, y+33, 28, mix(.35, 1, lit)*frame);
  });
  ink(g, 'Co-Design from the Silicon Up · 从硅片出发联合重构', cx, 832, 26, on(b, 'hardware')*B, P.gold);
}

// ── 1.2 ─────────────────────────────────────────────────────────────────────
// Memory is one capacity: weights at the bottom, request KV stacked on top, the cap above.
const CX0 = 800, CX1 = 1120, CTOP = 170, CBOT = 800, REQS = 8;
type Seg = {top:number; bottom:number; a:number; red:number; label:number};
function segments(b:Clock):{segs:Seg[]; alive:number; capY:number; wTop:number} {
  const f = b.frame;
  const capY = mix(200, 250, on(b, 'tight', 40));
  const wTop = mix(610, 470, on(b, 'weights', 40));
  const s = 22+36*ramp(f, at(b, 'kv'), 300)+22*ramp(f, at(b, 'starving'), 150);
  const segs:Seg[] = [];
  let alive = 0;
  for (let j = 0; j < REQS; j++) {
    const bottom = wTop-6-j*(s+6), top = bottom-s, over = capY-top;
    const appear = ramp(f, at(b, 'traj')+10*j, 24);
    const a = appear*(1-clamp(over/(.6*s)));
    if (appear > .5 && over < .4*s) alive++;
    segs.push({top, bottom, a, red:clamp(over/12), label:clamp((s-55)/5)*clamp((top+s/2-10-capY-18)/8)});
  }
  return {segs, alive, capY, wTop};
}
export function hbmWall(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 0, 40), hbm = on(b, 'hbm');
  const {segs, alive, capY, wTop} = segments(b);
  // Agent trajectory: every turn appends KV for the same request.
  const NODES = ['Turn 1', 'Turn 2', 'Turn 3', '···', 'Turn 50', 'Turn 100+'];
  const KV = [36, 72, 108, 0, 200, 300];
  const ladder = on(b, 'agents'), p = lin(f, at(b, 'traj'), 480);
  ink(g, 'Agent Trajectory · 智能体轨迹', 246, 180, 28, ladder, P.white, 'left');
  NODES.forEach((s, i) => {
    const y = 250+i*84, reached = ramp(p*5, i-.15, .3);
    if (i < NODES.length-1) g.line([380, y+12, 380, y+72], P.axis, 2, ladder, false, i === 2 || i === 3);
    g.dot(380, y, 8, P.gloss, ladder*(1-reached), true);
    g.dot(380, y, 8, P.gold, ladder*reached, true);
    ink(g, s, 351, y, 26, ladder, P.white, 'right', 'number');
    if (KV[i]) g.data([404, y-11, KV[i]*reached, 22], P.orange, ladder*reached*.9);
  });
  if (p > 0 && p < 1) g.dot(380, mix(250, 250+5*84, p), 12, P.gold, .5*ladder);
  ink(g, 'KV Cache per Request · 单请求 KV 缓存', 246, 752, 24, on(b, 'kv'), P.orange, 'left');
  g.line([722, 456, 780, 456], P.orange, 2.5, on(b, 'kv'), true);
  // HBM container.
  ink(g, 'HBM · 高带宽显存', (CX0+CX1)/2, 130, 30, intro*mix(.6, 1, hbm));
  g.rect([CX0, CTOP, CX1-CX0, CBOT-CTOP], P.white, 2, intro, true);
  const capA = intro*mix(.45, 1, hbm);
  g.line([CX0-20, capY, CX1+20, capY], P.white, 2.5, capA, false, true);
  ink(g, 'Accelerator HBM Cap', CX1+38, capY-22, 26, capA, P.white, 'left');
  ink(g, '单卡 HBM 容量上限', CX1+38, capY+22, 24, capA, P.gloss, 'left');
  g.data([CX0+4, wTop, CX1-CX0-8, CBOT-4-wTop], P.cyan, .86*intro);
  ink(g, 'Model Weights', (CX0+CX1)/2, (wTop+CBOT)/2-23, 28, intro);
  ink(g, '模型权重', (CX0+CX1)/2, (wTop+CBOT)/2+25, 26, intro);
  segs.forEach(({top, bottom, a, red, label}, j) => {
    if (a <= 0) return;
    const box:[number, number, number, number] = [CX0+24, top, CX1-CX0-48, bottom-top];
    g.data(box, P.orange, .88*a*(1-red));
    g.data(box, P.coral, .88*a*red);
    ink(g, 'Req '+(j+1), (CX0+CX1)/2, (top+bottom)/2, 22, a*label, P.white, 'center', 'number');
  });
  // Right: heterogeneous pool first, then the concurrency it can hold.
  const pool = on(b, 'pools')*off(b, 'concurrent', 30);
  ink(g, 'Heterogeneous Pool · 异构算力池', 1470, 362, 28, pool);
  [.45, .62, .34, .52].forEach((h, i) => {
    const x = 1282+i*100;
    g.rect([x, 420, 76, 160], P.white, 1.5, pool, true);
    g.data([x+4, 576-152*h, 68, 152*h], P.cyan, .82*pool);
  });
  ink(g, 'HBM per Chip · 单卡显存', 1470, 622, 24, pool, P.gloss);
  const conc = on(b, 'concurrent');
  ink(g, 'Concurrent Requests · 并发请求', 1470, 362, 28, conc);
  ink(g, String(alive), 1470, 452, 100, conc, P.gold, 'center', 'number');
  for (let j = 0; j < REQS; j++) {
    const live = segs[j].a, x = 1330+j*40;
    g.dot(x, 540, 11, P.orange, conc*clamp(live), true);
    g.dot(x, 540, 4, P.axis, conc*(1-clamp(live)));
  }
  const alerts:[string, string, string, number][] = [
    ['serving', 'Online Serving Throughput', '线上推理吞吐受限', 600],
    ['rollouts', 'RL Rollouts Slow Down', '强化学习采样滚出变慢', 724],
  ];
  for (const [cue, en, zh, y] of alerts) {
    const a = on(b, cue);
    g.glass([1250, y, 440, 106], P.coral, .5*a);
    ink(g, en, 1448, y+31, 26, a, P.white);
    ink(g, zh, 1448, y+75, 24, a, P.gloss);
    downArrow(g, 1654, y+53, 44, P.coral, a);
  }
}
