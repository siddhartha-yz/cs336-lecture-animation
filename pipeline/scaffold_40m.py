#!/usr/bin/env python3
"""Build sample-exact 48kHz Act WAVs and zero-conflict multi-Act Remotion scaffolds for any course slug."""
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

import lecture as lecture_mod

ROOT = Path(__file__).resolve().parents[1]
RATE_HZ = 48000
FPS = 60
SAMPLES_PER_FRAME = RATE_HZ // FPS  # 800 samples/frame @ 48kHz
BYTES_PER_FRAME = SAMPLES_PER_FRAME * 2  # 1600 bytes/frame (16-bit mono PCM)
MULTI_ACT_STARTER = ROOT / "production" / "cs336-lecture-animation" / "assets" / "multi-act-starter"
TRUE3B1B_TEMPLATE_DIR = ROOT / "pipeline" / "templates" / "true3b1b"
TRUE3B1B_SRC_FILES = (
    "paper-texture.ts",
    "draw.ts",
    "stage.ts",
    "tex.ts",
    "hard-cuts.ts",
    "kit.ts",
    "cinema3d.ts",
)
DEFAULT_TEMPLATE = MULTI_ACT_STARTER

SEALED_HALF_LECTURE_RE = re.compile(r"^l\d+-(?:upper|lower)$")


def _main_repo_root() -> Path:
    try:
        common = subprocess.check_output(
            ["git", "-C", str(ROOT), "rev-parse", "--git-common-dir"],
            text=True,
            stderr=subprocess.DEVNULL,
        ).strip()
        if common:
            p = Path(common)
            resolved = p if p.is_absolute() else (ROOT / p).resolve()
            if resolved.name == ".git":
                return resolved.parent
    except Exception:
        pass
    return ROOT


def resolve_default_template(root: Path = ROOT) -> Path:
    main_root = _main_repo_root()
    for cand in (
        root / "production" / "cs336-lecture-animation" / "assets" / "multi-act-starter",
        MULTI_ACT_STARTER,
        main_root / "production" / "cs336-lecture-animation" / "assets" / "multi-act-starter",
        root / "local" / "worktrees" / "feat__l08-40m-scaffold" / "lectures" / "l08",
        root / "lectures" / "l08",
        ROOT / "local" / "worktrees" / "feat__l08-40m-scaffold" / "lectures" / "l08",
        main_root / "local" / "worktrees" / "feat__l08-40m-scaffold" / "lectures" / "l08",
        main_root / "lectures" / "l08",
    ):
        if cand.is_dir():
            return cand
    return DEFAULT_TEMPLATE


def parse_lecture_number(lecture_id: str) -> int:
    slug = (lecture_id or "").strip().lower()
    if SEALED_HALF_LECTURE_RE.fullmatch(slug):
        raise ValueError(f"历史封存半讲（upper/lower）不支持多幕脚手架操作，收到：{lecture_id!r}")
    _, k = lecture_mod.parse_slug(slug)
    return k


def resolve_act_scene_counts(brief: dict | None, total_cues: int) -> list[int]:
    """Resolve per-act scene counts [n_1, ..., n_K] summing to total_cues (defaults to 7x12=84 or even split)."""
    b = brief or {}
    if total_cues < 1:
        raise ValueError(f"意群总数必须 >= 1，当前：{total_cues}")
    explicit_list = b.get("act_scene_counts")
    if explicit_list is not None:
        if not isinstance(explicit_list, list) or not explicit_list or any(isinstance(x, bool) or int(x) < 1 for x in explicit_list):
            raise ValueError(f"brief.act_scene_counts 必须为正整数列表，当前：{explicit_list!r}")
        counts = [int(x) for x in explicit_list]
        if b.get("acts") is not None and len(counts) != int(b["acts"]):
            raise ValueError(f"act_scene_counts 长度 ({len(counts)}) 与 brief.acts ({b['acts']}) 不一致")
        if sum(counts) != total_cues:
            raise ValueError(f"act_scene_counts 总和 ({sum(counts)}) 与意群总数 ({total_cues}) 不一致")
        return counts

    acts = int(b.get("acts") or 7)
    if acts < 1:
        raise ValueError(f"acts 必须 >= 1，当前：{acts}")
    spa = b.get("scenes_per_act")
    if spa is not None:
        spa_int = int(spa)
        if spa_int < 1 or acts * spa_int != total_cues:
            raise ValueError(f"acts × scenes_per_act ({acts}×{spa_int}={acts * spa_int}) 与意群总数 ({total_cues}) 不一致")
        return [spa_int] * acts

    if total_cues % acts == 0:
        return [total_cues // acts] * acts
    raise ValueError(
        f"意群总数 ({total_cues}) 无法被 acts ({acts}) 整除；请在 brief.json 配置 act_scene_counts 或调整 acts / scenes_per_act"
    )


def act_slice_bounds(act_counts: list[int], act_no: int) -> tuple[int, int]:
    if act_no < 1 or act_no > len(act_counts):
        raise ValueError(f"act_no={act_no} 超出分幕范围 1..{len(act_counts)}")
    start = sum(act_counts[: act_no - 1])
    return start, start + act_counts[act_no - 1]


def _load_intake_brief_if_any(lecture_id: str, root: Path = ROOT, intake_dir: Path | None = None) -> dict:
    idir = Path(intake_dir) if intake_dir is not None else (root / "intake" / lecture_id)
    bp = idir / "brief.json"
    if bp.is_file():
        return json.loads(bp.read_text(encoding="utf-8"))
    return {}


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
    intake_dir: Path | None = None,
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
    brief = _load_intake_brief_if_any(lec, root=root, intake_dir=intake_dir)
    if brief:
        act_counts = resolve_act_scene_counts(brief, len(cues))
    elif len(cues) >= 12 and len(cues) % 12 == 0:
        act_counts = [12] * (len(cues) // 12)
    else:
        act_counts = resolve_act_scene_counts({}, len(cues))

    total_acts = len(act_counts)
    target_acts = list(acts) if acts else list(range(1, total_acts + 1))
    if max(target_acts) > total_acts or min(target_acts) < 1:
        raise ValueError(f"{manifest_path} 共分 {total_acts} 幕（{len(cues)} 镜），请求的 acts={target_acts} 超出范围")

    acts_dir = vdir / "acts"
    acts_dir.mkdir(parents=True, exist_ok=True)
    outputs: list[Path] = []
    for act_no in target_acts:
        s0, s1 = act_slice_bounds(act_counts, act_no)
        act_cues = cues[s0:s1]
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


def _build_act_cuts(lecture_id: str, intake_dir: Path) -> tuple[dict, list[dict], list[int]]:
    inferred_num = parse_lecture_number(lecture_id)
    brief = json.loads((intake_dir / "brief.json").read_text(encoding="utf-8"))
    lec_num = int(brief.get("lecture") or inferred_num)
    fmt = str(brief.get("format") or "master")
    narration = json.loads((intake_dir / "narration.json").read_text(encoding="utf-8"))
    vm = json.loads((intake_dir / "voice-manifest.json").read_text(encoding="utf-8"))
    wt = json.loads((intake_dir / "word-timings.json").read_text(encoding="utf-8"))

    vm_cues = vm["cues"]
    wt_cues = wt["cues"]
    if not (len(narration) == len(vm_cues) == len(wt_cues) and len(narration) > 0):
        raise ValueError(f"{lecture_id}: 意群数不一致或为空（nar={len(narration)}, vm={len(vm_cues)}, wt={len(wt_cues)}）")

    act_counts = resolve_act_scene_counts(brief, len(narration))
    total_acts = len(act_counts)

    base_meta = {
        "title": brief.get("title", lecture_id.upper()),
        "lecture": lec_num,
        "fps": 60,
        "format": fmt,
        "demo": False,
        "audioLanguage": brief.get("audio_language", "en"),
        "subtitleLanguage": brief.get("subtitle_language", "zh"),
        "speed_clamp": [0.97, 1.04],
    }

    act_cuts: list[dict] = []
    all_scenes: list[dict] = []
    for act_no in range(1, total_acts + 1):
        s0, s1_bound = act_slice_bounds(act_counts, act_no)
        act_len = s1_bound - s0
        scenes = []
        for local_idx in range(act_len):
            idx = s0 + local_idx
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
            is_closing = act_no == total_acts and local_idx == act_len - 1
            focus_f, beats = _pick_focus_beat(wc.get("words") or [], frames)
            st1 = max(1, min(frames - 2, focus_f + 40 if focus_f + 40 < frames else round(frames * 0.48)))
            st2 = max(st1 + 1, min(frames - 1, round(frames * 0.85)))
            sub_raw = str(nar.get("sub") or "")
            is_ext_sub = (str(brief.get("subtitle_mode") or "").strip().lower() == "external") or not sub_raw.strip()
            captions = [] if is_ext_sub else _sanitize_caption_windows(sub_raw, wc.get("sub_windows") or [], frames)
            scene: dict = {
                "id": cid,
                "kind": kind,
                "title": cid.replace("_", " "),
                "apparatus": "lanes",
                "frames": frames,
                "stableFrames": [st1, st2],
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
    return master, act_cuts, act_counts


def _render_acts_index_ts(total_acts: int) -> str:
    cut_imports = "\n".join(f"import c{k} from './act{k}/cut.json';" for k in range(1, total_acts + 1))
    painter_imports = "\n".join(f"import {{paintAct{k}}} from './act{k}/scenes';" for k in range(1, total_acts + 1))
    cuts_arr = ",".join(f"c{k}" for k in range(1, total_acts + 1))
    painters_obj = ", ".join(f"{k}: paintAct{k}" for k in range(1, total_acts + 1))
    return (
        f"// The {total_acts} act slots are fixed. Each worker owns only actK/cut.json and actK/scenes.ts.\n"
        "import type {Cut, Shot} from '../timeline';\n"
        "import type {Clock, Pose, Stage} from '../stage';\n"
        f"{cut_imports}\n"
        f"{painter_imports}\n\n"
        "export type ActPainter = (g: Stage, b: Clock, row: Shot, table: Record<string, Shot>) => Pose[] | null | void;\n"
        f"export const actCuts = [{cuts_arr}] as unknown as Cut[];\n"
        f"export const actPainters: Record<number, ActPainter> = {{\n  {painters_obj},\n}};\n"
        "export const actRows = actCuts.map(c => Object.fromEntries(c.scenes.map(s => [s.id, s])));\n"
        "export const actForShot: Record<string, number> = Object.fromEntries(\n"
        "  actCuts.flatMap((c, i) => c.scenes.map(s => [s.id, i + 1])),\n"
        ");\n"
    )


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


def _render_check_40m_act_mjs(
    lecture_id: str,
    *,
    lec_num: int | None = None,
    act_counts: list[int] | None = None,
) -> str:
    resolved_num = parse_lecture_number(lecture_id) if lec_num is None else int(lec_num)
    counts = list(act_counts) if act_counts is not None else [12] * 7
    total_acts = len(counts)
    counts_json = json.dumps(counts)
    return f"""// Source checks use the public clock in CI and also compare the signed local take when mounted.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {{spawnSync}} from 'node:child_process';
import {{build}} from 'esbuild';
import {{lintSource}} from './lint-visuals.mjs';

const ACT_COUNTS={counts_json};
const TOTAL_ACTS=ACT_COUNTS.length;
const act=Number(process.argv[2]);
assert.ok(Number.isInteger(act)&&act>=1&&act<=TOTAL_ACTS,`Usage: node scripts/check-40m-act.mjs <1..${{TOTAL_ACTS}}>`);
lintSource(`src/acts/act${{act}}`);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const cut=read(`src/acts/act${{act}}/cut.json`);
const intake='../../intake/{lecture_id}/';
const actStart=ACT_COUNTS.slice(0,act-1).reduce((a,b)=>a+b,0);
const actLen=ACT_COUNTS[act-1];
const slice=all=>all.slice(actStart,actStart+actLen);
const nar=slice(read(intake+'narration.json'));
const vm=read(intake+'voice-manifest.json'),words=read(intake+'word-timings.json');
const cues=slice(vm.cues), timed=slice(words.cues);
const ids=rows=>rows.map(s=>s.id);
assert.deepEqual([cut.lecture,cut.act,cut.fps,vm.fps,words.fps,cut.scenes.length],[{resolved_num},act,60,60,60,actLen]);
for (const source of [nar,cues,timed]) assert.deepEqual(ids(cut.scenes),ids(source),'Intake IDs/order differ');
const local='../../local/voice/{lecture_id}/voice-manifest.json';
if(fs.existsSync(local)){{
  const clocks=rows=>rows.map(s=>[s.id,s.frames]);
  assert.deepEqual(clocks(cues),clocks(slice(read(local).cues)),'Local and cloud voice clocks differ');
}}
assert.equal(cut.scenes.filter(s=>s.kind==='question').length,nar.filter(s=>s.kind==='question').length,'Question scene count mismatch');
for(const [i,row] of cut.scenes.entries()){{
  const {{id,kind,frames,holdFrames,captions,stableFrames}}=row;
  const msg=s=>id+': '+s;
  if(cues[i].kind!==undefined)assert.equal(cues[i].kind,nar[i].kind,msg('narration/voice kind mismatch'));
  assert.equal(kind,nar[i].kind==='question'?'question':'body',msg('incorrect picture kind'));
  assert.ok(Number.isInteger(frames)&&frames>0&&frames===cues[i].frames&&frames===timed[i].frames,msg('manifest frames'));
  const closing=act==={total_acts}&&i===actLen-1;
  if(closing)assert.equal(id,nar[actLen-1].id);
  assert.equal(holdFrames,kind==='question'?180:closing?90:undefined,msg('unexpected hold'));
  assert.ok(Array.isArray(stableFrames)&&stableFrames.length>0&&stableFrames.every(f=>Number.isInteger(f)&&f>=0&&f<frames),msg('invalid stableFrames'));
  const expectedSub=String(nar[i].sub??'');
  const allowEmptyCaps=(captions.length===0)&&(!expectedSub.trim());
  if(!allowEmptyCaps){{
    let prev=0;
    for(const [a,b,text] of captions){{
      assert.ok(Number.isInteger(a)&&Number.isInteger(b)&&prev<=a&&a<b&&b<=frames&&text.trim(),msg('invalid caption interval'));
      prev=b;
    }}
    assert.equal(captions.map(c=>c[2]).join(''),expectedSub,msg('caption text differs from the signed narration'));
    assert.equal(prev,frames,msg('tail_gap must be 0'));
  }}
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


def _render_check_40m_all_mjs(lecture_id: str, total_acts: int) -> str:
    return f"""// Verify all {total_acts} Acts in parallel plus cross-act total clock & paper spacing (>= 5 min).
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {{spawn}} from 'node:child_process';
import {{pictureFrames}} from '../src/edits.mjs';

const TOTAL_ACTS={total_acts};
function runActCheck(actNo){{
  return new Promise((resolve,reject)=>{{
    const p=spawn(process.execPath,['scripts/check-40m-act.mjs',String(actNo)],{{stdio:['ignore','pipe','pipe']}});
    let out='',err='';
    p.stdout.on('data',d=>{{out+=d.toString();}});
    p.stderr.on('data',d=>{{err+=d.toString();}});
    p.on('error',reject);
    p.on('close',code=>resolve({{actNo,code:code??1,out,err}}));
  }});
}}

const results=await Promise.all(Array.from({{length:TOTAL_ACTS}},(_,i)=>runActCheck(i+1)));
for(const r of results){{
  if(r.out)process.stdout.write(r.out);
  if(r.err)process.stderr.write(r.err);
}}
const failed=results.find(r=>r.code!==0);
if(failed)process.exit(failed.code);

const master=JSON.parse(fs.readFileSync('src/data/cut.json','utf8'));
assert.equal(master.fps,60);
const clock=({{id,kind,frames,holdFrames}})=>({{id,kind,frames,holdFrames}});
let globalFrames=0,lastPaperFrame=-Infinity,totalScenes=0;
for(let actNo=1;actNo<=TOTAL_ACTS;actNo++){{
  const cut=JSON.parse(fs.readFileSync(path.join('src','acts',`act${{actNo}}`,'cut.json'),'utf8'));
  for(const row of cut.scenes){{
    assert.deepEqual(clock(master.scenes[totalScenes]),clock(row),`${{row.id}}: master index differs from Act ${{actNo}}`);
    if(row.paper){{
      assert.ok(globalFrames-lastPaperFrame>=300*cut.fps,
        `${{row.id}} (Act ${{actNo}}): paper plates must be spaced at least 5 minutes apart`);
      lastPaperFrame=globalFrames;
    }}
    globalFrames+=pictureFrames(row);
    totalScenes++;
  }}
}}
assert.equal(master.scenes.length,totalScenes,'Master index scene count differs from the act cuts');
const minutes=globalFrames/(60*master.fps);
const briefPath='../../intake/{lecture_id}/brief.json';
if(fs.existsSync(briefPath)){{
  const brief=JSON.parse(fs.readFileSync(briefPath,'utf8'));
  if(Array.isArray(brief.duration_minutes)&&brief.duration_minutes.length===2){{
    const [lo,hi]=brief.duration_minutes;
    assert.ok(minutes>=lo*0.9&&minutes<=hi*1.15,
      `Master duration ${{minutes.toFixed(2)}}m out of configured range [${{lo}}, ${{hi}}]m`);
  }}else if(brief.format==='master'&&TOTAL_ACTS===7&&totalScenes===84&&globalFrames>=35*3600){{
    assert.ok(globalFrames>=38*3600&&globalFrames<=55*3600,
      `7-Act master duration out of 38–55m range: ${{minutes.toFixed(2)}}m`);
  }}
}}
assert.ok(globalFrames>0,'Total duration must be positive');
console.log(`All ${{TOTAL_ACTS}} Acts verified: ${{totalScenes}} scenes, ${{globalFrames}} frames (${{minutes.toFixed(2)}} min @ 60fps).`);
"""


def _render_sync_master_mjs(total_acts: int, total_scenes: int) -> str:
    return f"""// Final assembly only. During act development the master is a clock index, not an edit lock.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const file='src/data/cut.json';
const master=JSON.parse(fs.readFileSync(file,'utf8'));
const scenes=Array.from({{length:{total_acts}}},(_,i)=>
  JSON.parse(fs.readFileSync(`src/acts/act${{i+1}}/cut.json`,'utf8')).scenes).flat();
assert.equal(scenes.length,{total_scenes});
if(process.argv.includes('--write')) {{
  fs.writeFileSync(file,JSON.stringify({{...master,scenes}},null,2)+'\\n');
  console.log('Updated '+file+' from all {total_acts} act cuts.');
}} else {{
  assert.deepEqual(master.scenes,scenes,'Final assembly requires synchronized cuts: run npm run sync:master');
}}
"""


def _render_score_plan_mjs() -> str:
    return """import path from 'node:path';
import assert from 'node:assert/strict';
export const crossfade=4;

function resolveActGroups(tracks, totalActs, customMap){
  if(customMap){
    if(Array.isArray(customMap)){
      if(customMap.length>0&&Array.isArray(customMap[0])){
        return tracks.slice(0,customMap.length).map((t,i)=>({...t,acts:customMap[i]}));
      }
      if(customMap.length===totalActs&&customMap.every(Number.isInteger)){
        const grouped=[];
        for(let a=1;a<=totalActs;a++){
          const ti=customMap[a-1];
          assert.ok(ti>=0&&ti<tracks.length,`act_bgm_map track index out of range: ${ti}`);
          if(grouped.length&&grouped.at(-1).ti===ti)grouped.at(-1).acts.push(a);
          else grouped.push({ti,acts:[a]});
        }
        return grouped.map(g=>({...tracks[g.ti],acts:g.acts}));
      }
    }else if(typeof customMap==='object'){
      const grouped=[];
      for(let a=1;a<=totalActs;a++){
        const ref=customMap[String(a)]??customMap[`act${a}`];
        const ti=typeof ref==='number'?ref:tracks.findIndex(t=>t.role===ref||path.basename(t.file??'')===path.basename(String(ref??'')));
        assert.ok(ti>=0&&ti<tracks.length,`act_bgm_map could not resolve Act ${a}: ${ref}`);
        if(grouped.length&&grouped.at(-1).ti===ti)grouped.at(-1).acts.push(a);
        else grouped.push({ti,acts:[a]});
      }
      return grouped.map(g=>({...tracks[g.ti],acts:g.acts}));
    }
  }
  const expected=Array.from({length:totalActs},(_,i)=>i+1);
  const declared=tracks.flatMap(t=>Array.isArray(t.acts)?t.acts:[]);
  if(declared.length===totalActs&&declared.every((v,i)=>v===expected[i])){
    return tracks;
  }
  const m=Math.min(tracks.length,totalActs);
  assert.ok(m>=1,'music.json has no tracks');
  const assigned=[];
  for(let i=0;i<m;i++){
    const a0=Math.floor(i*totalActs/m)+1;
    const a1=Math.floor((i+1)*totalActs/m);
    const slice=[];
    for(let a=a0;a<=a1;a++)slice.push(a);
    if(slice.length)assigned.push({...tracks[i],acts:slice});
  }
  return assigned;
}

export function scorePlan(music, actFrames, musicDir, fps=60, customActBgmMap=null){
  if(!music||music.mode==='none'){
    return {mode:'none',bed:-22,eq:[],duck:false,output:null,tracks:[]};
  }
  assert.equal(music.mode,'lyria');
  assert.ok(Array.isArray(music.tracks)&&music.tracks.length>=1,'Expected at least one Lyria movement');
  const mapped=resolveActGroups(music.tracks,actFrames.length,customActBgmMap??music.act_bgm_map??null);
  const expected=Array.from({length:actFrames.length},(_,i)=>i+1);
  assert.deepEqual(mapped.flatMap(t=>t.acts),expected,'Movements must cover all acts in order');
  const {bed_db:bed,voice_eq_cuts:cuts=[],sidechain_duck:duck,master}=music.mix;
  assert.ok(Number.isFinite(bed)&&typeof duck==='boolean');
  const eq=cuts.map(s=>{
    const m=/^(\\d+(?:\\.\\d+)?)Hz\\s+(-?\\d+(?:\\.\\d+)?)dB$/.exec(s);
    assert.ok(m,'Invalid voice EQ: '+s);
    return `equalizer=f=${m[1]}:t=q:w=${Number(m[1])<1000?1.2:1.4}:g=${m[2]}`;
  });
  const n=mapped.length;
  return {mode:'lyria',bed,eq,duck,output:path.basename(master),tracks:mapped.map((track,i)=>({
    file:musicDir?path.resolve(musicDir,path.basename(track.file)):path.resolve('../..',track.file),
    seconds:track.acts.reduce((s,k)=>s+actFrames[k-1],0)/fps+(n===1?0:(i===0||i===n-1?crossfade/2:crossfade)),
  }))};
}
"""


def _render_master_mjs(lecture_id: str, total_acts: int) -> str:
    return f"""// Join the {total_acts} host-rendered act pictures and mux sample-exact dialogue + L08-restraint BGM.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {{execFileSync}} from 'node:child_process';
import {{editFrames}} from '../src/edits.mjs';
import {{applyBackgroundPriority,verifyVideoMp4}} from './render-native-canvas.mjs';
import {{pcmInput,writeVoicePcm}} from './voice-clock.mjs';
import {{crossfade,scorePlan}} from './score-plan.mjs';

applyBackgroundPriority();
const TOTAL_ACTS={total_acts};
const args=process.argv.slice(2),[outputDir,musicDir,voiceDir]=args.filter(a=>!a.startsWith('--'));
const renders=path.resolve(outputDir??'../../local/renders/{lecture_id}'),voice=path.resolve(voiceDir??'../../local/voice/{lecture_id}/acts');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const briefPath='../../intake/{lecture_id}/brief.json';
const brief=fs.existsSync(briefPath)?read(briefPath):{{}};
const cuts=Array.from({{length:TOTAL_ACTS}},(_,i)=>read(`src/acts/act${{i+1}}/cut.json`));
const frames=cuts.map(editFrames),total=frames.reduce((a,b)=>a+b),fps=cuts[0].fps;
const length=(total/fps).toFixed(6);
const plan=scorePlan(read('../../intake/{lecture_id}/music.json'),frames,musicDir,fps,brief.act_bgm_map??null);
const dry=path.join(renders,'{lecture_id}-40m-full.mp4');
const scored=plan.output?path.join(renders,plan.output):path.join(renders,'{lecture_id}-40m-full-bgm.mp4');
const run=(bin,argv)=>execFileSync(bin,argv,{{stdio:'inherit'}});
const ff=(...argv)=>run('ffmpeg',['-v','error','-nostdin','-y',...argv]);
const bgmNormGain=file=>{{try{{const r=execFileSync('ffmpeg',['-hide_banner','-nostdin','-i',file,'-af','ebur128=framelog=quiet','-f','null','-'],{{encoding:'utf8',stdio:['ignore','ignore','pipe']}});const ms=[...r.matchAll(/\\bI:\\s*(-?\\d+(?:\\.\\d+)?)\\s*LUFS/g)];if(ms.length){{const g=Math.max(-12,Math.min(12,-14.5-Number(ms.at(-1)[1])));if(Math.abs(g)>=0.15)return `,volume=${{g>=0?'+':''}}${{g.toFixed(2)}}dB,alimiter=limit=0.95:attack=5:release=50`;}}}}catch{{}}return '';}};
const probe=file=>JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file],{{encoding:'utf8'}}));
if(!args.includes('--skip-check')&&process.env.CS336_SKIP_CHECK!=='1')run(process.execPath,['scripts/check-40m-all.mjs']);
run(process.execPath,['scripts/sync-master.mjs']);
const acts=cuts.map(c=>path.join(renders,`{lecture_id}-40m-act${{c.act}}.mp4`));
acts.forEach((f,i)=>assert.ok(verifyVideoMp4(f,frames[i],fps),`Missing or mistimed Act ${{i+1}}: ${{f}}`));
for(const {{file}} of plan.tracks)assert.ok(fs.existsSync(file),'Missing Lyria movement: '+file);

fs.mkdirSync(renders,{{recursive:true}});
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'{lecture_id}-master-'));
const stage=fs.mkdtempSync(path.join(renders,'.{lecture_id}-master-'));
try{{
  const video=path.join(tmp,'picture.mp4'),dialogue=path.join(tmp,'dialogue.pcm'),list=path.join(tmp,'acts.ffconcat');
  const entries=acts.map((file,i)=>{{
    const name=`act${{i+1}}.mp4`;
    ff('-i',file,'-map','0:v:0','-c:v','copy','-video_track_timescale','90000',path.join(tmp,name));
    return `file '${{name}}'\\nduration ${{(frames[i]/fps).toFixed(6)}}`;
  }});
  fs.writeFileSync(list,'ffconcat version 1.0\\n'+entries.join('\\n')+'\\n');
  ff('-f','concat','-safe','0','-i',list,'-c:v','copy','-video_track_timescale','90000',video);
  writeVoicePcm(dialogue,cuts,voice,tmp);
  const inputs=['-i',video,...pcmInput,'-i',dialogue];
  const encode=['-c:v','copy','-c:a','aac','-ar','48000','-metadata:s:a:0','language=eng','-movflags','+faststart'];
  const dryTmp=path.join(stage,path.basename(dry));
  ff(...inputs,'-map','0:v:0','-map','1:a:0',...encode,'-b:a','192k',dryTmp);
  const verifyOut=(file,channels)=>{{
    const {{streams}}=probe(file),v=streams.find(s=>s.codec_type==='video'),a=streams.find(s=>s.codec_type==='audio');
    assert.ok(verifyVideoMp4(file,total,fps)&&Number(v.start_time)===0,'Picture clock: '+file);
    assert.ok(a.codec_name==='aac'&&a.channels===channels&&Number(a.sample_rate)===48000&&
      Math.abs(Number(a.duration)-total/fps)<=1/fps,'Audio clock: '+file);
  }};
  verifyOut(dryTmp,1);

  if(plan.tracks.length>0){{
    const mixTmp=path.join(stage,path.basename(scored));
    const scoreInputs=plan.tracks.flatMap(({{file,seconds}},i)=>{{
      const end=Number(probe(file).format.duration)-.5, seam=3.5;
      assert.ok(end>.5+2*seam,'Movement too short to loop: '+file);
      const unit=path.join(tmp,`movement${{i+1}}.wav`);
      ff('-i',file,'-filter_complex',
        `[0:a]aformat=sample_rates=48000:channel_layouts=stereo${{bgmNormGain(file)}},asplit=3[x][y][z];`+
        `[x]atrim=${{.5+seam}}:${{end-seam}},asetpts=PTS-STARTPTS[body];`+
        `[y]atrim=${{end-seam}}:${{end}},asetpts=PTS-STARTPTS[tail];[z]atrim=0.5:${{.5+seam}},asetpts=PTS-STARTPTS[head];`+
        `[tail][head]acrossfade=d=${{seam}}:c1=qsin:c2=qsin[seam];[body][seam]concat=n=2:v=0:a=1[out]`,
        '-map','[out]','-c:a','pcm_s16le',unit);
      return ['-stream_loop','-1','-t',seconds.toFixed(6),'-i',unit];
    }});
    const blend=`acrossfade=d=${{crossfade}}:c1=qsin:c2=qsin`;
    let chain='';
    let curLabel='[2:a]';
    for(let i=1;i<plan.tracks.length;i++){{
      const nxt=`[${{2+i}}:a]`;
      const outLbl=`[m${{i}}]`;
      chain+=`${{curLabel}}${{nxt}}${{blend}}${{i===plan.tracks.length-1?'':outLbl+';'}}`;
      curLabel=outLbl;
    }}
    const fadeOutSt=Math.max(0,total/fps-3.2).toFixed(6);
    const bedTail=`atrim=end_sample=${{total*48000/fps}},afade=t=in:d=2.5,afade=t=out:st=${{fadeOutSt}}:d=3.2,`+
      ['highpass=f=80','equalizer=f=300:t=q:w=1.0:g=-4.0','equalizer=f=1200:t=q:w=1.0:g=-4.0','equalizer=f=2800:t=q:w=1.2:g=-3.5','lowpass=f=6500',`volume=${{Math.min(plan.bed,-22.0)}}dB`].join(',')+'[bed];';
    const music=plan.tracks.length===1?`[2:a]${{bedTail}}`:`${{chain}},${{bedTail}}`;
    const voiceFilter='[1:a]aformat=sample_rates=48000:channel_layouts=stereo';
    const duck=plan.duck? voiceFilter+',asplit=2[v][key];[bed][key]sidechaincompress=threshold=0.015:ratio=5.0:attack=35:release=900:makeup=1[bg];'
      : voiceFilter+'[v];[bed]anull[bg];';
    ff(...inputs,...scoreInputs,'-filter_complex',music+duck+'[v][bg]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[out]',
      '-map','0:v:0','-map','[out]',...encode,'-b:a','224k',mixTmp);
    verifyOut(mixTmp,2);
    fs.renameSync(dryTmp,dry);fs.renameSync(mixTmp,scored);
    console.log(`${{dry}}\\n${{scored}}\\n${{total}} frames @ ${{fps}} fps (${{length}}s); dialogue / ${{plan.tracks.length}}-movement mix.`);
  }}else{{
    fs.renameSync(dryTmp,dry);
    console.log(`${{dry}}\\n${{total}} frames @ ${{fps}} fps (${{length}}s); dialogue master (music mode=none).`);
  }}
}}finally{{fs.rmSync(tmp,{{recursive:true,force:true}});fs.rmSync(stage,{{recursive:true,force:true}});}}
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


def resolve_true3b1b_template(root: Path = ROOT) -> Path | None:
    main_root = _main_repo_root()
    for cand in (
        root / "pipeline" / "templates" / "true3b1b",
        TRUE3B1B_TEMPLATE_DIR,
        main_root / "pipeline" / "templates" / "true3b1b",
    ):
        if cand.is_dir():
            return cand
    return None


def _patch_lint_visuals_mjs(raw: str, lecture_id: str) -> str:
    lec_up = lecture_id.upper()
    patched = raw.replace("L08", lec_up).replace("l08", lecture_id)
    patched = patched.replace("!/^src\\/acts\\/act[1-7]\\//.test(n)", "!/^src\\/acts\\/act\\d+\\//.test(n)")
    patched = patched.replace(
        "&&n!==FILE&&",
        "&&n!==FILE&&n!=='src/paper-texture.ts'&&",
    )
    old_cli = (
        "if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){\n"
        "  checkPalette();\n"
        "  lintSource('src',process.argv.includes('--shared'));"
    )
    new_cli = (
        "if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){\n"
        "  checkPalette();\n"
        "  const actIdx=process.argv.indexOf('--act');\n"
        "  const actEq=process.argv.find(a=>a.startsWith('--act='))?.slice(6);\n"
        "  const actArg=actEq??(actIdx>=0?process.argv[actIdx+1]:null);\n"
        "  lintSource(actArg?`src/acts/act${Number(actArg)}`:'src',process.argv.includes('--shared'));"
    )
    return patched.replace(old_cli, new_cli)


def _patch_package_json(pkg_path: Path, lecture_id: str, course: str, total_acts: int) -> None:
    pkg = json.loads(pkg_path.read_text(encoding="utf-8"))
    pkg["name"] = f"{course}-{lecture_id}-remotion" if not lecture_id.startswith(f"{course}-") else f"{lecture_id}-remotion"
    scripts = dict(pkg.get("scripts") or {})
    scripts["check:all"] = "node scripts/check-40m-all.mjs"
    scripts["render:40m:act"] = "node scripts/render-40m-act.mjs"
    scripts["render:40m:full"] = "node scripts/render-40m-master.mjs"
    scripts["render:act"] = "node scripts/render-40m-act.mjs"
    for k in range(1, total_acts + 1):
        scripts[f"render:act{k}"] = f"node scripts/render-40m-act.mjs {k}"
    scripts["render:full"] = "node scripts/render-40m-master.mjs"
    scripts["sync:master"] = "node scripts/sync-master.mjs --write"
    pkg["scripts"] = scripts
    pkg_path.write_text(json.dumps(pkg, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def _copy_and_parameterize_template(
    template_dir: Path,
    target_dir: Path,
    lecture_id: str,
    *,
    course: str,
    lec_num: int,
    act_counts: list[int],
) -> None:
    lec = lecture_id.lower()
    lec_up = lecture_id.upper()
    total_acts = len(act_counts)
    total_scenes = sum(act_counts)
    shared_files = [
        ".gitignore",
        "VISUAL_CONSTITUTION_v2.md",
        "package.json",
        "package-lock.json",
        "tsconfig.json",
        "src/Film.tsx",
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

    # Install canonical True 3B1B v4 engine (4x hinting-free text sprites, 300gsm archival cotton paper,
    # locked 2D camera kit, Cinema 3D, MathJax LaTeX Write, and PAPER_INK-aware frame verifier).
    v4_dir = resolve_true3b1b_template(ROOT)
    if v4_dir is not None:
        (target_dir / "src").mkdir(parents=True, exist_ok=True)
        for fname in TRUE3B1B_SRC_FILES:
            src_v4 = v4_dir / fname
            if src_v4.is_file():
                shutil.copy2(src_v4, target_dir / "src" / fname)
        chk_v4 = v4_dir / "check-act-frames.ts"
        if chk_v4.is_file():
            (target_dir / "scripts").mkdir(parents=True, exist_ok=True)
            shutil.copy2(chk_v4, target_dir / "scripts" / "check-act-frames.ts")

    text_targets = [
        target_dir / "src" / "Film.tsx",
        target_dir / "src" / "story.ts",
        target_dir / "src" / "timeline.ts",
        *(target_dir / "scripts").glob("*"),
    ]
    for p in text_targets:
        if not p.is_file():
            continue
        raw = p.read_text(encoding="utf-8")
        patched = raw.replace("l08", lec).replace("L08", lec_up)
        if p.name == "story.ts":
            patched = patched.replace("actCuts, ", "").replace("from './acts';", "from './acts';")
            if "actCuts" not in patched.splitlines()[0]:
                patched = patched.replace("import {actForShot,", "import {actCuts, actForShot,", 1)
            patched = patched.replace("if (act !== 7 &&", "if (act !== actCuts.length &&")
        elif p.name == "timeline.ts":
            patched = patched.replace(
                "format:'pilot'|'master'|'engineering'|'derivation';",
                "format:'pilot'|'master'|'engineering'|'derivation'|'standard'|'short'|'extended';",
            )
        elif p.name == "render-40m-act.mjs":
            patched = patched.replace("actNo<=7", f"actNo<={total_acts}").replace("<1..7>", f"<1..{total_acts}>")
            if "ANIM_BURN_SUBTITLES" not in patched:
                if re.search(r"const\s+skipCheck\s*=", patched):
                    patched = re.sub(
                        r"(const\s+skipCheck\s*=[^\n]*\n)",
                        r"\1const showCaps=process.env.ANIM_BURN_SUBTITLES!=='0';\n",
                        patched,
                        count=1,
                    )
                    patched = re.sub(r"\bshowCaps\s*:\s*true\b", "showCaps", patched)
                else:
                    patched = re.sub(
                        r"\bshowCaps\s*:\s*true\b",
                        "showCaps:process.env.ANIM_BURN_SUBTITLES!=='0'",
                        patched,
                    )
        elif p.name == "check-hard-cuts.ts":
            patched = patched.replace(
                "assert.equal(Object.keys(table).length,12);",
                f"assert.equal(Object.keys(table).length,({json.dumps(act_counts)})[act-1]);",
            )
        elif p.name == "render-native-canvas.mjs":
            patched = patched.replace(
                "process.env.CS336_NATIVE_WORKERS??1",
                "process.env.ANIM_NATIVE_WORKERS??process.env.CS336_NATIVE_WORKERS??1",
            ).replace(
                "process.env.CS336_NATIVE_WORKERS||''",
                "process.env.ANIM_NATIVE_WORKERS||process.env.CS336_NATIVE_WORKERS||''",
            ).replace(
                "env.CS336_RENDER_NORMAL_PRIORITY==='1'",
                "env.ANIM_RENDER_NORMAL_PRIORITY==='1'||env.CS336_RENDER_NORMAL_PRIORITY==='1'",
            )
            if "__skiaCreateCanvas" not in patched:
                if "globalThis.Path2D=canvasPkg.Path2D;" in patched:
                    patched = patched.replace(
                        "globalThis.Path2D=canvasPkg.Path2D;",
                        "globalThis.Path2D=canvasPkg.Path2D;\n  globalThis.__skiaCreateCanvas=createCanvas;",
                        1,
                    )
                elif "const {createCanvas" in patched:
                    patched = re.sub(
                        r"(const \{createCanvas[^\n]*\n)",
                        r"\1  globalThis.__skiaCreateCanvas=createCanvas;\n",
                        patched,
                        count=1,
                    )
        elif p.name == "lint-visuals.mjs":
            patched = _patch_lint_visuals_mjs(raw, lec)
        p.write_text(patched, encoding="utf-8")

    _patch_package_json(target_dir / "package.json", lec, course=course, total_acts=total_acts)
    (target_dir / "src" / "acts").mkdir(parents=True, exist_ok=True)
    (target_dir / "scripts").mkdir(parents=True, exist_ok=True)
    (target_dir / "src" / "acts" / "index.ts").write_text(_render_acts_index_ts(total_acts), encoding="utf-8")
    (target_dir / "scripts" / "check-40m-act.mjs").write_text(
        _render_check_40m_act_mjs(lec, lec_num=lec_num, act_counts=act_counts), encoding="utf-8"
    )
    (target_dir / "scripts" / "check-40m-all.mjs").write_text(
        _render_check_40m_all_mjs(lec, total_acts), encoding="utf-8"
    )
    (target_dir / "scripts" / "sync-master.mjs").write_text(
        _render_sync_master_mjs(total_acts, total_scenes), encoding="utf-8"
    )
    (target_dir / "scripts" / "score-plan.mjs").write_text(_render_score_plan_mjs(), encoding="utf-8")
    (target_dir / "scripts" / "render-40m-master.mjs").write_text(
        _render_master_mjs(lec, total_acts), encoding="utf-8"
    )


def scaffold_lecture(
    lecture_id: str,
    *,
    worktree_root: Path = ROOT,
    template_dir: Path | None = None,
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
            f"{intake_dir} 缺少 voice-manifest.json 或 word-timings.json；请先完成音频定轨与节拍对齐"
        )
    tpl_dir = Path(template_dir).resolve() if template_dir is not None else resolve_default_template(root=wt)
    if not tpl_dir.is_dir():
        raise FileNotFoundError(f"未找到参考模板目录：{tpl_dir}")

    brief = json.loads((intake_dir / "brief.json").read_text(encoding="utf-8"))
    course = lecture_mod.course_code(lec, brief.get("course"))
    master, act_cuts, act_counts = _build_act_cuts(lec, intake_dir)
    total_acts = len(act_counts)

    target_dir = wt / "lectures" / lec
    if target_dir.exists():
        if not force:
            raise FileExistsError(f"目标工程已存在：{target_dir}（如需覆盖请显式传 --force）")
        shutil.rmtree(target_dir)
    target_dir.mkdir(parents=True, exist_ok=True)

    _copy_and_parameterize_template(
        tpl_dir,
        target_dir,
        lec,
        course=course,
        lec_num=int(master["lecture"]),
        act_counts=act_counts,
    )
    shutil.copy2(intake_dir / "sources.md", target_dir / "sources.md")
    course_label = str(brief.get("course_title") or course.upper())
    (target_dir / "README.md").write_text(
        f"# {course_label} · {lec.upper()} ({total_acts}-Act Parallel Remotion Project)\n\n"
        f"Scaffolded via `pipeline/scaffold_40m.py` from `intake/{lec}/` ({sum(act_counts)} scenes across {total_acts} acts).\n",
        encoding="utf-8",
    )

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
        dst_nm = target_dir / "node_modules"
        if not dst_nm.exists() and not dst_nm.is_symlink():
            main_root = _main_repo_root()
            nm_candidates = [
                wt / "local" / "shared-npm" / "node_modules",
                root / "local" / "shared-npm" / "node_modules",
                main_root / "local" / "shared-npm" / "node_modules",
                tpl_dir / "node_modules",
                *(main_root / "lectures").glob("*/node_modules"),
            ]
            chosen_nm = next((c.resolve() for c in nm_candidates if c.is_dir() and (c / ".bin" / "tsc").exists()), None)
            if chosen_nm is None:
                chosen_nm = next((c.resolve() for c in nm_candidates if c.is_dir() and any(c.iterdir())), None)
            if chosen_nm is not None:
                dst_nm.symlink_to(chosen_nm)

    if rebuild_fonts:
        subprocess.run([sys.executable, "scripts/rebuild-font.py"], cwd=target_dir, check=True)

    cand_voice_wt = wt / "local" / "voice" / lec / "voice-manifest.json"
    cand_voice_root = root / "local" / "voice" / lec / "voice-manifest.json"
    if ensure_act_wavs and (cand_voice_wt.is_file() or cand_voice_root.is_file()):
        vdir = cand_voice_wt.parent if cand_voice_wt.is_file() else cand_voice_root.parent
        build_act_wavs(lec, root=root, voice_dir=vdir, intake_dir=intake_dir, force=False)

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
    """Bind a beat (single or multi-word phrase) to a real heard word frame while preserving monotonic order."""
    hi = frames - 1 if max_frame is None else min(frames - 1, max_frame)
    valid = [w for w in (words or []) if isinstance(w.get("frame"), int) and 0 <= w["frame"] < frames]
    if not valid:
        clamped = max(min_frame, min(hi, approx_frame))
        return clamped, str(word or "")
    pool_idx = [i for i, w in enumerate(valid) if min_frame <= int(w["frame"]) <= hi]
    if not pool_idx:
        pool_idx = [i for i, w in enumerate(valid) if int(w["frame"]) >= min_frame] or list(range(len(valid)))

    tokens = [t for t in re.findall(r"[a-z0-9]+", (word or "").lower()) if t]
    target_joined = "".join(tokens)
    valid_norms = [re.sub(r"[^a-z0-9]+", "", str(w.get("word", "")).lower()) for w in valid]

    def _find_candidates(win_frames: int) -> list[int]:
        if not tokens:
            return []
        cands: list[int] = []
        # 1) Exact multi-word consecutive phrase match (e.g. "MiniMax M4" -> "MiniMax", "M4")
        if len(tokens) >= 2:
            k = len(tokens)
            for idx in pool_idx:
                if abs(int(valid[idx]["frame"]) - approx_frame) > win_frames:
                    continue
                if idx + k <= len(valid) and all(valid_norms[idx + j] == tokens[j] for j in range(k)):
                    cands.append(idx)
            if cands:
                return cands
        # 2) Exact joined match (e.g. "open-weight" -> "openweight")
        for idx in pool_idx:
            if abs(int(valid[idx]["frame"]) - approx_frame) <= win_frames and valid_norms[idx] == target_joined:
                cands.append(idx)
        if cands:
            return cands
        # 3) First token match (or decimal/number token match for multi-word phrase)
        first_tok = tokens[0]
        for idx in pool_idx:
            if abs(int(valid[idx]["frame"]) - approx_frame) > win_frames:
                continue
            vn = valid_norms[idx]
            if vn == first_tok or (len(first_tok) >= 4 and vn and (first_tok in vn or vn in first_tok)):
                cands.append(idx)
        return cands

    win_primary = max(90, int(round(frames * window_ratio)))
    win_wide = max(240, int(round(frames * max(0.48, window_ratio * 2.0))))
    for win_f in (win_primary, win_wide):
        cands = _find_candidates(win_f)
        if cands:
            best_idx = min(cands, key=lambda idx: abs(int(valid[idx]["frame"]) - approx_frame))
            pick = valid[best_idx]
            return int(pick["frame"]), str(pick.get("word") or word or "")

    best_idx = min(pool_idx, key=lambda idx: abs(int(valid[idx]["frame"]) - approx_frame))
    pick = valid[best_idx]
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

    if acts is not None:
        target_acts = list(acts)
    else:
        act_dirs = sorted(
            int(p.parent.name[3:])
            for p in (lec_dir / "src" / "acts").glob("act*/cut.json")
            if p.parent.name[3:].isdigit()
        )
        target_acts = act_dirs or list(range(1, 8))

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

            old_stable = row.get("stableFrames") or [round(old_frames * 0.48), round(old_frames * 0.85)]
            new_stable = sorted({max(1, min(new_frames - 1, int(round(f * scale)))) for f in old_stable})
            row["stableFrames"] = new_stable

            old_cues = row.get("cues") or {}
            new_cues = {}
            for cname, cf in old_cues.items():
                if cname == "speechEnd":
                    new_cues[cname] = new_frames
                else:
                    new_cues[cname] = max(0, min(new_frames - 1, int(round(int(cf) * scale))))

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

            ordered_cues = sorted(
                [(int(cf), cname) for cname, cf in old_cues.items() if cname != "speechEnd"],
                key=lambda item: (item[0], item[1]),
            )
            floor_f = 0
            for idx_c, (_, cname) in enumerate(ordered_cues):
                if cname in beat_cues:
                    floor_f = max(floor_f, int(new_cues[cname]))
                    continue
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

            sub_text = nar_by_id[sid]["sub"]
            onset_f = int(wt_cue.get("speech_start_frame", 0) or 0)
            row["captions"] = _normalize_realigned_captions(sub_text, wt_cue.get("sub_windows") or [], new_frames, onset_f=onset_f)
            updated_scenes_by_id[sid] = row
            act_total += new_frames + int(row.get("holdFrames") or 0)

        cut_path.write_text(json.dumps(cut, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        summary[f"act{act_no}_frames"] = act_total

    master_path = lec_dir / "src" / "data" / "cut.json"
    if master_path.is_file():
        master = json.loads(master_path.read_text(encoding="utf-8"))
        master["scenes"] = [updated_scenes_by_id.get(s["id"], s) for s in master["scenes"]]
        master_path.write_text(json.dumps(master, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    if write_intake:
        total_expected = len(narration)
        intake_vm_p = intake_dir / "voice-manifest.json"
        if intake_vm_p.is_file() and len(vm_new.get("cues", [])) < total_expected:
            merged_vm = json.loads(intake_vm_p.read_text(encoding="utf-8"))
            merged_vm["cues"] = [vm_by_id.get(c["id"], c) for c in merged_vm["cues"]]
            merged_vm["total_frames"] = sum(int(c["frames"]) for c in merged_vm["cues"])
            merged_vm["total_seconds"] = round(sum(float(c["seconds"]) for c in merged_vm["cues"]), 4)
            merged_vm["model"] = vm_new.get("model", merged_vm.get("model"))
        else:
            merged_vm = vm_new
        intake_vm_p.write_text(json.dumps(merged_vm, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

        intake_wt_p = intake_dir / "word-timings.json"
        if intake_wt_p.is_file() and len(wt_new.get("cues", [])) < total_expected:
            merged_wt = json.loads(intake_wt_p.read_text(encoding="utf-8"))
            merged_wt["cues"] = [wt_by_id.get(c["id"], c) for c in merged_wt["cues"]]
            merged_wt["total_frames"] = sum(int(c["frames"]) for c in merged_wt["cues"])
            merged_wt["aligner"] = wt_new.get("aligner", merged_wt.get("aligner"))
        else:
            merged_wt = wt_new
        intake_wt_p.write_text(json.dumps(merged_wt, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")

    return summary


def _enforce_contiguous_captions(sub_text: str, captions: list[list], frames: int, onset_f: int = 0) -> list[list]:
    """Enforce strictly contiguous [f0, f1, txt] with tail_gap=0 WITHOUT re-splitting already-polished chunk texts."""
    cleaned = [[int(c[0]), int(c[1]), str(c[2])] for c in captions if len(c) >= 3 and str(c[2])]
    if not cleaned or "".join(c[2] for c in cleaned) != sub_text:
        return _normalize_realigned_captions(sub_text, captions, frames, onset_f=onset_f)
    n = len(cleaned)
    first_start = cleaned[0][0]
    if first_start == 0 and onset_f > 0:
        first_start = min(onset_f, max(0, frames - n * 12))
    cursor = max(0, min(first_start, max(0, frames - n)))
    for i, c in enumerate(cleaned):
        a = cursor if i > 0 else cursor
        b = frames if i == n - 1 else max(a + 1, min(c[1], frames - (n - 1 - i)))
        c[0], c[1] = a, b
        cursor = b
    assert "".join(c[2] for c in cleaned) == sub_text
    assert cleaned[-1][1] == frames
    return cleaned


def _lock_sentence_ends_to_wt(
    captions: list[list],
    wt_sub_windows: list,
    frames: int,
    *,
    fps: int = 60,
    max_adjust_s: float = 1.5,
) -> list[list]:
    """Lock matching sentence-ending character offsets (。！？) to stt:gcp reference sub_windows when monotonic."""
    if not captions or not wt_sub_windows:
        return captions
    wt_sent_end: dict[int, int] = {}
    wt_off = 0
    for idx, w in enumerate(wt_sub_windows):
        if len(w) < 3:
            continue
        txt = str(w[2])
        wt_off += len(txt)
        if idx < len(wt_sub_windows) - 1 and txt.rstrip().endswith(("。", "！", "？")):
            wt_sent_end[wt_off] = int(w[1])
    if not wt_sent_end:
        return captions

    out = [list(c) for c in captions]
    n = len(out)
    cap_off = 0
    for i, c in enumerate(out):
        txt = str(c[2])
        cap_off += len(txt)
        if i < n - 1 and txt.rstrip().endswith(("。", "！", "？")):
            ref_f = wt_sent_end.get(cap_off)
            if ref_f is None:
                continue
            # Check monotonicity against previous chunk start and next chunk end
            lo_ok = int(out[i][0]) + 12
            hi_ok = int(out[i + 1][1]) - 12 if i + 1 < n - 1 else frames - 12
            if lo_ok <= ref_f <= hi_ok and abs(ref_f - int(out[i][1])) <= int(round(max_adjust_s * fps)):
                out[i][1] = ref_f
                out[i + 1][0] = ref_f
    return out


def sync_captions(
    lecture_id: str,
    *,
    worktree_root: Path = ROOT,
    voice_manifest_path: Path | None = None,
    word_timings_path: Path | None = None,
    voice_dir: Path | None = None,
    acts: list[int] | None = None,
    backend: str = "vertex",
    project: str | None = None,
    location: str = "global",
    model: str | None = None,
    use_llm: bool = True,
    workers: int = 6,
    text_call_fn=None,
) -> dict:
    """Losslessly sync high-precision word-timings.json into act1..K/cut.json and src/data/cut.json (0 .ts edits).

    Preserves existing clean Chinese caption chunks in cut.json (mapping them through cloud_align Stage 2+3 when
    custom chunking differs from word-timings.json), updates frames/stableFrames/beats/cues when frame lengths or
    word clocks changed, and guarantees tail_gap == 0 and exact beat-to-word binding.
    """
    import cloud_align
    import gemini_tts

    lec = lecture_id.strip().lower()
    parse_lecture_number(lec)
    wt = Path(worktree_root).resolve()
    lec_dir = wt / "lectures" / lec
    intake_dir = wt / "intake" / lec
    if not lec_dir.is_dir():
        raise FileNotFoundError(f"未找到讲次工程：{lec_dir}")

    narration = json.loads((intake_dir / "narration.json").read_text(encoding="utf-8"))
    nar_by_id = {c["id"]: c for c in narration}

    wt_path = Path(word_timings_path).resolve() if word_timings_path else (intake_dir / "word-timings.json")
    if not wt_path.is_file():
        raise FileNotFoundError(f"缺少 word-timings.json：{wt_path}")
    wt_doc = json.loads(wt_path.read_text(encoding="utf-8"))
    wt_by_id = {c["id"]: c for c in wt_doc.get("cues", [])}
    wt_is_stt = str(wt_doc.get("aligner") or "").startswith("stt:gcp")
    fps = int(wt_doc.get("fps") or 60)

    vm_path = None
    if voice_manifest_path is not None:
        vm_path = Path(voice_manifest_path).resolve()
    else:
        for cand in (
            intake_dir / "voice-manifest.json",
            wt / "local" / "voice" / lec / "voice-manifest.json",
            _main_repo_root() / "local" / "voice" / lec / "voice-manifest.json",
        ):
            if cand.is_file():
                vm_path = cand.resolve()
                break
    vm_by_id: dict[str, dict] = {}
    if vm_path is not None and vm_path.is_file():
        vm_doc = json.loads(vm_path.read_text(encoding="utf-8"))
        vm_by_id = {c["id"]: c for c in vm_doc.get("cues", [])}

    eff_vdir: Path | None = None
    if voice_dir is not None:
        eff_vdir = Path(voice_dir).resolve()
    else:
        for cand in (
            wt / "local" / "voice" / lec,
            _main_repo_root() / "local" / "voice" / lec,
        ):
            if (cand / "cues").is_dir():
                eff_vdir = cand.resolve()
                break

    # Optional Stage-2 Gemini auth for remapping custom Chinese subtitle chunks
    api_key = None
    token_provider = None
    vertex_project = None
    vertex_location = gemini_tts.resolve_vertex_location(location)
    eff_model = cloud_align.resolve_default_gemini_model(backend, model)
    if use_llm and text_call_fn is None:
        if backend == "vertex":
            try:
                vertex_project = gemini_tts.resolve_vertex_project(project)
                token_provider = gemini_tts.VertexTokenProvider()
            except Exception:
                vertex_project = None
                token_provider = None
        else:
            api_key = cloud_align.load_dotenv_var("GEMINI_API_KEY", root=wt) or cloud_align.load_dotenv_var("GEMINI_API_KEY", root=ROOT)

    if acts is not None:
        target_acts = list(acts)
    else:
        act_dirs = sorted(
            int(p.parent.name[3:])
            for p in (lec_dir / "src" / "acts").glob("act*/cut.json")
            if p.parent.name[3:].isdigit()
        )
        target_acts = act_dirs or list(range(1, 8))

    # Load all target act cut.json files first so custom-chunk Stage-2 mapping can run in parallel
    loaded_acts: list[tuple[int, Path, dict]] = []
    custom_jobs: list[tuple[str, str, str, list[str], dict, int]] = []
    for act_no in target_acts:
        cut_path = lec_dir / "src" / "acts" / f"act{act_no}" / "cut.json"
        cut = json.loads(cut_path.read_text(encoding="utf-8"))
        loaded_acts.append((act_no, cut_path, cut))
        for row in cut.get("scenes", []):
            sid = row["id"]
            if sid not in wt_by_id:
                raise KeyError(f"word-timings.json 缺少镜号 {sid}（Act {act_no}）")
            wt_cue = wt_by_id[sid]
            new_frames = int(vm_by_id[sid]["frames"]) if sid in vm_by_id else int(wt_cue["frames"])
            if int(wt_cue["frames"]) != new_frames:
                raise ValueError(f"{lec} {sid}: voice-manifest ({new_frames}) 与 word-timings ({wt_cue['frames']}) 帧数不一致")
            sub_text = nar_by_id[sid]["sub"]
            tts_text = nar_by_id[sid]["tts"]
            existing_texts = [str(c[2]) for c in (row.get("captions") or []) if len(c) >= 3 and str(c[2])]
            existing_clean = bool(existing_texts) and "".join(existing_texts) == sub_text and all(t == t.strip() for t in existing_texts)
            wt_texts = [str(w[2]) for w in (wt_cue.get("sub_windows") or []) if len(w) >= 3 and str(w[2])]
            if existing_clean and existing_texts != wt_texts:
                custom_jobs.append((sid, tts_text, sub_text, existing_texts, wt_cue, new_frames))

    def _remap_custom_scene(job: tuple[str, str, str, list[str], dict, int]) -> tuple[str, list[list]]:
        sid, tts_text, sub_text, existing_texts, wt_cue, new_frames = job
        tts_pairs = cloud_align.tokenize_tts_words_with_punct(tts_text)
        raw_words = wt_cue.get("words") or []
        aligned_words: list[dict] = []
        for idx_w, w in enumerate(raw_words):
            f0 = int(w.get("frame", 0))
            if "end_frame" in w:
                f1 = int(w["end_frame"])
            elif idx_w + 1 < len(raw_words):
                f1 = max(f0, int(raw_words[idx_w + 1].get("frame", f0)))
            else:
                f1 = new_frames
            aligned_words.append({"word": str(w.get("word", "")), "frame": f0, "end_frame": f1})

        # Ensure tts_pairs length matches aligned_words (fallback if word-timings came from sparse Gemini words)
        if len(tts_pairs) != len(aligned_words) and aligned_words:
            tts_pairs = [(w["word"], "") for w in aligned_words]

        wav_path = None
        if eff_vdir is not None:
            cand_w = eff_vdir / "cues" / f"{sid}.wav"
            if cand_w.is_file():
                wav_path = cand_w
        env = cloud_align.extract_speech_envelope(wav_path, fps=fps) if wav_path is not None else None

        word_spans, _ = cloud_align.map_zh_chunks_to_en_words(
            tts_text,
            tts_pairs,
            existing_texts,
            api_key=api_key if use_llm else None,
            model=eff_model,
            backend=backend,
            project=vertex_project if use_llm else None,
            location=vertex_location,
            token_provider=token_provider if use_llm else None,
            text_call_fn=text_call_fn if use_llm else None,
        )
        sub_wins, _ = cloud_align.build_sub_windows_from_word_map(
            sub_text,
            existing_texts,
            word_spans,
            aligned_words,
            new_frames,
            env=env,
            fps=fps,
        )
        if wt_is_stt:
            sub_wins = _lock_sentence_ends_to_wt(sub_wins, wt_cue.get("sub_windows") or [], new_frames, fps=fps)
        return sid, sub_wins

    remapped_caps: dict[str, list[list]] = {}
    if custom_jobs:
        pool_n = max(1, min(int(workers or 1), len(custom_jobs))) if (use_llm and text_call_fn is None and (token_provider or api_key)) else 1
        if pool_n > 1:
            with ThreadPoolExecutor(max_workers=pool_n) as pool:
                for sid, wins in pool.map(_remap_custom_scene, custom_jobs):
                    remapped_caps[sid] = wins
        else:
            for job in custom_jobs:
                sid, wins = _remap_custom_scene(job)
                remapped_caps[sid] = wins

    updated_scenes_by_id: dict[str, dict] = {}
    frames_changed_ids: list[str] = []
    preserved_custom_count = 0
    total_scenes = 0

    for act_no, cut_path, cut in loaded_acts:
        for row in cut["scenes"]:
            total_scenes += 1
            sid = row["id"]
            wt_cue = wt_by_id[sid]
            old_frames = max(1, int(row["frames"]))
            new_frames = int(vm_by_id[sid]["frames"]) if sid in vm_by_id else int(wt_cue["frames"])
            frames_changed = (new_frames != old_frames)
            if frames_changed:
                frames_changed_ids.append(sid)
            scale = new_frames / float(old_frames)
            row["frames"] = new_frames

            # Update stableFrames only if frames changed or out-of-range
            old_stable = row.get("stableFrames") or [round(old_frames * 0.48), round(old_frames * 0.85)]
            if frames_changed or any(int(f) >= new_frames or int(f) < 0 for f in old_stable):
                row["stableFrames"] = sorted({max(1, min(new_frames - 1, int(round(int(f) * scale)))) for f in old_stable})

            # Rebind beats & cues against the new word-timings clock
            old_cues = row.get("cues") or {}
            new_cues: dict[str, int] = {}
            for cname, cf in old_cues.items():
                if cname == "speechEnd":
                    new_cues[cname] = new_frames
                elif frames_changed:
                    new_cues[cname] = max(0, min(new_frames - 1, int(round(int(cf) * scale))))
                else:
                    new_cues[cname] = max(0, min(new_frames - 1, int(cf)))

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
                    window_ratio=0.25,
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

            # Keep non-beat cues monotonic with respect to updated beat cues
            ordered_cues = sorted(
                [(int(cf), cname) for cname, cf in old_cues.items() if cname != "speechEnd"],
                key=lambda item: (item[0], item[1]),
            )
            floor_f = 0
            for idx_c, (_, cname) in enumerate(ordered_cues):
                if cname in beat_cues:
                    floor_f = max(floor_f, int(new_cues[cname]))
                    continue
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

            # Update captions while preserving clean custom Chinese subtitle chunks
            sub_text = nar_by_id[sid]["sub"]
            onset_f = int(wt_cue.get("speech_start_frame", 0) or 0)
            if sid in remapped_caps:
                row["captions"] = _enforce_contiguous_captions(sub_text, remapped_caps[sid], new_frames, onset_f=onset_f)
                preserved_custom_count += 1
            else:
                existing_texts = [str(c[2]) for c in (row.get("captions") or []) if len(c) >= 3 and str(c[2])]
                wt_subs = wt_cue.get("sub_windows") or []
                wt_texts = [str(w[2]) for w in wt_subs if len(w) >= 3 and str(w[2])]
                if existing_texts and existing_texts == wt_texts and "".join(existing_texts) == sub_text:
                    row["captions"] = _enforce_contiguous_captions(sub_text, wt_subs, new_frames, onset_f=onset_f)
                else:
                    row["captions"] = _normalize_realigned_captions(sub_text, wt_subs, new_frames, onset_f=onset_f)

            updated_scenes_by_id[sid] = row

        cut_path.write_text(json.dumps(cut, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    master_path = lec_dir / "src" / "data" / "cut.json"
    if master_path.is_file():
        master = json.loads(master_path.read_text(encoding="utf-8"))
        master["scenes"] = [updated_scenes_by_id.get(s["id"], s) for s in master["scenes"]]
        master_path.write_text(json.dumps(master, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    return {
        "lecture": lec,
        "acts": target_acts,
        "scenes_synced": total_scenes,
        "preserved_custom_chunks": preserved_custom_count,
        "frames_changed": frames_changed_ids,
        "aligner": wt_doc.get("aligner"),
    }


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="cmd", required=True)

    sp_wav = sub.add_parser("build-act-wavs", help="为指定课程讲次生成帧级精确 48kHz acts/act1..K.wav")
    sp_wav.add_argument("lectures", nargs="+", help="讲次 slug 列表（如 l09、mit1806-l01、phys101-l01）")
    sp_wav.add_argument("--voice-dir", type=Path, default=None, help="可选：覆盖语音目录（仅单讲时生效）")
    sp_wav.add_argument("--intake-dir", type=Path, default=None, help="可选：覆盖 intake 目录（用于读取可变幕数 brief.json）")
    sp_wav.add_argument("--acts", type=int, nargs="+", default=None, help="可选：仅构建指定分幕（如 --acts 1 2）")
    sp_wav.add_argument("--force", action="store_true", help="强制重建已存在的 act*.wav")
    sp_wav.add_argument("--workers", type=int, default=4, help="并发处理讲次数（默认 4）")

    sp_scaf = sub.add_parser("scaffold", help="在指定 worktree 中一键生成多幕零冲突 Remotion 脚手架（支持可变幕数/镜数与任意 slug）")
    sp_scaf.add_argument("lecture", help="讲次 slug（如 l09、cs229-l01、mit1806-l01、phys101-l01）")
    sp_scaf.add_argument("--worktree", type=Path, default=None, help="目标 worktree 根目录（默认当前工作目录或仓库根目录）")
    sp_scaf.add_argument("--template", type=Path, default=None, help="参考模板工程目录（默认自动选用 L08/L03 多幕脚手架）")
    sp_scaf.add_argument("--force", action="store_true", help="覆盖已存在的目标目录")
    sp_scaf.add_argument("--no-rebuild-fonts", action="store_true", help="跳过字体子集重建")
    sp_scaf.add_argument("--no-link-node-modules", action="store_true", help="跳过 node_modules 软链")
    sp_scaf.add_argument("--no-act-wavs", action="store_true", help="跳过检查/构建 acts/act1..K.wav")

    sp_re = sub.add_parser("realign", help="零改动动画源码，按新 voice-manifest 与 Vertex word-timings 重映 cut.json")
    sp_re.add_argument("lecture", help="讲次 slug（如 l09、phys101-l01）")
    sp_re.add_argument("--worktree", type=Path, default=None, help="目标 worktree 根目录")
    sp_re.add_argument("--voice-manifest", type=Path, required=True, help="新 voice-manifest.json 路径")
    sp_re.add_argument("--word-timings", type=Path, required=True, help="新 Vertex word-timings.json 路径")
    sp_re.add_argument("--acts", type=int, nargs="+", default=None, help="可选：仅重映指定分幕（默认全幕）")
    sp_re.add_argument("--write-intake", action="store_true", help="同步将新清单写入该 worktree 的 intake/<id>/")

    sp_sc = sub.add_parser("sync-captions", help="将高精度 word-timings.json 无损同步到 act1..K/cut.json 与 src/data/cut.json（保留已有干净中文分句、自动重映帧数与 cues，0 改动 .ts）")
    sp_sc.add_argument("lecture", help="讲次 slug（如 minimax-m4-p1、l16）")
    sp_sc.add_argument("--worktree", type=Path, default=None, help="目标 worktree 根目录")
    sp_sc.add_argument("--voice-manifest", type=Path, default=None, help="可选：指定 voice-manifest.json 路径")
    sp_sc.add_argument("--word-timings", type=Path, default=None, help="可选：指定 word-timings.json 路径（默认 intake/<slug>/word-timings.json）")
    sp_sc.add_argument("--voice-dir", type=Path, default=None, help="可选：指定本地 WAV 目录（用于静音谷吸附）")
    sp_sc.add_argument("--acts", type=int, nargs="+", default=None, help="可选：仅同步指定分幕（默认全幕）")
    sp_sc.add_argument("--backend", choices=("vertex", "aistudio"), default="vertex")
    sp_sc.add_argument("--project", default=None, help="Vertex AI GCP Project ID")
    sp_sc.add_argument("--location", default="global")
    sp_sc.add_argument("--model", default=None, help="Stage-2 纯文本英中映射模型")
    sp_sc.add_argument("--no-llm", action="store_true", help="离线模式：禁用 Gemini Stage-2 映射，使用句界锁定比例映射")
    sp_sc.add_argument("--workers", type=int, default=6, help="并发线程数（默认 6）")

    a = p.parse_args(argv)
    if a.cmd == "build-act-wavs":
        with ThreadPoolExecutor(max_workers=max(1, min(a.workers, len(a.lectures)))) as pool:
            futs = [
                (
                    lec,
                    pool.submit(
                        build_act_wavs,
                        lec,
                        voice_dir=a.voice_dir,
                        intake_dir=a.intake_dir if len(a.lectures) == 1 else None,
                        acts=a.acts,
                        force=a.force,
                    ),
                )
                for lec in a.lectures
            ]
            for lec, fut in futs:
                wavs = fut.result()
                print(f"[act-wavs] {lec}: {len(wavs)} acts ready -> {wavs[0].parent}")
        return 0

    wt_root = lecture_mod._resolve_repo_root(a.worktree)
    if a.cmd == "scaffold":
        out_dir = scaffold_lecture(
            a.lecture,
            worktree_root=wt_root,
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
            worktree_root=wt_root,
            voice_manifest_path=a.voice_manifest,
            word_timings_path=a.word_timings,
            acts=a.acts,
            write_intake=a.write_intake,
        )
        print(f"[realign] {a.lecture}: {json.dumps(res, ensure_ascii=False)}")
        return 0

    if a.cmd == "sync-captions":
        res = sync_captions(
            a.lecture,
            worktree_root=wt_root,
            voice_manifest_path=a.voice_manifest,
            word_timings_path=a.word_timings,
            voice_dir=a.voice_dir,
            acts=a.acts,
            backend=a.backend,
            project=a.project,
            location=a.location,
            model=a.model,
            use_llm=not a.no_llm,
            workers=a.workers,
        )
        print(f"[sync-captions] {a.lecture}: {json.dumps(res, ensure_ascii=False)}")
        return 0
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
