// Act 5 · Scenes 7–8: Per-Iteration Async Snapshots & 7s HBM Holder Recovery + Preemptible Standby Hot-Swap.
// Refined 3Blue1Brown Cinema: smooth adjacent-hue gradients, crisp borders, restrained focal hero dot glow (glow=0 on rect/text).
import {
  Clock,
  P,
  Stage,
  bez,
  clamp,
  col,
  dimTo,
  down,
  hBrace,
  hPath,
  ink,
  matteMorph,
  matteRect,
  matteStream,
  mix,
  mono,
  ramp,
  span,
  spotWin,
  surroundRect,
  tex,
  type XY,
} from './kit';

// ── Scene 7: RL Fault Tolerance & Per-Iteration Async Snapshots (2147f, stableFrames: [1019, 1825]) ──
export function rlFaultToleranceAsyncSnapshots(g: Stage, b: Clock) {
  const f = b.frame;
  const end = b.row.frames;
  const a = b.intro(0.45) * down(f, end, 26);
  if (a <= 0.002) return;

  // Word frames: 408 "weights mutate", 612 "trajectories", 1014 "Tolerance",
  // 1110 "asynchronous snapshots", 1290 "without stalling", 1620 "failure",
  // 1656 "1 iteration", 1818 "lands safely", 1890 "host memory", 2040 "KV cache pool"
  const timelineIn = ramp(f, 80, 36);
  const asyncOn = ramp(f, 1020, 40);
  const faultOn = span(f, 1440, 1525);
  const rollbackT = span(f, 1545, 1690);
  const eqWrite = span(f, 1500, 1580); // completes well before stableFrames[1] = 1825!
  const recycleT = span(f, 1785, 2025);

  // Top centered mathematical bound (floating cleanly on #000000)
  const preTopA = a * (1 - span(f, 1440, 1495));
  if (preTopA > 0.004) {
    tex(
      g,
      `${col(P.cyan, '\\theta_k \\to \\theta_{k+1} \\to \\theta_{k+2}')}\\qquad\\bigl(${col(P.gloss, '\\text{Per-Iteration Async Snapshots}')}\\bigr)`,
      960,
      84,
      30,
      {a: preTopA},
    );
  }
  const boundFade = ramp(f, 1485, 24);
  if (boundFade > 0.004) {
    tex(
      g,
      `\\text{Worst-Case Progress Loss}\\;\\le\\;${col(P.gold, '1\\;\\text{Iteration}')}`,
      960,
      84,
      34,
      {a: a * boundFade, write: eqWrite},
    );
  }

  // ── Hero Iteration Timeline (x: 170..1750 -> 82.3% width, y: 230..740 -> 57.3% height) ──
  const x0 = 185;
  const iterW = 280;
  const iterGap = 32;
  const iterStep = iterW + iterGap;
  const iterY = 250;
  const iterH = 78;

  ink(g, 'RL Training Compute', x0, iterY - 46, 22, a * timelineIn, P.white, 'left', 'anchor', 700);
  ink(g, '训练主算力连续推进 · 零阻塞', x0 + 245, iterY - 46, 20, a * timelineIn, P.gloss, 'left', 'gloss');

  const iters = ['k', 'k+1', 'k+2', 'k+3', 'k+4'] as const;
  for (let i = 0; i < 5; i++) {
    const ix = x0 + i * iterStep;
    const enter = ramp(f, 150 + i * 95, 34);
    if (enter <= 0.004) continue;

    // Weight mutation label above each iteration
    tex(g, col(P.cyan, `\\theta_{${iters[i]}}`), ix + iterW / 2, iterY - 18, 22, {a: a * enter * 0.85});

    if (i === 2 && faultOn > 0.005) {
      // Split Iter k+2 at fault point (58% along block): partial slice turns coral, then resumes cleanly!
      const splitW = iterW * 0.56;
      const remW = iterW - splitW;
      // Left partial slice: lost compute (<= 1 Iter)
      matteMorph(g, [ix, iterY, splitW, iterH], P.blue, P.coral, faultOn, a * enter, {
        fill2_0: P.lightCyan,
        fill2_1: P.orange,
        dir: 'x',
        fillA: 0.90,
        line: P.white,
        st: 1.25,
        main: true,
      });
      // Right resumed slice: replays smoothly after rollback
      const resumeA = span(f, 1660, 1755);
      matteRect(g, [ix + splitW, iterY, remW, iterH], P.cyan, a * enter * mix(0.28, 1, resumeA), {
        fill2: P.green,
        dir: 'x',
        fillA: 0.90,
        line: P.white,
        st: 1.25,
        main: true,
      });
      mono(g, 'Iter k+2', ix + mix(iterW / 2, splitW * 0.48, faultOn), iterY + iterH / 2, 22, a * enter, P.bg);
    } else {
      const colBlock = i >= 3 ? P.cyan : P.blue;
      const colBlock2 = i >= 3 ? P.green : P.lightCyan;
      const blkVis = i >= 3 ? mix(0.32, 1, span(f, 1680 + (i - 3) * 80, 1760 + (i - 3) * 80)) : 1;
      matteRect(g, [ix, iterY, iterW, iterH], colBlock, a * enter * blkVis, {
        fill2: colBlock2,
        dir: 'x',
        fillA: 0.90,
        line: P.white,
        st: 1.25,
        main: true,
      });
      mono(g, `Iter ${iters[i]}`, ix + iterW / 2, iterY + iterH / 2, 22, a * enter * blkVis, P.bg);
    }

    // Crisp forward arrow between iterations
    if (i < 4) {
      g.line([ix + iterW + 4, iterY + iterH / 2, ix + iterStep - 4, iterY + iterH / 2], P.axis, 1.8, a * enter * 0.85, true);
    }
  }

  // ── Async Snapshot Rail dipping cleanly underneath (y = 472..534) ──
  const railY = 502;
  const railVis = mix(0.26, 1, asyncOn);
  g.line([x0, railY, x0 + 4 * iterStep + iterW, railY], P.axis, 1.3, a * timelineIn * railVis * 0.75, false, true, true);
  ink(g, 'Async Snapshots (Background)', x0, railY + 34, 21, a * timelineIn * railVis, P.cyan, 'left', 'anchor', 700);
  ink(g, '后台异步落盘', x0 + 336, railY + 34, 20, a * timelineIn * railVis, P.gloss, 'left', 'gloss');

  // Snapshot arcs dipping gently from Iter k, k+1, k+2, k+3 into matte pills seated cleanly ABOVE railY = 502
  for (let i = 0; i < 4; i++) {
    const startX = x0 + i * iterStep + iterW - 14;
    const landX = startX + 74;
    const arcIn = ramp(f, 1050 + i * 75, 42);
    if (arcIn <= 0.004) continue;
    const pillTop = railY - 42;
    const pillH = 34;
    const p0: XY = [startX, iterY + iterH];
    const p1: XY = [landX, pillTop - 2];
    const c1: XY = [startX, iterY + iterH + 62];
    const c2: XY = [landX, pillTop - 58];
    g.bezier(p0, c1, c2, p1, P.cyan, {st: 2.0, a: a * arcIn * 0.9, t: arcIn, arrow: true});
    // Matte snapshot pill seated cleanly ABOVE the horizontal rail (zero line-thru!)
    const landed = ramp(f, 1085 + i * 75, 28);
    if (landed > 0.004) {
      g.dot(landX, railY, 4.2, P.cyan, a * landed);
      matteRect(g, [landX - 46, pillTop, 92, pillH], P.blue, a * landed, {
        fill2: P.lightCyan,
        dir: 'x',
        fillA: 0.90,
        line: P.white,
        st: 1.15,
        main: true,
      });
      mono(g, `S(${iters[i]})`, landX, pillTop + pillH / 2, 20, a * landed, P.bg);
    }
  }

  // ── Fault Marker & <= 1 Iter Rollback Arc ──
  if (faultOn > 0.004) {
    const fx = x0 + 2 * iterStep + iterW * 0.56;
    // Crisp coral fault cross & short stem cleanly ABOVE the block (never slices through Iter k+2!)
    g.line([fx, iterY - 38, fx, iterY - 4], P.coral, 2.2, a * faultOn, false, false, true);
    g.line([fx - 9, iterY - 32, fx + 9, iterY - 14], P.coral, 2.6, a * faultOn);
    g.line([fx + 9, iterY - 32, fx - 9, iterY - 14], P.coral, 2.6, a * faultOn);
    ink(g, 'Node Fault', fx + 18, iterY - 26, 21, a * faultOn, P.coral, 'left', 'anchor', 700);

    // Golden rollback arc snapping back to Snapshot S(k+1)
    if (rollbackT > 0.004) {
      const snapX = x0 + 1 * iterStep + iterW - 14 + 74;
      const p0: XY = [fx, iterY + iterH + 8];
      const c1: XY = [fx - 30, iterY + iterH + 88];
      const c2: XY = [snapX + 110, railY - 25];
      const p1: XY = [snapX + 46, railY - 25];
      g.bezier(p0, c1, c2, p1, P.gold, {
        st: 2.8,
        a: a * rollbackT,
        t: rollbackT,
        arrow: true,
      });
      if (rollbackT > 0.02 && rollbackT < 0.98) {
        const [rx, ry] = bez(p0, c1, c2, p1, rollbackT);
        g.dot(rx, ry, 5.8, P.gold, a, false, 6);
        g.dot(rx, ry, 2.2, P.white, a);
      }
      hBrace(g, x0 + 2 * iterStep, fx, iterY + iterH + 10, 1, P.gold, a * rollbackT, 12);
      ink(g, 'Lost <= 1 Iter', x0 + 2 * iterStep + iterW * 0.28, iterY + iterH + 42, 21, a * rollbackT, P.gold, 'center', 'number', 700);
    }
  }

  // ── Bottom Strip: Host Memory Immediately Recycled to Distributed KV Cache Pool (y = 640..735) ──
  const memY = 650;
  const memH = 62;
  const memVis = mix(0.24, 1, ramp(f, 1740, 38));

  // Left: Host Snapshot Buffer shrinking smoothly as it drains into KV Cache Pool
  const hostX = 240;
  const hostMaxW = 420;
  const hostCurW = mix(hostMaxW, 84, recycleT);
  g.rect([hostX, memY, hostMaxW, memH], P.axis, 1.2, a * timelineIn * memVis * 0.7, true, true);
  matteRect(g, [hostX, memY, hostCurW, memH], P.blue, a * timelineIn * memVis, {
    fill2: P.lightCyan,
    dir: 'x',
    fillA: 0.88,
    line: P.white,
    st: 1.25,
    main: true,
  });
  ink(g, 'Host Snapshot RAM', hostX + hostMaxW / 2, memY - 22, 21, a * timelineIn * memVis, P.cyan, 'center', 'anchor', 700);
  ink(g, '落盘即释放主机内存', hostX + hostMaxW / 2, memY + memH + 26, 20, a * timelineIn * memVis, P.gloss);

  // Curved recycling path carrying freed host RAM -> Distributed KV Cache Pool
  const kvX = 1040;
  const kvMaxW = 640;
  const recPath = hPath([hostX + hostMaxW + 14, memY + memH / 2], [kvX - 14, memY + memH / 2], 24);
  g.path(recPath, P.green, 2.2, a * memVis * 0.85);
  matteStream(g, f, 1790, recPath, 68, 2, P.green, a * ramp(f, 1790, 28), 5.4, 6);
  ink(g, 'Recycle RAM', (hostX + hostMaxW + kvX) * 0.5, memY + memH / 2 - 22, 21, a * ramp(f, 1790, 32), P.green, 'center', 'anchor', 700);

  // Right: Distributed KV Cache Pool expanding smoothly as host memory returns
  g.rect([kvX, memY, kvMaxW, memH], P.green, 1.3, a * timelineIn * memVis * 0.75, true);
  const kvBaseW = kvMaxW * 0.45;
  const kvAddedW = kvMaxW * 0.55 * recycleT;
  matteRect(g, [kvX, memY, kvBaseW, memH], P.blue, a * timelineIn * memVis, {
    fill2: P.lightCyan,
    dir: 'x',
    fillA: 0.86,
    line: P.white,
    st: 1.15,
    main: true,
  });
  if (kvAddedW > 2) {
    matteRect(g, [kvX + kvBaseW, memY, kvAddedW, memH], P.cyan, a * ramp(f, 1785, 30), {
      fill2: P.green,
      dir: 'x',
      fillA: 0.90,
      line: P.white,
      st: 1.25,
      main: true,
    });
  }
  ink(g, 'Distributed KV Cache Pool', kvX + kvMaxW / 2, memY - 22, 22, a * timelineIn * memVis, P.green, 'center', 'anchor', 700);
  ink(g, '主机内存归还分布式 KV 缓存池', kvX + kvMaxW / 2, memY + memH + 26, 20, a * timelineIn * memVis, P.gloss);
}

// ── Scene 8: HBM-Resident 7s Recovery & Preemptible Standby Hot-Swap (1959f, stableFrames: [916, 1666]) ──
export function hbmResident7sRecovery(g: Stage, b: Clock) {
  const f = b.frame;
  const end = b.row.frames;
  const a = b.intro(0.45) * down(f, end, 26);
  if (a <= 0.002) return;

  // Word frames: 90 "crashes", 252 "terabytes from storage", 468 "HBM weight handles",
  // 612 "holder daemon", 714 "replacement process", 834 "7 seconds",
  // 1146 "sandboxes", 1356 "ECC or NIC faults", 1482 "hot-swaps", 1578 "standby pool"
  const switchRight = span(f, 1280, 1365);
  const leftSpot = dimTo(1 - switchRight, 0.34);
  const rightSpot = dimTo(switchRight, 0.32);

  // Top centered recovery contrast formula
  tex(
    g,
    `${col(P.green, '\\text{HBM Holder Reclaim} \\approx 7\\,\\mathrm{s}')}\\quad\\ll\\quad${col(P.coral, '\\text{Storage Reload (Minutes)}')}`,
    960,
    84,
    30,
    {a},
  );

  // Single quiet vertical divider hairline separating Left (Process Crash) and Right (Machine Fault)
  g.line([960, 178, 960, 818], P.axis, 1.1, a * ramp(f, 90, 35) * 0.55);

  // ── LEFT SIDE: Transient Process Crash & ~7 s HBM Handle Reclaim (x: 120..900) ──
  const lA = a * ramp(f, 65, 34) * leftSpot;
  ink(g, 'Transient Process Crash', 510, 186, 24, lA, P.white, 'center', 'anchor', 700);

  // Process slot (x: 145..385, y: 242..334)
  const wX = 145;
  const wY = 242;
  const wW = 240;
  const wH = 92;
  const crashMorph = span(f, 85, 165);
  const crashFade = 1 - span(f, 210, 330);
  const respawnT = span(f, 675, 805);

  // Old worker crashes and fades out
  if (crashFade > 0.004) {
    matteMorph(g, [wX, wY, wW, wH], P.blue, P.coral, crashMorph, lA * crashFade, {
      fill2_0: P.lightCyan,
      fill2_1: P.orange,
      dir: 'x',
      fillA: 0.90,
      line: P.white,
      st: 1.3,
      main: true,
    });
    mono(g, 'Worker #1', wX + wW / 2, wY + 34, 22, lA * crashFade, P.bg);
    ink(g, 'Crash', wX + wW / 2, wY + 66, 20, lA * crashFade * crashMorph, P.bg, 'center', 'anchor', 700);
  } else {
    // Empty dashed slot while restarting
    g.rect([wX, wY, wW, wH], P.axis, 1.3, lA * (1 - respawnT) * 0.7, true, true);
  }

  // Fresh Replacement Worker glides smoothly into slot and snaps onto HBM handle!
  if (respawnT > 0.004) {
    const ry = mix(wY - 46, wY, respawnT);
    matteRect(g, [wX, ry, wW, wH], P.cyan, lA * respawnT, {
      fill2: P.green,
      dir: 'x',
      fillA: 0.90,
      line: P.white,
      st: 1.35,
      main: true,
    });
    ink(g, 'New Worker', wX + wW / 2, ry + 34, 22, lA * respawnT, P.bg, 'center', 'anchor', 700);
    ink(g, 'Reclaimed ~7 s', wX + wW / 2, ry + 66, 20, lA * respawnT, P.bg);
  }

  // Persistent HBM Weights Slab (x: 545..860, y: 242..334) — NEVER CLEARS!
  const hX = 545;
  const hY = 242;
  const hW = 315;
  const hH = 92;
  matteRect(g, [hX, hY, hW, hH], P.blue, lA, {
    fill2: P.lightCyan,
    dir: 'x',
    fillA: 0.90,
    line: P.white,
    st: 1.35,
    main: true,
  });
  ink(g, 'HBM Weights', hX + hW / 2, hY + 34, 24, lA, P.bg, 'center', 'anchor', 700);
  ink(g, '常驻显存权重 零重载', hX + hW / 2, hY + 66, 20, lA, P.bg);

  // Worker <-> HBM handle line (breaks on crash, reconnects on respawn)
  const oldLinkA = lA * (1 - span(f, 115, 190));
  if (oldLinkA > 0.004) {
    g.line([wX + wW, wY + wH / 2, hX, hY + hH / 2], P.cyan, 2.2, oldLinkA, true);
  }
  if (respawnT > 0.004) {
    const reclaimLink = hPath([wX + wW, wY + wH / 2], [hX, hY + hH / 2], 18);
    g.path(reclaimLink, P.green, 2.6, lA * respawnT);
    matteStream(g, f, 760, reclaimLink, 55, 1, P.green, lA * respawnT, 5.2, 6);
    ink(g, 'Handle', (wX + wW + hX) * 0.5, wY + wH / 2 - 20, 20, lA * respawnT, P.green, 'center', 'anchor', 700);
  }

  // Local Holder Daemon Anchor (x: 545..860, y: 422..502) holding HBM reference handle intact!
  const hdIn = ramp(f, 415, 38);
  const hdY = 422;
  const hdH = 82;
  const hdA = lA * mix(0.24, 1, hdIn);
  matteRect(g, [hX, hdY, hW, hdH], P.gold, hdA, {
    fill2: P.orange,
    dir: 'x',
    fillA: 0.90,
    line: P.white,
    st: 1.35,
    main: true,
  });
  ink(g, 'Holder Daemon', hX + hW / 2, hdY + 29, 23, hdA, P.bg, 'center', 'anchor', 700);
  ink(g, '本地句柄守护 按引用持有', hX + hW / 2, hdY + 60, 20, hdA, P.bg);
  g.line([hX + hW / 2, hdY, hX + hW / 2, hY + hH + 4], P.gold, 2.4, hdA, true);
  ink(g, 'Ref Handle', hX + hW / 2 + 16, (hdY + hY + hH) * 0.5, 20, lA * hdIn, P.gold, 'left');

  // Shared-axis recovery time comparison bars (y: 590..710)
  const cmpX = 165;
  const cmpIn = ramp(f, 210, 35);
  const slowLabelA = lA * ramp(f, 232, 24);
  const fastIn = span(f, 765, 845);
  g.line([cmpX, 575, cmpX, 718], P.white, 1.3, lA * cmpIn * 0.8, false, true);

  // Bar 1: Holder Reclaim (~7 s)
  const fastW = 54 * fastIn;
  if (fastIn > 0.004) {
    matteRect(g, [cmpX + 2, 590, fastW, 42], P.cyan, lA * fastIn, {
      fill2: P.green,
      dir: 'x',
      fillA: 0.92,
      line: P.white,
      st: 1.25,
      main: true,
    });
    ink(g, '~7 s  HBM Reclaim', cmpX + fastW + 16, 611, 24, lA * fastIn, P.green, 'left', 'number', 700);
  }
  // Bar 2: Storage Reload (Minutes) — labels appear only once bar has expanded past text width
  const slowW = 535 * cmpIn;
  matteRect(g, [cmpX + 2, 658, slowW, 42], P.coral, lA * cmpIn, {
    fill2: P.orange,
    dir: 'x',
    fillA: 0.90,
    line: P.white,
    st: 1.25,
    main: true,
  });
  ink(g, 'Minutes', cmpX + slowW + 16, 679, 24, slowLabelA, P.coral, 'left', 'anchor', 700);
  ink(g, 'TB Storage Reload', cmpX + 14, 679, 20, slowLabelA, P.bg, 'left', 'anchor', 700);

  // Intact sandboxes & prefixes confirmation (y: 772)
  const intactA = lA * ramp(f, 1085, 35);
  if (intactA > 0.004) {
    g.dot(182, 772, 6, P.green, intactA);
    ink(g, 'AFlow Sandboxes & Prefixes Intact · 沙箱与前缀零丢失', 202, 772, 21, intactA, P.green, 'left');
  }

  // ── RIGHT SIDE: 5-Node Cluster Grid + Preemptible Standby Hot-Swap (x: 1020..1800) ──
  const rA = a * ramp(f, 120, 38) * rightSpot;
  ink(g, 'Machine ECC / NIC Fault', 1410, 174, 24, rA, P.white, 'center', 'anchor', 700);

  const nX0 = 1042;
  const nW = 122;
  const nH = 110;
  const nGap = 28;
  const nStep = nW + nGap;
  const activeY = 266;
  const standbyY = 516;

  const eccMorph = span(f, 1320, 1400);
  const slideOut = span(f, 1400, 1468);
  const swapGlide = span(f, 1478, 1645);

  ink(g, 'Active Rollout Cluster', 1410, 216, 21, rA, P.gloss);

  // Draw 5 active cluster slots N0..N4
  for (let i = 0; i < 5; i++) {
    const nx = nX0 + i * nStep;
    if (i === 2) {
      // Slot N2: empty dashed frame visible during transition
      g.rect([nx, activeY, nW, nH], P.axis, 1.3, rA * 0.75, true, true);
      // Failing node N2 turns coral and lifts subtly (16px) while fading out cleanly BEFORE S0 enters
      const failVis = 1 - slideOut;
      if (failVis > 0.004) {
        const fy = mix(activeY, activeY - 16, slideOut);
        matteMorph(g, [nx, fy, nW, nH], P.blue, P.coral, eccMorph, rA * failVis, {
          fill2_0: P.lightCyan,
          fill2_1: P.orange,
          dir: 'y',
          fillA: 0.90,
          line: P.white,
          st: 1.3,
          main: true,
        });
        mono(g, 'N2', nx + nW / 2, fy + 38, 24, rA * failVis, P.bg);
        ink(g, 'ECC/NIC', nx + nW / 2, fy + 74, 20, rA * failVis * eccMorph, P.bg, 'center', 'anchor', 700);
      }
    } else {
      matteRect(g, [nx, activeY, nW, nH], P.blue, rA, {
        fill2: P.lightCyan,
        dir: 'y',
        fillA: 0.88,
        line: P.white,
        st: 1.25,
        main: true,
      });
      mono(g, `N${i}`, nx + nW / 2, activeY + nH / 2, 24, rA, P.bg);
    }
  }

  // Quiet horizontal dashed separator split cleanly around S0's vertical hot-swap corridor
  g.line([1042, 448, 1200, 448], P.axis, 1.1, rA * 0.55, false, false, true);
  g.line([1490, 448, 1764, 448], P.axis, 1.1, rA * 0.55, false, false, true);

  // Standby Node S0 glides smoothly from (s0X, standbyY) straight into active slot N2 (n2X, activeY)!
  const s0X = 1220;
  const s1X = 1470;
  const n2X = nX0 + 2 * nStep;

  // Empty standby slot outline left behind by S0
  g.rect([s0X, standbyY, nW, nH], P.gold, 1.2, rA * 0.55, true, true);

  // Curved path trace from Standby S0 -> Active N2
  if (swapGlide > 0.004) {
    const glideCurve: XY[] = [
      [s0X + nW / 2, standbyY],
      [s0X + nW / 2, 446],
      [n2X + nW / 2, 412],
      [n2X + nW / 2, activeY + nH],
    ];
    g.bezier(glideCurve[0], glideCurve[1], glideCurve[2], glideCurve[3], P.green, {
      st: 2.2,
      a: rA * swapGlide * 0.85,
      t: swapGlide,
      arrow: true,
      dashed: true,
    });
    if (swapGlide > 0.02 && swapGlide < 0.98) {
      const [gx, gy] = bez(glideCurve[0], glideCurve[1], glideCurve[2], glideCurve[3], swapGlide);
      g.dot(gx, gy, 5.8, P.green, rA, false, 6);
      g.dot(gx, gy, 2.2, P.white, rA);
    }
  }

  // Animated S0 node gliding into N2 slot and cross-fading gold->orange into cyan->green
  const curS0X = mix(s0X, n2X, swapGlide);
  const curS0Y = mix(standbyY, activeY, swapGlide);
  matteMorph(g, [curS0X, curS0Y, nW, nH], P.gold, P.cyan, swapGlide, rA, {
    fill2_0: P.orange,
    fill2_1: P.green,
    dir: 'y',
    fillA: 0.92,
    line: P.white,
    st: 1.35,
    main: true,
  });
  mono(g, 'S0', curS0X + nW / 2, curS0Y + 38, 24, rA, P.bg);
  // Strictly finish old "Standby" fade-out BEFORE "Hot-Swap" fade-in (zero overlap!)
  const standbyTxtA = rA * (1 - span(f, 1480, 1532));
  const hotSwapTxtA = rA * span(f, 1548, 1615);
  ink(g, 'Standby', curS0X + nW / 2, curS0Y + 74, 20, standbyTxtA, P.bg);
  ink(g, 'Hot-Swap', curS0X + nW / 2, curS0Y + 74, 20, hotSwapTxtA, P.bg, 'center', 'anchor', 700);

  // Standby Node S1 stays contributing low-priority rollout + DRAM/SSD storage
  matteRect(g, [s1X, standbyY, nW, nH], P.gold, rA * 0.9, {
    fill2: P.orange,
    dir: 'y',
    fillA: 0.88,
    line: P.white,
    st: 1.25,
    main: true,
  });
  mono(g, 'S1', s1X + nW / 2, standbyY + 38, 24, rA, P.bg);
  ink(g, 'Standby', s1X + nW / 2, standbyY + 74, 20, rA, P.bg);

  // Pool title seated cleanly BELOW standby nodes (zero collision with upward S0 glide!)
  ink(g, 'Preemptible Standby Pool', 1410, 668, 22, rA, P.gold, 'center', 'anchor', 700);

  // Dual-use standby annotation below (f = 1620..1959)
  const dualA = rA * ramp(f, 1610, 35);
  ink(g, 'Idle Duty: Low-Priority Rollout + DRAM / SSD Storage', 1410, 714, 21, dualA, P.white);
  ink(g, '平日低优采样与存储 无重启热替', 1410, 750, 20, dualA, P.gloss);
}
