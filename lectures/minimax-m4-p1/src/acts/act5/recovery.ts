// Act 5.11–5.12: Fast Restart & Pinned /dev/shm Async Checkpointing, Training-to-Inference Act 6 Bridge.
import {drawGrid3D, makeCam3D, type Vec3} from '../../cinema3d';
import {
  Clock, Stage, P, at, between, bezPts, check, clamp, col, dial, hPath, ink, intervals,
  lin, mix, mono, off, on, rail, ramp, sPath, stream, tex, vTrel, vTrest, type XY,
} from './kit';

// ── 5.11 · Fast Restart (T_restart) & Pinned /dev/shm Async Checkpoint (T_reload) ──
export function recovery(g:Stage, b:Clock) {
  const f = b.frame;
  const skel = clamp(f/18);
  const restA = Math.max(skel*.75, on(b, 'restart', 28));
  const relA = Math.max(skel*.75, on(b, 'reload', 28));

  ink(g, 'Fast Recovery & Async Checkpointing', 165, 84, 32, skel, P.white, 'left');
  ink(g, '极速重启五连招与 /dev/shm 异步存盘', 1755, 84, 26, skel, P.gloss, 'right');

  // Center architectural divider.
  g.line([960, 146, 960, 824], P.axis, 1.5, skel*.65, false, true);

  // ── LEFT COLUMN: Crushing T_restart via 5 Cold-Start Optimizations ──
  tex(g, `\\downarrow\\;${vTrest}`, 540, 166, 46,
    {a:restA, write:on(b, 'restart', 42), glow:10*on(b, 'warm', 28)});

  const stages:readonly [string, string, string, number][] = [
    ['cpp', 'Prebuilt C++ in Container', '容器预编译', .28],
    ['triton', 'Shared Triton & Autotune Cache', '共享核缓存', .24],
    ['index', 'Once-Per-Node Dataset Index', '单节点索引', .20],
    ['cache', 'Page-Cache Checkpoint Prefetch', '页缓存预取', .26],
    ['warm', 'Collective & JIT Warm-Up', '集合与核预热', .22],
  ];
  const LX0 = 165, LW = 720, BH = 28;
  stages.forEach(([cue, en, zh, targetFrac], i) => {
    const y = 248+i*104;
    const va = on(b, cue, 36);
    const baseA = Math.max(restA*.38, va);
    ink(g, en, LX0, y-22, 23, baseA, va > .1 ? P.white : P.gloss, 'left');
    ink(g, zh, LX0+LW, y-22, 20, baseA, P.gloss, 'right');
    // Dim cold-start bar compresses smoothly into a glowing cached bar on cue!
    g.rect([LX0, y, LW, BH], P.axis, 1.4, baseA*.8, true);
    const frac = mix(1, targetFrac, va);
    g.gradRect([LX0, y, LW*frac, BH], va > .1 ? P.gold : P.coral, va > .1 ? P.green : P.orange,
      {a:baseA*mix(.45, 1, va), line:P.white, st:1.1, glow:8*va});
    if (va > .2) {
      check(g, LX0+LW*frac+24, y+BH/2, 18, P.green, va);
    }
  });
  ink(g, '5 Cold-Start Accelerators · 五连招压扁重启耗时', 525, 804, 23, on(b, 'warm', 28), P.gold);

  // ── RIGHT COLUMN: Crushing T_reload via Pinned /dev/shm Async Checkpointing ──
  tex(g, `\\downarrow\\;${vTrel}`, 1380, 166, 46,
    {a:relA, write:on(b, 'reload', 42), glow:10*on(b, 'loss', 28)});

  const RX0 = 1025, RW = 730;
  const asyncA = Math.max(relA*.5, on(b, 'async', 28));
  const pauseA = on(b, 'pause', 28);
  const wA = on(b, 'weights', 28);
  const optA = on(b, 'optim', 28);
  const shmA = on(b, 'shm', 28);
  const handA = on(b, 'hand', 28);
  const flushA = on(b, 'flush', 28);
  const ipcA = on(b, 'ipc', 28);
  const lossA = on(b, 'loss', 36);

  // 1) Top Training Timeline: tiny gold Copy Pause inside continuous green Training!
  const TY = 258, TH = 44;
  ink(g, 'Training', RX0, TY-24, 22, asyncA, P.green, 'left');
  g.gradRect([RX0, TY, 218, TH], P.cyan, P.green, {a:asyncA, line:P.white, st:1.2});
  ink(g, 'Train', RX0+109, TY+TH/2, 22, asyncA, P.bg, 'center', 'anchor', 700);
  // Razor-thin gold pause slice (width 44px!).
  const pX = RX0+224, pW = 44;
  g.gradRect([pX, TY, pW, TH], P.gold, P.orange, {a:Math.max(asyncA*.5, pauseA), line:P.white, st:1.5, glow:12*pauseA});
  ink(g, 'Copy', pX+pW/2, TY-24, 21, pauseA, P.gold);
  g.gradRect([pX+pW+6, TY, RW-(pX+pW+6-RX0), TH], P.cyan, P.green, {a:Math.max(asyncA*.4, handA), line:P.white, st:1.2, glow:6*handA});
  ink(g, 'Training Resumes Immediately · 瞬间恢复训练', pX+pW+6+(RW-(pX+pW+6-RX0))/2, TY+TH/2, 20, handA, P.bg, 'center', 'anchor', 700);

  // 2) S-Ribbon funneling Weights + Optimizer State into Pinned /dev/shm!
  const SHMY = 442, SHMH = 84;
  if (Math.max(pauseA, shmA) > .01) {
    g.zoomRibbon([pX, pX+pW, TY+TH], [RX0+40, RX0+RW-40, SHMY], P.gold,
      {fill2:P.cyan, line:P.gold, st:1.4, a:Math.max(pauseA*.7, shmA)*.72, fillAlpha:.18, t:Math.max(pauseA, shmA)});
    const copyPath = sPath([pX+pW/2, TY+TH], [RX0+80, SHMY], 24);
    stream(g, f, at(b, 'weights'), copyPath, 62, 3, P.gold, wA, 6);
  }
  ink(g, 'Weights + Optimizer State · 权重与优化器状态', RX0+372, 412, 20,
    Math.max(wA*.7, optA), P.white);

  // Pinned /dev/shm local RAM checkpoint tier.
  g.gradRect([RX0+40, SHMY, RW-80, SHMH], P.cyan, P.blue, {a:Math.max(relA*.4, shmA), line:P.white, st:1.6, glow:10*shmA});
  mono(g, 'Pinned  /dev/shm', RX0+RW/2, SHMY+22, 24, Math.max(relA*.4, shmA), P.bg);
  ink(g, '本地固定内存检查点层', RX0+RW/2, SHMY+63, 20, shmA, P.bg);

  // 3) Background Async Flusher + Avoids Expensive Cross-Process GPU IPC!
  const flY = 582, flH = 78;
  if (Math.max(handA, flushA) > .01) {
    const flLane = sPath([RX0+RW*.68, SHMY+SHMH], [RX0+RW-120, flY], 22);
    g.path(flLane, P.lightCyan, 3, Math.max(handA, flushA), true, false, 8*flushA);
    stream(g, f, at(b, 'hand'), flLane, 66, 3, P.lightCyan, handA, 6);
    g.gradRect([RX0+RW-240, flY, 220, flH], P.blue, P.bg, {dir:'y', a:flushA*.42, line:P.cyan, st:0});
    g.rect([RX0+RW-240, flY, 220, flH], P.cyan, 1.8, flushA, false, false, 8*flushA);
    ink(g, 'Async Flush · 刷盘', RX0+RW-130, flY+flH/2, 22, flushA, P.white, 'center', 'anchor', 700);
  }
  if (ipcA > .01) {
    g.gradRect([RX0+20, flY, 410, flH], P.coral, P.bg, {dir:'y', a:ipcA*.40, line:P.coral, st:0});
    g.rect([RX0+20, flY, 410, flH], P.coral, 1.8, ipcA);
    ink(g, 'No Cross-Process GPU IPC', RX0+225, flY+20, 20, ipcA, P.white, 'center', 'anchor', 700);
    ink(g, '绕开可扩展分配器 GPU 共享开销', RX0+225, flY+58, 18, ipcA, P.gloss, 'center', 'source');
  }

  // 4) Bottom High-Frequency Checkpoint Density Ruler.
  const CY = 720, CH = 30;
  intervals(g, [RX0, CY, RW, CH], 12, Math.max(flushA*.5, lossA), {
    c1:P.blue, c2:P.green, hi1:P.cyan, hi2:P.green, base:.32,
    lit:i => lossA*clamp(on(b, 'loss', 46)*12-i), glow:8*lossA,
  });
  ink(g, 'Higher Frequency · Less Lost Progress · 高频存盘减少回退', RX0+RW/2, 804, 23, lossA, P.green);
}

// ── 5.12 · Act 5 Training Stack -> Compute Share Shift -> Act 6 Inference Pivot ──
export function bridge(g:Stage, b:Clock) {
  const f = b.frame;
  const skel = clamp(f/18);

  // Smooth three-act arc inside s12:
  //   Phase 1 (0..920f, stable=780): Act 5 Training Stack (4 pillars + High MFU / High ETTR dials)
  //   Phase 2 (860..1420f): Total Compute Budget shifting from Training -> Inference (Serving + RL Rollouts)
  //   Phase 3 (1340..1988f, stable=1950): Act 6 Extreme Inference Horizon (3D floor + Supernodes, MFlashKV, AFD)
  const p1 = 1-ramp(f, at(b, 'pivot')-10, 40);
  const p2In = ramp(f, at(b, 'pivot')-14, 40);
  const p2Out = 1-ramp(f, 1312, 36);
  const p2 = p2In*p2Out;
  const p3 = ramp(f, 1346, 46);

  // ── PHASE 1: Act 5 Training Stack (stableFrame = 780) ──
  if (p1 > .005) {
    ink(g, 'Act 5 · Large-Scale Training Foundation', 180, 88, 32, skel*p1, P.white, 'left');
    ink(g, '千卡多模态训练底座全景', 1740, 88, 26, skel*p1, P.gloss, 'right');

    const mfuA = on(b, 'mfu', 32)*p1;
    const ettrA = on(b, 'ettr', 32)*p1;
    const stackA = on(b, 'stack', 28)*p1;

    // Two grand glowing dials crowning the training stack (y = 266, r = 84).
    dial(g, 620, 266, 84, .92*on(b, 'mfu', 56), P.green, Math.max(skel*.3, mfuA)*p1, mfuA);
    ink(g, 'High MFU', 620, 246, 28, Math.max(skel*.3, mfuA)*p1, P.green, 'center', 'anchor', 700);
    ink(g, '高算力利用率', 620, 296, 20, mfuA, P.gloss);

    dial(g, 1300, 266, 84, .95*on(b, 'ettr', 56), P.gold, Math.max(skel*.3, ettrA)*p1, ettrA);
    ink(g, 'High ETTR', 1300, 246, 28, Math.max(skel*.3, ettrA)*p1, P.gold, 'center', 'anchor', 700);
    ink(g, '高有效工时', 1300, 296, 20, ettrA, P.gloss);

    // Structural horizontal tie-beam (y = 432, x = 200..1720).
    g.gradRect([200, 432, 1520, 18], P.cyan, P.green, {a:Math.max(skel*.4, stackA)*p1, line:P.white, st:1, glow:8*stackA});

    // Four Act 5 Pillars rising into the beam with glowing S-ribbons!
    const pillars:readonly [string, string, string, string, string, number][] = [
      ['vit', 'Combined-1F1B', 'UltraEP', P.blue, P.cyan, 620],
      ['balance', '3-Tier ViT', '级联均衡', P.cyan, P.green, 620],
      ['magi', 'MagiSparse', 'KL Prefetch', P.purple, P.magenta, 1300],
      ['graph', 'MGraph', '/dev/shm', P.gold, P.orange, 1300],
    ];
    pillars.forEach(([cue, topTxt, subTxt, c1, c2, dialX], i) => {
      const px = 210+i*385, pw = 340, py = 584, ph = 98;
      const va = Math.max(skel*.55, on(b, cue, 30))*p1;
      g.zoomRibbon([px+48, px+pw-48, py], [dialX-66, dialX+66, 450], c1,
        {fill2:c2, line:c1, st:1.2, a:va*.55, fillAlpha:.16});
      g.gradRect([px, py, pw, ph], c1, c2, {a:va, line:P.white, st:1.4, glow:8*va});
      ink(g, topTxt, px+pw/2, py+26, 24, va, P.bg, 'center', 'anchor', 700);
      const subA = i === 0 ? Math.max(va*.5, on(b, 'ultra', 28)*p1) : va;
      ink(g, subTxt, px+pw/2, py+74, 20, subA, P.bg);
    });
    ink(g, 'Million-Token Training Stack · 百万上下文训练基座', 960, 766, 26, stackA, P.lightCyan);
  }

  // ── PHASE 2: Total Compute Share Shifting Toward Inference (f = 844..1388) ──
  if (p2 > .005) {
    ink(g, 'The Other Half of Compute · 算力格局转向推理', 960, 148, 36, p2, P.white);
    ink(g, 'Online Serving & Large-Scale RL Rollouts', 960, 206, 26, p2*ramp(f, 1110, 40), P.lightCyan);

    const shareT = ramp(f, 940, 260);
    const BX = 200, BW = 1520, BY = 394, BH = 78;
    const trainW = BW*mix(.66, .30, shareT);
    const infW = BW-trainW-10;

    g.gradRect([BX, BY, trainW, BH], P.blue, P.green, {a:p2*.82, line:P.white, st:1.3});
    ink(g, 'Training · 训练', BX+trainW/2, BY+BH/2, 26, p2, P.bg, 'center', 'anchor', 700);

    g.gradRect([BX+trainW+10, BY, infW, BH], P.cyan, P.purple, {a:p2, line:P.white, st:1.8, glow:14*shareT});
    ink(g, 'Inference · Serving & RL Rollouts · 推理算力扩张', BX+trainW+10+infW/2, BY+BH/2, 26, p2, P.bg, 'center', 'anchor', 700);

    // Split sub-ribbons showing Serving and RL Rollouts feeding the inference demand.
    const subA = ramp(f, 1120, 44)*p2;
    if (subA > .01) {
      const ix0 = BX+trainW+10, ixMid = ix0+infW/2;
      g.zoomRibbon([ix0+20, ixMid-16, BY+BH], [560, 880, 624], P.cyan,
        {fill2:P.blue, line:P.cyan, st:1.2, a:subA*.65, fillAlpha:.16});
      g.zoomRibbon([ixMid+16, BX+BW-20, BY+BH], [1040, 1360, 624], P.purple,
        {fill2:P.magenta, line:P.purple, st:1.2, a:subA*.65, fillAlpha:.16});
      g.gradRect([560, 624, 320, 68], P.blue, P.bg, {a:subA, line:P.cyan, st:1.8});
      ink(g, 'Online Serving · 在线服务', 720, 658, 24, subA, P.cyan);
      g.gradRect([1040, 624, 320, 68], P.purple, P.bg, {a:subA, line:P.purple, st:1.8});
      ink(g, 'RL Rollouts · 强化学习采样', 1200, 658, 24, subA, P.purple);
    }
  }

  // ── PHASE 3: Act 6 Extreme Inference Preview (stableFrame = 1950) ──
  if (p3 > .005) {
    // Subtle 3D horizon grid welcoming the viewer into Act 6.
    const cam = makeCam3D({
      yaw:mix(-.24, -.08, lin(f, 1348, b.row.frames-1348)),
      pitch:.34, dist:8.0, cx:960, cy:625, scale:1050, target:[0, 0, 0],
    });
    drawGrid3D(g, cam, {
      xRange:[-4.5, 4.5], yRange:[-2.2, 2.2], stepX:.9, stepY:.55,
      color:P.blue, borderColor:P.cyan, a:.22*p3, borderAlpha:.55*p3, main:true,
    });

    ink(g, 'Act 6 → Extreme Inference Architecture', 960, 88, 38, p3, P.white);
    ink(g, '下一幕 · 第 3.3 节极限推理框架上半场', 960, 140, 25, p3*ramp(f, 1420, 36), P.gold);

    const domA = Math.max(p3*.5, on(b, 'domestic', 28))*p3;
    const flA = Math.max(p3*.5, on(b, 'flash', 28))*p3;
    const afdA = Math.max(p3*.5, on(b, 'afd', 28))*p3;

    // 1) Left Apparatus: Domestic Supernode All-to-All Kernel Mesh (x = 220..600, y = 260..590).
    const meshPts:XY[] = [
      [310, 316], [510, 316], [575, 434], [510, 552], [310, 552], [245, 434],
    ];
    for (let i = 0; i < meshPts.length; i++) {
      for (let j = i+1; j < meshPts.length; j++) {
        g.line([meshPts[i][0], meshPts[i][1], meshPts[j][0], meshPts[j][1]], P.blue, 1.8, domA*.68, false, true);
      }
    }
    stream(g, f, 1580, [meshPts[0], meshPts[3]], 54, 2, P.gold, domA, 5.5);
    stream(g, f, 1595, [meshPts[1], meshPts[4]], 58, 2, P.cyan, domA, 5.5);
    meshPts.forEach(([mx, my]) => {
      g.dot(mx, my, 14, P.cyan, domA, true, 10*domA);
      g.dot(mx, my, 5, P.white, domA);
    });
    ink(g, 'Supernode Kernels', 410, 736, 26, domA, P.white);
    ink(g, '国产超节点算子', 410, 788, 22, domA, P.cyan);

    // 2) Center Apparatus: MFlashKV HBM <-> 4 KiB SSD Offload Waterfall (x = 760..1160).
    g.gradRect([810, 278, 300, 72], P.purple, P.magenta, {a:flA, line:P.white, st:1.5, glow:10*flA});
    ink(g, 'HBM KV Cache', 960, 314, 24, flA, P.bg, 'center', 'anchor', 700);
    g.zoomRibbon([840, 1080, 350], [790, 1130, 496], P.purple,
      {fill2:P.cyan, line:P.lightCyan, st:1.4, a:flA*.72, fillAlpha:.18});
    const kvDown:XY[] = [[960, 350], [960, 496]];
    stream(g, f, 1680, kvDown, 56, 3, P.gold, flA, 6);
    intervals(g, [790, 496, 340, 72], 8, flA, {
      c1:P.blue, c2:P.green, hi1:P.cyan, hi2:P.green, base:.42, lit:i => (i%2 === 0 ? .85 : .45), glow:8*flA,
    });
    ink(g, '4 KiB SSD Pool', 960, 532, 24, flA, P.bg, 'center', 'anchor', 700);
    ink(g, 'MFlashKV', 960, 736, 26, flA, P.white);
    ink(g, 'SSD 缓存卸载', 960, 788, 22, flA, P.lightCyan);

    // 3) Right Apparatus: AFD (Attention-FFN Disaggregation) (x = 1320..1720).
    g.gradRect([1320, 348, 164, 152], P.orange, P.coral, {a:afdA, line:P.white, st:1.5, glow:10*afdA});
    ink(g, 'Attn', 1402, 398, 26, afdA, P.bg, 'center', 'anchor', 700);
    ink(g, 'Pool', 1402, 452, 21, afdA, P.bg);

    g.gradRect([1566, 348, 164, 152], P.gold, P.green, {a:afdA, line:P.white, st:1.5, glow:10*afdA});
    ink(g, 'FFN', 1648, 398, 26, afdA, P.bg, 'center', 'anchor', 700);
    ink(g, 'Pool', 1648, 452, 21, afdA, P.bg);

    const afdTop = bezPts([1484, 392], [1515, 368], [1535, 368], [1566, 392], 18);
    const afdBot = bezPts([1566, 456], [1535, 480], [1515, 480], [1484, 456], 18);
    g.path(afdTop, P.gold, 2.8, afdA, true, false, 6*afdA);
    g.path(afdBot, P.cyan, 2.8, afdA, true, false, 6*afdA);
    stream(g, f, 1800, afdTop, 48, 2, P.gold, afdA, 5.5);
    stream(g, f, 1812, afdBot, 48, 2, P.cyan, afdA, 5.5);

    ink(g, 'AFD Disaggregation', 1525, 736, 26, afdA, P.white);
    ink(g, '注意力与前馈解耦', 1525, 788, 22, afdA, P.gold);

    // Bottom anchor rail unifying the 3 inference pillars.
    rail(g, 220, 1720, 686, p3, P.cyan);
  }
}
