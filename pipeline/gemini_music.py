#!/usr/bin/env python3
"""Generate restrained 3B1B-style instrumental background music via Gemini Lyria REST API (stdlib only)."""
import argparse
import base64
import json
import os
from pathlib import Path
import subprocess
import sys
import urllib.error
import urllib.request

from gemini_tts import API_BASE, load_dotenv

DEFAULT_MODEL = "lyria-3-clip-preview"
DEFAULT_PROMPT = (
    "Minimalist, restrained instrumental background music inspired by 3Blue1Brown mathematics explainers. "
    "Warm felt piano arpeggios, soft muted cello harmonic bed, subtle pulse at 84 BPM, D minor. "
    "Clean, calm, scholarly, spacious enough to sit quietly underneath a professor's spoken lecture. "
    "Purely instrumental, no vocals, no lyrics, no drums, no sudden loud swells."
)


def build_music_payload(prompt_text):
    return {
        "contents": [{"parts": [{"text": prompt_text}]}],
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


def call_lyria(api_key, model, prompt_text, timeout=180):
    url = f"{API_BASE}/{model}:generateContent"
    payload = json.dumps(build_music_payload(prompt_text)).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", errors="replace")[:600]
        raise RuntimeError(f"Lyria API 错误 ({e.code}): {detail}") from e
    parts = data["candidates"][0]["content"]["parts"]
    audio_part = next((p["inlineData"] for p in parts if "inlineData" in p), None)
    text_parts = [p["text"] for p in parts if "text" in p]
    if not audio_part:
        raise RuntimeError(f"Lyria 未返回音频数据：{json.dumps(data, ensure_ascii=False)[:400]}")
    audio_bytes = base64.b64decode(audio_part["data"])
    mime = audio_part.get("mimeType", "audio/mpeg")
    return audio_bytes, mime, "\n".join(text_parts).strip()


def probe_duration(path):
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(path)],
        text=True,
    ).strip()
    return float(out)


def mix_music_into_video(video_mp4, music_file, out_mp4, music_db=-20.0, fade_in=1.2, fade_out=2.2, ffmpeg="ffmpeg"):
    dur = probe_duration(video_mp4)
    fade_out_start = max(0.0, dur - fade_out)
    out_mp4 = Path(out_mp4)
    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    tmp_out = out_mp4.with_name(f".{out_mp4.stem}.mix-tmp{out_mp4.suffix or '.mp4'}")
    # Loop music cleanly if clip is shorter than video, apply gentle ducked gain + fade in/out, mix with original narration.
    fc = (
        f"[1:a]aloop=loop=-1:size=2e+09,atrim=0:{dur:.3f},asetpts=N/SR/TB,"
        f"volume={music_db:+.1f}dB,afade=t=in:st=0:d={fade_in:.2f},"
        f"afade=t=out:st={fade_out_start:.3f}:d={fade_out:.2f}[bgm];"
        f"[0:a][bgm]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[aout]"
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
    p.add_argument("--mix-video", type=Path, help="可选：将配乐轻柔混入已渲染的带声母片 MP4")
    p.add_argument("--mix-out", type=Path, help="混音后输出的 MP4 路径")
    p.add_argument("--music-db", type=float, default=-20.0, help="配乐相对底噪衰减分贝（默认 -20 dB，保证不抢人声）")
    p.add_argument("--plan", action="store_true", help="仅打印计划，不发起网络请求")
    a = p.parse_args()

    if a.plan:
        print(f"model={a.model} out={a.out} name={a.name} music_db={a.music_db}dB")
        print(f"prompt={a.prompt}")
        return

    if a.music_file:
        music_path = a.music_file.resolve()
        if not music_path.is_file():
            p.exit(1, f"找不到本地配乐文件：{music_path}\n")
    else:
        load_dotenv(Path(__file__).resolve().parents[1] / ".env")
        api_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
        if not api_key:
            p.exit(1, "缺少 GEMINI_API_KEY：请写入仓库根目录 .env 或设置环境变量\n")

        audio_bytes, mime, notes = call_lyria(api_key, a.model, a.prompt)
        ext = ext_from_mime(mime)
        a.out.mkdir(parents=True, exist_ok=True)
        music_path = a.out / f"{a.name}{ext}"
        music_path.write_bytes(audio_bytes)
        seconds = probe_duration(music_path)
        manifest = {
            "engine": "gemini-lyria",
            "model": a.model,
            "prompt": a.prompt,
            "mime_type": mime,
            "file": music_path.name,
            "bytes": len(audio_bytes),
            "seconds": round(seconds, 3),
            "notes": notes,
        }
        (a.out / "music-manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"[lyria] {music_path} ({seconds:.2f}s, {len(audio_bytes):,} B, {mime})")

    if a.mix_video:
        target = a.mix_out or a.mix_video.with_name(a.mix_video.stem + "-bgm.mp4")
        dur = mix_music_into_video(a.mix_video, music_path, target, music_db=a.music_db)
        print(f"[mix] {target} ({dur:.2f}s, bgm={a.music_db:+.1f}dB)")


if __name__ == "__main__":
    main()
