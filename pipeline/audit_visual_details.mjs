import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';

const lectureDir = path.resolve(process.argv[2]);
const outMd = path.resolve(process.argv[3]);
const outJson = outMd.replace(/\.md$/, '.json');

const req = createRequire(path.join(lectureDir, 'package.json'));
const {build} = req('esbuild');

const runnerSource = `
import fs from 'node:fs';
import path from 'node:path';
import {createCanvas, GlobalFonts} from '@napi-rs/canvas';
import {actCuts, actRows} from './src/acts';
import {fontFaces} from './src/fonts.mjs';
import {pictureFrames} from './src/edits.mjs';
import {posesFor} from './src/story';
import {texBounds} from './src/tex';

const projectRoot = process.cwd();
for (const [family, file] of fontFaces) {
  const full = path.join(projectRoot, 'public/fonts', file);
  if (fs.existsSync(full)) GlobalFonts.registerFromPath(full, family);
}

const canvas = createCanvas(64, 64);
const ctx = canvas.getContext('2d');

const fonts: Record<string, string> = {
  symbol: '"Film Symbol", "Film Globe", "Film Mono", sans-serif',
  math: '"Film Latin", "Film Mono", "Film Symbol", "Film Globe", "Film Chinese", "Film Sans", serif',
  serif: '"Film Chinese", "Film Sans", "Film Latin", "Film Mono", "Film Symbol", "Film Globe", serif',
  mono: '"Film Mono", "Film Symbol", "Film Globe", "Film Chinese", "Film Sans", monospace',
};

const metricsCache = new Map<string, {w: number; asc: number; desc: number; y0: number}>();
function measureTextMark(m: any) {
  const fontSpec = \`\${m.weight} 128px \${fonts[m.font] ?? fonts.serif}\`;
  const key = fontSpec + '\\0' + m.value;
  let c = metricsCache.get(key);
  if (!c) {
    ctx.font = fontSpec;
    const met = ctx.measureText(m.value);
    const asc = met.actualBoundingBoxAscent || 92;
    const desc = met.actualBoundingBoxDescent || 24;
    c = {w: met.width, asc, desc, y0: (asc - desc) * 0.5};
    if (metricsCache.size > 16384) metricsCache.clear();
    metricsCache.set(key, c);
  }
  const s = m.size / 128;
  const w = c.w * s;
  const alignF = m.align === 'left' ? 0 : m.align === 'right' ? 1 : 0.5;
  const x0 = m.x - w * alignF;
  const x1 = x0 + w;
  const baseY = m.y + c.y0 * s;
  const y0 = baseY - c.asc * s;
  const y1 = baseY + c.desc * s;
  return [x0, y0, x1, y1] as [number, number, number, number];
}

function segIntersectsBox(x1: number, y1: number, x2: number, y2: number, bx0: number, by0: number, bx1: number, by1: number): boolean {
  // Liang-Barsky
  const dx = x2 - x1, dy = y2 - y1;
  let t0 = 0, t1 = 1;
  const p = [-dx, dx, -dy, dy];
  const q = [x1 - bx0, bx1 - x1, y1 - by0, by1 - y1];
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) {
      if (q[i] < 0) return false;
    } else {
      const r = q[i] / p[i];
      if (p[i] < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }
  return t0 <= t1;
}

function fmtMMSS(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  return \`\${String(m).padStart(2, '0')}:\${s.toFixed(1).padStart(4, '0')}\`;
}

const actSignpostRe = /\\bAct\\s*[1-7]\\b|第[一二三四五六七1-7]幕|Bridge\\s*→/i;
const STEP = 15; // 0.25s

let globalFrameOffset = 0;
let totalSampledFrames = 0;
const report: any = { acts: [], summary: { totalScenes: 0, totalSampledFrames: 0, overlaps: 0, clips: 0, lineHits: 0, nonPure: 0, timerHits: 0, middotSpamScenes: 0, denseScenes: 0, halfTexScenes: 0 } };

for (let actIdx = 0; actIdx < actCuts.length; actIdx++) {
  const act = actIdx + 1;
  const cut = actCuts[actIdx];
  const table = actRows[actIdx];
  const actReport: any = { act, scenes: [] };

  for (let sIdx = 0; sIdx < cut.scenes.length; sIdx++) {
    const shot = cut.scenes[sIdx];
    const len = pictureFrames(shot);
    const sampleSet = new Set<number>();
    for (let f = 26; f < len; f += STEP) sampleSet.add(f);
    for (const sf of shot.stableFrames) if (sf >= 26 && sf < len) sampleSet.add(sf);
    sampleSet.add(len - 1);
    if (shot.kind === 'question' && shot.frames < len) sampleSet.add(Math.min(len - 1, shot.frames + 60));
    const samples = [...sampleSet].sort((a, b) => a - b);

    const overlapMap = new Map<string, any>();
    const clipMap = new Map<string, any>();
    const lineHitMap = new Map<string, any>();
    const nonPureSet = new Set<string>();
    const timerHits = new Set<string>();
    const texHalfFrames = new Map<string, number>();

    let peakMiddot = 0;
    let peakMiddotFrame = 0;
    let peakTextCount = 0;
    let peakTextFrame = 0;

    for (const f of samples) {
      totalSampledFrames++;
      const ps = posesFor(shot, f, table, true, act);
      const boxes: Array<{label: string; kind: 'text' | 'tex'; a: number; box: [number, number, number, number]; x: number; y: number; size: number}> = [];
      const lines: Array<{x1: number; y1: number; x2: number; y2: number; st: number; a: number; dashed: boolean}> = [];
      let middotCount = 0;

      for (const pose of ps) {
        const c = pose.camera;
        const sc = c?.scale ?? 1;
        const dx = c ? c.dx + (1 - sc) * c.pivot[0] : 0;
        const dy = c ? c.dy + (1 - sc) * c.pivot[1] : 0;
        const tx = (x: number) => dx + x * sc;
        const ty = (y: number) => dy + y * sc;

        for (const m of pose.marks as any[]) {
          if (m.a <= 0.01) continue;
          if (m.glow && m.glow > 0 && m.a >= 0.1) nonPureSet.add(\`glow=\${m.glow} (\${m.kind})\`);
          if (m.kind === 'rect' && m.material === 'glass' && m.a >= 0.1) nonPureSet.add('material=glass');
          if ((m.kind === 'rect' || m.kind === 'poly' || m.kind === 'ribbon') && m.fill2 && m.a >= 0.1) {
            nonPureSet.add(\`gradient-fill2(\${m.kind})\`);
          }

          if (m.kind === 'text' && m.a >= 0.14 && m.value && m.value.trim()) {
            if (actSignpostRe.test(m.value)) nonPureSet.add(\`signpost:\${m.value}\`);
            if (m.value.includes(' · ') || (m.value.includes('·') && /[A-Za-z]/.test(m.value) && /\\p{Script=Han}/u.test(m.value))) {
              middotCount++;
            }
            const [x0, y0, x1, y1] = measureTextMark(m);
            boxes.push({
              label: m.value,
              kind: 'text',
              a: m.a,
              box: [tx(x0), ty(y0), tx(x1), ty(y1)],
              x: tx(m.x),
              y: ty(m.y),
              size: m.size * sc,
            });
          } else if (m.kind === 'tex' && m.a >= 0.14 && m.write >= 0.12 && m.latex) {
            if (m.write > 0.08 && m.write < 0.94) {
              texHalfFrames.set(m.latex, (texHalfFrames.get(m.latex) ?? 0) + 1);
            }
            const [x0, y0, x1, y1] = texBounds(m.latex, m.x, m.y, m.size, m.align);
            boxes.push({
              label: 'TEX:' + m.latex.slice(0, 60),
              kind: 'tex',
              a: m.a,
              box: [tx(x0), ty(y0), tx(x1), ty(y1)],
              x: tx(m.x),
              y: ty(m.y),
              size: m.size * sc,
            });
          } else if (m.kind === 'line' && m.a >= 0.22) {
            const [lx1, ly1, lx2, ly2] = m.dots;
            const lenPx = Math.hypot(lx2 - lx1, ly2 - ly1) * sc;
            if (lenPx >= 36) {
              lines.push({x1: tx(lx1), y1: ty(ly1), x2: tx(lx2), y2: ty(ly2), st: m.st, a: m.a, dashed: !!m.dashed});
            }
          }
        }
      }

      if (middotCount > peakMiddot) { peakMiddot = middotCount; peakMiddotFrame = f; }
      if (boxes.length > peakTextCount) { peakTextCount = boxes.length; peakTextFrame = f; }

      // 1. Edge clips
      for (const b of boxes) {
        const [x0, y0, x1, y1] = b.box;
        const edges: string[] = [];
        if (x0 < 18) edges.push(\`L=\${x0.toFixed(0)}\`);
        if (x1 > 1902) edges.push(\`R=\${x1.toFixed(0)}\`);
        if (y0 < 12) edges.push(\`T=\${y0.toFixed(0)}\`);
        if (y1 > 888) edges.push(\`B=\${y1.toFixed(0)}\`);
        if (edges.length) {
          const k = b.label + '|' + edges.map(e => e[0]).join('');
          if (!clipMap.has(k)) {
            clipMap.set(k, {label: b.label, edges: edges.join(','), frame: f, globalTime: fmtMMSS((globalFrameOffset + f) / 60), box: b.box.map(n => Math.round(n))});
          }
        }
        // Question countdown timer zone clearance
        if (shot.kind === 'question' && f >= shot.frames) {
          const ow = Math.min(x1, 1028) - Math.max(x0, 892);
          const oh = Math.min(y1, 890) - Math.max(y0, 778);
          if (ow > 4 && oh > 4) timerHits.add(\`\${b.label} @[\${Math.round(x0)},\${Math.round(y0)},\${Math.round(x1)},\${Math.round(y1)}]\`);
        }
      }

      // 2. Pairwise text/tex overlaps
      for (let i = 0; i < boxes.length; i++) {
        const A = boxes[i];
        const [ax0, ay0, ax1, ay1] = A.box;
        for (let j = i + 1; j < boxes.length; j++) {
          const B = boxes[j];
          // Skip deliberate color crossfade of identical string at exact same anchor
          if (A.label === B.label && Math.abs(A.x - B.x) < 4 && Math.abs(A.y - B.y) < 4) continue;
          const [bx0, by0, bx1, by1] = B.box;
          const ow = Math.min(ax1, bx1) - Math.max(ax0, bx0);
          const oh = Math.min(ay1, by1) - Math.max(ay0, by0);
          if (ow >= 5 && oh >= 5) {
            const pairKey = A.label < B.label ? A.label + ' <--> ' + B.label : B.label + ' <--> ' + A.label;
            const area = ow * oh;
            const prev = overlapMap.get(pairKey);
            if (!prev || area > prev.area) {
              overlapMap.set(pairKey, {
                a: A.label,
                b: B.label,
                ow: Math.round(ow),
                oh: Math.round(oh),
                area,
                aAlpha: +A.a.toFixed(2),
                bAlpha: +B.a.toFixed(2),
                aBox: A.box.map(n => Math.round(n)),
                bBox: B.box.map(n => Math.round(n)),
                frame: f,
                sec: +(f / 60).toFixed(2),
                globalTime: fmtMMSS((globalFrameOffset + f) / 60),
              });
            }
          }
        }
      }

      // 3. Line through text interior
      for (const b of boxes) {
        const [x0, y0, x1, y1] = b.box;
        const bw = x1 - x0, bh = y1 - y0;
        if (bw < 24 || bh < 14) continue;
        const ix0 = x0 + Math.min(10, bw * 0.15);
        const ix1 = x1 - Math.min(10, bw * 0.15);
        const iy0 = y0 + bh * 0.25;
        const iy1 = y1 - bh * 0.25;
        for (const ln of lines) {
          // Skip intentional horizontal or diagonal strikethroughs tightly spanning the text box
          const lminX = Math.min(ln.x1, ln.x2), lmaxX = Math.max(ln.x1, ln.x2);
          const lminY = Math.min(ln.y1, ln.y2), lmaxY = Math.max(ln.y1, ln.y2);
          const ldx = lmaxX - lminX, ldy = lmaxY - lminY;
          if (ldx <= bw * 1.45 && ldy <= bh * 1.45 && lminX >= x0 - 28 && lmaxX <= x1 + 28 && lminY >= y0 - 20 && lmaxY <= y1 + 20) continue;
          if (segIntersectsBox(ln.x1, ln.y1, ln.x2, ln.y2, ix0, iy0, ix1, iy1)) {
            const k = b.label;
            if (!lineHitMap.has(k)) {
              lineHitMap.set(k, {
                label: b.label,
                box: b.box.map(n => Math.round(n)),
                line: [Math.round(ln.x1), Math.round(ln.y1), Math.round(ln.x2), Math.round(ln.y2)],
                frame: f,
                globalTime: fmtMMSS((globalFrameOffset + f) / 60),
              });
            }
            break;
          }
        }
      }
    }

    const halfTex = [...texHalfFrames.entries()].filter(([, cnt]) => cnt >= 14).map(([k, cnt]) => \`\${k.slice(0, 40)} (\${(cnt * STEP / 60).toFixed(1)}s)\`);

    const sceneIssues = {
      act,
      idx: sIdx + 1,
      id: shot.id,
      globalStart: fmtMMSS(globalFrameOffset / 60),
      globalEnd: fmtMMSS((globalFrameOffset + len) / 60),
      overlaps: [...overlapMap.values()].sort((a, b) => b.area - a.area),
      clips: [...clipMap.values()],
      lineHits: [...lineHitMap.values()],
      nonPure: [...nonPureSet],
      timerHits: [...timerHits],
      halfTex,
      peakMiddot,
      peakMiddotFrame,
      peakTextCount,
      peakTextFrame,
    };

    report.summary.totalScenes++;
    report.summary.overlaps += sceneIssues.overlaps.length;
    report.summary.clips += sceneIssues.clips.length;
    report.summary.lineHits += sceneIssues.lineHits.length;
    report.summary.nonPure += sceneIssues.nonPure.length;
    report.summary.timerHits += sceneIssues.timerHits.length;
    if (peakMiddot >= 5) report.summary.middotSpamScenes++;
    if (peakTextCount >= 24) report.summary.denseScenes++;
    if (halfTex.length) report.summary.halfTexScenes++;

    actReport.scenes.push(sceneIssues);
    globalFrameOffset += len;
  }

  report.acts.push(actReport);
}

report.summary.totalSampledFrames = totalSampledFrames;
console.log(JSON.stringify(report));
`;

const tmpEntry = path.join(lectureDir, '.tmp_audit_entry.ts');
fs.writeFileSync(tmpEntry, runnerSource, 'utf8');
try {
  const {outputFiles} = await build({
    entryPoints: [tmpEntry],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    external: ['@napi-rs/canvas'],
    write: false,
    logLevel: 'silent',
  });
  const res = spawnSync(process.execPath, ['-'], {
    cwd: lectureDir,
    input: outputFiles[0].contents,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  if (res.status !== 0) {
    console.error(res.stderr);
    process.exit(res.status ?? 1);
  }
  const data = JSON.parse(res.stdout);
  fs.writeFileSync(outJson, JSON.stringify(data, null, 2), 'utf8');

  const lines = [];
  const s = data.summary;
  lines.push(`# Automated 0.25s-Cadence Detail Audit: ${path.basename(lectureDir)}`);
  lines.push('');
  lines.push(`- **Scenes audited**: ${s.totalScenes}`);
  lines.push(`- **Frames evaluated**: ${s.totalSampledFrames}`);
  lines.push(`- **CRITICAL — Text/TeX Overlaps**: **${s.overlaps}**`);
  lines.push(`- **CRITICAL — Viewport / Subtitle-Zone Clips**: **${s.clips}**`);
  lines.push(`- **CRITICAL — Question Timer Collisions**: **${s.timerHits}**`);
  lines.push(`- **HIGH — Lines Slicing Through Text**: **${s.lineHits}**`);
  lines.push(`- **HIGH — Non-Pure-3B1B Violations (glow/glass/grad/Act-N)**: **${s.nonPure}**`);
  lines.push(`- **HIGH — Prolonged Half-Written TeX (>3.5s)**: **${s.halfTexScenes}**`);
  lines.push(`- **AI-SMELL — Middot Bilingual Spam (>=5 on screen)**: **${s.middotSpamScenes} scenes**`);
  lines.push(`- **AI-SMELL — High Text Density (>=24 items on screen)**: **${s.denseScenes} scenes**`);
  lines.push('');

  for (const act of data.acts) {
    const actOv = act.scenes.reduce((a, x) => a + x.overlaps.length, 0);
    const actCl = act.scenes.reduce((a, x) => a + x.clips.length, 0);
    const actLn = act.scenes.reduce((a, x) => a + x.lineHits.length, 0);
    const actNp = act.scenes.reduce((a, x) => a + x.nonPure.length, 0);
    const actMd = act.scenes.filter(x => x.peakMiddot >= 5).length;
    lines.push(`## Act ${act.act} (Overlaps=${actOv}, Clips=${actCl}, LineHits=${actLn}, NonPure=${actNp}, MiddotSpam=${actMd})`);
    for (const sc of act.scenes) {
      const hasIssue = sc.overlaps.length || sc.clips.length || sc.lineHits.length || sc.nonPure.length || sc.timerHits.length || sc.halfTex.length || sc.peakMiddot >= 5 || sc.peakTextCount >= 24;
      if (!hasIssue) continue;
      lines.push(`### A${act.act}S${String(sc.idx).padStart(2, '0')} \`${sc.id}\` (${sc.globalStart}–${sc.globalEnd}) | peakMiddot=${sc.peakMiddot}, peakText=${sc.peakTextCount}`);
      for (const o of sc.overlaps) {
        lines.push(`- **[OVERLAP ${o.ow}x${o.oh}px @ ${o.globalTime} / f=${o.frame}]** \`${o.a}\` (a=${o.aAlpha}, box=[${o.aBox}]) **×** \`${o.b}\` (a=${o.bAlpha}, box=[${o.bBox}])`);
      }
      for (const c of sc.clips) {
        lines.push(`- **[CLIP ${c.edges} @ ${c.globalTime} / f=${c.frame}]** \`${c.label}\` box=[${c.box}]`);
      }
      for (const t of sc.timerHits) {
        lines.push(`- **[TIMER COLLISION]** ${t}`);
      }
      for (const l of sc.lineHits) {
        lines.push(`- **[LINE-THRU-TEXT @ ${l.globalTime} / f=${l.frame}]** \`${l.label}\` box=[${l.box}] hit by line=[${l.line}]`);
      }
      for (const np of sc.nonPure) {
        lines.push(`- **[NON-PURE-3B1B]** ${np}`);
      }
      for (const ht of sc.halfTex) {
        lines.push(`- **[HALF-TEX]** ${ht}`);
      }
    }
    lines.push('');
  }
  fs.writeFileSync(outMd, lines.join('\n'), 'utf8');
  console.log(lines.slice(0, 14).join('\n'));
} finally {
  if (fs.existsSync(tmpEntry)) fs.unlinkSync(tmpEntry);
}
