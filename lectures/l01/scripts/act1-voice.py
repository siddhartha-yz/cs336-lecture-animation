#!/usr/bin/env python3
"""Place the eight signed cue WAVs and the silent OP on the 48 kHz edit grid."""
import argparse
from array import array
import json
import math
import subprocess
from pathlib import Path
import sys
import wave

ROOT = Path(__file__).resolve().parents[1]


def assemble(voice, target):
    cut = json.loads((ROOT / "src/data/cut.json").read_text())
    manifest = json.loads((voice / "voice-manifest.json").read_text())
    cues = {c["id"]: c for c in manifest["cues"]}
    rate = 48000
    with wave.open(str(target), "wb") as output:
        output.setparams((1, 2, rate, 0, "NONE", "not compressed"))
        for row in cut["scenes"]:
            size = row["frames"] * (rate // cut["fps"])
            if row["kind"] == "op":
                output.writeframesraw(bytes(2 * size))
                continue
            with wave.open(str(voice / cues[row["id"]]["wav"]), "rb") as source:
                if (source.getnchannels(), source.getsampwidth(), source.getframerate(), source.getcomptype()) != (1, 2, rate, "NONE"):
                    raise ValueError(row["id"] + ": expected 48 kHz mono PCM16")
                count = source.getnframes()
                if abs(size - count) >= rate // cut["fps"]:
                    raise ValueError(row["id"] + ": WAV and signed cue differ by at least one frame")
                pcm = source.readframes(count)
                if count > size:
                    # The manifest rounds cumulative frame boundaries. Only discard
                    # sub-frame room tone; never trim a word to fit a different take.
                    tail = array("h")
                    tail.frombytes(pcm[2*size:])
                    if sys.byteorder != "little":
                        tail.byteswap()
                    if max(map(abs, tail)) > 104:  # -50 dBFS
                        raise ValueError(row["id"] + ": non-quiet samples would be trimmed")
                output.writeframesraw(pcm[:2*size] + bytes(2*max(0, size-count)))


def verify(voice, master):
    cut = json.loads((ROOT / "src/data/cut.json").read_text())
    ref = json.loads((voice / "voice-manifest.json").read_text())
    cues = {c["id"]: c for c in ref["cues"]}
    data = subprocess.check_output(["ffmpeg", "-v", "error", "-nostdin", "-i", str(master),
                                    "-map", "0:a:0", "-c:a", "pcm_s16le", "-f", "s16le", "-"])
    heard = array("h")
    heard.frombytes(data)
    if sys.byteorder != "little":
        heard.byteswap()
    at = 0
    for row in cut["scenes"]:
        n = row["frames"] * 800
        if len(heard) < at + n:
            raise ValueError("AAC ended before " + row["id"])
        if row["kind"] == "op":
            peak = max(map(abs, heard[at:at+n]))
            if peak > 32:  # below -60 dBFS including AAC's boundary windows
                raise ValueError("Audio in silent OP: " + str(peak))
            print(f"OP: {n} samples, decoded peak {peak}/32768")
        else:
            with wave.open(str(voice / cues[row["id"]]["wav"]), "rb") as w:
                ref_pcm = array("h")
                ref_pcm.frombytes(w.readframes(min(n, w.getnframes())))
                if sys.byteorder != "little":
                    ref_pcm.byteswap()
            # No shift search: a cut one frame early or late must fail.
            x, y = ref_pcm[::6], heard[at:at+len(ref_pcm):6]
            xy = sum(u*v for u, v in zip(x, y))
            corr = xy / math.sqrt(sum(u*u for u in x) * sum(v*v for v in y))
            if corr < .98:
                raise ValueError(f"{row['id']}: zero-lag correlation {corr:.4f}")
            print(f"{row['id']}: r = {corr:.5f}")
        at += n


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("voice", type=Path)
    p.add_argument("output", type=Path)
    p.add_argument("--verify", action="store_true", help="compare the decoded review MP4 with each locked source")
    args = p.parse_args()
    (verify if args.verify else assemble)(args.voice, args.output)
