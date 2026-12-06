// Act 5.8–5.10 · Pure 3B1B Matte Vector Implementation:
// s08: Eq 18 T_lost = T_detect + T_diagnose + T_restart + T_reload + Cluster Dot Grid + ETTR Pie Gauge
// s09: Three-Layer Full-Stack Telemetry (Hardware -> Middleware/Flight Recorder -> App Global Clock)
// s10: Diagnostic LLM Agent + MGraph All-Rank Dependency Graph & Counterfactual What-If Replay
import {
  Clock, Stage, P, arc, at, braceH, cell, cite, clamp, col, crossDot, dimTo,
  ink, matte, mix, mono, on, pieGauge, streamDots, surround, tex,
  vTdet, vTdiag, vTlost, vTrel, vTrest, type XY,
} from './kit';

// ── s08 · cluster_failure_tlost_eq18 ─────────────────────────────────────────
export function lostTime(g:Stage, b:Clock) {
  const f = b.frame;
  const intro = b.intro(.5);
  const cluA = on(b, 'cluster', 30);
  const timA = on(b, 'timeout', 28);
  const eccA = on(b, 'ecc', 28);
  const nanA = on(b, 'nan', 28);
  const sdcA = on(b, 'sdc', 28);
  const stopA = on(b, 'stop', 30);
  const eqA = on(b, 'eq', 34);
  const detA = on(b, 'detect', 30);
  const diaA = on(b, 'diagnose', 30);
  const resA = on(b, 'restart', 30);
  const relA = on(b, 'reload', 30);
  const ettrA = on(b, 'ettr', 34);
  const cmpA = on(b, 'compress', 36);

  cite(g, 'Eq 18', eqA);

  // ── Hero Top Equation (Eq 18) floating cleanly on pure black (homage to p1_14.png)
  const eqFull = `${vTlost}\\;=\\;${vTdet}\\;+\\;${vTdiag}\\;+\\;${vTrest}\\;+\\;${vTrel}`;
  tex(g, eqFull, 960, 102, 44, {a:Math.max(intro*.25, eqA), write:on(b, 'eq', 50)});
  if (eqA < .95) {
    ink(g, '大规模集群日常故障 · Routine Cluster Failures', 960, 102, 34, intro*(1-eqA), P.white);
  }

  // Spotlight: cluster grid active before Eq 18, then gracefully dims while Eq 18 bar + ETTR lead
  const gridSpot = dimTo(1 - eqA*.55, .42);

  // ── Upper-Left: Clean 16×6 Matte Cluster Dot Grid (x = 190..1180, y = 215..455)
  const COLS = 16, ROWS = 6;
  const GX0 = 205, GY0 = 235, DX = 64, DY = 42;
  // Deterministic faulty nodes for the 4 routine failure modes
  const faultMap = new Map<number, {col:string; a:number}>([
    [19, {col:P.coral, a:timA}], [20, {col:P.coral, a:timA}], [35, {col:P.coral, a:timA}],
    [54, {col:P.orange, a:eccA}], [55, {col:P.orange, a:eccA}],
    [41, {col:P.gold, a:nanA}], [73, {col:P.gold, a:nanA}],
    [87, {col:P.purple, a:sdcA}],
  ]);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const idx = r*COLS + c;
      const x = GX0 + c*DX, y = GY0 + r*DY;
      const enter = intro*clamp((f - (c*2 + r*3))/24);
      const fault = faultMap.get(idx);
      if (fault && fault.a > .005) {
        crossDot(g, x, y, mix(5.5, 8.5, fault.a), P.blue, fault.col, fault.a, enter*Math.max(gridSpot, .78), true);
      } else {
        const stopDim = 1 - stopA*.35*(1-eqA);
        g.dot(x, y, 5.5, P.blue, enter*gridSpot*.55*stopDim, true);
      }
    }
  }
  // Minimal inline legend along the top of the dot grid (zero cards, zero pills!)
  const legendItems:readonly [string, string, number, number][] = [
    ['EP Timeout', P.coral, timA, 220],
    ['ECC Error', P.orange, eccA, 480],
    ['NaN', P.gold, nanA, 730],
    ['Silent SDC', P.purple, sdcA, 920],
  ];
  for (const [label, cCol, la, lx] of legendItems) {
    if (la <= .01) continue;
    g.dot(lx, 192, 6, cCol, la*gridSpot);
    ink(g, label, lx+16, 192, 20, la*gridSpot, cCol, 'left');
  }

  // ── Upper-Right: Authentic 3B1B ETTR Pie Gauge (x = 1520, y = 340, r = 104)
  const pieA = Math.max(cluA*.32, ettrA);
  const lostFrac = mix(.22, .05, cmpA);
  const ettrFrac = 1 - lostFrac;
  pieGauge(g, 1520, 340, 104, ettrFrac, P.green, pieA, {bgFill:P.coral, bgAlpha:.82});
  ink(g, 'ETTR', 1520, 326, 28, pieA, P.bg, 'center', 'anchor', 700);
  ink(g, `${Math.round(ettrFrac*100)}%`, 1520, 360, 24, pieA, P.bg, 'center', 'number', 700);
  ink(g, 'Effective Training Time Ratio', 1520, 476, 20, pieA*.88, P.gloss);

  // ── Lower Hero Apparatus: 4-Segment Proportional T_lost Bar (y = 575..670) ─
  const BX0 = 190, TOTAL_W = 1540, BY = 575, BH = 86;
  // On compress, all 4 segments visibly contract leftward showing lost time shrinking!
  const shrink = mix(1, .56, cmpA);
  const wDet = 330*shrink, wDia = 450*shrink, wRes = 390*shrink, wRel = 370*shrink;
  const barW = wDet + wDia + wRes + wRel;

  // Quiet ghost outline of full unoptimized T_lost when compressing
  if (cmpA > .01) {
    cell(g, [BX0, BY, TOTAL_W, BH], cmpA*.42, {line:P.axis, st:1.2, dashed:true});
    g.line([BX0+TOTAL_W-10, BY+BH/2, BX0+barW+16, BY+BH/2], P.green, 2.2, cmpA, true);
    ink(g, 'Compress All 4 Terms', (BX0+barW+BX0+TOTAL_W)/2, BY-24, 21, cmpA, P.green);
  }

  // Spotlight per term as narrated, then all 4 full ink on ettr/compress
  const allFull = Math.max(ettrA, cmpA);
  const segs:readonly [number, number, string, string, string, string, number, number][] = [
    [BX0, wDet, P.coral, P.white, 'Detect · 发现', vTdet, detA, Math.max(detA*(1-diaA*.65), allFull)],
    [BX0+wDet, wDia, P.orange, P.white, 'Diagnose · 定位', vTdiag, diaA, Math.max(diaA*(1-resA*.65), allFull)],
    [BX0+wDet+wDia, wRes, P.gold, P.bg, 'Restart · 重启', vTrest, resA, Math.max(resA*(1-relA*.65), allFull)],
    [BX0+wDet+wDia+wRes, wRel, P.cyan, P.bg, 'Reload · 重载', vTrel, relA, Math.max(relA*(1-ettrA*.4), allFull)],
  ];
  for (const [sx, sw, fill, fg, lbl, texSym, enterA, spot] of segs) {
    if (enterA <= .005) continue;
    const al = enterA*dimTo(spot, .34);
    matte(g, [sx, BY, sw, BH], fill, al, {fillAlpha:.88});
    if (sw > 145) ink(g, lbl, sx+sw/2, BY+BH/2, 22, al, fg, 'center', 'anchor', 700);
    tex(g, texSym, sx+sw/2, BY+BH+42, 28, {a:al});
  }

  // Total T_lost bottom brace
  if (detA > .01) {
    braceH(g, BX0, BX0+barW, BY+BH+68, 1, P.white, Math.max(detA*.5, relA)*.85);
    tex(g, vTlost, BX0+barW/2, BY+BH+112, 28, {a:Math.max(detA*.5, relA)});
  }
}

// ── s09 · three_layer_telemetry_stack ────────────────────────────────────────
export function telemetry(g:Stage, b:Clock) {
  const f = b.frame;
  const intro = b.intro(.5);
  const detA = on(b, 'detect', 28);
  const hwA = on(b, 'hardware', 32);
  const slowA = on(b, 'slow', 30);
  const midA = on(b, 'middle', 32);
  const spyA = on(b, 'spy', 28);
  const fliA = on(b, 'flight', 34);
  const hangA = on(b, 'hang', 30);
  const exitA = on(b, 'exit', 28);
  const appA = on(b, 'app', 32);
  const logA = on(b, 'log', 28);
  const evtA = on(b, 'event', 28);
  const gloA = on(b, 'global', 34);

  // Top centered floating formula directly on pure black
  const topTex = `\\text{Shrinking }\\;${vTdet}\\;:\\;\\text{3-Layer Full-Stack Telemetry}`;
  tex(g, topTex, 960, 82, 36, {a:Math.max(intro*.85, detA), write:on(b, 'detect', 44)});

  // Spotlight envelopes across the 3 horizontal strata (built bottom -> top)
  const aHw = Math.max(intro*.22, hwA)*dimTo(Math.max(hwA*(1-midA*.65), gloA*.68), .34);
  const aMid = Math.max(intro*.14, midA)*dimTo(Math.max(midA*(1-appA*.65), gloA*.68), .32);
  const aApp = Math.max(intro*.14, appA)*dimTo(Math.max(appA, gloA), .30);

  const X0 = 210, X1 = 1730;
  // Quiet horizontal hairlines dividing the 3 open-black strata (NO outer box cards!)
  g.line([X0, 398, X1, 398], P.axis, 1, intro*.35, false, true);
  g.line([X0, 602, X1, 602], P.axis, 1, intro*.35, false, true);

  // ── BOTTOM STRATUM (y = 620..785): Hardware Layer ────────────────────────
  const Y_HW = 635;
  matte(g, [X0, Y_HW, 12, 126], P.blue, aHw, {line:P.blue, st:0, fillAlpha:.92});
  ink(g, 'Hardware Layer', X0+28, Y_HW+28, 26, aHw, P.blue, 'left', 'anchor', 700);
  ink(g, '硬件巡检 · 网络诊断 · 节点监控', X0+28, Y_HW+62, 20, aHw*.85, P.gloss, 'left');
  ink(g, 'GPU / Link / Node', X0+28, Y_HW+98, 20, aHw*.72, P.lightCyan, 'left');

  // 8 matte GPU latency bars across the right side; GPU 5 lags as a Fail-Slow outlier!
  const HX = 650, HW_STEP = 128;
  const hwBaseY = Y_HW + 122;
  g.line([HX-12, hwBaseY, HX+8*HW_STEP-20, hwBaseY], P.axis, 1.2, aHw*.5, false, true);
  for (let i = 0; i < 8; i++) {
    const bx = HX + i*HW_STEP;
    const isSlow = i === 5;
    const normalH = 42 + 6*Math.sin(f*.06 + i*1.2);
    const barH = isSlow ? mix(normalH, 114, slowA) : normalH;
    const barCol = isSlow ? P.coral : P.blue;
    if (isSlow && slowA > .01) {
      matte(g, [bx, hwBaseY-barH, 64, barH], P.blue, aHw*(1-slowA), {fillAlpha:.84});
      matte(g, [bx, hwBaseY-barH, 64, barH], P.coral, aHw*slowA, {fillAlpha:.88});
      surround(g, [bx-6, hwBaseY-barH-6, 76, barH+12], P.coral, aHw*slowA, 1.6);
      ink(g, 'Fail-Slow', bx+32, hwBaseY-barH-22, 20, aHw*slowA, P.coral, 'center', 'anchor', 700);
    } else {
      matte(g, [bx, hwBaseY-barH, 64, barH], barCol, aHw, {fillAlpha:.82});
    }
    ink(g, `G${i}`, bx+32, hwBaseY+22, 20, aHw*.78, P.gloss, 'center', 'number');
  }

  // ── MIDDLE STRATUM (y = 420..585): Middleware Layer + Flight Recorder ────
  const Y_MID = 434;
  matte(g, [X0, Y_MID, 12, 134], P.lightCyan, aMid, {line:P.lightCyan, st:0, fillAlpha:.92});
  ink(g, 'Middleware Layer', X0+28, Y_MID+28, 26, aMid, P.lightCyan, 'left', 'anchor', 700);
  ink(g, '通信探针 · 核调试 · 飞行记录仪', X0+28, Y_MID+62, 20, aMid*.85, P.gloss, 'left');

  // 3 clean inline probe nodes (hollow crisp cells, NO dashboard bloat)
  const probes:readonly [string, number, boolean][] = [
    ['Collective / EP', 650, false],
    ['py-spy', 895, true],
    ['GPU Kernel Debug', 1075, false],
  ];
  probes.forEach(([label, px, isMono], i) => {
    const pw = i === 1 ? 150 : 215;
    const pa = aMid*Math.max(.4, spyA);
    cell(g, [px, Y_MID+36, pw, 62], pa, {line:P.lightCyan, st:1.4});
    if (isMono) mono(g, label, px+pw/2, Y_MID+67, 21, pa, P.white);
    else ink(g, label, px+pw/2, Y_MID+67, 20, pa, P.white);
  });

  // PyTorch Flight Recorder Ring Buffer (x = 1465, y = 502, r = 54) — freezes hang state after job exit!
  if (fliA > .01) {
    const cx = 1465, cy = Y_MID+68, r = 54;
    const cellsN = 12;
    const freezePhase = hangA > .5 ? at(b, 'hang')*.08 : f*.08;
    for (let k = 0; k < cellsN; k++) {
      const q = -Math.PI/2 + (k/cellsN)*2*Math.PI;
      const dx = cx + r*Math.cos(q), dy = cy + r*Math.sin(q);
      const active = Math.exp(-(((k - (freezePhase%cellsN) + cellsN)%cellsN)**2)/3.5);
      crossDot(g, dx, dy, mix(5, 8, active), P.lightCyan, P.gold, hangA*active, aMid*fliA, true);
    }
    g.path(arc(cx, cy, r, 0, 2*Math.PI, 48), P.axis, 1.2, aMid*fliA*.45);
    ink(g, 'Flight Recorder', cx+r+18, cy-14, 20, aMid*fliA, P.white, 'left', 'anchor', 700);
    ink(g, 'Hang Saved', cx+r+18, cy+16, 20, aMid*fliA*Math.max(hangA, exitA), P.gold, 'left');
  }

  // ── TOP STRATUM (y = 215..380): Application Layer & Fine-Grained Profiling
  const Y_APP = 228;
  matte(g, [X0, Y_APP, 12, 134], P.green, aApp, {line:P.green, st:0, fillAlpha:.92});
  ink(g, 'Application Layer', X0+28, Y_APP+28, 26, aApp, P.green, 'left', 'anchor', 700);
  ink(g, '结构化日志 · 逐卡算子剖析', X0+28, Y_APP+62, 20, aApp*.85, P.gloss, 'left');
  ink(g, 'Structured Logs + GPU Events', X0+28, Y_APP+98, 20, aApp*.75*Math.max(.4, logA), P.green, 'left');

  // 4 micro rank event lanes showing per-op GPU profiling bars
  const AX0 = 650, AX1 = 1690;
  for (let r = 0; r < 4; r++) {
    const ry = Y_APP + 12 + r*31;
    g.line([AX0, ry+11, AX1, ry+11], P.axis, 1, aApp*.30);
    ink(g, `R${r}`, AX0-16, ry+11, 20, aApp*.82, P.gloss, 'right', 'number');
    const ops:readonly [number, number, string][] = [
      [0, 185, P.blue], [198, 220, P.cyan], [430, 145, P.green],
      [588, 250, P.purple], [850, 175, P.lightCyan],
    ];
    for (const [ox, ow, oc] of ops) {
      const jitter = r === 2 && ox === 588 ? 42 : 0;
      matte(g, [AX0+ox, ry, ow+jitter, 22], oc, aApp*Math.max(.35, evtA), {fillAlpha:.84});
    }
  }

  // ── UNIFIED GLOBAL CLOCK SWEEP LINE tying all 3 layers together! ─────────
  if (gloA > .01) {
    const sweepX = mix(AX0+40, AX0+690, gloA);
    g.line([sweepX, 208, sweepX, 775], P.gold, 2.2, gloA*.92, false, true);
    g.dot(sweepX, 208, 6, P.gold, gloA);
    g.dot(sweepX, 775, 6, P.gold, gloA);
    ink(g, 'Global Aligned Clock · 全局统一时钟', sweepX+16, 196, 22, gloA, P.gold, 'left', 'anchor', 700);
  }
}

// ── s10 · llm_agent_and_mgraph_whatif ────────────────────────────────────────
export function replay(g:Stage, b:Clock) {
  const f = b.frame;
  const intro = b.intro(.5);
  const ageA = on(b, 'agent', 30);
  const grpA = on(b, 'graph', 32);
  const degA = on(b, 'degraded', 30);
  const vicA = on(b, 'victims', 34);
  const tplA = on(b, 'template', 28);
  const pthA = on(b, 'path', 34);
  const repA = on(b, 'replay', 34);
  const resA = on(b, 'reset', 34);
  const heaA = on(b, 'healthy', 32);
  const recA = on(b, 'recover', 34);
  const isoA = on(b, 'isolate', 32);
  const rootA = on(b, 'root', 30);

  // Top centered concept formula directly on pure black
  const topTex = `\\text{Shrinking }\\;${vTdiag}\\;:\\;${col(P.purple, '\\text{LLM Agent}')}\\;+\\;${col(P.cyan, '\\text{MGraph What-If Replay}')}`;
  tex(g, topTex, 960, 82, 36, {a:Math.max(intro*.85, grpA), write:on(b, 'skills', 44)});

  // ── LEFT: Skill-Encoded Diagnostic LLM Agent Emblem (x = 180..445) ───────
  const ax = 305, ay = 440, ar = 66;
  const hexPts:XY[] = Array.from({length:6}, (_, i) => {
    const q = -Math.PI/2 + i*Math.PI/3;
    return [ax + ar*Math.cos(q), ay + ar*Math.sin(q)];
  });
  const agA = Math.max(intro*.5, ageA);
  g.poly(hexPts, {fill:P.purple, line:P.white, st:1.6, a:agA, fillAlpha:.22, main:true});
  ink(g, 'LLM', ax, ay-12, 24, agA, P.white, 'center', 'anchor', 700);
  ink(g, 'Agent', ax, ay+16, 22, agA, P.purple, 'center', 'anchor', 700);
  ink(g, '诊断技能库 · Skills', ax, ay+104, 20, agA*.85, P.gloss);

  // 3 quiet telemetry input ticks feeding the LLM Agent from left
  const inputs = ['HW', 'MW', 'App'];
  inputs.forEach((lbl, i) => {
    const iy = ay - 56 + i*56;
    g.line([165, iy, ax-ar-8, iy], P.axis, 1.3, agA*.7, true);
    ink(g, lbl, 152, iy, 20, agA*.8, P.gloss, 'right');
  });

  // Clean arrow from LLM Agent -> MGraph
  g.line([ax+ar+12, ay, 535, ay], P.purple, 2.2, agA*Math.max(.35, grpA), true);
  if (grpA > .1) {
    streamDots(g, f, at(b, 'graph'), [[ax+ar+12, ay], [535, ay]], 56, 2, P.purple, agA*grpA, 5);
  }

  // ── RIGHT HERO: MGraph All-Rank Dependency DAG (4 Ranks × 5 Stages) ──────
  const R = 4, C = 5;
  const GX0 = 620, GY0 = 235, DX = 262, DY = 135;
  const pos = (r:number, c:number):XY => [GX0 + c*DX, GY0 + r*DY];

  // Quiet rank rails & labels
  for (let r = 0; r < R; r++) {
    const ry = GY0 + r*DY;
    g.line([GX0-32, ry, GX0+(C-1)*DX+36, ry], P.axis, 1, intro*.28, false, true);
    ink(g, `R${r}`, GX0-54, ry, 21, intro*.85, P.gloss, 'right', 'number');
  }
  if (tplA > .01) {
    ink(g, 'Shared Execution Graph Template · 共享拓扑模板', GX0+2*DX, 180, 21, tplA*.85, P.lightCyan);
  }

  // DAG intra-rank + cross-rank collective edges
  const edges:readonly [number, number, number, number][] = [
    // Horizontal stage progression
    ...[0, 1, 2, 3].flatMap(r => [0, 1, 2, 3].map(c => [r, c, r, c+1] as [number, number, number, number])),
    // Cross-rank collective sync dependencies (why 1 slow GPU stalls every peer!)
    [1, 1, 0, 2], [1, 1, 2, 2], [1, 1, 3, 2],
    [0, 2, 1, 3], [2, 2, 3, 3], [2, 2, 1, 3],
    [1, 3, 0, 4], [1, 3, 2, 4], [3, 3, 2, 4],
  ];
  for (const [r0, c0, r1, c1] of edges) {
    const [x0, y0] = pos(r0, c0), [x1, y1] = pos(r1, c1);
    const dx = x1-x0, dy = y1-y0, d = Math.hypot(dx, dy);
    const pad = 22;
    const isCross = r0 !== r1;
    // Highlight cascading stall edges from root (1,1) when victims flare, then calm on replay!
    const fromRoot = (r0 === 1 && c0 === 1) || (c0 >= 2 && c1 > c0);
    const redEdge = fromRoot ? vicA*(1-resA) : 0;
    const baseA = intro*Math.max(.35, grpA)*(isCross ? .45 : .55);
    g.line([x0+dx*pad/d, y0+dy*pad/d, x1-dx*pad/d, y1-dy*pad/d], P.axis, 1.5, baseA*(1-redEdge), true);
    if (redEdge > .01) {
      g.line([x0+dx*pad/d, y0+dy*pad/d, x1-dx*pad/d, y1-dy*pad/d], P.coral, 2.0, redEdge*.75, true);
    }
  }

  // Critical Path polyline through the stalled chain: (1,0)->(1,1)->(2,2)->(1,3)->(0,4)
  if (pthA > .01) {
    const critPts:XY[] = [pos(1, 0), pos(1, 1), pos(2, 2), pos(1, 3), pos(0, 4)];
    g.path(critPts, P.gold, 3.0, pthA*(1-isoA*.45));
  }

  // Nodes: Root cause = (1, 1); Innocent stalled victims = all nodes at c >= 2!
  for (let r = 0; r < R; r++) {
    for (let c = 0; c < C; c++) {
      const [nx, ny] = pos(r, c);
      const isRoot = r === 1 && c === 1;
      const isVictim = c >= 2;
      const enter = intro*clamp((f - (c*6 + r*4))/24);
      if (isRoot) {
        // Root cause: blue -> coral (degraded) -> briefly green during What-If counterfactual test -> locked coral + gold box on isolate!
        const testGreen = resA*(1-isoA);
        const stayCoral = clamp(degA*(1-testGreen));
        const baseBlue = clamp(1 - degA);
        if (baseBlue > .005) g.dot(nx, ny, 18, P.blue, enter*baseBlue, true);
        if (stayCoral > .005) g.dot(nx, ny, mix(18, 22, degA), P.coral, enter*stayCoral, true);
        if (testGreen > .005) g.dot(nx, ny, 21, P.green, enter*testGreen, true);
        g.path(arc(nx, ny, 22, 0, 2*Math.PI, 36), P.white, 1.5, enter*.9);
        // Gold SurroundingRectangle isolating the TRUE root-cause GPU!
        if (isoA > .01) {
          surround(g, [nx-34, ny-34, 68, 68], P.gold, isoA, 2.2);
          ink(g, 'Root-Cause GPU', nx, ny-52, 21, isoA*Math.max(.5, rootA), P.gold, 'center', 'anchor', 700);
        } else if (resA > .05) {
          ink(g, 'What-If Reset', nx, ny-44, 20, resA*(1-isoA), P.green, 'center', 'anchor', 700);
        }
      } else if (isVictim) {
        // Innocent victims flare red identically to root cause, then smoothly clear back to calm dim blue/green on What-If replay!
        const flare = vicA*(1-heaA);
        const calmA = dimTo(1 - isoA*.62, .30);
        crossDot(g, nx, ny, mix(15, 18, flare), P.blue, P.coral, flare, enter*calmA, true);
        g.path(arc(nx, ny, 16, 0, 2*Math.PI, 32), P.white, 1.1, enter*calmA*.65);
      } else {
        const calmA = dimTo(1 - isoA*.68, .28);
        g.dot(nx, ny, 15, P.blue, enter*calmA, true);
        g.path(arc(nx, ny, 15, 0, 2*Math.PI, 32), P.white, 1.1, enter*calmA*.55);
      }
    }
  }
  // Victim label before What-If clears them
  if (vicA > .05 && heaA < .95) {
    ink(g, 'Stalled Victims · 无辜连坐卡', GX0+3*DX, GY0+3*DY+48, 22, vicA*(1-heaA), P.coral);
  }
  if (isoA > .05) {
    ink(g, 'Victims Cleared · 受害者排除', GX0+3*DX, GY0+3*DY+48, 22, isoA, P.green);
  }

  // ── BOTTOM: Recoverable Step-Time Counterfactual Bar (y = 755..820) ──────
  const BX = 590, BW = 1090, BY = 755, BH = 34;
  if (repA > .01) {
    const rec = Math.max(heaA*.5, recA);
    // Ghost outline of stalled step time
    cell(g, [BX, BY, BW, BH], repA*.55, {line:P.coral, st:1.3, dashed:true});
    // Recovered healthy step time shrinks cleanly!
    const liveW = mix(BW, BW*.56, rec);
    matte(g, [BX, BY, liveW, BH], P.coral, repA*(1-rec), {fillAlpha:.82});
    matte(g, [BX, BY, liveW, BH], P.green, repA*rec, {fillAlpha:.86});
    ink(g, 'Step Time', BX-20, BY+BH/2, 20, repA*.9, P.gloss, 'right');
    if (rec > .15) {
      braceH(g, BX+liveW, BX+BW, BY+BH+8, 1, P.gold, repA*rec);
      ink(g, 'Recoverable Δt · 可挽回步时', BX+(liveW+BW)/2, BY+BH+48, 21, repA*rec, P.gold);
    }
  }
}
