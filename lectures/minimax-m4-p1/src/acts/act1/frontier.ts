// Act 1.1–1.2 · Pure 3B1B Matte: 68-layer sparse MoE stack + balance scale, and HBM vertical vessel.
import {
  Clock, Stage, P, at, clamp, col, crossBar, crossInk, cycle, hash, hCtl, hPath, ink, lin,
  matteBar, mattePacket, mix, off, on, ramp, surround, tex,
} from './kit';

// ── 1.1: m4_compute_constraints_opening ─────────────────────────────────────
// Crisp matte 68-layer vertical MoE stack (2.74T Total) where a golden token pulse lights
// 1 shared + 4 routed expert cells (66B Active), beside a 0 → 1M scale and minimalist balance scale.
const LAYERS = 68, SLOTS = 32, SWEEP = 118, PERIOD = 236;
const TX = 200, TW = 680, TY = 216, TH = 544;
const ROW_STEP = TH/LAYERS; // 8px per layer (5.5px strip + 2.5px pure black gap)
const CELL_W = TW/SLOTS;

function routedSlots(layer:number, wave:number):number[] {
  const picks:number[] = [];
  for (let n = 0; picks.length < 4 && n < 48; n++) {
    const s = 2+Math.trunc(hash(layer*13+wave*131, n)*(SLOTS-2));
    if (!picks.includes(s)) picks.push(s);
  }
  return picks;
}

export function opening(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 0, 42);
  g.camera(mix(1, 1.015, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  // Top 0 → 1M horizontal context scale floating cleanly above the 68-layer stack.
  const ctxA = ramp(f, 20, 32), grow = ramp(f, at(b, 'ctx')-24, 68);
  const ry = 148, xEnd = mix(TX+44, TX+TW, grow);
  g.line([TX, ry, TX+TW, ry], P.axis, 1.4, .55*ctxA);
  for (const frac of [.25, .5, .75]) {
    const tx = TX+TW*frac;
    g.line([tx, ry-5, tx, ry+5], P.axis, 1.2, .5*ctxA);
  }
  g.line([TX, ry, xEnd, ry], P.lightCyan, 2.8, ctxA, false, true);
  g.line([TX, ry-9, TX, ry+9], P.lightCyan, 1.8, ctxA);
  g.line([xEnd, ry-9, xEnd, ry+9], P.lightCyan, 1.8, ctxA);
  ink(g, '0', TX-16, ry, 22, ctxA, P.gloss, 'right', 'number');
  ink(g, '1M', TX+TW+16, ry, 24, grow, P.lightCyan, 'left', 'number');
  ink(g, '1M 上下文窗口', TX+TW/2, ry-32, 24, grow, P.lightCyan);

  // Subtle 68-layer outer hairline boundary (structural silhouette, zero glass fill).
  const totalOn = on(b, 'total', 36)*(1-on(b, 'active', 36));
  const actOn = on(b, 'active', 32);
  g.rect([TX, TY, TW, TH], P.axis, 1.2, .65*intro*(1-totalOn), true);
  if (totalOn > .005) g.rect([TX, TY, TW, TH], P.cyan, 1.8, intro*totalOn, true);

  // Active token sweep waves ascending cleanly from layer 0 (bottom) to layer 67 (top).
  const firstWave = at(b, 'active');
  const waves:Array<{k:number; start:number; u:number}> = [];
  for (let k = 0; firstWave+k*PERIOD < b.row.frames; k++) {
    const start = firstWave+k*PERIOD, u = (f-start)/SWEEP;
    if (f < start-2 || f > start+SWEEP+180) continue;
    waves.push({k, start, u});
  }

  // Draw 68 matte horizontal layers (bottom-to-top) directly on pure black.
  for (let r = 0; r < LAYERS; r++) {
    const appear = ramp(f, r*.65, 22);
    if (appear <= .002) continue;
    const y = TY+TH-(r+1)*ROW_STEP+1.2;
    const h = 5.4;
    // Quiet matte blue/cyan base strip (breathes brighter when 'total' 2.74T is announced).
    const baseFill = mix(.16, .48, totalOn);
    g.poly([[TX+1, y], [TX+TW-1, y], [TX+TW-1, y+h], [TX+1, y+h]], {
      fill:P.blue, a:appear*(1-totalOn), fillAlpha:baseFill, main:r === 0 || r === LAYERS-1,
    });
    if (totalOn > .005) {
      g.poly([[TX+1, y], [TX+TW-1, y], [TX+TW-1, y+h], [TX+1, y+h]], {
        fill:P.cyan, a:appear*totalOn, fillAlpha:.62, main:false,
      });
    }

    // Golden token pulse lighting exactly 1 shared (gold) + 4 routed (coral) matte cells.
    for (const {k, start} of waves) {
      const pass = start+SWEEP*(r+.5)/LAYERS;
      const cellA = ramp(f, pass, 7)*(1-ramp(f, pass+135, 38));
      if (cellA <= .005) continue;
      // 1 shared expert cell at slot 0 (solid matte gold).
      g.poly([[TX+2, y], [TX+CELL_W-1, y], [TX+CELL_W-1, y+h], [TX+2, y+h]], {
        fill:P.gold, a:cellA, fillAlpha:.95, main:false,
      });
      // 4 routed expert cells (solid matte coral).
      for (const s of routedSlots(r, k)) {
        const sx = TX+s*CELL_W+1;
        g.poly([[sx, y], [sx+CELL_W-2, y], [sx+CELL_W-2, y+h], [sx, y+h]], {
          fill:P.coral, a:cellA, fillAlpha:.92, main:false,
        });
      }
    }
  }

  // Crisp matte horizontal golden wavefront line + leading dot rising through the 68 layers.
  for (const {u} of waves) {
    if (u <= 0 || u >= 1) continue;
    const y = mix(TY+TH, TY, u);
    const env = clamp(u/.06)*clamp((1-u)/.06);
    g.line([TX-12, y, TX+TW+12, y], P.gold, 2, .9*env, false, false);
    g.dot(TX-12, y, 4.5, P.gold, env);
    g.dot(TX+TW+12, y, 4.5, P.gold, env);
  }

  // Quiet vertical layer count annotation on the far left of the stack.
  ink(g, '68 Layers', TX-24, TY+TH/2-14, 21, intro, P.gloss, 'right', 'number');
  ink(g, '68 层', TX-24, TY+TH/2+18, 20, intro, P.axis, 'right');

  // Clean color-linked LaTeX parameter telemetry floating directly below the 68-layer stack.
  const totA = on(b, 'total', 20);
  tex(g, `${col(P.cyan, '2.74\\,\\text{T}')}`, TX+140, 804, 42, {a:totA, write:on(b, 'total', 44)});
  ink(g, '总参数', TX+140, 850, 21, totA, P.gloss);

  tex(g, `${col(P.gold, '66\\,\\text{B}')}`, TX+410, 804, 42, {a:actOn, write:on(b, 'active', 44)});
  ink(g, '激活参数 (4+1)', TX+410, 850, 21, actOn, P.gloss);

  tex(g, `${col(P.coral, '2.4\\%')}`, TX+615, 804, 38, {a:actOn, write:on(b, 'active', 48)});
  ink(g, '激活率', TX+615, 850, 21, actOn, P.gloss);

  // Right stage: Phase A floating minimal typography → Phase B minimalist physical balance scale.
  const cx = 1390;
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
      fill:P.gold, line:P.white, st:1.25, a:scaleA, fillAlpha:.88, main:true,
    });
    g.dot(cx, py, 4.5, P.white, scaleA);

    // Left pan: Frontier Intelligence (matte green platform + crisp suspension lines).
    const lA = scaleA*mix(.35, 1, push);
    g.line([lx, ly, lx-90, ly+94], P.axis, 1.3, lA);
    g.line([lx, ly, lx+90, ly+94], P.axis, 1.3, lA);
    g.dot(lx, ly, 4.5, P.green, lA);
    matteBar(g, [lx-110, ly+94, 220, 12], P.green, lA, {line:P.white, st:1, fillAlpha:.9, main:true});
    ink(g, 'Frontier Intelligence', lx, ly+142, 23, lA*dual, P.green);
    ink(g, '开源智能边界', lx, ly+176, 20, lA*dual, P.gloss);

    // Right pan: Intelligence / Compute (matte gold platform + crisp suspension lines).
    const rA = scaleA*mix(.35, 1, comp);
    g.line([rx, ry, rx-90, ry+94], P.axis, 1.3, rA);
    g.line([rx, ry, rx+90, ry+94], P.axis, 1.3, rA);
    g.dot(rx, ry, 4.5, P.gold, rA);
    matteBar(g, [rx-110, ry+94, 220, 12], P.gold, rA, {line:P.white, st:1, fillAlpha:.9, main:true});
    ink(g, 'Intelligence / Compute', rx, ry+142, 23, rA*dual, P.gold);
    ink(g, '单位算力智能收益', rx, ry+176, 20, rA*dual, P.gloss);

    // Three flat matte co-design foundation strata supporting the fulcrum pedestal.
    const cd = on(b, 'codesign')*scaleA;
    const strata:readonly [string, string, string][] = [
      ['model', '模型', P.cyan],
      ['system', '系统', P.gold],
      ['hardware', '硬件', P.coral],
    ];
    strata.forEach(([cue, label, c], i) => {
      const sy = 568+i*60, lit = on(b, cue, 28);
      g.rect([cx-220, sy, 440, 48], P.axis, 1.2, cd*(1-lit), false, true);
      if (lit > .005) {
        matteBar(g, [cx-220, sy, 440, 48], c, lit*scaleA, {line:P.white, st:1.25, fillAlpha:.28, main:true});
        matteBar(g, [cx-220, sy, 10, 48], c, lit*scaleA, {line:P.white, st:0, fillAlpha:.92, main:false});
      }
      ink(g, label, cx, sy+24, 24, mix(.35, 1, lit)*cd, P.white);
    });
  }
}

// ── 1.2: long_horizon_agent_hbm_wall ────────────────────────────────────────
// Single clean matte HBM vertical vessel on pure black: blue Model Weights at the base,
// lively coral KV bricks stacking taller across Turn 1 → Turn 100+ until slamming into HBM Capacity.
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

  // Left: Minimalist vertical turn trajectory (Turn 1 → Turn 100+) feeding coral KV bricks.
  const TURNS:readonly [string, number][] = [
    ['Turn 1', 42], ['Turn 10', 92], ['Turn 30', 148], ['Turn 60', 214], ['Turn 100+', 286],
  ];
  const ladder = on(b, 'agents'), prog = lin(f, at(b, 'traj'), 450);
  g.line([300, 240, 300, 680], P.axis, 1.6, .65*ladder);
  if (prog > .005) g.line([300, 240, 300, mix(240, 680, prog)], P.coral, 2.6, ladder, false, true);
  TURNS.forEach(([label, barW], i) => {
    const y = 240+i*110, reached = ramp(prog*4, i-.15, .32);
    g.dot(300, y, 6, P.axis, ladder*(1-reached), false);
    g.dot(300, y, 6.5, P.coral, ladder*reached, true);
    crossInk(g, label, 276, y, 23, ladder, P.gloss, P.white, reached, 'right', 'number');
    const w = barW*reached;
    if (w > 1) {
      matteBar(g, [324, y-13, w, 26], i >= 3 ? P.coral : P.orange, ladder*reached, {
        line:P.white, st:1.2, fillAlpha:.86, main:i === 4,
      });
    }
  });
  ink(g, 'KV 持续膨胀', 324, 740, 22, on(b, 'kv'), P.orange, 'left');

  // Crisp matte curved flow from trajectory into HBM vessel.
  const kvFlow = on(b, 'kv');
  if (kvFlow > .005) {
    const [p0, c1, c2, p1] = hCtl([622, 460], [VX0-12, 388]);
    g.bezier(p0, c1, c2, p1, P.orange, {st:2.2, a:.85*kvFlow, t:kvFlow, arrow:true});
    const path = hPath([622, 460], [VX0-16, 388], 26);
    for (let k = 0; k < 2; k++) mattePacket(g, path, cycle(f-at(b, 'kv'), 64, k/2), P.coral, kvFlow, 5.5);
  }

  // Center: Single clean matte HBM vertical vessel (open top, crisp 1.8px white U-frame + graduation ticks).
  const mx = (VX0+VX1)/2;
  g.path([[VX0, VTOP], [VX0, VBOT], [VX1, VBOT], [VX1, VTOP]], P.white, 2, .9*intro, true);
  for (let t = 1; t <= 5; t++) {
    const ty = mix(VBOT, VTOP, t/6);
    g.line([VX0, ty, VX0+10, ty], P.axis, 1.2, .5*intro);
  }

  // Dashed HBM Capacity ceiling line descending cleanly on 'tight'.
  const tight = on(b, 'tight', 40), capA = intro*mix(.55, 1, hbm);
  g.line([VX0-24, capY, VX1+24, capY], P.white, 2.6, capA*(1-tight), false, true, true);
  g.line([VX0-24, capY, VX1+24, capY], P.coral, 2.6, capA*tight, false, true, true);
  crossInk(g, 'HBM Capacity', VX1+34, capY-14, 24, capA, P.white, P.coral, tight, 'left');
  ink(g, '单卡显存容量墙', VX1+34, capY+20, 21, capA, P.gloss, 'left');

  // Base: Solid matte blue Model Weights block.
  matteBar(g, [VX0+6, wTop, VX1-VX0-12, VBOT-6-wTop], P.blue, intro, {
    line:P.white, st:1.25, fillAlpha:.86, main:true,
  });
  ink(g, 'Model Weights', mx, (wTop+VBOT)/2-18, 26, intro, P.white);
  ink(g, '模型权重常驻显存', mx, (wTop+VBOT)/2+20, 22, .9*intro, P.white);

  // Lively stacked coral/orange matte KV bricks with crisp white 1.25px borders.
  bricks.forEach(({top, bottom, a, red, label}, j) => {
    if (a <= .005 || bottom <= top+1) return;
    const box:[number, number, number, number] = [VX0+18, top, VX1-VX0-36, bottom-top];
    crossBar(g, box, P.orange, P.coral, red, a, {line:P.white, st:1.25, fillAlpha:.88, main:true});
    ink(g, 'Req '+(j+1), mx, (top+bottom)/2, 20, a*label, P.white, 'center', 'number');
  });

  // Right: Phase A tight heterogeneous pool outlines → Phase B live concurrency readout + 2 minimal callouts.
  const pool = on(b, 'pools')*off(b, 'concurrent', 28);
  if (pool > .005) {
    ink(g, '异构算力池', 1500, 356, 25, pool, P.white);
    [.46, .64, .34, .54].forEach((frac, i) => {
      const x = 1308+i*104;
      g.rect([x, 404, 72, 160], P.axis, 1.4, pool, false);
      matteBar(g, [x+3, 561-154*frac, 66, 154*frac], P.blue, pool, {line:P.white, st:1, fillAlpha:.82, main:false});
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
