// Act 7.5–7.7: Fast MegaEngine 3D persistent kernel lane, in-kernel 16B epoch All-Reduce, and Fig 13 dedicated Rank 0 indexer.
import {drawCurve3D, drawGrid3D, makeCam3D, type Cam3D, type Vec3} from '../../cinema3d';
import {
  Clock, Stage, P, at, bezPts, clamp, cycle, dimTo, ease, ink, intervals, lin, mix, off, on, packet, ramp, sPath, seg,
  stream, tex, trace, type XY,
} from './kit';

const proj = (cam:Cam3D, p:Vec3):XY => { const q = cam.project(p); return [q.x, q.y]; };

// ── 7.5 · Fast MegaEngine 3D Persistent Kernel Chain ────────────────────────
export function persistentChain(g:Stage, b:Clock) {
  const f = b.frame;
  const skel = clamp(f/18);
  const megaOn = on(b, 'mega', 30);
  const pairOn = on(b, 'pair', 28);
  const attnOn = on(b, 'attn', 28);
  const moeOn = on(b, 'moe', 28);
  const groupOn = on(b, 'group', 28);
  const consOn = on(b, 'consumer', 28);
  const prodOn = on(b, 'producer', 28);
  const wOn = on(b, 'weights', 28);
  const kvOn = on(b, 'kv', 28);
  const ringOn = on(b, 'ring', 28);
  const layersOn = on(b, 'layers', 28);
  const kernOn = on(b, 'kernels', 28);
  const idxOn = on(b, 'index', 28);
  const earlyOn = on(b, 'early', 34);
  const relayOn = on(b, 'relay', 30);
  const nextOn = on(b, 'next', 30);
  const graphsOn = on(b, 'graphs', 28);
  const syncOn = on(b, 'sync', 28);

  // Top header strip: title, B = 1, 8-Way TP, 1 workgroup / CU.
  ink(g, 'Fast MegaEngine · 持久巨核引擎', 104, 72, 36, skel*mix(.68, 1, megaOn), P.white, 'left');
  tex(g, 'B = 1', 104, 122, 28, {a:on(b, 'batch', 24), color:P.gold, align:'left'});
  ink(g, 'Interactive Decode · 交互式小批解码', 206, 122, 22, skel*mix(.5, 1, on(b, 'decode', 24)), P.gloss, 'left');
  ink(g, '8-Way TP · 8 路张量并行', 1816, 72, 26, on(b, 'tp', 28), P.lightCyan, 'right');
  ink(g, '1 Workgroup / CU · 每计算单元常驻 1 组', 1816, 122, 22, groupOn, P.gloss, 'right');

  // ── Hero 3D receding lane of 68 layer slabs (each slab = Attention-side cyan + MoE-side orange) ──
  const tCam = lin(f, 0, b.row.frames);
  const cam = makeCam3D({
    yaw:mix(-.50, -.36, tCam),
    pitch:mix(.40, .33, tCam),
    dist:mix(6.9, 6.2, lin(f, at(b, 'layers'), Math.max(1, b.row.frames-at(b, 'layers')))),
    cx:960,
    cy:336,
    scale:1240,
    target:[.15, 0, .14],
  });
  drawGrid3D(g, cam, {
    xRange:[-3.6, 3.8],
    yRange:[-1.05, 1.05],
    z:0,
    stepX:.74,
    stepY:.525,
    color:P.blue,
    borderColor:P.cyan,
    a:.22*skel,
    borderAlpha:.52*skel,
  });

  // 12 receding layer slabs representing Layers 1..68 (painted far → near for clean depth order).
  const N = 12;
  const xStart = -3.25, xEnd = 3.45;
  const slabSpan = (xEnd-xStart)/N;
  const attnFocus = mix(.34, 1, attnOn);
  const moeFocus = mix(.30, 1, moeOn);
  const layerSweep = ramp(f, at(b, 'layers'), 90);

  // Store projected relay anchors for the early-dependent launch wave.
  const relayPts:XY[] = [];
  for (let i = 0; i < N; i++) {
    const x0 = mix(xStart, xEnd, i/N);
    relayPts.push(proj(cam, [x0+slabSpan*.22, -.02, .26]));
    relayPts.push(proj(cam, [x0+slabSpan*.68, .02, .26]));
  }

  for (let i = N-1; i >= 0; i--) {
    const x0 = mix(xStart, xEnd, i/N);
    const depthFade = mix(1, .38, i/(N-1));
    const reveal = i < 4 ? skel : clamp((skel*.45+layerSweep*1.2-i*.05)/.4)*skel;
    if (reveal <= .01) continue;

    // Two flat persistent kernel plates per layer slab: Attention-side (cyan) + MoE-side (orange).
    const plate = (xa:number, xb:number, fill:string, fill2:string, edge:string, alpha:number, glow:number) => {
      const z = .18;
      const top = ([[xa, -.78, z], [xb, -.78, z], [xb, .78, z], [xa, .78, z]] as const).map(p => proj(cam, p));
      const front = ([[xa, -.78, 0], [xb, -.78, 0], [xb, -.78, z], [xa, -.78, z]] as const).map(p => proj(cam, p));
      g.poly(front, {fill:fill2, line:edge, st:1, a:alpha*.55, fillAlpha:.55, main:i < 6});
      g.poly(top, {fill, fill2, line:edge, st:1.4, a:alpha, fillAlpha:.74, glow, main:i < 8});
    };

    const aW = slabSpan*.40;
    const gap = slabSpan*.06;
    const isHero = i === 0;
    const attnA = reveal*depthFade*attnFocus*(isHero ? 1 : .86);
    const moeA = reveal*depthFade*moeFocus*(isHero ? 1 : .86);
    plate(x0, x0+aW, P.cyan, P.blue, P.lightCyan, attnA, isHero ? 12*attnOn : 4*layersOn);
    plate(x0+aW+gap, x0+2*aW+gap, P.orange, P.coral, P.gold, moeA, isHero ? 12*moeOn : 4*layersOn);

    // Glowing early-dependent launch hop from Attention -> MoE and MoE -> next Layer Attention.
    if (pairOn > .01) {
      const hopAlpha = reveal*depthFade*mix(.32, .95, earlyOn)*pairOn;
      const hop1:Vec3[] = [
        [x0+aW*.85, 0, .20],
        [x0+aW+gap*.5, 0, .38],
        [x0+aW+gap+aW*.15, 0, .20],
      ];
      drawCurve3D(g, cam, hop1, P.gold, {st:2.2, a:hopAlpha, glow:10*earlyOn});
      if (i < N-1) {
        const nextX = mix(xStart, xEnd, (i+1)/N);
        const hop2:Vec3[] = [
          [x0+2*aW+gap*.95, 0, .20],
          [(x0+2*aW+gap+nextX)*.5, 0, .42],
          [nextX+aW*.15, 0, .20],
        ];
        drawCurve3D(g, cam, hop2, P.lightCyan, {st:2, a:hopAlpha*mix(.25, 1, earlyOn), glow:10*relayOn});
      }
    }
  }

  // Dedicated Rank 0 Indexer +1 kernel plate on the side rail (136 -> 137).
  if (idxOn > .01) {
    const ix0 = xEnd-.62, ix1 = xEnd+.08;
    const idxTop = ([[ix0, .92, .26], [ix1, .92, .26], [ix1, 1.38, .26], [ix0, 1.38, .26]] as const).map(p => proj(cam, p));
    g.poly(idxTop, {fill:P.gold, fill2:P.orange, line:P.white, st:1.8, a:idxOn, fillAlpha:.85, glow:14*idxOn, main:true});
  }

  // Flowing packet relay along the entire 3D lane once early-dependent launch activates.
  if (earlyOn > .01) {
    stream(g, f, at(b, 'early'), relayPts, 96, 5, P.gold, earlyOn, 'dot', 7.5);
  }
  if (nextOn > .01) {
    stream(g, f, at(b, 'next'), relayPts, 72, 4, P.lightCyan, nextOn, 'dot', 6);
  }

  // 3D margin callouts with thin leader lines (positioned cleanly in black margins).
  const attnTop = proj(cam, [xStart+slabSpan*.20, .78, .20]);
  ink(g, 'Attention-Side · 注意力侧', 274, 200, 23, attnOn, P.cyan, 'center');
  g.line([360, 214, attnTop[0], attnTop[1]], P.cyan, 1.4, .75*attnOn);
  g.dot(attnTop[0], attnTop[1], 4, P.cyan, attnOn);

  const moeTop = proj(cam, [xStart+slabSpan*.68, .78, .20]);
  ink(g, 'MoE-Side · 专家侧', 688, 174, 23, moeOn, P.orange, 'center');
  g.line([688, 190, moeTop[0], moeTop[1]], P.orange, 1.4, .75*moeOn);
  g.dot(moeTop[0], moeTop[1], 4, P.orange, moeOn);

  const farTop = proj(cam, [xEnd-.35, .78, .22]);
  ink(g, '68 Layers · 68 层持久链', 1756, 190, 23, layersOn, P.gold, 'right');
  g.line([1514, 198, farTop[0], farTop[1]], P.gold, 1.4, .72*layersOn);
  g.dot(farTop[0], farTop[1], 4, P.gold, layersOn);

  ink(g, 'Early Dependent Launch · 早启动依赖链', 1796, 248, 22, earlyOn, P.gold, 'right');

  // ── Zoom Ribbon from foreground Layer 1 slab into Zoomed Kernel Chamber (lower left) ──
  const zRibbonT = ramp(f, at(b, 'group')-10, 56);
  const heroL = proj(cam, [xStart, -.78, .06]);
  const heroR = proj(cam, [xStart+slabSpan*.88, -.78, .06]);
  const ZX = 104, ZY = 532, ZW = 910, ZH = 222;
  g.zoomRibbon([heroL[0], heroR[0], heroL[1]+4], [ZX+20, ZX+ZW-20, ZY], P.cyan, {
    fill2:P.blue,
    line:P.lightCyan,
    st:1.4,
    a:.52*groupOn,
    fillAlpha:.09,
    t:zRibbonT,
    main:false,
  });

  // Zoomed persistent kernel chamber: 1 workgroup split into Consumer (MMA) <-> Barrier Ring <-> Producer (Async Copy).
  const zDim = dimTo(groupOn*(1-.25*earlyOn), .3);
  g.rect([ZX, ZY, ZW, ZH], P.cyan, 1.8, groupOn*zDim, true, false, 8*groupOn);
  ink(g, 'Inside 1 Persistent Kernel · 单巨核内部工作组', ZX+18, ZY+24, 20, groupOn, P.gloss, 'left');

  // Left: Consumer Warps -> MMA systolic block.
  const CX = ZX+26, CY = ZY+52, CW = 240, CH = 112;
  g.gradRect([CX, CY, CW, CH], P.blue, P.cyan, {a:.45*consOn, line:P.cyan, st:1.8, glow:10*consOn});
  intervals(g, [CX+16, CY+20, CW-32, 32], 4, consOn, {
    c1:P.blue, c2:P.cyan, hi1:P.cyan, hi2:P.green, base:.42,
    lit:i => .4+.6*(.5+.5*Math.sin(f/14-i*.9)),
  });
  intervals(g, [CX+16, CY+62, CW-32, 32], 4, consOn, {
    c1:P.blue, c2:P.cyan, hi1:P.cyan, hi2:P.green, base:.42,
    lit:i => .4+.6*(.5+.5*Math.sin(f/14-i*.9-1.4)),
  });
  ink(g, 'Consumer → MMA · 消费矩阵', CX+CW/2, ZY+192, 21, consOn, P.cyan);

  // Center: Barrier Ring (circular 4-slot synchronization ring).
  const RX = ZX+455, RY = ZY+108, RR = 52;
  const ringLoop = Array.from({length:49}, (_, i) => {
    const q = i/48*Math.PI*2;
    return [RX+RR*Math.cos(q), RY+RR*Math.sin(q)] as XY;
  });
  g.path(ringLoop, P.gold, 3, ringOn, true, false, 10*ringOn);
  for (let k = 0; k < 4; k++) {
    const q = -Math.PI/2+k*Math.PI/2;
    g.dot(RX+RR*Math.cos(q), RY+RR*Math.sin(q), 6, P.gold, ringOn, false, 6*ringOn);
  }
  if (ringOn > .01) {
    packet(g, ringLoop, cycle(f, 110, 0), P.lightCyan, ringOn, 6.5);
    packet(g, ringLoop, cycle(f, 110, .5), P.orange, ringOn, 6.5);
  }
  ink(g, 'Barrier Ring · 栅栏环', RX, ZY+192, 21, ringOn, P.gold);

  // Right: Producer Warps -> Async Bulk-Copy (Weights + KV Rows).
  const PX = ZX+624, PY = ZY+52, PW = 260, PH = 112;
  g.gradRect([PX, PY, PW, PH], P.orange, P.bg, {a:.45*prodOn, line:P.orange, st:1.8, glow:10*prodOn});
  ink(g, 'Weights · 权重页', PX+PW/2, PY+34, 21, wOn, P.orange);
  ink(g, 'KV Rows · KV 行', PX+PW/2, PY+80, 21, kvOn, P.lightCyan);
  ink(g, 'Producer · 异步块拷贝', PX+PW/2, ZY+192, 21, prodOn, P.orange);

  // Flowing async copy lanes: Producer -> Barrier Ring -> Consumer.
  const wLane = bezPts([PX, PY+34], [PX-54, PY+34], [RX+RR+48, RY-18], [RX+RR+6, RY-14], 24);
  const kvLane = bezPts([PX, PY+80], [PX-54, PY+80], [RX+RR+48, RY+18], [RX+RR+6, RY+14], 24);
  const cLane = seg([RX-RR-6, RY], [CX+CW+4, RY], 20);
  g.path(wLane, P.orange, 2, .5*wOn, false, true);
  g.path(kvLane, P.lightCyan, 2, .5*kvOn, false, true);
  g.path(cLane, P.cyan, 2.5, .7*ringOn, false);
  if (wOn > .01) stream(g, f, at(b, 'weights'), wLane, 66, 2, P.orange, wOn, 'dot', 5.5);
  if (kvOn > .01) stream(g, f, at(b, 'kv'), kvLane, 66, 2, P.lightCyan, kvOn, 'dot', 5.5);
  if (ringOn > .01) stream(g, f, at(b, 'ring'), cLane, 56, 2, P.cyan, ringOn, 'dot', 6);

  // ── Lower Right: Per-CU Early-Dependent Launch Staggered Handoff ──
  const HX = 1068, HY = 532, HW = 748, HH = 222;
  g.rect([HX, HY, HW, HH], P.axis, 1.5, groupOn, true);
  ink(g, 'CU Handoff · 计算单元移交', HX+18, HY+24, 20, groupOn, P.gloss, 'left');
  const closeGap = ramp(f, at(b, 'early'), 88);
  const handoffWave = cycle(f-at(b, 'relay'), 120);
  for (let r = 0; r < 4; r++) {
    const ry = HY+56+r*40;
    const seam = HX+304+r*42;
    const gapW = mix(84, 6, closeGap);
    const barEnd = HX+HW-26;
    const startX = HX+84;
    ink(g, 'CU'+String(r), HX+44, ry+11, 20, groupOn, P.gloss, 'center', 'number');
    g.gradRect([startX, ry, seam-startX, 22], P.blue, P.cyan, {a:.88*groupOn, line:P.lightCyan, st:1});
    g.gradRect([seam+gapW, ry, barEnd-(seam+gapW), 22], P.orange, P.coral, {a:.88*groupOn, line:P.gold, st:1, glow:6*earlyOn});
    if (relayOn > .01) {
      const localU = clamp((handoffWave*1.5-r*.16)/.55);
      const sx = mix(seam-10, seam+gapW+22, ease(localU));
      const sparkA = 4*localU*(1-localU)*relayOn;
      g.dot(sx, ry+11, 7, P.gold, sparkA, false, 12);
      g.dot(sx, ry+11, 2.5, P.white, sparkA);
    }
  }
  ink(g, 'No Drain Stall · 零排空等待', HX+HW-18, HY+24, 20, relayOn, P.gold, 'right');

  // ── Bottom Headline Scoreboard (y <= 885) ──
  g.line([104, 774, 1816, 774], P.axis, 1.2, .45*layersOn);
  ink(g, '136 Persistent Kernels · 136 个持久巨核', 104, 804, 28, kernOn, P.cyan, 'left', 'anchor', 700);
  ink(g, 'Indexer Rank · 索引卡 137 核', 104, 848, 24, idxOn, P.gold, 'left');
  ink(g, '2 Captured Graphs · 2 捕获执行图', 1816, 804, 28, graphsOn, P.white, 'right', 'anchor', 700);
  ink(g, '0 Host Sync · 零主机同步', 1816, 848, 25, syncOn, P.green, 'right', 'anchor', 700);
}

// ── 7.6 · In-Kernel 16-Byte Epoch-Tagged All-Reduce ─────────────────────────
export function allReduce(g:Stage, b:Clock) {
  const f = b.frame;
  const skel = clamp(f/18);
  const chainOn = on(b, 'chain', 26);
  const arOn = on(b, 'ar', 28);
  const outOn = on(b, 'output', 28);
  const scatOn = on(b, 'scatter', 28);
  const gathOn = on(b, 'gather', 28);
  const barOn = on(b, 'barrier', 28);
  const colOn = on(b, 'collective', 28);
  const sendOn = on(b, 'sender', 28);
  const recOn = on(b, 'record', 28);
  const epOn = on(b, 'epoch', 28);
  const pushOn = on(b, 'push', 28);
  const arenaOn = on(b, 'arena', 28);
  const pollOn = on(b, 'poll', 28);
  const tagOn = on(b, 'tag', 28);
  const atomOn = on(b, 'atomic', 30);
  const normOn = on(b, 'norm', 30);

  // Header.
  ink(g, 'In-Kernel All-Reduce · 核内对等归约', 104, 72, 36, skel, P.white, 'left');
  ink(g, '136-Kernel Chain · 136 核零中断长链', 1816, 72, 24, chainOn, P.gloss, 'right');

  // ── Top Kernel Execution Strip with Hatched AR Communication Hatch ──
  const SY = 128, SH = 62;
  g.gradRect([104, SY, 470, SH], P.blue, P.cyan, {a:.34*skel+.2*outOn, line:P.cyan, st:1.5});
  ink(g, 'Output / MoE · 输出投影与专家', 339, SY+31, 22, skel*mix(.5, 1, outOn), P.white);

  const ARX = 590, ARW = 640;
  g.rect([ARX, SY, ARW, SH], P.cyan, 2, skel*mix(.45, 1, arOn), true, false, 10*arOn);
  // Diagonal hatch stripes inside the AR port.
  for (let i = 0; i < 16; i++) {
    const sx = ARX+16+i*38;
    g.line([sx, SY+SH-6, sx+32, SY+6], P.blue, 2.5, .75*arOn);
  }
  ink(g, 'AR Hatch · 核内归约舱', ARX+ARW/2, SY+31, 26, skel*mix(.5, 1, arOn), P.gold, 'center', 'anchor', 700);

  g.gradRect([1246, SY, 570, SH], P.blue, P.green, {a:.3*skel+.42*normOn, line:P.green, st:1.6, glow:12*normOn});
  ink(g, 'Next Layer Norm · 下层归一化', 1531, SY+31, 23, skel*mix(.45, 1, normOn), P.lightCyan);

  // Reduce-Scatter -> All-Gather sub-phase breakdown inside AR.
  ink(g, 'Reduce-Scatter · 归约散射', 742, 228, 24, scatOn, P.lightCyan);
  g.line([902, 228, 956, 228], P.gold, 2.5, gathOn, true);
  ink(g, 'All-Gather · 全收集', 1106, 228, 24, gathOn, P.green);

  // ── Zoom Ribbon unfolding the AR Hatch into the Peer-to-Peer Transport Chamber ──
  const zoomT = ramp(f, at(b, 'ar')-12, 54);
  g.zoomRibbon([ARX, ARX+ARW, SY+SH], [120, 1800, 294], P.cyan, {
    fill2:P.blue,
    line:P.lightCyan,
    st:1.4,
    a:.48*arOn,
    fillAlpha:.08,
    t:zoomT,
    main:false,
  });

  // ── Left Chamber: Sender GPU ──
  const SX0 = 120, CY0 = 326, SW = 320, CH = 266;
  const sA = skel*mix(.32, 1, sendOn);
  g.rect([SX0, CY0, SW, CH], P.cyan, 2, sA, true, false, 8*sendOn);
  ink(g, 'Sender GPU · 发送卡', SX0+SW/2, CY0+38, 25, sA, P.cyan, 'center', 'anchor', 700);
  ink(g, 'Rank Slice · 自有切片', SX0+SW/2, CY0+86, 21, sA*mix(.5, 1, scatOn), P.gloss);
  intervals(g, [SX0+26, CY0+128, SW-52, 42], 8, sA, {
    c1:P.blue, c2:P.cyan, hi1:P.cyan, hi2:P.gold, base:.38,
    lit:i => i === 2 ? sendOn : 0,
  });
  ink(g, 'Direct Store · 直推对等区', SX0+SW/2, CY0+214, 21, pushOn, P.lightCyan);

  // ── Right Chamber: Destination Peer-Mapped GPU Arena ──
  const DX0 = 1360, DW = 440;
  const dA = skel*mix(.32, 1, arenaOn);
  g.rect([DX0, CY0, DW, CH], P.green, 2, dA, true, false, 12*atomOn);
  ink(g, 'Peer-Mapped Arena · 对等映射区', DX0+DW/2, CY0+38, 24, dA, P.green, 'center', 'anchor', 700);

  // 3 roomy epoch-addressed slots inside the peer-mapped arena (slot 1 = target epoch).
  const preAtom = pollOn*off(b, 'atomic', 18);
  for (let k = 0; k < 3; k++) {
    const ry = CY0+76+k*58;
    const isTarget = k === 1;
    const slotGlow = isTarget ? 10*Math.max(pollOn, atomOn) : 0;
    const edge = isTarget ? (atomOn > .5 ? P.green : P.purple) : P.axis;
    g.rect([DX0+28, ry, DW-56, 44], edge, isTarget ? 2 : 1.2, dA*mix(.5, 1, isTarget ? 1 : .55), false, false, slotGlow);
    if (isTarget) {
      g.gradRect([DX0+34, ry+6, 212, 32], P.cyan, P.lightCyan, {a:.9*atomOn, line:P.white, st:1, glow:8*atomOn, main:false});
      g.gradRect([DX0+252, ry+6, 128, 32], P.purple, P.magenta, {a:.92*atomOn, line:P.white, st:1, glow:8*atomOn, main:false});
      ink(g, 'Epoch e · 目标纪元', DX0+DW/2, ry+22, 20, preAtom, P.purple);
      ink(g, 'Data', DX0+140, ry+22, 20, atomOn, P.bg, 'center', 'anchor', 700);
      ink(g, 'Tag', DX0+316, ry+22, 20, atomOn, P.white, 'center', 'anchor', 700);
    } else {
      ink(g, 'Slot '+String(k), DX0+DW/2, ry+22, 20, dA*.55, P.gloss, 'center', 'number');
    }
  }

  // Polling indicator under the Peer-Mapped Arena.
  ink(g, 'Poll Needed Epoch · 仅轮询所需纪元', DX0+DW/2, CY0+CH+34, 22, pollOn, P.purple);
  g.line([DX0+36, CY0+CH+10, DX0+DW-36, CY0+CH+10], P.purple, 2.5, tagOn, false, false, false, 8*tagOn);

  // Feedback stream from latched slot straight up to Next Layer Norm.
  const normLane = bezPts([DX0+DW-24, CY0+134], [1840, CY0+80], [1840, SY+80], [1760, SY+SH+4], 24);
  g.path(normLane, P.green, 2.5, .75*normOn, false, false, 8*normOn);
  if (normOn > .01) stream(g, f, at(b, 'norm'), normLane, 56, 3, P.green, normOn, 'dot', 6);

  // ── Center Peer-to-Peer Direct Address-Space Highway + Flying 16-Byte Record ──
  const HY = CY0+134;
  const laneTop = seg([SX0+SW, HY-16], [DX0, HY-16], 24);
  const laneBot = seg([SX0+SW, HY+16], [DX0, HY+16], 24);
  g.path(laneTop, P.cyan, 1.8, .36*sA, false, true);
  g.path(laneBot, P.purple, 1.8, .36*epOn, false, true);
  if (pushOn > .01) {
    stream(g, f, at(b, 'push'), laneTop, 88, 3, P.cyan, pushOn*.6, 'dot', 5);
    stream(g, f, at(b, 'push')+20, laneBot, 88, 3, P.purple, epOn*.6, 'dot', 5);
  }

  // Hero 16-Byte Epoch-Tagged Record capsule gliding smoothly from Sender to Peer Arena.
  const flight = ease(lin(f, at(b, 'push'), Math.max(1, at(b, 'receive')-at(b, 'push'))));
  const rx = mix(668, 1134, flight);
  const capA = recOn;
  // Data half (cyan) + Epoch Tag half (purple), fused in one 16-byte record.
  g.gradRect([rx-146, HY-52, 174, 104], P.cyan, P.blue, {a:capA, line:P.lightCyan, st:2, glow:10*capA});
  for (let j = 0; j < 4; j++) {
    g.data([rx-130+j*38, HY-24, 24, 48], P.lightCyan, .42*capA);
  }
  ink(g, 'Data · 数据', rx-59, HY, 23, capA, P.bg, 'center', 'anchor', 700);

  g.gradRect([rx+28, HY-52, 118, 104], P.purple, P.magenta, {a:epOn, line:P.white, st:2, glow:10*epOn});
  ink(g, 'Tag · 纪元', rx+87, HY, 22, epOn, P.white, 'center', 'anchor', 700);

  // Unified golden atomic halo embracing both fields on single-copy-atomic load.
  g.rect([rx-154, HY-60, 308, 120], P.gold, 2.5, atomOn, false, false, 14*atomOn);

  ink(g, '16-Byte Record · 16 字节记录', rx, HY-86, 24, capA, P.gold, 'center', 'anchor', 700);
  ink(g, 'Epoch-Tagged · 携带纪元标签', rx, HY+86, 22, epOn, P.purple);

  // ── Bottom Contrast Band: Crossed-Out Legacy Stalls vs Single-Copy-Atomic Win ──
  g.line([120, 706, 1800, 706], P.axis, 1.2, .45*skel);

  const strikeRow = (y:number, label:string, a:number, tStrike:number) => {
    if (a <= .005) return;
    // Coral X icon.
    g.line([136, y-11, 158, y+11], P.coral, 3.2, a, false, false, false, 8*a);
    g.line([136, y+11, 158, y-11], P.coral, 3.2, a, false, false, false, 8*a);
    ink(g, label, 180, y, 25, a*mix(1, .52, tStrike), P.gloss, 'left');
    // Animated coral strike-through across the label.
    const xEnd = mix(180, 720, ease(tStrike));
    g.line([178, y, xEnd, y], P.coral, 2.6, a*tStrike, false, false, false, 6*tStrike);
  };
  strikeRow(756, 'Grid Barrier · 全局网格栅栏', barOn, ramp(f, at(b, 'barrier')+16, 36));
  strikeRow(826, 'NCCL / Collective Lib · 外部集合通信库', colOn, ramp(f, at(b, 'collective')+16, 36));

  ink(g, 'Single-Copy-Atomic Load · 单拷贝原子加载', 920, 756, 29, atomOn, P.green, 'left', 'anchor', 700);
  ink(g, 'Data + Tag in 1 Load → Norm · 同指令读数与标签', 920, 826, 24, normOn, P.lightCyan, 'left');
}

// ── 7.7 · Fig 13 Dedicated Rank 0 Indexer (Two-Row 1-Layer-Ahead Timeline) ─
export function dedicatedIndexer(g:Stage, b:Clock) {
  const f = b.frame;
  const skel = clamp(f/18);
  const figOn = on(b, 'fig', 24);
  const batchOn = on(b, 'batch', 24);
  const idxOn = on(b, 'index', 28);
  const mainOn = on(b, 'main', 28);
  const headsOn = on(b, 'heads', 28);
  const layersOn = on(b, 'layers', 28);
  const cacheOn = on(b, 'cache', 28);
  const insideOn = on(b, 'inside', 28);
  const resOn = on(b, 'residual', 28);
  const ringOn = on(b, 'ring', 28);
  const scoreOn = on(b, 'scores', 28);
  const topOn = on(b, 'top', 28);
  const idleOn = on(b, 'idle', 28);
  const pushOn = on(b, 'push', 36);
  const blockOn = on(b, 'block', 28);
  const prodOn = on(b, 'producer', 28);
  const prefOn = on(b, 'prefetch', 28);
  const tokOn = on(b, 'tokens', 28);
  const consOn = on(b, 'consumer', 28);
  const normOn = on(b, 'norm', 28);

  // Header.
  ink(g, 'Dedicated Rank 0 Indexer · 专职索引卡', 104, 72, 36, skel, P.white, 'left');
  ink(g, 'Fig 13 · 1-Layer-Ahead Pipeline · 超前 1 层流水线', 1816, 72, 24, figOn, P.gold, 'right');
  tex(g, 'B = 1', 104, 122, 28, {a:batchOn, color:P.gold, align:'left'});
  ink(g, '8 GPUs Split · 8 卡专职分工', 206, 122, 22, batchOn, P.gloss, 'left');

  // ── 3 Layer Columns: Layer n-1, Layer n, Layer n+1 ──
  const COLS = [456, 916, 1376] as const;
  const CW = 416;
  const colTex = ['\\text{Layer } n-1', '\\text{Layer } n', '\\text{Layer } n+1'] as const;
  for (let i = 0; i < 3; i++) {
    const cx = COLS[i]+CW/2;
    const isActive = i === 1 ? insideOn : 0;
    tex(g, colTex[i], cx, 174, 30, {a:skel*mix(.65, 1, figOn), color:i === 1 && insideOn > .2 ? P.gold : P.white});
    g.line([COLS[i], 204, COLS[i]+CW, 204], i === 1 && insideOn > .2 ? P.gold : P.axis, i === 1 ? mix(1.5, 3, isActive) : 1.5, skel, false, false, false, 10*isActive);
  }
  // Vertical dashed column separators.
  g.line([894, 212, 894, 742], P.axis, 1.2, .42*skel, false, false, true);
  g.line([1354, 212, 1354, 742], P.axis, 1.2, .42*skel, false, false, true);

  // ── Row 0 (Upper): Rank 0 Dedicated Indexer (Gold / Orange) ──
  const R0Y = 232, R0H = 166;
  const r0A = skel*mix(.32, 1, idxOn);
  g.data([104, R0Y+8, 6, R0H-16], P.gold, r0A, 10*idxOn);
  ink(g, 'Rank 0', 128, R0Y+36, 31, r0A, P.gold, 'left', 'anchor', 700);
  ink(g, 'Dedicated Indexer · 专职索引', 128, R0Y+82, 22, r0A, P.white, 'left');
  ink(g, '68 Layers · 68 层索引投影', 128, R0Y+126, 20, layersOn, P.gloss, 'left');

  // Col 0 · Rank 0: Three-slot residual ring holding x'_{n-1}.
  g.gradRect([COLS[0], R0Y, CW, R0H], P.orange, P.bg, {a:(.28+.3*ringOn)*r0A, line:P.gold, st:1.8, glow:8*ringOn});
  tex(g, "x'_{n-1}", COLS[0]+CW/2, R0Y+36, 32, {a:on(b, 'residual', 16), write:on(b, 'residual', 44), color:P.gold, glow:8*resOn});
  // Three-slot ring geometry.
  const slotY = R0Y+76, slotW = 86, slotH = 30, slotGap = 24;
  const slotX0 = COLS[0]+(CW-(3*slotW+2*slotGap))/2;
  for (let s = 0; s < 3; s++) {
    const sx = slotX0+s*(slotW+slotGap);
    const active = s === 1;
    g.gradRect([sx, slotY, slotW, slotH], active ? P.gold : P.orange, active ? P.orange : P.bg, {
      a:ringOn*(active ? .95 : .42),
      line:active ? P.white : P.gold,
      st:active ? 1.8 : 1.1,
      glow:active ? 10*ringOn : 0,
      main:false,
    });
  }
  const ringLoop:XY[] = [
    [slotX0-12, slotY+slotH/2],
    [slotX0+3*slotW+2*slotGap+12, slotY+slotH/2],
    [slotX0+3*slotW+2*slotGap+12, slotY+slotH+14],
    [slotX0-12, slotY+slotH+14],
    [slotX0-12, slotY+slotH/2],
  ];
  g.path(ringLoop, P.gold, 1.5, .55*ringOn, false, true);
  if (ringOn > .01) packet(g, ringLoop, cycle(f, 110), P.gold, ringOn, 5);
  ink(g, '3-Slot Residual Ring · 三槽残差环', COLS[0]+CW/2, R0Y+142, 20, ringOn, P.white);

  // Col 1 · Rank 0: Layer n kernel runs Idx n+1 + Exact Top-128 on Idle MoE workgroups.
  g.rect([COLS[1], R0Y, CW, R0H], P.gold, 2, r0A*mix(.55, 1, insideOn), true, false, 12*insideOn);
  // Left sub-chamber: Idx n+1 scoring.
  g.gradRect([COLS[1]+10, R0Y+12, 192, R0H-24], P.gold, P.orange, {a:.22*r0A+.36*scoreOn, line:P.gold, st:1.6, glow:10*scoreOn, main:false});
  tex(g, '\\text{Idx}\\; n+1', COLS[1]+106, R0Y+62, 30, {a:on(b, 'scores', 16), write:on(b, 'scores', 44), color:P.gold, glow:8*scoreOn});
  ink(g, 'Score · 提前打分', COLS[1]+106, R0Y+116, 20, scoreOn, P.white);
  // Right sub-chamber: Exact Top-128 on idle MoE workgroups.
  g.gradRect([COLS[1]+214, R0Y+12, 192, R0H-24], P.orange, P.coral, {a:.22*r0A+.38*topOn, line:P.gold, st:1.6, glow:10*topOn, main:false});
  ink(g, 'Exact Top-128', COLS[1]+310, R0Y+62, 24, topOn, P.white, 'center', 'anchor', 700);
  ink(g, '精确选块', COLS[1]+310, R0Y+116, 21, topOn, P.gold);

  // Flow link from x'_{n-1} ring -> Idx n+1 -> Exact Top-128.
  const ringToIdx = seg([COLS[0]+CW, R0Y+84], [COLS[1]+10, R0Y+84], 16);
  g.path(trace(ringToIdx, resOn), P.gold, 2.5, resOn, false, false, 8*resOn);
  if (scoreOn > .01) stream(g, f, at(b, 'scores'), ringToIdx, 54, 2, P.gold, scoreOn, 'dot', 5.5);
  g.line([COLS[1]+202, R0Y+84, COLS[1]+214, R0Y+84], P.gold, 2.5, topOn, true);

  // Col 2 · Rank 0: Compressed Index Cache (68 layers).
  g.gradRect([COLS[2], R0Y, CW, R0H], P.orange, P.bg, {a:(.24+.28*cacheOn)*r0A, line:P.gold, st:1.5, glow:8*cacheOn});
  ink(g, 'Index Cache · 压缩索引缓存', COLS[2]+CW/2, R0Y+62, 23, cacheOn, P.gold);
  ink(g, '68 Layers Resident · 68 层驻留', COLS[2]+CW/2, R0Y+116, 20, layersOn, P.gloss);

  // ── Middle Channel: Idle MoE callout + 1-Layer-Ahead Diagonal Golden Push ──
  ink(g, 'Idle MoE Workgroups · 借空闲 MoE 工作组', 1170, 466, 21, idleOn, P.orange, 'right');
  g.line([1178, 456, COLS[1]+296, R0Y+R0H+2], P.orange, 1.5, .8*idleOn);
  g.dot(COLS[1]+296, R0Y+R0H+2, 4, P.orange, idleOn);

  // Diagonal push path from Layer n Exact Top-128 down into Layer n+1 Main Producer.
  const R1Y = 550, R1H = 172;
  const pushP0:XY = [COLS[1]+320, R0Y+R0H];
  const pushP1:XY = [COLS[2]+108, R1Y];
  const pushCurve = sPath(pushP0, pushP1, 32);
  g.path(trace(pushCurve, pushOn), P.gold, 4.5, pushOn, true, false, 14*pushOn);
  if (blockOn > .01) {
    stream(g, f, at(b, 'block'), pushCurve, 64, 3, P.gold, blockOn, 'dot', 7.5);
  }
  ink(g, 'Block IDs · 选中块号', 1476, 452, 24, blockOn, P.gold, 'left', 'anchor', 700);
  ink(g, '1 Layer Ahead · 超前 1 层推送', 1476, 492, 20, pushOn, P.white, 'left');

  // Subtle vertical link on Col 0 left edge showing x'_{n-1} flowing from Main Layer n-1 into Rank 0 ring.
  const resUp = seg([COLS[0]+22, R1Y], [COLS[0]+22, R0Y+R0H], 16);
  g.path(trace(resUp, resOn), P.gold, 2, .65*resOn, false, true);
  if (resOn > .01) packet(g, resUp, cycle(f-at(b, 'residual'), 84), P.gold, resOn*.85, 5);

  // ── Row 1 (Lower): Ranks 1–7 Main Decode Branch (Cyan / Green) ──
  const r1A = skel*mix(.32, 1, mainOn);
  g.data([104, R1Y+8, 6, R1H-16], P.cyan, r1A, 10*mainOn);
  ink(g, 'Ranks 1–7', 128, R1Y+36, 31, r1A, P.cyan, 'left', 'anchor', 700);
  ink(g, 'Main Branch · 主分支', 128, R1Y+84, 22, r1A, P.white, 'left');
  ink(g, '128 Q Heads · 128 查询头', 128, R1Y+128, 21, headsOn, P.lightCyan, 'left');

  // Col 0 · Main: Layer n-1 Main Attention.
  g.gradRect([COLS[0], R1Y, CW, R1H], P.blue, P.cyan, {a:.34*r1A, line:P.cyan, st:1.8});
  ink(g, 'Main Attention · 主干注意力', COLS[0]+CW/2, R1Y+64, 24, r1A, P.white);
  tex(g, "x'_{n-1}", COLS[0]+CW/2, R1Y+124, 28, {a:resOn, color:P.gold});

  // Col 1 · Main: Layer n 128 Query Heads across 7 Ranks.
  g.gradRect([COLS[1], R1Y, CW, R1H], P.blue, P.cyan, {a:(.36+.2*headsOn)*r1A, line:P.cyan, st:2, glow:8*headsOn});
  ink(g, '128 Query Heads · 128 查询头', COLS[1]+CW/2, R1Y+52, 24, headsOn, P.white);
  intervals(g, [COLS[1]+34, R1Y+96, CW-68, 36], 7, headsOn, {
    c1:P.blue, c2:P.cyan, hi1:P.cyan, hi2:P.lightCyan, base:.48,
    lit:i => .35+.65*(.5+.5*Math.sin(f/16-i*.7)),
  });

  // Col 2 · Main: Layer n+1 Parallel Producer Prefetch (2,048 Tokens) + Consumer Norm & Projection.
  g.rect([COLS[2], R1Y, CW, R1H], P.green, 2.2, r1A*mix(.55, 1, prefOn), true, false, 14*prefOn);

  // Top internal track: Producer Prefetch 2,048 tokens.
  const prefSweep = ramp(f, at(b, 'prefetch'), 84);
  g.gradRect([COLS[2]+16, R1Y+16, CW-32, 62], P.green, P.bg, {a:.28*prodOn+.26*tokOn, line:P.green, st:1.5, main:false});
  g.gradRect([COLS[2]+20, R1Y+68, (CW-40)*prefSweep, 6], P.green, P.gold, {a:prefOn, line:P.green, st:0, glow:8*prefOn, main:false});
  ink(g, 'Producer · 预取 2,048 词元', COLS[2]+CW/2, R1Y+43, 22, Math.max(prodOn, tokOn), P.green, 'center', 'anchor', 700);

  // Bottom internal track: Consumer Norm + Projection (overlapping simultaneously!).
  const normSweep = ramp(f, at(b, 'norm'), 64);
  g.gradRect([COLS[2]+16, R1Y+94, CW-32, 62], P.cyan, P.bg, {a:.28*consOn+.26*normOn, line:P.lightCyan, st:1.5, main:false});
  g.gradRect([COLS[2]+20, R1Y+146, (CW-40)*normSweep, 6], P.cyan, P.lightCyan, {a:normOn, line:P.cyan, st:0, glow:8*normOn, main:false});
  ink(g, 'Consumer · 归一化与投影', COLS[2]+CW/2, R1Y+121, 22, Math.max(consOn, normOn), P.lightCyan, 'center', 'anchor', 700);

  // Sequential arrows between Main columns.
  g.line([COLS[0]+CW+6, R1Y+86, COLS[1]-6, R1Y+86], P.cyan, 2.5, r1A, true);
  g.line([COLS[1]+CW+6, R1Y+86, COLS[2]-6, R1Y+86], P.cyan, 2.5, r1A, true);

  // ── Bottom Summary Band (y <= 885) ──
  g.line([104, 774, 1816, 774], P.axis, 1.2, .45*skel);
  ink(g, '68 Layers · Compressed Index Cache · 68 层压缩索引缓存', 104, 822, 24, layersOn, P.gloss, 'left');
  ink(g, 'Parallel Prefetch · 2,048 Tokens · 选块与主干并行', 1816, 822, 25, Math.max(prefOn, tokOn), P.green, 'right', 'anchor', 700);
}
