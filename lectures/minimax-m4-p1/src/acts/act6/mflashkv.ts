// Pure 3B1B matte scenes for §3.3.2 MFlashKV SSD Offloading (Fig 11, Scenes 4–6).
import {
  P, at, bead, braceH, check, clamp, cross, cycle, dimTo, ease, hPath, ink, matte, mix, mono, off,
  on, sPath, stream, surround, tex, trace, type Draw, type XY,
} from './kit';

// ── 6.4 mflashkv_ssd_hierarchy_fig11 ─────────────────────────────────────────
export const hierarchy:Draw = (g, b) => {
  const f = b.frame;
  const intro = clamp(f/22);

  const pressOn = on(b, 'pressure', 36);
  const overOn = on(b, 'overflow', 38);
  const tierOn = on(b, 'tier', 44);
  const coldOn = on(b, 'cold', 44);
  const ssdOn = on(b, 'ssd', 40);
  const hotOn = on(b, 'hot', 36);
  const idxOn = on(b, 'index', 34);
  const pinOn = on(b, 'pin', 34);
  const cacheOn = on(b, 'cache', 34);
  const scaleOn = on(b, 'scale', 42);

  // Quiet top concept + faint empirical citation (no box, no pill).
  ink(g, 'MFlashKV: Model–Storage Co-Design', 960, 92, 34, Math.max(intro*.5, tierOn), P.white);
  ink(g, 'Fig 11 (§3.3.2)', 1760, 82, 18, .40*Math.max(intro*.4, tierOn), P.gloss, 'right', 'source');

  // ── UPPER TIER: Compact Accelerator HBM Slab (x=540..1380, y=190..310) ──
  const HX = 540, HY = 194, HW = 840, HH = 112;
  const hbmA = Math.max(intro*.6, pressOn);
  ink(g, 'Accelerator HBM', HX-26, HY+HH/2-14, 24, hbmA, P.cyan, 'right', 'anchor', 700);
  ink(g, '紧俏高带宽显存', HX-26, HY+HH/2+20, 20, hbmA*.8, P.gloss, 'right');

  // Early overflow state: cold KV blocks crowd past HBM right edge before MFlashKV offloads them!
  const spillA = pressOn*(1-tierOn);
  if (spillA > .005) {
    const numBlocks = 11;
    const bw = 92;
    for (let i = 0; i < numBlocks; i++) {
      const bx = HX+12+i*(bw+6);
      const isSpill = bx+bw > HX+HW;
      const colFill = isSpill ? P.coral : P.blue;
      const ba = spillA*clamp((pressOn*1.3)-i*.08)*(isSpill ? overOn : 1);
      matte(g, [bx, HY+16, bw, HH-32], colFill, ba, {fillAlpha:.80, main:true});
    }
    if (overOn > .05) {
      g.line([HX+HW, HY-18, HX+HW, HY+HH+22], P.coral, 2.5, overOn*spillA, false, false, true);
      ink(g, 'HBM Overflow (显存溢出)', HX+HW+20, HY-26, 22, overOn*spillA, P.coral, 'left');
    }
  }

  // Crisp HBM outer boundary.
  surround(g, [HX, HY, HW, HH], P.cyan, hbmA, {st:2, main:true});

  // Three compact hot structures inside HBM once MFlashKV engages.
  if (tierOn > .005) {
    const settle = on(b, 'scale', 48);
    const wIdx = 220, wPin = 270, wCache = HW-wIdx-wPin-24;
    const x0 = HX+6, x1 = x0+wIdx+6, x2 = x1+wPin+6;
    const by = HY+10, bh = HH-20;

    // Spotlight dimming across the 3 hot tiers (1.0 active vs 0.24 neighbors), settling cleanly at `scale`.
    const fIdx = Math.max(idxOn*(1-pinOn*.75), settle);
    const fPin = Math.max(pinOn*(1-cacheOn*.75), settle);
    const fCache = Math.max(cacheOn, settle);

    const aIdx = tierOn*dimTo(fIdx, .24);
    const aPin = tierOn*dimTo(fPin, .24);
    const aCache = tierOn*dimTo(fCache, .24);

    matte(g, [x0, by, wIdx, bh], P.gold, aIdx, {fillAlpha:.86, main:true});
    ink(g, '4× Indices', x0+wIdx/2, by+bh/2-12, 22, aIdx, P.bg, 'center', 'anchor', 700);
    ink(g, '压缩 4× 索引', x0+wIdx/2, by+bh/2+18, 20, aIdx, P.bg);

    matte(g, [x1, by, wPin, bh], P.cyan, aPin, {fillAlpha:.84, main:true});
    ink(g, 'Sink + Local', x1+wPin/2, by+bh/2-12, 22, aPin, P.bg, 'center', 'anchor', 700);
    ink(g, '常驻首块与局部块', x1+wPin/2, by+bh/2+18, 20, aPin, P.bg);

    matte(g, [x2, by, wCache, bh], P.blue, aCache, {fillAlpha:.84, main:true});
    ink(g, 'Hot KV Cache', x2+wCache/2, by+bh/2-12, 22, aCache, P.white, 'center', 'anchor', 700);
    ink(g, '热点历史缓存', x2+wCache/2, by+bh/2+18, 20, aCache, P.white);

    // Gliding 1.5px gold SurroundingRectangle tracking the currently narrated HBM tier.
    const spotIdx = idxOn*(1-pinOn);
    const spotPin = pinOn*(1-cacheOn);
    const spotCache = cacheOn*(1-settle);
    if (spotIdx > .05) surround(g, [x0-3, by-3, wIdx+6, bh+6], P.gold, spotIdx*tierOn, {st:1.5});
    if (spotPin > .05) surround(g, [x1-3, by-3, wPin+6, bh+6], P.gold, spotPin*tierOn, {st:1.5});
    if (spotCache > .05) surround(g, [x2-3, by-3, wCache+6, bh+6], P.gold, spotCache*tierOn, {st:1.5});

    // Top curly brace summarizing HBM working set.
    braceH(g, HX, HX+HW, HY-10, -1, P.cyan, hotOn);
    ink(g, 'Compact Hot Working State (仅驻三样热态)', 960, HY-44, 22, hotOn, P.lightCyan);
  }

  // ── VERTICAL ASYNC PREFETCH & OFFLOAD LANES (y=310..560) ──
  const SY = 556, SH = 188, SX = 230, SW = 1460;
  if (coldOn > .005) {
    const laneXs = [640, 820, 1020, 1200, 1320];
    // Subtle matte flow ribbon connecting SSD expanse up into HBM Hot KV Cache.
    g.zoomRibbon([SX+120, SX+SW-120, SY-4], [HX+HW-340, HX+HW-16, HY+HH+4], P.green,
      {line:P.green, st:1.2, a:.75*Math.max(coldOn, ssdOn), fillAlpha:.12, t:Math.max(coldOn, ssdOn), main:true});

    laneXs.forEach((lx, i) => {
      const topX = mix(HX+510, HX+HW-44, i/(laneXs.length-1));
      const botX = mix(SX+240, SX+SW-240, i/(laneXs.length-1));
      const upPath = sPath([botX, SY-6], [topX, HY+HH+8], 24);
      g.path(trace(upPath, ssdOn), P.green, 1.5, .45*ssdOn);
      // Lively matte prefetch beads gliding UP from SSD into HBM just before attention fires!
      if (ssdOn > .1) {
        stream(g, f, at(b, 'ssd')+i*14, upPath, 76, 2, P.green, ssdOn, 5.2);
      }
    });
    ink(g, 'Async 4 KiB Prefetch', 1520, 428, 22, Math.max(ssdOn*.7, scaleOn), P.green);
    ink(g, '两层前瞻异步预取', 1520, 462, 20, scaleOn, P.gloss);
  }

  // ── LOWER TIER: Vast Local / Remote SSD Pool (x=230..1690, y=556..744) ──
  if (coldOn > .005) {
    const cols = 12, rows = 3, pad = 10;
    const cw = (SW-pad*(cols+1))/cols;
    const ch = (SH-pad*(rows+1))/rows;
    const ssdA = Math.max(coldOn*.75, ssdOn);

    surround(g, [SX, SY, SW, SH], P.green, ssdA, {st:2, main:true});
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const bx = SX+pad+c*(cw+pad);
        const by = SY+pad+r*(ch+pad);
        const reveal = clamp(coldOn*1.4-(c*.04+r*.08));
        // Subtle wave of active cold-block fetches across the SSD pool.
        const activePulse = .5+.5*Math.sin(f*.05+c*.7+r*1.9);
        const isFetched = (c+r*5)%7 === 0 && ssdOn > .2;
        matte(g, [bx, by, cw, ch], P.green, ssdA*reveal,
          {fillAlpha:isFetched ? mix(.26, .74, activePulse*ssdOn) : .22+.10*activePulse, line:P.green, st:1, main:true});
      }
    }

    ink(g, 'Local / Remote SSD Pool', 960, SY+SH+36, 26, ssdA, P.green, 'center', 'anchor', 700);
    ink(g, '本地与远端 SSD 池  突破 HBM 并发上限 (372 TB)', 960, SY+SH+72, 22,
      Math.max(ssdA*.55, scaleOn), P.gloss);
  }
};

// ── 6.5 mflashkv_early_fetch_dedup_4kib ──────────────────────────────────────
export const planner:Draw = (g, b) => {
  const f = b.frame;
  const intro = clamp(f/22);

  const lookOn = on(b, 'look', 32);
  const eqOn = on(b, 'eq', 34);
  const idsOn = on(b, 'ids', 36);
  const dedupT = on(b, 'dedup', 54);
  const hitOn = on(b, 'hit', 42);
  const resOn = on(b, 'reserve', 46);
  const pageOn = on(b, 'page', 40);
  const warmOn = on(b, 'warm', 38);
  const lateOn = on(b, 'late', 38);
  const waitOn = on(b, 'wait', 36);
  const exactOn = on(b, 'exact', 32);

  // Floating centered LaTeX lookahead equation at top (zero header bar, zero static write floor).
  const topTex = `\\text{Layer } n-2 \\;\\xrightarrow{\\text{Eq (6) Lookahead}}\\; \\text{Layer } n`;
  tex(g, topTex, 960, 108, 34, {a:1, write:lookOn});
  ink(g, '两层前瞻选块规划器', 960, 160, 22, eqOn, P.gloss);

  // Horizontal transformation flow directly on pure black:
  // Col 1 (x=210): Raw Multi-Query Block IDs
  // Col 2 (x=640): Deduplicated Unique IDs
  // Col 3 (x=1040): HBM Cache Hit / Miss Resolver
  // Col 4 (x=1440): Protected 4 KiB HBM Slots (for Misses only)
  const rawIds = [
    {id:'#14', y:260, uniq:1, col:P.cyan},
    {id:'#07', y:330, uniq:0, col:P.cyan},
    {id:'#14', y:400, uniq:1, col:P.cyan},
    {id:'#29', y:470, uniq:2, col:P.gold},
    {id:'#07', y:540, uniq:0, col:P.cyan},
    {id:'#42', y:610, uniq:3, col:P.gold},
  ];
  const uniqY = [290, 385, 480, 575];
  const uniqLabels = ['#07', '#14', '#29', '#42'];
  const isHit = [true, true, false, false];

  const col1X = 240, col2X = 630, col3X = 1010, col4X = 1430;
  const tw = 112, th = 48;

  // Stage 1: Raw Query IDs.
  const aIds = Math.max(intro*.45, idsOn);
  ink(g, 'Query Selections', col1X+tw/2, 214, 22, aIds, P.white);
  rawIds.forEach((r, idx) => {
    const ra = aIds*clamp(aIds*1.5-idx*.10)*dimTo(1-dedupT*.45, .42);
    matte(g, [col1X, r.y-th/2, tw, th], P.blue, ra, {fillAlpha:.78, main:true});
    mono(g, r.id, col1X+tw/2, r.y, 22, ra, P.white);

    // Smooth S-curve merging duplicate IDs into unique column!
    if (dedupT > .005) {
      const p = hPath([col1X+tw+4, r.y], [col2X-6, uniqY[r.uniq]], 24);
      g.path(trace(p, dedupT), P.lightCyan, 1.8, .70*dedupT);
      if (dedupT < .95) bead(g, p, dedupT, P.cyan, dedupT, 5);
    }
  });

  // Stage 2: Deduplicated Unique IDs.
  if (dedupT > .005) {
    ink(g, 'Deduplicate', col2X+tw/2, 214, 22, dedupT, P.lightCyan);
    uniqLabels.forEach((lbl, j) => {
      const y = uniqY[j];
      const a = dedupT*dimTo(1-hitOn*.35, .48);
      matte(g, [col2X, y-th/2, tw, th], P.lightCyan, a, {fillAlpha:.82, main:true});
      mono(g, lbl, col2X+tw/2, y, 22, a, P.bg);

      if (hitOn > .005) {
        const p = hPath([col2X+tw+4, y], [col3X-6, y], 20);
        const c = isHit[j] ? P.cyan : P.gold;
        g.path(trace(p, hitOn), c, 2, .85*hitOn, false);
      }
    });
  }

  // Stage 3: HBM Lookup (Hits short-circuit in Cyan; Misses reserve 4 KiB slots in Gold).
  if (hitOn > .005) {
    ink(g, 'HBM Lookup', col3X+84, 214, 22, hitOn, P.cyan);
    uniqLabels.forEach((lbl, j) => {
      const y = uniqY[j];
      const hit = isHit[j];
      const boxW = 168;
      if (hit) {
        matte(g, [col3X, y-th/2, boxW, th], P.cyan, hitOn, {fillAlpha:.84, main:true});
        ink(g, `${lbl}  HBM Hit`, col3X+boxW/2, y, 20, hitOn, P.bg, 'center', 'anchor', 700);
        check(g, col3X+boxW+24, y, 13, P.green, hitOn);
      } else {
        matte(g, [col3X, y-th/2, boxW, th], P.orange, hitOn, {fillAlpha:.84, main:true});
        ink(g, `${lbl}  SSD Miss`, col3X+boxW/2, y, 20, hitOn, P.bg, 'center', 'anchor', 700);

        // Route misses cleanly to Protected 4 KiB HBM Slots!
        if (resOn > .005) {
          const p = hPath([col3X+boxW+6, y], [col4X-8, y], 20);
          g.path(trace(p, resOn), P.gold, 2.2, resOn);
          stream(g, f, at(b, 'reserve')+j*16, p, 56, 2, P.gold, resOn, 4.8);
        }
      }
    });
  }

  // Stage 4: Protected 4 KiB Page-Aligned HBM Slots.
  if (resOn > .005) {
    const slotW = 240, slotH = 56;
    ink(g, 'Protected HBM Slots', col4X+slotW/2, 424, 22, resOn, P.gold, 'center', 'anchor', 700);
    [2, 3].forEach((j, k) => {
      const y = uniqY[j];
      matte(g, [col4X, y-slotH/2, slotW, slotH], P.green, resOn, {fillAlpha:.82, main:true});
      surround(g, [col4X-5, y-slotH/2-5, slotW+10, slotH+10], P.gold, Math.max(resOn*.4, pageOn), {st:1.5});
      ink(g, `${uniqLabels[j]}  4 KiB Page`, col4X+slotW/2, y, 22, resOn, P.bg, 'center', 'anchor', 700);
      if (k === 1 && pageOn > .005) {
        braceH(g, col4X, col4X+slotW, y+slotH/2+14, 1, P.gold, pageOn);
        ink(g, '统一 4 KiB 页', col4X+slotW/2, y+slotH/2+48, 20, pageOn, P.gold);
      }
    });
  }

  // Bottom companion mechanisms floating cleanly without cards (y=730..820).
  g.line([240, 706, 1680, 706], P.axis, 1, .28*Math.max(warmOn, lateOn));
  if (warmOn > .005) {
    const wx = 260, wy = 768;
    matte(g, [wx, wy-22, 168, 44], P.purple, warmOn, {fillAlpha:.80, main:true});
    ink(g, 'Prefill', wx+84, wy, 20, warmOn, P.white);
    g.line([wx+176, wy, wx+276, wy], P.cyan, 2.2, warmOn, true);
    matte(g, [wx+284, wy-22, 210, 44], P.blue, warmOn, {fillAlpha:.80, main:true});
    ink(g, 'Warm Decode Cache', wx+389, wy, 20, warmOn, P.white);
    ink(g, '预填充预热解码缓存', wx+245, wy+46, 20, warmOn*.85, P.gloss);
  }
  if (lateOn > .005) {
    const lx = 1020, ly = 768;
    matte(g, [lx, ly-22, 186, 44], P.orange, lateOn, {fillAlpha:.80, main:true});
    ink(g, 'Late SSD Read', lx+93, ly, 20, lateOn, P.bg);
    g.line([lx+194, ly, lx+294, ly], P.gold, 2.2, waitOn, true);
    matte(g, [lx+302, ly-22, 236, 44], P.green, Math.max(lateOn*.4, waitOn), {fillAlpha:.84, main:true});
    ink(g, 'Safe Wait (Exact)', lx+420, ly, 20, Math.max(lateOn*.4, waitOn), P.bg, 'center', 'anchor', 700);
    check(g, lx+562, ly, 15, P.green, exactOn);
    ink(g, '只等不改选块  数学无损', lx+278, ly+46, 20, Math.max(waitOn*.6, exactOn), P.green);
  }
};

// ── 6.6 mflashkv_gpu_driven_async_io ─────────────────────────────────────────
export const asyncIO:Draw = (g, b) => {
  const f = b.frame;
  const intro = clamp(f/22);

  const gpuOn = on(b, 'gpu', 32);
  const cpuOn = on(b, 'cpu', 34);
  const pollOn = on(b, 'poll', 38);
  const idxOn = on(b, 'idx', 34);
  const subOn = on(b, 'submit', 36);
  const readOn = on(b, 'read', 44);
  const exitOn = on(b, 'exit', 34);
  const modOn = on(b, 'model', 40);
  const attnOn = on(b, 'attn', 36);
  const compOn = on(b, 'complete', 36);
  const visOn = on(b, 'visible', 34);
  const zeroOn = on(b, 'zero', 34);

  // Quiet top conceptual anchor + subtle citation (zero slide header bar).
  ink(g, 'GPU-Driven Async I/O (Zero Per-I/O CPU Work)', 960, 96, 32, Math.max(intro*.5, gpuOn), P.white);
  ink(g, 'Fig 11 (§3.3.2)', 1760, 82, 18, .40*Math.max(intro*.4, gpuOn), P.gloss, 'right', 'source');

  // Four crisp horizontal execution tracks directly on pure black.
  // Swimlane dividers sit cleanly BETWEEN lanes (never slicing through text blocks!).
  const X0 = 360, X1 = 1710;
  const ys = [232, 376, 520, 664];
  const BH = 64;
  const labels = [
    {en:'Main Stream', zh:'主计算流', c:P.lightCyan},
    {en:'Indexer Stream', zh:'索引流', c:P.purple},
    {en:'I/O Stream', zh:'控制流', c:P.gold},
    {en:'Async SSD I/O', zh:'异步 SSD 读', c:P.green},
  ];
  const trackA = Math.max(intro*.55, gpuOn);
  ys.forEach((y, i) => {
    if (i < ys.length-1) {
      const divY = (y+ys[i+1])/2;
      g.line([X0, divY, X1, divY], P.axis, 1.2, .34*trackA, false, i === 0 || i === 2);
    }
    ink(g, labels[i].en, X0-26, y-12, 22, trackA, labels[i].c, 'right', 'anchor', 700);
    ink(g, labels[i].zh, X0-26, y+18, 20, trackA*.8, P.gloss, 'right');
  });

  // Track 1: Main Stream (Attn n-2, MoE n-2, Attn n-1, MoE n-1, Attn n).
  const mainBlocks = [
    {x:X0+16, w:210, label:'Attn', sub:'n-2', c:P.lightCyan},
    {x:X0+236, w:210, label:'MoE', sub:'n-2', c:P.purple},
    {x:X0+462, w:270, label:'Attn', sub:'n-1', c:P.lightCyan},
    {x:X0+742, w:270, label:'MoE', sub:'n-1', c:P.purple},
    {x:X0+1124, w:210, label:'Attn', sub:'n', c:P.lightCyan},
  ];
  mainBlocks.forEach((mb, idx) => {
    const isTarget = idx === 4;
    const isMid = idx === 2 || idx === 3;
    const boost = isTarget ? Math.max(.55, attnOn) : isMid ? Math.max(.65, modOn) : .85;
    const a = trackA*boost;
    matte(g, [mb.x, ys[0]-BH/2, mb.w, BH], mb.c, a, {fillAlpha:.84, main:true});
    ink(g, mb.label, mb.x+mb.w/2-24, ys[0], 22, a, mb.c === P.lightCyan ? P.bg : P.white, 'right', 'anchor', 700);
    tex(g, mb.sub, mb.x+mb.w/2-14, ys[0], 22, {a, color:mb.c === P.lightCyan ? P.bg : P.white, align:'left'});
  });

  // Track 2: Indexer Stream (Idx n completes at end of Layer n-2).
  const idxX = X0+240, idxW = 206;
  const aIdx = Math.max(trackA*.5, idxOn);
  matte(g, [idxX, ys[1]-BH/2, idxW, BH], P.purple, aIdx, {fillAlpha:.86, main:true});
  ink(g, 'Idx', idxX+idxW/2-14, ys[1], 22, aIdx, P.white, 'right', 'anchor', 700);
  tex(g, 'n', idxX+idxW/2-4, ys[1], 24, {a:aIdx, color:P.gold, align:'left'});

  // Strict non-overlapping handoff at `split`: old polling fades completely to 0 BEFORE new Submit/Complete fade in!
  const splitF = at(b, 'split');
  const splitFadeOut = clamp(1-(f-splitF)/18);
  const splitFadeIn = ease((f-(splitF+28))/24);
  const oldPollA = Math.max(cpuOn*.6, pollOn)*splitFadeOut;
  const subX = X0+452, subW = 104;
  const compX = X0+998, compW = 116;
  if (oldPollA > .005) {
    matte(g, [subX, ys[2]-BH/2, compX+compW-subX, BH], P.coral, oldPollA, {fillAlpha:.38, line:P.coral, st:1.8, main:true});
    ink(g, 'Resident Polling Kernel (常驻轮询占算力)', (subX+compX+compW)/2, ys[2], 22, oldPollA, P.coral);
    cross(g, X0+220, ys[2], 14, P.coral, cpuOn*splitFadeOut);
    ink(g, 'CPU Polling', X0+250, ys[2], 20, cpuOn*splitFadeOut, P.coral, 'left');
  }

  // Track 3 (MFlashKV Split): Two brief kernels — Submit (exits immediately) & Complete (verifies visibility).
  if (splitFadeIn > .005) {
    const aSub = Math.max(splitFadeIn*.6, subOn);
    const aComp = Math.max(splitFadeIn*.5, compOn);

    // Brief Submit kernel right after Idx n!
    matte(g, [subX, ys[2]-BH/2, subW, BH], P.gold, aSub, {fillAlpha:.90, main:true});
    if (subOn > .05) {
      surround(g, [subX-4, ys[2]-BH/2-4, subW+8, BH+8], P.gold, subOn*(1-compOn*.65), {st:1.5});
    }
    ink(g, 'Submit', subX+subW/2, ys[2], 20, aSub, P.bg, 'center', 'anchor', 700);
    // Vertical dashed trigger from Idx n -> Submit.
    g.line([idxX+idxW, ys[1]+BH/2+4, subX+10, ys[2]-BH/2-4], P.gold, 2, aSub, true, false, true);

    // Immediate Exit indicator!
    if (exitOn > .005) {
      g.bezier([subX+subW, ys[2]-14], [subX+subW+34, ys[2]-46], [subX+subW+72, ys[2]-46], [subX+subW+104, ys[2]-42],
        P.gold, {st:2, a:exitOn, t:exitOn, arrow:true});
      ink(g, 'Exits Immediately (发完即退)', subX+subW+116, ys[2]-42, 20, exitOn, P.gold, 'left');
    }

    // Vast empty idle stretch on I/O Stream proving zero resident polling!
    ink(g, 'Zero Resident Polling (零常驻轮询核)', (subX+subW+compX)/2, ys[2]+12, 22,
      Math.max(exitOn*.7, zeroOn), P.gloss);

    // Brief Complete kernel right before Attn n!
    matte(g, [compX, ys[2]-BH/2, compW, BH], P.green, aComp, {fillAlpha:.90, main:true});
    if (compOn > .05) {
      surround(g, [compX-4, ys[2]-BH/2-4, compW+8, BH+8], P.gold, compOn, {st:1.5});
    }
    ink(g, 'Complete', compX+compW/2, ys[2], 20, aComp, P.bg, 'center', 'anchor', 700);
    // Vertical dashed trigger from Complete -> Attn n!
    g.line([compX+compW, ys[2]-BH/2-4, X0+1124, ys[0]+BH/2+4], P.green, 2.2, Math.max(aComp*.6, visOn), true, false, true);
    if (visOn > .005) {
      // Positioned cleanly to the right of Complete in open air (zero arrow crossings!).
      ink(g, 'Visible in HBM', compX+compW+26, ys[2], 20, visOn, P.green, 'left');
    }
  }

  // Track 4: Async SSD I/O gliding cleanly under Layer n-1 (Attn n-1 + MoE n-1)!
  if (readOn > .005) {
    const ioX = subX+subW-10;
    const ioW = compX-ioX+10;
    const growW = ioW*readOn;
    matte(g, [ioX, ys[3]-BH/2, growW, BH], P.green, readOn, {fillAlpha:.80, main:true});
    ink(g, 'Async SSD Read (Local / Remote KV)', ioX+growW/2, ys[3], 22, clamp((readOn-.35)/.4), P.bg, 'center', 'anchor', 700);

    // Vertical handoff arrows: Submit -> Async SSD Read, Async SSD Read -> Complete.
    g.line([subX+subW/2, ys[2]+BH/2+4, ioX+18, ys[3]-BH/2-4], P.gold, 2, readOn, true);
    g.line([ioX+ioW-18, ys[3]-BH/2-4, compX+compW/2, ys[2]+BH/2+4], P.green, 2, compOn, true);

    // Crisp matte data beads gliding smoothly across the Async SSD I/O lane!
    if (readOn > .5) {
      const ioPath:XY[] = [[ioX+16, ys[3]+BH/2+14], [ioX+ioW-16, ys[3]+BH/2+14]];
      g.path(ioPath, P.green, 1.5, .45*readOn);
      stream(g, f, at(b, 'read')+20, ioPath, 64, 3, P.green, readOn, 4.8);
    }

    // Quiet bottom brace summarizing hidden latency under Layer n-1 compute.
    braceH(g, ioX, ioX+ioW, ys[3]+BH/2+26, 1, P.green, Math.max(modOn*.5, zeroOn));
    ink(g, 'Hidden Under Layer n-1 (Zero Polling & Zero CPU Overhead)', (ioX+ioX+ioW)/2, ys[3]+BH/2+66, 22,
      Math.max(modOn*.4, zeroOn), P.green);
  }
};
