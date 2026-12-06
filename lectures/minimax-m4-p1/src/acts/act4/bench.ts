// Act 4.10–4.12: Museum-Print Fig 6 Paper Slice (#2), Four Co-Design Knobs, and Organic Kernel → Cluster Bridge.
import {makeCam3D, type Vec3} from '../../cinema3d';
import {
  Clock, Stage, P, at, clamp, dial, dimTo, ease, ink, lin, matte, mix, off, on, ramp, surround, tex, texW,
  vB, vDh, vG, type XY,
} from './kit';

// ── 4.10 (Warm Archival .paper() Card #2 — Ultra-Clean Museum Print, Zero Glow!) ──
const METHODS = [
  {name:'QSA', color:P.axis, cue:'qsa'},
  {name:'GLM DSA', color:P.blue, cue:'glm'},
  {name:'V4-Pro CSA', color:P.purple, cue:'deepseek'},
  {name:'MSA', color:P.green, cue:'relative'},
  {name:'MSA2', color:P.coral, cue:'msa2'},
] as const;
// MiniMax-M4 Fig 6, relative sparse attention kernel TFLOP/s (MSA = 1×).
const LOADS = [
  {name:'BF16 Forward', cue:'f398', v:[.23, 2.32, 3.57, 1, 3.98]},
  {name:'BF16 Backward', cue:'f154', v:[.09, .83, .96, 1, 1.54]},
  {name:'FP8 Prefill', cue:'f448', v:[.96, 2.41, 3.26, 1, 4.48]},
  {name:'FP8 Decode', cue:'f800', v:[.70, 3.88, 6.30, 1, 8.00]},
] as const;

export function throughput(g:Stage, b:Clock) {
  const f = b.frame, a = clamp(f/16);
  // Museum-print warm #F2F1EC sheet with generous >= 60px internal margins.
  g.paper([110, 114, 1700, 754], a);
  ink(g, 'Figure 6 · 稀疏注意力核函数吞吐', 180, 168, 32, a, P.bg, 'left');
  ink(g, 'Relative Kernel TFLOP/s · MSA = 1×', 1740, 168, 22, on(b, 'measuring', 30)*a, P.axis, 'right');

  // Crisp flat matte legend swatches.
  METHODS.forEach(({name, color, cue}, i) => {
    const x = 290+286*i, la = on(b, i === 3 ? 'relative' : cue, 28)*a;
    matte(g, [x, 212, 26, 18], color, la, {fillAlpha:.92, line:P.bg, st:.8, main:false});
    ink(g, name, x+38, 221, 22, la, P.bg, 'left');
  });

  const BASE = 734, S = 53, X0 = 236, X1 = 1736;
  const axis = on(b, 'measuring', 30)*a;
  for (const n of [0, 2, 4, 6, 8]) {
    const y = BASE-n*S;
    g.line([X0, y, X1, y], n === 0 ? P.bg : P.axis, n === 0 ? 1.8 : .9, (n === 0 ? .95 : .28)*axis, false, n === 0);
    ink(g, String(n)+'×', X0-14, y, 20, axis, P.bg, 'right', 'number');
  }
  g.line([X0, BASE-S, X1, BASE-S], P.green, 1.4, .75*on(b, 'relative', 30), false, false, true);

  // Spotlight dimming on FP8 Decode when 8.00× arrives (earlier groups stay readable at 0.56).
  const decodeSpot = on(b, 'f800', 36);
  LOADS.forEach(({name, cue, v}, gi) => {
    const x0 = 286+362*gi;
    const ga = gi === 3 ? 1 : mix(1, .56, decodeSpot);
    ink(g, name, x0+145, 772, 22, axis*ga, P.bg);
    v.forEach((val, i) => {
      const grow = ramp(f, at(b, i === 4 ? cue : i === 3 ? 'relative' : METHODS[i].cue)+(i < 4 ? 8*gi : 0), 46);
      const h = val*S*grow, x = x0+60*i;
      if (h > .5) {
        matte(g, [x, BASE-h, 48, h], METHODS[i].color, grow*ga, {fillAlpha:.92, line:P.bg, st:.9});
      }
      if (i === 4) {
        ink(g, val.toFixed(2)+'×', x+24, BASE-val*S-22, 24, on(b, cue, 28)*ga, P.bg, 'center', 'number', 700);
      } else if (gi === 3 && i < 3) {
        const lc = i === 2 ? 'f630' : i === 1 ? 'f388' : 'beating';
        ink(g, val.toFixed(2)+'×', x+24, BASE-val*S-18, 20, on(b, lc, 28), P.bg, 'center', 'number');
      }
    });
  });

  // Razor-thin ink frame around the 8.00× decode winner (zero glow!).
  const bx = 286+362*3+60*4;
  surround(g, [bx-6, BASE-8*S-6, 60, 8*S+6], P.bg, decodeSpot, 2);
  ink(g, 'MiniMax-M4 §3.1 · Fig 6 & Eq 14–17', 1740, 840, 18, a*.75, P.axis, 'right', 'source');
}

// ── 4.11: Four Interlocking Knobs Derived Backward from Hardware Boundaries ─
const DX = [330, 750, 1170, 1590], DY = 232, DR = 78;
export function fourKnobs(g:Stage, b:Clock) {
  const f = b.frame, a = clamp(f/18);
  const knobs = [
    {cue:'g', next:'head', color:P.gold},
    {cue:'head', next:'shared', color:P.green},
    {cue:'shared', next:'block', color:P.cyan},
    {cue:'block', next:'none', color:P.purple},
  ] as const;
  const allOn = on(b, 'none', 36);

  // Spotlight dimming per knob as each is explained, then all 4 harmonize at `none`.
  knobs.forEach(({cue, next, color}, i) => {
    const t = ramp(f, at(b, cue), 68);
    const active = on(b, cue, 28)*(1-on(b, next, 28));
    const lit = clamp(active+allOn);
    const kA = a*dimTo(lit, .30);
    dial(g, DX[i], DY, DR, t, color, kA, lit);
  });

  const kFocus = (i:number) => {
    const k = knobs[i];
    return a*dimTo(clamp(on(b, k.cue, 28)*(1-on(b, k.next, 28))+allOn), .30);
  };
  tex(g, `${vG} = 128`, DX[0], DY, 36, {a:kFocus(0)});
  tex(g, `${vDh} = 256`, DX[1], DY, 36, {a:kFocus(1)});
  ink(g, 'Q-outer', DX[2], DY-14, 30, kFocus(2), P.cyan);
  ink(g, 'Shared-KV', DX[2], DY+24, 20, kFocus(2), P.gloss);
  tex(g, `${vB} = 16`, DX[3], DY, 36, {a:kFocus(3)});

  // Concise gains floating directly beneath each dial (zero boxes!).
  const sub = (i:number, y:number, s:string, cue:string, color:string = P.white, latex?:string) => {
    const al = on(b, cue, 28)*dimTo(clamp(on(b, knobs[i].cue, 24)*(1-on(b, knobs[i].next, 24))+allOn), .42);
    if (!latex) { ink(g, s, DX[i], y, 22, al, color); return; }
    const tw = texW(latex, 26), gw = s.length*10.5, x0 = DX[i]-(tw+16+gw)/2;
    tex(g, latex, x0, y, 26, {a:al, align:'left', color:P.gold});
    ink(g, s, x0+tw+16, y, 22, al, color, 'left');
  };
  sub(0, 366, 'KV Reuse · 拉满复用', 'g');
  sub(0, 404, 'Full MMA Tiles · 瓦片满载', 'g', P.gloss);
  sub(1, 366, 'SFU Balance · 指数平衡', 'head');
  sub(1, 404, 'Backward SRAM · 反向缓存', 'head', P.gloss);
  sub(2, 366, 'Fewer Reads · 读减', 'shared', P.white, '8\\times');
  sub(2, 404, 'Atomics · 原子写', 'atomics', P.gloss, '57.1\\%');
  sub(3, 366, 'Finer · 细粒度', 'block', P.white, '8\\times');
  sub(3, 404, '4 KiB SSD Page · 单页', 'kib4', P.gloss);
  sub(3, 442, '32-bit TopK · 打包排序', 'topk', P.gloss);

  // Clean horizontal hardware-boundary axis (zero gradient cards!) + upward causal Bezier arrows.
  const hw = on(b, 'none', 36), AX_Y = 668;
  g.line([200, AX_Y, 1720, AX_Y], P.axis, 1.5, .7*hw, false, true);
  const segs = [
    {name:'Registers · 寄存器', cue:'registers', x:330, to:1},
    {name:'Memory · 显存', cue:'memory', x:750, to:0},
    {name:'Atomics · 原子通道', cue:'atomics2', x:1170, to:2},
    {name:'SSD Pages · 固态页', cue:'storage', x:1590, to:3},
  ];
  segs.forEach(({name, cue, x, to}, i) => {
    const lit = on(b, cue, 28), c = knobs[to].color;
    g.dot(x, AX_Y, 6.5, P.axis, hw*(1-lit));
    g.dot(x, AX_Y, 7.5, c, hw*lit);
    g.dot(x, AX_Y, 3, P.white, hw*lit);
    ink(g, name, x, AX_Y+32, 22, hw*mix(.48, 1, lit), P.white);
    const tArr = ramp(f, at(b, 'derived')+14*i, 52);
    const p0:XY = [x, AX_Y-10], p1:XY = [DX[to], 478];
    const ym = (p0[1]+p1[1])/2;
    g.bezier(p0, [p0[0], ym], [p1[0], ym], p1, c, {st:2, a:hw*mix(.35, .95, lit), t:tArr, arrow:true});
  });

  // Bottom 4-segment matte Roofline efficiency bar climbing notch by notch to Peak 8.00×.
  const BX = 240, BW = 1440, BY = 772, BH = 26;
  ink(g, 'Roofline Efficiency · 实测效率', BX, BY-22, 20, a, P.gloss, 'left');
  g.rect([BX, BY, BW, BH], P.axis, 1.4, a, true);
  knobs.forEach(({cue, color}, i) => {
    const gSeg = ramp(f, at(b, cue), 58);
    if (gSeg > .005) {
      matte(g, [BX+BW*i/4+1, BY+1, (BW/4-2)*gSeg, BH-2], color, a, {fillAlpha:.86, line:P.white, st:1, main:false});
    }
  });
  ink(g, 'Derived Backward from Hardware · 从硬件边界一路反推', 960, 846, 24, on(b, 'derived', 30), P.gold);
}

// ── 4.12: Organic Zoom-Out from One Matte Chip Tile into Accelerator Lattice (ZERO "Act 5" text!) ──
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
  const vis = (x:number, y:number) => clamp((x-30)/60)*clamp((1890-x)/60)*clamp((y-185)/50)*clamp((790-y)/50);

  const heal = ramp(f, at(b, 'scheduling'), 95), fixed = ramp(f, at(b, 'fault'), 75);
  const vit = on(b, 'skew', 30)*(1-heal), moe = on(b, 'expert', 30)*(1-heal), cp = on(b, 'cp', 30)*(1-heal);
  const failA = on(b, 'hardware', 30), mag = on(b, 'magnified', 40)*(1-heal);
  const pulse = .5+.5*Math.sin(f/10);
  const green = on(b, 'utilization', 60);
  const node = (i:number, j:number) => P2([.5*i, .5*j, 0]);

  const [ox, oy] = node(0, 0);
  const csz = (() => { const pA = P2([-.18, -.18, 0]), pC = P2([.18, -.18, 0]); return Math.hypot(pC[0]-pA[0], pC[1]-pA[1]); })();
  const tagA = clamp((110-csz)/40), tagY = oy-csz/2-30;
  const bar = on(b, 'barriers', 40)*(1-heal);
  const q3 = P2([-6.3, -1.5, .9]), barX = q3[0]+10, barY = q3[1]-30;
  const masks:[number, number, number, number, number][] = [
    [ox-104, ox+104, tagY-24, tagY+24, tagA],
    [barX-14, barX+414, barY-24, barY+24, bar],
  ];
  const masked = (x:number, y:number) => masks.reduce((m, [x0, x1, y0, y1, al]) => x > x0 && x < x1 && y > y0 && y < y1 ? Math.max(m, al) : m, 0);

  // Grid links (smooth dual-layer alpha cross-fade on CP stall links — zero threshold ternaries, zero glow!).
  for (let i = -12; i <= 12; i++) for (let j = -8; j <= 8; j++) {
    const [x, y, d] = node(i, j);
    if (d < 0) continue;
    for (const [di, dj] of [[1, 0], [0, 1]] as const) {
      if (i+di > 12 || j+dj > 8) continue;
      const [x2, y2, d2] = node(i+di, j+dj);
      if (d2 < 0) continue;
      const v = Math.min(vis(x, y), vis(x2, y2))*(1-masked((x+x2)/2, (y+y2)/2));
      if (v <= .005) continue;
      const stall = dj === 0 && j === -5 && i >= -4 && i < 6;
      if (stall) {
        g.line([x, y, x2, y2], P.axis, 1, v*.24*(1-cp));
        g.line([x, y, x2, y2], P.magenta, 2.6, v*cp, false, false, true);
      } else {
        g.line([x, y, x2, y2], P.axis, 1, v*.24);
      }
    }
  }

  // Accelerator nodes (clean matte dots, zero glow).
  for (let i = -12; i <= 12; i++) for (let j = -8; j <= 8; j++) {
    if (i === 0 && j === 0) continue;
    const [x, y, d] = node(i, j);
    if (d < 0) continue;
    const v = vis(x, y)*(1-masked(x, y));
    if (v <= .005) continue;
    const r = Math.min(8.5, 34/d)+1.8;
    const isFail = FAIL.some(([fi, fj]) => fi === i && fj === j);
    const hVit = HOT.vit(i, j) ? vit : 0;
    const hMoe = HOT.moe(i, j) ? moe : 0;
    const hot = Math.max(hVit, hMoe);
    const rr = r*(1+.42*mag*hot*pulse);
    const liveMask = isFail ? 1-failA*(1-fixed) : 1;
    g.dot(x, y, rr, P.blue, v*.78*(1-hot)*(1-green)*liveMask, true);
    g.dot(x, y, rr, P.green, v*.84*green*(1-hot)*liveMask, true);
    if (hVit > .005) g.dot(x, y, rr, P.orange, v*hVit, true);
    if (hMoe > .005) g.dot(x, y, rr, P.coral, v*hMoe, true);
    if (isFail && failA > .005) {
      const fa = v*failA*(1-fixed), s = 8.5;
      g.dot(x, y, rr, P.axis, fa, true);
      g.line([x-s, y-s, x+s, y+s], P.coral, 2.4, fa);
      g.line([x-s, y+s, x+s, y-s], P.coral, 2.4, fa);
    }
  }

  // Hero MSA2 kernel tile at origin: crisp flat matte cyan with white border (zero glow!).
  const corners = ([[-.18, -.18], [.18, -.18], [.18, .18], [-.18, .18]] as const).map(([x, y]) => P2([x, y, .001]));
  const pts = corners.map(([x, y]) => [x, y] as XY);
  const sz = Math.hypot(pts[1][0]-pts[0][0], pts[1][1]-pts[0][1]);
  g.poly(pts, {fill:P.cyan, line:P.white, st:1.8, a:1, fillAlpha:.9});
  const [cx, cy] = node(0, 0), inside = clamp((sz-150)/80);
  ink(g, 'MSA2 Kernel', cx, cy-34, 34, inside*clamp(f/14), P.bg, 'center', 'anchor', 700);
  tex(g, '8.00\\times', cx, cy+26, 48, {a:inside*clamp(f/14), color:P.bg});
  ink(g, 'MSA2 · 8.00×', cx, tagY, 22, tagA, P.gold);

  // Floating concept text at top (causal cluster transition — ZERO "Act 5" or chapter announcement!).
  const topA = on(b, 'thousands', 40)*off(b, 'scheduling', 36);
  ink(g, '2.74T Multimodal MoE · 千卡集群', 960, 88, 34, topA, P.white);
  ink(g, '1M Context · 百万上下文联合训练', 960, 134, 22, topA, P.gloss);

  const resA = on(b, 'scheduling', 36);
  ink(g, 'Co-Designed Distributed Training · 分布式训练协同', 960, 88, 34, resA, P.white);
  ink(g, 'Scheduling & Automated Fault Tolerance · 编排与自动容错', 960, 134, 22, resA, P.gold);

  // Crisp margin callouts with thin leader hairlines (zero glow).
  const callout = (s:string, lx:number, ly:number, sx:number, sy:number, p:Vec3, al:number, color:string) => {
    if (al <= .005) return;
    const [tx, ty] = P2(p);
    ink(g, s, lx, ly, 24, al, color);
    g.line([sx, sy, tx, ty], color, 1.4, .8*al);
    g.dot(sx, sy, 3, color, al);
    g.dot(tx, ty, 4.5, color, al);
  };
  callout('ViT Skew · 视觉偏斜', 290, 294, 290, 316, [-4.25, 1.75, 0], vit, P.orange);
  callout('Node Failures · 硬件故障', 1600, 286, 1440, 296, [5, 1.5, 0], failA*(1-fixed), P.coral);
  callout('MoE Hotspots · 热门专家', 1650, 696, 1500, 684, [3.25, -2.25, 0], moe, P.coral);
  callout('CP Comm Stalls · 通信阻塞', 560, 810, 560, 790, [-1.5, -2.5, 0], cp, P.magenta);

  // Global synchronization barrier plane cutting cleanly across the lattice.
  if (bar > .005) {
    const q = ([[-6.3, -1.5, 0], [6.3, -1.5, 0], [6.3, -1.5, .9], [-6.3, -1.5, .9]] as const)
      .map(p => { const [x, y] = P2(p as Vec3); return [x, y] as XY; });
    g.poly(q, {fill:P.gold, line:P.gold, st:1.8, a:bar, fillAlpha:.12});
    ink(g, 'Global Barrier · 全局同步屏障', barX, barY, 24, bar, P.gold, 'left');
  }

  // Bottom cluster stability pillars floating cleanly on black.
  ink(g, 'Distributed Scheduling · 分布式编排', 400, 838, 24, on(b, 'scheduling', 30), P.cyan);
  ink(g, 'High Utilization · 高利用率', 960, 838, 24, on(b, 'utilization', 30), P.green);
  ink(g, 'Auto Fault Tolerance · 自动容错', 1520, 838, 24, on(b, 'fault', 30), P.lightCyan);
}
