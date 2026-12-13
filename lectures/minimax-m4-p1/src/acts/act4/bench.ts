// Act 4.10–4.12: Museum-Print Fig 6 Paper Slice (#2), Four Co-Design Knobs, and Enriched 3D Kernel → Cluster Bridge.
import {makeCam3D, type Vec3} from '../../cinema3d';
import {PAPER_INK} from '../../paper-texture';
import {
  Clock, Stage, P, at, clamp, dial, dimTo, ease, grad, ink, lin, mix, off, on, ramp, surround, tex, texW,
  vB, vDh, vG, type XY,
} from './kit';

// ── 4.10 (Warm Archival .paper() Card #2 — 300gsm Cotton Rag Monograph Print) ──
const METHODS = [
  {name:'QSA', color:P.axis, color2:P.gloss, cue:'qsa'},
  {name:'GLM DSA', color:P.blue, color2:P.lightCyan, cue:'glm'},
  {name:'V4-Pro CSA', color:P.purple, color2:P.magenta, cue:'deepseek'},
  {name:'MSA', color:P.green, color2:P.cyan, cue:'relative'},
  {name:'MSA2', color:P.coral, color2:P.orange, cue:'msa2'},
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
  // Museum-print 300gsm warm cotton rag sheet with generous >= 60px internal margins.
  g.paper([110, 114, 1700, 754], a);
  ink(g, 'Figure 6: Sparse Kernel Throughput', 180, 162, 32, a, PAPER_INK.carbon, 'left', 'anchor', 700);
  ink(g, 'Relative Kernel TFLOP/s (MSA = 1×)', 1740, 162, 22, on(b, 'measuring', 30)*a, PAPER_INK.sepia, 'right');
  g.booktabsRule(180, 1740, 192, PAPER_INK.faintRule, {a:a*.85, t:clamp(f/24), double:true});

  // Clean archival legend swatches with subtle vertical gradient.
  METHODS.forEach(({name, color, color2, cue}, i) => {
    const x = 290+286*i, la = on(b, i === 3 ? 'relative' : cue, 28)*a;
    grad(g, [x, 214, 26, 18], color, color2, la, {dir:'y', line:PAPER_INK.carbon, st:.8, main:false});
    ink(g, name, x+38, 223, 22, la, PAPER_INK.carbon, 'left');
  });

  const BASE = 742, S = 56, X0 = 236, X1 = 1736;
  const axis = on(b, 'measuring', 30)*a;
  for (const n of [0, 2, 4, 6, 8]) {
    const y = BASE-n*S;
    g.line([X0, y, X1, y], n === 0 ? PAPER_INK.carbon : PAPER_INK.faintRule, n === 0 ? 1.8 : .9, (n === 0 ? .95 : .24)*axis, false, n === 0);
    ink(g, String(n)+'×', X0-14, y, 20, axis, PAPER_INK.carbon, 'right', 'number');
  }
  g.line([X0, BASE-S, X1, BASE-S], PAPER_INK.emerald, 1.5, .78*on(b, 'relative', 30), false, false, true);

  // Spotlight dimming on FP8 Decode when 8.00× arrives (earlier groups stay readable at 0.56).
  const decodeSpot = on(b, 'f800', 36);
  const bx = 286+362*3+60*4;
  g.watercolor([bx-12, BASE-8*S-38, 72, 30], PAPER_INK.goldWash, {a:decodeSpot*.95, t:decodeSpot, style:'wash', seed:4101});
  g.watercolor([286+362*3+76, 792, 138, 9], PAPER_INK.vermilionWash, {a:decodeSpot*.9, t:decodeSpot, style:'underline', seed:4102});

  LOADS.forEach(({name, cue, v}, gi) => {
    const x0 = 286+362*gi;
    const ga = gi === 3 ? 1 : mix(1, .56, decodeSpot);
    ink(g, name, x0+145, 778, 22, axis*ga, PAPER_INK.carbon);
    v.forEach((val, i) => {
      const grow = ramp(f, at(b, i === 4 ? cue : i === 3 ? 'relative' : METHODS[i].cue)+(i < 4 ? 8*gi : 0), 46);
      const h = val*S*grow, x = x0+60*i;
      if (h > .5) {
        grad(g, [x, BASE-h, 48, h], METHODS[i].color, METHODS[i].color2, grow*ga*.94, {dir:'y', line:PAPER_INK.carbon, st:.9});
      }
      if (i === 4) {
        // Place 1.54× cleanly below the 2× gridline (y=630) and above the bar top (y=656).
        const ly = gi === 1 ? BASE-val*S-14 : BASE-val*S-22;
        ink(g, val.toFixed(2)+'×', x+24, ly, 24, on(b, cue, 28)*ga, PAPER_INK.carbon, 'center', 'number', 700);
      } else if (gi === 3 && i < 3) {
        const lc = i === 2 ? 'f630' : i === 1 ? 'f388' : 'beating';
        // Place 0.70× cleanly in the gap between the 1× line (y=686) and bar top (y=703).
        const ly = i === 0 ? BASE-val*S-7 : BASE-val*S-18;
        ink(g, val.toFixed(2)+'×', x+24, ly, 20, on(b, lc, 28), PAPER_INK.carbon, 'center', 'number');
      }
    });
  });

  // Razor-thin archival carbon frame around the 8.00× decode winner (zero glow!).
  surround(g, [bx-6, BASE-8*S-6, 60, 8*S+6], PAPER_INK.carbon, decodeSpot, 2);
  ink(g, 'MiniMax-M4 §3.1 (Fig 6, Eq 14–17)', 1740, 842, 18, a*.82, PAPER_INK.sepia, 'right', 'source');
}

// ── 4.11: Four Interlocking Knobs Derived Backward from Hardware Boundaries ─
const DX = [330, 750, 1170, 1590], DY = 232, DR = 78;
export function fourKnobs(g:Stage, b:Clock) {
  const f = b.frame, a = clamp(f/18);
  const knobs = [
    {cue:'g', next:'head', color:P.gold, color2:P.orange},
    {cue:'head', next:'shared', color:P.green, color2:P.cyan},
    {cue:'shared', next:'block', color:P.blue, color2:P.lightCyan},
    {cue:'block', next:'none', color:P.purple, color2:P.magenta},
  ] as const;
  const allOn = on(b, 'none', 36);

  // Spotlight dimming per knob as each is explained (focal tipGlow = 5 ONLY on active knob), then all 4 harmonize.
  knobs.forEach(({cue, next, color}, i) => {
    const t = ramp(f, at(b, cue), 68);
    const active = on(b, cue, 28)*(1-on(b, next, 28));
    const lit = clamp(active+allOn);
    const kA = a*dimTo(lit, .30);
    dial(g, DX[i], DY, DR, t, color, kA, lit, 5*active);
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

  // Concise gains floating directly beneath each dial (zero boxes, zero middot clutter!).
  const sub = (i:number, y:number, s:string, cue:string, color:string = P.white, latex?:string) => {
    const al = on(b, cue, 28)*dimTo(clamp(on(b, knobs[i].cue, 24)*(1-on(b, knobs[i].next, 24))+allOn), .42);
    if (!latex) { ink(g, s, DX[i], y, 22, al, color); return; }
    const tw = texW(latex, 26), gw = s.length*11, x0 = DX[i]-(tw+14+gw)/2;
    tex(g, latex, x0, y, 26, {a:al, align:'left', color:P.gold});
    ink(g, s, x0+tw+14, y, 22, al, color, 'left');
  };
  sub(0, 366, 'KV Reuse', 'g');
  sub(0, 404, 'Full MMA Tiles', 'g', P.gloss);
  sub(1, 366, 'SFU Balance', 'head');
  sub(1, 404, 'Backward SRAM', 'head', P.gloss);
  sub(2, 366, 'Fewer Reads', 'shared', P.white, '8\\times');
  sub(2, 404, 'Atomics', 'atomics', P.gloss, '57.1\\%');
  sub(3, 366, 'Finer Blocks', 'block', P.white, '8\\times');
  sub(3, 404, '4 KiB SSD Page', 'kib4', P.gloss);
  sub(3, 442, '32-bit TopK', 'topk', P.gloss);

  // Clean horizontal hardware-boundary axis (zero gradient cards!) + upward causal Bezier arrows.
  const hw = on(b, 'none', 36), AX_Y = 668;
  g.line([200, AX_Y, 1720, AX_Y], P.axis, 1.5, .7*hw, false, true);
  const segs = [
    {name:'Registers', cue:'registers', x:330, to:1},
    {name:'Memory', cue:'memory', x:750, to:0},
    {name:'Atomics', cue:'atomics2', x:1170, to:2},
    {name:'SSD Pages', cue:'storage', x:1590, to:3},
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

  // Bottom 4-segment luminous gradient Roofline efficiency bar climbing notch by notch to Peak 8.00×.
  const BX = 240, BW = 1440, BY = 772, BH = 26;
  ink(g, 'Roofline Efficiency', BX, BY-22, 20, a, P.gloss, 'left');
  g.rect([BX, BY, BW, BH], P.axis, 1.4, a, true);
  knobs.forEach(({cue, color, color2}, i) => {
    const gSeg = ramp(f, at(b, cue), 58);
    if (gSeg > .005) {
      grad(g, [BX+BW*i/4+1, BY+1, (BW/4-2)*gSeg, BH-2], color, color2, a, {line:P.white, st:1, main:false});
    }
  });
  ink(g, 'Hardware-First Co-Design', 960, 846, 24, on(b, 'derived', 30), P.gold);
}

// ── 4.12: Organic Zoom-Out from One Matte Chip Tile into Accelerator Lattice (ZERO "Act 5" text!) ──
const HOT = {
  vit:(i:number, j:number) => i >= -10 && i <= -7 && j >= 2 && j <= 5,
  moe:(i:number, j:number) => i >= 5 && i <= 8 && j >= -6 && j <= -3,
};
const FAIL = [[3, 5], [-4, -5], [10, 3]] as const;
const segHitsBox = (x1:number, y1:number, x2:number, y2:number, bx0:number, by0:number, bx1:number, by1:number) => {
  const dx = x2-x1, dy = y2-y1;
  let t0 = 0, t1 = 1;
  const p = [-dx, dx, -dy, dy], q = [x1-bx0, bx1-x1, y1-by0, by1-y1];
  for (let k = 0; k < 4; k++) {
    if (p[k] === 0) { if (q[k] < 0) return false; }
    else {
      const r = q[k]/p[k];
      if (p[k] < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
      else { if (r < t0) return false; if (r < t1) t1 = r; }
    }
  }
  return t0 <= t1;
};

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
  const corners = ([[-.18, -.18], [.18, -.18], [.18, .18], [-.18, .18]] as const).map(([x, y]) => P2([x, y, .001]));
  const pts = corners.map(([x, y]) => [x, y] as XY);
  const sz = Math.hypot(pts[1][0]-pts[0][0], pts[1][1]-pts[0][1]);
  const inside = clamp((sz-150)/80)*clamp(f/14);
  const tagA = clamp((110-sz)/40), tagY = oy-sz/2-30;
  const bar = on(b, 'barriers', 40)*(1-heal);
  const q3 = P2([-6.3, -1.5, .9]), barX = q3[0]+10, barY = q3[1]-34;
  // Exact segment-vs-box label masks so NO 3D lattice link EVER slices through a label!
  const masks:[number, number, number, number, number][] = [
    [ox-124, ox+124, oy-72, oy+68, clamp(inside*8)],
    [ox-108, ox+108, tagY-26, tagY+26, clamp(tagA*8)],
    [barX-14, barX+210, barY-26, barY+26, clamp(bar*8)],
    [200, 380, 268, 320, clamp(vit*8)],
    [1495, 1705, 260, 312, clamp(failA*(1-fixed)*8)],
    [1545, 1755, 670, 722, clamp(moe*8)],
    [450, 670, 784, 836, clamp(cp*8)],
  ];
  const maskedPt = (x:number, y:number) => masks.reduce((m, [x0, x1, y0, y1, al]) => x > x0 && x < x1 && y > y0 && y < y1 ? Math.max(m, al) : m, 0);
  const maskedSeg = (x1:number, y1:number, x2:number, y2:number) =>
    masks.reduce((m, [x0, x1b, y0, y1b, al]) => al > m && segHitsBox(x1, y1, x2, y2, x0, y0, x1b, y1b) ? al : m, 0);

  // Grid links (smooth dual-layer alpha cross-fade on CP stall links — zero threshold ternaries, zero glow!).
  for (let i = -12; i <= 12; i++) for (let j = -8; j <= 8; j++) {
    const [x, y, d] = node(i, j);
    if (d < 0) continue;
    for (const [di, dj] of [[1, 0], [0, 1]] as const) {
      if (i+di > 12 || j+dj > 8) continue;
      const [x2, y2, d2] = node(i+di, j+dj);
      if (d2 < 0) continue;
      const v = Math.min(vis(x, y), vis(x2, y2))*(1-maskedSeg(x, y, x2, y2));
      if (v <= .005) continue;
      const stall = dj === 0 && j === -5 && i >= -4 && i < 6;
      if (stall) {
        g.line([x, y, x2, y2], P.blue, 1, v*.20*(1-cp));
        g.line([x, y, x2, y2], P.magenta, 2.6, v*cp, false, false, true);
      } else {
        g.line([x, y, x2, y2], P.blue, 1, v*.20);
      }
    }
  }

  // Accelerator nodes (clean matte dots, zero glow).
  for (let i = -12; i <= 12; i++) for (let j = -8; j <= 8; j++) {
    if (i === 0 && j === 0) continue;
    const [x, y, d] = node(i, j);
    if (d < 0) continue;
    const v = vis(x, y)*(1-maskedPt(x, y));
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

  // Hero 3D MSA2 kernel tile at origin: subtle extruded silicon base + luminous cyan→green top facet!
  const baseCorners = ([[-.18, -.18], [.18, -.18], [.18, .18], [-.18, .18]] as const).map(([x, y]) => P2([x, y, -.045]));
  const bPts = baseCorners.map(([x, y]) => [x, y] as XY);
  if (inside > .02) {
    g.poly([bPts[0], bPts[1], pts[1], pts[0]], {fill:P.blue, fill2:P.cyan, line:P.lightCyan, st:1.1, a:inside, fillAlpha:.75});
    g.poly([bPts[1], bPts[2], pts[2], pts[1]], {fill:P.blue, fill2:P.cyan, line:P.lightCyan, st:1.1, a:inside, fillAlpha:.55});
  }
  g.poly(pts, {fill:P.cyan, fill2:P.green, line:P.white, st:1.8, a:1, fillAlpha:.92});
  if (tagA > .02) g.dot(ox, oy, 7, P.cyan, tagA, true, 6);
  ink(g, 'MSA2 Kernel', ox, oy-34, 34, inside, P.bg, 'center', 'anchor', 700);
  tex(g, '8.00\\times', ox, oy+26, 48, {a:inside, color:P.bg});
  ink(g, 'MSA2 (8.00×)', ox, tagY, 22, tagA, P.gold);

  // Floating concept text at top (causal cluster transition — ZERO "Act 5" or chapter announcement!).
  const topA = on(b, 'thousands', 40)*off(b, 'scheduling', 36);
  ink(g, '2.74T Multimodal MoE', 960, 88, 34, topA, P.white);
  ink(g, '1M-Context Training', 960, 134, 22, topA, P.gloss);

  const resA = on(b, 'scheduling', 36);
  ink(g, 'Distributed Training', 960, 102, 36, resA, P.white);

  // Crisp margin callouts with thin leader hairlines (zero glow).
  const callout = (s:string, lx:number, ly:number, sx:number, sy:number, p:Vec3, al:number, color:string) => {
    if (al <= .005) return;
    const [tx, ty] = P2(p);
    ink(g, s, lx, ly, 24, al, color);
    g.line([sx, sy, tx, ty], color, 1.4, .8*al);
    g.dot(sx, sy, 3, color, al);
    g.dot(tx, ty, 4.5, color, al);
  };
  callout('ViT Skew', 290, 294, 290, 316, [-4.25, 1.75, 0], vit, P.orange);
  callout('Node Failures', 1600, 286, 1440, 296, [5, 1.5, 0], failA*(1-fixed), P.coral);
  callout('MoE Hotspots', 1650, 696, 1500, 684, [3.25, -2.25, 0], moe, P.coral);
  callout('CP Comm Stalls', 560, 810, 560, 790, [-1.5, -2.5, 0], cp, P.magenta);

  // Luminous gold→orange 3D Global Synchronization Barrier plane cutting cleanly across the lattice.
  if (bar > .005) {
    const q = ([[-6.3, -1.5, 0], [6.3, -1.5, 0], [6.3, -1.5, .9], [-6.3, -1.5, .9]] as const)
      .map(p => { const [x, y] = P2(p as Vec3); return [x, y] as XY; });
    g.poly(q, {fill:P.gold, fill2:P.orange, line:P.gold, st:1.8, a:bar, fillAlpha:.16});
    ink(g, 'Global Barrier', barX, barY, 24, bar, P.gold, 'left');
  }

  // Bottom cluster stability anchors floating cleanly on black.
  ink(g, 'Scheduling', 400, 838, 24, on(b, 'scheduling', 30), P.cyan);
  ink(g, 'High Utilization', 960, 838, 24, on(b, 'utilization', 30), P.green);
  ink(g, 'Fault Tolerance', 1520, 838, 24, on(b, 'fault', 30), P.lightCyan);
}
