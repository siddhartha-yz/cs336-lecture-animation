#!/usr/bin/env python3
"""Build sample-exact 48kHz Act WAVs and zero-conflict 7-Act Remotion scaffolds for L09-L17."""
from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import wave

ROOT = Path(__file__).resolve().parents[1]
RATE_HZ = 48000
FPS = 60
SAMPLES_PER_FRAME = RATE_HZ // FPS  # 800 samples/frame @ 48kHz
BYTES_PER_FRAME = SAMPLES_PER_FRAME * 2  # 1600 bytes/frame (16-bit mono PCM)
DEFAULT_TEMPLATE = ROOT / "local" / "worktrees" / "feat__l08-40m-scaffold" / "lectures" / "l08"

LECTURE_ID_RE = re.compile(r"^l(\d{2})$")


def parse_lecture_number(lecture_id: str) -> int:
    m = LECTURE_ID_RE.fullmatch((lecture_id or "").strip().lower())
    if not m:
        raise ValueError(f"仅支持标准 7 幕讲次 ID（如 l09..l17），收到：{lecture_id!r}")
    return int(m.group(1))


def _cue_to_exact_48k_pcm(wav_path: Path, frames: int, ffmpeg: str = "ffmpeg") -> bytes:
    raw = subprocess.check_output(
        [
            ffmpeg, "-v", "error", "-nostdin", "-i", str(wav_path),
            "-f", "s16le", "-ar", str(RATE_HZ), "-ac", "1", "-c:a", "pcm_s16le", "pipe:1",
        ]
    )
    want = int(frames) * BYTES_PER_FRAME
    if len(raw) < want:
        return raw + b"\x00" * (want - len(raw))
    return raw[:want]


def build_act_wavs(
    lecture_id: str,
    *,
    root: Path = ROOT,
    voice_dir: Path | None = None,
    acts: list[int] | None = None,
    force: bool = False,
    ffmpeg: str = "ffmpeg",
) -> list[Path]:
    lec = lecture_id.strip().lower()
    parse_lecture_number(lec)
    vdir = Path(voice_dir).resolve() if voice_dir is not None else (root / "local" / "voice" / lec)
    manifest_path = vdir / "voice-manifest.json"
    if not manifest_path.is_file():
        raise FileNotFoundError(f"缺少音频清单：{manifest_path}")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    cues = manifest.get("cues") or []
    target_acts = list(acts) if acts else list(range(1, 8))
    max_needed = max(target_acts) * 12
    if len(cues) < max_needed:
        raise ValueError(f"{manifest_path} 仅有 {len(cues)} 条意群，不足以构建 Act {max(target_acts)}（需要至少 {max_needed} 条）")

    acts_dir = vdir / "acts"
    acts_dir.mkdir(parents=True, exist_ok=True)
    outputs: list[Path] = []
    for act_no in target_acts:
        act_cues = cues[(act_no - 1) * 12 : act_no * 12]
        expected_frames = sum(int(c["frames"]) for c in act_cues)
        expected_samples = expected_frames * SAMPLES_PER_FRAME
        out_wav = acts_dir / f"act{act_no}.wav"
        if not force and out_wav.is_file():
            try:
                with wave.open(str(out_wav), "rb") as wf:
                    if (
                        wf.getnchannels() == 1
                        and wf.getsampwidth() == 2
                        and wf.getframerate() == RATE_HZ
                        and wf.getnframes() == expected_samples
                    ):
                        outputs.append(out_wav)
                        continue
            except wave.Error:
                pass
        chunks = []
        for c in act_cues:
            cue_wav = vdir / c["wav"]
            if not cue_wav.is_file():
                raise FileNotFoundError(f"缺少意群音频：{cue_wav}")
            chunks.append(_cue_to_exact_48k_pcm(cue_wav, int(c["frames"]), ffmpeg=ffmpeg))
        pcm = b"".join(chunks)
        assert len(pcm) == expected_frames * BYTES_PER_FRAME
        tmp_wav = out_wav.with_suffix(".wav.tmp")
        with wave.open(str(tmp_wav), "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(RATE_HZ)
            wf.writeframes(pcm)
        tmp_wav.replace(out_wav)
        outputs.append(out_wav)
    return outputs


def _sanitize_caption_windows(sub_text: str, sub_windows: list, frames: int) -> list[list]:
    """Ensure captions are strictly contiguous [prev<=a<b<=frames], join verbatim to sub_text, and end at frames."""
    if not sub_windows:
        return [[0, frames, sub_text]]
    cleaned: list[list] = []
    for item in sub_windows:
        if len(item) >= 3 and str(item[2]):
            cleaned.append([int(item[0]), int(item[1]), str(item[2])])
    if not cleaned or "".join(c[2] for c in cleaned) != sub_text:
        return [[0, frames, sub_text]]
    # Enforce monotonic bounds and tail_gap == 0
    cursor = 0
    n = len(cleaned)
    for i, c in enumerate(cleaned):
        a = max(cursor, min(c[0], frames - (n - i)))
        b = max(a + 1, min(c[1], frames - (n - 1 - i)))
        if i == n - 1:
            b = frames
        c[0], c[1] = a, b
        cursor = b
    return cleaned


def _pick_focus_beat(words: list[dict], frames: int) -> tuple[int, list[dict]]:
    target = max(1, min(frames - 2, round(frames * 0.45)))
    if not words:
        return target, []
    valid = [w for w in words if isinstance(w.get("frame"), int) and 0 <= w["frame"] < frames]
    if not valid:
        return target, []
    best = min(valid, key=lambda w: abs(w["frame"] - target))
    wf = int(best["frame"])
    return wf, [{"cue": "focus", "word": str(best.get("word", "")), "wordFrame": wf, "kind": "highlight"}]


def _build_act_cuts(lecture_id: str, intake_dir: Path) -> tuple[dict, list[dict]]:
    lec_num = parse_lecture_number(lecture_id)
    brief = json.loads((intake_dir / "brief.json").read_text(encoding="utf-8"))
    narration = json.loads((intake_dir / "narration.json").read_text(encoding="utf-8"))
    vm = json.loads((intake_dir / "voice-manifest.json").read_text(encoding="utf-8"))
    wt = json.loads((intake_dir / "word-timings.json").read_text(encoding="utf-8"))

    vm_cues = vm["cues"]
    wt_cues = wt["cues"]
    if not (len(narration) == len(vm_cues) == len(wt_cues) == 84):
        raise ValueError(f"{lecture_id}: 意群数不一致（nar={len(narration)}, vm={len(vm_cues)}, wt={len(wt_cues)}）")

    base_meta = {
        "title": brief.get("title", lecture_id.upper()),
        "lecture": lec_num,
        "fps": 60,
        "format": "master",
        "demo": False,
        "audioLanguage": brief.get("audio_language", "en"),
        "subtitleLanguage": brief.get("subtitle_language", "zh"),
        "speed_clamp": [0.97, 1.04],
    }

    act_cuts: list[dict] = []
    all_scenes: list[dict] = []
    for act_no in range(1, 8):
        scenes = []
        for local_idx in range(12):
            idx = (act_no - 1) * 12 + local_idx
            nar = narration[idx]
            vc = vm_cues[idx]
            wc = wt_cues[idx]
            cid = nar["id"]
            if vc["id"] != cid or wc["id"] != cid:
                raise ValueError(f"{lecture_id} idx={idx}: ID 不一致 ({cid}, {vc['id']}, {wc['id']})")
            frames = int(vc["frames"])
            if int(wc["frames"]) != frames:
                raise ValueError(f"{lecture_id} {cid}: voice-manifest ({frames}) 与 word-timings ({wc['frames']}) 帧数不一致")
            kind = "question" if nar.get("kind") == "question" else "body"
            is_closing = act_no == 7 and local_idx == 11
            focus_f, beats = _pick_focus_beat(wc.get("words") or [], frames)
            s1 = max(1, min(frames - 2, focus_f + 40 if focus_f + 40 < frames else round(frames * 0.48)))
            s2 = max(s1 + 1, min(frames - 1, round(frames * 0.85)))
            captions = _sanitize_caption_windows(nar["sub"], wc.get("sub_windows") or [], frames)
            scene: dict = {
                "id": cid,
                "kind": kind,
                "title": cid.replace("_", " "),
                "apparatus": "lanes",
                "frames": frames,
                "stableFrames": [s1, s2],
                "cues": {"focus": focus_f, "speechEnd": frames},
                "beats": beats,
                "captions": captions,
            }
            if kind == "question":
                scene["holdFrames"] = 180
            elif is_closing:
                scene["holdFrames"] = 90
            scenes.append(scene)
            all_scenes.append(scene)
        act_cuts.append({
            **base_meta,
            "act": act_no,
            "audioTag": f"{lecture_id}-40m-act{act_no}",
            "scenes": scenes,
        })

    master = {**base_meta, "scenes": all_scenes}
    return master, act_cuts


def _render_placeholder_scenes_ts(act_no: int, scenes: list[dict], lecture_id: str) -> str:
    lec_upper = lecture_id.upper()
    entries = []
    for i, s in enumerate(scenes, 1):
        sid = s["id"]
        tag = f"{lec_upper} · A{act_no}S{i:02d}"
        entries.append(
            f"  {json.dumps(sid)}:(g,b)=>placeholder(g,b,{json.dumps(tag)},{json.dumps('Question ?' if s['kind'] == 'question' else '60 fps')}),"
        )
    body = "\n".join(entries)
    return (
        "import {Clock, Stage} from '../../stage';\n"
        "import {label, lanes} from '../../instruments';\n"
        "import {PALETTE as P} from '../../theme/palette';\n\n"
        "type Draw = (g: Stage, b: Clock) => void;\n"
        "function placeholder(g: Stage, b: Clock, anchor: string, qty: string) {\n"
        "  label(g, anchor, qty);\n"
        "  lanes(g, b, [\n"
        "    ['Input', ['A', 'B', 'C'], P.cyan],\n"
        "    ['State', ['X', 'Y', 'Z'], P.gold],\n"
        "    ['Output', ['P', 'Q', 'R'], P.green],\n"
        "  ], 1);\n"
        "}\n"
        f"const scenes: Record<string, Draw> = {{\n{body}\n}};\n"
        f"export const paintAct{act_no} = (g: Stage, b: Clock) => scenes[b.row.id](g, b);\n"
    )


def _render_check_40m_act_mjs(lecture_id: str) -> str:
    lec_num = parse_lecture_number(lecture_id)
    return f"""// Source checks use the public clock in CI and also compare the signed local take when mounted.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {{spawnSync}} from 'node:child_process';
import {{build}} from 'esbuild';
import {{lintSource}} from './lint-visuals.mjs';

const act=Number(process.argv[2]);
assert.ok(Number.isInteger(act)&&act>=1&&act<=7,'Usage: node scripts/check-40m-act.mjs <1..7>');
lintSource(`src/acts/act${{act}}`);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const cut=read(`src/acts/act${{act}}/cut.json`);
const intake='../../intake/{lecture_id}/';
const slice=all=>all.slice((act-1)*12,act*12);
const nar=slice(read(intake+'narration.json'));
const vm=read(intake+'voice-manifest.json'),words=read(intake+'word-timings.json');
const cues=slice(vm.cues), timed=slice(words.cues);
const ids=rows=>rows.map(s=>s.id);
assert.deepEqual([cut.lecture,cut.act,cut.fps,vm.fps,words.fps,cut.scenes.length],[{lec_num},act,60,60,60,12]);
for (const source of [nar,cues,timed]) assert.deepEqual(ids(cut.scenes),ids(source),'Intake IDs/order differ');
const local='../../local/voice/{lecture_id}/voice-manifest.json';
if(fs.existsSync(local)){{
  const clocks=rows=>rows.map(s=>[s.id,s.frames]);
  assert.deepEqual(clocks(cues),clocks(slice(read(local).cues)),'Local and cloud voice clocks differ');
}}
assert.equal(nar.filter(s=>s.kind==='question').length,1);
for(const [i,row] of cut.scenes.entries()){{
  const {{id,kind,frames,holdFrames,captions,stableFrames}}=row;
  const msg=s=>id+': '+s;
  if(cues[i].kind!==undefined)assert.equal(cues[i].kind,nar[i].kind,msg('narration/voice kind mismatch'));
  assert.equal(kind,nar[i].kind==='question'?'question':'body',msg('incorrect picture kind'));
  assert.ok(Number.isInteger(frames)&&frames>0&&frames===cues[i].frames&&frames===timed[i].frames,msg('manifest frames'));
  const closing=act===7&&i===11;
  if(closing)assert.equal(id,nar[11].id);
  assert.equal(holdFrames,kind==='question'?180:closing?90:undefined,msg('unexpected hold'));
  assert.ok(Array.isArray(stableFrames)&&stableFrames.length>0&&stableFrames.every(f=>Number.isInteger(f)&&f>=0&&f<frames),msg('invalid stableFrames'));
  let prev=0;
  for(const [a,b,text] of captions){{
    assert.ok(Number.isInteger(a)&&Number.isInteger(b)&&prev<=a&&a<b&&b<=frames&&text.trim(),msg('invalid caption interval'));
    prev=b;
  }}
  assert.equal(captions.map(c=>c[2]).join(''),nar[i].sub,msg('caption text differs from the signed narration'));
  assert.equal(prev,frames,msg('tail_gap must be 0'));
  for(const [name,f] of Object.entries(row.cues))
    assert.ok(Number.isInteger(f)&&f>=0&&(name==='speechEnd'?f<=frames:f<frames),msg('cue out of range: '+name));
  for(const beat of row.beats??[]){{
    assert.ok(timed[i].words.some(w=>w.frame===beat.wordFrame&&(!beat.word||beat.word===w.word))&&
      Math.abs(row.cues[beat.cue]-beat.wordFrame)<=9,msg('beat is not bound to a word within 150 ms: '+beat.cue));
  }}
}}
// In-memory bundle: independent processes, no shared runner file or writable dependency cache.
const {{outputFiles}}=await build({{entryPoints:['scripts/check-act-frames.ts'],bundle:true,platform:'node',
  format:'cjs',write:false,logLevel:'silent'}});
const res=spawnSync(process.execPath,['-',String(act)],{{input:outputFiles[0].contents,stdio:['pipe','inherit','inherit']}});
if(res.error)throw res.error;
process.exitCode=res.status??1;
"""


def patch_render_40m_master_mjs(raw: str) -> str:
    """Apply L08-restraint BGM mix (-14.5 LUFS norm, <= -22.0 dB bed, deep vocal-pocket EQ, 900ms sidechain)."""
    patched = raw
    old_line = "`[0:a]aformat=sample_rates=48000:channel_layouts=stereo,asplit=3[x][y][z];`+"
    new_block = (
        "`[0:a]aformat=sample_rates=48000:channel_layouts=stereo${bgmNormGain(file)},asplit=3[x][y][z];`+"
    )
    helper_fn = (
        "const bgmNormGain=file=>{try{const r=execFileSync('ffmpeg',['-hide_banner','-nostdin','-i',file,"
        "'-af','ebur128=framelog=quiet','-f','null','-'],{encoding:'utf8',stdio:['ignore','ignore','pipe']});"
        "const ms=[...r.matchAll(/\\bI:\\s*(-?\\d+(?:\\.\\d+)?)\\s*LUFS/g)];"
        "if(ms.length){const g=Math.max(-12,Math.min(12,-14.5-Number(ms.at(-1)[1])));"
        "if(Math.abs(g)>=0.15)return `,volume=${g>=0?'+':''}${g.toFixed(2)}dB,alimiter=limit=0.95:attack=5:release=50`;}}catch{}return '';};\n"
    )
    if old_line in patched and "bgmNormGain" not in patched:
        patched = patched.replace("const probe=", helper_fn + "const probe=", 1)
        patched = patched.replace(old_line, new_block, 1)
    patched = patched.replace(
        "['highpass=f=55',...plan.eq,`volume=${plan.bed}dB`].join(',')+'[bed];'",
        "['highpass=f=80','equalizer=f=300:t=q:w=1.0:g=-4.0','equalizer=f=1200:t=q:w=1.0:g=-4.0',"
        "'equalizer=f=2800:t=q:w=1.2:g=-3.5','lowpass=f=6500',`volume=${Math.min(plan.bed,-22.0)}dB`].join(',')+'[bed];'",
    )
    patched = patched.replace(
        "sidechaincompress=threshold=0.018:ratio=4.5:attack=45:release=650",
        "sidechaincompress=threshold=0.015:ratio=5.0:attack=35:release=900:makeup=1",
    )
    return patched


def _copy_and_parameterize_template(template_dir: Path, target_dir: Path, lecture_id: str) -> None:
    lec = lecture_id.lower()
    lec_up = lecture_id.upper()
    shared_files = [
        ".gitignore",
        "VISUAL_CONSTITUTION_v2.md",
        "package.json",
        "package-lock.json",
        "tsconfig.json",
        "src/Film.tsx",
        "src/Root.tsx",
        "src/index.ts",
        "src/captions.ts",
        "src/composition-id.mjs",
        "src/draw.ts",
        "src/edits.mjs",
        "src/fonts.mjs",
        "src/hard-cuts.ts",
        "src/instruments.ts",
        "src/plates.ts",
        "src/stage.ts",
        "src/story.ts",
        "src/timeline.ts",
        "src/theme/palette.ts",
        "src/acts/index.ts",
        "src/data/plates.json",
    ]
    for rel in shared_files:
        src = template_dir / rel
        if not src.is_file():
            continue
        dst = target_dir / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)

    for folder in ("license", "public/fonts", "scripts"):
        src_d = template_dir / folder
        if src_d.is_dir():
            shutil.copytree(src_d, target_dir / folder, dirs_exist_ok=True)

    text_targets = [
        target_dir / "package.json",
        target_dir / "src" / "Film.tsx",
        *(target_dir / "scripts").glob("*"),
    ]
    for p in text_targets:
        if not p.is_file():
            continue
        raw = p.read_text(encoding="utf-8")
        patched = raw.replace("l08", lec).replace("L08", lec_up)
        if p.name == "check-40m-all.mjs":
            patched = patched.replace("globalFrames<=50*3600", "globalFrames<=55*3600")
            patched = patched.replace("40–50m", "40–55m")
        if p.name == "render-40m-master.mjs":
            patched = patch_render_40m_master_mjs(patched)
        p.write_text(patched, encoding="utf-8")

    # Replace check-40m-act.mjs with flat-manifest-compatible version
    (target_dir / "scripts" / "check-40m-act.mjs").write_text(
        _render_check_40m_act_mjs(lec), encoding="utf-8"
    )


def scaffold_lecture(
    lecture_id: str,
    *,
    worktree_root: Path = ROOT,
    template_dir: Path = DEFAULT_TEMPLATE,
    root: Path = ROOT,
    force: bool = False,
    rebuild_fonts: bool = True,
    link_node_modules: bool = True,
    ensure_act_wavs: bool = True,
) -> Path:
    lec = lecture_id.strip().lower()
    parse_lecture_number(lec)
    wt = Path(worktree_root).resolve()
    intake_dir = wt / "intake" / lec
    if not (intake_dir / "voice-manifest.json").is_file() or not (intake_dir / "word-timings.json").is_file():
        raise FileNotFoundError(
            f"{intake_dir} 缺少 voice-manifest.json 或 word-timings.json；请先 cherry-pick 该讲在 chore/l09-17-audio-manifests 上的单条提交"
        )
    if not template_dir.is_dir():
        raise FileNotFoundError(f"未找到参考模板目录：{template_dir}")

    target_dir = wt / "lectures" / lec
    if target_dir.exists():
        if not force:
            raise FileExistsError(f"目标工程已存在：{target_dir}（如需覆盖请显式传 --force）")
        shutil.rmtree(target_dir)
    target_dir.mkdir(parents=True, exist_ok=True)

    _copy_and_parameterize_template(template_dir, target_dir, lec)
    shutil.copy2(intake_dir / "sources.md", target_dir / "sources.md")
    (target_dir / "README.md").write_text(
        f"# CS336 {lec.upper()} · 7-Act Parallel Remotion Project\n\n"
        f"Scaffolded via `pipeline/scaffold_40m.py` from `intake/{lec}/`.\n",
        encoding="utf-8",
    )

    master, act_cuts = _build_act_cuts(lec, intake_dir)
    (target_dir / "src" / "data").mkdir(parents=True, exist_ok=True)
    (target_dir / "src" / "data" / "cut.json").write_text(
        json.dumps(master, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    for act_cut in act_cuts:
        act_no = act_cut["act"]
        act_dir = target_dir / "src" / "acts" / f"act{act_no}"
        act_dir.mkdir(parents=True, exist_ok=True)
        (act_dir / "cut.json").write_text(
            json.dumps(act_cut, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )
        (act_dir / "scenes.ts").write_text(
            _render_placeholder_scenes_ts(act_no, act_cut["scenes"], lec), encoding="utf-8"
        )

    # Link worktree shared local/* directories if this is a separate worktree
    if wt != root.resolve():
        wt_local = wt / "local"
        root_local = root / "local"
        if root_local.is_dir() and not wt_local.exists() and not wt_local.is_symlink():
            wt_local.mkdir(parents=True, exist_ok=True)
            for sub in ("voice", "music", "renders", "transcripts", "review-frames", "tmp"):
                src_sub = root_local / sub
                dst_sub = wt_local / sub
                if src_sub.exists() and not dst_sub.exists() and not dst_sub.is_symlink():
                    dst_sub.symlink_to(src_sub)

    if link_node_modules:
        tpl_nm = template_dir / "node_modules"
        dst_nm = target_dir / "node_modules"
        if tpl_nm.is_dir() and not dst_nm.exists() and not dst_nm.is_symlink():
            dst_nm.symlink_to(tpl_nm)

    if rebuild_fonts:
        subprocess.run([sys.executable, "scripts/rebuild-font.py"], cwd=target_dir, check=True)

    if ensure_act_wavs and (root / "local" / "voice" / lec / "voice-manifest.json").is_file():
        build_act_wavs(lec, root=root, force=False)

    return target_dir


def _display_width_units(text: str) -> float:
    """Approximate fullwidth character units (Han/fullwidth=1.0, ASCII=0.55) for single-line 1080p safety."""
    import cloud_align
    return cloud_align.display_width_units(text)


def _safe_split_caption(text: str, max_units: float = 27.5) -> list[str]:
    """Split an overly wide caption cleanly without breaking English words, numbers, '——', or Chinese words."""
    import cloud_align
    return cloud_align.split_zh_clause_safely(text, max_units=max_units)


def _normalize_realigned_captions(sub_text: str, sub_windows: list, frames: int, onset_f: int = 0) -> list[list]:
    """Rebuild strictly contiguous, verbatim, single-line-safe captions preserving speech onset and tail_gap=0."""
    raw = []
    for item in (sub_windows or []):
        if len(item) >= 3 and str(item[2]):
            raw.append([int(item[0]), int(item[1]), str(item[2])])
    if not raw or "".join(c[2] for c in raw) != sub_text:
        raw = [[max(0, min(onset_f, frames - 1)), frames, sub_text]]

    # Split any overly wide captions proportionally within their own heard window
    expanded: list[list] = []
    for a, b, txt in raw:
        parts = _safe_split_caption(txt)
        if len(parts) == 1:
            expanded.append([a, b, txt])
        else:
            span = max(len(parts), b - a)
            weights = [max(1.0, _display_width_units(p)) for p in parts]
            wsum = sum(weights)
            cur = a
            acc = 0.0
            for j, (part, wt) in enumerate(zip(parts, weights)):
                acc += wt
                nxt = b if j == len(parts) - 1 else max(cur + 1, min(b - (len(parts) - 1 - j), a + round(span * acc / wsum)))
                expanded.append([cur, nxt, part])
                cur = nxt

    # Enforce monotonic contiguous bounds, real speech onset, and tail_gap == 0
    n = len(expanded)
    start_floor = max(0, min(onset_f, max(0, frames - n * 12)))
    if expanded[0][0] == 0 and start_floor > 0:
        expanded[0][0] = start_floor
    cursor = expanded[0][0]
    for i, c in enumerate(expanded):
        a = cursor if i > 0 else max(0, min(c[0], frames - n))
        b = frames if i == n - 1 else max(a + 1, min(c[1], frames - (n - 1 - i)))
        c[0], c[1] = a, b
        cursor = b
    assert "".join(c[2] for c in expanded) == sub_text, "Realigned captions diverged from verbatim sub!"
    assert expanded[-1][1] == frames, "tail_gap must be 0!"
    return expanded


def _rebind_word_frame(
    word: str,
    approx_frame: int,
    words: list[dict],
    frames: int,
    *,
    min_frame: int = 0,
    max_frame: int | None = None,
    window_ratio: float = 0.22,
) -> tuple[int, str]:
    """Bind a beat to a real heard word frame within a ±22% local window while preserving monotonic order."""
    hi = frames - 1 if max_frame is None else min(frames - 1, max_frame)
    valid = [w for w in (words or []) if isinstance(w.get("frame"), int) and 0 <= w["frame"] < frames]
    if not valid:
        clamped = max(min_frame, min(hi, approx_frame))
        return clamped, str(word or "")
    pool = [w for w in valid if min_frame <= int(w["frame"]) <= hi]
    if not pool:
        pool = [w for w in valid if int(w["frame"]) >= min_frame] or valid
    win = max(90, int(round(frames * window_ratio)))
    target_w = re.sub(r"[^a-z0-9]+", "", (word or "").lower())
    if target_w:
        exact_local = [
            w for w in pool
            if re.sub(r"[^a-z0-9]+", "", str(w.get("word", "")).lower()) == target_w
            and abs(int(w["frame"]) - approx_frame) <= win
        ]
        if exact_local:
            pick = min(exact_local, key=lambda w: abs(int(w["frame"]) - approx_frame))
            return int(pick["frame"]), str(pick.get("word") or word or "")
    pick = min(pool, key=lambda w: abs(int(w["frame"]) - approx_frame))
    return int(pick["frame"]), str(pick.get("word") or word or "")


def realign_cuts(
    lecture_id: str,
    *,
    worktree_root: Path = ROOT,
    voice_manifest_path: Path,
    word_timings_path: Path,
    acts: list[int] | None = None,
    write_intake: bool = False,
) -> dict:
    """Remap act cut.json frames, cues, beats, and captions to new Vertex TTS + word-timings while keeping 100% of animation code."""
    lec = lecture_id.strip().lower()
    parse_lecture_number(lec)
    wt = Path(worktree_root).resolve()
    lec_dir = wt / "lectures" / lec
    intake_dir = wt / "intake" / lec
    if not lec_dir.is_dir():
        raise FileNotFoundError(f"未找到讲次工程：{lec_dir}")

    narration = json.loads((intake_dir / "narration.json").read_text(encoding="utf-8"))
    nar_by_id = {c["id"]: c for c in narration}
    vm_new = json.loads(Path(voice_manifest_path).read_text(encoding="utf-8"))
    wt_new = json.loads(Path(word_timings_path).read_text(encoding="utf-8"))
    vm_by_id = {c["id"]: c for c in vm_new.get("cues", [])}
    wt_by_id = {c["id"]: c for c in wt_new.get("cues", [])}

    target_acts = list(acts) if acts else list(range(1, 8))
    updated_scenes_by_id: dict[str, dict] = {}
    summary: dict[str, int] = {}

    for act_no in target_acts:
        cut_path = lec_dir / "src" / "acts" / f"act{act_no}" / "cut.json"
        cut = json.loads(cut_path.read_text(encoding="utf-8"))
        act_total = 0
        for row in cut["scenes"]:
            sid = row["id"]
            if sid not in vm_by_id or sid not in wt_by_id:
                raise KeyError(f"新音频清单缺少镜号 {sid}（Act {act_no}）")
            old_frames = max(1, int(row["frames"]))
            new_frames = int(vm_by_id[sid]["frames"])
            scale = new_frames / float(old_frames)
            row["frames"] = new_frames

            # Proportionally remap stableFrames
            old_stable = row.get("stableFrames") or [round(old_frames * 0.48), round(old_frames * 0.85)]
            new_stable = sorted({max(1, min(new_frames - 1, int(round(f * scale)))) for f in old_stable})
            row["stableFrames"] = new_stable

            # Proportionally remap cues (keep speechEnd == new_frames)
            old_cues = row.get("cues") or {}
            new_cues = {}
            for cname, cf in old_cues.items():
                if cname == "speechEnd":
                    new_cues[cname] = new_frames
                else:
                    new_cues[cname] = max(0, min(new_frames - 1, int(round(int(cf) * scale))))

            # Rebind beats monotonically in original chronological order (±22% local exact-word window, else nearest word)
            wt_cue = wt_by_id[sid]
            wt_words = wt_cue.get("words") or []
            old_beats = list(row.get("beats") or [])
            new_beats: list[dict | None] = [None] * len(old_beats)
            beat_cues: set[str] = set()
            prev_bound_f = 0
            for orig_idx, beat in sorted(
                enumerate(old_beats),
                key=lambda pair: (int(pair[1].get("wordFrame", 0)), pair[0]),
            ):
                old_bf = int(beat.get("wordFrame", 0))
                approx = max(prev_bound_f, min(new_frames - 1, int(round(old_bf * scale))))
                bound_f, matched_word = _rebind_word_frame(
                    beat.get("word", ""),
                    approx,
                    wt_words,
                    new_frames,
                    min_frame=prev_bound_f,
                    window_ratio=0.22,
                )
                prev_bound_f = bound_f
                nb = dict(beat)
                nb["word"] = matched_word
                nb["wordFrame"] = bound_f
                cue_name = nb.get("cue")
                if cue_name and cue_name in new_cues and cue_name != "speechEnd":
                    new_cues[cue_name] = bound_f
                    beat_cues.add(cue_name)
                new_beats[orig_idx] = nb

            # Enforce original chronological monotonicity across all non-speechEnd cues without breaking beat bindings
            ordered_cues = sorted(
                [(int(cf), cname) for cname, cf in old_cues.items() if cname != "speechEnd"],
                key=lambda item: (item[0], item[1]),
            )
            floor_f = 0
            for idx_c, (_, cname) in enumerate(ordered_cues):
                if cname in beat_cues:
                    floor_f = max(floor_f, int(new_cues[cname]))
                    continue
                # Find nearest upcoming beat-anchored cue ceiling if any
                ceil_f = new_frames - 1
                for _, next_name in ordered_cues[idx_c + 1 :]:
                    if next_name in beat_cues:
                        ceil_f = min(ceil_f, int(new_cues[next_name]))
                        break
                val = int(new_cues[cname])
                val = max(floor_f, min(ceil_f, val)) if floor_f <= ceil_f else floor_f
                new_cues[cname] = val
                floor_f = val

            row["cues"] = new_cues
            if "beats" in row:
                row["beats"] = [b for b in new_beats if b is not None]

            # Rebuild verbatim single-line captions from heard Vertex sub_windows
            sub_text = nar_by_id[sid]["sub"]
            onset_f = int(wt_cue.get("speech_start_frame", 0) or 0)
            row["captions"] = _normalize_realigned_captions(sub_text, wt_cue.get("sub_windows") or [], new_frames, onset_f=onset_f)
            updated_scenes_by_id[sid] = row
            act_total += new_frames + int(row.get("holdFrames") or 0)

        cut_path.write_text(json.dumps(cut, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        summary[f"act{act_no}_frames"] = act_total

    # Sync master src/data/cut.json for updated scenes
    master_path = lec_dir / "src" / "data" / "cut.json"
    if master_path.is_file():
        master = json.loads(master_path.read_text(encoding="utf-8"))
        master["scenes"] = [updated_scenes_by_id.get(s["id"], s) for s in master["scenes"]]
        master_path.write_text(json.dumps(master, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # Optionally update worktree intake/<id>/{voice-manifest,word-timings}.json (supporting partial-act pilot merges!)
    if write_intake:
        intake_vm_p = intake_dir / "voice-manifest.json"
        if intake_vm_p.is_file() and len(vm_new.get("cues", [])) < 84:
            merged_vm = json.loads(intake_vm_p.read_text(encoding="utf-8"))
            merged_vm["cues"] = [vm_by_id.get(c["id"], c) for c in merged_vm["cues"]]
            merged_vm["total_frames"] = sum(int(c["frames"]) for c in merged_vm["cues"])
            merged_vm["total_seconds"] = round(sum(float(c["seconds"]) for c in merged_vm["cues"]), 4)
            merged_vm["model"] = vm_new.get("model", merged_vm.get("model"))
        else:
            merged_vm = vm_new
        intake_vm_p.write_text(json.dumps(merged_vm, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

        intake_wt_p = intake_dir / "word-timings.json"
        if intake_wt_p.is_file() and len(wt_new.get("cues", [])) < 84:
            merged_wt = json.loads(intake_wt_p.read_text(encoding="utf-8"))
            merged_wt["cues"] = [wt_by_id.get(c["id"], c) for c in merged_wt["cues"]]
            merged_wt["total_frames"] = sum(int(c["frames"]) for c in merged_wt["cues"])
            merged_wt["aligner"] = wt_new.get("aligner", merged_wt.get("aligner"))
        else:
            merged_wt = wt_new
        intake_wt_p.write_text(json.dumps(merged_wt, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")

    return summary


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="cmd", required=True)

    sp_wav = sub.add_parser("build-act-wavs", help="为指定讲次生成帧级精确 48kHz acts/act1..7.wav")
    sp_wav.add_argument("lectures", nargs="+", help="讲次 ID 列表（如 l09 l10 ... l17）")
    sp_wav.add_argument("--voice-dir", type=Path, default=None, help="可选：覆盖语音目录（仅单讲时生效，如隔离样片目录）")
    sp_wav.add_argument("--acts", type=int, nargs="+", default=None, help="可选：仅构建指定分幕（如 --acts 1）")
    sp_wav.add_argument("--force", action="store_true", help="强制重建已存在的 act*.wav")
    sp_wav.add_argument("--workers", type=int, default=4, help="并发处理讲次数（默认 4）")

    sp_scaf = sub.add_parser("scaffold", help="在指定 worktree 中一键生成 7 幕零冲突 Remotion 脚手架")
    sp_scaf.add_argument("lecture", help="讲次 ID（如 l09..l17）")
    sp_scaf.add_argument("--worktree", type=Path, default=ROOT, help="目标 worktree 根目录（如 local/worktrees/feat__l09-40m-scaffold）")
    sp_scaf.add_argument("--template", type=Path, default=DEFAULT_TEMPLATE, help="参考模板工程目录（默认 L08 脚手架）")
    sp_scaf.add_argument("--force", action="store_true", help="覆盖已存在的目标目录")
    sp_scaf.add_argument("--no-rebuild-fonts", action="store_true", help="跳过字体子集重建")
    sp_scaf.add_argument("--no-link-node-modules", action="store_true", help="跳过 node_modules 软链")
    sp_scaf.add_argument("--no-act-wavs", action="store_true", help="跳过检查/构建 acts/act1..7.wav")

    sp_re = sub.add_parser("realign", help="零改动动画源码，按新 voice-manifest 与 Vertex word-timings 重映 cut.json")
    sp_re.add_argument("lecture", help="讲次 ID（如 l09..l17）")
    sp_re.add_argument("--worktree", type=Path, default=ROOT, help="目标 worktree 根目录")
    sp_re.add_argument("--voice-manifest", type=Path, required=True, help="新 voice-manifest.json 路径")
    sp_re.add_argument("--word-timings", type=Path, required=True, help="新 Vertex word-timings.json 路径")
    sp_re.add_argument("--acts", type=int, nargs="+", default=None, help="可选：仅重映指定分幕（默认 1..7）")
    sp_re.add_argument("--write-intake", action="store_true", help="同步将新清单写入该 worktree 的 intake/<id>/")

    a = p.parse_args(argv)
    if a.cmd == "build-act-wavs":
        with ThreadPoolExecutor(max_workers=max(1, min(a.workers, len(a.lectures)))) as pool:
            futs = [
                (lec, pool.submit(build_act_wavs, lec, voice_dir=a.voice_dir, acts=a.acts, force=a.force))
                for lec in a.lectures
            ]
            for lec, fut in futs:
                wavs = fut.result()
                print(f"[act-wavs] {lec}: {len(wavs)} acts ready -> {wavs[0].parent}")
        return 0

    if a.cmd == "scaffold":
        out_dir = scaffold_lecture(
            a.lecture,
            worktree_root=a.worktree,
            template_dir=a.template,
            force=a.force,
            rebuild_fonts=not a.no_rebuild_fonts,
            link_node_modules=not a.no_link_node_modules,
            ensure_act_wavs=not a.no_act_wavs,
        )
        print(f"[scaffold] {a.lecture} ready -> {out_dir}")
        return 0

    if a.cmd == "realign":
        res = realign_cuts(
            a.lecture,
            worktree_root=a.worktree,
            voice_manifest_path=a.voice_manifest,
            word_timings_path=a.word_timings,
            acts=a.acts,
            write_intake=a.write_intake,
        )
        print(f"[realign] {a.lecture}: {json.dumps(res, ensure_ascii=False)}")
        return 0
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
