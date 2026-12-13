#!/usr/bin/env python3
"""Cryptographic Independent Read-Only Adversarial Review Sign-Off Gate.

Prevents shipping or rendering any production episode without an actual independent
read-only reviewer subagent audit. Any subsequent edit to `acts/`, `narration.json`,
`word-timings.json`, or `studio/core/draw.ts` invalidates the SHA-256 hashes and
re-locks rendering + GitHub CI until re-verified!
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import sys
from pathlib import Path

STUDIO_ROOT = Path(__file__).resolve().parent.parent

REQUIRED_AUDITS = (
    "subtitles_wav_rms",
    "timing_sync_word_clock",
    "visual_previews_1080p",
    "font_sharpness_2x_nvenc",
)


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def hash_acts_tree(project_dir: Path) -> str:
    h = hashlib.sha256()
    acts_dir = project_dir / "acts"
    if not acts_dir.exists():
        return ""
    files = sorted(p for p in acts_dir.rglob("*") if p.is_file() and p.suffix in (".ts", ".json"))
    for p in files:
        h.update(str(p.relative_to(acts_dir)).encode("utf-8"))
        h.update(p.read_bytes())
    return h.hexdigest()


def compute_project_hashes(project_dir: Path) -> dict[str, str]:
    intake = project_dir / "intake"
    draw_ts = STUDIO_ROOT / "core" / "draw.ts"
    return {
        "acts_sha256": hash_acts_tree(project_dir),
        "narration_sha256": sha256_file(intake / "narration.json") if (intake / "narration.json").exists() else "",
        "word_timings_sha256": sha256_file(intake / "word-timings.json") if (intake / "word-timings.json").exists() else "",
        "draw_ts_sha256": sha256_file(draw_ts) if draw_ts.exists() else "",
    }


def verify_review_signoff(project_dir: Path) -> list[str]:
    errors: list[str] = []
    signoff_path = project_dir / "intake" / "review-signoff.json"
    if not signoff_path.exists():
        return [
            f"[REVIEW-MISSING] Missing {signoff_path}. "
            "Run an independent read-only adversarial reviewer subagent across subtitles/WAV RMS, "
            "word-clock animation sync, 1080p previews, and encoder config, then record its PASS sign-off via "
            "`studio signoff <slug> --record --reviewer-session <id> --notes \"...\"`."
        ]

    try:
        data = json.loads(signoff_path.read_text(encoding="utf-8"))
    except Exception as exc:
        return [f"[REVIEW-CORRUPT] Could not parse {signoff_path}: {exc}"]

    if data.get("verdict") != "PASS":
        errors.append(f"[REVIEW-VERDICT] verdict must be 'PASS', got {data.get('verdict')!r}")
    if data.get("reviewer_mode") != "independent-readonly-subagent":
        errors.append(
            f"[REVIEW-MODE] reviewer_mode must be 'independent-readonly-subagent', got {data.get('reviewer_mode')!r}"
        )
    sid = str(data.get("reviewer_session_id", "")).strip()
    if len(sid) < 8 or sid.lower() in ("none", "self", "coordinator", "manual", "placeholder", "todo"):
        errors.append(f"[REVIEW-SESSION] Invalid reviewer_session_id {sid!r} — must be a real independent subagent ID")
    blockers = data.get("blockers")
    if not isinstance(blockers, list) or len(blockers) != 0:
        errors.append(f"[REVIEW-BLOCKERS] blockers must be an empty list [], got {blockers!r}")

    audits = data.get("audits", {})
    if not isinstance(audits, dict):
        errors.append("[REVIEW-AUDITS] Missing audits object")
    else:
        for key in REQUIRED_AUDITS:
            if audits.get(key) != "PASS":
                errors.append(f"[REVIEW-AUDIT] audits.{key} must be 'PASS', got {audits.get(key)!r}")

    recorded = data.get("hashes", {})
    current = compute_project_hashes(project_dir)
    for k, cur_val in current.items():
        rec_val = recorded.get(k, "")
        if not cur_val:
            errors.append(f"[REVIEW-HASH-MISSING] Current file missing for {k}")
        elif rec_val != cur_val:
            errors.append(
                f"[REVIEW-STALE] {k} changed after independent review ({rec_val[:12]} != {cur_val[:12]}). "
                "Re-verify changes with an independent read-only reviewer and re-record sign-off!"
            )

    return errors


def record_review_signoff(
    project_dir: Path,
    reviewer_session_id: str,
    notes: str = "",
    reviewed_at_utc: str | None = None,
) -> Path:
    sid = reviewer_session_id.strip()
    if len(sid) < 8 or sid.lower() in ("none", "self", "coordinator", "manual", "placeholder", "todo"):
        raise ValueError(f"Invalid reviewer_session_id: {sid!r}")
    hashes = compute_project_hashes(project_dir)
    for k, v in hashes.items():
        if not v:
            raise ValueError(f"Cannot record sign-off: missing required project artifact for {k}")

    payload = {
        "schema_version": 1,
        "slug": project_dir.name,
        "verdict": "PASS",
        "reviewer_mode": "independent-readonly-subagent",
        "reviewer_session_id": sid,
        "reviewed_at_utc": reviewed_at_utc or dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "blockers": [],
        "audits": {k: "PASS" for k in REQUIRED_AUDITS},
        "notes": notes.strip(),
        "hashes": hashes,
    }
    out_path = project_dir / "intake" / "review-signoff.json"
    out_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return out_path


def main() -> None:
    p = argparse.ArgumentParser(description="Verify or record cryptographic independent review sign-off")
    p.add_argument("project_dir")
    p.add_argument("--record", action="store_true", help="Record PASS sign-off with fresh SHA-256 hashes")
    p.add_argument("--reviewer-session", default="", help="Independent read-only reviewer subagent conversation/session ID")
    p.add_argument("--notes", default="", help="Concise audit summary notes")
    p.add_argument("--reviewed-at", default=None, help="Optional ISO-8601 UTC timestamp")
    args = p.parse_args()

    pdir = Path(args.project_dir).resolve()
    if args.record:
        out = record_review_signoff(pdir, args.reviewer_session, args.notes, args.reviewed_at)
        print(f"REVIEW SIGN-OFF RECORDED -> {out}")
        return

    errs = verify_review_signoff(pdir)
    if errs:
        print(f"REVIEW SIGN-OFF VERIFICATION FAILED ({len(errs)} error(s)):")
        for e in errs:
            print("  -", e)
        sys.exit(1)
    print(f"REVIEW SIGN-OFF VERIFIED PASS ({pdir.name}: independent-readonly-subagent, 4/4 SHA-256 hashes match).")


if __name__ == "__main__":
    main()
