// Act 2.1–2.2: the MSA2 two-branch engine across all 68 layers, and the four interlocking advances.
import {
  Clock, Stage, P, at, chapter, clamp, col, cross, cycle, dial, dimTo, hPath, ink, intervals, mix, off, on,
  packet, ramp, sCtl, sPath, stream, tex, texW, vBk, vHI, vHq, vVj, type XY,
} from './kit';

// ── 2.1 ─────────────────────────────────────────────────────────────────────
const SEL_BLOCKS = [2, 8, 13, 19, 25, 30];
export function foundation(g:Stage, b:Clock) {
  const f = b.frame;
  g.camera(mix(1, 1.03, ramp(f, at(b, 'two'), 1000)), 0, 0, [960, 480]);
  // A · Chapter card.
  const card = clamp(f/16)*off(b, 'msa2', 36);
  chapter(g, f, card, 'ACT 2', 'MSA2 核心机制：共享 KV、去旋转 Value、压缩索引与前瞻',
    'MiniMax Sparse Attention 2 · Architecture', '§2.1 · pp. 4–7');

  // Subtle 68-layer vertical spine enters on l68 even during late card, then docks on far left.
  const l68 = on(b, 'l68', 36);
  const dock = ramp(f, at(b, 'msa2'), 50);
  const spX = mix(170, 108, dock);
  const spA = l68*mix(.55, 1, dock);
  if (spA > 0) {
    for (let i = 0; i < 34; i++) {
      const y = 216+i*16;
      const wave = .5+.5*Math.sin(f*.08-i*.28);
      g.data([spX, y, 22, 8], i%2 === 0 ? P.cyan : P.green, spA*(.32+.55*wave));
    }
    ink(g, '68 Layers', spX+11, 184, 22, spA, P.lightCyan);
    ink(g, '全 68 层', spX+11, 786, 22, spA, P.gloss);
  }

  // B · Two-branch apparatus.
  const app = on(b, 'msa2', 42);
  if (app <= 0) return;

  const BX = 230, BW = 1540, BY = 148, BH = 46, N = 32, CW = BW/N;
  const idxF = dimTo(on(b, 'right', 30)*(1-on(b, 'left', 40))+on(b, 'cutting', 40), .42);
  const mainF = dimTo(on(b, 'left', 30), .44);

  // Top Part-3 gradient interval bar: causal context blocks.
  const scanT = ramp(f, at(b, 'causal'), 160);
  const pick = (i:number) => {
    const k = SEL_BLOCKS.indexOf(i);
    if (k < 0) return 0;
    return ramp(f, at(b, 'sparse')+14*k, 28);
  };
  intervals(g, [BX, BY, BW, BH], N, app, {
    c1:P.blue, c2:P.green, hi1:P.gold, hi2:P.orange, base:.28, lit:pick, glow:12,
  });
  // Purple scanning cursor sweeping across causal context.
  if (scanT > 0 && scanT < 1) {
    const sx = BX+BW*scanT;
    g.gradRect([sx-14, BY-6, 28, BH+12], P.purple, P.lightCyan, {
      a:app*clamp(5*scanT)*clamp(5*(1-scanT)), line:P.white, st:0, glow:16,
    });
  }
  ink(g, 'Causal Context Blocks · 因果历史上下文块', BX, 112, 26, app, P.white, 'left');
  ink(g, 'Fig 3 · Two-Branch Paradigm', BX+BW, 112, 22, on(b, 'fig', 30)*app, P.gloss, 'right', 'source');

  // Right Branch · Index Branch (Block Selector).
  const IX = 1230, IY = 430, IW = 450, IH = 176;
  const idxOn = on(b, 'right', 36)*app;
  // Soft sweeping S-ribbon from causal bar into Index Branch.
  g.zoomRibbon([BX+BW*.38, BX+BW*.96, BY+BH], [IX+24, IX+IW-24, IY], P.purple, {
    fill2:P.blue, line:P.purple, st:1.4, a:.42*idxOn*idxF, fillAlpha:.10, t:on(b, 'causal', 45),
  });
  g.gradRect([IX, IY, IW, IH], P.purple, P.blue, {a:.30*idxOn*idxF, line:P.purple, st:2, glow:12*idxF});
  // Inside Index Branch: mini glowing block-scoring spectrum bars.
  for (let i = 0; i < 16; i++) {
    const hot = i === 2 || i === 7 || i === 11 || i === 14;
    const h = (hot ? 68 : 22+14*Math.sin(i*1.7+f*.05))*on(b, 'block', 36);
    g.data([IX+38+i*24, IY+IH-26-h, 14, Math.max(4, h)], hot ? P.gold : P.purple, idxOn*idxF*(hot ? .95 : .5), hot ? 8 : 0);
  }
  ink(g, 'Index Branch · 轻量索引分支', IX+IW/2, IY+36, 28, idxOn*idxF, P.white);
  ink(g, 'Block-Level Fast Scoring · 块粒度快速扫描', IX+IW/2, IY+IH+32, 22, on(b, 'index', 30)*idxF, P.purple);

  // Sparse selection highway: glowing gold S-curve carrying selected block IDs from Index → Main.
  const MX = 280, MY = 430, MW = 520, MH = 176;
  const linkA = on(b, 'sparse', 36)*app;
  const bridgePath = hPath([IX, IY+IH/2], [MX+MW, MY+IH/2], 32);
  g.bezier([IX, IY+IH/2], [1040, IY+IH/2], [1000, MY+MH/2], [MX+MW, MY+MH/2], P.gold, {
    st:3.5, a:linkA, t:ramp(f, at(b, 'sparse'), 55), arrow:true, glow:14, main:true,
  });
  stream(g, f, at(b, 'sparse')+20, bridgePath, 88, 3, P.gold, linkA, 7);
  ink(g, 'Sparse KV Subset · 稀疏键值块子集', (MX+MW+IX)/2, MY+MH/2-38, 22, on(b, 'kv', 30)*app, P.gold);

  // Left Branch · Main Branch (Exact Softmax over selected tokens only).
  const mainOn = on(b, 'left', 36)*app;
  // Selected blocks drop along crisp white/cyan S-curves into the Main Branch.
  SEL_BLOCKS.forEach((bi, k) => {
    const sx = BX+(bi+.5)*CW;
    const tx = MX+58+k*80;
    const [p0, c1, c2, p1] = sCtl([sx, BY+BH], [tx, MY]);
    const t = ramp(f, at(b, 'selected')+10*k, 48);
    g.bezier(p0, c1, c2, p1, P.cyan, {st:2.2, a:.75*mainOn*mainF, t, glow:8});
    if (t > .6) {
      const p = sPath(p0, p1, 24);
      packet(g, p, cycle(f-at(b, 'selected')-k*14, 96), P.gold, mainOn*mainF, 5.5);
    }
  });
  g.gradRect([MX, MY, MW, MH], P.cyan, P.green, {a:.32*mainOn*mainF, line:P.cyan, st:2.2, glow:14*mainF});
  // Inside Main Branch: dense glowing exact-softmax bars on the selected tokens.
  for (let k = 0; k < SEL_BLOCKS.length; k++) {
    const bx = MX+36+k*78;
    g.gradRect([bx, MY+72, 54, 78], P.cyan, P.green, {dir:'y', a:mainOn*mainF*.9, line:P.white, st:1, glow:8});
  }
  ink(g, 'Main Branch · 主分支精确 Softmax', MX+MW/2, MY+36, 28, mainOn*mainF, P.white);
  ink(g, 'Exact Attention on Selected Tokens Only · 仅对选中词元精算', MX+MW/2, MY+MH+32, 22, on(b, 'exact', 30)*mainF, P.cyan);

  // Bottom complexity victory strip.
  const cutA = on(b, 'cutting', 30);
  const quadW = texW('O(N^{2})', 42);
  tex(g, 'O(N^{2})', 610, 742, 42, {a:cutA, color:P.coral});
  const xOff = ramp(f, at(b, 'quadratic'), 32);
  if (xOff > 0) {
    g.line([610-quadW/2-8, 756, 610-quadW/2-8+(quadW+16)*xOff, 728], P.coral, 3.5, cutA, false, false, false, 8);
  }
  tex(g, `\\longrightarrow\\; ${col(P.green, `O(N \\cdot k\\,${vBk})`)}`, 710, 742, 42, {
    align:'left', a:on(b, 'quadratic', 20), write:on(b, 'quadratic', 48), glow:10*on(b, 'recall', 30),
  });
  ink(g, 'Sharp Long-Context Recall · 长程精准检索', 1240, 742, 26, on(b, 'recall', 30), P.gold, 'left');
}

// ── 2.2 ─────────────────────────────────────────────────────────────────────
const BX_POS = [380, 960, 1540];
const ADV_X = [300, 740, 1180, 1620];
export function overview(g:Stage, b:Clock) {
  const f = b.frame;
  const base = clamp(f/18);
  const brk = on(b, 'brk', 40);
  const bDim = dimTo(1-brk, .44);

  // Top header & 1M context ruler establishing the frontier scale.
  ink(g, 'MSA v1 Bottlenecks at 1M Context · 百万上下文三大顽疾', 960, 86, 30,
    base*off(b, 'msa2', 36), P.white);
  ink(g, 'MSA2 · Four Interlocking Advances · 环环相扣的四项演进', 960, 86, 34,
    on(b, 'msa2', 36), P.gold);

  // Subtle 1M scale bar at top.
  const mil = on(b, 'frontier', 40);
  const barLen = 1480*ramp(f, at(b, 'first'), 90);
  g.line([220, 134, 220+barLen, 134], P.axis, 2, base*.7, false, true);
  g.gradRect([220, 128, 1480*on(b, 'million', 55), 12], P.blue, P.coral, {a:.85*mil*bDim, line:P.white, st:0, glow:8*bDim});
  ink(g, '1M Tokens · 百万词元', 1700, 112, 22, on(b, 'million', 30)*bDim, P.coral, 'right');

  // Three Bottlenecks: glowing coral pressure bars (no cards).
  const bots = [
    {cue:'kv', zh:'键值缓存容量过大', en:'KV Cache Capacity', lvl:.92},
    {cue:'arith', zh:'核函数算术强度偏低', en:'Low Arithmetic Intensity', lvl:.86},
    {cue:'indexing', zh:'长序列索引开销过重', en:'Long-Context Indexing', lvl:.90},
  ];
  bots.forEach((bt, i) => {
    const cx = BX_POS[i], y = 212, w = 420;
    const a = (i === 0 ? Math.max(base*.35, on(b, bt.cue, 30)) : on(b, bt.cue, 30))*bDim;
    const fill = ramp(f, at(b, bt.cue), 50)*bt.lvl*(1-.45*brk);
    g.rect([cx-w/2, y, w, 24], P.axis, 1.5, a, true);
    if (fill > .01) g.gradRect([cx-w/2+2, y+2, (w-4)*fill, 20], P.orange, P.coral, {a, line:P.white, st:0, glow:10*(1-brk)});
    ink(g, bt.en, cx, y-26, 22, a, P.coral);
    ink(g, bt.zh, cx, y+48, 22, a, P.gloss);
    if (brk > .02) cross(g, cx+w/2-22, y+12, 12, P.green, brk);
  });

  // Four interlocking advances: glowing cinema dials across the main stage + closed feedback loop!
  const advs = [
    {cue:'shared', color:P.cyan, en:'Shared-KV MQA', zh:'共享 KV + 去旋转 Value', sym1:`${vHq}=128`, sym2:`${vVj}\\in\\mathbb{R}^{192}`, sz1:24, sz2:22, from:0},
    {cue:'fine', color:P.purple, en:'Fine Block Sparsity', zh:'细粒度 16 词元块稀疏', sym1:`${vBk}=16`, sym2:'k=128', sz1:24, sz2:24, from:1},
    {cue:'idx', color:P.lightCyan, en:'Compressed Indexer', zh:'4× 压缩多头索引器', sym1:`${vHI}=16`, sym2:'4\\times', sz1:24, sz2:24, from:2},
    {cue:'look', color:P.gold, en:'2-Layer Lookahead', zh:'提前 2 层索引前瞻', sym1:'m = 2', sym2:'', sz1:30, sz2:24, from:2},
  ];
  const fourA = on(b, 'four', 40);
  const DY = 512, DR = 102;

  // S-ribbons connecting broken bottlenecks down to the 4 advances.
  advs.forEach((ad, i) => {
    const a = on(b, ad.cue, 36);
    if (a <= 0) return;
    const bx = BX_POS[ad.from];
    g.zoomRibbon([bx-48, bx+48, 280], [ADV_X[i]-44, ADV_X[i]+44, DY-DR-26], ad.color, {
      fill2:P.bg, line:ad.color, st:1.3, a:.55*a, fillAlpha:.12, t:ramp(f, at(b, ad.cue), 45),
    });
  });

  // Interlocking horizontal links + bottom return loop.
  for (let i = 0; i < 3; i++) {
    const a = on(b, advs[i+1].cue, 36);
    const x0 = ADV_X[i]+DR+24, x1 = ADV_X[i+1]-DR-24;
    g.line([x0, DY, mix(x0, x1, a), DY], P.gold, 2.5, a, true, false, false, 8);
  }
  const loopA = on(b, 'derive', 45);
  if (loopA > 0) {
    const lp:XY[] = [
      [ADV_X[3], 736], [ADV_X[3], 804], [ADV_X[0], 804], [ADV_X[0], 736],
    ];
    g.bezier([ADV_X[3], 736], [ADV_X[3], 822], [ADV_X[0], 822], [ADV_X[0], 736], P.gold, {
      st:2.5, a:.8*loopA, t:ramp(f, at(b, 'derive'), 55), arrow:true, glow:10,
    });
    stream(g, f, at(b, 'derive')+10, lp, 110, 3, P.gold, loopA, 6);
    ink(g, 'Model–System–Hardware Interlock · 四维闭环协同', 960, 850, 24, loopA, P.gold);
  }

  // Paint the 4 glowing dials & LaTeX badges (compact 2-line stacks inside generous rings).
  advs.forEach((ad, i) => {
    const cx = ADV_X[i];
    const lit = on(b, ad.cue, 42);
    const t = ramp(f, at(b, ad.cue), 64);
    const da = Math.max(fourA*.45, lit);
    dial(g, cx, DY, DR, t, ad.color, da, lit);
    ink(g, '0'+String(i+1), cx, DY-52, 22, da, P.gloss, 'center', 'number');
    if (ad.sym2) {
      tex(g, ad.sym1, cx, DY-8, ad.sz1, {
        a:lit, write:on(b, ad.cue, 44), color:P.white, glow:8*lit,
      });
      tex(g, ad.sym2, cx, DY+32, ad.sz2, {
        a:lit, write:on(b, ad.cue, 48), color:P.white, glow:8*lit,
      });
    } else {
      tex(g, ad.sym1, cx, DY+12, ad.sz1, {
        a:lit, write:on(b, ad.cue, 48), color:P.white, glow:8*lit,
      });
    }
    ink(g, ad.en, cx, DY+DR+48, 24, da, ad.color);
    ink(g, ad.zh, cx, DY+DR+90, 22, da, P.white);
  });
}
