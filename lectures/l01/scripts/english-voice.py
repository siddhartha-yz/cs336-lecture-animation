#!/usr/bin/env python3
"""Use the signed English PCM unchanged, from the edit's first native cue sample."""
import argparse
from array import array
import json
import math
from pathlib import Path
import subprocess
import sys
import wave
from edit_clock import read_edit, picture_frames

RATE, SPF = 48000, 800

def audio_plan(voice, edition):
    cut = read_edit(edition=edition)
    rows = cut["scenes"]
    manifest = json.loads((voice / "voice-manifest.json").read_text())
    cues = manifest["cues"]
    first = next(i for i,c in enumerate(cues) if c["id"] == rows[0]["id"])
    # end_s/start_s are only reported to 1 ms. WAV lengths give the exact seams.
    selected, offset = [], 0
    for i,c in enumerate(cues[:first+len(rows)]):
        with wave.open(str(voice / c["wav"])) as w:
            if w.getparams()[:3] != (1, 2, RATE):
                raise ValueError(c["id"] + ": expected mono 48 kHz PCM16")
            n = w.getnframes()
            if abs(n - c["frames"]*SPF) >= SPF:
                raise ValueError(c["id"] + ": cue WAV differs by a frame")
            if i < first:
                offset += n
            else:
                selected.append((c["id"],n))
    if [r["id"] for r in rows] != [s for s,_ in selected]:
        raise ValueError("WAV order differs from review edit")
    return voice / manifest["full_wav"], offset, selected, sum(map(picture_frames,rows))*SPF

def samples(data):
    x=array("h")
    x.frombytes(data)
    if sys.byteorder!="little":
        x.byteswap()
    return x

def process(voice, target, edition, verify):
    path, offset, cues, total = audio_plan(voice,edition)
    with wave.open(str(path)) as full:
        if full.getparams()[:3] != (1,2,RATE) or full.getnframes() != offset+sum(n for _,n in cues):
            raise ValueError("Full recording does not match the native cue seams")
        full.setpos(offset)
        pad=total-(full.getnframes()-offset)
        if abs(pad-90*SPF) >= SPF:
            raise ValueError("Picture and signed samples differ by more than the closing hold")
        if not verify:
            with wave.open(str(target),"wb") as out:
                out.setparams((1,2,RATE,0,"NONE","not compressed"))
                for name,n in cues:
                    pcm=full.readframes(n)
                    with wave.open(str(voice/"cues"/(name+".wav"))) as w:
                        if w.readframes(n) != pcm:
                            raise ValueError(name+": cue and full track differ on this native seam")
                    out.writeframesraw(pcm)
                out.writeframesraw(bytes(2*pad))
            return
        decoded=samples(subprocess.check_output(["ffmpeg","-v","error","-nostdin","-i",str(target),
            "-map","0:a:0","-c:a","pcm_s16le","-f","s16le","-"]))
        if len(decoded)<total:
            raise ValueError("AAC ended before the closing hold")
        at=0
        for name,n in cues:
            x=samples(full.readframes(n))[::6]; y=decoded[at:at+n:6]
            r=sum(i*j for i,j in zip(x,y))/math.sqrt(sum(i*i for i in x)*sum(j*j for j in y))
            if r<.98:
                raise ValueError(f"{name}: AAC differs at its native sample offset (r={r:.5f})")
            print(f"{name}: r={r:.5f}")
            at+=n
        peak=max(map(abs,decoded[at+1024:total]))
        if peak>32:
            raise ValueError("Unexpected sound during closing hold")
        print(f"Silent tail: {pad} samples; decoded peak after AAC boundary = {peak}/32768")

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('voice',type=Path);p.add_argument('output',type=Path)
    p.add_argument('--edit',required=True,choices=['act4','full']);p.add_argument('--verify',action='store_true')
    a=p.parse_args();process(a.voice,a.output,a.edit,a.verify)
