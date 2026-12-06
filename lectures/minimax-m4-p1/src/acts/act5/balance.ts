// Act 5.4–5.5: Fig 8 Three-Tier Cascaded ViT Load Balancing, Fig 9 MagiSparse Dual-Branch Overlap.
import {
  Clock, Stage, P, at, between, bezPts, clamp, col, dimTo, hPath, ink, intervals,
  mix, off, on, rail, ramp, stream, tex, texW, vCost, vRatio, type XY,
} from './kit';

// ── 5.4 · Fig 8 Three-Tier Cascaded ViT Load Balancer ──────────────────────
export function balance(g:Stage, b:Clock) {
  const f = b.frame;
  const skel = clamp(f/18);
  const huge = on(b, 'huge', 28);
  const stall = on(b, 'stall', 28);
  const casc = on(b, 'cascade', 28);
  const dpA = on(b, 'dp', 28);
  const rot = on(b, 'rotate', 28);
  const imgA = on(b, 'images', 28);
  const lptA = on(b, 'lpt', 28);
  const quadA = on(b, 'quadratic', 20);
  const tokA = on(b, 'token', 28);
  const virtA = on(b, 'virtual', 28);
  const cpA = on(b, 'cp', 28);
  const maxA = on(b, 'max', 20);
  const thresh = on(b, 'threshold', 44);
  const statA = on(b, 'static', 28);

  ink(g, 'Fig 8 · Three-Tier Cascaded ViT Load Balancer', 165, 88, 32, skel, P.white, 'left');
  ink(g, '整样本、单图与词元三级级联均衡', 1755, 88, 26, skel, P.gloss, 'right');

  const BASE = 640, UNIT = 22, COLW = 64, GAP = 96;
  const ORIGINS = [180, 750, 1320] as const;
  const tierAlphas = [skel, imgA, tokA];
  const meanY = BASE-4*UNIT;      // 552
  const threshY = BASE-6*UNIT;    // 508 (1.5 × mean)

  // S-ribbons bridging Tier 1 -> Tier 2 -> Tier 3 along the mean level.
  if (imgA > .01) {
    const p0:XY = [ORIGINS[0]+3*GAP+COLW+14, meanY], p1:XY = [ORIGINS[1]-22, meanY];
    g.path(hPath(p0, p1, 24), P.lightCyan, 2.5, imgA*.7, false, true);
    g.dot(p1[0], p1[1], 5, P.lightCyan, imgA);
  }
  if (tokA > .01) {
    const p0:XY = [ORIGINS[1]+3*GAP+COLW+14, meanY], p1:XY = [ORIGINS[2]-22, meanY];
    g.path(hPath(p0, p1, 24), P.gold, 2.5, tokA*.7, false, true);
    g.dot(p1[0], p1[1], 5, P.gold, tokA);
  }

  for (let tier = 0; tier < 3; tier++) {
    const ox = ORIGINS[tier], ta = tierAlphas[tier];
    if (ta <= .002) continue;

    // Soft focus dimming on earlier tiers when later tiers activate, then all bright at the end.
    const active = tier === 0 ? Math.max(1-imgA, statA)
      : tier === 1 ? Math.max(imgA*(1-tokA), statA)
      : Math.max(tokA, statA);
    const dim = dimTo(active, .58);
    const al = ta*dim;

    // Tier titles & subtitles (y = 152, 194 — well clear of max tower top y = 640 - 16*22 = 288).
    const titles = ['Tier 1 · DP Level', 'Tier 2 · Image Level', 'Tier 3 · Token Level'];
    const subs = ['元数据整样本重分', '最小堆 LPT 迁移', '按需激活虚拟 CP'];
    const tCols = [P.cyan, P.lightCyan, P.gold];
    const tAlpha = tier === 0 ? Math.max(dpA, skel*.5) : ta;
    ink(g, titles[tier], ox+176, 152, 28, tAlpha*dim, tCols[tier]);
    const subA = tier === 0 ? on(b, 'metadata', 28) : tier === 1 ? lptA : virtA;
    ink(g, subs[tier], ox+176, 194, 22, subA*dim, P.gloss);

    // Axes + dashed mean line.
    g.line([ox-20, BASE, ox-20, 262], P.axis, 1.8, al, true, true);
    g.line([ox-20, BASE, ox+3*GAP+COLW+16, BASE], P.white, 2, al, false, true);
    g.line([ox-20, meanY, ox+3*GAP+COLW+16, meanY], P.green, 1.8, Math.max(casc, tier > 0 ? 1 : 0)*al*.8, false, false, true);
    if (tier === 2 && maxA > .01) {
      g.line([ox-20, threshY, ox+3*GAP+COLW+16, threshY], P.gold, 2, maxA*al*.9, false, false, true);
      ink(g, '1.5×', ox-28, threshY, 20, maxA*al, P.gold, 'right', 'number');
    }
    if (tier === 0 && casc > .01) {
      ink(g, 'mean', ox-28, meanY, 20, casc*al, P.green, 'right');
    }

    for (let r = 0; r < 4; r++) {
      ink(g, 'R'+String(r), ox+r*GAP+COLW/2, BASE+28, 22, al, P.gloss, 'center', 'number');
    }

    // Helper to paint a crisp gradient workload block with high-contrast ink.
    const drawBlock = (rankF:number, levelF:number, hUnits:number, c1:string, c2:string,
        label:string, op:number, glow=0) => {
      if (op <= .005) return;
      const bx = ox+rankF*GAP, bh = hUnits*UNIT-3, by = BASE-(levelF+hUnits)*UNIT;
      g.gradRect([bx, by, COLW, bh], c1, c2, {a:al*op, line:P.white, st:1.2, glow});
      if (label && bh >= 32) {
        ink(g, label, bx+COLW/2, by+bh/2, 22, al*op, P.bg, 'center', 'anchor', 700);
      }
    };

    if (tier === 0) {
      // Initial overload on Rank 0 -> Sample A moves as a whole unit to Rank 1.
      const move = between(b, 'assign', 'metadata');
      const arcLift = Math.sin(Math.PI*move)*2.2;
      drawBlock(0, 0, 8, P.purple, P.magenta, 'B', huge, stall*(1-move)*12);
      drawBlock(move, 8*(1-move)+arcLift, 4, P.cyan, P.green, 'A1', huge);
      drawBlock(move, 8*(1-move)+4+arcLift, 4, P.cyan, P.green, 'A2', huge);

      // Overload alert before DP reassignment.
      const ov = stall*off(b, 'dp', 26);
      if (ov > .01) {
        g.rect([ox-5, BASE-16*UNIT-5, COLW+10, 16*UNIT+8], P.coral, 2.5, ov, false, true, 10);
        ink(g, 'Rank 0 Stalls Peers · 拖慢全组', ox+220, 242, 24, ov, P.coral);
      }
      // Step-rotating tie-break indicator across idle peers.
      const rotShow = rot*off(b, 'images', 26);
      if (rotShow > .01) {
        const arcP = bezPts([ox+GAP+COLW/2, 428], [ox+2*GAP+COLW/2, 378], [ox+2.5*GAP+COLW/2, 378], [ox+3*GAP+COLW/2, 428], 20);
        g.path(arcP, P.gold, 2.4, rotShow, false, true, 6);
        ink(g, 'Step-Rotate · 步间轮转破平', ox+2.1*GAP+COLW/2, 360, 22, rotShow, P.gold);
      }
    } else if (tier === 1) {
      // Tier 2: LPT splits Sample A's images across Rank 2 and Rank 3.
      const mv = between(b, 'images', 'lpt');
      const lift1 = Math.sin(Math.PI*mv)*1.8;
      const lift2 = Math.sin(Math.PI*mv)*3.2;
      drawBlock(0, 0, 8, P.purple, P.magenta, 'B', 1);
      drawBlock(mix(1, 2, mv), lift1, 4, P.cyan, P.green, 'A1', 1);
      drawBlock(mix(1, 3, mv), 4*(1-mv)+lift2, 4, P.cyan, P.green, 'A2', 1);
    } else {
      // Tier 3: Giant image B exceeds 1.5x mean -> laser slice along tokens into ViT-CP = 2!
      const lift = Math.sin(Math.PI*thresh)*2.0;
      drawBlock(0, 0, 4, P.purple, P.magenta, 'B', 1, thresh*10);
      drawBlock(thresh, 4*(1-thresh)+lift, 4, P.purple, P.magenta, 'B', 1, thresh*10);
      drawBlock(2, 0, 4, P.cyan, P.green, 'A1', 1, statA*8);
      drawBlock(3, 0, 4, P.cyan, P.green, 'A2', 1, statA*8);

      // Gold laser slice flash across Rank 0 at y = meanY when splitting.
      const cutFlash = Math.sin(Math.PI*thresh);
      if (cutFlash > .02) {
        g.line([ox-14, meanY, ox+COLW+14, meanY], P.gold, 4, cutFlash, false, false, false, 14);
      }

      // Group brackets below ranks.
      if (cpA > .01) {
        g.path([[ox, 682], [ox, 694], [ox+GAP+COLW, 694], [ox+GAP+COLW, 682]], P.purple, 2, cpA);
        ink(g, 'ViT-CP = 2', ox+(GAP+COLW)/2, 718, 22, cpA, P.purple);
      }
      if (statA > .01) {
        g.path([[ox+2*GAP, 682], [ox+2*GAP, 694], [ox+3*GAP+COLW, 694], [ox+3*GAP+COLW, 682]], P.green, 2, statA);
        ink(g, 'No CP · 零常驻', ox+2*GAP+(GAP+COLW)/2, 718, 22, statA, P.green);
      }
    }
  }

  // Bottom Formula & Legend Band (y = 776..842 — cleanly below rank brackets).
  g.data([180, 780, 18, 18], P.purple, huge);
  ink(g, 'B · 巨图', 208, 789, 24, huge, P.purple, 'left');
  g.data([356, 780, 18, 18], P.green, huge);
  ink(g, 'A · 多图', 384, 789, 24, huge, P.green, 'left');

  // Colour-linked LaTeX Write for quadratic patch cost model and adaptive CP threshold.
  tex(g, `\\text{Cost}(p) \\approx ${vCost}`, 935, 792, 36,
    {a:quadA, write:on(b, 'quadratic', 48), glow:6*lptA});
  tex(g, vRatio, 1520, 792, 38,
    {a:maxA, write:on(b, 'max', 44), glow:10*thresh});
}

// ── 5.5 · Fig 9 MagiSparse Padding-Free CP & Dual-Branch Overlap ───────────
export function branchOverlap(g:Stage, b:Clock) {
  const f = b.frame;
  const skel = clamp(f/18);
  const intro = off(b, 'fig', 32);

  // ── PHASE A (0..918f): Padding-Free 1M Context Bar + MagiSparse Architecture Flow ──
  if (intro > .005) {
    ink(g, 'MagiSparse · Padding-Free Context Parallelism', 180, 92, 32, skel*intro, P.white, 'left');
    ink(g, '百万上下文无填充均衡并行', 1740, 92, 26, skel*intro, P.gloss, 'right');

    const ctxA = Math.max(skel*.7, on(b, 'context', 28))*intro;
    const balA = on(b, 'balanced', 28)*intro;
    const zeroA = on(b, 'zero', 28)*intro;
    const magiA = on(b, 'magi', 28)*intro;
    const topoA = on(b, 'topology', 28)*intro;

    // Part-3 glowing 1M-token sequence bar partitioned cleanly across CP ranks (zero red padding!).
    const SX = 180, SW = 1560, SY = 176, SH = 48;
    intervals(g, [SX, SY, SW, SH], 24, ctxA, {
      c1:P.blue, c2:P.cyan, hi1:P.cyan, hi2:P.green, base:.35,
      lit:i => balA*clamp(on(b, 'balanced', 44)*24-i), glow:8*balA,
    });
    ink(g, '1M-Token Context · 百万长序列', SX, 148, 24, ctxA, P.lightCyan, 'left');
    ink(g, 'Padding Tokens = 0 · 零填充词元', SX+SW, 148, 24, zeroA, P.green, 'right');

    // S-ribbon funneling balanced sequence into MagiAttention -> MagiSparse.
    if (magiA > .01) {
      g.zoomRibbon([SX, SX+SW, SY+SH], [210, 560, 412], P.cyan,
        {fill2:P.blue, line:P.cyan, st:1.4, a:magiA*.68, fillAlpha:.14, t:magiA});
    }
    const baseA = on(b, 'base', 28)*intro;
    ink(g, 'Built on MagiAttention', 385, 368, 24, baseA, P.gloss);
    g.gradRect([210, 412, 350, 96], P.cyan, P.blue, {a:Math.max(skel*.5, magiA)*intro, line:P.white, st:1.6, glow:10*magiA});
    ink(g, 'MagiSparse CP', 385, 460, 32, Math.max(skel*.5, magiA)*intro, P.bg, 'center', 'anchor', 700);

    // 3 MSA2 stages fed via glowing bezier packet lanes.
    const stages:readonly [string, string, string, string, string][] = [
      ['Index Branch', '索引打分', 'index', P.purple, P.magenta],
      ['Sparse Attn', '稀疏注意力', 'sparse', P.cyan, P.green],
      ['KL Align', 'KL 散度对齐', 'kl', P.gold, P.orange],
    ];
    stages.forEach(([en, zh, cue, c1, c2], i) => {
      const bx = 735+i*355, bw = 275, by = 408, bh = 104;
      const va = on(b, cue, 28)*intro;
      const prevEnd = i === 0 ? 560 : 735+(i-1)*355+bw;
      const lane = hPath([prevEnd, 460], [bx, 460], 20);
      g.path(lane, c1, 2.8, va, true, false, 6*va);
      stream(g, f, at(b, cue), lane, 66, 2, c1, va, 6);
      g.gradRect([bx, by, bw, bh], c1, c2, {a:va, line:P.white, st:1.4, glow:8*va});
      ink(g, en, bx+bw/2, by+29, 25, va, P.bg, 'center', 'anchor', 700);
      ink(g, zh, bx+bw/2, by+75, 21, va, P.bg, 'center', 'anchor', 400);
    });

    // Bottom topology-aware collective ring indicator.
    if (topoA > .01) {
      g.gradRect([360, 622, 1200, 56], P.blue, P.bg, {a:topoA*.85, line:P.lightCyan, st:1.6});
      ink(g, 'Balanced CP Compute  ·  Topology-Aware Collectives · 拓扑感知通信', 960, 650, 26, topoA, P.lightCyan);
    }
  }

  // ── PHASE B (918..2049f): Fig 9 Dual-Branch Cross-Overlap Timeline ──
  const fig = on(b, 'fig', 30);
  if (fig <= .002) return;

  ink(g, 'Fig 9 · MagiSparse Dual-Branch Overlap', 180, 88, 32, fig, P.white, 'left');
  ink(g, '双分支跨轨通信完全掩盖', 1740, 88, 26, fig, P.gloss, 'right');

  const fwd = on(b, 'forward', 28);
  const bw = on(b, 'backward', 28);
  const X0 = 365, W = 1375, BH = 64;

  // Focus dimming: Forward bright first, then Backward bright, then both bright on overlap.
  const ovl = on(b, 'overlap', 28);
  const fFwd = dimTo(Math.max(1-bw, ovl), .52);
  const fBwd = dimTo(Math.max(bw, ovl), .52);

  // Helper to paint an overlapped Compute + Transfer pair joined by a translucent hiding veil.
  const pair = (yTop:number, s:number, e:number, compTxt:string, tranTxt:string,
      cComp1:string, cComp2:string, cTran1:string, cTran2:string,
      aComp:number, aTran:number, cueStart:number, dim:number) => {
    const px = X0+W*s, pw = W*(e-s)-12;
    const yBot = yTop+92;
    const ac = aComp*dim, atA = aTran*dim;
    if (ac > .005 && atA > .005) {
      g.zoomRibbon([px+4, px+pw-4, yTop+BH], [px+4, px+pw-4, yBot], cTran1,
        {fill2:cComp1, line:cTran1, st:1, a:Math.min(ac, atA)*.55, fillAlpha:.13});
    }
    if (ac > .005) {
      g.gradRect([px, yTop, pw, BH], cComp1, cComp2, {a:ac, line:P.white, st:1.3, glow:6*ac});
      ink(g, compTxt, px+pw/2, yTop+BH/2, pw < 350 ? 22 : 25, ac, P.bg, 'center', 'anchor', 700);
    }
    if (atA > .005) {
      g.gradRect([px, yBot, pw, BH], cTran1, P.bg, {dir:'y', a:atA*.42, line:cTran1, st:0});
      g.rect([px, yBot, pw, BH], cTran1, 1.8, atA, false, false, 4*atA);
      ink(g, tranTxt, px+pw/2, yBot+BH/2, pw < 350 ? 21 : 24, atA, P.white, 'center', 'anchor', 700);
      const pLine:XY[] = [[px+14, yBot+BH+10], [px+pw-14, yBot+BH+10]];
      stream(g, f, cueStart, pLine, 74, 3, cTran1, atA, 5.5);
    }
  };

  // Upper Panel: Forward (y = 186..395).
  ink(g, 'Forward · 前向', 180, 162, 28, fig*fFwd, P.white, 'left');
  ink(g, 'Compute', X0-24, 198+BH/2, 24, Math.max(fig*.6, fwd)*fFwd, P.white, 'right');
  ink(g, 'Transfer', X0-24, 290+BH/2, 24, Math.max(fig*.6, fwd)*fFwd, P.gloss, 'right');
  rail(g, X0, X0+W, 386, fig*fFwd);

  pair(198, 0, .5, 'Main Q / K / V Projection', 'Index K Exchange',
    P.blue, P.cyan, P.purple, P.magenta, on(b, 'main', 26), on(b, 'ik', 26), at(b, 'ik'), fFwd);
  pair(198, .5, 1, 'Index Scoring + TopK', 'Main KV Exchange',
    P.purple, P.magenta, P.cyan, P.blue, on(b, 'score', 26), on(b, 'kv', 26), at(b, 'kv'), fFwd);

  // Lower Panel: Backward (y = 480..705).
  ink(g, 'Backward · 反向', 180, 466, 28, bw*fBwd, P.white, 'left');
  ink(g, 'Compute', X0-24, 502+BH/2, 24, bw*fBwd, P.white, 'right');
  ink(g, 'Transfer', X0-24, 594+BH/2, 24, bw*fBwd, P.gloss, 'right');
  rail(g, X0, X0+W, 690, bw*fBwd);

  const hist = on(b, 'history', 26), dk = on(b, 'dk', 26), dkv = on(b, 'dkv', 26);
  pair(502, 0, .25, 'Main Recomp', 'Index K Exch', P.blue, P.cyan, P.purple, P.magenta, hist, hist, at(b, 'history'), fBwd);
  pair(502, .25, .5, 'Index Recomp', 'Main KV Exch', P.purple, P.magenta, P.cyan, P.blue, hist, hist, at(b, 'history')+12, fBwd);
  pair(502, .5, .75, 'Main Bwd', 'Index dK Reduce', P.blue, P.cyan, P.purple, P.magenta, dk, dk, at(b, 'dk'), fBwd);
  pair(502, .75, 1, 'Index Bwd', 'Main dKV Reduce', P.purple, P.magenta, P.cyan, P.blue, dkv, dkv, at(b, 'dkv'), fBwd);

  // Bottom colour-key & cross-branch summary (y = 782).
  g.data([240, 774, 18, 18], P.cyan, fig);
  ink(g, 'Main Branch · 主干分支', 270, 783, 24, fig, P.cyan, 'left');
  g.data([620, 774, 18, 18], P.purple, fig);
  ink(g, 'Index Branch · 索引分支', 650, 783, 24, fig, P.purple, 'left');
  ink(g, 'Cross-Branch Comm Hidden Under Compute · 跨分支全掩盖', 1735, 783, 24, ovl, P.green, 'right');
}
