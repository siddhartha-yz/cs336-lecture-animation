// Act 6.4–6.6: MFlashKV two-tier HBM/SSD hierarchy (Fig 11), Eq 6 early-fetch dedup & 4 KiB slots, GPU-driven async I/O.
import {
  P, at, bez, cell, check, clamp, cross, hCtl, hPath, heading, ink, intervals, mix, mono,
  off, on, ramp, sCtl, sPath, stream, tex, texW, type Draw, type XY,
} from './kit';

// ── 6.4 ─────────────────────────────────────────────────────────────────────
export const hierarchy:Draw = (g, b) => {
  const f = b.frame;
  const intro = clamp(f/18);
  heading(g, 'MFlashKV · Two-Tier Memory Hierarchy (Fig 11)', '模型与存储联合设计 · 热态贴身计算，冷历史直落 SSD', intro);

  const pressure = on(b, 'pressure', 36);
  const spill = on(b, 'overflow', 72);
  const tier = on(b, 'tier', 72);
  const cold = on(b, 'cold', 86);
  const ssd = on(b, 'ssd', 56);
  const hot = on(b, 'hot', 36);
  const idx = on(b, 'index', 34);
  const pin = on(b, 'pin', 34);
  const cache = on(b, 'cache', 34);
  const scale = on(b, 'scale', 36);

  // Top compute proximity rail.
  const HX = 340, HY = 186, HW = 1240, HH = 220;
  g.gradRect([560, 146, 800, 14], P.cyan, P.lightCyan, {a:.55*intro, line:P.white, st:0, glow:8*intro});
  ink(g, 'Compute Cores · 算力核心', 1384, 152, 20, intro, P.lightCyan, 'left');

  // Top Tier: Accelerator HBM frame.
  const hbmA = Math.max(intro*.65, pressure);
  g.rect([HX, HY, HW, HH], P.cyan, 2.4, hbmA, true, false, 12*hot);
  ink(g, 'Accelerator HBM · 加速卡高带宽显存', HX+24, HY+30, 26, hbmA, P.lightCyan, 'left');

  // Overflowing multi-turn KV blocks before MFlashKV disaggregates cold history to SSD.
  if (spill > 0) {
    const outA = spill*(1-cold);
    if (outA > .005) {
      for (let i = 0; i < 11; i++) {
        const bx = HX+28+i*122;
        const overflow = i >= 9;
        const by = mix(HY+92, 624+(i%2)*44, cold);
        g.gradRect([bx, by, 102, 56], overflow ? P.coral : P.blue, overflow ? P.orange : P.cyan,
          {a:.88*outA, line:overflow ? P.coral : P.white, st:1.4, glow:overflow ? 10*outA : 0});
      }
      ink(g, 'HBM Overflow · 多回合历史爆仓', HX+HW-16, HY+30, 24, outA, P.coral, 'right');
    }
  }

  // Three compact hot working states inside HBM.
  const hotSlots = [
    {x:HX+26, w:376, c1:P.cyan, c2:P.lightCyan, en:'4× Compressed Indices', zh:'4× 压缩活跃索引', a:idx},
    {x:HX+432, w:376, c1:P.gold, c2:P.orange, en:'Pinned Sink & Local', zh:'常驻首块与局部块', a:pin},
    {x:HX+838, w:376, c1:P.green, c2:P.cyan, en:'Hot Historical KV Cache', zh:'热点历史 KV 缓存', a:cache},
  ] as const;
  hotSlots.forEach(({x, w, c1, c2, en, zh, a}) => {
    if (a <= 0) return;
    intervals(g, [x, HY+66, w, 46], 6, a, {c1, c2, hi1:c1, hi2:c2, base:.38, lit:i => i < 4 ? .92 : .35, glow:8});
    ink(g, en, x+w/2, HY+138, 22, a, P.white);
    ink(g, zh, x+w/2, HY+184, 20, a, c1);
  });

  // Sweeping Part-3 S-zoomRibbon opening from compact HBM into vast SSD pool.
  if (tier > 0) {
    g.zoomRibbon([HX+20, HX+HW-20, HY+HH+2], [140, 1780, 520], P.green,
      {fill2:P.cyan, line:P.green, st:2, a:.85*tier, fillAlpha:.16, t:tier, glow:10*tier});
    // Animated hot/cold paging streams inside the funnel.
    for (let k = 0; k < 4; k++) {
      const p0:XY = [HX+240+k*260, HY+HH+4];
      const p1:XY = [280+k*440, 518];
      const lane = sPath(p0, p1, 24);
      g.path(lane, P.cyan, 1.4, .32*tier, false, true);
      stream(g, f, at(b, 'tier')+k*16, k%2 ? [...lane].reverse() : lane, 82, 2, k%2 ? P.cyan : P.green, tier, 5);
    }
    ink(g, 'Hot Working Set in HBM · 高频热态贴近计算', 960, 462, 26, hot, P.lightCyan);
  }

  // Bottom Tier: Vast Local / Remote SSD Pool.
  const SX = 140, SY = 522, SW = 1640, SH = 248;
  if (cold > 0) {
    g.rect([SX, SY, SW, SH], P.green, 2.4, cold, true, false, 10*ssd);
    ink(g, 'Local / Remote SSD Pool · 本地与远端固态硬盘池', SX+28, SY+34, 28, Math.max(cold*.7, ssd), P.green, 'left');
    // Three deep rows of cold multi-turn session KV histories.
    for (let r = 0; r < 3; r++) {
      const rowA = ramp(f, at(b, 'cold')+r*18, 50);
      intervals(g, [SX+28, SY+68+r*54, SW-56, 38], 24, rowA, {
        c1:P.blue, c2:P.green, hi1:P.green, hi2:P.cyan, base:.32,
        lit:i => ((i+r*5)%7 === 0 ? .82*ssd : .2*ssd), glow:6,
      });
    }
  }

  // Bottom takeaways.
  if (ssd > 0) {
    ink(g, 'Complete Multi-Turn Histories on SSD · 完整冷历史直落 SSD', 140, 824, 24, ssd, P.green, 'left');
  }
  if (scale > 0) {
    check(g, 1140, 824, 22, P.lightCyan, scale);
    ink(g, 'Concurrency Decoupled from HBM · 并发突破 HBM 上限', 1170, 824, 24, scale, P.lightCyan, 'left');
  }
};

// ── 6.5 ─────────────────────────────────────────────────────────────────────
export const planner:Draw = (g, b) => {
  const f = b.frame;
  const intro = clamp(f/18);
  heading(g, 'MFlashKV · Early-Fetch Dedup & 4 KiB Slots', '基于 Eq 6 提前两层去重规划与统一 4 KiB 受保护槽位', intro);

  const look = on(b, 'look', 34);
  const eq = on(b, 'eq', 36);
  const ids = on(b, 'ids', 34);
  const dedup = on(b, 'dedup', 66);
  const hit = on(b, 'hit', 36);
  const reserve = on(b, 'reserve', 44);
  const page = on(b, 'page', 42);
  const warm = on(b, 'warm', 36);
  const late = on(b, 'late', 32);
  const wait = on(b, 'wait', 32);
  const exact = on(b, 'exact', 32);

  // Top 2-layer lookahead arc rail: Layer n-2 -> Layer n-1 -> Layer n.
  const RY = 172, X_L0 = 260, X_L1 = 960, X_L2 = 1660;
  g.line([160, RY, 1760, RY], P.axis, 2, intro, false, true);
  [[X_L0, 'n - 2', P.gold], [X_L1, 'n - 1', P.gloss], [X_L2, 'n', P.cyan]].forEach(([x, lx, c]) => {
    g.dot(x as number, RY, 8, c as string, intro, true, 8*look);
    tex(g, `\\text{Layer } ${lx}`, x as number, RY+30, 24, {a:intro, color:c as string});
  });
  if (look > 0) {
    g.bezier([X_L0+10, RY-8], [X_L0+360, 128], [X_L2-360, 128], [X_L2-10, RY-8], P.gold,
      {st:3, a:look, t:look, arrow:true, glow:10*look, main:true});
    ink(g, 'Eq 6 · 2-Layer Lookahead · 两层前瞻选块', 1760, 96, 24, Math.max(look*.6, eq), P.gold, 'right');
  }

  // Left: Multi-query selected block IDs flowing through deduplication S-lanes.
  const Q_YS = [302, 396, 490, 584];
  const Q_IDS = ['12', '27', '12', '41'];
  const TARGET_Y = [334, 450, 334, 566]; // both 12s merge into row 0 (HBM Hit), 27->row 1, 41->row 2
  const QX0 = 156, QX1 = 560;

  ink(g, 'Multi-Query IDs · 多查询选块', QX0+72, 254, 22, Math.max(intro*.4, ids), P.gloss);
  ink(g, 'Deduplicate & Resolve · 去重判命中', QX1+72, 254, 22, Math.max(intro*.25, dedup), P.lightCyan);

  Q_IDS.forEach((val, i) => {
    const isHit = val === '12';
    const qA = Math.max(intro*.35, ids);
    const y0 = Q_YS[i], y1 = TARGET_Y[i];
    // Source ID chip.
    cell(g, [QX0, y0-24, 144, 48], isHit ? P.blue : P.purple, isHit ? P.cyan : P.magenta, '', qA, {glow:4*qA});
    mono(g, `Blk ${val}`, QX0+72, y0, 22, qA, P.bg);

    // S-curve merge lane into deduplicated column.
    if (dedup > 0) {
      const [p0, c1, c2, p1] = hCtl([QX0+146, y0], [QX1, y1]);
      const colLane = isHit ? P.green : P.gold;
      g.bezier(p0, c1, c2, p1, colLane, {st:2.6, a:.85*dedup, t:dedup, arrow:i !== 2, glow:8*dedup});
      const lanePts = hPath([QX0+146, y0], [QX1, y1], 24);
      stream(g, f, at(b, 'dedup')+i*14, lanePts, 70, 2, colLane, dedup, 5);
    }
  });

  // Deduplicated unique block nodes (3 distinct IDs: 12 Hit, 27 Miss, 41 Miss).
  if (dedup > 0) {
    // 12 -> HBM Hit
    const hA = Math.max(dedup*.6, hit);
    cell(g, [QX1+4, TARGET_Y[0]-26, 144, 52], P.green, P.cyan, '', hA, {glow:10*hit});
    mono(g, 'Blk 12', QX1+76, TARGET_Y[0], 22, hA, P.bg);
    if (hit > 0) {
      check(g, QX1+184, TARGET_Y[0], 20, P.green, hit);
      ink(g, 'HBM Hit · 缓存命中', QX1+212, TARGET_Y[0], 22, hit, P.green, 'left');
    }
    // 27 & 41 -> Distinct Misses routed to Protected HBM Slots.
    [[TARGET_Y[1], '27', 0], [TARGET_Y[3], '41', 1]].forEach(([ty, val, idxMiss]) => {
      const y = ty as number;
      cell(g, [QX1+4, y-26, 144, 52], P.gold, P.orange, '', dedup, {glow:8*reserve});
      mono(g, `Blk ${val}`, QX1+76, y, 22, dedup, P.bg);
      if (reserve > 0) {
        const destY = 396+(idxMiss as number)*116;
        const [p0, c1, c2, p1] = hCtl([QX1+150, y], [1110, destY]);
        g.bezier(p0, c1, c2, p1, P.gold, {st:3, a:reserve, t:reserve, arrow:true, glow:10*reserve, main:true});
        const lane = hPath([QX1+150, y], [1110, destY], 24);
        stream(g, f, at(b, 'reserve')+(idxMiss as number)*20, lane, 66, 2, P.gold, reserve, 5.5);
      }
    });
    if (reserve > 0) {
      ink(g, 'Distinct Misses · 仅缺页分配', QX1+310, 646, 22, reserve, P.gold);
    }
  }

  // Right: Protected 4 KiB HBM Slot Bank.
  const SX = 1116, SY = 266, SW = 664, SH = 328;
  g.rect([SX, SY, SW, SH], P.cyan, 2.2, Math.max(intro*.35, reserve), true, false, 12*reserve);
  ink(g, 'Protected HBM Slots · 受保护显存槽位', SX+SW/2, SY+34, 26, Math.max(intro*.35, reserve), P.white);

  if (reserve > 0) {
    ['27', '41'].forEach((val, i) => {
      const sy = 362+i*116;
      intervals(g, [SX+36, sy, SW-72, 68], 8, reserve, {
        c1:P.gold, c2:P.orange, hi1:P.gold, hi2:P.yellow, base:.36, lit:() => .85, glow:10,
      });
      mono(g, `Reserved Slot · Blk ${val}`, SX+SW/2, sy+34, 24, reserve, P.bg);
    });
  }

  // 4 KiB page zoomRibbon below the slot bank.
  if (page > 0) {
    g.zoomRibbon([SX+36, SX+SW-36, SY+SH+2], [1116, 1780, 662], P.gold,
      {fill2:P.orange, line:P.gold, st:1.8, a:.82*page, fillAlpha:.14, t:page});
    intervals(g, [1116, 662, 664, 42], 16, page, {c1:P.cyan, c2:P.green, hi1:P.gold, hi2:P.green, base:.42, lit:i => i%4 === 0 ? .9 : .25, glow:8});
    ink(g, '4 KiB Unified Read & Cache Page · 统一 4 KiB 读写缓存页', 1448, 734, 22, page, P.gold);
  }

  // Bottom guarantees: Prefill warms decode cache + Late read safely waits (exact accuracy).
  if (warm > 0) {
    g.dot(168, 816, 7, P.green, warm, false, 8*warm);
    ink(g, 'Prefill Warms Decode Cache · 预填充预热解码缓存', 190, 816, 24, warm, P.green, 'left');
  }
  if (late > 0) {
    ink(g, 'Late Read →', 990, 816, 24, late, P.gloss, 'left');
  }
  if (wait > 0) {
    ink(g, 'Safe Wait · 安全等待', 1170, 816, 24, wait, P.gold, 'left');
  }
  if (exact > 0) {
    check(g, 1466, 816, 22, P.green, exact);
    ink(g, 'Exact Selection · 选块无损', 1496, 816, 24, exact, P.green, 'left');
  }
};

// ── 6.6 ─────────────────────────────────────────────────────────────────────
export const asyncIO:Draw = (g, b) => {
  const f = b.frame;
  const intro = clamp(f/18);
  heading(g, 'MFlashKV · GPU-Driven Async I/O (Fig 11)', '四轨并行异步存储引擎 · 提交核发读即退、完成核验明可见', intro);

  const gpu = on(b, 'gpu', 34);
  const cpu = on(b, 'cpu', 32)*off(b, 'split', 34);
  const poll = on(b, 'poll', 32)*off(b, 'split', 34);
  const split = on(b, 'split', 36);
  const idx = on(b, 'idx', 36);
  const submit = on(b, 'submit', 34);
  const read = on(b, 'read', 92);
  const exit = on(b, 'exit', 34);
  const model = on(b, 'model', 72);
  const attn = on(b, 'attn', 38);
  const complete = on(b, 'complete', 34);
  const visible = on(b, 'visible', 34);
  const zero = on(b, 'zero', 36);

  // Four horizontal execution lanes.
  const X0 = 420, X1 = 1790;
  const YS = [258, 386, 514, 650];
  const NAMES = [
    ['Main Stream · 主计算流', P.white],
    ['Indexer Stream · 索引流', P.purple],
    ['I/O Stream · 异步控制流', P.gold],
    ['Async SSD I/O · 异步盘读', P.green],
  ] as const;

  NAMES.forEach(([label, col], i) => {
    ink(g, label, X0-26, YS[i], 24, intro, col, 'right');
    g.line([X0, YS[i], X1, YS[i]], P.axis, 1.8, .65*intro, false, i === 0 || i === 3);
  });

  // Old design ghost: CPU per-I/O polling & resident GPU polling kernel (crossed out cleanly before split).
  if (cpu > 0) {
    g.rect([770, YS[2]-24, 660, 48], P.coral, 2, cpu, false, true);
    ink(g, 'Resident Polling Kernel · 常驻轮询核占用算力', 1100, YS[2], 22, cpu, P.coral);
    ink(g, 'CPU Per-I/O Polling · 两端 CPU 轮询瓶颈', 1100, 742, 26, cpu, P.coral);
    if (poll > 0) {
      g.line([770, YS[2]-24, 1430, YS[2]+24], P.coral, 3.5, poll);
      g.line([770, YS[2]+24, 1430, YS[2]-24], P.coral, 3.5, poll);
      cross(g, 830, 742, 11, P.coral, poll);
      cross(g, 1370, 742, 11, P.coral, poll);
    }
  }

  // Track 1 · Main Stream: Layer n-2, Attn n-1, MoE n-1, Attn n.
  const mainA = Math.max(intro*.45, gpu);
  cell(g, [444, YS[0]-24, 306, 48], P.blue, P.cyan, 'Layer n − 2', mainA, {size:22});

  if (model > 0) {
    cell(g, [844, YS[0]-24, 242*model, 48], P.blue, P.cyan, model > .55 ? 'Attn n − 1' : '', model, {size:21});
    cell(g, [1110, YS[0]-24, 266*model, 48], P.blue, P.cyan, model > .55 ? 'MoE n − 1' : '', model, {size:21});
  }
  if (attn > 0) {
    cell(g, [1476, YS[0]-24, 276, 48], P.cyan, P.green, 'Attn n', attn, {size:24, glow:14*visible});
  }

  // Track 2 · Indexer Stream: Idx n completes right at end of Layer n-2.
  if (idx > 0) {
    cell(g, [568, YS[1]-24, 182*idx, 48], P.purple, P.magenta, idx > .5 ? 'Idx n' : '', idx, {size:22, labelInk:P.white, glow:8*idx});
    // Trigger bezier down to Submit kernel on I/O stream.
    const [p0, c1, c2, p1] = sCtl([750, YS[1]+24], [786, YS[2]-26]);
    g.bezier(p0, c1, c2, p1, P.purple, {st:2.6, a:idx, t:idx, arrow:true, glow:8*idx});
  }

  // Track 3 · I/O Stream: Two brief kernels (Submit & Complete), empty zero-polling gap between them!
  if (submit > 0) {
    cell(g, [756, YS[2]-24, 80, 48], P.gold, P.orange, 'Sub', submit, {size:20, glow:12*submit});
    ink(g, 'Submit Load KV', 796, YS[2]-46, 22, Math.max(split*.5, submit), P.gold);
    // Launch arc down to Async SSD I/O track.
    const [p0, c1, c2, p1] = sCtl([836, YS[2]+24], [848, YS[3]-24]);
    g.bezier(p0, c1, c2, p1, P.gold, {st:2.6, a:submit, t:submit, arrow:true, glow:8*submit});
  }
  if (exit > 0) {
    // Clean empty open gap between Submit and Complete proving zero resident polling!
    g.line([856, YS[2], 1368, YS[2]], P.green, 2, .65*exit, false, false, true);
    ink(g, 'Exits Immediately · 发读即退（零常驻轮询核）', 1112, YS[2]+48, 22, exit, P.gold);
  }
  if (complete > 0) {
    cell(g, [1380, YS[2]-24, 84, 48], P.green, P.cyan, 'Cmp', complete, {size:20, glow:12*complete});
    ink(g, 'Complete Load KV', 1422, YS[2]-46, 22, complete, P.green);
    // Completion arc from Async SSD up to Complete kernel.
    const [p0, c1, c2, p1] = sCtl([1380, YS[3]-24], [1406, YS[2]+26]);
    g.bezier(p0, c1, c2, p1, P.green, {st:2.6, a:complete, t:complete, arrow:true, glow:8*complete});
  }
  if (visible > 0) {
    // Visibility handoff straight up to Attn n.
    const [p0, c1, c2, p1] = sCtl([1464, YS[2]-24], [1476, YS[0]+26]);
    g.bezier(p0, c1, c2, p1, P.green, {st:3, a:visible, t:visible, arrow:true, glow:12*visible});
    ink(g, 'Visible · 槽位可见', 1554, YS[1], 22, visible, P.green, 'left');
  }

  // Track 4 · Async SSD I/O gliding cleanly under Attn n-1 & MoE n-1 + translucent zoomRibbon overlap.
  if (read > 0) {
    const rw = 536*read;
    // Soft vertical ribbon showing SSD read hidden right beneath Attn n-1 & MoE n-1!
    if (model > .1) {
      g.zoomRibbon([844, 844+rw, YS[0]+26], [844, 844+rw, YS[3]-24], P.green,
        {fill2:P.cyan, line:P.green, st:1, a:.55*model*read, fillAlpha:.08, t:1});
    }
    cell(g, [844, YS[3]-22, rw, 44], P.green, P.cyan, read > .5 ? 'Async SSD I/O · KV n' : '', read, {size:22, glow:10*read});
    const ssdPath:XY[] = [[848, YS[3]], [844+rw-6, YS[3]]];
    if (rw > 40) stream(g, f, at(b, 'read')+12, ssdPath, 76, 3, P.white, read, 4.5);
    ink(g, 'Local / Remote SSD Read Hidden Behind 2 Layers · 异步盘读隐藏于两层计算之下', 1112, YS[3]+52, 22, read, P.green);
  }

  // Bottom zero-overhead confirmation strip.
  if (zero > 0) {
    check(g, 460, 814, 22, P.green, zero);
    ink(g, 'Zero Per-I/O CPU Overhead · 零逐次 CPU 处理', 490, 814, 24, zero, P.green, 'left');
    check(g, 1180, 814, 22, P.cyan, zero);
    ink(g, 'Zero Resident Polling · 零常驻轮询核', 1210, 814, 24, zero, P.cyan, 'left');
  }
};
