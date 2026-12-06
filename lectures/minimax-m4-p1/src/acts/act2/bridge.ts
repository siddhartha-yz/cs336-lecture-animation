// Act 2.11–2.12: 2-layer indexer lookahead (Eq 6) and the bridge from MSA2 into Act 3's multimodal architecture.
import {
  Clock, Stage, P, arc, at, bez, check, clamp, col, dial, hPath, hRibbon, ink, mix, off, on,
  ramp, stream, tex, vBk, vXp, type XY,
} from './kit';

// ── 2.11 ────────────────────────────────────────────────────────────────────
export function lookahead(g:Stage, b:Clock) {
  const f = b.frame, base = clamp(f/18);

  // Top-left: Eq 6 colour-linked LaTeX Write.
  const eqA = on(b, 'eq6', 16);
  ink(g, 'Eq 6 · 2-Layer Indexer Lookahead · 两层索引前瞻', 110, 74, 28, Math.max(base*.85, on(b, 'lookahead', 30)), P.white, 'left');
  tex(g, `x^{I}_{n} = \\operatorname{RMSNorm}_{n}\\!\\left(${vXp}\\right), \\quad n \\ge 2 \\;\\;(${col(P.gold, 'm = 2')})`, 110, 134, 38, {
    align:'left', a:Math.max(base*.0, eqA), write:on(b, 'eq6', 54), glow:8*on(b, 'rmsnorm', 30),
  });
  const l01 = on(b, 'layers01', 30);
  ink(g, 'Layers 0, 1: Direct Input · 前两层直接索引', 1800, 74, 22, l01, P.gloss, 'right');

  // Horizontal 3-layer spine: Layer n-2 → Layer n-1 → Layer n.
  const PY = 394, PH = 78;
  const blocks = [
    {x:120, w:206, name:'Attn', sub:'n-2', c1:P.blue, c2:P.cyan, isWin:false},
    {x:424, w:236, name:'MoE', sub:'n-2', c1:P.orange, c2:P.coral, isWin:true},
    {x:692, w:206, name:'Attn', sub:'n-1', c1:P.blue, c2:P.cyan, isWin:true},
    {x:930, w:236, name:'MoE', sub:'n-1', c1:P.orange, c2:P.coral, isWin:true},
    {x:1304, w:236, name:'Attn', sub:'n', c1:P.cyan, c2:P.green, isWin:false},
    {x:1572, w:206, name:'MoE', sub:'n', c1:P.orange, c2:P.coral, isWin:false},
  ];
  const winA = on(b, 'window', 36);
  const layDim = (idx:number) => idx === 4 ? 1 : (winA > .05 && blocks[idx].isWin ? 1 : .82);

  // Layer group headers above spine (Layer n - 2 centered cleanly over Attn_{n-2}, clear of purple tap arc).
  ink(g, 'Layer n − 2', 223, 356, 22, base, P.gloss);
  ink(g, 'Layer n − 1', 928, 356, 22, base, P.gloss);
  ink(g, 'Layer n', 1540, 356, 24, base, P.green);

  // Spine connecting lines.
  g.line([112, PY+PH/2, 1788, PY+PH/2], P.axis, 3, base*.75, false, true);
  blocks.forEach((bl, idx) => {
    const a = base*layDim(idx);
    const glow = idx === 4 ? 14*on(b, 'runs', 30) : (bl.isWin ? 10*winA : 0);
    g.gradRect([bl.x, PY, bl.w, PH], bl.c1, bl.c2, {a:a*.88, line:P.white, st:1.6, glow});
    tex(g, `\\text{${bl.name}}_{${bl.sub}}`, bl.x+bl.w/2, PY+PH/2, 28, {a, color:P.bg});
  });

  // Glowing Pre-MoE tap point x'_{n-2} right between Attn_{n-2} and MoE_{n-2}!
  const tapX = 374, tapY = PY+PH/2;
  const tapA = on(b, 'taps', 30);
  g.dot(tapX, tapY, 12, P.gold, tapA, true, 16);
  g.dot(tapX, tapY, 4.5, P.white, tapA);
  tex(g, vXp, tapX-12, PY+PH+36, 30, {align:'right', a:on(b, 'xprime', 16), write:on(b, 'xprime', 36), glow:10});
  ink(g, 'Pre-MoE Tap', tapX-12, PY+PH+84, 20, on(b, 'premoe', 24), P.gold, 'right');

  // Sweeping Lookahead Flyover Arc: taps x'_{n-2} → RMSNorm_n → Layer n Indexer → Attn_n!
  const arcT = ramp(f, at(b, 'taps'), 80);
  const rmsX = 810, rmsY = 232;
  const idxX = 1136, idxY = 232, idxW = 224, idxH = 74;
  const leg1:XY[] = Array.from({length:28}, (_, i) => bez([tapX, tapY-10], [tapX, 232], [580, rmsY], [rmsX-94, rmsY], i/27));
  const leg2:XY[] = Array.from({length:20}, (_, i) => [mix(rmsX+94, idxX, i/19), rmsY]);
  const leg3:XY[] = Array.from({length:22}, (_, i) => bez([idxX+idxW, rmsY], [1422, rmsY], [1422, 310], [1422, PY-6], i/21));

  if (tapA > 0) {
    g.bezier([tapX, tapY-10], [tapX, 232], [580, rmsY], [rmsX-94, rmsY], P.purple, {
      st:4, a:tapA, t:clamp(arcT*1.6), arrow:true, glow:14, main:true,
    });
    stream(g, f, at(b, 'taps')+16, leg1, 80, 2, P.gold, tapA, 6.5);
  }
  const rmsA = on(b, 'rmsnorm', 30);
  if (rmsA > 0) {
    g.gradRect([rmsX-90, rmsY-28, 180, 56], P.purple, P.blue, {a:rmsA*.92, line:P.white, st:1.6, glow:12});
    tex(g, '\\text{RMSNorm}_{n}', rmsX, rmsY, 24, {a:rmsA, color:P.white});
    g.line([rmsX+92, rmsY, mix(rmsX+92, idxX-6, on(b, 'runs', 36)), rmsY], P.gold, 3.5, on(b, 'runs', 24), true, false, false, 10);
    stream(g, f, at(b, 'runs')+10, leg2, 54, 1, P.gold, on(b, 'runs', 30), 6);
  }
  const runA = on(b, 'runs', 30);
  if (runA > 0) {
    g.gradRect([idxX, idxY-idxH/2, idxW, idxH], P.purple, P.magenta, {a:runA*.92, line:P.white, st:1.8, glow:14});
    ink(g, 'Layer n Indexer', idxX+idxW/2, idxY-18, 22, runA, P.white, 'center', 'anchor', 700);
    ink(g, '第 n 层专属索引器', idxX+idxW/2, idxY+20, 20, runA, P.white);
    g.bezier([idxX+idxW, rmsY], [1422, rmsY], [1422, 310], [1422, PY-6], P.gold, {
      st:3.5, a:runA, t:ramp(f, at(b, 'runs')+12, 48), arrow:true, glow:12,
    });
    stream(g, f, at(b, 'runs')+24, leg3, 66, 2, P.gold, runA, 6);
  }

  // Bottom theater: the wide 2 MoE + 1 Attn Scheduling Window (x = 424..1166)!
  const WX0 = 424, WX1 = 1166, WW = WX1-WX0;
  if (winA > 0) {
    // Golden bracket under MoE_{n-2} + Attn_{n-1} + MoE_{n-1}.
    g.path([[WX0, 494], [WX0, 514], [WX1, 514], [WX1, 494]], P.gold, 2.5, winA, true, false, 10);
    ink(g, 'Scheduling Window = 2 MoE + 1 Attn · 宽裕重叠调度窗', (WX0+WX1)/2, 550, 26,
      Math.max(winA, on(b, 'twomoe', 30)), P.gold);

    // Parallel overlapped track 1: Indexing + EP Comm.
    const ovA = on(b, 'overlap', 36);
    g.gradRect([WX0, 594, WW, 48], P.purple, P.cyan, {a:ovA*.85, line:P.white, st:1.4, glow:10});
    ink(g, 'Indexer Compute + EP Comm Overlap · 索引与专家通信并行重叠', (WX0+WX1)/2, 618, 22, ovA, P.bg, 'center', 'anchor', 700);

    // Parallel overlapped track 2: Async KV Prefetch from Host DRAM / NVMe SSD!
    const preA = on(b, 'async', 36);
    g.gradRect([WX0, 672, WW, 54], P.cyan, P.green, {a:preA*.9, line:P.white, st:1.6, glow:14*on(b, 'ssds', 30)});
    ink(g, 'Async KV Prefetch (Host DRAM / NVMe SSD) · 异步预取', (WX0+WX1)/2, 699, 22, preA, P.bg, 'center', 'anchor', 700);

    // Delivery arc from Async Prefetch arriving BEFORE Attn_n starts!
    const delA = on(b, 'prefetch', 36);
    const delP:XY[] = Array.from({length:24}, (_, i) => bez([WX1+6, 699], [1422, 699], [1422, 580], [1422, PY+PH+8], i/23));
    g.bezier([WX1+6, 699], [1422, 699], [1422, 580], [1422, PY+PH+8], P.green, {
      st:3.5, a:delA, t:ramp(f, at(b, 'prefetch'), 48), arrow:true, glow:14, main:true,
    });
    stream(g, f, at(b, 'prefetch')+16, delP, 76, 2, P.green, delA, 6.5);
    const offA = on(b, 'kv', 24);
    check(g, 1468, 686, 24, P.green, offA);
    ink(g, 'Off Critical Path', 1502, 686, 24, offA, P.green, 'left');
    ink(g, '移出解码关键路径', 1502, 728, 22, offA, P.gloss, 'left');
  }

  // Bottom summary line (reaches full visibility well before speechEnd).
  ink(g, 'Welds Sparse Attention Directly to Storage · 把算法与存储层彻底焊死', 960, 822, 24,
    on(b, 'kv', 28), P.white);
}

// ── 2.12 ────────────────────────────────────────────────────────────────────
export function multimodal(g:Stage, b:Clock) {
  const f = b.frame, base = clamp(f/18);
  const act3 = on(b, 'act3', 50);
  // Core drifts smoothly left as Act 3's 4 multimodal pathways fan out on the right!
  const cx = mix(960, 456, act3), cy = 466;

  // Header transition.
  ink(g, 'MSA2 · Four-Part Interlocking Synergy · 四项革新严丝合缝', 960, 86, 34,
    base*off(b, 'act3', 36), P.white);
  ink(g, 'Act 3 → Native Multimodal Architecture · 扩展至整座多模态模型', 960, 86, 36,
    on(b, 'act3', 36), P.gold);

  // The MSA2 Heart: glowing cyan→green nucleus + 4 orbital satellite dials!
  // Wide cinema ellipse before act3 (fills >60% screen width), then smoothly contracts into a circle on the left!
  const R_CORE = 84;
  const R_SAT = 56;
  const R_ORBX = mix(540, 224, act3), R_ORBY = mix(208, 206, act3);
  const orbPts:XY[] = Array.from({length:81}, (_, i) => {
    const q = i/80*2*Math.PI;
    return [cx+R_ORBX*Math.cos(q), cy+R_ORBY*Math.sin(q)];
  });
  g.path(orbPts, P.axis, 2, .55*base, true, true);
  g.path(arc(cx, cy, R_CORE, 0, 2*Math.PI, 64), P.cyan, 4, base, true, false, 18);
  g.dot(cx, cy, R_CORE-6, P.blue, .42*base);
  ink(g, 'MSA2', cx, cy-12, 40, base, P.white, 'center', 'anchor', 700);
  ink(g, '68-Layer Core', cx, cy+26, 20, base, P.lightCyan);

  const sats = [
    {ang:-Math.PI*.75, cue:'shared', color:P.cyan, title:'Shared-KV · 4×', sub:'192-D Value', isTex:false},
    {ang:-Math.PI*.25, cue:'blocks16', color:P.purple, title:'Fine Blocks · 8×', sub:'Fine Sparsity', isTex:true},
    {ang:Math.PI*.25, cue:'comp', color:P.lightCyan, title:'4× Indexer', sub:'Zero exp()', isTex:false},
    {ang:Math.PI*.75, cue:'look', color:P.gold, title:'m = 2 Lookahead', sub:'Off Critical Path', isTex:false},
  ];
  sats.forEach((st, i) => {
    const sx = cx+R_ORBX*Math.cos(st.ang), sy = cy+R_ORBY*Math.sin(st.ang);
    const dx = sx-cx, dy = sy-cy, len = Math.hypot(dx, dy) || 1;
    const ux = dx/len, uy = dy/len;
    const lit = on(b, st.cue, 36);
    const t = ramp(f, at(b, st.cue), 60);
    const sa = Math.max(base*.35, lit);
    g.line([cx+R_CORE*ux, cy+R_CORE*uy, sx-(R_SAT+20)*ux, sy-(R_SAT+20)*uy],
      st.color, 2.5, sa, false, false, false, 8*lit);
    dial(g, sx, sy, R_SAT, t, st.color, sa, lit);
    if (st.isTex) {
      tex(g, `${vBk}=16`, sx, sy-2, 20, {a:sa, color:P.white});
    } else {
      ink(g, i === 0 ? '4×' : i === 2 ? '0 exp' : 'm=2', sx, sy, i === 0 ? 24 : 20, sa, P.white, 'center', 'number', 700);
    }
    const ly = sy+(st.ang < 0 ? -102 : 102);
    ink(g, st.title, sx, ly, 22, sa, st.color);
    ink(g, st.sub, sx, ly+(st.ang < 0 ? -34 : 34), 20, sa, P.gloss);
  });

  // Right: Four luminous Act 3 pathways branching out via horizontal S-ribbons!
  if (act3 <= .01) return;
  const targets = [
    {cue:'vision', y:232, color:P.green, en:'Native Multimodal Vision', zh:'原生视觉时空压缩'},
    {cue:'muon', y:392, color:P.purple, en:'10-Step Muon Orthogonalization', zh:'自研 10 步 Muon 优化器'},
    {cue:'routing', y:552, color:P.orange, en:'Block-Wise Visual Routing', zh:'块级视觉路由与负载均衡'},
    {cue:'fp4', y:712, color:P.gold, en:'Unified FP4 QAT (1M Context)', zh:'1M 阶段全链路 FP4 量化感知训练'},
  ];
  const RX = 1120, RW = 660, RH = 98;
  targets.forEach((tg, i) => {
    const a = on(b, tg.cue, 36);
    const t = ramp(f, at(b, tg.cue), 50);
    if (a <= 0) return;
    const x0 = cx+R_ORBX+72;
    const y0 = cy+(-1.5+i)*26;
    hRibbon(g, x0, [y0-10, y0+10], RX, [tg.y-30, tg.y+30], tg.color, {
      fill2:P.cyan, a:.55*a, fillAlpha:.14, line:tg.color, st:1.8, t, glow:10,
    });
    const p = hPath([x0, y0], [RX, tg.y], 28);
    stream(g, f, at(b, tg.cue)+14, p, 84, 2, tg.color, a, 6);

    g.gradRect([RX, tg.y-RH/2, RW, RH], tg.color, P.bg, {a:a*.52, line:tg.color, st:2, glow:12});
    g.data([RX, tg.y-RH/2, 8, RH], tg.color, a, 10);
    ink(g, tg.en, RX+34, tg.y-20, 26, a, P.white, 'left', 'anchor', 700);
    ink(g, tg.zh, RX+34, tg.y+24, 22, a, P.gloss, 'left');
  });

  ink(g, 'Next: Act 3 · §2.2–§2.4 Architecture & Optimization', 960, 846, 24, on(b, 'training', 30), P.gold);
}
