// Act 5.8–5.10 · Refined 3B1B Cinema Implementation:
// s08: Eq 18 T_lost = T_detect + T_diagnose + T_restart + T_reload + 3D GPU Cluster Lattice + ETTR Pie Gauge
// s09: Three-Layer Full-Stack Telemetry (Hardware -> Middleware/Flight Recorder -> App Global Clock)
// s10: Diagnostic LLM Agent + MGraph All-Rank Dependency Graph & Counterfactual What-If Replay
import {drawGrid3D, makeCam3D, type Cam3D, type Vec3} from '../../cinema3d';
import {
  Clock, Stage, P, G, arc, at, braceH, cell, cite, clamp, col, crossDot, crossGrad, cycle, dimTo,
  gradBlock, ink, lin, mix, mono, on, pieGauge, pulseDot, streamDots, surround, swapIn, swapOut, tex,
  vTdet, vTdiag, vTlost, vTrel, vTrest, type GradPair, type XY,
} from './kit';

const proj3 = (cam:Cam3D, p:Vec3):XY => { const q = cam.project(p); return [q.x, q.y]; };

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
  const eqOut = swapOut(b, 'eq', 24, 12);
  const eqIn = swapIn(b, 'eq', 28);
  const eqA = on(b, 'eq', 34);
  const detA = on(b, 'detect', 30);
  const diaA = on(b, 'diagnose', 30);
  const resA = on(b, 'restart', 30);
  const relA = on(b, 'reload', 30);
  const ettrA = on(b, 'ettr', 34);
  const cmpA = on(b, 'compress', 36);

  cite(g, 'Eq 18', eqA);

  // ── Hero Top Equation (Eq 18) — strictly separated 12f title -> Eq swap! ──
  if (eqOut > .005) {
    ink(g, '大规模集群日常故障', 960, 102, 36, intro*eqOut, P.white);
  }
  if (eqIn > .005) {
    const eqFull = `${vTlost}\\;=\\;${vTdet}\\;+\\;${vTdiag}\\;+\\;${vTrest}\\;+\\;${vTrel}`;
    tex(g, eqFull, 960, 102, 44, {a:eqIn, write:on(b, 'eq', 50)});
  }

  // Spotlight: 3D cluster lattice active before Eq 18, then gracefully dims while Eq 18 bar + ETTR lead
  const gridSpot = dimTo(1 - eqA*.58, .38);

  // ── Upper-Left: Restored Signature 3D GPU Cluster Lattice (x ≈ 215..885, y ≈ 215..525)
  const clA = Math.max(intro*.85, cluA)*gridSpot;
  const yaw = mix(-.64, -.38, lin(f, 0, b.row.frames));
  const cam = makeCam3D({yaw, pitch:.54, dist:9.6, cx:545, cy:374, scale:685, target:[0, 0, 0]});
  drawGrid3D(g, cam, {
    xRange:[-2.5, 2.5], yRange:[-2.0, 2.0], stepX:.625, stepY:.5,
    color:P.blue, borderColor:P.cyan, a:.34*clA, borderAlpha:.82*clA, main:true,
  });

  // 9 × 9 GPU nodes on the 3D floor (smooth dual-layer blue -> green crossfade on compress, zero hard cuts)
  const stopDim = 1 - stopA*.30*(1-eqA);
  for (let i = -4; i <= 4; i++) {
    for (let j = -4; j <= 4; j++) {
      const [px, py] = proj3(cam, [i*.56, j*.44, 0]);
      const enter = intro*clamp((f - ((i+4)*2 + (j+4)*2))/24);
      crossDot(g, px, py, 3.4, P.blue, P.green, cmpA, enter*clA*.78*stopDim, true);
    }
  }

  // 4 distinct 3D fault beacons rising from the cluster lattice + restrained focal glow (glow = 6.5) on active tips
  const faultBeacons:readonly [string, string, number, number, number][] = [
    ['EP Timeout', P.coral, timA, 2.0, -1.6],
    ['ECC Error', P.orange, eccA, -2.5, 1.0],
    ['NaN', P.gold, nanA, 0.0, 2.2],
    ['Silent SDC', P.purple, sdcA, 2.6, 1.8],
  ];
  const pulse = .5 + .5*Math.sin(f/9);
  faultBeacons.forEach(([label, cCol, la, gi, gj], idx) => {
    if (la <= .01) return;
    const ba = la*Math.max(gridSpot, .78);
    const base = proj3(cam, [gi*.56, gj*.44, 0]);
    const tip = proj3(cam, [gi*.56, gj*.44, .82]);
    g.line([base[0], base[1], tip[0], tip[1]], cCol, 2.2, ba*.92, false, false, false);
    g.dot(base[0], base[1], 7.5 + 2.5*pulse, cCol, ba*.34, false, 0);
    g.dot(tip[0], tip[1], 6.8, cCol, ba, true, 6.5*ba);
    g.dot(tip[0], tip[1], 2.6, P.white, ba, false, 0);

    // Clean vertical fault legend strictly in the open center column (x = 975..1240, zero grid intersection!)
    const ly = 266 + idx*58;
    g.dot(988, ly, 6, cCol, ba, false, 5*ba);
    ink(g, label, 1008, ly, 21, ba, cCol, 'left');
  });

  // ── Upper-Right: Luminous 3B1B ETTR Pie Gauge (x = 1520, y = 345, r = 104)
  const pieA = Math.max(cluA*.32, ettrA);
  const lostFrac = mix(.22, .05, cmpA);
  const ettrFrac = 1 - lostFrac;
  pieGauge(g, 1520, 345, 104, ettrFrac, P.green, pieA, {fill2:P.cyan, bgFill:P.coral, bgFill2:P.orange, bgAlpha:.86});
  ink(g, 'ETTR', 1520, 331, 28, pieA, P.bg, 'center', 'anchor', 700);
  ink(g, `${Math.round(ettrFrac*100)}%`, 1520, 365, 24, pieA, P.bg, 'center', 'number', 700);
  ink(g, 'Effective Training Time Ratio', 1520, 480, 20, pieA*.88, P.gloss);

  // ── Lower Hero Apparatus: 4-Segment Proportional T_lost Bar (y = 575..661) ─
  const BX0 = 190, TOTAL_W = 1540, BY = 575, BH = 86;
  const shrink = mix(1, .56, cmpA);
  const wDet = 330*shrink, wDia = 450*shrink, wRes = 390*shrink, wRel = 370*shrink;
  const barW = wDet + wDia + wRes + wRel;

  if (cmpA > .01) {
    cell(g, [BX0, BY, TOTAL_W, BH], cmpA*.42, {line:P.axis, st:1.2, dashed:true});
    const recX = BX0 + barW + 8, recW = Math.max(0, BX0 + TOTAL_W - recX);
    if (recW > 12) {
      gradBlock(g, [recX, BY, recW, BH], P.blue, P.green, cmpA*.32, {line:P.green, st:1.2, fillAlpha:.85});
    }
    g.line([BX0+TOTAL_W-10, BY+BH/2, BX0+barW+16, BY+BH/2], P.green, 2.2, cmpA, true);
    ink(g, 'Compress All 4 Terms', (BX0+barW+BX0+TOTAL_W)/2, BY-24, 21, cmpA, P.green);
  }

  // Spotlight per term as narrated, then all 4 full ink on ettr/compress (luminous adjacent-hue gradients)
  const allFull = Math.max(ettrA, cmpA);
  const segs:readonly [number, number, GradPair, string, string, number, number][] = [
    [BX0, wDet, G.coralOrange, '发现', vTdet, detA, Math.max(detA*(1-diaA*.76), allFull)],
    [BX0+wDet, wDia, [P.orange, P.gold], '定位', vTdiag, diaA, Math.max(diaA*(1-resA*.76), allFull)],
    [BX0+wDet+wDia, wRes, G.goldOrange, '重启', vTrest, resA, Math.max(resA*(1-relA*.76), allFull)],
    [BX0+wDet+wDia+wRes, wRel, G.blueCyan, '重载', vTrel, relA, Math.max(relA*(1-ettrA*.4), allFull)],
  ];
  for (const [sx, sw, [c1, c2], lbl, texSym, enterA, spot] of segs) {
    if (enterA <= .005) continue;
    const al = enterA*dimTo(spot, .28);
    gradBlock(g, [sx, BY, sw, BH], c1, c2, al, {fillAlpha:.92});
    if (sw > 120) ink(g, lbl, sx+sw/2, BY+BH/2, 24, al, P.bg, 'center', 'anchor', 700);
    tex(g, texSym, sx+sw/2, BY+BH+42, 28, {a:al});
  }

  // Gliding 1.5px gold SurroundingRectangle tracking each narrated term of Eq 18
  if (detA > .01 && ettrA < .95) {
    let hx = BX0, hw = wDet;
    hx = mix(hx, BX0+wDet, diaA); hw = mix(hw, wDia, diaA);
    hx = mix(hx, BX0+wDet+wDia, resA); hw = mix(hw, wRes, resA);
    hx = mix(hx, BX0+wDet+wDia+wRes, relA); hw = mix(hw, wRel, relA);
    surround(g, [hx-5, BY-5, hw+10, BH+10], P.gold, detA*(1-ettrA)*.95, 1.5);
  }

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

  // Spotlight envelopes across the 3 horizontal strata (1.0 active vs 0.24 dimmed context)
  const aHw = Math.max(intro*.22, hwA)*dimTo(Math.max(hwA*(1-midA*.76), gloA*.72), .26);
  const aMid = Math.max(intro*.14, midA)*dimTo(Math.max(midA*(1-appA*.76), gloA*.72), .26);
  const aApp = Math.max(intro*.14, appA)*dimTo(Math.max(appA, gloA), .26);

  const X0 = 210, X1 = 1730;
  g.line([X0, 398, X1, 398], P.axis, 1, intro*.35, false, true);
  g.line([X0, 602, X1, 602], P.axis, 1, intro*.35, false, true);

  // ── BOTTOM STRATUM (y = 620..785): Hardware Layer ────────────────────────
  const Y_HW = 635;
  gradBlock(g, [X0, Y_HW, 12, 126], P.blue, P.lightCyan, aHw, {dir:'y', line:P.lightCyan, st:0, fillAlpha:.94});
  ink(g, 'Hardware Layer', X0+28, Y_HW+28, 26, aHw, P.blue, 'left', 'anchor', 700);
  ink(g, '硬件巡检 / 网络诊断 / 节点监控', X0+28, Y_HW+62, 20, aHw*.85, P.gloss, 'left');
  ink(g, 'GPU / Link / Node', X0+28, Y_HW+98, 20, aHw*.72, P.lightCyan, 'left');

  const HX = 650, HW_STEP = 128;
  const hwBaseY = Y_HW + 122;
  g.line([HX-12, hwBaseY, HX+8*HW_STEP-20, hwBaseY], P.axis, 1.2, aHw*.5, false, true);
  for (let i = 0; i < 8; i++) {
    const bx = HX + i*HW_STEP;
    const isSlow = i === 5;
    const normalH = 42 + 6*Math.sin(f*.06 + i*1.2);
    const barH = isSlow ? mix(normalH, 114, slowA) : normalH;
    if (isSlow && slowA > .01) {
      crossGrad(g, [bx, hwBaseY-barH, 64, barH], G.blueCyan, G.coralOrange, slowA, aHw, {dir:'y', fillAlpha:.92});
      surround(g, [bx-6, hwBaseY-barH-6, 76, barH+12], P.coral, aHw*slowA, 1.5);
      g.dot(bx+32, hwBaseY-barH-8, 5, P.coral, aHw*slowA, false, 6*slowA);
      ink(g, 'Fail-Slow', bx+32, hwBaseY-barH-26, 20, aHw*slowA, P.coral, 'center', 'anchor', 700);
    } else {
      gradBlock(g, [bx, hwBaseY-barH, 64, barH], P.blue, P.lightCyan, aHw, {dir:'y', fillAlpha:.90});
    }
    ink(g, `G${i}`, bx+32, hwBaseY+22, 20, aHw*.78, P.gloss, 'center', 'number');
  }

  // ── MIDDLE STRATUM (y = 420..585): Middleware Layer + Flight Recorder ────
  const Y_MID = 434;
  gradBlock(g, [X0, Y_MID, 12, 134], P.cyan, P.lightCyan, aMid, {dir:'y', line:P.lightCyan, st:0, fillAlpha:.94});
  ink(g, 'Middleware Layer', X0+28, Y_MID+28, 26, aMid, P.lightCyan, 'left', 'anchor', 700);
  ink(g, '通信探针 / 核调试 / 飞行记录仪', X0+28, Y_MID+62, 20, aMid*.85, P.gloss, 'left');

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

  if (fliA > .01) {
    const cx = 1465, cy = Y_MID+68, r = 54;
    const cellsN = 12;
    const freezePhase = hangA > .5 ? at(b, 'hang')*.08 : f*.08;
    for (let k = 0; k < cellsN; k++) {
      const q = -Math.PI/2 + (k/cellsN)*2*Math.PI;
      const dx = cx + r*Math.cos(q), dy = cy + r*Math.sin(q);
      const active = Math.exp(-(((k - (freezePhase%cellsN) + cellsN)%cellsN)**2)/3.5);
      crossDot(g, dx, dy, mix(5, 8, active), P.lightCyan, P.gold, hangA*active, aMid*fliA, true, 5.5*active);
    }
    g.path(arc(cx, cy, r, 0, 2*Math.PI, 48), P.axis, 1.2, aMid*fliA*.45);
    ink(g, 'Flight Recorder', cx+r+18, cy-14, 20, aMid*fliA, P.white, 'left', 'anchor', 700);
    ink(g, 'Hang Saved', cx+r+18, cy+16, 20, aMid*fliA*Math.max(hangA, exitA), P.gold, 'left');
  }

  // ── TOP STRATUM (y = 215..380): Application Layer & Fine-Grained Profiling
  const Y_APP = 228;
  gradBlock(g, [X0, Y_APP, 12, 134], P.blue, P.green, aApp, {dir:'y', line:P.green, st:0, fillAlpha:.94});
  ink(g, 'Application Layer', X0+28, Y_APP+28, 26, aApp, P.green, 'left', 'anchor', 700);
  ink(g, '结构化日志 / 逐卡算子剖析', X0+28, Y_APP+62, 20, aApp*.85, P.gloss, 'left');
  ink(g, 'Structured Logs + GPU Events', X0+28, Y_APP+98, 20, aApp*.75*Math.max(.4, logA), P.green, 'left');

  const AX0 = 650, AX1 = 1690;
  for (let r = 0; r < 4; r++) {
    const ry = Y_APP + 12 + r*31;
    g.line([AX0, ry+11, AX1, ry+11], P.axis, 1, aApp*.30);
    ink(g, `R${r}`, AX0-16, ry+11, 20, aApp*.82, P.gloss, 'right', 'number');
    const ops:readonly [number, number, GradPair][] = [
      [0, 185, G.blueCyan], [198, 220, G.cyanGreen], [430, 145, G.blueGreen],
      [588, 250, G.purpleMag], [850, 175, G.blueCyan],
    ];
    for (const [ox, ow, [c1, c2]] of ops) {
      const jitter = r === 2 && ox === 588 ? 42 : 0;
      gradBlock(g, [AX0+ox, ry, ow+jitter, 22], c1, c2, aApp*Math.max(.35, evtA), {fillAlpha:.90});
    }
  }

  // ── UNIFIED GLOBAL CLOCK VERTICAL LOCK BEAM in the open x=1388 corridor (0 text hits!) ─
  if (gloA > .01) {
    const beamX = 1388; // Strictly clear of GPU Kernel Debug (..1290), Fail-Slow (..1362), Flight Recorder (1411..), G6 (1418..)
    const yEnd = mix(208, 775, gloA);
    g.line([beamX, 208, beamX, yEnd], P.gold, 2.2, gloA*.92, false, true);
    g.dot(beamX, 208, 6, P.gold, gloA, false, 6*gloA);
    if (yEnd > 295) g.dot(beamX, 295, 5.5, P.gold, gloA);
    if (yEnd > 502) g.dot(beamX, 502, 5.5, P.gold, gloA);
    if (yEnd > 700) g.dot(beamX, 700, 5.5, P.gold, gloA);
    if (yEnd > 760) g.dot(beamX, 775, 6, P.gold, gloA, false, 6*gloA);
    pulseDot(g, [[beamX, 208], [beamX, 775]], cycle(f-at(b, 'global'), 96), P.gold, gloA, 6, 6.5);
    ink(g, 'Global Aligned Clock', beamX, 188, 22, gloA, P.gold, 'center', 'anchor', 700);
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
  const isoOut = swapOut(b, 'isolate', 20, 10);
  const isoIn = swapIn(b, 'isolate', 24);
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
  g.path(arc(ax, ay, ar+12, 0, 2*Math.PI, 48), P.purple, 1.5, agA*.55, false, true);
  g.poly(hexPts, {fill:P.purple, fill2:P.magenta, line:P.white, st:1.6, a:agA, fillAlpha:.26, main:true});
  for (let s = 0; s < 3; s++) {
    const q = f/110 + s*2*Math.PI/3;
    g.dot(ax + (ar+12)*Math.cos(q), ay + (ar+12)*Math.sin(q), 4.5, P.gold, agA*Math.max(.35, ageA), false, 5*agA);
  }
  ink(g, 'LLM', ax, ay-12, 24, agA, P.white, 'center', 'anchor', 700);
  ink(g, 'Agent', ax, ay+16, 22, agA, P.purple, 'center', 'anchor', 700);
  ink(g, '诊断技能库', ax, ay+108, 21, agA*.85, P.gloss);

  const inputs = ['HW', 'MW', 'App'];
  inputs.forEach((lbl, i) => {
    const iy = ay - 56 + i*56;
    g.line([165, iy, ax-ar-18, iy], P.axis, 1.3, agA*.7, true);
    ink(g, lbl, 152, iy, 20, agA*.8, P.gloss, 'right');
  });

  g.line([ax+ar+18, ay, 535, ay], P.purple, 2.2, agA*Math.max(.35, grpA), true);
  if (grpA > .1) {
    streamDots(g, f, at(b, 'graph'), [[ax+ar+18, ay], [535, ay]], 56, 2, P.purple, agA*grpA, 5, 5);
  }

  // ── RIGHT HERO: MGraph All-Rank Dependency DAG (4 Ranks × 5 Stages) ──────
  const R = 4, C = 5;
  const GX0 = 620, GY0 = 235, DX = 262, DY = 135;
  const pos = (r:number, c:number):XY => [GX0 + c*DX, GY0 + r*DY];

  for (let r = 0; r < R; r++) {
    const ry = GY0 + r*DY;
    g.line([GX0-32, ry, GX0+(C-1)*DX+36, ry], P.axis, 1, intro*.28, false, true);
    ink(g, `R${r}`, GX0-54, ry, 21, intro*.85, P.gloss, 'right', 'number');
  }
  if (tplA > .01) {
    ink(g, 'Shared Execution Graph Template', GX0+2*DX, 180, 21, tplA*.85, P.lightCyan);
  }

  const edges:readonly [number, number, number, number][] = [
    ...[0, 1, 2, 3].flatMap(r => [0, 1, 2, 3].map(c => [r, c, r, c+1] as [number, number, number, number])),
    [1, 1, 0, 2], [1, 1, 2, 2], [1, 1, 3, 2],
    [0, 2, 1, 3], [2, 2, 3, 3], [2, 2, 1, 3],
    [1, 3, 0, 4], [1, 3, 2, 4], [3, 3, 2, 4],
  ];
  for (const [r0, c0, r1, c1] of edges) {
    const [x0, y0] = pos(r0, c0), [x1, y1] = pos(r1, c1);
    const dx = x1-x0, dy = y1-y0, d = Math.hypot(dx, dy);
    const pad = 22;
    const isCross = r0 !== r1;
    const fromRoot = (r0 === 1 && c0 === 1) || (c0 >= 2 && c1 > c0);
    const redEdge = fromRoot ? vicA*(1-resA) : 0;
    const baseA = intro*Math.max(.35, grpA)*(isCross ? .45 : .55);
    g.line([x0+dx*pad/d, y0+dy*pad/d, x1-dx*pad/d, y1-dy*pad/d], P.axis, 1.5, baseA*(1-redEdge), true);
    if (redEdge > .01) {
      g.line([x0+dx*pad/d, y0+dy*pad/d, x1-dx*pad/d, y1-dy*pad/d], P.coral, 2.0, redEdge*.75, true);
    }
  }

  if (pthA > .01) {
    const critPts:XY[] = [pos(1, 0), pos(1, 1), pos(2, 2), pos(1, 3), pos(0, 4)];
    g.path(critPts, P.gold, 3.0, pthA*(1-isoA*.45));
    if (repA > .05) {
      pulseDot(g, critPts, cycle(f-at(b, 'replay'), 110), P.gold, repA*(1-isoA*.4), 6, 6.5);
    }
  }

  for (let r = 0; r < R; r++) {
    for (let c = 0; c < C; c++) {
      const [nx, ny] = pos(r, c);
      const isRoot = r === 1 && c === 1;
      const isVictim = c >= 2;
      const enter = intro*clamp((f - (c*6 + r*4))/24);
      if (isRoot) {
        const testGreen = resA*(1-isoA);
        const stayCoral = clamp(degA*(1-testGreen));
        const baseBlue = clamp(1 - degA);
        if (baseBlue > .005) g.dot(nx, ny, 18, P.blue, enter*baseBlue, true);
        if (stayCoral > .005) g.dot(nx, ny, mix(18, 22, degA), P.coral, enter*stayCoral, true, 6.5*stayCoral);
        if (testGreen > .005) g.dot(nx, ny, 21, P.green, enter*testGreen, true, 6*testGreen);
        g.path(arc(nx, ny, 22, 0, 2*Math.PI, 36), P.white, 1.5, enter*.9);
        if (isoA > .01) {
          surround(g, [nx-34, ny-34, 68, 68], P.gold, isoA, 1.5);
        }
        // Strictly separated What-If Reset -> Root-Cause GPU label swap (zero overlap, 35px clear of edges)
        if (resA > .01 && isoOut > .01) {
          ink(g, 'What-If Reset', nx, ny-56, 20, resA*isoOut, P.green, 'center', 'anchor', 700);
        }
        if (isoIn > .01) {
          ink(g, 'Root-Cause GPU', nx, ny-56, 21, isoIn*Math.max(.6, rootA), P.gold, 'center', 'anchor', 700);
        }
      } else if (isVictim) {
        const flare = vicA*(1-heaA);
        const calmA = dimTo(1 - isoA*.70, .24);
        crossDot(g, nx, ny, mix(15, 18, flare), P.blue, P.coral, flare, enter*calmA, true);
        g.path(arc(nx, ny, 16, 0, 2*Math.PI, 32), P.white, 1.1, enter*calmA*.65);
      } else {
        const calmA = dimTo(1 - isoA*.74, .24);
        g.dot(nx, ny, 15, P.blue, enter*calmA, true);
        g.path(arc(nx, ny, 15, 0, 2*Math.PI, 32), P.white, 1.1, enter*calmA*.55);
      }
    }
  }
  if (vicA > .05 && heaA < .95) {
    ink(g, 'Stalled Victims', GX0+3*DX, GY0+3*DY+48, 22, vicA*(1-heaA), P.coral);
  }
  if (isoA > .05) {
    ink(g, 'Victims Cleared', GX0+3*DX, GY0+3*DY+48, 22, isoA, P.green);
  }

  // ── BOTTOM: Recoverable Step-Time Counterfactual Bar (y = 755..820) ──────
  const BX = 590, BW = 1090, BY = 755, BH = 34;
  if (repA > .01) {
    const rec = Math.max(heaA*.5, recA);
    cell(g, [BX, BY, BW, BH], repA*.55, {line:P.coral, st:1.3, dashed:true});
    const liveW = mix(BW, BW*.56, rec);
    crossGrad(g, [BX, BY, liveW, BH], G.coralOrange, G.blueGreen, rec, repA, {fillAlpha:.92});
    ink(g, 'Step Time', BX-20, BY+BH/2, 20, repA*.9, P.gloss, 'right');
    if (rec > .15) {
      braceH(g, BX+liveW, BX+BW, BY+BH+8, 1, P.gold, repA*rec);
      ink(g, 'Recoverable Δt', BX+(liveW+BW)/2, BY+BH+48, 21, repA*rec, P.gold);
    }
  }
}
