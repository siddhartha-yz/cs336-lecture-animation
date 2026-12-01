#!/usr/bin/env python3
"""Place the signed WAVs for one review edit on its 48 kHz grid."""
import argparse
from array import array
import json
import math
import subprocess
from pathlib import Path
import sys
import wave

from edit_clock import read_edit


def assemble(voice, target, edition="act1"):
    cut = read_edit(edition=edition)
    manifest = json.loads((voice / "voice-manifest.json").read_text())
    cues = {c["id"]: c for c in manifest["cues"]}
    rate = 48000
    # Acts 2 and 3 are consecutive cuts from the same take. A non-silent tail
    # straddles a rounded video boundary: preserve all its PCM in order.
    continuous = edition == "act2-3"
    grid_end = 0
    with wave.open(str(target), "wb") as output:
        output.setparams((1, 2, rate, 0, "NONE", "not compressed"))
        for row in cut["scenes"]:
            size = row["frames"] * (rate // cut["fps"])
            grid_end += size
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
                if continuous:
                    output.writeframesraw(pcm)
                    if abs(output.getnframes() - grid_end) >= rate // cut["fps"]:
                        raise ValueError(row["id"] + ": source boundary drifts a full video frame")
                    continue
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
        if continuous:
            pad = grid_end - output.getnframes()
            if not 0 <= pad < rate // cut["fps"]:
                raise ValueError("Continuous take does not fit the review cut")
            output.writeframesraw(bytes(2 * pad))
            print(f"Joined all source samples; {pad} silent samples at the tail.")


def verify(voice, master, edition="act1"):
    cut = read_edit(edition=edition)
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
                if edition == "act2-3":
                    n = w.getnframes()  # signed, native seam; no shift search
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
    p.add_argument("--edit", choices=["act1", "act2-3"], default="act1")
    args = p.parse_args()
    (verify if args.verify else assemble)(args.voice, args.output, args.edit)
