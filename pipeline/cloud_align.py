#!/usr/bin/env python3
"""Cloud-first word & clause 60fps timestamp generator (replaces heavy local Whisper models).

Generates a compact, pure-JSON `intake/<id>/word-timings.json` (~50-90 KB, zero audio bytes)
so Codex Cloud containers and local Codex workers can align animation cues and Chinese captions
to exact 60fps frames without EVER loading multi-GB local Whisper / PyTorch ASR models.

Modes:
  - `gemini`: Uses Gemini Cloud multimodal audio API (`GEMINI_API_KEY`) for exact word timestamps.
  - `energy`: Zero-RAM (<15 MB) stdlib WAV speech-energy pause detector + syllable-weighted alignment.
  - `proportional`: Pure-text fallback when local WAVs are unavailable (CI / cloud-only checks).
  - `auto` (default): Uses `gemini` when `GEMINI_API_KEY` is set and WAVs exist, else `energy`
    when local WAVs exist, else `proportional`.
"""
import argparse
import base64
import json
import math
import os
from pathlib import Path
import re
import struct
import sys
import urllib.error
import urllib.request
import wave

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_GEMINI_MODEL = "gemini-2.5-flash"
EN_CLAUSE_SPLIT_RE = re.compile(r"(?<=[.!?;:,\u2014])\s+")
ZH_CLAUSE_SPLIT_RE = re.compile(r"(?<=[。！？；，：、])")
WORD_RE = re.compile(r"[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*")


def load_dotenv_var(name: str, root: Path = ROOT) -> str:
    val = os.environ.get(name, "").strip()
    if val:
        return val
    env_file = root / ".env"
    if not env_file.is_file():
        return ""
    for raw in env_file.read_text(encoding="utf-8", errors="ignore").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        if k.strip() == name:
            v = v.strip().strip('"').strip("'")
            if v:
                return v
    return ""


def load_manifest(lecture_id: str, root: Path = ROOT) -> tuple[dict, Path]:
    lec = lecture_id.lower()
    for cand in (
        root / "local" / "voice" / lec / "voice-manifest.json",
        root / "intake" / lec / "voice-manifest.json",
    ):
        if cand.is_file():
            return json.loads(cand.read_text(encoding="utf-8")), cand
    raise FileNotFoundError(f"未找到 {lec} 的 voice-manifest.json（请先完成 TTS 定轨或 sync-manifest）")


def _syllable_weight(word: str) -> float:
    w = re.sub(r"[^a-zA-Z0-9]", "", word).lower()
    if not w:
        return 1.0
    if w.isdigit():
        return max(1.5, 1.1 * len(w))
    vowels = re.findall(r"[aeiouy]+", w)
    return float(max(1, len(vowels))) + 0.15 * len(w)


def _split_zh_sub_chunks(sub: str, max_chars: int = 24) -> list[str]:
    """Split Chinese subtitle verbatim into natural display windows (join == sub)."""
    if not sub:
        return []
    raw_parts = [p for p in ZH_CLAUSE_SPLIT_RE.split(sub) if p]
    if not raw_parts:
        raw_parts = [sub]
    chunks: list[str] = []
    for part in raw_parts:
        if len(part) <= max_chars:
            if chunks and len(chunks[-1]) + len(part) <= max_chars and not chunks[-1].endswith(("。", "！", "？")):
                chunks[-1] += part
            else:
                chunks.append(part)
        else:
            # Split overly long clause cleanly into balanced halves without dropping any character
            n_pieces = math.ceil(len(part) / max_chars)
            step = math.ceil(len(part) / n_pieces)
            for i in range(0, len(part), step):
                chunks.append(part[i : i + step])
    return chunks


def extract_speech_envelope(wav_path: Path, fps: int = 60) -> list[float]:
    """Read 16-bit mono/stereo PCM WAV using stdlib only (<15 MB RAM) and compute per-frame normalized RMS."""
    with wave.open(str(wav_path), "rb") as wf:
        ch = wf.getnchannels()
        sw = wf.getsampwidth()
        sr = wf.getframerate()
        n_frames = wf.getnframes()
        raw = wf.readframes(n_frames)
    if sw != 2 or n_frames == 0:
        return []
    total_samples = n_frames * ch
    samples = struct.unpack(f"<{total_samples}h", raw)
    spf = max(1, int(round(sr / fps)))
    n_vid = max(1, int(round(n_frames / spf)))
    rms_vals: list[float] = []
    for f in range(n_vid):
        s0 = f * spf * ch
        s1 = min(total_samples, (f + 1) * spf * ch)
        if s1 <= s0:
            rms_vals.append(0.0)
            continue
        acc = 0.0
        cnt = 0
        # Stride by 4 samples (~12kHz) for ultra-fast <5ms per cue RMS envelope
        step = max(ch, ch * 4)
        for idx in range(s0, s1, step):
            v = samples[idx]
            acc += v * v
            cnt += 1
        rms_vals.append(math.sqrt(acc / max(1, cnt)) / 32768.0)
    peak = max(rms_vals) if rms_vals else 1.0
    if peak > 1e-6:
        rms_vals = [v / peak for v in rms_vals]
    return rms_vals


def align_cue_energy(
    cue_id: str,
    tts_text: str,
    sub_text: str,
    frames: int,
    wav_path: Path | None = None,
    fps: int = 60,
) -> dict:
    """Align English words, clauses, and Chinese subtitle windows to 60fps frames using WAV speech energy."""
    frames = max(1, int(frames))
    env = extract_speech_envelope(wav_path, fps=fps) if (wav_path and wav_path.is_file()) else []
    if len(env) < frames:
        env = env + [0.0] * (frames - len(env))
    else:
        env = env[:frames]

    # Build cumulative speech-activity time-warp map (silent pauses advance warp slowly; speech advances fast)
    if any(v > 0.02 for v in env):
        weights = [0.06 + (min(1.0, v * 2.5) ** 0.7) for v in env]
    else:
        weights = [1.0] * frames
    cum = [0.0]
    for w in weights:
        cum.append(cum[-1] + w)
    total_w = cum[-1] or 1.0

    def progress_to_frame(u: float) -> int:
        target = max(0.0, min(1.0, u)) * total_w
        lo, hi = 0, frames
        while lo < hi:
            mid = (lo + hi) // 2
            if cum[mid] < target:
                lo = mid + 1
            else:
                hi = mid
        return max(0, min(frames - 1, lo))

    # 1. Word-level anchors
    raw_words = WORD_RE.findall(tts_text or "")
    w_weights = [_syllable_weight(w) for w in raw_words]
    w_sum = sum(w_weights) or 1.0
    words_out = []
    acc = 0.0
    for w, wt in zip(raw_words, w_weights):
        fr = progress_to_frame(acc / w_sum)
        words_out.append({"word": w, "frame": fr})
        acc += wt

    # 2. English clause spans
    raw_clauses = [c.strip() for c in EN_CLAUSE_SPLIT_RE.split((tts_text or "").strip()) if c.strip()]
    if not raw_clauses:
        raw_clauses = [(tts_text or "").strip()]
    c_weights = [max(2.0, sum(_syllable_weight(w) for w in WORD_RE.findall(c)) + 1.5) for c in raw_clauses]
    c_sum = sum(c_weights) or 1.0
    clauses_out = []
    c_acc = 0.0
    for idx, (cl, cwt) in enumerate(zip(raw_clauses, c_weights)):
        f0 = progress_to_frame(c_acc / c_sum)
        c_acc += cwt
        f1 = frames if idx == len(raw_clauses) - 1 else max(f0 + 1, progress_to_frame(c_acc / c_sum))
        clauses_out.append({"index": idx, "text": cl, "start_frame": f0, "end_frame": f1})

    # 3. Verbatim Chinese subtitle windows (strictly monotonic, joining to sub_text verbatim)
    zh_chunks = _split_zh_sub_chunks(sub_text or "")
    sub_windows = []
    if zh_chunks:
        zh_w = [max(1.0, len(ch) + (2.5 if ch.endswith(("。", "！", "？")) else 0.8)) for ch in zh_chunks]
        zh_sum = sum(zh_w)
        z_acc = 0.0
        prev_end = 0
        for idx, (chunk, zw) in enumerate(zip(zh_chunks, zh_w)):
            f0 = prev_end if idx > 0 else progress_to_frame(0.005)
            z_acc += zw
            raw_end = frames if idx == len(zh_chunks) - 1 else progress_to_frame(z_acc / zh_sum)
            f1 = max(f0 + 1, min(frames, raw_end))
            if idx == len(zh_chunks) - 1:
                f1 = frames
            sub_windows.append([f0, f1, chunk])
            prev_end = f1

    return {
        "id": cue_id,
        "frames": frames,
        "words": words_out,
        "clauses": clauses_out,
        "sub_windows": sub_windows,
    }


def align_cue_gemini_cloud(
    api_key: str,
    model: str,
    cue_id: str,
    tts_text: str,
    sub_text: str,
    frames: int,
    wav_path: Path,
    fps: int = 60,
) -> dict:
    """Align a single cue WAV using Gemini Cloud multimodal audio understanding (0 local GPU/Whisper)."""
    audio_b64 = base64.b64encode(wav_path.read_bytes()).decode("ascii")
    duration_s = round(frames / float(fps), 3)
    prompt = (
        f"You are an audio-to-frame aligner for a 60fps animation. The attached WAV is {duration_s}s ({frames} frames).\n"
        f"Transcript: {tts_text}\n\n"
        "Return strict JSON with key `words`: a list of {\"word\": str, \"sec\": float} giving the onset time in seconds "
        "(0.0 <= sec <= duration) for key spoken words/phrases in order. Output JSON only."
    )
    payload = {
        "contents": [{
            "parts": [
                {"inline_data": {"mime_type": "audio/wav", "data": audio_b64}},
                {"text": prompt},
            ]
        }],
        "generationConfig": {"responseMimeType": "application/json", "temperature": 0.0},
    }
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=90) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    raw_txt = data["candidates"][0]["content"]["parts"][0]["text"]
    parsed = json.loads(raw_txt)
    base = align_cue_energy(cue_id, tts_text, sub_text, frames, wav_path=wav_path, fps=fps)
    cloud_words = []
    for item in parsed.get("words", []):
        w = str(item.get("word", "")).strip()
        sec = float(item.get("sec", 0.0))
        if w:
            fr = max(0, min(frames - 1, int(round(sec * fps))))
            cloud_words.append({"word": w, "frame": fr})
    if cloud_words:
        base["words"] = cloud_words
    return base


def build_word_timings(
    lecture_id: str,
    mode: str = "auto",
    model: str = DEFAULT_GEMINI_MODEL,
    root: Path = ROOT,
) -> dict:
    lec = lecture_id.lower()
    nar_path = root / "intake" / lec / "narration.json"
    narration = json.loads(nar_path.read_text(encoding="utf-8"))
    nar_by_id = {c["id"]: c for c in narration}
    manifest, manifest_path = load_manifest(lec, root=root)
    fps = int(manifest.get("fps", 60))
    voice_dir = root / "local" / "voice" / lec
    api_key = load_dotenv_var("GEMINI_API_KEY", root=root)

    effective_mode = mode
    if effective_mode == "auto":
        if api_key and (voice_dir / "cues").is_dir():
            effective_mode = "gemini"
        elif (voice_dir / "cues").is_dir():
            effective_mode = "energy"
        else:
            effective_mode = "proportional"

    cues_out = []
    for item in manifest.get("cues", []):
        cid = item["id"]
        frames = int(item["frames"])
        act = item.get("act")
        nar = nar_by_id.get(cid, {})
        tts_text = nar.get("tts", "")
        sub_text = nar.get("sub", "")
        wav_rel = item.get("wav", f"cues/{cid}.wav")
        wav_path = Path(wav_rel) if Path(wav_rel).is_absolute() else (voice_dir / wav_rel)
        if not wav_path.is_file():
            alt = voice_dir / "cues" / f"{cid}.wav"
            wav_path = alt if alt.is_file() else None

        if effective_mode == "gemini" and api_key and wav_path is not None:
            try:
                aligned = align_cue_gemini_cloud(api_key, model, cid, tts_text, sub_text, frames, wav_path, fps=fps)
            except Exception as exc:
                print(f"[cloud_align] Gemini cloud fallback to energy for {cid}: {exc}", file=sys.stderr)
                aligned = align_cue_energy(cid, tts_text, sub_text, frames, wav_path=wav_path, fps=fps)
        elif effective_mode == "energy" and wav_path is not None:
            aligned = align_cue_energy(cid, tts_text, sub_text, frames, wav_path=wav_path, fps=fps)
        else:
            aligned = align_cue_energy(cid, tts_text, sub_text, frames, wav_path=None, fps=fps)

        if act is not None:
            aligned["act"] = int(act)
        aligned["seconds"] = round(frames / float(fps), 3)
        cues_out.append(aligned)

    return {
        "lecture": lec,
        "fps": fps,
        "aligner": effective_mode,
        "source_manifest": str(manifest_path.relative_to(root)),
        "total_cues": len(cues_out),
        "total_frames": sum(c["frames"] for c in cues_out),
        "cues": cues_out,
    }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("lecture", help="讲次 ID（如 l01、l02、l03）")
    p.add_argument("--mode", choices=("auto", "gemini", "energy", "proportional"), default="auto")
    p.add_argument("--model", default=DEFAULT_GEMINI_MODEL, help=f"Gemini 云端音频对齐模型（默认 {DEFAULT_GEMINI_MODEL}）")
    p.add_argument("--out", type=Path, help="输出路径（默认 intake/<id>/word-timings.json）")
    a = p.parse_args()

    result = build_word_timings(a.lecture, mode=a.mode, model=a.model, root=ROOT)
    out_path = a.out or (ROOT / "intake" / a.lecture.lower() / "word-timings.json")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    size_kb = out_path.stat().st_size / 1024.0
    print(f"已生成 {out_path}（{result['total_cues']} 条意群，{result['total_frames']} 帧，模式={result['aligner']}，{size_kb:.1f} KB）")


if __name__ == "__main__":
    main()
