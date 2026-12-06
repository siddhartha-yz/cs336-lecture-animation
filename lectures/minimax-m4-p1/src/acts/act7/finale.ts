// Act 7.11–7.12: full-stack co-design synthesis and the bridge to Part 2 RL scaling.
import {
  Clock, Stage, P, arc, at, bezPts, clamp, cycle, dial, dimTo, ink, intervals, lin, mix, on, packet, ramp,
  stream, tex, texW, trace, type XY,
} from './kit';

function arrowHead(g:Stage, tip:XY, dx:number, dy:number, color:string, a:number, s=11) {
  if (a <= 0) return;
  const l = Math.hypot(dx, dy) || 1, ux = dx/l, uy = dy/l;
  g.path([[tip[0]-s*ux-s*.5*uy, tip[1]-s*uy+s*.5*ux], tip, [tip[0]-s*ux+s*.5*uy, tip[1]-s*uy-s*.5*ux]], color, 2, a);
}

// ── 7.11 ────────────────────────────────────────────────────────────────────
// One continuous golden causal spine from silicon physics to the 2.74T / 66B / 1M cold-start core.
const NODES: readonly XY[] = [[190, 620], [520, 530], [870, 440], [1220, 350], [1620, 410]];

export function synthesis(g:Stage, b:Clock) {
  const f = b.frame, a0 = clamp(f/18);
  g.camera(mix(1, 1.02, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);
  // Header.
  ink(g, 'Full-Stack Co-Design · 硬件约束驱动全栈重构', 960, 86, 34, a0, P.white);
  ink(g, 'Part 1 · §1–5', 1800, 86, 22, on(b, 'part', 30), P.gold, 'right');

  // Faint skeleton spine visible from frame 0, then lit segment by segment in gold.
  const segPts = [0, 1, 2, 3].map(i => {
    const p0 = NODES[i], p1 = NODES[i+1], xm = (p0[0]+p1[0])/2;
    return bezPts(p0, [xm, p0[1]], [xm, p1[1]], p1, 32);
  });
  const spineBase = on(b, 'chain', 36);
  segPts.forEach(pts => g.path(pts, P.axis, 2, .35*a0+.35*spineBase, true, true));

  const stageCues = ['silicon', 'kv', 'muon', 'flash', 'ready'] as const;
  const segColors = [P.coral, P.cyan, P.lightCyan, P.gold] as const;
  segPts.forEach((pts, i) => {
    const t = ramp(f, at(b, stageCues[i]), 90);
    if (t > 0) {
      g.path(trace(pts, t), P.gold, 4.5, t > 0 ? 1 : 0, true, false, 12);
      packet(g, pts, t, P.gold, 4*t*(1-t), 8);
    }
    const flowA = on(b, stageCues[i+1], 30);
    stream(g, f, at(b, stageCues[i+1]), pts, 110, 2, segColors[i], .85*flowA, 'dot', 5.5);
  });

  // Station 0 · Silicon Physics Floor (coral / orange).
  {
    const [cx, cy] = NODES[0], sa = on(b, 'silicon', 30), act = a0*mix(.35, 1, sa);
    const dim = dimTo(1-on(b, 'muon', 50)+on(b, 'ready', 40), .52);
    ink(g, 'Silicon · 硅片约束', cx, cy-82, 24, act*dim, P.coral);
    g.gradRect([cx-86, cy-42, 172, 84], P.coral, P.orange, {a:act*dim*.85, line:P.white, st:1.5, glow:12*sa*dim});
    for (let k = 1; k < 4; k++) g.line([cx-86+43*k, cy-42, cx-86+43*k, cy+42], P.bg, 1.2, .45*act*dim);
    g.line([cx-86, cy, cx+86, cy], P.bg, 1.2, .45*act*dim);
    ink(g, 'TDP · HBM · FP4', cx, cy, 20, act*dim, P.bg, 'center', 'anchor', 700);
    ink(g, '0.50× HBM', cx, cy+84, 24, on(b, 'hbm', 26)*dim, P.coral, 'center', 'number');
    ink(g, '0.13× FP4', cx, cy+132, 24, on(b, 'fp4', 26)*dim, P.orange, 'center', 'number');
    ink(g, 'Power Wall · 功耗墙', cx, cy+178, 20, ramp(f, at(b, 'fp4')+50, 30)*dim, P.gloss);
  }

  // Station 1 · Attention & Storage Math (cyan).
  {
    const [cx, cy] = NODES[1], sa = on(b, 'kv', 30), act = a0*mix(.28, 1, sa);
    const dim = dimTo(1-on(b, 'flash', 50)+on(b, 'ready', 40), .52);
    const dec = ramp(f, at(b, 'decode')+130, 30);
    const lits = [on(b, 'dim', 24), on(b, 'block', 24), on(b, 'backward', 24), dec];
    ink(g, 'MSA2 & Storage · 数学', cx, cy-58, 24, act*dim, P.cyan);
    intervals(g, [cx-108, cy-18, 216, 36], 4, act*dim, {
      c1:P.blue, c2:P.cyan, hi1:P.cyan, hi2:P.lightCyan, base:.28, lit:i => lits[i], glow:10,
    });
    const rows: readonly [string, number, string][] = [
      ['Shared-KV · 192-D', on(b, 'dim', 26), P.white],
      ['16 tok · 4 KiB SSD', on(b, 'block', 26), P.lightCyan],
      ['8× Q-Outer Bwd', on(b, 'backward', 26), P.white],
      ['8.00× Decode Kernel', dec, P.gold],
    ];
    rows.forEach(([txt, a, col], i) => ink(g, txt, cx, cy+58+i*46, 22, a*dim, col));
  }

  // Station 2 · Training Stack (lightCyan).
  {
    const [cx, cy] = NODES[2], sa = on(b, 'muon', 30), act = a0*mix(.28, 1, sa);
    const dim = dimTo(1-on(b, 'kernels', 50)+on(b, 'ready', 40), .52);
    const lits = [on(b, 'muon', 24), on(b, 'route', 24), on(b, 'sparse', 24), on(b, 'graph', 24)];
    ink(g, 'Training · 训练体系', cx, cy-58, 24, act*dim, P.lightCyan);
    intervals(g, [cx-108, cy-18, 216, 36], 4, act*dim, {
      c1:P.blue, c2:P.purple, hi1:P.lightCyan, hi2:P.cyan, base:.28, lit:i => lits[i], glow:10,
    });
    const rows: readonly [string, number, string][] = [
      ['10-Step Muon', lits[0], P.white],
      ['Block-Wise EC', lits[1], P.white],
      ['MagiSparse Prefetch', lits[2], P.lightCyan],
      ['MGraph Diagnosis', lits[3], P.white],
    ];
    rows.forEach(([txt, a, col], i) => ink(g, txt, cx, cy+58+i*46, 22, a*dim, col));
  }

  // Station 3 · Serving & Power Stack (green).
  {
    const [cx, cy] = NODES[3], sa = on(b, 'flash', 30), act = a0*mix(.28, 1, sa);
    const lits = [on(b, 'flash', 24), on(b, 'ep', 24), on(b, 'power', 24), on(b, 'kernels', 24)];
    ink(g, 'Serving · 极限推理', cx, cy-58, 24, act, P.green);
    intervals(g, [cx-108, cy-18, 216, 36], 4, act, {
      c1:P.blue, c2:P.green, hi1:P.green, hi2:P.gold, base:.28, lit:i => lits[i], glow:10,
    });
    const rows: readonly [string, number, string][] = [
      ['MFlashKV · Async', lits[0], P.white],
      ['EP16 AFD', lits[1], P.white],
      ['Power-Aware Tuning', lits[2], P.lightCyan],
      ['136-Kernel MegaEngine', on(b, 'kernels', 24), on(b, 'engine', 20) > .5 ? P.gold : P.green],
    ];
    rows.forEach(([txt, a, col], i) => ink(g, txt, cx, cy+58+i*46, 22, a, col));
  }

  // Station 4 · M4 Cold-Start Core (gold).
  {
    const [cx, cy] = NODES[4], rd = on(b, 'ready', 40), tot = on(b, 'total', 30);
    const act = a0*mix(.25, 1, rd), sweep = ramp(f, at(b, 'ready'), 160);
    // Expanding golden ribbon funneling the entire stack into the M4 core.
    g.zoomRibbon([NODES[3][0]+108, NODES[3][0]+108, NODES[3][1]], [cx-106, cx-106, cy], P.gold,
      {fill2:P.green, line:P.gold, st:1.2, a:.45*rd, fillAlpha:.16, t:rd, main:false});
    // Outer rotating pulse arc + main golden dial.
    const q = cycle(f, 280)*2*Math.PI;
    g.path(arc(cx, cy, 122, q, q+1.3, 28), P.gold, 2, .5*rd, false, false, 10);
    g.path(arc(cx, cy, 122, q+Math.PI, q+Math.PI+1.3, 28), P.cyan, 2, .45*rd, false, false, 8);
    dial(g, cx, cy, 98, mix(.15, 1, sweep), P.gold, act, rd);
    ink(g, 'M4', cx, cy-18, 58, act, P.gold, 'center', 'anchor', 700);
    ink(g, 'Cold-Start · 冷启动', cx, cy+40, 20, rd, P.white);
    ink(g, 'Engine Ready · 基座就位', cx, cy-148, 24, rd, P.gold);
    // Hero scale readouts.
    ink(g, '2.74T Total · 总参数', cx, cy+168, 28, tot, P.gold, 'center', 'number', 700);
    ink(g, '66B Active · 激活参数', cx, cy+226, 28, on(b, 'active', 30), P.cyan, 'center', 'number');
    ink(g, '1M Context · 百万上下文', cx, cy+284, 28, on(b, 'context', 30), P.green, 'center', 'number');
  }

  // Bottom golden foundation rail.
  const rail = on(b, 'chain', 40);
  g.line([110, 810, 1810, 810], P.axis, 1.5, .45*a0, false, true);
  g.line([110, 810, mix(110, 1810, ramp(f, at(b, 'silicon'), 2100)), 810], P.gold, 2.5, rail, false, false, false, 10);
  ink(g, 'From Equations to Silicon Power Wall · 从数学公式到硅片功耗墙', 960, 846, 22, rail, P.gold);
}

// ── 7.12 ────────────────────────────────────────────────────────────────────
// The cold-start engine opens the portal into Part 2: four RL scaling pillars + 21% RL compute curve.
const PORTAL:XY = [255, 470];

export function bridge(g:Stage, b:Clock) {
  const f = b.frame, a0 = clamp(f/18);
  g.camera(mix(1, 1.02, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);
  // Title.
  ink(g, 'Next in Part 2 · 下集预告：后训练强化学习扩展 (§6)', 960, 84, 32, a0, P.white);

  // Left · Cold-Start Engine at the starting line & opening golden-purple portal.
  const eng = a0*mix(.45, 1, on(b, 'engine', 30)), open = ramp(f, at(b, 'part'), 130);
  const px0 = 135, px1 = 375, py0 = 240, py1 = 636;
  const leafX = mix(px1-14, px0+68, open);
  // Warm-to-violet doorway glow expanding as the door swings open.
  g.gradRect([px0+12, py0+12, px1-px0-24, py1-py0-24], P.gold, P.purple,
    {dir:'x', a:.16*eng+.24*open, line:P.purple, st:0, main:false, glow:14*open});
  // Portal outer jamb & swinging perspective leaf.
  g.path([[px0, py1], [px0, py0], [px1, py0], [px1, py1]], P.gold, 3.5, eng, true, false, 10*open);
  g.path([[px0+14, py1-12], [px0+14, py0+12], [leafX, py0+12-30*open], [leafX, py1-12+28*open], [px0+14, py1-12]],
    P.purple, 2.5, eng, true, false, 8*open);
  // Idling M4 SFT core sitting inside the starting gate.
  const pulse = .8+.2*Math.sin(f/16);
  for (let i = 0; i < 4; i++) {
    const w = 112-16*i, y = 516-i*26;
    g.gradRect([PORTAL[0]-w/2, y, w, 14], i === 3 ? P.gold : P.cyan, P.purple,
      {a:eng*mix(.7, 1, pulse), line:P.white, st:1, glow:i === 3 ? 12 : 4});
  }
  ink(g, 'M4 SFT', PORTAL[0], 392, 34, eng, P.gold, 'center', 'anchor', 700);
  // Starting line beneath the portal.
  const st = on(b, 'start', 30);
  g.line([110, 660, 405, 660], P.gold, 3.5, a0*mix(.4, 1, st), false, true, false, 8*st);
  ink(g, 'Starting Line · 起跑线就位', PORTAL[0], 702, 22, on(b, 'ready', 30), P.gloss);
  ink(g, '2.74T · 66B · 1M', PORTAL[0], 744, 22, on(b, 'ready', 30), P.lightCyan, 'center', 'number');
  ink(g, 'See You in Part 2 · 下集不见不散', PORTAL[0], 818, 24, on(b, 'bye', 34), P.gold, 'center', 'anchor', 700);

  // Center · Four Part 2 protagonist pillars fed from the portal via glowing bezier streams.
  const pillars = [
    {y:236, cue:'synth', sub:'harbor', hi:'mill', color:P.cyan, title:'MSynth · 任务合成', detail:'Harbor + Mill · Hack-Resistant'},
    {y:392, cue:'experts', sub:'cispo', hi:'penalty', color:P.green, title:'28 Domain RL Experts', detail:'CISPO · Length–Turn Penalty'},
    {y:548, cue:'mopd', sub:'beta', hi:'horizon', color:P.purple, title:'MOPD · 28 师合一', detail:''},
    {y:704, cue:'forge', sub:'switch', hi:'eplb', color:P.orange, title:'Forge + AFlow', detail:'Hot-Switch · Tree-MSA · EPLB'},
  ] as const;

  pillars.forEach((p, i) => {
    const a = on(b, p.cue, 34), subA = on(b, p.sub, 30), hiA = on(b, p.hi, 30);
    const lane = bezPts([px1+4, 440], [445, 440], [455, p.y], [516, p.y], 28);
    g.path(trace(lane, ramp(f, at(b, p.cue), 50)), p.color, 2.5, .75*a, false, false, 8*a);
    stream(g, f, at(b, p.cue)+20, lane, 95+10*i, 2, p.color, .9*a, 'dot', 5);
    // Custom geometric emblem for each pillar (no flat cards).
    const gx = 556, cy = p.y;
    g.path(arc(gx, cy, 34, 0, 2*Math.PI, 48), p.color, 2, .7*a, true, false, 8*hiA);
    if (i === 0) {
      for (let j = 0; j < 3; j++) g.line([gx-18, cy-16+16*j, gx+16, cy], p.color, 2, a, false, false, false, 6*hiA);
      g.dot(gx+16, cy, 5, P.gold, a, false, 8);
    } else if (i === 1) {
      for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++)
        g.dot(gx-21+7*c, cy-12+8*r, 2.2, p.color, a, false, 4*hiA);
    } else if (i === 2) {
      for (let j = 0; j < 5; j++) g.line([gx-20, cy-20+10*j, gx+16, cy], p.color, 1.8, a);
      g.dot(gx+16, cy, 6, P.gold, a, false, 10*hiA);
    } else {
      g.bezier([gx-20, cy-12], [gx-2, cy-12], [gx+2, cy+12], [gx+20, cy+12], p.color, {st:2.5, a, glow:6*hiA});
      g.bezier([gx-20, cy+12], [gx-2, cy+12], [gx+2, cy-12], [gx+20, cy-12], P.gold, {st:2.5, a:on(b, 'flow', 30), glow:6*hiA});
    }
    // Vertical glowing accent bar + title & detail.
    g.data([606, cy-34, 5, 68], p.color, a, 8*hiA);
    ink(g, p.title, 628, cy-18, 28, a, p.color, 'left', 'anchor', 700);
    if (i === 2) {
      const lx = `\\text{Muon }\\textcolor{${P.purple}}{\\beta = 0.80}`;
      tex(g, lx, 628, cy+26, 26, {align:'left', a:subA, write:on(b, 'beta', 36), glow:6*hiA});
      ink(g, '· Staged Horizon · 分阶段视野', 628+texW(lx, 26)+24, cy+26, 22, on(b, 'horizon', 30), P.gloss, 'left');
    } else {
      ink(g, p.detail, 628, cy+26, 22, subA, P.gloss, 'left');
    }
  });

  // Right · Non-Saturating RL Scaling Horizon & 21% RL Compute.
  const rl = on(b, 'rl', 34), bud = on(b, 'budget', 36), grow = ramp(f, at(b, 'budget'), 160);
  const RX0 = 1270, RX1 = 1800, RYB = 600, RYT = 250;
  ink(g, 'RL Scaling Horizon · 非饱和攀升', (RX0+RX1)/2, 200, 24, rl, P.white);
  g.line([RX0, RYB, RX1+12, RYB], P.white, 2, rl, false, true);
  g.line([RX0, RYB, RX0, RYT-10], P.white, 2, rl, false, true);
  arrowHead(g, [RX1+14, RYB], 1, 0, P.white, rl);
  arrowHead(g, [RX0, RYT-12], 0, -1, P.white, rl);
  // Subtle horizontal guide lines.
  for (let k = 1; k <= 3; k++) g.line([RX0, mix(RYB, RYT, k/4), RX1, mix(RYB, RYT, k/4)], P.axis, 1, .28*rl, false, false, true);
  // Sweeping non-saturating curve (shape only, no invented numeric y-values).
  const curvePts:XY[] = Array.from({length:49}, (_, i) => {
    const u = i/48;
    return [mix(RX0+12, RX1-12, u), RYB-18-315*(.42*u+.58*u**1.55)] as XY;
  });
  const drawn = trace(curvePts, mix(.18, 1, grow));
  if (drawn.length > 1 && rl > 0) {
    const tip = drawn[drawn.length-1];
    g.poly([...drawn, [tip[0], RYB], [drawn[0][0], RYB]],
      {fill:P.gold, fill2:P.purple, a:rl*mix(.3, .95, bud), fillAlpha:.24, main:false});
    g.path(drawn, P.gold, 5, rl, true, false, 14*mix(.4, 1, bud));
    g.dot(tip[0], tip[1], 10, P.gold, rl, true, 16);
    g.dot(tip[0], tip[1], 4, P.white, rl);
  }
  // 21% RL Compute visual budget bar (10 intervals, 2.1 lit in blazing gold).
  ink(g, '21% RL Compute · 21% RL 算力', (RX0+RX1)/2, 654, 26, bud, P.gold, 'center', 'number', 700);
  intervals(g, [RX0, 690, RX1-RX0, 28], 10, bud, {
    c1:P.blue, c2:P.purple, hi1:P.gold, hi2:P.orange, base:.28,
    lit:i => clamp(2.1*grow-i), glow:10,
  });
  // Frontier battlefields below the budget bar (clean horizontal margins).
  ink(g, 'Finance · 金融', 1320, 774, 20, on(b, 'finance', 28), P.cyan);
  ink(g, 'Cryptanalysis · 密码', 1545, 774, 20, on(b, 'crypto', 28), P.purple);
  ink(g, '7 nm EDA · 芯片', 1765, 774, 20, on(b, 'eda', 28), P.gold);
  ink(g, 'Frontier Agency · 前沿智能实战', (RX0+RX1)/2, 826, 22, on(b, 'eda', 34), P.gloss);
}
