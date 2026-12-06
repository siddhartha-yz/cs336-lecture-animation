// Act 1.1–1.2 · Cinema v3: 3D translucent sparse 2.74T monolith, dual-objective fulcrum, and volumetric HBM wall.
import {drawCurve3D, drawGrid3D, makeCam3D, type Cam3D, type Vec3} from '../../cinema3d';
import {
  Clock, Stage, P, at, clamp, col, cycle, downArrow, hash, hCtl, hPath, ink, lin, mix, off, on,
  packet, plaque, ramp, sCtl, tex, type XY,
} from './kit';

const proj = (cam:Cam3D, p:Vec3):XY => { const q = cam.project(p); return [q.x, q.y]; };

// ── 1.1 ─────────────────────────────────────────────────────────────────────
// 3D isometric sparse MoE tower (28 visual strata) floating above a luminous grid.
// On 'total', the full 2.74T cyan shell illuminates; on 'active', golden sweeps light 1 shared + 4 routed experts.
const LAYERS = 28, SLOTS = 32, SWEEP = 115, PERIOD = 230;
function routed(row:number, k:number) {
  const picks:number[] = [];
  for (let n = 0; picks.length < 4 && n < 64; n++) {
    const s = 4+Math.trunc(hash(row*11+k*137, n)*(SLOTS-4));
    if (!picks.includes(s)) picks.push(s);
  }
  return picks;
}

function tower3D(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 0, 44);
  const allOn = on(b, 'total', 42)*(1-on(b, 'active', 42));
  const yaw = mix(-.68, -.40, lin(f, 0, b.row.frames));
  const cam = makeCam3D({yaw, pitch:.32, dist:7.1, cx:565, cy:474, scale:930, target:[0, 0, 1.24]});

  // Luminous perspective floor grid beneath the monolith.
  drawGrid3D(g, cam, {
    xRange:[-1.85, 1.85], yRange:[-1.25, 1.25], z:0, stepX:.62, stepY:.5,
    color:P.blue, borderColor:P.cyan, a:.28*intro, borderAlpha:.78*intro, st:1.2,
  });

  // Subtle vertical corner ribs framing the 3D monolith.
  const XW = 1.42, YW = .62, ZTOP = 2.48;
  const corners:readonly [number, number][] = [[-XW, -YW], [XW, -YW], [XW, YW], [-XW, YW]];
  for (const [cx, cy] of corners) {
    drawCurve3D(g, cam, [[cx, cy, 0], [cx, cy, ZTOP]], P.cyan, {st:1.3, a:.38*intro, dashed:true});
  }

  // Compute active wave intensity per layer across periodic token sweeps.
  const first = at(b, 'active');
  const layerPulse = new Array<number>(LAYERS).fill(0);
  const activeWaves:Array<{k:number; start:number; u:number}> = [];
  for (let k = 0; first+k*PERIOD < b.row.frames; k++) {
    const start = first+k*PERIOD, u = (f-start)/SWEEP;
    if (f < start-2 || f > start+SWEEP+195) continue;
    activeWaves.push({k, start, u});
    for (let r = 0; r < LAYERS; r++) {
      const pass = start+SWEEP*(r+.5)/LAYERS;
      const w = ramp(f, pass, 10)*(1-ramp(f, pass+145, 42));
      if (w > layerPulse[r]) layerPulse[r] = w;
    }
  }

  // Draw strata bottom-to-top (painter order matches z-up with positive pitch).
  for (let r = 0; r < LAYERS; r++) {
    const z = .08+r*(ZTOP-.16)/(LAYERS-1);
    const appear = ramp(f, 2.6*r, 28);
    if (appear <= .002) continue;
    const p00 = proj(cam, [-XW, -YW, z]), p10 = proj(cam, [XW, -YW, z]);
    const p11 = proj(cam, [XW, YW, z]), p01 = proj(cam, [-XW, YW, z]);
    const glowA = Math.max(allOn*.85, layerPulse[r]*.24);
    g.poly([p00, p10, p11, p01], {
      fill:P.blue,
      fill2:P.bg,
      line:P.cyan,
      st:.9,
      a:appear*(1-allOn*.8),
      fillAlpha:mix(.08, .22, layerPulse[r]*.35),
      main:r%4 === 0,
    });
    if (allOn > .005) {
      g.poly([p00, p10, p11, p01], {
        fill:P.cyan,
        fill2:P.bg,
        line:P.lightCyan,
        st:1.5,
        a:appear*allOn,
        fillAlpha:.28*glowA,
        glow:8*allOn,
        main:r%4 === 0,
      });
    }

    // Sparse active expert nodes riding on the front-mid plane of each stratum.
    for (const {k, start} of activeWaves) {
      const pass = start+SWEEP*(r+.5)/LAYERS;
      const a = ramp(f, pass, 8)*(1-ramp(f, pass+145, 42));
      if (a <= .005) continue;
      // 1 shared expert (gold core) on left-front rail.
      const sh = proj(cam, [mix(-XW+.14, XW-.14, 2/SLOTS), -YW*.35, z]);
      g.dot(sh[0], sh[1], 5.6, P.gold, a, true, 12*a);
      g.dot(sh[0], sh[1], 2.2, P.white, a);
      // 4 routed experts (coral bloom) distributed across the stratum.
      for (const s of routed(r, k)) {
        const uSlot = s/(SLOTS-1);
        const yOff = (hash(r*17+k*31, s)-.5)*YW*1.25;
        const pt = proj(cam, [mix(-XW+.12, XW-.12, uSlot), yOff, z]);
        g.dot(pt[0], pt[1], 5.2, P.coral, a, true, 11*a);
        g.dot(pt[0], pt[1], 2.0, P.white, a);
      }
    }
  }

  // Rising golden laser wavefront planes.
  for (const {u} of activeWaves) {
    if (u <= 0 || u >= 1) continue;
    const z = mix(.04, ZTOP+.04, u);
    const env = clamp(u/.08)*clamp((1-u)/.08);
    const ring:Vec3[] = [[-XW-.08, -YW-.06, z], [XW+.08, -YW-.06, z], [XW+.08, YW+.06, z], [-XW-.08, YW+.06, z], [-XW-.08, -YW-.06, z]];
    drawCurve3D(g, cam, ring, P.gold, {st:2.8, a:.9*env, glow:14*env, main:true});
  }

  // Context ruler across top of the monolith: 0 → 1M tokens.
  const rx0 = 200, rx1 = 930, ry = 154;
  const ctxA = ramp(f, 18, 30), grow = ramp(f, at(b, 'ctx')-28, 70);
  g.rect([rx0, ry-8, rx1-rx0, 16], P.axis, 1.2, .75*ctxA);
  g.gradRect([rx0, ry-8, mix(32, rx1-rx0, grow), 16], P.blue, P.lightCyan, {a:.9*ctxA, line:P.lightCyan, st:1.2, glow:10*grow, main:false});
  g.line([rx0, ry-14, rx0, ry+14], P.lightCyan, 2, ctxA);
  g.line([rx1, ry-14, rx1, ry+14], P.lightCyan, 2, grow);
  ink(g, '0', rx0-18, ry, 24, ctxA, P.lightCyan, 'right', 'number');
  ink(g, '1M', rx1+18, ry, 26, grow, P.lightCyan, 'left', 'number');
  ink(g, '1M 词元上下文窗口 · Context Window', (rx0+rx1)/2, 112, 28, grow, P.lightCyan);

  // Colour-linked LaTeX parameter telemetry at bottom of the monolith.
  const totA = on(b, 'total', 20), actA = on(b, 'active', 20);
  tex(g, `${col(P.cyan, '2.74\\,\\text{T}')}`, 275, 796, 46, {a:totA, write:on(b, 'total', 46), glow:10});
  ink(g, '总参数 · Total', 275, 846, 22, totA, P.gloss);
  tex(g, `${col(P.gold, '66\\,\\text{B}')}`, 565, 796, 46, {a:actA, write:on(b, 'active', 46), glow:10});
  ink(g, '激活 / 词元 · Active', 565, 846, 22, actA, P.gloss);
  tex(g, `${col(P.coral, '2.4\\%')}`, 855, 796, 46, {a:actA, write:on(b, 'active', 48), glow:10});
  ink(g, '激活率 · Sparsity', 855, 846, 22, actA, P.gloss);
  if (actA > .01) {
    g.line([418, 796, 434, 796], P.axis, 2, actA);
    g.line([704, 796, 720, 796], P.axis, 2, actA);
  }
}

export function opening(g:Stage, b:Clock) {
  const f = b.frame;
  g.camera(mix(1, 1.022, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);
  tower3D(g, b);

  const cx = 1430;
  const A = on(b, 'report', 30)*off(b, 'dual', 30);
  const B = on(b, 'dual', 30);

  // Phase A · Hero title masthead & 4 luminous capability badges.
  if (A > .002) {
    const ruleW = 240*on(b, 'report', 42);
    ink(g, 'MiniMax-M4', cx, 230, 82, A, P.white, 'center', 'anchor');
    g.line([cx-ruleW, 286, cx+ruleW, 286], P.gold, 2.5, A, false, true, false, 12);
    ink(g, 'Technical Report · 技术报告上半部（§1–§5）', cx, 326, 26, A, P.gloss);
    const chips:readonly [string, string, string, string][] = [
      ['open', 'Open-Weight · 开源权重', P.green, P.cyan],
      ['multi', 'Native Multimodal · 原生多模态', P.lightCyan, P.blue],
      ['moe', 'Mixture-of-Experts · 混合专家', P.cyan, P.purple],
      ['agents', 'Long-Horizon Agents · 长程智能体', P.orange, P.gold],
    ];
    chips.forEach(([cue, s, c1, c2], i) => {
      const a = on(b, cue)*off(b, 'dual', 30), y = 390+i*92;
      if (a <= .002) return;
      g.glass([cx-280, y, 560, 70], c1, .46*a, 8*a);
      g.gradRect([cx-280, y, 8, 70], c1, c2, {a:.95*a, line:c1, st:0, glow:10*a});
      ink(g, s, cx+8, y+35, 28, a, P.white);
    });
  }

  if (B <= .002) return;

  // Phase B · Dual-Objective Fulcrum resting on the 3-Layer Co-Design Foundation.
  const tilt = .065*(on(b, 'push', 42)-on(b, 'compute', 42)), L = 250, py = 230;
  const lx = cx-L*Math.cos(tilt), ly = py+L*Math.sin(tilt);
  const rx = cx+L*Math.cos(tilt), ry = py-L*Math.sin(tilt);
  ink(g, 'Dual Objective · 双重目标', cx, 146, 30, B, P.gold);
  // Glowing golden beam & central spire.
  g.line([cx, py, cx, 536], P.gold, 3, .85*B, false, true, false, 8);
  g.line([lx, ly, rx, ry], P.white, 3.5, B, false, true, false, 10);
  g.poly([[cx-18, py+24], [cx, py-4], [cx+18, py+24]], {fill:P.gold, line:P.white, st:1.5, a:B, fillAlpha:.85, glow:12});
  g.dot(cx, py, 6, P.white, B, true, 10);

  const pans:readonly [number, number, string, string, string, string, string][] = [
    [lx, ly, 'push', 'Open Intelligence', '推高开源智能边界', P.green, P.cyan],
    [rx, ry, 'compute', 'Intelligence / Compute', '极致单位算力智能', P.gold, P.orange],
  ];
  for (const [x, y, cue, en, zh, c1, c2] of pans) {
    const a = on(b, cue)*B;
    if (a <= .002) continue;
    g.bezier([x, y], [x-28, y+32], [x-28, y+52], [x-115, y+68], c1, {st:1.6, a:.75*a});
    g.bezier([x, y], [x+28, y+32], [x+28, y+52], [x+115, y+68], c1, {st:1.6, a:.75*a});
    g.dot(x, y, 5, c1, a, true, 8);
    plaque(g, [x-160, y+68, 320, 114], c1, en, zh, a, [25, 22], .48, P.white, c2);
  }

  // Co-design 3-layer glowing strata + upward energy conduit.
  const cd = on(b, 'codesign')*B;
  const slabs:readonly [string, string, string, string][] = [
    ['model', 'Model · 模型架构', P.cyan, P.lightCyan],
    ['system', 'System · 系统调度', P.gold, P.orange],
    ['hardware', 'Hardware · 底层硅片', P.coral, P.magenta],
  ];
  if (on(b, 'hardware') > .01) {
    const hwA = on(b, 'hardware')*B;
    g.zoomRibbon([cx-30, cx+30, 536], [cx-10, cx+10, 446], P.gold, {fill2:P.cyan, a:hwA, fillAlpha:.26, glow:8});
  }
  slabs.forEach(([cue, s, c1, c2], i) => {
    const y = 540+i*78, lit = on(b, cue);
    g.rect([cx-240, y, 480, 62], P.axis, 1.5, cd*(1-lit), true, true);
    if (lit > .005) {
      g.gradRect([cx-240, y, 480, 62], c1, c2, {a:.32*lit*B, line:c1, st:2, glow:12*lit});
      g.gradRect([cx-240, y, 10, 62], c1, c2, {a:.95*lit*B, line:c1, st:0});
    }
    ink(g, s, cx, y+31, 27, mix(.35, 1, lit)*cd, P.white);
  });
  ink(g, 'Co-Design from the Silicon Up · 从硅片出发联合重构', cx, 818, 25, on(b, 'hardware')*B, P.gold);
}

// ── 1.2 ─────────────────────────────────────────────────────────────────────
// Volumetric HBM chamber: weights below, glowing gradient request KV stacked above, red cap descending.
const CX0 = 780, CX1 = 1130, CTOP = 166, CBOT = 796, REQS = 8;
type Seg = {top:number; bottom:number; a:number; red:number; label:number};
function segments(b:Clock):{segs:Seg[]; alive:number; capY:number; wTop:number} {
  const f = b.frame;
  const capY = mix(198, 252, on(b, 'tight', 42));
  const wTop = mix(608, 468, on(b, 'weights', 42));
  const s = 22+36*ramp(f, at(b, 'kv'), 290)+22*ramp(f, at(b, 'starving'), 150);
  const segs:Seg[] = [];
  let alive = 0;
  for (let j = 0; j < REQS; j++) {
    const bottom = wTop-6-j*(s+6), top = bottom-s, over = capY-top;
    const appear = ramp(f, at(b, 'traj')+10*j, 24);
    const a = appear*(1-clamp(over/(.6*s)));
    if (appear > .5 && over < .4*s) alive++;
    segs.push({top, bottom, a, red:clamp(over/12), label:clamp((s-52)/6)*clamp((top+s/2-10-capY-18)/8)});
  }
  return {segs, alive, capY, wTop};
}

export function hbmWall(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 0, 40), hbm = on(b, 'hbm');
  g.camera(mix(1, 1.02, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);
  const {segs, alive, capY, wTop} = segments(b);

  // Left · Multi-turn agent trajectory with volumetric KV bars & sweeping zoom-ribbon conduit.
  const NODES = ['Turn 1', 'Turn 2', 'Turn 3', '···', 'Turn 50', 'Turn 100+'];
  const KV = [44, 88, 134, 0, 224, 302];
  const ladder = on(b, 'agents'), p = lin(f, at(b, 'traj'), 460);
  ink(g, 'Agent Trajectory · 智能体多轮轨迹', 130, 166, 28, ladder, P.white, 'left');
  g.line([310, 236, 310, 656], P.axis, 2, .75*ladder, false, false, true);
  if (p > .005) {
    g.line([310, 236, 310, mix(236, 656, p)], P.gold, 3, ladder, false, true, false, 10);
  }
  NODES.forEach((s, i) => {
    const y = 236+i*84, reached = ramp(p*5, i-.15, .3);
    g.dot(310, y, 8, P.gloss, ladder*(1-reached), true);
    g.dot(310, y, 8.5, P.gold, ladder*reached, true, 12*reached);
    if (reached > .1) g.dot(310, y, 3, P.white, ladder*reached);
    ink(g, s, 280, y, 25, ladder, reached > .4 ? P.white : P.gloss, 'right', 'number');
    if (KV[i]) {
      const w = KV[i]*reached;
      if (w > 1) {
        g.gradRect([338, y-13, w, 26], P.orange, i >= 4 ? P.coral : P.gold, {
          a:.92*ladder*reached, line:P.white, st:1, glow:i >= 4 ? 10*reached : 5*reached,
        });
      }
    }
  });
  ink(g, 'KV Cache per Request · 单请求 KV 持续膨胀', 130, 738, 23, on(b, 'kv'), P.orange, 'left');

  // Sweeping luminous conduit from trajectory KV into HBM chamber.
  const kvFlow = on(b, 'kv');
  if (kvFlow > .005) {
    const [p0, c1, c2, p1] = hCtl([654, 480], [CX0-10, 385]);
    g.bezier(p0, c1, c2, p1, P.orange, {st:3, a:.85*kvFlow, t:kvFlow, arrow:true, glow:10});
    const path = hPath([654, 480], [CX0-14, 385], 28);
    for (let k = 0; k < 2; k++) packet(g, path, cycle(f-at(b, 'kv'), 64, k/2), P.gold, kvFlow, 6);
  }

  // Center · Volumetric HBM container.
  const mx = (CX0+CX1)/2;
  ink(g, 'HBM · 单卡高带宽显存', mx, 124, 30, intro*mix(.6, 1, hbm), P.cyan);
  g.glass([CX0, CTOP, CX1-CX0, CBOT-CTOP], P.blue, .22*intro);
  g.rect([CX0, CTOP, CX1-CX0, CBOT-CTOP], P.lightCyan, 2, .9*intro, true);

  // Shaded danger band above HBM cap when tight.
  const tight = on(b, 'tight', 40);
  if (tight > .005) {
    g.gradRect([CX0+2, CTOP+2, CX1-CX0-4, Math.max(4, capY-CTOP-2)], P.coral, P.bg, {
      dir:'y', a:.34*tight, line:P.coral, st:0,
    });
  }
  const capA = intro*mix(.5, 1, hbm);
  g.line([CX0-24, capY, CX1+24, capY], P.white, 3, capA*(1-tight), false, true, true);
  g.line([CX0-24, capY, CX1+24, capY], P.coral, 3, capA*tight, false, true, true, 12*tight);
  ink(g, 'Accelerator HBM Cap', CX1+34, capY-20, 25, capA*(1-tight), P.white, 'left');
  ink(g, 'Accelerator HBM Cap', CX1+34, capY-20, 25, capA*tight, P.coral, 'left');
  ink(g, '单卡 HBM 容量红线', CX1+34, capY+20, 22, capA, P.gloss, 'left');

  // Volumetric weights block at bottom.
  g.gradRect([CX0+5, wTop, CX1-CX0-10, CBOT-5-wTop], P.blue, P.cyan, {
    dir:'y', a:.88*intro, line:P.lightCyan, st:1.4, glow:8*on(b, 'weights'),
  });
  ink(g, 'Model Weights', mx, (wTop+CBOT)/2-22, 27, intro, P.white);
  ink(g, '模型权重常驻显存', mx, (wTop+CBOT)/2+22, 23, .92*intro, P.white);

  // Stacked request KV blocks.
  segs.forEach(({top, bottom, a, red, label}, j) => {
    if (a <= .005 || bottom <= top+1) return;
    const box:[number, number, number, number] = [CX0+20, top, CX1-CX0-40, bottom-top];
    g.gradRect(box, P.orange, P.gold, {a:.9*a*(1-red), line:P.white, st:1.2, glow:6*a*(1-red)});
    if (red > .01) g.gradRect(box, P.coral, P.orange, {a:.95*a*red, line:P.white, st:1.4, glow:14*a*red});
    ink(g, 'Req '+(j+1), mx, (top+bottom)/2, 21, a*label, P.white, 'center', 'number');
  });

  // Colour-linked LaTeX memory budget relation below HBM chamber.
  const eqA = on(b, 'weights', 20);
  tex(g, `${col(P.cyan, 'W')} + N\\cdot ${col(P.orange, '\\text{KV}(L)')} \\le ${col(P.coral, '\\text{HBM}')}`,
    mx, 842, 30, {a:eqA, write:on(b, 'weights', 48), glow:8});

  // Right · Phase A: Heterogeneous pool chips; Phase B: Concurrency readout + 2 coral alerts.
  const pool = on(b, 'pools')*off(b, 'concurrent', 30);
  if (pool > .005) {
    ink(g, 'Heterogeneous Pool · 异构算力池', 1500, 354, 28, pool);
    [.46, .64, .34, .54].forEach((h, i) => {
      const x = 1286+i*112;
      g.glass([x, 412, 82, 168], P.blue, .3*pool);
      g.rect([x, 412, 82, 168], P.lightCyan, 1.5, pool, true);
      g.gradRect([x+4, 576-160*h, 74, 160*h], P.blue, P.cyan, {dir:'y', a:.88*pool, line:P.lightCyan, st:1, glow:6*pool});
    });
    ink(g, 'Tight HBM per Chip · 单卡显存捉襟见肘', 1500, 622, 23, pool, P.gloss);
  }

  const conc = on(b, 'concurrent');
  if (conc > .005) {
    ink(g, 'Concurrent Requests · 实时并发数', 1500, 344, 27, conc, P.white);
    ink(g, String(alive), 1500, 434, 104, conc, alive <= 3 ? P.coral : P.gold, 'center', 'number');
    for (let j = 0; j < REQS; j++) {
      const live = clamp(segs[j].a), x = 1344+j*44;
      g.dot(x, 524, 11.5, P.orange, conc*live, true, 10*live);
      if (live > .3) g.dot(x, 524, 4, P.white, conc*live);
      g.dot(x, 524, 4.5, P.axis, conc*(1-live));
    }
    const alerts:readonly [string, string, string, number][] = [
      ['serving', 'Online Serving Throughput', '线上推理吞吐直接受限', 586],
      ['rollouts', 'RL Rollouts Slow Down', '强化学习采样滚出变慢', 714],
    ];
    for (const [cue, en, zh, y] of alerts) {
      const a = on(b, cue);
      if (a <= .002) continue;
      g.glass([1262, y, 476, 106], P.coral, .48*a, 10*a);
      g.gradRect([1262, y, 8, 106], P.coral, P.orange, {a:.95*a, line:P.coral, st:0});
      ink(g, en, 1474, y+32, 25, a, P.white);
      ink(g, zh, 1474, y+74, 23, a, P.gloss);
      downArrow(g, 1702, y+53, 44, P.coral, a);
    }
  }
}
