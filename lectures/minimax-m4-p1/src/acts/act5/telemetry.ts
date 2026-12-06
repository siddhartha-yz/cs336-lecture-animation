// Act 5.8–5.10: Eq 18 T_lost & 3D Cluster Lattice, Full-Stack Telemetry Tower, MGraph What-If Replay.
import {drawGrid3D, makeCam3D, type Cam3D, type Vec3} from '../../cinema3d';
import {
  Clock, Stage, P, arc, at, between, clamp, col, cycle, dial, dimTo, ease, hPath, ink, intervals,
  lin, mix, off, on, packet, rail, ramp, stream, tex, texW, trace,
  vTdet, vTdiag, vTlost, vTrel, vTrest, type XY,
} from './kit';

const proj = (cam:Cam3D, p:Vec3):XY => { const q = cam.project(p); return [q.x, q.y]; };

// ── 5.8 · Eq 18 T_lost Decomposition + 3D Cluster Lattice + ETTR Dial ──────
export function lostTime(g:Stage, b:Clock) {
  const f = b.frame;
  const skel = clamp(f/18);
  const eqA = on(b, 'eq', 28);
  const comp = on(b, 'compress', 54);
  const ettr = on(b, 'ettr', 30);

  ink(g, '§3.2.4 · Cluster Fault Tolerance & Eq 18', 165, 76, 28, skel, P.gloss, 'left');
  ink(g, '大规模集群稳定性与有效训练工时', 1755, 76, 24, skel, P.gloss, 'right');

  // ── TOP BAND: Eq 18 Colour-Linked LaTeX Write + 4-Segment Compression Bar ──
  const eqPieces:readonly [string, string][] = [
    [`${vTlost} = `, 'lost'],
    [vTdet, 'detect'],
    [` + ${vTdiag}`, 'diagnose'],
    [` + ${vTrest}`, 'restart'],
    [` + ${vTrel}`, 'reload'],
  ];
  const eqWs = eqPieces.map(([s]) => texW(s, 42));
  const eqTot = eqWs.reduce((acc, w) => acc+w, 0)+22*(eqPieces.length-1);
  let ex = 960-eqTot/2;
  const termCenters:number[] = [];
  eqPieces.forEach(([s, cue], i) => {
    tex(g, s, ex, 152, 42, {align:'left', a:on(b, cue, 16), write:on(b, cue, 42)});
    if (i > 0) termCenters.push(ex+eqWs[i]/2);
    ex += eqWs[i]+22;
  });

  // 4-Segment Time-Lost Bar directly below Eq 18, compressing cleanly on `compress`!
  const BX0 = 190, BW = 1540, BY = 228, BH = 40;
  const segSpecs:readonly [string, string, string, string][] = [
    ['detect', P.coral, P.orange, 'Detect'],
    ['diagnose', P.orange, P.gold, 'Diagnose'],
    ['restart', P.gold, P.orange, 'Restart'],
    ['reload', P.cyan, P.blue, 'Reload'],
  ];
  const shrink = 1-.44*comp;
  const segW = (BW/4)*shrink;
  segSpecs.forEach(([cue, c1, c2, lbl], i) => {
    const va = on(b, cue, 28);
    if (va <= .005) return;
    const sx = BX0+i*segW;
    g.gradRect([sx, BY, segW-4, BH], c1, c2, {a:va, line:P.white, st:1.2, glow:8*va*(1-.5*comp)});
    ink(g, lbl, sx+(segW-4)/2, BY+BH/2, 21, va, P.bg, 'center', 'anchor', 700);
    // Subtle S-ribbon linking each bar segment up to its colour-matched LaTeX term!
    const tc = termCenters[i];
    g.zoomRibbon([tc-46, tc+46, 184], [sx+4, sx+segW-8, BY], c1,
      {fill2:c2, line:c1, st:1, a:va*.42, fillAlpha:.08});
  });
  // Freed green training time revealed on the right when all four terms compress!
  if (comp > .02) {
    const fx = BX0+4*segW+6, fw = BX0+BW-fx;
    g.gradRect([fx, BY, fw, BH], P.cyan, P.green, {a:comp, line:P.white, st:1.4, glow:12*comp});
    const lblA = comp*clamp((fw-280)/140);
    ink(g, 'Recovered · 挽回工时', fx+fw/2, BY+BH/2, 22, lblA, P.bg, 'center', 'anchor', 700);
  }
  rail(g, BX0, BX0+BW, 294, Math.max(skel*.35, eqA));

  // ── BOTTOM-LEFT: 3D GPU Cluster Lattice with 4 Routine Fault Beacons ──
  const clA = Math.max(skel*.8, on(b, 'cluster', 28));
  const yaw = mix(-.62, -.38, lin(f, 0, b.row.frames));
  const cam = makeCam3D({yaw, pitch:.58, dist:9.2, cx:520, cy:580, scale:980, target:[0, 0, 0]});
  drawGrid3D(g, cam, {
    xRange:[-2.6, 2.6], yRange:[-2.2, 2.2], stepX:.65, stepY:.55,
    color:P.blue, borderColor:P.cyan, a:.26*clA, borderAlpha:.7*clA, main:true,
  });

  // 9 × 9 GPU nodes on the 3D floor.
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
    const [px, py] = proj(cam, [i*.58, j*.48, 0]);
    if (py > 820) continue;
    const okCol = comp > .2 ? P.green : P.blue;
    g.dot(px, py, 3.6, okCol, clA*.72, true);
  }

  // 4 distinct fault beacons on the 3D lattice + right-column legend (zero clash).
  const faults:readonly [string, string, string, string, number, number][] = [
    ['timeout', 'EP / Collective Timeout', '集合通信超时', P.coral, 2, -2],
    ['ecc', 'Hardware ECC Error', '显存硬件报错', P.orange, -3, 1],
    ['nan', 'Numerical NaN', '数值溢出', P.gold, 0, 3],
    ['sdc', 'Silent Data Corruption', '静默数据损坏', P.purple, 3, 2],
  ];
  const pulse = .5+.5*Math.sin(f/9);
  faults.forEach(([cue, en, zh, color, gi, gj], idx) => {
    const va = on(b, cue, 28);
    if (va <= .005) return;
    const base = proj(cam, [gi*.58, gj*.48, 0]);
    const tip = proj(cam, [gi*.58, gj*.48, .85]);
    g.line([base[0], base[1], tip[0], tip[1]], color, 2.5, va, false, false, false, 8);
    g.dot(base[0], base[1], 11+4*pulse, color, va*.32);
    g.dot(tip[0], tip[1], 7.5, color, va, true, 12);
    g.dot(tip[0], tip[1], 3, P.white, va);

    // Clean legend row in the middle column (x = 925..1310).
    const ly = 420+idx*98;
    g.dot(945, ly, 7.5, color, va, true, 8);
    ink(g, en, 972, ly-18, 22, va, P.white, 'left');
    ink(g, zh, 972, ly+23, 20, va, P.gloss, 'left');
  });

  ink(g, 'Thousand-GPU Cluster · 千卡集群', 520, 814, 24, clA, P.gloss);
  ink(g, 'Routine Faults Interrupt Runs · 常规故障打断训练', 1105, 356, 23,
    on(b, 'routine', 28)*off(b, 'ettr', 30), P.coral);

  // ── BOTTOM-RIGHT: Glowing ETTR Progress Dial ──
  const dialA = Math.max(skel*.3, ettr);
  const cx = 1560, cy = 556, r = 116;
  const fillT = mix(.58, .96, comp);
  dial(g, cx, cy, r, fillT, P.green, dialA, Math.max(.4, comp));
  ink(g, 'ETTR', cx, cy-25, 36, dialA, P.green, 'center', 'anchor', 700);
  ink(g, comp > .5 ? 'High ↑' : 'At Risk', cx, cy+34, 22, ettr, comp > .5 ? P.gold : P.coral);
  ink(g, 'Effective Training Time Ratio', cx, 734, 22, ettr, P.white);
  ink(g, '有效训练时间比', cx, 782, 22, ettr, P.gloss);
}

// ── 5.9 · Full-Stack Three-Layer Telemetry Tower on a Global Clock ──────────
export function telemetry(g:Stage, b:Clock) {
  const f = b.frame;
  const skel = clamp(f/18);
  const stA = Math.max(skel*.75, on(b, 'stack', 28));
  const hwA = on(b, 'hardware', 28);
  const midA = on(b, 'middle', 28);
  const appA = on(b, 'app', 28);
  const glob = on(b, 'global', 44);

  ink(g, 'Full-Stack Telemetry · 全栈三层遥测', 165, 88, 32, skel, P.white, 'left');
  tex(g, `\\downarrow\\;${vTdet}`, 1755, 88, 42,
    {align:'right', a:Math.max(skel*.5, on(b, 'detect', 18)), write:on(b, 'detect', 44), glow:8});

  // Focus emphasis per stratum (all bright once global clock locks).
  const fHw = dimTo(Math.max(hwA*(1-midA), glob), .52);
  const fMid = dimTo(Math.max(midA*(1-appA), glob), .52);
  const fApp = dimTo(Math.max(appA, glob), .52);

  const LX = 165, RW = 1590, SH = 172;
  const Y_APP = 168, Y_MID = 376, Y_HW = 584;

  const drawStratum = (y:number, color:string, title:string, zh:string, active:number, dim:number) => {
    const al = Math.max(stA*.42, active)*dim;
    g.gradRect([LX, y, RW, SH], color, P.bg, {a:al*.32, line:color, st:1.2});
    g.data([LX, y, 10, SH], color, al, 10*active*dim);
    ink(g, title, LX+34, y+44, 28, al, color, 'left', 'anchor', 700);
    ink(g, zh, LX+34+220, y+44, 22, al, P.gloss, 'left');
  };

  // Subtle upward signal conduit along the far-left edge connecting the 3 strata.
  const sigPath:XY[] = [[130, Y_HW+SH/2], [130, Y_APP+SH/2]];
  g.path(sigPath, P.cyan, 2.2, stA*.7, false, true);
  stream(g, f, at(b, 'hardware'), sigPath, 96, 3, P.cyan, hwA, 5.5);

  // ── LAYER 3 (TOP): Application Layer · Global-Clock Per-Rank Profiling ──
  drawStratum(Y_APP, P.green, 'Application', '应用层', appA, fApp);
  ink(g, 'Structured Logging · 结构化日志', LX+34, Y_APP+96, 23, on(b, 'log', 28)*fApp, P.white, 'left');
  ink(g, 'Fine-Grained GPU Profiling · 逐卡算子剖析', LX+34, Y_APP+136, 22, on(b, 'event', 28)*fApp, P.gloss, 'left');

  const evA = on(b, 'event', 28)*fApp;
  const rkA = on(b, 'rank', 28)*fApp;
  if (evA > .005) {
    for (let r = 0; r < 3; r++) {
      const ry = Y_APP+36+r*48;
      const drift = (1-glob)*(r === 0 ? 48 : r === 1 ? -34 : 76);
      ink(g, 'R'+String(r), 1020, ry, 20, rkA, P.gloss, 'right', 'number');
      g.line([1036, ry, 1720, ry], P.axis, 1.2, evA*.65);
      const bx = 1140+drift;
      g.gradRect([bx, ry-10, 124, 20], P.cyan, P.green, {a:rkA, line:P.white, st:1});
      g.gradRect([bx+142, ry-10, 118+r*18, 20], P.blue, P.cyan, {a:rkA, line:P.white, st:1});
      g.gradRect([bx+292+r*18, ry-10, 108, 20], P.cyan, P.green, {a:rkA, line:P.white, st:1});
    }
  }

  // ── LAYER 2 (MIDDLE): Middleware Layer · PyTorch Flight Recorder ──
  drawStratum(Y_MID, P.lightCyan, 'Middleware', '中间件层', midA, fMid);
  const colA = on(b, 'collective', 28)*fMid;
  const epA = on(b, 'ep', 28)*fMid;
  ink(g, 'Collective & EP Inspectors · 集合通信探针', LX+34, Y_MID+96, 23, Math.max(colA*.7, epA), P.white, 'left');
  ink(g, 'py-spy  ·  GPU Kernel Debugger', LX+34, Y_MID+136, 22,
    Math.max(on(b, 'spy', 28)*.7, on(b, 'kernel', 28))*fMid, P.gloss, 'left');

  const flA = on(b, 'flight', 28)*fMid;
  const hangA = on(b, 'hang', 28)*fMid;
  const exitA = on(b, 'exit', 28)*fMid;
  if (flA > .005) {
    ink(g, 'PyTorch Flight Recorder · 飞行记录仪', 1350, Y_MID+32, 23, flA, P.lightCyan);
    const halt = at(b, 'exit');
    const prog = clamp((Math.min(f, halt)-at(b, 'flight'))/Math.max(1, halt-at(b, 'flight')));
    const baseY = Y_MID+136;
    g.line([1040, baseY, 1660, baseY], P.axis, 1.5, flA*.8);
    for (let i = 0; i < 20; i++) {
      const bx = 1054+i*24;
      const bh = 26+((i*7)%5)*11;
      const barA = ease((prog*20-i)*2.4)*flA;
      if (barA > .01) {
        g.gradRect([bx, baseY-bh, 14, bh], P.cyan, P.lightCyan, {a:barA, line:P.white, st:.8, glow:4*exitA});
      }
    }
    if (hangA > .01) {
      g.line([1540, Y_MID+62, 1540, baseY+10], P.gold, 3, hangA, false, true, false, 10);
      ink(g, 'Hang Preserved', 1646, Y_MID+78, 20, exitA, P.gold);
      ink(g, '退出后留存现场', 1646, Y_MID+122, 20, exitA, P.gold);
    }
  }

  // ── LAYER 1 (BOTTOM): Hardware Layer · Fail-Slow Detection Probes ──
  drawStratum(Y_HW, P.blue, 'Hardware', '硬件层', hwA, fHw);
  ink(g, 'GPU · Link · Node Fault Inspection', LX+34, Y_HW+96, 23,
    Math.max(on(b, 'inspect', 28), on(b, 'net', 28))*fHw, P.white, 'left');
  ink(g, 'Fail-Slow Anomaly Detection · 慢节点捕捉', LX+34, Y_HW+136, 22, on(b, 'slow', 28)*fHw, P.gold, 'left');

  const netA = Math.max(stA*.4, on(b, 'net', 28))*fHw;
  const nodeA = on(b, 'node', 28)*fHw;
  const slowA = on(b, 'slow', 34)*fHw;
  for (let i = 0; i < 4; i++) {
    const py = Y_HW+34+i*36;
    const isSlow = i === 2;
    g.line([1040, py, 1710, py], P.axis, 1.4, netA*.6);
    if (nodeA > .01) {
      const len = isSlow ? mix(220, 560, slowA) : 210+i*12;
      const colRay = isSlow && slowA > .2 ? P.gold : P.cyan;
      g.gradRect([1040, py-7, len*nodeA, 14], isSlow && slowA > .2 ? P.orange : P.blue, colRay,
        {a:nodeA, line:P.white, st:.8, glow:isSlow ? 10*slowA : 0});
      g.dot(1040+len*nodeA, py, isSlow ? 7 : 5, colRay, nodeA, true, isSlow ? 10*slowA : 0);
      if (isSlow && slowA > .15) {
        ink(g, 'Fail-Slow', 1040+len+16, py, 20, slowA, P.gold, 'left');
      }
    }
  }

  // ── GLOBAL ALIGNED CLOCK MERIDIAN piercing all three layers! ──
  if (glob > .01) {
    const gx = 1140;
    g.line([gx, 152, gx, 772], P.gold, 3, glob, false, true, true, 12);
    ink(g, 'One Globally Aligned Clock · 全局统一时钟对齐', 960, 822, 26, glob, P.gold);
  }
}

// ── 5.10 · Skill-Encoded LLM Agent + MGraph What-If Counterfactual Replay ───
const G_ROWS = [240, 360, 480, 600];
const G_COLS = [900, 1105, 1310, 1515, 1720];
type Edge = readonly [number, number, number, number];
const G_EDGES:Edge[] = [
  // Horizontal intra-rank ops.
  [0,0,1,0],[1,0,2,0],[2,0,3,0],[3,0,4,0],
  [0,1,1,1],[1,1,2,1],[2,1,3,1],[3,1,4,1],
  [0,2,1,2],[1,2,2,2],[2,2,3,2],[3,2,4,2],
  [0,3,1,3],[1,3,2,3],[2,3,3,3],[3,3,4,3],
  // Cross-rank collective sync dependencies (fanning out from root (0,1)).
  [0,1,1,0],[0,1,1,2],[1,0,2,1],[1,2,2,3],[2,1,3,2],[2,1,3,0],[3,2,4,3],[3,2,4,1],
];
const CRIT_EDGES:Edge[] = [[0,1,1,0],[1,0,2,1],[2,1,3,2],[3,2,4,3]];

function trimEdge([c, r, d, s]:Edge):[XY, XY] {
  const x0 = G_COLS[c], y0 = G_ROWS[r], x1 = G_COLS[d], y1 = G_ROWS[s];
  const L = Math.hypot(x1-x0, y1-y0) || 1;
  return [[x0+(x1-x0)*22/L, y0+(y1-y0)*22/L], [x1-(x1-x0)*24/L, y1-(y1-y0)*24/L]];
}

export function replay(g:Stage, b:Clock) {
  const f = b.frame;
  const skel = clamp(f/18);
  const layA = Math.max(skel*.7, on(b, 'layers', 28));
  const skillA = on(b, 'skills', 28);
  const agA = on(b, 'agent', 28);
  const grA = Math.max(skel*.6, on(b, 'graph', 28));
  const degA = on(b, 'degraded', 28);
  const peerA = on(b, 'peers', 28);
  const vicA = on(b, 'victims', 28);
  const latA = on(b, 'latency', 28);
  const tmplA = on(b, 'template', 28);
  const pathA = on(b, 'path', 34);
  const repA = on(b, 'replay', 28);
  const isoA = on(b, 'isolate', 28);
  const rootA = on(b, 'root', 28);

  ink(g, 'MGraph + Diagnostic LLM Agent', 165, 84, 32, skel, P.white, 'left');
  tex(g, `\\downarrow\\;${vTdiag}`, 1755, 84, 42,
    {align:'right', a:skel, write:clamp(f/42), glow:8});

  // ── LEFT: 3-Layer Telemetry Ports -> Orbital Skill-Encoded LLM Agent ──
  const agentPos:XY = [490, 395];
  const ports:readonly [string, string, number][] = [
    ['Application', P.green, 255],
    ['Middleware', P.lightCyan, 395],
    ['Hardware', P.blue, 535],
  ];
  ports.forEach(([name, c, py], i) => {
    const pLane = hPath([235, py], [agentPos[0]-74, agentPos[1]+(i-1)*24], 24);
    g.path(pLane, P.purple, 2.2, Math.max(layA*.45, agA), false, false, 4*agA);
    stream(g, f, at(b, 'agent')+12*i, pLane, 76, 2, c, agA, 5.5);
    g.dot(228, py, 9, c, layA, true, 6);
    ink(g, name, 206, py, 21, layA, c, 'right');
  });

  // Concentric orbital rings for Diagnostic LLM Agent (no flat dashboard box!).
  const orbA = Math.max(skel*.5, skillA, agA);
  g.path(arc(agentPos[0], agentPos[1], 76, 0, 2*Math.PI, 64), P.purple, 2.5, orbA*.75, true, false, 10*agA);
  g.path(arc(agentPos[0], agentPos[1], 56, 0, 2*Math.PI, 48), P.magenta, 2, orbA*.85, false, true);
  g.dot(agentPos[0], agentPos[1], 44, P.purple, orbA*.28, false, 12);
  ink(g, 'Agent', agentPos[0], agentPos[1], 26, orbA, P.white, 'center', 'anchor', 700);

  // 3 rotating skill satellites around the agent core.
  for (let i = 0; i < 3; i++) {
    const q = f/110+i*2*Math.PI/3;
    const sx = agentPos[0]+76*Math.cos(q), sy = agentPos[1]+76*Math.sin(q);
    g.dot(sx, sy, 6, P.gold, skillA, false, 8);
  }
  ink(g, 'Diagnostic LLM Agent', agentPos[0], 508, 24, orbA, P.purple);
  ink(g, '专家诊断技能库 · Skill-Encoded', agentPos[0], 554, 21, skillA, P.gloss);

  // Bridge from LLM Agent -> MGraph Engine.
  const bridgeLane = hPath([agentPos[0]+78, agentPos[1]], [785, 395], 20);
  g.path(bridgeLane, P.purple, 3, grA, true, false, 8*grA);
  stream(g, f, at(b, 'graph'), bridgeLane, 64, 3, P.gold, grA, 6);

  // ── RIGHT: MGraph All-Rank Execution Dependency DAG ──
  ink(g, 'MGraph · All-Rank Execution Dependency Graph', 1310, 174, 27, grA, P.white);
  const rankLabels = ['Rank 17', 'Rank 32', 'Rank 48', 'Rank 63'];
  G_ROWS.forEach((ry, r) => {
    ink(g, rankLabels[r], 858, ry, 21, grA, P.gloss, 'right');
    if (tmplA > .01) {
      g.line([878, ry, 1742, ry], P.lightCyan, 1, tmplA*.32, false, false, true);
    }
  });

  // Draw all directed dependency edges.
  for (const e of G_EDGES) {
    const [p, q] = trimEdge(e);
    g.line([p[0], p[1], q[0], q[1]], P.axis, 1.8, grA*.72, true, true);
  }
  // Highlight Critical Path in blazing gold with replay packets!
  CRIT_EDGES.forEach((e, i) => {
    const [p, q] = trimEdge(e);
    const segT = clamp(pathA*4-i);
    if (segT > .01) {
      g.path(trace([p, q], segT), P.gold, 4, pathA, true, false, 14*pathA);
    }
    if (repA > .01) {
      packet(g, [p, q], cycle(f-at(b, 'replay'), 110, -i/4), P.gold, repA, 7);
    }
  });

  // Sweeping What-If Counterfactual Replay scan curtain (resets suspect latency to healthy baseline!).
  const scanT = between(b, 'reset', 'recover');
  if (scanT > .01 && scanT < .99) {
    const sx = mix(G_COLS[0]-30, G_COLS[4]+30, scanT);
    g.line([sx, 206, sx, 636], P.green, 3, Math.sin(Math.PI*scanT), false, false, false, 16);
  }

  // Draw all 4×5 execution nodes: coral contagion spreads -> What-If clears innocent victims!
  const pulse = .5+.5*Math.sin(f/8);
  G_COLS.forEach((nx, c) => G_ROWS.forEach((ny, r) => {
    const isRoot = c === 0 && r === 1;
    const isAffected = isRoot || c >= 1;
    const redOn = isRoot ? degA : isAffected ? on(b, 'peers', 30+c*16) : 0;
    const cleared = isRoot ? 0 : on(b, 'healthy', 32+c*24);
    const redAlpha = redOn*(1-cleared);
    const healthyAlpha = grA*(1-redAlpha);

    g.dot(nx, ny, 15, cleared > .3 ? P.green : P.blue, healthyAlpha, true, cleared > .3 ? 8*cleared : 0);
    if (redAlpha > .01) {
      g.dot(nx, ny, 15+(isRoot ? 3*pulse : 0), P.coral, redAlpha, true, 12*redAlpha);
    }
    g.dot(nx, ny, 4.5, P.white, grA*.9);

    // Gold target reticle locks onto the single isolated root-cause GPU!
    if (isRoot && isoA > .01) {
      const rr = mix(42, 28, isoA);
      g.path(arc(nx, ny, rr, 0, 2*Math.PI, 48), P.gold, 3.2, isoA, true, false, 14);
      ink(g, 'Root Cause', nx, ny-44, 21, rootA, P.gold);
    }
  }));

  // ── BOTTOM: Recoverable Step-Time Compression Bar + LaTeX Δt_step ──
  const barX = 875, barY = 720, barW = 735, barH = 34;
  const barA = Math.max(grA*.45, latA);
  const rec = between(b, 'reset', 'recover');
  const curW = mix(barW, barW*.56, rec);
  ink(g, 'Step Time', barX-20, barY+barH/2, 23, barA, P.gloss, 'right');
  g.rect([barX, barY, barW, barH], P.axis, 1.5, barA, true);
  g.gradRect([barX, barY, curW, barH], rec > .5 ? P.cyan : P.coral, rec > .5 ? P.green : P.orange,
    {a:barA, line:P.white, st:1.2, glow:8*rec});
  if (rec > .05) {
    g.gradRect([barX+curW+4, barY, barW-curW-4, barH], P.green, P.bg, {a:rec*.7, line:P.green, st:1.4});
    tex(g, `-${col(P.green, '\\Delta t_{\\text{step}}')}`, barX+barW+18, barY+barH/2, 30,
      {align:'left', a:rec, write:rec});
  }

  // Narrative caption strip along y = 808 (non-overlapping phase crossfades).
  ink(g, 'Stalled Victims Look Identical to Root Cause · 连坐受害者酷似真凶', 1240, 808, 24,
    vicA*off(b, 'template', 26), P.coral);
  ink(g, 'Shared Execution Template Across Identical Ranks · 同构卡共享模板', 1240, 808, 24,
    tmplA*off(b, 'replay', 26), P.lightCyan);
  ink(g, 'What-If Replay: Reset Suspect Latency to Healthy Baseline · 反事实重放', 1240, 808, 24,
    repA*off(b, 'root', 26), P.gold);
  ink(g, 'True Root-Cause GPU Isolated Automatically · 精准锁定唯一根因卡', 1240, 808, 25,
    rootA, P.green);
}
