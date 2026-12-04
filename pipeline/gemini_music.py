#!/usr/bin/env python3
"""Generate restrained 3B1B-style instrumental background music via Gemini Lyria REST API (stdlib only)."""
import argparse
import base64
import json
import math
import os
from pathlib import Path
import re
import struct
import subprocess
import sys
import time
import urllib.error
import urllib.request

from gemini_tts import (
    API_BASE,
    DEFAULT_BACKEND,
    DEFAULT_VERTEX_LOCATION,
    VertexTokenProvider,
    build_auth_headers,
    build_generate_content_url,
    load_dotenv,
    measure_integrated_lufs,
    normalize_audio_file,
    parse_retry_delay,
    resolve_vertex_location,
    resolve_vertex_project,
)

DEFAULT_MODEL = "lyria-3-clip-preview"
DEFAULT_TARGET_BGM_LUFS = -14.5
DEFAULT_BED_DB = -22.0
MAX_OPEN_30S_LUFS = -16.0
MAX_BGM_LRA = 8.5
MAX_VOICE_BAND_REL_DB = -16.0
RESTRAINT_EQ_CHAIN = (
    "highpass=f=80,"
    "equalizer=f=300:t=q:w=1.0:g=-4.0,"
    "equalizer=f=1200:t=q:w=1.0:g=-4.0,"
    "equalizer=f=2800:t=q:w=1.2:g=-3.5,"
    "lowpass=f=6500"
)
RESTRAINT_SIDECHAIN = "sidechaincompress=threshold=0.015:ratio=5.0:attack=35:release=900:makeup=1"
STYLE_3B1B_GUARDRAIL = (
    "Minimalist, ultra-restrained background accompaniment in the style of 3Blue1Brown mathematics and computer science explainers. "
    "Muted felt piano arpeggios, soft pizzicato acoustic strings, quiet muted electric piano chords, and a gentle clockwork marimba pulse at 90-96 BPM. "
    "Strictly background texture with NO lead melody, NO bowed strings, NO cello, NO violin, NO drums, NO percussion, NO vocals, "
    "flat steady restrained dynamics, quiet airy opening, full ~3-minute continuous track."
)
DEFAULT_PROMPT = (
    "Minimalist, ultra-restrained instrumental background accompaniment inspired by 3Blue1Brown mathematics explainers. "
    "Muted felt piano arpeggios, soft pizzicato strings, quiet muted electric piano chords, gentle marimba pulse at 92 BPM, D minor. "
    "Clean, calm, scholarly, spacious enough to sit invisibly underneath a professor's spoken lecture. "
    "Purely instrumental, no lead melody, no bowed strings, no cello, no violin, no vocals, no drums, no percussion, flat steady dynamics, quiet gentle opening."
)


def apply_3b1b_recipe(prompt_text: str) -> str:
    """Enforce L08 ultra-restrained plucked/muted felt-piano wallpaper (NO bowed strings/cello, NO lead melody, NO drums)."""
    base = (prompt_text or DEFAULT_PROMPT).strip()
    # Strip any accidental bowed-string / cello / dramatic-swell cues that cause voice-band collision
    cleaned = re.sub(
        r"\b(subtle\s+warm\s+cello|warm\s+cello|solo\s+cello|cello|violin|viola|bowed\s+strings?|crescendo|dramatic\s+swell)\b",
        "soft pizzicato",
        base,
        flags=re.I,
    )
    low = cleaned.lower()
    additions = []
    if "felt piano" not in low:
        additions.append("Muted felt piano arpeggios, soft pizzicato strings, quiet muted electric piano chords, gentle marimba pulse.")
    if "no lead melody" not in low or "no bowed" not in low:
        additions.append(
            "Strictly quiet background accompaniment: NO lead melody, NO bowed strings, NO cello, NO violin, "
            "NO drums, NO percussion, NO vocals, flat steady dynamics, quiet airy opening."
        )
    if "3-minute" not in low and "3 minute" not in low and "three minute" not in low:
        additions.append("Full ~3-minute continuous restrained instrumental wallpaper with open midrange for spoken lecture.")
    return (cleaned + " " + " ".join(additions)).strip() if additions else cleaned


def _measure_ebur128(path: Path, *, ss: float = 0.0, dur: float | None = None, ffmpeg: str = "ffmpeg") -> tuple[float | None, float | None]:
    cmd = [ffmpeg, "-hide_banner", "-nostdin"]
    if ss > 0:
        cmd += ["-ss", f"{ss:.3f}"]
    cmd += ["-i", str(path)]
    if dur is not None:
        cmd += ["-t", f"{dur:.3f}"]
    cmd += ["-af", "ebur128=framelog=quiet", "-f", "null", "-"]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    i_m = re.findall(r"\bI:\s*(-?\d+(?:\.\d+)?)\s*LUFS", proc.stderr)
    lra_m = re.findall(r"\bLRA:\s*(-?\d+(?:\.\d+)?)\s*LU", proc.stderr)
    lufs = float(i_m[-1]) if i_m else None
    lra = float(lra_m[-1]) if lra_m else None
    return lufs, lra


def _band_rms_db(path: Path, af: str | None, *, ss: float = 0.0, dur: float = 30.0, ffmpeg: str = "ffmpeg") -> float:
    cmd = [ffmpeg, "-v", "error", "-nostdin"]
    if ss > 0:
        cmd += ["-ss", f"{ss:.3f}"]
    cmd += ["-i", str(path), "-t", f"{dur:.3f}", "-ac", "1", "-ar", "16000"]
    if af:
        cmd += ["-af", af]
    cmd += ["-f", "s16le", "pipe:1"]
    raw = subprocess.check_output(cmd)
    n = len(raw) // 2
    if n == 0:
        return -90.0
    samples = struct.unpack(f"<{n}h", raw)
    rms = math.sqrt(sum(x * x for x in samples) / n) / 32768.0
    return 20.0 * math.log10(max(rms, 1e-9))


def measure_bgm_restraint(path: Path, *, target_lufs: float = DEFAULT_TARGET_BGM_LUFS, ffmpeg: str = "ffmpeg") -> dict:
    """Measure BGM dynamic restraint & vocal-band (1200-3500Hz) intrusion against L08 golden thresholds."""
    dur = probe_duration(path)
    full_lufs, lra = _measure_ebur128(path, ffmpeg=ffmpeg)
    open_dur = min(30.0, max(5.0, dur))
    open_raw_lufs, _ = _measure_ebur128(path, ss=0.0, dur=open_dur, ffmpeg=ffmpeg)
    gain_shift = (target_lufs - full_lufs) if (full_lufs is not None and target_lufs is not None) else 0.0
    open_norm_lufs = (open_raw_lufs + gain_shift) if open_raw_lufs is not None else None

    worst_rel_db = -90.0
    win_starts = [s for s in (0.0, 30.0, 60.0, 90.0, 120.0) if s + 10.0 <= dur] or [0.0]
    for ss in win_starts:
        wlen = min(30.0, dur - ss)
        full_db = _band_rms_db(path, None, ss=ss, dur=wlen, ffmpeg=ffmpeg)
        vox_pres_db = _band_rms_db(path, "highpass=f=1200,lowpass=f=3500", ss=ss, dur=wlen, ffmpeg=ffmpeg)
        rel_db = vox_pres_db - full_db
        if rel_db > worst_rel_db:
            worst_rel_db = rel_db

    return {
        "seconds": round(dur, 3),
        "lufs": round(full_lufs, 2) if full_lufs is not None else None,
        "lra": round(lra, 2) if lra is not None else None,
        "open_30s_lufs": round(open_norm_lufs, 2) if open_norm_lufs is not None else None,
        "worst_voice_band_rel_db": round(worst_rel_db, 2),
    }


def bgm_restraint_issues(
    metrics: dict,
    *,
    max_open_30s_lufs: float = MAX_OPEN_30S_LUFS,
    max_lra: float = MAX_BGM_LRA,
    max_voice_band_rel_db: float = MAX_VOICE_BAND_REL_DB,
) -> list[str]:
    """Return list of L08-restraint spectral/dynamic violations (empty list == pass)."""
    issues: list[str] = []
    open_lufs = metrics.get("open_30s_lufs")
    if open_lufs is not None and open_lufs > max_open_30s_lufs:
        issues.append(f"opening 0-30s too hot ({open_lufs:.2f} > {max_open_30s_lufs:.1f} LUFS)")
    lra = metrics.get("lra")
    if lra is not None and lra > max_lra:
        issues.append(f"dynamic range too wide (LRA {lra:.2f} > {max_lra:.1f} LU)")
    rel_db = metrics.get("worst_voice_band_rel_db")
    if rel_db is not None and rel_db > max_voice_band_rel_db:
        issues.append(f"1200-3500Hz voice-band intrusion ({rel_db:.2f} > {max_voice_band_rel_db:.1f} dB rel)")
    return issues


def build_music_payload(prompt_text):
    return {
        "contents": [{"role": "user", "parts": [{"text": prompt_text}]}],
        "generationConfig": {"responseModalities": ["AUDIO", "TEXT"]},
    }


def ext_from_mime(mime_type):
    m = (mime_type or "").lower()
    if "mpeg" in m or "mp3" in m:
        return ".mp3"
    if "wav" in m:
        return ".wav"
    if "ogg" in m:
        return ".ogg"
    if "flac" in m:
        return ".flac"
    return ".bin"


def call_lyria(
    api_key,
    model,
    prompt_text,
    timeout=240,
    retries=4,
    *,
    backend=DEFAULT_BACKEND,
    project=None,
    location=DEFAULT_VERTEX_LOCATION,
    token_provider=None,
):
    url = build_generate_content_url(model, backend=backend, project=project, location=location)
    payload = json.dumps(build_music_payload(prompt_text)).encode("utf-8")
    last_err = None
    force_refresh = False
    for attempt in range(1, retries + 1):
        headers = build_auth_headers(
            backend=backend,
            api_key=api_key,
            token_provider=token_provider,
            force_refresh=force_refresh,
        )
        force_refresh = False
        req = urllib.request.Request(url, data=payload, headers=headers, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            parts = data["candidates"][0]["content"]["parts"]
            audio_part = next((p["inlineData"] for p in parts if "inlineData" in p), None)
            text_parts = [p["text"] for p in parts if "text" in p]
            if not audio_part:
                raise RuntimeError(f"Lyria 未返回音频数据：{json.dumps(data, ensure_ascii=False)[:400]}")
            audio_bytes = base64.b64decode(audio_part["data"])
            mime = audio_part.get("mimeType", "audio/mpeg")
            return audio_bytes, mime, "\n".join(text_parts).strip()
        except (urllib.error.HTTPError, urllib.error.URLError, KeyError, IndexError, TimeoutError) as e:
            last_err = e
            detail = ""
            wait_s = 3.0 * attempt
            if isinstance(e, urllib.error.HTTPError):
                try:
                    detail = e.read().decode("utf-8", errors="replace")[:600]
                except Exception:
                    detail = ""
                if e.code == 401 and backend == "vertex" and token_provider is not None and attempt < retries:
                    force_refresh = True
                    wait_s = 1.0
                elif e.code in (400, 401, 402, 403, 404):
                    raise RuntimeError(f"Lyria API 错误 ({e.code}): {detail}") from e
                elif e.code == 429:
                    low = detail.lower()
                    if "perday" in low or "per day" in low or "daily" in low or "limit: 0" in low:
                        raise RuntimeError(f"Lyria 触发每日或零配额上限 (429): {detail}") from e
                    wait_s = parse_retry_delay(detail)
            if attempt < retries:
                print(f"[lyria retry {attempt}/{retries}] 遇 {last_err}，等待 {wait_s:.1f}s...", flush=True)
                time.sleep(wait_s)
            else:
                raise RuntimeError(f"Lyria 调用失败（已重试 {retries} 次）：{last_err} {detail}") from last_err


def probe_duration(path):
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(path)],
        text=True,
    ).strip()
    return float(out)


def mix_music_into_video(
    video_mp4,
    music_file,
    out_mp4,
    music_db=DEFAULT_BED_DB,
    fade_in=2.0,
    fade_out=2.8,
    target_bgm_lufs=DEFAULT_TARGET_BGM_LUFS,
    ffmpeg="ffmpeg",
):
    dur = probe_duration(video_mp4)
    fade_out_start = max(0.0, dur - fade_out)
    out_mp4 = Path(out_mp4)
    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    tmp_out = out_mp4.with_name(f".{out_mp4.stem}.mix-tmp{out_mp4.suffix or '.mp4'}")
    raw_lufs = measure_integrated_lufs(Path(music_file), ffmpeg=ffmpeg)
    norm_chain = ""
    if raw_lufs is not None and target_bgm_lufs is not None:
        gain = max(-12.0, min(12.0, float(target_bgm_lufs) - float(raw_lufs)))
        if abs(gain) >= 0.15:
            norm_chain = f",volume={gain:+.2f}dB,alimiter=limit=0.95:attack=5:release=50"
    fc = (
        f"[0:a]aformat=sample_rates=48000:channel_layouts=stereo,asplit=2[v][key];"
        f"[1:a]aformat=sample_rates=48000:channel_layouts=stereo{norm_chain},"
        f"aloop=loop=-1:size=2e+09,atrim=0:{dur:.3f},asetpts=N/SR/TB,"
        f"afade=t=in:st=0:d={fade_in:.2f},afade=t=out:st={fade_out_start:.3f}:d={fade_out:.2f},"
        f"{RESTRAINT_EQ_CHAIN},volume={music_db:+.1f}dB[bed];"
        f"[bed][key]{RESTRAINT_SIDECHAIN}[bg];"
        f"[v][bg]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[aout]"
    )
    try:
        subprocess.run(
            [
                ffmpeg, "-hide_banner", "-loglevel", "error", "-y",
                "-i", str(video_mp4),
                "-i", str(music_file),
                "-filter_complex", fc,
                "-map", "0:v:0",
                "-map", "[aout]",
                "-c:v", "copy",
                "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
                "-movflags", "+faststart",
                str(tmp_out),
            ],
            check=True,
        )
        tmp_out.replace(out_mp4)
    finally:
        if tmp_out.exists():
            tmp_out.unlink()
    return dur


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--out", required=True, type=Path, help="本地输出目录（如 local/music/l01）")
    p.add_argument("--model", default=DEFAULT_MODEL, help=f"Lyria 模型（默认 {DEFAULT_MODEL}，长轨可选 lyria-3-pro-preview / lyria-3.5）")
    p.add_argument("--prompt", default=DEFAULT_PROMPT, help="纯器乐配乐提示词")
    p.add_argument("--name", default="bgm", help="输出文件名前缀")
    p.add_argument("--music-file", type=Path, help="可选：跳过 API 直接使用本地已有配乐文件（如从 Gemini/AI Studio 网页版导出的 Lyria 音频）")
    p.add_argument("--music-json", type=Path, help="可选：按 intake/<id>/music.json 批量生成全部乐章 BGM（已存在的非空文件自动复用跳过）")
    p.add_argument("--force", action="store_true", help="配合 --music-json 强制覆盖重生成已有乐章")
    p.add_argument("--style-3b1b", action="store_true", help="强制附加 L08 极克制弱音毛毡钢琴/拨弦/无拉弓弦乐/无鼓点约束与自动频谱门禁")
    p.add_argument("--target-lufs", type=float, default=None, help=f"可选：将产出 BGM 透明线性归一至指定 LUFS（--style-3b1b 默认 {DEFAULT_TARGET_BGM_LUFS}）")
    p.add_argument("--min-seconds", type=float, default=0.0, help="可选：若生成时长低于该秒数则最多自动重试并保留最优轨（如 150）")
    p.add_argument("--max-tries", type=int, default=3, help="触发时长或频谱克制门禁时的最大自动重抽次数（默认 3）")
    p.add_argument("--backend", choices=("aistudio", "vertex"), default=DEFAULT_BACKEND, help="API 后端：aistudio（默认，GEMINI_API_KEY）或 vertex（Vertex AI / GCP 账单）")
    p.add_argument("--project", default=None, help="Vertex AI 使用的 GCP Project ID（缺省读取 VERTEX_PROJECT / GCP_PROJECT / gcloud config）")
    p.add_argument("--location", default=None, help=f"Vertex AI 区域（默认 {DEFAULT_VERTEX_LOCATION}）")
    p.add_argument("--mix-video", type=Path, help="可选：将配乐轻柔混入已渲染的带声母片 MP4")
    p.add_argument("--mix-out", type=Path, help="混音后输出的 MP4 路径")
    p.add_argument("--music-db", type=float, default=DEFAULT_BED_DB, help=f"配乐相对底噪衰减分贝（默认 {DEFAULT_BED_DB} dB，退居人声背后）")
    p.add_argument("--plan", action="store_true", help="仅打印计划，不发起网络请求")
    a = p.parse_args()

    load_dotenv(Path(__file__).resolve().parents[1] / ".env")
    vertex_project = None
    vertex_location = resolve_vertex_location(a.location)
    if a.backend == "vertex" and not a.music_file:
        vertex_project = resolve_vertex_project(a.project)

    def _effective_prompt(raw_p):
        return apply_3b1b_recipe(raw_p) if a.style_3b1b else raw_p

    if a.plan:
        extra = f" project={vertex_project} location={vertex_location}" if a.backend == "vertex" else ""
        print(f"backend={a.backend}{extra} model={a.model} out={a.out} name={a.name} music_db={a.music_db}dB target_lufs={a.target_lufs} style_3b1b={a.style_3b1b}")
        if a.music_json:
            cfg = json.loads(a.music_json.read_text(encoding="utf-8"))
            for t in cfg.get("tracks", []):
                print(f"- {Path(t['file']).name} ({t.get('role', '')}): {_effective_prompt(t['prompt'])[:100]}")
        else:
            print(f"prompt={_effective_prompt(a.prompt)}")
        return

    def _resolve_auth():
        if a.backend == "vertex":
            vertex_api_key = os.environ.get("VERTEX_API_KEY", "").strip() or None
            token_provider = None if vertex_api_key else VertexTokenProvider()
            return vertex_api_key, token_provider
        api_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
        if not api_key:
            p.exit(1, "缺少 GEMINI_API_KEY：请写入仓库根目录 .env 或设置环境变量\n")
        return api_key, None

    def _generate_one(api_key, token_provider, prompt_text, out_dir, stem):
        eff_prompt = _effective_prompt(prompt_text)
        eff_target_lufs = a.target_lufs if a.target_lufs is not None else (DEFAULT_TARGET_BGM_LUFS if a.style_3b1b else None)
        best = None
        max_tries = max(1, int(a.max_tries)) if (a.style_3b1b or (a.min_seconds and a.min_seconds > 0)) else 1
        for attempt in range(1, max_tries + 1):
            p_try = eff_prompt if attempt == 1 else (
                eff_prompt
                + " Keep 0-30s opening very soft and airy, flat steady dynamics, strictly muted felt piano and soft pizzicato ostinato only, ZERO solo lead melody or bowed strings, full ~3-minute continuous track."
            )
            audio_bytes, mime, notes = call_lyria(
                api_key,
                a.model,
                p_try,
                backend=a.backend,
                project=vertex_project,
                location=vertex_location,
                token_provider=token_provider,
            )
            ext = ext_from_mime(mime)
            out_dir.mkdir(parents=True, exist_ok=True)
            cand_path = out_dir / f".{stem}.try{attempt}{ext}"
            cand_path.write_bytes(audio_bytes)
            metrics = measure_bgm_restraint(cand_path, target_lufs=eff_target_lufs if eff_target_lufs is not None else DEFAULT_TARGET_BGM_LUFS)
            sec = metrics["seconds"]
            issues = bgm_restraint_issues(metrics) if a.style_3b1b else []
            meets_len = (not a.min_seconds) or (sec >= a.min_seconds)
            rank = (
                1 if (meets_len and not issues) else 0,
                -len(issues),
                1 if meets_len else 0,
                -max(0.0, (metrics.get("worst_voice_band_rel_db") or -20.0) - MAX_VOICE_BAND_REL_DB),
                sec,
            )
            if best is None or rank > best[0]:
                if best is not None and best[2].exists():
                    best[2].unlink()
                best = (rank, sec, cand_path, mime, notes, len(audio_bytes), metrics, issues)
            else:
                cand_path.unlink(missing_ok=True)
            if meets_len and not issues:
                break
            why = []
            if not meets_len:
                why.append(f"{sec:.1f}s < {a.min_seconds:.0f}s")
            why.extend(issues)
            print(f"[lyria gate {attempt}/{max_tries}] {stem}: {'; '.join(why)}，重抽更克制曲目...", flush=True)
        _, sec, best_tmp, mime, notes, nbytes, metrics, issues = best
        ext = ext_from_mime(mime)
        music_path = out_dir / f"{stem}{ext}"
        best_tmp.replace(music_path)
        if eff_target_lufs is not None:
            lufs = normalize_audio_file(music_path, target_lufs=eff_target_lufs)
            nbytes = music_path.stat().st_size
            metrics = measure_bgm_restraint(music_path, target_lufs=eff_target_lufs)
            sec = metrics["seconds"]
        else:
            lufs = metrics.get("lufs")
        if issues:
            print(f"[lyria gate warn] {stem}: 保留最优候选（仍有提示：{'; '.join(issues)}）", flush=True)
        return music_path, sec, nbytes, mime, notes, lufs, metrics

    if a.music_json:
        cfg = json.loads(a.music_json.read_text(encoding="utf-8"))
        tracks = cfg.get("tracks") or []
        if not tracks:
            p.exit(1, f"{a.music_json} 缺少 tracks 列表\n")
        api_key, token_provider = _resolve_auth()
        a.out.mkdir(parents=True, exist_ok=True)
        records = []
        for t in tracks:
            target_name = Path(t["file"]).name
            stem = Path(target_name).stem
            target_path = a.out / target_name
            if target_path.is_file() and target_path.stat().st_size > 0 and not a.force:
                seconds = probe_duration(target_path)
                print(f"[lyria reuse] {target_path} ({seconds:.2f}s, {target_path.stat().st_size:,} B)", flush=True)
                records.append({
                    "role": t.get("role", stem),
                    "file": target_path.name,
                    "acts": t.get("acts", []),
                    "seconds": round(seconds, 3),
                    "bytes": target_path.stat().st_size,
                    "reused": True,
                })
                continue
            music_path, seconds, nbytes, mime, notes, lufs, metrics = _generate_one(api_key, token_provider, t["prompt"], a.out, stem)
            lufs_tag = f", {lufs:.1f} LUFS" if lufs is not None else ""
            print(
                f"[lyria] {music_path} ({seconds:.2f}s, {nbytes:,} B, {mime}{lufs_tag}, "
                f"open30={metrics.get('open_30s_lufs')}, LRA={metrics.get('lra')}, voxRel={metrics.get('worst_voice_band_rel_db')}dB)",
                flush=True,
            )
            records.append({
                "role": t.get("role", stem),
                "file": music_path.name,
                "acts": t.get("acts", []),
                "mime_type": mime,
                "seconds": round(seconds, 3),
                "bytes": nbytes,
                "lufs": round(lufs, 2) if lufs is not None else None,
                "restraint": metrics,
                "notes": notes,
                "reused": False,
            })
        manifest = {
            "engine": "gemini-lyria",
            "backend": a.backend,
            "model": a.model,
            "style_3b1b": bool(a.style_3b1b),
            "target_lufs": a.target_lufs if a.target_lufs is not None else (DEFAULT_TARGET_BGM_LUFS if a.style_3b1b else None),
            "tracks": records,
        }
        (a.out / "music-manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        return

    if a.music_file:
        music_path = a.music_file.resolve()
        if not music_path.is_file():
            p.exit(1, f"找不到本地配乐文件：{music_path}\n")
    else:
        api_key, token_provider = _resolve_auth()
        music_path, seconds, nbytes, mime, notes, lufs, metrics = _generate_one(api_key, token_provider, a.prompt, a.out, a.name)
        manifest = {
            "engine": "gemini-lyria",
            "backend": a.backend,
            "model": a.model,
            "prompt": _effective_prompt(a.prompt),
            "mime_type": mime,
            "file": music_path.name,
            "bytes": nbytes,
            "seconds": round(seconds, 3),
            "lufs": round(lufs, 2) if lufs is not None else None,
            "restraint": metrics,
            "notes": notes,
        }
        (a.out / "music-manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        lufs_tag = f", {lufs:.1f} LUFS" if lufs is not None else ""
        print(f"[lyria] {music_path} ({seconds:.2f}s, {nbytes:,} B, {mime}{lufs_tag})")

    if a.mix_video:
        target = a.mix_out or a.mix_video.with_name(a.mix_video.stem + "-bgm.mp4")
        dur = mix_music_into_video(a.mix_video, music_path, target, music_db=a.music_db)
        print(f"[mix] {target} ({dur:.2f}s, bgm={a.music_db:+.1f}dB)")


if __name__ == "__main__":
    main()
