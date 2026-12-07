// Act 2.11–2.12: 2-layer indexer lookahead (Eq 6) and organic visual widening from MSA2 to full-model architecture.
import {
  Clock, Stage, P, arc, at, bez, braceH, check, clamp, col, dimTo, gradBox, hPath, ink,
  matteRing, mix, on, ramp, stream, surroundingRect, tex, texW, vBk, vXp, type XY,
} from './kit';

// ── 2.11 · Eq 6: Two-Layer Indexer Lookahead (m = 2) ────────────────────────
export function lookahead(g:Stage, b:Clock) {
  const f = b.frame, base = clamp(f/20);

  // Top centered floating Eq 6 directly on pure black (NO slide header!).
  const eqA = Math.max(base*.85, on(b, 'eq6', 20));
  const eq6Raw = `x^{I}_{n} = \\operatorname{RMSNorm}_{n}\\!\\left(x'_{n-2}\\right), \\quad n \\ge 2 \\;\\;(m = 2)`;
  const m2W = texW(`(m = 2)`, 36);
  const eq6W = texW(eq6Raw, 36);
  tex(g, `x^{I}_{n} = \\operatorname{RMSNorm}_{n}\\!\\left(${vXp}\\right), \\quad n \\ge 2 \\;\\;(${col(P.gold, 'm = 2')})`,
    960, 84, 36, {a:eqA, write:Math.max(clamp(f/45), on(b, 'eq6', 54))});
  surroundingRect(g, [960+eq6W/2-m2W-8, 56, m2W+16, 56], P.gold, on(b, 'l2', 30)*.82, 1.5);
  ink(g, 'Eq 6', 1760, 84, 18, .40*eqA, P.gloss, 'right', 'source');
  ink(g, '前两层直接索引 (Layers 0, 1)', 960, 138, 20, on(b, 'layers01', 30), P.gloss);

  // Horizontal 3-layer luminous timeline: Layer n-2 → Layer n-1 → Layer n.
  const PY = 388, PH = 72, MIDY = PY+PH/2;
  const blocks = [
    {x:126, w:204, name:'Attn', sub:'n-2', c1:P.blue, c2:P.lightCyan, isWin:false},
    {x:428, w:232, name:'MoE', sub:'n-2', c1:P.orange, c2:P.gold, isWin:true},
    {x:692, w:204, name:'Attn', sub:'n-1', c1:P.blue, c2:P.lightCyan, isWin:true},
    {x:928, w:232, name:'MoE', sub:'n-1', c1:P.orange, c2:P.gold, isWin:true},
    {x:1298, w:232, name:'Attn', sub:'n', c1:P.cyan, c2:P.green, isWin:false},
    {x:1562, w:204, name:'MoE', sub:'n', c1:P.orange, c2:P.gold, isWin:false},
  ];
  const winA = on(b, 'window', 36);
  const laySpot = (idx:number) => idx === 4 ? 1 : (blocks[idx].isWin ? mix(.82, 1, winA) : dimTo(1-winA*.65, .32));

  // Quiet layer group labels above timeline.
  ink(g, 'Layer n − 2', 228, 352, 20, base*.8, P.gloss);
  ink(g, 'Layer n − 1', 926, 352, 20, base*.8, P.gloss);
  ink(g, 'Layer n', 1532, 352, 22, base, P.green);

  // Broken residual spine segments strictly in the gaps between blocks (ZERO line crossing any label!).
  g.line([92, MIDY, 122, MIDY], P.axis, 1.8, base*.75, true, true);
  for (let i = 0; i < blocks.length-1; i++) {
    const x0 = blocks[i].x+blocks[i].w+2, x1 = blocks[i+1].x-2;
    g.line([x0, MIDY, x1, MIDY], P.axis, 1.8, base*.75, x1-x0 >= 40, true);
  }
  g.line([1768, MIDY, 1800, MIDY], P.axis, 1.8, base*.75, true, true);
  blocks.forEach((bl, idx) => {
    const a = base*laySpot(idx);
    gradBox(g, [bl.x, PY, bl.w, PH], bl.c1, bl.c2, a, {dir:'x', fillAlpha:.90, edge:P.white, st:1.4, main:true});
    tex(g, `\\text{${bl.name}}_{${bl.sub}}`, bl.x+bl.w/2, MIDY, 26, {a, color:P.bg});
  });
  surroundingRect(g, [1290, PY-8, 248, PH+16], P.green, on(b, 'prefetch', 32)*.88, 1.6);

  // Crisp matte Pre-MoE tap point x'_{n-2} right between Attn_{n-2} and MoE_{n-2}!
  const tapX = 378, tapY = PY+PH/2;
  const tapA = on(b, 'taps', 30);
  if (tapA > .005) {
    g.dot(tapX, tapY, 9, P.gold, tapA, true);
    g.dot(tapX, tapY, 3.5, P.white, tapA);
    tex(g, vXp, tapX-12, PY+PH+34, 28, {align:'right', a:on(b, 'xprime', 18), write:on(b, 'xprime', 36)});
    ink(g, 'Pre-MoE Tap', tapX-12, PY+PH+74, 20, on(b, 'premoe', 24), P.gold, 'right');
  }

  // Sweeping matte Lookahead Arc overhead: x'_{n-2} → RMSNorm_n → Indexer_n → Attn_n!
  const arcT = ramp(f, at(b, 'taps'), 78);
  const rmsX = 804, rmsY = 232;
  const idxX = 1130, idxY = 232, idxW = 216, idxH = 64;
  const leg1:XY[] = Array.from({length:28}, (_, i) => bez([tapX, tapY-10], [tapX, 232], [580, rmsY], [rmsX-94, rmsY], i/27));
  const leg2:XY[] = Array.from({length:20}, (_, i) => [mix(rmsX+94, idxX-4, i/19), rmsY]);
  const leg3:XY[] = Array.from({length:22}, (_, i) => bez([idxX+idxW, rmsY], [1414, rmsY], [1414, 306], [1414, PY-6], i/21));

  if (tapA > .005) {
    g.bezier([tapX, tapY-10], [tapX, 232], [580, rmsY], [rmsX-94, rmsY], P.purple, {
      st:3, a:tapA, t:clamp(arcT*1.6), arrow:true, main:true,
    });
    stream(g, f, at(b, 'taps')+16, leg1, 84, 2, P.gold, tapA, 5);
  }
  const rmsA = on(b, 'rmsnorm', 30);
  const runA = on(b, 'runs', 30);
  if (rmsA > .005) {
    gradBox(g, [rmsX-88, rmsY-26, 176, 52], P.purple, P.magenta, rmsA, {dir:'x', fillAlpha:.90, edge:P.white, st:1.4, main:true});
    tex(g, '\\text{RMSNorm}_{n}', rmsX, rmsY, 22, {a:rmsA, color:P.white});
    g.line([rmsX+90, rmsY, mix(rmsX+90, idxX-6, runA), rmsY], P.gold, 2.6, runA, true);
    stream(g, f, at(b, 'runs')+10, leg2, 56, 1, P.gold, runA, 5);
  }
  if (runA > .005) {
    gradBox(g, [idxX, idxY-idxH/2, idxW, idxH], P.purple, P.magenta, runA, {dir:'x', fillAlpha:.90, edge:P.white, st:1.4, main:true});
    ink(g, 'Layer n Indexer', idxX+idxW/2, idxY-12, 20, runA, P.white, 'center', 'anchor', 700);
    ink(g, '第 n 层索引器', idxX+idxW/2, idxY+18, 20, runA*.94, P.white);
    g.bezier([idxX+idxW, rmsY], [1414, rmsY], [1414, 306], [1414, PY-6], P.gold, {
      st:2.8, a:runA, t:ramp(f, at(b, 'runs')+12, 48), arrow:true,
    });
    stream(g, f, at(b, 'runs')+24, leg3, 70, 2, P.gold, runA, 5);
  }

  // Bottom Scheduling Window: crisp Manim curly brace spanning 2 MoE + 1 Attn!
  const WX0 = 428, WX1 = 1160, WW = WX1-WX0;
  if (winA > .005) {
    braceH(g, WX0, WX1, 476, 1, P.gold, winA, 20);
    ink(g, '宽裕重叠调度窗 (2 MoE + 1 Attn)', (WX0+WX1)/2, 526, 24,
      Math.max(winA, on(b, 'twomoe', 30)), P.gold);

    // Parallel overlapped luminous bar 1: Indexing + EP Comm.
    const ovA = on(b, 'overlap', 36);
    gradBox(g, [WX0, 578, WW, 46], P.purple, P.magenta, ovA, {dir:'x', fillAlpha:.86, edge:P.white, st:1.35, main:true});
    ink(g, '索引与专家通信重叠 (Indexer + EP Comm)', (WX0+WX1)/2, 601, 22, ovA, P.white, 'center', 'anchor', 700);

    // Parallel overlapped luminous bar 2: Async KV Prefetch (Host DRAM / NVMe SSD).
    const preA = on(b, 'async', 36);
    gradBox(g, [WX0, 654, WW, 50], P.cyan, P.green, preA, {dir:'x', fillAlpha:.90, edge:P.white, st:1.4, main:true});
    ink(g, '异步 KV 预取 (Host DRAM / SSD)', (WX0+WX1)/2, 679, 22, preA, P.bg, 'center', 'anchor', 700);

    // Clean delivery arc arriving BEFORE Attn_n starts!
    const delA = on(b, 'prefetch', 36);
    const delP:XY[] = Array.from({length:24}, (_, i) => bez([WX1+6, 679], [1414, 679], [1414, 576], [1414, PY+PH+8], i/23));
    g.bezier([WX1+6, 679], [1414, 679], [1414, 576], [1414, PY+PH+8], P.green, {
      st:2.8, a:delA, t:ramp(f, at(b, 'prefetch'), 48), arrow:true, main:true,
    });
    stream(g, f, at(b, 'prefetch')+16, delP, 80, 2, P.green, delA, 5.5);

    const offA = on(b, 'kv', 24);
    check(g, 1466, 668, 22, P.green, offA);
    ink(g, 'Off Critical Path', 1498, 668, 22, offA, P.green, 'left');
    ink(g, '移出解码关键路径', 1498, 704, 20, offA, P.gloss, 'left');
  }

  // Concise bottom line directly on pure black.
  ink(g, '算法与存储层协同', 960, 816, 22, on(b, 'kv', 28), P.gloss);
}

// ── 2.12 · Organic Evolution from MSA2 Core to Full-Model Architecture ──────
// Pure causal mathematical widening into full-model architecture.
export function multimodal(g:Stage, b:Clock) {
  const f = b.frame, base = clamp(f/20);
  const widen = on(b, 'act3', 54);
  const cx = mix(960, 444, widen), cy = 456;

  // MSA2 matte nucleus + 4 clean matte geometric orbital rings (NO neon glow, NO slide title!).
  const R_CORE = 80;
  const R_SAT = 54;
  const R_ORBX = mix(520, 218, widen), R_ORBY = mix(204, 202, widen);
  const orbPts:XY[] = Array.from({length:81}, (_, i) => {
    const q = i/80*2*Math.PI;
    return [cx+R_ORBX*Math.cos(q), cy+R_ORBY*Math.sin(q)];
  });
  g.path(orbPts, P.axis, 1.4, .48*base, true, true);
  g.poly(arc(cx, cy, R_CORE, 0, 2*Math.PI, 48), {fill:P.blue, fill2:P.cyan, a:base, fillAlpha:.18, main:false});
  g.path(arc(cx, cy, R_CORE, 0, 2*Math.PI, 64), P.cyan, 2.6, base, true);
  ink(g, 'MSA2', cx, cy-10, 36, base, P.white, 'center', 'anchor', 700);
  ink(g, '68 Layers', cx, cy+26, 20, base, P.lightCyan);

  const builtA = on(b, 'built', 36);
  const sats = [
    {ang:-Math.PI*.75, cue:'shared', next:'blocks16', color:P.cyan, title:'Shared-KV (4×)', sub:'192-D Value', isTex:false},
    {ang:-Math.PI*.25, cue:'blocks16', next:'comp', color:P.purple, title:'Fine Blocks (8×)', sub:'16-Token Sparse', isTex:true},
    {ang:Math.PI*.25, cue:'comp', next:'look', color:P.lightCyan, title:'4× Indexer', sub:'Zero exp()', isTex:false},
    {ang:Math.PI*.75, cue:'look', next:'built', color:P.gold, title:'m = 2 Lookahead', sub:'Off Critical Path', isTex:false},
  ];
  sats.forEach((st, i) => {
    const sx = cx+R_ORBX*Math.cos(st.ang), sy = cy+R_ORBY*Math.sin(st.ang);
    const dx = sx-cx, dy = sy-cy, len = Math.hypot(dx, dy) || 1;
    const ux = dx/len, uy = dy/len;
    const lit = on(b, st.cue, 36);
    const nextOff = st.next === 'built' ? 0 : on(b, st.next, 36);
    const active = lit*(1-nextOff*.66)+builtA*.66*lit;
    const sa = Math.max(base*.24, dimTo(active, .24)*Math.max(base*.5, lit));
    const t = ramp(f, at(b, st.cue), 56);

    g.line([cx+R_CORE*ux, cy+R_CORE*uy, sx-(R_SAT+12)*ux, sy-(R_SAT+12)*uy], st.color, 1.8, sa*.8);
    matteRing(g, sx, sy, R_SAT, t, st.color, sa, .28);
    if (st.isTex) {
      tex(g, `${vBk}=16`, sx, sy, 20, {a:sa, color:P.white});
    } else {
      ink(g, i === 0 ? '4×' : i === 2 ? '0 exp' : 'm=2', sx, sy, i === 0 ? 22 : 20, sa, P.white, 'center', 'number', 700);
    }
    const ly = sy+(st.ang < 0 ? -92 : 92);
    ink(g, st.title, sx, ly, 20, sa, st.color);
    ink(g, st.sub, sx, ly+(st.ang < 0 ? -30 : 30), 20, sa*(1-widen*.35), P.gloss);
  });

  // Right: Organic widening into 4 iconic matte architectural primitives with spotlight dimming!
  if (widen <= .005) return;
  const targets = [
    {cue:'vision', next:'muon', y:214, color:P.green, en:'Native Multimodal Vision', zh:'原生视觉时空压缩'},
    {cue:'muon', next:'routing', y:376, color:P.purple, en:'10-Step Muon Orthogonalization', zh:'自研 10 步 Muon 优化器'},
    {cue:'routing', next:'fp4', y:538, color:P.orange, en:'Block-Wise Visual Routing', zh:'块级视觉路由与负载均衡'},
    {cue:'fp4', next:'training', y:700, color:P.gold, en:'Unified FP4 QAT (1M Context)', zh:'1M 阶段全链路 FP4 训练'},
  ];
  const GX = 1096; // Iconic matte glyph center-left X
  const LX = 1216; // Clean bilingual label X
  const allOn = on(b, 'training', 36);
  // Smooth gliding 1.5px Manim spotlight bar tracking each active pillar before `training` unifies all 4!
  const v0 = on(b, 'vision', 34), v1 = on(b, 'muon', 36), v2 = on(b, 'routing', 36), v3 = on(b, 'fp4', 36);
  if (v0 > .005 && allOn < .99) {
    const gy = mix(mix(mix(214, 376, v1), 538, v2), 700, v3);
    surroundingRect(g, [GX-22, gy-54, 676, 108], P.gold, v0*(1-allOn)*.72, 1.5);
  }

  targets.forEach((tg, i) => {
    const lit = on(b, tg.cue, 36);
    const t = ramp(f, at(b, tg.cue), 50);
    if (lit <= .005) return;
    const nextOff = tg.next === 'training' ? 0 : on(b, tg.next, 36);
    const a = lit*dimTo(1-nextOff*.64+allOn*.64, .32);
    const x0 = cx+R_ORBX+66;
    const y0 = cy+(-1.5+i)*26;

    // Clean matte curved branch from MSA2 nucleus out to each architectural pillar.
    g.bezier([x0, y0], [mix(x0, GX-22, .45), y0], [mix(x0, GX-22, .55), tg.y], [GX-22, tg.y], tg.color, {
      st:2.2, a:a*.88, t, arrow:true, main:true,
    });
    stream(g, f, at(b, tg.cue)+14, hPath([x0, y0], [GX-22, tg.y], 24), 88, 1, tg.color, a, 4.5);

    // Iconic luminous mathematical glyph directly on #000000 (no card container!):
    if (i === 0) {
      // 1) Vision: 3×3 luminous patch grid compressing smoothly toward its center!
      const comp = .5+.5*Math.sin(f*.04);
      const step = mix(24, 18, comp);
      for (let r = -1; r <= 1; r++) {
        for (let c = -1; c <= 1; c++) {
          gradBox(g, [GX+28+c*step-7, tg.y+r*step-7, 14, 14], P.cyan, P.green, a*(r === 0 && c === 0 ? 1 : .66), {
            dir:'y', fillAlpha:.88, edge:P.white, st:1.0, main:true,
          });
        }
      }
    } else if (i === 1) {
      // 2) Muon: Crisp matte orthogonal unit vectors with 90° right-angle square!
      const ang = .22*Math.sin(f*.03);
      const ux = Math.cos(ang), uy = Math.sin(ang);
      const vx = -uy, vy = ux;
      const ox = GX+12, oy = tg.y+20, L = 44;
      g.line([ox, oy, ox+L*ux, oy-L*uy], P.purple, 2.6, a, true, true);
      g.line([ox, oy, ox+L*vx, oy-L*vy], P.lightCyan, 2.6, a, true, true);
      const sq = 12;
      g.path([
        [ox+sq*ux, oy-sq*uy],
        [ox+sq*(ux+vx), oy-sq*(uy+vy)],
        [ox+sq*vx, oy-sq*vy],
      ], P.white, 1.4, a*.8);
    } else if (i === 2) {
      // 3) Visual Routing: Crisp luminous 1 → 3 balanced expert split!
      const ox = GX-4, oy = tg.y;
      [-26, 0, 26].forEach((dy, k) => {
        g.bezier([ox, oy], [ox+28, oy], [ox+30, oy+dy], [ox+58, oy+dy], P.orange, {st:2, a, arrow:false});
        gradBox(g, [ox+60, oy+dy-7, 16, 14], k === 1 ? P.gold : P.orange, k === 1 ? P.orange : P.gold, a, {
          dir:'x', fillAlpha:.90, edge:P.white, st:1.05, main:true,
        });
      });
    } else {
      // 4) Unified FP4 QAT: Crisp 4-level matte quantization staircase!
      const ox = GX-2, oy = tg.y+24;
      const pts:XY[] = [];
      for (let s = 0; s < 4; s++) {
        pts.push([ox+s*18, oy-s*15], [ox+(s+1)*18, oy-s*15]);
        g.dot(ox+(s+.5)*18, oy-s*15, 3.5, P.gold, a, true);
      }
      g.path(pts, P.gold, 2.4, a, true);
    }

    ink(g, tg.en, LX, tg.y-14, 24, a, P.white, 'left', 'anchor', 700);
    ink(g, tg.zh, LX, tg.y+20, 20, a, P.gloss, 'left');
  });
}
