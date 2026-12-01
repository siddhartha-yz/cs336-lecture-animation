#!/usr/bin/env python3
"""Check the encoded edit's burned caption edges in the phone-size safe area."""
import argparse
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
W, H = 480, 45  # bottom 180 lines of the 1920x1080 master, at quarter scale


def inspect(path, cut_file=ROOT / "src/data/pilot.json"):
    cut = json.loads(cut_file.read_text())
    subtitles, mids, total = {}, set(), 0
    for shot in cut["scenes"]:
        for a, b, text in shot["captions"]:
            mids.add(total + (a+b)//2)
            for f in range(a, b):
                subtitles[total + f] = text
        total += shot["frames"]

    cmd = ["ffmpeg", "-nostdin", "-v", "error", "-i", str(path), "-map", "0:v:0",
           "-vf", "crop=iw:180:0:900,scale=480:45:flags=area,format=gray",
           "-fps_mode", "passthrough", "-threads", "1", "-f", "rawvideo", "-"]
    # The stage ends at y=890. Any bright ink in this crop must be the subtitle.
    mask = bytes(255 if x >= 40 else 0 for x in range(256))
    with subprocess.Popen(cmd, stdout=subprocess.PIPE) as proc:
        try:
            for f in range(total):
                frame = proc.stdout.read(W * H)
                if len(frame) != W * H:
                    raise ValueError(f"视频提前结束：f{f}")
                ink = frame.translate(mask)
                if (255 in ink) != (f in subtitles):
                    raise ValueError(f"f{f} 压印入退帧不符：{subtitles.get(f, '应无字幕')}")
                if f in mids:
                    pts = [divmod(i, W) for i, v in enumerate(ink) if v]
                    ys, xs = zip(*pts)
                    # At 480px, safe x=5–95%, original y=930..1060.
                    if min(xs) < 24 or max(xs) >= 456 or min(ys) < 7 or max(ys) >= 40:
                        raise ValueError(f"f{f} 字幕墨迹越界：{subtitles[f]}")
            if proc.stdout.read(1):
                raise ValueError("视频帧数超过镜表")
        finally:
            proc.stdout.close()
        if proc.wait():
            raise ValueError("FFmpeg 未能完整解码样片")
    print(f"{total} 个实际视频帧；{len(mids)} 条压印字幕逐帧入退吻合，480px 字幕墨迹在安全区内。")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("preview", type=Path)
    parser.add_argument("--cut", type=Path, default=ROOT / "src/data/pilot.json",
                        help="镜表；旧入口默认使用两镜 pilot.json")
    args = parser.parse_args()
    inspect(args.preview, args.cut)
