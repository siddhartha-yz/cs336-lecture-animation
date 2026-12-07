// Act 1.1–1.2 · Refined 3B1B Cinema: 3D 2.74T MoE monolith + balance scale, and luminous gradient HBM vessel.
import {drawCurve3D, drawGrid3D, makeCam3D, type Cam3D, type Vec3} from '../../cinema3d';
import {
  Clock, Stage, P, accentDot, at, clamp, col, crossGradBar, crossInk, cycle, gradBar, hash, hCtl,
  hPath, ink, lin, mattePacket, mix, off, on, ramp, surround, tex, type XY,
} from './kit';

const proj = (cam:Cam3D, p:Vec3):XY => { const q = cam.project(p); return [q.x, q.y]; };

// ── 1.1: m4_compute_constraints_opening ─────────────────────────────────────
// Restored 3D perspective 2.74T MoE monolith (28 luminous dual-tone strata over a clean 3D floor grid)
// where a golden token wavefront lights 1 shared (gold) + 4 routed (coral) experts (66B Active),
// framed cleanly beneath a 0 → 1M context ruler and beside a floating minimal title → balance scale.
const LAYERS = 28, SLOTS = 32, SWEEP = 116, PERIOD = 232;
const RX0 = 200, RW = 680;

function routedSlots(layer:number, wave:number):number[] {
  const picks:number[] = [];
  for (let n = 0; picks.length < 4 && n < 64; n++) {
    const s = 4+Math.trunc(hash(layer*11+wave*137, n)*(SLOTS-4));
    if (!picks.includes(s)) picks.push(s);
  }
  return picks;
}

function monolith3D(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 0, 42);
  const totalOn = on(b, 'total', 38)*(1-on(b, 'active', 38));
  const yaw = mix(-.68, -.40, lin(f, 0, b.row.frames));
  const cam = makeCam3D({yaw, pitch:.32, dist:7.1, cx:548, cy:474, scale:905, target:[0, 0, 1.24]});

  // Clean perspective floor grid beneath the monolith (zero overlap with bottom LaTeX telemetry).
  drawGrid3D(g, cam, {
    xRange:[-1.80, 1.80], yRange:[-1.20, 1.20], z:0, stepX:.60, stepY:.48,
    color:P.blue, borderColor:P.cyan, a:.26*intro, borderAlpha:.74*intro, st:1.15,
  });

  // Crisp vertical corner ribs and base/top structural frame of the 3D monolith.
  const XW = 1.40, YW = .60, ZTOP = 2.46;
  const corners:readonly [number, number][] = [[-XW, -YW], [XW, -YW], [XW, YW], [-XW, YW]];
  for (const [cx, cy] of corners) {
    drawCurve3D(g, cam, [[cx, cy, 0], [cx, cy, ZTOP]], P.cyan, {st:1.2, a:.38*intro, dashed:true});
  }
  const topRing:Vec3[] = [[-XW, -YW, ZTOP], [XW, -YW, ZTOP], [XW, YW, ZTOP], [-XW, YW, ZTOP], [-XW, -YW, ZTOP]];
  drawCurve3D(g, cam, topRing, P.lightCyan, {st:1.3, a:.52*intro});

  // Active token sweep waves ascending smoothly from layer 0 (bottom) to top.
  const firstWave = at(b, 'active');
  const layerPulse = new Array<number>(LAYERS).fill(0);
  const waves:Array<{k:number; start:number; u:number}> = [];
  for (let k = 0; firstWave+k*PERIOD < b.row.frames; k++) {
    const start = firstWave+k*PERIOD, u = (f-start)/SWEEP;
    if (f < start-2 || f > start+SWEEP+190) continue;
    waves.push({k, start, u});
    for (let r = 0; r < LAYERS; r++) {
      const pass = start+SWEEP*(r+.5)/LAYERS;
      const w = ramp(f, pass, 10)*(1-ramp(f, pass+142, 40));
      if (w > layerPulse[r]) layerPulse[r] = w;
    }
  }

  // Draw 28 luminous dual-tone strata bottom-to-top in painter order (strictly glow = 0 on facets).
  for (let r = 0; r < LAYERS; r++) {
    const z = .08+r*(ZTOP-.16)/(LAYERS-1);
    const appear = ramp(f, 2.4*r, 26);
    if (appear <= .002) continue;
    const p00 = proj(cam, [-XW, -YW, z]), p10 = proj(cam, [XW, -YW, z]);
    const p11 = proj(cam, [XW, YW, z]), p01 = proj(cam, [-XW, YW, z]);
    const pulse = layerPulse[r];
    g.poly([p00, p10, p11, p01], {
      fill:P.lightCyan,
      fill2:P.blue,
      line:P.cyan,
      st:.95,
      a:appear*(1-totalOn*.75),
      fillAlpha:mix(.14, .28, pulse*.45),
      main:r%4 === 0,
    });
    if (totalOn > .005) {
      g.poly([p00, p10, p11, p01], {
        fill:P.lightCyan,
        fill2:P.cyan,
        line:P.white,
        st:1.25,
        a:appear*totalOn,
        fillAlpha:.30,
        main:false,
      });
    }

    // Active sparse expert nodes (1 gold shared + 4 coral routed) riding inside each lit stratum.
    for (const {k, start} of waves) {
      const pass = start+SWEEP*(r+.5)/LAYERS;
      const a = ramp(f, pass, 8)*(1-ramp(f, pass+140, 40));
      if (a <= .005) continue;
      const sh = proj(cam, [mix(-XW+.14, XW-.14, 2/SLOTS), -YW*.34, z]);
      g.dot(sh[0], sh[1], 5.2, P.gold, a, true);
      g.dot(sh[0], sh[1], 2.0, P.white, a);
      for (const s of routedSlots(r, k)) {
        const uSlot = s/(SLOTS-1);
        const yOff = (hash(r*17+k*31, s)-.5)*YW*1.22;
        const pt = proj(cam, [mix(-XW+.12, XW-.12, uSlot), yOff, z]);
        g.dot(pt[0], pt[1], 4.8, P.coral, a, true);
        g.dot(pt[0], pt[1], 1.8, P.white, a);
      }
    }
  }

  // Rising golden 3D wavefront ring + single restrained focal accent dot (glow = 6) at front-right corner.
  for (const {u} of waves) {
    if (u <= 0 || u >= 1) continue;
    const z = mix(.05, ZTOP+.03, u);
    const env = clamp(u/.07)*clamp((1-u)/.07);
    const ring:Vec3[] = [
      [-XW-.07, -YW-.05, z], [XW+.07, -YW-.05, z],
      [XW+.07, YW+.05, z], [-XW-.07, YW+.05, z], [-XW-.07, -YW-.05, z],
    ];
    drawCurve3D(g, cam, ring, P.gold, {st:2.3, a:.92*env, main:true});
    const lead = proj(cam, [XW+.07, -YW-.05, z]);
    accentDot(g, lead[0], lead[1], 5.8, P.gold, env, 6);
  }
}

export function opening(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 0, 42);
  g.camera(mix(1, 1.015, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  // Top 0 → 1M horizontal context scale with slim luminous blue→lightCyan gradient bar.
  const ctxA = ramp(f, 20, 32), grow = ramp(f, at(b, 'ctx')-24, 68);
  const ry = 140, fillW = mix(40, RW, grow);
  g.rect([RX0, ry-5, RW, 10], P.axis, 1.1, .55*ctxA);
  gradBar(g, [RX0, ry-5, fillW, 10], P.blue, P.lightCyan, ctxA, {
    dir:'x', line:P.white, st:1, fillAlpha:.90, main:true,
  });
  for (const frac of [.25, .5, .75]) {
    const tx = RX0+RW*frac;
    g.line([tx, ry-8, tx, ry+8], P.axis, 1.1, .45*ctxA);
  }
  g.line([RX0, ry-11, RX0, ry+11], P.lightCyan, 1.8, ctxA);
  g.line([RX0+fillW, ry-11, RX0+fillW, ry+11], P.lightCyan, 1.8, ctxA);
  ink(g, '0', RX0-16, ry, 22, ctxA, P.gloss, 'right', 'number');
  ink(g, '1M', RX0+RW+16, ry, 24, grow, P.lightCyan, 'left', 'number');
  ink(g, '1M 上下文窗口', RX0+RW/2, ry-34, 24, grow, P.lightCyan);

  // Restored signature 3D 2.74T MoE monolith on the left stage.
  monolith3D(g, b);

  // Quiet vertical layer count annotation on the far left of the 3D monolith.
  ink(g, '68 Layers', 164, 474, 21, intro, P.gloss, 'right', 'number');
  ink(g, '68 层', 164, 506, 20, intro, P.axis, 'right');

  // Clean color-linked LaTeX parameter telemetry floating directly below the 3D monolith.
  const totA = on(b, 'total', 20), actOn = on(b, 'active', 32);
  tex(g, `${col(P.cyan, '2.74\\,\\text{T}')}`, RX0+136, 804, 42, {a:totA, write:on(b, 'total', 44)});
  ink(g, '总参数', RX0+136, 850, 21, totA, P.gloss);

  tex(g, `${col(P.gold, '66\\,\\text{B}')}`, RX0+406, 804, 42, {a:actOn, write:on(b, 'active', 44)});
  ink(g, '激活参数 (4+1)', RX0+406, 850, 21, actOn, P.gloss);

  tex(g, `${col(P.coral, '2.4\\%')}`, RX0+616, 804, 38, {a:actOn, write:on(b, 'active', 48)});
  ink(g, '激活率', RX0+616, 850, 21, actOn, P.gloss);

  // Right stage: Phase A floating minimal typography → Phase B minimalist physical balance scale.
  const cx = 1398;
  const phaseA = on(b, 'report', 28)*off(b, 'agents', 28);
  const scaleA = on(b, 'agents', 32);

  if (phaseA > .002) {
    ink(g, 'MiniMax-M4', cx, 326, 76, phaseA, P.white);
    ink(g, '开源权重', cx, 422, 26, on(b, 'open')*off(b, 'agents', 28), P.green);
    ink(g, '原生多模态', cx, 476, 26, on(b, 'multi')*off(b, 'agents', 28), P.lightCyan);
    ink(g, '混合专家架构', cx, 530, 26, on(b, 'moe')*off(b, 'agents', 28), P.cyan);
  }

  if (scaleA > .002) {
    const dual = on(b, 'dual', 32), push = on(b, 'push', 42), comp = on(b, 'compute', 42);
    const tilt = .085*(push-comp);
    const L = 248, py = 304;
    const lx = cx-L*Math.cos(tilt), ly = py+L*Math.sin(tilt);
    const rx = cx+L*Math.cos(tilt), ry = py-L*Math.sin(tilt);

    // Minimalist geometric balance scale directly on pure black.
    g.line([cx-70, py, cx+70, py], P.axis, 1, .35*scaleA, false, false, true);
    g.line([cx, py+24, cx, 560], P.axis, 2.2, scaleA, false, true);
    g.line([lx, ly, rx, ry], P.white, 2.8, scaleA, false, true);
    g.poly([[cx-18, py+26], [cx, py], [cx+18, py+26]], {
      fill:P.gold, fill2:P.orange, line:P.white, st:1.25, a:scaleA, fillAlpha:.90, main:true,
    });
    g.dot(cx, py, 4.5, P.white, scaleA);

    // Left pan: Frontier Intelligence (luminous cyan→green gradient platform).
    const lA = scaleA*mix(.35, 1, push);
    g.line([lx, ly, lx-90, ly+94], P.axis, 1.3, lA);
    g.line([lx, ly, lx+90, ly+94], P.axis, 1.3, lA);
    g.dot(lx, ly, 4.5, P.green, lA);
    gradBar(g, [lx-110, ly+94, 220, 12], P.cyan, P.green, lA, {line:P.white, st:1, fillAlpha:.90, main:true});
    ink(g, 'Frontier Intelligence', lx, ly+142, 23, lA*dual, P.green);
    ink(g, '开源智能边界', lx, ly+176, 20, lA*dual, P.gloss);

    // Right pan: Intelligence / Compute (luminous gold→orange gradient platform).
    const rA = scaleA*mix(.35, 1, comp);
    g.line([rx, ry, rx-90, ry+94], P.axis, 1.3, rA);
    g.line([rx, ry, rx+90, ry+94], P.axis, 1.3, rA);
    g.dot(rx, ry, 4.5, P.gold, rA);
    gradBar(g, [rx-110, ry+94, 220, 12], P.gold, P.orange, rA, {line:P.white, st:1, fillAlpha:.90, main:true});
    ink(g, 'Intelligence / Compute', rx, ry+142, 23, rA*dual, P.gold);
    ink(g, '单位算力智能收益', rx, ry+176, 20, rA*dual, P.gloss);

    // Three luminous gradient co-design foundation strata supporting the fulcrum pedestal.
    const cd = on(b, 'codesign')*scaleA;
    const strata:readonly [string, string, string, string][] = [
      ['model', '模型', P.blue, P.lightCyan],
      ['system', '系统', P.gold, P.orange],
      ['hardware', '硬件', P.coral, P.orange],
    ];
    strata.forEach(([cue, label, c1, c2], i) => {
      const sy = 568+i*60, lit = on(b, cue, 28);
      g.rect([cx-220, sy, 440, 48], P.axis, 1.2, cd*(1-lit), false, true);
      if (lit > .005) {
        gradBar(g, [cx-220, sy, 440, 48], c1, c2, lit*scaleA, {line:P.white, st:1.25, fillAlpha:.26, main:true});
        gradBar(g, [cx-220, sy, 12, 48], c1, c2, lit*scaleA, {dir:'y', line:P.white, st:0, fillAlpha:.92, main:false});
      }
      ink(g, label, cx, sy+24, 24, mix(.35, 1, lit)*cd, P.white);
    });
  }
}

// ── 1.2: long_horizon_agent_hbm_wall ────────────────────────────────────────
// Clean HBM vertical vessel on pure black: luminous blue→lightCyan Model Weights at the base,
// warm gold→orange→coral KV bricks stacking taller across Turn 1 → Turn 100+ until hitting HBM Capacity.
const VX0 = 750, VX1 = 1170, VTOP = 166, VBOT = 786, REQS = 8;
type KvBrick = {top:number; bottom:number; a:number; red:number; label:number};

function kvBricks(b:Clock):{bricks:KvBrick[]; alive:number; capY:number; wTop:number} {
  const f = b.frame;
  const capY = mix(194, 246, on(b, 'tight', 42));
  const wTop = mix(600, 466, on(b, 'weights', 42));
  const h = 22+34*ramp(f, at(b, 'kv'), 280)+22*ramp(f, at(b, 'starving'), 150);
  const bricks:KvBrick[] = [];
  let alive = 0;
  for (let j = 0; j < REQS; j++) {
    const bottom = wTop-6-j*(h+5), top = bottom-h, over = capY-top;
    const appear = ramp(f, at(b, 'traj')+10*j, 24);
    const a = appear*(1-clamp(over/(.6*h)));
    if (appear > .5 && over < .4*h) alive++;
    bricks.push({top, bottom, a, red:clamp(over/14), label:clamp((h-42)/10)*clamp((top+h/2-12-capY-12)/10)});
  }
  return {bricks, alive, capY, wTop};
}

export function hbmWall(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 0, 38), hbm = on(b, 'hbm');
  g.camera(mix(1, 1.015, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);
  const {bricks, alive, capY, wTop} = kvBricks(b);

  // Centered LaTeX capacity constraint floating cleanly at top on pure black.
  const eqA = on(b, 'weights', 20);
  tex(g, `${col(P.blue, 'W')} + N \\cdot ${col(P.coral, '\\text{KV}(L)')} \\le ${col(P.white, '\\text{HBM}')}`,
    960, 96, 38, {a:eqA, write:on(b, 'weights', 48)});

  // Left: Vertical turn trajectory (Turn 1 → Turn 100+) feeding luminous gradient KV bars.
  const TURNS:readonly [string, number][] = [
    ['Turn 1', 42], ['Turn 10', 92], ['Turn 30', 148], ['Turn 60', 214], ['Turn 100+', 286],
  ];
  const ladder = on(b, 'agents'), prog = lin(f, at(b, 'traj'), 450);
  g.line([300, 240, 300, 680], P.axis, 1.6, .65*ladder);
  if (prog > .005) {
    const pyCur = mix(240, 680, prog);
    g.line([300, 240, 300, pyCur], P.coral, 2.6, ladder, false, true);
    accentDot(g, 300, pyCur, 6.2, P.coral, ladder, 6);
  }
  TURNS.forEach(([label, barW], i) => {
    const y = 240+i*110, reached = ramp(prog*4, i-.15, .32);
    g.dot(300, y, 5.5, P.axis, ladder*(1-reached), false);
    g.dot(300, y, 6.0, P.coral, ladder*reached, true);
    crossInk(g, label, 276, y, 23, ladder, P.gloss, P.white, reached, 'right', 'number');
    const w = barW*reached;
    if (w > 1) {
      const c1 = i >= 3 ? P.orange : P.gold, c2 = i >= 3 ? P.coral : P.orange;
      gradBar(g, [324, y-13, w, 26], c1, c2, ladder*reached, {
        dir:'x', line:P.white, st:1.2, fillAlpha:.88, main:i === 4,
      });
    }
  });
  ink(g, 'KV 持续膨胀', 324, 740, 22, on(b, 'kv'), P.orange, 'left');

  // Crisp curved flow from trajectory into HBM vessel.
  const kvFlow = on(b, 'kv');
  if (kvFlow > .005) {
    const [p0, c1, c2, p1] = hCtl([622, 460], [VX0-12, 388]);
    g.bezier(p0, c1, c2, p1, P.orange, {st:2.2, a:.85*kvFlow, t:kvFlow, arrow:true});
    const path = hPath([622, 460], [VX0-16, 388], 26);
    for (let k = 0; k < 2; k++) mattePacket(g, path, cycle(f-at(b, 'kv'), 64, k/2), P.coral, kvFlow, 5.5);
  }

  // Center: Clean HBM vertical vessel (open top, crisp 2px white U-frame + graduation ticks).
  const mx = (VX0+VX1)/2;
  const tight = on(b, 'tight', 40), capA = intro*mix(.55, 1, hbm);
  if (tight > .005 && capY > VTOP+4) {
    gradBar(g, [VX0+3, VTOP+2, VX1-VX0-6, capY-VTOP-2], P.coral, P.bg, tight, {
      dir:'y', line:P.coral, st:0, fillAlpha:.22, main:false,
    });
  }
  g.path([[VX0, VTOP], [VX0, VBOT], [VX1, VBOT], [VX1, VTOP]], P.white, 2, .9*intro, true);
  for (let t = 1; t <= 5; t++) {
    const ty = mix(VBOT, VTOP, t/6);
    g.line([VX0, ty, VX0+10, ty], P.axis, 1.2, .5*intro);
  }

  // Dashed HBM Capacity ceiling line descending cleanly on 'tight'.
  g.line([VX0-24, capY, VX1+24, capY], P.white, 2.6, capA*(1-tight), false, true, true);
  g.line([VX0-24, capY, VX1+24, capY], P.coral, 2.6, capA*tight, false, true, true);
  crossInk(g, 'HBM Capacity', VX1+34, capY-14, 24, capA, P.white, P.coral, tight, 'left');
  ink(g, '单卡显存容量墙', VX1+34, capY+20, 21, capA, P.gloss, 'left');

  // Base: Luminous blue→lightCyan vertical gradient Model Weights block.
  gradBar(g, [VX0+6, wTop, VX1-VX0-12, VBOT-6-wTop], P.lightCyan, P.blue, intro, {
    dir:'y', line:P.white, st:1.3, fillAlpha:.86, main:true,
  });
  ink(g, 'Model Weights', mx, (wTop+VBOT)/2-18, 26, intro, P.white);
  ink(g, '模型权重常驻显存', mx, (wTop+VBOT)/2+20, 22, .92*intro, P.white);

  // Stacked KV bricks cross-fading smoothly from gold→orange to orange→coral under ceiling pressure.
  bricks.forEach(({top, bottom, a, red, label}, j) => {
    if (a <= .005 || bottom <= top+1) return;
    const box:[number, number, number, number] = [VX0+18, top, VX1-VX0-36, bottom-top];
    crossGradBar(g, box, [P.gold, P.orange], [P.orange, P.coral], red, a, {
      dir:'x', line:P.white, st:1.25, fillAlpha:.88, main:true,
    });
    ink(g, 'Req '+(j+1), mx, (top+bottom)/2, 20, a*label, P.white, 'center', 'number');
  });

  // Right: Phase A heterogeneous pool chips → Phase B live concurrency readout + 2 minimal callouts.
  const pool = on(b, 'pools')*off(b, 'concurrent', 28);
  if (pool > .005) {
    ink(g, '异构算力池', 1500, 356, 25, pool, P.white);
    [.46, .64, .34, .54].forEach((frac, i) => {
      const x = 1308+i*104;
      g.rect([x, 404, 72, 160], P.axis, 1.4, pool, false);
      gradBar(g, [x+3, 561-154*frac, 66, 154*frac], P.lightCyan, P.blue, pool, {
        dir:'y', line:P.white, st:1, fillAlpha:.84, main:false,
      });
    });
    ink(g, 'HBM 显存紧张', 1500, 606, 22, pool, P.gloss);
  }

  const conc = on(b, 'concurrent');
  if (conc > .005) {
    ink(g, '并发请求数', 1500, 348, 25, conc, P.gloss);
    const low = clamp((4-alive)/2);
    crossInk(g, String(alive), 1500, 444, 100, conc, P.gold, P.coral, low, 'center', 'number');
    if (low > .05) {
      surround(g, [1438, 386, 124, 114], P.coral, conc*low, 1.5);
    }
    for (let j = 0; j < REQS; j++) {
      const live = clamp(bricks[j].a), x = 1346+j*44;
      g.dot(x, 532, 10, P.coral, conc*live, true);
      g.dot(x, 532, 4, P.axis, conc*(1-live));
    }
    // Two ultra-clean floating callouts directly on black (zero glass boxes!).
    const sA = on(b, 'serving'), rA = on(b, 'rollouts');
    if (sA > .005) {
      g.line([1312, 600, 1312, 646], P.coral, 2.6, sA, true);
      ink(g, '线上吞吐受限', 1336, 623, 23, sA, P.white, 'left');
    }
    if (rA > .005) {
      g.line([1312, 686, 1312, 732], P.coral, 2.6, rA, true);
      ink(g, 'RL 采样变慢', 1336, 709, 23, rA, P.white, 'left');
    }
  }
}
