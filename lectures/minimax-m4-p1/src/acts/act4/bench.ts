// Act 4.10–4.12: Figure 6 on the paper slice, the four knobs, and the bridge to the training cluster.
import {makeCam3D, type Vec3} from '../../cinema3d';
import {
  Clock, Stage, P, at, clamp, dial, ease, ink, lin, mix, off, on, ramp, tex, texW,
  vB, vDh, vG, type XY,
} from './kit';

// ── 4.10 (paper) ────────────────────────────────────────────────────────────
const METHODS = [
  {name:'QSA', color:P.axis, cue:'qsa'},
  {name:'GLM DSA', color:P.blue, cue:'glm'},
  {name:'V4-Pro CSA', color:P.purple, cue:'deepseek'},
  {name:'MSA', color:P.green, cue:'relative'},
  {name:'MSA2', color:P.coral, cue:'msa2'},
] as const;
// MiniMax-M4 Fig 6, relative kernel TFLOP/s with MSA = 1×.
const LOADS = [
  {name:'BF16 Forward', cue:'f398', v:[.23, 2.32, 3.57, 1, 3.98]},
  {name:'BF16 Backward', cue:'f154', v:[.09, .83, .96, 1, 1.54]},
  {name:'FP8 Prefill', cue:'f448', v:[.96, 2.41, 3.26, 1, 4.48]},
  {name:'FP8 Decode', cue:'f800', v:[.70, 3.88, 6.30, 1, 8.00]},
] as const;
export function throughput(g:Stage, b:Clock) {
  const f = b.frame, a = clamp(f/16);
  g.paper([110, 118, 1700, 752], a);
  ink(g, 'Fig 6 · 稀疏注意力核函数吞吐', 160, 172, 34, a, P.bg, 'left');
  ink(g, 'Relative Kernel TFLOP/s · MSA = 1×', 1770, 172, 24, on(b, 'measuring', 30)*a, P.bg, 'right');
  METHODS.forEach(({name, color, cue}, i) => {
    const x = 300+290*i, la = on(b, i === 3 ? 'relative' : cue, 30)*a;
    g.data([x, 216, 30, 20], color, la);
    ink(g, name, x+44, 226, 24, la, P.bg, 'left');
  });
  const BASE = 740, S = 54, X0 = 230;
  const axis = on(b, 'measuring', 30)*a;
  for (const n of [0, 2, 4, 6, 8]) {
    const y = BASE-n*S;
    g.line([X0, y, 1760, y], P.axis, n === 0 ? 2 : 1, (n === 0 ? 1 : .35)*axis, false, n === 0);
    ink(g, String(n)+'×', X0-14, y, 20, axis, P.bg, 'right', 'number');
  }
  g.line([X0, BASE-S, 1760, BASE-S], P.green, 1.5, .8*on(b, 'relative', 30), false, false, true);
  LOADS.forEach(({name, cue, v}, gi) => {
    const x0 = 280+370*gi;
    ink(g, name, x0+149, 776, 24, axis, P.bg);
    v.forEach((val, i) => {
      const grow = ramp(f, at(b, i === 4 ? cue : i === 3 ? 'relative' : METHODS[i].cue)+(i < 4 ? 8*gi : 0), 48);
      const h = val*S*grow, x = x0+62*i;
      if (h > .5) g.data([x, BASE-h, 50, h], METHODS[i].color, .92*grow);
      if (i === 4) ink(g, val.toFixed(2)+'×', x+25, BASE-val*S-24, 26, on(b, cue, 30), P.bg, 'center', 'number', 700);
      else if (gi === 3 && i < 3) {
        const lc = i === 2 ? 'f630' : i === 1 ? 'f388' : 'beating';
        ink(g, val.toFixed(2)+'×', x+25, BASE-val*S-20, 20, on(b, lc, 30), P.bg, 'center', 'number');
      }
    });
  });
  // The decode win.
  const hi = on(b, 'f800', 30), bx = 280+370*3+62*4;
  g.rect([bx-6, BASE-8*S-6, 62, 8*S+6], P.gold, 3, hi, true, false, 14);
  ink(g, 'MiniMax-M4 §3.1 · Fig 6 & Eq 14–17', 1770, 846, 18, a, P.bg, 'right', 'source');
}

// ── 4.11 ────────────────────────────────────────────────────────────────────
const DX = [360, 760, 1160, 1560], DY = 300, DR = 92;
export function fourKnobs(g:Stage, b:Clock) {
  const f = b.frame, a = clamp(f/18);
  ink(g, 'Four Interlocking Knobs · 4 枚咬合的硬件旋钮', 960, 104, 36, on(b, 'four', 30), P.white);
  const knobs = [
    {cue:'g', color:P.gold},
    {cue:'head', color:P.green},
    {cue:'shared', color:P.cyan},
    {cue:'block', color:P.purple},
  ];
  knobs.forEach(({cue, color}, i) => {
    const t = ramp(f, at(b, cue), 70), lit = on(b, cue, 40);
    dial(g, DX[i], DY, DR, t, color, a, lit);
  });
  tex(g, `${vG} = 128`, DX[0], DY, 40, {a:mix(.35, 1, on(b, 'g', 30))*a});
  tex(g, `${vDh} = 256`, DX[1], DY, 40, {a:mix(.35, 1, on(b, 'head', 30))*a});
  ink(g, 'Q-outer', DX[2], DY-14, 34, mix(.35, 1, on(b, 'shared', 30))*a, P.cyan);
  ink(g, 'Shared-KV', DX[2], DY+26, 22, mix(.35, 1, on(b, 'shared', 30))*a, P.gloss);
  tex(g, `${vB} = 16`, DX[3], DY, 40, {a:mix(.35, 1, on(b, 'block', 30))*a});
  // What each knob buys.
  const row = (i:number, y:number, s:string, cue:string, color:string = P.white, latex?:string) => {
    const al = on(b, cue, 30);
    if (!latex) { ink(g, s, DX[i], y, 24, al, color); return; }
    const tw = texW(latex, 28), gw = s.length*11, x0 = DX[i]-(tw+20+gw)/2;
    tex(g, latex, x0, y, 28, {a:al, align:'left', color:P.gold});
    ink(g, s, x0+tw+20, y, 24, al, color, 'left');
  };
  row(0, 452, 'KV Reuse · 拉满复用', 'g');
  row(0, 494, 'Full MMA Tiles · 瓦片满载', 'g', P.gloss);
  row(1, 452, 'SFU Balance · 指数平衡', 'head');
  row(1, 494, 'Backward Buffers · 反向缓存', 'head', P.gloss);
  row(2, 452, 'Fewer Reads · 读减', 'shared', P.white, '8\\times');
  row(2, 494, 'Atomics · 原子写', 'atomics', P.gloss, '57.1\\%');
  row(3, 452, 'Finer · 细粒度', 'block', P.white, '8\\times');
  row(3, 494, '4 KiB SSD Page · 单页', 'kib4', P.gloss);
  row(3, 536, '32-bit TopK · 打包排序', 'topk', P.gloss);
  // Derived backward from the hardware: registers, memory, atomics, storage pages.
  const segs = [
    {name:'Registers · 寄存器', cue:'registers', from:1},
    {name:'Memory · 显存', cue:'memory', from:0},
    {name:'Atomics · 原子通道', cue:'atomics2', from:2},
    {name:'SSD Pages · 固态页', cue:'storage', from:3},
  ];
  const hw = on(b, 'none', 40);
  segs.forEach(({name, cue, from}, i) => {
    const x = 160+400*i+6, w = 388, lit = on(b, cue, 30), c = knobs[from].color;
    g.gradRect([x, 680, w, 50], P.blue, P.purple, {a:.3*hw, line:P.white, st:1.2});
    g.gradRect([x, 680, w, 50], c, P.bg, {a:lit, line:c, st:2, glow:10*lit});
    ink(g, name, x+w/2, 705, 24, hw, P.white);
    g.zoomRibbon([x+40, x+w-40, 680], [DX[from]-70, DX[from]+70, 572], c,
      {fill2:P.bg, line:c, st:1.4, a:.75*hw, fillAlpha:.2*lit+.08, t:ramp(f, at(b, 'derived')+12*i, 60)});
  });
  // Roofline efficiency climbs one notch per knob.
  const eff = .16+.21*knobs.reduce((s, k) => s+ramp(f, at(b, k.cue), 60), 0);
  ink(g, 'Roofline Efficiency · 实测效率', 160, 776, 22, a, P.gloss, 'left');
  g.rect([160, 798, 1600, 28], P.axis, 1.5, a, true);
  g.gradRect([162, 800, 1596*clamp(eff), 24], P.cyan, P.green, {a, line:P.white, st:0, glow:12*ramp(f, at(b, 'block'), 60)});
  ink(g, 'Derived Backward from Hardware · 从硬件边界一路反推', 960, 860, 24, on(b, 'derived', 30), P.gold);
}

// ── 4.12 ────────────────────────────────────────────────────────────────────
// A 3D cluster lattice: the bright MSA2 kernel recedes into thousands of accelerators.
const HOT = {
  vit:(i:number, j:number) => i >= -10 && i <= -7 && j >= 2 && j <= 5,
  moe:(i:number, j:number) => i >= 5 && i <= 8 && j >= -6 && j <= -3,
};
const FAIL = [[3, 5], [-4, -5], [10, 3]] as const;
export function clusterBridge(g:Stage, b:Clock) {
  const f = b.frame;
  const z = ease(lin(f, at(b, 'cluster')-20, 420));
  const dist = Math.exp(mix(Math.log(1.25), Math.log(9.6), z));
  const cam = makeCam3D({yaw:mix(-.2, -.48, lin(f, 0, b.row.frames)), pitch:mix(1.05, .72, z), dist, cx:960, cy:mix(450, 470, z), scale:900, target:[0, 0, 0]});
  const P2 = (p:Vec3):[number, number, number] => { const q = cam.project(p); return [q.x, q.y, q.visible ? q.depth : -1]; };
  const vis = (x:number, y:number) => clamp((x-30)/60)*clamp((1890-x)/60)*clamp((y-190)/50)*clamp((790-y)/50);
  const heal = ramp(f, at(b, 'scheduling'), 100), fixed = ramp(f, at(b, 'fault'), 80);
  const vit = on(b, 'skew', 30)*(1-heal), moe = on(b, 'expert', 30)*(1-heal), cp = on(b, 'cp', 30)*(1-heal);
  const failA = on(b, 'hardware', 30), mag = on(b, 'magnified', 40)*(1-heal);
  const pulse = .5+.5*Math.sin(f/9);
  const green = on(b, 'utilization', 60);
  const node = (i:number, j:number) => P2([.5*i, .5*j, 0]);
  // The kernel tag clears the lattice beneath it so it never sits on nodes or links.
  const [ox, oy] = node(0, 0);
  const csz = (() => { const a = P2([-.18, -.18, 0]), c = P2([.18, -.18, 0]); return Math.hypot(c[0]-a[0], c[1]-a[1]); })();
  const tagA = clamp((110-csz)/40), tagY = oy-csz/2-30;
  const heal0 = ramp(f, at(b, 'scheduling'), 100), barA = on(b, 'barriers', 40)*(1-heal0);
  const q3 = P2([-6.3, -1.5, .9]), barX = q3[0]+10, barY = q3[1]-30;
  const masks:[number, number, number, number, number][] = [[ox-104, ox+104, tagY-24, tagY+24, tagA], [barX-14, barX+414, barY-24, barY+24, barA]];
  const masked = (x:number, y:number) => masks.reduce((m, [x0, x1, y0, y1, a]) => x > x0 && x < x1 && y > y0 && y < y1 ? Math.max(m, a) : m, 0);
  // Links first.
  for (let i = -12; i <= 12; i++) for (let j = -8; j <= 8; j++) {
    const [x, y, d] = node(i, j);
    if (d < 0) continue;
    for (const [di, dj] of [[1, 0], [0, 1]] as const) {
      if (i+di > 12 || j+dj > 8) continue;
      const [x2, y2, d2] = node(i+di, j+dj);
      if (d2 < 0) continue;
      const v = Math.min(vis(x, y), vis(x2, y2))*(1-masked((x+x2)/2, (y+y2)/2));
      if (v <= 0) continue;
      const stall = dj === 0 && j === -5 && i >= -4 && i < 6;
      g.line([x, y, x2, y2], stall && cp > 0 ? P.magenta : P.blue, stall ? mix(1, 3, cp) : 1, v*(stall ? mix(.22, 1, cp) : .22), false, false, stall && cp > .5);
    }
  }
  for (let i = -12; i <= 12; i++) for (let j = -8; j <= 8; j++) {
    if (i === 0 && j === 0) continue;
    const [x, y, d] = node(i, j);
    if (d < 0) continue;
    const v = vis(x, y)*(1-masked(x, y));
    if (v <= 0) continue;
    const r = Math.min(9, 36/d)+2;
    const isFail = FAIL.some(([fi, fj]) => fi === i && fj === j);
    let c:string = P.blue, hot = 0;
    if (HOT.vit(i, j)) { hot = vit; c = P.orange; }
    if (HOT.moe(i, j)) { hot = moe; c = P.coral; }
    const rr = r*(1+.5*mag*hot*pulse);
    g.dot(x, y, rr, P.blue, v*.8*(1-hot)*(1-green)*(isFail ? 1-failA*(1-fixed) : 1), true);
    g.dot(x, y, rr, P.green, v*.85*green*(1-hot)*(isFail ? 1-failA*(1-fixed) : 1), true);
    if (hot > 0) g.dot(x, y, rr, c, v*hot, true, 10*hot);
    if (isFail && failA > 0) {
      const fa = v*failA*(1-fixed), s = 9;
      g.dot(x, y, rr, P.axis, fa, true);
      g.line([x-s, y-s, x+s, y+s], P.coral, 2.5, fa, false, false, false, 8);
      g.line([x-s, y+s, x+s, y-s], P.coral, 2.5, fa, false, false, false, 8);
    }
  }
  // The MSA2 kernel: a real 3D tile at the origin, huge at first.
  const corners = ([[-.18, -.18], [.18, -.18], [.18, .18], [-.18, .18]] as const).map(([x, y]) => P2([x, y, .001]));
  const pts = corners.map(([x, y]) => [x, y] as XY);
  const size = Math.hypot(pts[1][0]-pts[0][0], pts[1][1]-pts[0][1]);
  g.poly(pts, {fill:P.cyan, fill2:P.green, line:P.white, st:1.8, a:1, fillAlpha:.9, glow:16});
  const [cx, cy] = node(0, 0), inside = clamp((size-150)/80);
  ink(g, 'MSA2 Kernel', cx, cy-36, 36, inside*clamp(f/14), P.bg, 'center', 'anchor', 700);
  tex(g, '8.00\\times', cx, cy+26, 52, {a:inside*clamp(f/14), color:P.bg});
  ink(g, 'MSA2 · 8.00×', cx, tagY, 24, tagA, P.gold);
  void size;
  // Labels.
  const top = on(b, 'thousands', 40)*off(b, 'act5', 40);
  ink(g, '2.74T Multimodal MoE · 千卡集群', 960, 92, 36, top, P.white);
  ink(g, 'Million-Token Context · 百万上下文联合训练', 960, 142, 24, top, P.gloss);
  // Fault call-outs live in the black margins around the lattice, with thin leaders to each hotspot.
  const callout = (s:string, lx:number, ly:number, sx:number, sy:number, p:Vec3, a:number, color:string) => {
    if (a <= 0) return;
    const [tx, ty] = P2(p);
    ink(g, s, lx, ly, 26, a, color);
    g.line([sx, sy, tx, ty], color, 1.5, .8*a);
    g.dot(sx, sy, 3, color, a);
    g.dot(tx, ty, 5, color, a, false, 8);
  };
  callout('ViT Skew · 视觉偏斜', 300, 300, 300, 322, [-4.25, 1.75, 0], vit, P.orange);
  callout('Node Failures · 硬件故障', 1590, 290, 1430, 300, [5, 1.5, 0], failA*(1-fixed), P.coral);
  callout('MoE Hotspots · 热门专家', 1650, 700, 1500, 688, [3.25, -2.25, 0], moe, P.coral);
  callout('CP Comm Stalls · 通信阻塞', 560, 812, 560, 792, [-1.5, -2.5, 0], cp*off(b, 'scheduling', 30), P.magenta);
  // The global barrier amplifies every local stall.
  const bar = on(b, 'barriers', 40)*(1-heal);
  if (bar > 0) {
    const q = ([[-6.3, -1.5, 0], [6.3, -1.5, 0], [6.3, -1.5, .9], [-6.3, -1.5, .9]] as const).map(p => { const [x, y] = P2(p as Vec3); return [x, y] as XY; });
    g.poly(q, {fill:P.gold, fill2:P.orange, line:P.gold, st:2, a:bar, fillAlpha:.14, glow:10});
    ink(g, 'Global Barrier · 全局同步屏障', barX, barY, 26, bar, P.gold, 'left');
  }
  ink(g, 'Distributed Scheduling · 分布式编排', 420, 838, 26, on(b, 'scheduling', 30), P.cyan);
  ink(g, 'High Utilization · 高利用率', 960, 838, 26, on(b, 'utilization', 30), P.green);
  ink(g, 'Auto Fault Tolerance · 自动容错', 1500, 838, 26, on(b, 'fault', 30), P.lightCyan);
  const nx = on(b, 'act5', 40);
  ink(g, 'Act 5 → Training Infrastructure', 960, 92, 40, nx, P.white);
  ink(g, '下一幕 · 第 3.2 节大规模训练基础设施', 960, 146, 26, nx, P.gold);
}
