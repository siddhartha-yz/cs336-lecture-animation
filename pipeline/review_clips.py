#!/usr/bin/env python3
"""Split a rendered MP4 into <10 MB 720p/24fps review clips for Gemini multimodal PR review."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from fractions import Fraction
import json
import math
from pathlib import Path
import re
import subprocess
import tempfile

FPS = 24
MAX_SECONDS = 340
MAX_BYTES = 10_000_000


def probe(path):
    return json.loads(
        subprocess.check_output(
            ["ffprobe", "-v", "error", "-show_format", "-show_streams", "-show_chapters", "-of", "json", str(path)],
            text=True,
        )
    )


def snap(t):
    return Fraction(round(12 * t), 12)


def clock(t):
    ms = round(1000 * t)
    m, r = divmod(ms, 60_000)
    s, ms = divmod(r, 1000)
    return f"{m:02}m{s:02}.{ms:03}s"


def parse_srt_gaps(srt_text, duration):
    def to_sec(t):
        h, m, s, ms = map(int, re.split(r"[:,]", t))
        return Fraction(3600 * h + 60 * m + s) + Fraction(ms, 1000)

    valid = re.findall(r"(\d\d:\d\d:\d\d,\d{3})\s+-->\s+(\d\d:\d\d:\d\d,\d{3})", srt_text)
    pairs = [(to_sec(a), to_sec(b)) for a, b in valid]
    if not pairs or not Fraction(4, 5) * duration < pairs[-1][1] < duration + 2:
        return []
    return [(snap((e + s) / 2), s - e) for ((_, e), (s, _)) in zip(pairs, pairs[1:]) if s - e >= Fraction(1, 10)]


def plan_cuts(duration, chapters=(), gaps=(), limit=MAX_SECONDS):
    duration = Fraction(duration)
    if duration <= 0:
        raise ValueError("视频时长必须大于 0")
    if duration <= limit:
        return [(Fraction(0), duration)]
    positions = [Fraction(0)]
    total = math.ceil(duration / limit)
    for left in range(total, 1, -1):
        start = positions[-1]
        ideal = start + (duration - start) / left
        lo = max(start + 60, duration - (left - 1) * limit)
        hi = min(start + limit, duration - (left - 1) * 60)
        if lo > hi:
            lo = max(start + 1, duration - (left - 1) * limit)
            hi = min(start + limit, duration - (left - 1))
        on_chapter = [t for t in chapters if lo <= t <= hi and abs(t - ideal) <= 80]
        on_pause = [(t, d) for t, d in gaps if lo <= t <= hi and abs(t - ideal) <= 14]
        if on_chapter:
            picked = min(on_chapter, key=lambda t: abs(t - ideal))
        elif on_pause:
            picked = min(on_pause, key=lambda td: abs(td[0] - ideal) - min(2, td[1]) * 3)[0]
        else:
            picked = snap(ideal)
            if picked < lo:
                picked = Fraction(math.ceil(12 * lo), 12)
            if picked > hi:
                picked = Fraction(math.floor(12 * hi), 12)
        if not lo <= picked <= hi:
            raise ValueError("无法在 1/12 秒帧网格上找到合法切点")
        positions.append(picked)
    positions.append(duration)
    return list(zip(positions, positions[1:]))


def _probe_nvenc(ffmpeg_bin):
    try:
        out = subprocess.check_output([ffmpeg_bin, "-hide_banner", "-encoders"], text=True, stderr=subprocess.DEVNULL)
        if "h264_nvenc" not in out:
            return False
        # NVENC requires frame width >= 145px; use 256x144 (128x72 fails on GeForce drivers).
        test = subprocess.run(
            [ffmpeg_bin, "-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "color=c=black:s=256x144:d=0.1",
             "-c:v", "h264_nvenc", "-f", "null", "-"],
            capture_output=True,
        )
        if test.returncode == 0:
            return True
        # Minimal Remotion bundled ffmpeg omits lavfi:color; verify via encoder listing + GPU device access
        if "compositor-linux-x64-gnu" in str(ffmpeg_bin):
            return Path("/dev/nvidiactl").exists()
    except Exception:
        pass
    return False


def _has_scale_cuda(ffmpeg_bin):
    try:
        out = subprocess.check_output([ffmpeg_bin, "-hide_banner", "-filters"], text=True, stderr=subprocess.DEVNULL)
        return "scale_cuda" in out
    except Exception:
        return False


def resolve_ffmpeg_and_encoder(ffmpeg, requested, root=None):
    if requested == "x264":
        return ffmpeg, "x264"
    candidates = [ffmpeg]
    repo_root = Path(root) if root else Path(__file__).resolve().parents[1]
    for bundled in sorted((repo_root / "lectures").glob("*/node_modules/@remotion/compositor-linux-x64-gnu/ffmpeg")):
        candidates.append(str(bundled))
    for cand in candidates:
        if _probe_nvenc(cand):
            return cand, "nvenc"
    return ffmpeg, ("nvenc" if requested == "nvenc" else "x264")


def detect_encoder(ffmpeg, requested):
    if requested != "auto":
        return requested
    _, enc = resolve_ffmpeg_and_encoder(ffmpeg, requested)
    return enc


def measure(path, window):
    data = probe(path)
    kinds = {s["codec_type"]: s for s in data["streams"]}
    vid = kinds["video"]
    aud = kinds.get("audio")
    fmt = data["format"]
    size = path.stat().st_size
    if (vid["codec_name"], vid["width"], vid["height"], vid["avg_frame_rate"]) != ("h264", 1280, 720, "24/1"):
        raise ValueError(f"{path.name}: 预期 1280x720 24fps H.264")
    if vid["pix_fmt"] != "yuv420p":
        raise ValueError(f"{path.name}: 预期 yuv420p")
    if size >= MAX_BYTES:
        raise ValueError(f"{path.name}: {size:,} bytes 超出 10MB 上限")
    if abs(float(fmt["duration"]) - float(window)) > 0.15:
        raise ValueError(f"{path.name}: 实际时长 {fmt['duration']}s 与预期 {float(window):.3f}s 偏差过大")
    return {
        "bytes": size,
        "seconds": round(float(fmt["duration"]), 3),
        "video_kbps": round(float(vid.get("bit_rate", 0)) / 1000, 1),
        "audio_kbps": round(float(aud.get("bit_rate", 0)) / 1000, 1) if aud else 0.0,
        "total_kbps": round(float(fmt.get("bit_rate", 0)) / 1000, 1),
    }


def encode_clip(job, ffmpeg, encoder, has_audio):
    part, src, target, start, end = job
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".clip-", dir=target.parent) as tmp:
        tmp = Path(tmp)
        cmd = ["nice", "-n", "10", ffmpeg, "-hide_banner", "-loglevel", "error", "-nostdin", "-y"]
        use_cuda_scale = encoder == "nvenc" and _has_scale_cuda(ffmpeg)
        if use_cuda_scale:
            cmd += ["-hwaccel", "cuda", "-hwaccel_output_format", "cuda", "-threads", "3"]
        else:
            cmd += ["-filter_threads", "2", "-threads", "4"]
        cmd += [
            "-ss", f"{float(start):.9f}",
            "-i", str(src),
            "-t", f"{float(end - start):.9f}",
            "-map", "0:v:0",
            "-map_metadata", "-1",
            "-map_chapters", "-1",
        ]
        out = tmp / "clip.mp4"
        tail = (["-map", "0:a:0", "-c:a", "aac", "-b:a", "64k", "-ar", "48000"] if has_audio else ["-an"]) + [
            "-movflags", "+faststart", str(out)
        ]
        if encoder == "nvenc":
            vf = (
                "fps=24:start_time=0,scale_cuda=1280:720:interp_algo=lanczos:format=yuv420p"
                if use_cuda_scale
                else "fps=24:start_time=0,scale=1280:720:flags=lanczos,format=yuv420p,setsar=1"
            )
            cmd += [
                "-vf", vf,
                "-c:v", "h264_nvenc", "-preset", "p4", "-rc", "cbr",
                "-b:v", "155k", "-maxrate", "155k", "-bufsize", "620k",
                "-g", "120", "-bf", "3",
            ]
            subprocess.run(cmd + tail, check=True)
        else:
            cmd += [
                "-vf", "fps=24:start_time=0,scale=1280:720:flags=lanczos,setsar=1",
                "-c:v", "libx264", "-pix_fmt", "yuv420p", "-threads", "4", "-preset", "medium",
                "-b:v", "155k", "-maxrate", "260k", "-bufsize", "780k", "-g", "120",
                "-passlogfile", str(tmp / "x264"),
            ]
            subprocess.run(cmd + ["-pass", "1", "-an", "-f", "null", "/dev/null"], check=True)
            subprocess.run(cmd + ["-pass", "2"] + tail, check=True)
        info = measure(out, end - start)
        out.replace(target)
    print(f"{target.name}  {info['bytes']:,} B  {info['total_kbps']:.1f} kb/s", flush=True)
    return {
        "part": part,
        "source": src.name,
        "file": target.name,
        "source_in": round(float(start), 3),
        "source_out": round(float(end), 3),
        **info,
    }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--input", required=True, type=Path, help="本地渲染的源 MP4 文件")
    p.add_argument("--out", required=True, type=Path, help="审片切片输出目录（如 local/review-clips/l01）")
    p.add_argument("--srt", type=Path, help="可选字幕文件，优先在口播停顿处切分")
    p.add_argument("--ffmpeg", default="ffmpeg")
    p.add_argument("--encoder", choices=("auto", "x264", "nvenc"), default="auto")
    p.add_argument("--workers", type=int, default=4)
    p.add_argument("--max-seconds", type=int, default=MAX_SECONDS)
    p.add_argument("--plan", action="store_true", help="只输出切分计划，不执行转码")
    a = p.parse_args()

    src = a.input.resolve()
    data = probe(src)
    duration = Fraction(data["format"]["duration"])
    has_audio = any(s["codec_type"] == "audio" for s in data["streams"])
    raw_chapters = [snap(Fraction(c["start_time"])) for c in data.get("chapters", [])]
    chapters = []
    for t in raw_chapters:
        if t > 0 and (not chapters or t - chapters[-1] > 12):
            chapters.append(t)
    gaps = parse_srt_gaps(a.srt.read_text(encoding="utf-8-sig"), duration) if a.srt and a.srt.is_file() else []
    windows = plan_cuts(duration, chapters=chapters, gaps=gaps, limit=a.max_seconds)
    print(f"{src.name} -> {len(windows)} 片段: " + ", ".join(f"{clock(t)}..{clock(s)}" for t, s in windows))
    if a.plan:
        return

    ff_bin, encoder = resolve_ffmpeg_and_encoder(a.ffmpeg, a.encoder)
    stem = src.stem
    jobs = [
        (idx, src, a.out / f"{stem}-p{idx:02}_{clock(t)}-{clock(s)}.mp4", t, s)
        for idx, (t, s) in enumerate(windows, 1)
    ]
    with ThreadPoolExecutor(max_workers=a.workers) as pool:
        results = list(pool.map(lambda j: encode_clip(j, ff_bin, encoder, has_audio), jobs))
    index_path = a.out / "review-index.json"
    index_path.write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"完成 {len(results)} 段（encoder={encoder}，最大 {max(r['bytes'] for r in results):,} B）-> {index_path}")


if __name__ == "__main__":
    main()
