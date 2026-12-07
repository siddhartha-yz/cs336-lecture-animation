// Act 2.1–2.2: MSA2 two-branch engine across all 68 layers, and the four interlocking advances.
import {
  Clock, Stage, P, at, braceH, clamp, col, cross, crossGradBox, cycle, dimTo, glideRect, gradBox,
  gradStrip, hPath, ink, matteRing, mix, on, pieGauge, pulse, ramp, sCtl, sPath, stream,
  surroundingRect, tex, texW, vBk, vHI, vHq, vVj, type Bounds, type XY,
} from './kit';

// ── 2.1 · MSA2 Two-Branch Foundation (Fig 3) ────────────────────────────────
const SEL_BLOCKS = [3, 9, 14, 19, 24, 29];
const IDX_BARS = [.22, .35, .86, .28, .40, .24, .78, .31, .20, .38, .92, .26, .34, .82, .29, .24];
const MAIN_W = [.82, .64, .94, .58, .76, .88];

export function foundation(g:Stage, b:Clock) {
  const f = b.frame;
  const base = clamp(f/20);
  g.camera(mix(1, 1.02, ramp(f, at(b, 'two'), 1100)), 0, 0, [960, 470]);

  // Centered floating mathematical identity directly on pure black (no slide header, no act number).
  const titleA = Math.max(base, on(b, 'msa2', 30));
  tex(g, `\\text{MSA2}`, 960, 86, 48, {a:titleA, write:clamp(f/36), color:P.white});
  ink(g, 'MiniMax Sparse Attention 2 · 稀疏注意力双分支', 960, 134, 22, on(b, 'msa2', 36), P.gloss);
  ink(g, 'Fig 3', 1730, 86, 18, .40*on(b, 'fig', 30), P.gloss, 'right', 'source');

  // Quiet 68-layer vertical tick spine on far left (luminous dual-tone ticks, zero glow).
  const l68 = on(b, 'l68', 36);
  if (l68 > .005) {
    const spX = 114;
    for (let i = 0; i < 34; i++) {
      const y = 216+i*15;
      const wv = .5+.5*Math.sin(f*.06-i*.24);
      gradBox(g, [spX, y, 16, 7], i%2 === 0 ? P.blue : P.cyan, i%2 === 0 ? P.lightCyan : P.green, l68*(.30+.56*wv), {
        dir:'x', fillAlpha:.88, edge:P.white, st:.8, main:false,
      });
    }
    ink(g, '68', spX+8, 190, 22, l68, P.lightCyan, 'center', 'number');
    ink(g, '全 68 层', spX+8, 750, 20, l68, P.gloss);
  }

  // Causal context strip floating cleanly on #000000 (32 luminous gradient blocks).
  const BX = 236, BW = 1480, BY = 206, BH = 44, N = 32, CW = BW/N;
  const stripA = Math.max(base*.55, on(b, 'two', 36));
  const scanT = ramp(f, at(b, 'causal'), 160);
  const sparseOn = on(b, 'sparse', 40);
  const pick = (i:number) => {
    const k = SEL_BLOCKS.indexOf(i);
    if (k < 0) return 0;
    return ramp(f, at(b, 'sparse')+14*k, 30);
  };
  // Spotlight dimming: unselected context dims gently to 0.22 once sparse blocks light up!
  const ctxBase = mix(.38, .22, sparseOn);
  gradStrip(g, [BX, BY, BW, BH], N, stripA, {
    c1:P.blue, c2:P.green, hi1:P.gold, hi2:P.orange, baseAlpha:ctxBase, hiAlpha:.90, lit:pick, edge:P.white, main:true,
  });
  // Crisp matte purple scanning hairline sweeping across causal blocks.
  if (scanT > 0 && scanT < 1) {
    const sx = BX+BW*scanT;
    const env = stripA*clamp(6*scanT)*clamp(6*(1-scanT));
    g.line([sx, BY-10, sx, BY+BH+10], P.purple, 3, env);
    g.dot(sx, BY-12, 4.5, P.purple, env);
  }
  ink(g, '因果历史上下文', BX, BY-24, 22, stripA, P.gloss, 'left');

  // Spotlight envelope between Right (Index Branch) and Left (Main Branch).
  const idxA = on(b, 'right', 36);
  const mainA = on(b, 'left', 36);
  const bothA = on(b, 'cutting', 40);
  const idxF = dimTo(idxA*(1-mainA*.68)+bothA*.68, .24);
  const mainF = dimTo(mainA, .24);

  // ── RIGHT APPARATUS: Index Branch (open matte scoring spectrum on thin baseline, NO card!) ──
  const IX = 1170, IW = 490, IBASE = 592, IH = 152;
  if (idxA > .005) {
    // Luminous fan ribbon from causal context down to Index Branch.
    const fb = on(b, 'causal', 42);
    g.zoomRibbon([BX+BW*.42, BX+BW*.95, BY+BH+4], [IX+24, IX+IW-24, IBASE-IH-34], P.purple, {
      fill2:P.blue, line:P.purple, st:1.25, a:.42*idxA*idxF*fb, fillAlpha:.14, t:fb, main:false,
    });
    // Quiet horizontal baseline + 16 luminous gradient spectrum bars.
    g.line([IX, IBASE, IX+IW, IBASE], P.axis, 1.4, idxA*idxF, false, true);
    const barGrow = on(b, 'block', 44);
    for (let i = 0; i < IDX_BARS.length; i++) {
      const hot = i === 2 || i === 6 || i === 10 || i === 13;
      const bw = 20, bx = IX+14+i*29.5;
      const bh = Math.max(6, IDX_BARS[i]*IH*barGrow);
      const cellA = idxA*idxF*(hot ? 1 : mix(.68, .24, sparseOn));
      crossGradBox(g, [bx, IBASE-bh, bw, bh], [P.purple, P.magenta], [P.gold, P.orange], hot ? sparseOn : 0, cellA, {
        dir:'y', fillAlpha:.88, edge:P.white, st:1.15, main:true,
      });
    }
    ink(g, 'Index Branch', IX+IW/2, IBASE+32, 24, idxA*idxF, P.purple);
    ink(g, '块粒度打分', IX+IW/2, IBASE+64, 20, on(b, 'index', 30)*idxF, P.gloss);
  }

  // ── CENTER LINK: Selected Block Subset flowing Right → Left ──
  const MX = 256, MW = 520, MBASE = 592, MH = 148;
  const linkA = sparseOn;
  if (linkA > .005) {
    const p0:XY = [IX-18, 514], p1:XY = [MX+MW+22, 514];
    g.bezier(p0, [1040, 480], [920, 480], p1, P.gold, {
      st:2.6, a:linkA, t:ramp(f, at(b, 'sparse'), 50), arrow:true, main:true,
    });
    const bridgeP = hPath(p0, p1, 28);
    stream(g, f, at(b, 'sparse')+24, bridgeP, 96, 2, P.gold, linkA, 5);
    ink(g, '稀疏键值块', (p0[0]+p1[0])/2, 456, 20, on(b, 'kv', 30), P.gold);
  }

  // ── LEFT APPARATUS: Main Branch (6 selected matte exact-softmax bars + tiny pie gauges!) ──
  if (mainA > .005) {
    SEL_BLOCKS.forEach((bi, k) => {
      const sx = BX+(bi+.5)*CW;
      const tx = MX+56+k*82;
      const [p0, c1, c2, p1] = sCtl([sx, BY+BH+2], [tx, MBASE-MH-26]);
      const t = ramp(f, at(b, 'selected')+10*k, 46);
      g.bezier(p0, c1, c2, p1, P.cyan, {st:1.8, a:.78*mainA*mainF, t, arrow:false});
      if (t > .65) {
        pulse(g, sPath(p0, p1, 24), cycle(f-at(b, 'selected')-k*14, 96), P.gold, mainA*mainF, 4.5);
      }
    });
    // Quiet horizontal baseline + 6 luminous cyan→green softmax bars + tiny 3B1B pie gauges underneath!
    g.line([MX, MBASE, MX+MW, MBASE], P.axis, 1.4, mainA*mainF, false, true);
    const softGrow = on(b, 'exact', 42);
    for (let k = 0; k < SEL_BLOCKS.length; k++) {
      const bx = MX+36+k*82, bw = 40;
      const bh = Math.max(8, MAIN_W[k]*MH*softGrow);
      gradBox(g, [bx, MBASE-bh, bw, bh], P.cyan, P.green, mainA*mainF, {
        dir:'y', fillAlpha:.90, edge:P.white, st:1.3, main:true,
      });
      pieGauge(g, bx+bw/2, MBASE+28, 13, MAIN_W[k]*.85*softGrow, P.green, mainA*mainF*.92, P.white, P.cyan);
    }
    ink(g, 'Main Branch (Exact Softmax)', MX+MW/2, MBASE+66, 24, mainA*mainF, P.cyan);
  }

  // Smooth gliding 1.5px Manim frame: Index spectrum → Main softmax → O(N·k B_k) complexity!
  const targetTex = `${col(P.green, `O(N \\cdot k\\,${vBk})`)}`;
  const tW = texW(`O(N \\cdot k\\,B_{k})`, 40);
  const yBot = 772;
  const idxBox:Bounds = [IX-12, IBASE-IH-16, IW+24, IH+28];
  const mainBox:Bounds = [MX-12, MBASE-MH-16, MW+24, MH+28];
  const eqBox:Bounds = [854, yBot-32, tW+28, 64];
  const toMain = on(b, 'left', 44);
  const toEq = on(b, 'recall', 42);
  if (idxA > .005) {
    const midBox:Bounds = [
      mix(idxBox[0], mainBox[0], toMain),
      mix(idxBox[1], mainBox[1], toMain),
      mix(idxBox[2], mainBox[2], toMain),
      mix(idxBox[3], mainBox[3], toMain),
    ];
    const frameA = idxA*(1-toMain)*.55 + mainA*(1-toEq)*.55;
    if (frameA > .005) {
      glideRect(g, idxBox, mainBox, toMain, P.purple, idxA*(1-toMain)*.55, 1.5);
      glideRect(g, midBox, eqBox, toEq, P.cyan, mainA*(1-toEq)*.55*toMain, 1.5);
    }
  }

  // ── BOTTOM COMPLEXITY REDUCTION: O(N^2) crossed out → O(N · k B_k) in Manim frame ──
  const cutA = on(b, 'cutting', 30);
  const quadA = on(b, 'quadratic', 24);
  const recA = on(b, 'recall', 30);
  if (cutA > .005) {
    const qW = texW('O(N^{2})', 40);
    const qx = 690;
    tex(g, 'O(N^{2})', qx, yBot, 40, {a:cutA*dimTo(1-quadA*.55, .42), color:P.coral});
    const xT = ramp(f, at(b, 'quadratic'), 32);
    if (xT > 0) {
      g.line([qx-qW/2-8, yBot+14, qx-qW/2-8+(qW+16)*xT, yBot-14], P.coral, 3, cutA);
    }
    tex(g, `\\longrightarrow`, 800, yBot, 36, {a:quadA, color:P.white});
    tex(g, targetTex, 868, yBot, 40, {align:'left', a:quadA, write:on(b, 'quadratic', 48)});
    surroundingRect(g, eqBox, P.gold, recA*.92, 1.6);
    ink(g, '精准长程检索', 868+tW+52, yBot, 24, recA, P.gloss, 'left');
  }
}

// ── 2.2 · MSA v1 Bottlenecks → Four Interlocking Advances ───────────────────
const BX_POS = [410, 960, 1510];
const ADV_X = [310, 743, 1177, 1610];

export function overview(g:Stage, b:Clock) {
  const f = b.frame;
  const base = clamp(f/20);
  const brk = on(b, 'brk', 42);
  const bDim = dimTo(1-brk, .26);

  // Subtle 1M context hairline scale at top (no slide title bar!).
  const milA = on(b, 'frontier', 36);
  const milGrow = ramp(f, at(b, 'first'), 90);
  g.line([230, 108, 230+1460*milGrow, 108], P.axis, 1.4, base*.65, false, true);
  if (milA > .005) {
    const wMil = 1460*on(b, 'million', 55);
    gradBox(g, [230, 103, wMil, 10], P.coral, P.orange, .78*milA*bDim, {dir:'x', fillAlpha:.88, edge:P.white, st:.8, main:false});
    ink(g, '1M Context', 1690, 82, 20, on(b, 'million', 30)*bDim, P.coral, 'right');
  }

  // Three Bottlenecks: razor-sharp hairline gauges directly on pure black (no boxes!).
  const bots = [
    {cue:'kv', zh:'键值缓存容量', en:'KV Capacity', lvl:.92},
    {cue:'arith', zh:'算术强度偏低', en:'Arithmetic Intensity', lvl:.84},
    {cue:'indexing', zh:'长序列索引开销', en:'Indexing Cost', lvl:.88},
  ];
  bots.forEach((bt, i) => {
    const cx = BX_POS[i], y = 196, w = 390;
    const a = (i === 0 ? Math.max(base*.3, on(b, bt.cue, 30)) : on(b, bt.cue, 30))*bDim;
    const fill = ramp(f, at(b, bt.cue), 50)*bt.lvl*(1-.42*brk);
    g.line([cx-w/2, y+18, cx+w/2, y+18], P.axis, 1.2, a, false, true);
    if (fill > .01) {
      gradBox(g, [cx-w/2, y, w*fill, 18], P.coral, P.orange, a, {dir:'x', fillAlpha:.88, edge:P.white, st:1.1, main:true});
    }
    ink(g, bt.en, cx, y-22, 22, a, P.coral);
    ink(g, bt.zh, cx, y+40, 20, a, P.gloss);
    if (brk > .02) cross(g, cx+w/2+18, y+9, 10, P.green, brk);
  });

  // Four interlocking advances: 4 crisp matte geometric rings floating cleanly on pure black!
  const advs = [
    {cue:'shared', next:'fine', color:P.cyan, en:'Shared-KV MQA', zh:'共享键值与去旋转',
      sym1:`${vHq}=128`, sym2:`${vVj}\\in\\mathbb{R}^{192}`, sz1:24, sz2:22, from:0},
    {cue:'fine', next:'idx', color:P.purple, en:'Fine Blocks', zh:'16 词元块稀疏',
      sym1:`${vBk}=16`, sym2:'k=128', sz1:24, sz2:24, from:1},
    {cue:'idx', next:'look', color:P.lightCyan, en:'Compressed Indexer', zh:'4× 压缩索引器',
      sym1:`${vHI}=16`, sym2:'4\\times', sz1:24, sz2:24, from:2},
    {cue:'look', next:'derive', color:P.gold, en:'2-Layer Lookahead', zh:'提前 2 层前瞻',
      sym1:'m = 2', sym2:'', sz1:30, sz2:24, from:2},
  ];
  const fourA = on(b, 'four', 40);
  const deriveA = on(b, 'derive', 42);
  const DY = 492, DR = 104;

  // Thin crisp connection lines from the 3 bottlenecks down to the 4 advances.
  advs.forEach((ad, i) => {
    const a = on(b, ad.cue, 36);
    if (a <= .005) return;
    const bx = BX_POS[ad.from];
    const [p0, c1, c2, p1] = sCtl([bx, 256], [ADV_X[i], DY-DR-20]);
    g.bezier(p0, c1, c2, p1, ad.color, {st:1.4, a:.45*a, t:ramp(f, at(b, ad.cue), 45), dashed:true});
  });

  // Interlocking horizontal arrows between rings.
  for (let i = 0; i < 3; i++) {
    const a = on(b, advs[i+1].cue, 36);
    if (a <= .005) continue;
    const x0 = ADV_X[i]+DR+18, x1 = ADV_X[i+1]-DR-18;
    g.line([x0, DY, mix(x0, x1, a), DY], P.white, 2, a*.85, true);
  }

  // Gliding 1.5px Manim spotlight frame sliding smoothly across the 4 rings before `derive` unifies them!
  const s0 = on(b, 'shared', 36), s1 = on(b, 'fine', 40), s2 = on(b, 'idx', 40), s3 = on(b, 'look', 40);
  if (s0 > .005 && deriveA < .99) {
    const gx = mix(mix(mix(ADV_X[0], ADV_X[1], s1), ADV_X[2], s2), ADV_X[3], s3);
    surroundingRect(g, [gx-DR-18, DY-DR-18, (DR+18)*2, (DR+18)*2], P.gold, s0*(1-deriveA)*.78, 1.5);
  }

  // Bottom return loop closing the 4-part interlock on `derive`.
  if (deriveA > .005) {
    const lp:XY[] = [[ADV_X[3], 710], [ADV_X[3], 780], [ADV_X[0], 780], [ADV_X[0], 710]];
    g.bezier([ADV_X[3], 710], [ADV_X[3], 804], [ADV_X[0], 804], [ADV_X[0], 710], P.gold, {
      st:2.2, a:.85*deriveA, t:ramp(f, at(b, 'derive'), 55), arrow:true, main:true,
    });
    stream(g, f, at(b, 'derive')+12, lp, 110, 3, P.gold, deriveA, 5);
    braceH(g, ADV_X[0], ADV_X[3], 804, 1, P.axis, deriveA*.55, 14);
    ink(g, '四维闭环协同', 960, 846, 24, deriveA, P.gold);
  }

  // Spotlight each advance ring as it enters, dimming earlier ones until `derive` unifies all four!
  advs.forEach((ad, i) => {
    const cx = ADV_X[i];
    const lit = on(b, ad.cue, 40);
    const nextOff = ad.next === 'derive' ? 0 : on(b, ad.next, 36);
    const active = lit*(1-nextOff*.68)+deriveA*.68*lit;
    const spot = Math.max(fourA*.24, dimTo(active, .24)*Math.max(fourA, lit));
    const t = ramp(f, at(b, ad.cue), 58);

    matteRing(g, cx, DY, DR, t, ad.color, spot);
    if (ad.sym2) {
      tex(g, ad.sym1, cx, DY-18, ad.sz1, {a:spot*lit, write:on(b, ad.cue, 42), color:P.white});
      tex(g, ad.sym2, cx, DY+24, ad.sz2, {a:spot*lit, write:on(b, ad.cue, 46), color:P.white});
    } else {
      tex(g, ad.sym1, cx, DY+2, ad.sz1, {a:spot*lit, write:on(b, ad.cue, 46), color:P.white});
    }
    ink(g, ad.en, cx, DY+DR+36, 22, spot, ad.color);
    ink(g, ad.zh, cx, DY+DR+68, 20, spot, P.gloss);
  });
}
