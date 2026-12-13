#!/usr/bin/env node
/**
 * Pure Native Skia (@napi-rs/canvas) Preview & Multi-Worker 1080p60 Video Renderer
 *  - Zero Chromium, zero Remotion runtime overhead
 *  - Auto-detects h264_nvenc GPU acceleration with seamless libx264 CPU fallback
 *  - Per-scene SHA-256 content-hash cache for instant incremental re-renders
 *  - Mode 1: --preview <project_dir> [--act N]
 *  - Mode 2: --render  <project_dir> [--workers 2]
 */
import crypto from 'node:crypto';
import {once} from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn, spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads';
import {fileURLToPath} from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STUDIO_ROOT = path.resolve(__dirname, '..');
const require = createRequire(path.join(STUDIO_ROOT, 'package.json'));

function applyLowPriority() {
  try {
    os.setPriority(0, 19);
  } catch {}
  if (process.platform === 'linux') {
    try {
      spawnSync('ionice', ['-c', '3', '-p', String(process.pid)], {stdio: 'ignore'});
    } catch {}
  }
}

function registerStudioFonts(GlobalFonts) {
  const fontDir = path.join(STUDIO_ROOT, 'assets', 'fonts');
  for (const [fam, file] of [
    ['Film Latin', 'lmroman12-regular.otf'],
    ['Film Latin', 'lmroman12-bold.otf'],
    ['Film Mono', 'mono.ttf'],
    ['Film Symbol', 'symbols-mono.woff'],
    ['Film Globe', 'emoji-mono.woff'],
  ]) {
    const fp = path.join(fontDir, file);
    if (fs.existsSync(fp)) GlobalFonts.registerFromPath(fp, fam);
  }
}

function detectNvenc() {
  const res = spawnSync(
    'ffmpeg',
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgba',
      '-s',
      '256x144',
      '-r',
      '60',
      '-i',
      '/dev/zero',
      '-frames:v',
      '2',
      '-c:v',
      'h264_nvenc',
      '-f',
      'null',
      '-',
    ],
    {stdio: 'ignore'},
  );
  return res.status === 0;
}

function hashActsSource(projectDir) {
  const h = crypto.createHash('sha256');
  const actsDir = path.join(projectDir, 'acts');
  const files = [];
  function walk(dir) {
    for (const ent of fs.readdirSync(dir, {withFileTypes: true})) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(p);
      else if (ent.name.endsWith('.ts') || ent.name.endsWith('.json')) files.push(p);
    }
  }
  walk(actsDir);
  for (const f of files.sort()) {
    h.update(path.relative(actsDir, f));
    h.update(fs.readFileSync(f));
  }
  return h.digest('hex');
}

async function bundleRuntime(projectDir) {
  const {build} = require('esbuild');
  const cacheDir = path.join(projectDir, '.cache');
  fs.mkdirSync(cacheDir, {recursive: true});
  const entry = path.join(cacheDir, 'render-entry.ts');
  const outfile = path.join(cacheDir, 'render-runtime.cjs');
  fs.writeFileSync(
    entry,
    `
    export * from ${JSON.stringify(path.join(STUDIO_ROOT, 'core', 'index.ts'))};
    export * as proj from ${JSON.stringify(path.join(projectDir, 'acts', 'index.ts'))};
  `,
  );
  await build({
    entryPoints: [entry],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile,
    logLevel: 'silent',
  });
  return outfile;
}

function verifySceneMp4(file, expectedFrames) {
  if (!fs.existsSync(file)) return false;
  const p = spawnSync(
    'ffprobe',
    ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=nb_frames,width,height', '-of', 'json', file],
    {encoding: 'utf8'},
  );
  if (p.status !== 0) return false;
  try {
    const s = JSON.parse(p.stdout).streams?.[0];
    return s && s.width === 1920 && s.height === 1080 && Number(s.nb_frames) === expectedFrames;
  } catch {
    return false;
  }
}

async function runWorker() {
  applyLowPriority();
  const {bundlePath, jobs, useNvenc} = workerData;
  const canvasPkg = require('@napi-rs/canvas');
  const {createCanvas, GlobalFonts, Path2D} = canvasPkg;
  if (!globalThis.Path2D && Path2D) globalThis.Path2D = Path2D;
  globalThis.__skiaCreateCanvas = createCanvas;
  registerStudioFonts(GlobalFonts);

  const mod = require(bundlePath);
  const {createStoryRuntime, paint, W, H, FPS} = mod;
  const runtime = createStoryRuntime(mod.proj.actCuts, mod.proj.actPainters);
  const cv = createCanvas(W, H);
  const ctx = cv.getContext('2d');

  for (const job of jobs) {
    const {act, sceneId, totalFrames, outMp4} = job;
    const table = runtime.actRows[act - 1];
    const shot = table[sceneId];
    fs.mkdirSync(path.dirname(outMp4), {recursive: true});
    const tmpMp4 = outMp4 + '.tmp.mp4';

    const encArgs = useNvenc
      ? [
          '-c:v', 'h264_nvenc',
          '-preset', 'p6',
          '-rc', 'vbr',
          '-cq', '16',
          '-b:v', '0',
          '-maxrate', '25M',
          '-bufsize', '30M',
          '-profile:v', 'high',
          '-spatial-aq', '1',
        ]
      : ['-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-threads', '2'];

    const ff = spawn(
      'ffmpeg',
      [
        '-y',
        '-hide_banner',
        '-loglevel',
        'error',
        '-nostdin',
        '-f',
        'rawvideo',
        '-pix_fmt',
        'rgba',
        '-s',
        `${W}x${H}`,
        '-r',
        String(FPS),
        '-i',
        'pipe:0',
        '-vf',
        'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
        ...encArgs,
        '-colorspace',
        'bt709',
        '-color_primaries',
        'bt709',
        '-color_trc',
        'bt709',
        '-color_range',
        'tv',
        '-video_track_timescale',
        '90000',
        '-movflags',
        '+faststart',
        tmpMp4,
      ],
      {stdio: ['pipe', 'ignore', 'pipe']},
    );
    let errBuf = '';
    ff.stderr.on('data', d => {
      errBuf += d.toString();
    });

    for (let f = 0; f < totalFrames; f++) {
      const ps = runtime.posesFor(shot, f, table, true, act);
      paint(ctx, ps, W, H);
      // Zero-copy raw RGBA buffer (avoids 16.6 MB/frame getImageData + Buffer.from heap explosion!)
      const buf = cv.data();
      if (!ff.stdin.write(buf)) await once(ff.stdin, 'drain');
    }
    ff.stdin.end();
    const [code] = await once(ff, 'close');
    if (code !== 0) {
      throw new Error(`ffmpeg failed for ${sceneId}: ${errBuf}`);
    }
    fs.renameSync(tmpMp4, outMp4);
    parentPort.postMessage({sceneId, frames: totalFrames});
  }
}

async function runPreview(projectDir, actFilter) {
  const bundlePath = await bundleRuntime(projectDir);
  const canvasPkg = require('@napi-rs/canvas');
  const {createCanvas, GlobalFonts, Path2D} = canvasPkg;
  if (!globalThis.Path2D && Path2D) globalThis.Path2D = Path2D;
  globalThis.__skiaCreateCanvas = createCanvas;
  registerStudioFonts(GlobalFonts);

  const mod = require(bundlePath);
  const {createStoryRuntime, paint, pictureFrames, W, H} = mod;
  const runtime = createStoryRuntime(mod.proj.actCuts, mod.proj.actPainters);
  const cv = createCanvas(W, H);
  const ctx = cv.getContext('2d');

  const exported = [];
  for (let actIdx = 0; actIdx < runtime.actCuts.length; actIdx++) {
    const act = actIdx + 1;
    if (actFilter && act !== actFilter) continue;
    const cut = runtime.actCuts[actIdx];
    const table = runtime.actRows[actIdx];
    const outDir = path.join(projectDir, 'previews', `act${act}`);
    fs.mkdirSync(outDir, {recursive: true});

    // Pick up to 4 representative scenes per act (prioritize paper plate, question hold, mid, climax)
    const picks = [];
    const chosen = new Set();
    const addPick = (shot, frame, tag) => {
      if (!shot || chosen.has(shot.id)) return;
      chosen.add(shot.id);
      picks.push({shot, frame, tag});
    };

    // Detect paper plate & question scenes
    for (const s of cut.scenes) {
      const ps = runtime.posesFor(s, Math.max(0, s.frames - 40), table, true, act);
      const hasPaper = ps.some(p => p.marks.some(m => m.kind === 'rect' && m.material === 'paper'));
      if (hasPaper) addPick(s, Math.max(0, s.frames - 45), 'plate');
    }
    for (const s of cut.scenes) {
      if (s.kind === 'question') {
        addPick(s, s.frames + Math.floor((s.holdFrames ?? 180) / 2), 'question_hold');
      }
    }
    // Fill up to 4 with opening/mid/climax scenes (or all scenes if <= 5)
    const fallbackOrder = [
      cut.scenes[Math.min(1, cut.scenes.length - 1)],
      cut.scenes[cut.scenes.length - 1],
      cut.scenes[0],
      ...cut.scenes,
    ];
    for (const s of fallbackOrder) {
      if (picks.length >= Math.min(4, cut.scenes.length)) break;
      addPick(s, Math.max(0, Math.floor(s.frames * 0.82)), 'hero');
    }

    picks.sort((a, b) => cut.scenes.indexOf(a.shot) - cut.scenes.indexOf(b.shot));
    for (const {shot, frame, tag} of picks) {
      const f = Math.min(pictureFrames(shot) - 1, Math.max(0, frame));
      const ps = runtime.posesFor(shot, f, table, true, act);
      paint(ctx, ps, W, H);
      const outPng = path.join(outDir, `${shot.id}_f${f}_${tag}.png`);
      fs.writeFileSync(outPng, cv.toBuffer('image/png'));
      exported.push(outPng);
    }
  }

  const stampPath = path.join(projectDir, '.cache', 'preview-stamp.json');
  fs.writeFileSync(
    stampPath,
    JSON.stringify(
      {
        actsHash: hashActsSource(projectDir),
        timestamp: new Date().toISOString(),
        files: exported,
      },
      null,
      2,
    ),
  );
  console.log(`PREVIEW EXPORTED (${exported.length} PNGs):`);
  for (const f of exported) console.log(`  - ${f}`);
}

async function runRender(projectDir, workers) {
  applyLowPriority();
  const t0 = Date.now();
  const bundlePath = await bundleRuntime(projectDir);
  const mod = require(bundlePath);
  const {createStoryRuntime, pictureFrames} = mod;
  const runtime = createStoryRuntime(mod.proj.actCuts, mod.proj.actPainters);

  const useNvenc = detectNvenc();
  const engineSalt = crypto
    .createHash('sha256')
    .update('v4-2x-text-cq16')
    .update(useNvenc ? 'nvenc-p6-cq16-aq' : 'x264-crf16')
    .update(fs.readFileSync(path.join(STUDIO_ROOT, 'core', 'draw.ts')))
    .update(fs.readFileSync(path.join(STUDIO_ROOT, 'core', 'tex.ts')))
    .update(fs.readFileSync(path.join(STUDIO_ROOT, 'core', 'paper-texture.ts')))
    .digest('hex')
    .slice(0, 12);
  const cacheDir = path.join(projectDir, '.cache', 'scenes');
  fs.mkdirSync(cacheDir, {recursive: true});

  const sceneClips = [];
  const toRender = [];
  for (let actIdx = 0; actIdx < runtime.actCuts.length; actIdx++) {
    const act = actIdx + 1;
    const cut = runtime.actCuts[actIdx];
    const table = runtime.actRows[actIdx];
    for (let sIdx = 0; sIdx < cut.scenes.length; sIdx++) {
      const shot = cut.scenes[sIdx];
      const total = pictureFrames(shot);
      const h = crypto.createHash('sha256');
      h.update(engineSalt);
      h.update(JSON.stringify({act, id: shot.id, frames: shot.frames, hold: shot.holdFrames ?? 0}));
      for (const f of [0, 15, Math.floor(shot.frames * 0.3), Math.floor(shot.frames * 0.7), Math.max(0, shot.frames - 1), total - 1]) {
        h.update(JSON.stringify(runtime.posesFor(shot, f, table, true, act)));
      }
      const digest = h.digest('hex').slice(0, 16);
      const clipPath = path.join(cacheDir, `act${act}_${shot.id}_${digest}.mp4`);
      sceneClips.push(clipPath);
      if (!verifySceneMp4(clipPath, total)) {
        toRender.push({act, sceneId: shot.id, totalFrames: total, outMp4: clipPath});
      }
    }
  }

  console.log(
    `[render] encoder=${useNvenc ? 'h264_nvenc' : 'libx264'}, workers=${workers}, scenes=${sceneClips.length} (${sceneClips.length - toRender.length} cached, ${toRender.length} to render)`,
  );

  if (toRender.length > 0) {
    const numW = Math.min(workers, toRender.length);
    const buckets = Array.from({length: numW}, () => []);
    toRender.forEach((job, idx) => buckets[idx % numW].push(job));

    await Promise.all(
      buckets.map(
        jobs =>
          new Promise((resolve, reject) => {
            const w = new Worker(__filename, {workerData: {bundlePath, jobs, useNvenc}});
            w.on('message', m => console.log(`  [rendered] ${m.sceneId} (${m.frames}f)`));
            w.on('error', reject);
            w.on('exit', code => (code === 0 ? resolve() : reject(new Error(`Worker exited ${code}`))));
          }),
      ),
    );
  }

  // Concat video clips losslessly
  const outDir = path.join(projectDir, 'out');
  fs.mkdirSync(outDir, {recursive: true});
  const slug = path.basename(projectDir);
  const videoOnly = path.join(outDir, `${slug}-video-only.mp4`);
  const concatList = path.join(projectDir, '.cache', 'concat.txt');
  fs.writeFileSync(concatList, sceneClips.map(p => `file '${path.resolve(p)}'`).join('\n') + '\n');
  const cc = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', concatList, '-c', 'copy', videoOnly], {
    encoding: 'utf8',
  });
  if (cc.status !== 0) throw new Error(`ffmpeg concat failed: ${cc.stderr}`);

  // Mux audio (full.wav + optional bgm.wav/bgm.mp3)
  const fullWav = path.join(projectDir, 'audio', 'full.wav');
  const bgmCand = [path.join(projectDir, 'audio', 'bgm.wav'), path.join(projectDir, 'audio', 'bgm.mp3')].find(p =>
    fs.existsSync(p),
  );
  const finalMp4 = path.join(outDir, `${slug}-1080p60.mp4`);

  let muxArgs;
  if (bgmCand) {
    // L08 restrained documentary bed: normalize BGM to quiet -41 dB bed + gentle sidechain ducking under narration
    muxArgs = [
      '-y', '-v', 'error',
      '-i', videoOnly, '-i', fullWav, '-stream_loop', '-1', '-i', bgmCand,
      '-filter_complex',
      '[1:a]asplit=2[sp][sc];[2:a]loudnorm=I=-24:TP=-2:LRA=11,volume=0.125,lowpass=f=5500,afade=t=in:st=0:d=2.0[bg0];[bg0][sc]sidechaincompress=threshold=0.03:ratio=4:attack=25:release=350[bg];[sp][bg]amix=inputs=2:duration=first:dropout_transition=2:normalize=0,alimiter=limit=0.95[aout]',
      '-map', '0:v:0', '-map', '[aout]',
      '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
      '-shortest', '-movflags', '+faststart', finalMp4,
    ];
  } else {
    muxArgs = [
      '-y', '-v', 'error',
      '-i', videoOnly, '-i', fullWav,
      '-map', '0:v:0', '-map', '1:a:0',
      '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
      '-shortest', '-movflags', '+faststart', finalMp4,
    ];
  }
  const mx = spawnSync('ffmpeg', muxArgs, {encoding: 'utf8'});
  if (mx.status !== 0) throw new Error(`ffmpeg audio mux failed: ${mx.stderr}`);
  fs.unlinkSync(videoOnly);

  const dt = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`[render] DONE -> ${finalMp4} (${dt}s)`);
}

if (!isMainThread) {
  runWorker().catch(err => {
    console.error(err);
    process.exit(1);
  });
} else {
  const args = process.argv.slice(2);
  const mode = args[0];
  const projDir = path.resolve(args[1] || '');
  if (!projDir || !fs.existsSync(projDir)) {
    console.error('Usage: render_native.mjs <--preview|--render> <project_dir> [--act N] [--workers N]');
    process.exit(2);
  }
  const actIdx = args.indexOf('--act');
  const actFilter = actIdx >= 0 ? Number(args[actIdx + 1]) : null;
  const wIdx = args.indexOf('--workers');
  const workers = wIdx >= 0 ? Math.max(1, Number(args[wIdx + 1])) : 2;

  (mode === '--preview' ? runPreview(projDir, actFilter) : runRender(projDir, workers)).catch(err => {
    console.error(err);
    process.exit(1);
  });
}
