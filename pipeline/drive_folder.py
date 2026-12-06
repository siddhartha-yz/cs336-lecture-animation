#!/usr/bin/env python3
"""Course-scoped Google Drive folder resolver & idempotent *-full-bgm.mp4 uploader/updater."""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import re
import subprocess
import sys

import lecture as lecture_mod

ROOT = Path(__file__).resolve().parents[1]
CS336_RENDERS_FOLDER_ID = "17UN4mgMmmyzFvIYs8JWVDMlMGSO3P-Uj"
CS336_RENDERS_FOLDER_NAME = "CS336-Renders"


SUBTITLE_MIME_TYPES = {
    ".srt": "application/x-subrip",
    ".vtt": "text/vtt",
    ".ass": "text/plain",
}


def infer_slug_from_mp4(mp4_path: Path) -> str:
    name = mp4_path.name
    for ext in (".zh.srt", ".en.srt", ".zh.vtt", ".en.vtt", ".zh.ass", ".en.ass", ".srt", ".vtt", ".ass"):
        if name.endswith(ext) and len(name) > len(ext):
            name = name[: -len(ext)] + ".mp4"
            break
    for suffix in ("-40m-full-bgm.mp4", "-full-bgm.mp4", "-40m-full.mp4", "-full.mp4", ".mp4"):
        if name.endswith(suffix) and len(name) > len(suffix):
            return name[: -len(suffix)].lower()
    raise ValueError(f"无法从文件名推断课程 slug：{mp4_path.name!r}，请显式传 <slug> 或 --course")


def resolve_course(
    slug_or_course: str | None = None,
    *,
    course: str | None = None,
    root: Path = ROOT,
) -> str:
    if course and str(course).strip():
        return lecture_mod.course_code("x-01", course)
    if not slug_or_course or not str(slug_or_course).strip():
        raise ValueError("必须提供 <slug>（如 l17、mit1806-l01）或 --course <course>")
    token = str(slug_or_course).strip().lower()
    brief_path = Path(root) / "intake" / token / "brief.json"
    if brief_path.is_file():
        b = json.loads(brief_path.read_text(encoding="utf-8"))
        if b.get("course"):
            return lecture_mod.course_code(token, b["course"])
        return lecture_mod.parse_slug(token)[0]
    if (Path(root) / "lectures" / token).is_dir():
        return lecture_mod.parse_slug(token)[0]
    if lecture_mod.LEGACY_CS336_RE.fullmatch(token) or lecture_mod.COURSE_EP_RE.fullmatch(token):
        return lecture_mod.parse_slug(token)[0]
    # Direct course token (including multi-hyphen course names such as 'econ-gt' or 'mit-1806')
    return lecture_mod.course_code("x-01", token)


def folder_name_for_course(course: str) -> str:
    c = lecture_mod.course_code("x-01", course)
    if c == "cs336":
        return CS336_RENDERS_FOLDER_NAME
    return f"{c.upper()}-Renders"


_PLAIN_ID_RE = re.compile(
    r"(?:uploaded|updated|created(?:\s+folder)?|folder(?:\s+id)?|file(?:\s+id)?|id)\s*[:=]\s*([A-Za-z0-9_-]{10,})",
    re.IGNORECASE,
)
_DRIVE_URL_ID_RE = re.compile(r"drive\.google\.com/(?:file/d|drive/folders)/([A-Za-z0-9_-]{10,})")
_DRIVE_URL_RE = re.compile(r"https://drive\.google\.com/\S+")
_BARE_ID_RE = re.compile(r"^[A-Za-z0-9_-]{15,}$")


def _parse_gdrive_output(text: str) -> object:
    """Parse gdrive CLI stdout, supporting both JSON and plain-text outputs (e.g. 'Uploaded: <id>')."""
    stripped = (text or "").strip()
    if not stripped:
        return {}
    try:
        return json.loads(stripped)
    except json.JSONDecodeError:
        pass

    matched_id: str | None = None
    m = _PLAIN_ID_RE.search(stripped)
    if m:
        matched_id = m.group(1)
    else:
        m_url = _DRIVE_URL_ID_RE.search(stripped)
        if m_url:
            matched_id = m_url.group(1)
        else:
            for line in stripped.splitlines():
                tok = line.strip()
                if _BARE_ID_RE.fullmatch(tok):
                    matched_id = tok
                    break

    result: dict[str, str] = {"raw_output": stripped}
    if matched_id:
        result["id"] = matched_id
    m_link = _DRIVE_URL_RE.search(stripped)
    if m_link:
        result["webViewLink"] = m_link.group(0).rstrip(").,;")
    return result


def _default_run_json(cmd: list[str]) -> object:
    out = subprocess.check_output(cmd, text=True)
    return _parse_gdrive_output(out)


def _extract_items(payload: object) -> list[dict]:
    if isinstance(payload, str):
        payload = _parse_gdrive_output(payload)
    if isinstance(payload, list):
        return [x for x in payload if isinstance(x, dict)]
    if isinstance(payload, dict):
        if isinstance(payload.get("files"), list):
            return [x for x in payload["files"] if isinstance(x, dict)]
        if "id" in payload:
            return [payload]
    return []


def ensure_drive_folder(
    course: str,
    *,
    create: bool = True,
    parent_id: str | None = None,
    gdrive_bin: str = "gdrive",
    run_fn=None,
) -> dict:
    """Resolve (and optionally create) <COURSE>-Renders on Google Drive; cs336 stays pinned to CS336-Renders."""
    c = lecture_mod.course_code("x-01", course)
    fname = folder_name_for_course(c)
    if c == "cs336":
        return {
            "course": "cs336",
            "name": CS336_RENDERS_FOLDER_NAME,
            "id": CS336_RENDERS_FOLDER_ID,
            "created": False,
            "webViewLink": f"https://drive.google.com/drive/folders/{CS336_RENDERS_FOLDER_ID}",
        }

    runner = run_fn or _default_run_json
    search_cmd = [gdrive_bin, "readonly", "search", "--type", "folder", "--name-exact", fname, "--json"]
    if parent_id:
        search_cmd += ["--parent-id", parent_id]
    found = [x for x in _extract_items(runner(search_cmd)) if x.get("name") == fname and x.get("id")]
    if found:
        fid = str(found[0]["id"])
        return {
            "course": c,
            "name": fname,
            "id": fid,
            "created": False,
            "webViewLink": found[0].get("webViewLink") or f"https://drive.google.com/drive/folders/{fid}",
        }

    if not create:
        return {"course": c, "name": fname, "id": None, "created": False, "webViewLink": None}

    mkdir_cmd = [gdrive_bin, "mutate", "mkdir", fname, "--json"]
    if parent_id:
        mkdir_cmd += ["--parent", parent_id]
    created_items = _extract_items(runner(mkdir_cmd))
    if not created_items or not created_items[0].get("id"):
        raise RuntimeError(f"gdrive mkdir 未返回文件夹 ID：{fname}")
    fid = str(created_items[0]["id"])
    return {
        "course": c,
        "name": fname,
        "id": fid,
        "created": True,
        "webViewLink": created_items[0].get("webViewLink") or f"https://drive.google.com/drive/folders/{fid}",
    }


def assert_bgm_master_mp4(mp4_path: Path, *, allow_non_bgm: bool = False) -> None:
    name = mp4_path.name
    if any(tok in name.lower() for tok in (".env", ".pem", ".key", "credential")):
        raise ValueError(f"严禁上传敏感配置文件：{mp4_path}")
    if mp4_path.suffix.lower() != ".mp4":
        raise ValueError(f"仅允许上传 MP4 成片，禁止上传音频或中间文件：{mp4_path.name}")
    if not allow_non_bgm and not name.endswith("-full-bgm.mp4"):
        raise ValueError(
            f"Google Drive 默认仅交付带配乐终版 *-full-bgm.mp4（收到：{name!r}；如需特批请显式传 --allow-non-bgm）"
        )


def assert_deliverable_file(file_path: Path, *, allow_non_bgm: bool = False) -> str:
    """Validate an MP4 deliverable or external subtitle sidecar (.srt/.vtt/.ass) and return its MIME type."""
    name = file_path.name
    if any(tok in name.lower() for tok in (".env", ".pem", ".key", "credential")):
        raise ValueError(f"严禁上传敏感配置文件：{file_path}")
    ext = file_path.suffix.lower()
    if ext in SUBTITLE_MIME_TYPES:
        return SUBTITLE_MIME_TYPES[ext]
    assert_bgm_master_mp4(file_path, allow_non_bgm=allow_non_bgm)
    return "video/mp4"


def upload_or_update_master(
    mp4_path: Path,
    *,
    slug_or_course: str | None = None,
    course: str | None = None,
    root: Path = ROOT,
    parent_id: str | None = None,
    allow_non_bgm: bool = False,
    gdrive_bin: str = "gdrive",
    run_fn=None,
    dry_run: bool = False,
) -> dict:
    """Upload *-full-bgm.mp4 or subtitle sidecar (.srt/.vtt/.ass) to <COURSE>-Renders, updating in-place if present."""
    deliverable = Path(mp4_path)
    mime_type = assert_deliverable_file(deliverable, allow_non_bgm=allow_non_bgm)
    if not dry_run and not deliverable.is_file():
        raise FileNotFoundError(f"待上传交付文件不存在：{deliverable}")

    target_hint = slug_or_course or (None if course else infer_slug_from_mp4(deliverable))
    resolved_course = resolve_course(target_hint, course=course, root=root)
    fname = folder_name_for_course(resolved_course)

    if dry_run:
        fid = CS336_RENDERS_FOLDER_ID if resolved_course == "cs336" else f"<LookupOrCreate:{fname}>"
        return {
            "course": resolved_course,
            "folder_name": fname,
            "folder_id": fid,
            "action": "dry-run",
            "file_name": deliverable.name,
            "mime_type": mime_type,
            "planned_search": [gdrive_bin, "readonly", "ls", fid, "--max", "0", "--json"],
            "planned_upload": [gdrive_bin, "mutate", "upload", str(deliverable), "--parent", fid, "--mime-type", mime_type, "--json"],
            "planned_update": [gdrive_bin, "mutate", "update", "<EXISTING_FILE_ID>", str(deliverable), "--mime-type", mime_type, "--json"],
        }

    runner = run_fn or _default_run_json
    folder = ensure_drive_folder(
        resolved_course,
        create=True,
        parent_id=parent_id,
        gdrive_bin=gdrive_bin,
        run_fn=runner,
    )
    fid = folder["id"]
    listing = _extract_items(runner([gdrive_bin, "readonly", "ls", fid, "--max", "0", "--json"]))
    existing = next((item for item in listing if item.get("name") == deliverable.name and item.get("id")), None)

    if existing:
        existing_id = str(existing["id"])
        res = _extract_items(
            runner([gdrive_bin, "mutate", "update", existing_id, str(deliverable), "--mime-type", mime_type, "--json"])
        )
        file_id = str((res[0].get("id") if res else None) or existing_id)
        action = "updated"
    else:
        res = _extract_items(
            runner([gdrive_bin, "mutate", "upload", str(deliverable), "--parent", fid, "--mime-type", mime_type, "--json"])
        )
        if not res or not res[0].get("id"):
            raise RuntimeError(f"gdrive upload 未返回文件 ID：{deliverable.name}")
        file_id = str(res[0]["id"])
        action = "uploaded"

    return {
        "course": resolved_course,
        "folder_name": fname,
        "folder_id": fid,
        "action": action,
        "file_id": file_id,
        "file_name": deliverable.name,
        "mime_type": mime_type,
        "webViewLink": f"https://drive.google.com/file/d/{file_id}/view",
    }


def upload_or_update_deliverables(
    paths: list[Path],
    *,
    slug_or_course: str | None = None,
    course: str | None = None,
    root: Path = ROOT,
    parent_id: str | None = None,
    allow_non_bgm: bool = False,
    gdrive_bin: str = "gdrive",
    run_fn=None,
    dry_run: bool = False,
) -> dict:
    """Upload/update multiple deliverables (e.g., master MP4 + .zh.srt/.en.srt/.zh.vtt/.ass sidecars) in one folder lookup."""
    if not paths:
        raise ValueError("至少需要提供一个待上传文件路径")
    validated: list[tuple[Path, str]] = []
    for p in paths:
        fp = Path(p)
        mime = assert_deliverable_file(fp, allow_non_bgm=allow_non_bgm)
        if not dry_run and not fp.is_file():
            raise FileNotFoundError(f"待上传交付文件不存在：{fp}")
        validated.append((fp, mime))

    target_hint = slug_or_course or (None if course else infer_slug_from_mp4(validated[0][0]))
    resolved_course = resolve_course(target_hint, course=course, root=root)
    fname = folder_name_for_course(resolved_course)

    if dry_run:
        fid = CS336_RENDERS_FOLDER_ID if resolved_course == "cs336" else f"<LookupOrCreate:{fname}>"
        return {
            "course": resolved_course,
            "folder_name": fname,
            "folder_id": fid,
            "action": "dry-run",
            "files": [
                {
                    "file_name": fp.name,
                    "mime_type": mime,
                    "planned_upload": [gdrive_bin, "mutate", "upload", str(fp), "--parent", fid, "--mime-type", mime, "--json"],
                    "planned_update": [gdrive_bin, "mutate", "update", "<EXISTING_FILE_ID>", str(fp), "--mime-type", mime, "--json"],
                }
                for fp, mime in validated
            ],
        }

    runner = run_fn or _default_run_json
    folder = ensure_drive_folder(
        resolved_course,
        create=True,
        parent_id=parent_id,
        gdrive_bin=gdrive_bin,
        run_fn=runner,
    )
    fid = folder["id"]
    listing = _extract_items(runner([gdrive_bin, "readonly", "ls", fid, "--max", "0", "--json"]))
    existing_by_name = {item["name"]: str(item["id"]) for item in listing if item.get("name") and item.get("id")}

    uploaded_rows: list[dict] = []
    for fp, mime in validated:
        if fp.name in existing_by_name:
            existing_id = existing_by_name[fp.name]
            res = _extract_items(
                runner([gdrive_bin, "mutate", "update", existing_id, str(fp), "--mime-type", mime, "--json"])
            )
            file_id = str((res[0].get("id") if res else None) or existing_id)
            action = "updated"
        else:
            res = _extract_items(
                runner([gdrive_bin, "mutate", "upload", str(fp), "--parent", fid, "--mime-type", mime, "--json"])
            )
            if not res or not res[0].get("id"):
                raise RuntimeError(f"gdrive upload 未返回文件 ID：{fp.name}")
            file_id = str(res[0]["id"])
            action = "uploaded"
            existing_by_name[fp.name] = file_id
        uploaded_rows.append({
            "action": action,
            "file_id": file_id,
            "file_name": fp.name,
            "mime_type": mime,
            "webViewLink": f"https://drive.google.com/file/d/{file_id}/view",
        })

    return {
        "course": resolved_course,
        "folder_name": fname,
        "folder_id": fid,
        "files": uploaded_rows,
    }


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("target", nargs="?", default=None, help="讲次 slug（如 l17、mit1806-l01、phys101-l01）或课程名")
    p.add_argument("--course", default=None, help="显式指定课程代号（如 cs336、mit1806、phys101、econ-gt）")
    p.add_argument("--root", type=Path, default=None, help="可选：worktree / 仓库根目录")
    p.add_argument("--ensure", action="store_true", help="通过 gdrive 查询（若不存在则创建）目标 <COURSE>-Renders 文件夹")
    p.add_argument("--lookup", action="store_true", help="通过 gdrive 仅只读查询目标文件夹 ID（不存在时不自动创建）")
    p.add_argument("--upload", type=Path, nargs="+", default=None, metavar="FILE", help="上传或原地覆盖更新 *-full-bgm.mp4 及外挂字幕（.srt/.vtt/.ass）到该课程 Drive 文件夹")
    p.add_argument("--sidecars", type=Path, nargs="+", default=None, metavar="SUB", help="可选：随母片一同上传/原地覆盖的外挂字幕文件（.srt/.vtt/.ass）")
    p.add_argument("--parent", default=None, help="可选：新建课程文件夹时的父目录 Drive ID")
    p.add_argument("--allow-non-bgm", action="store_true", help="特批允许上传非 *-full-bgm.mp4 的 MP4 文件")
    p.add_argument("--gdrive-bin", default="gdrive")
    p.add_argument("--dry-run", action="store_true", help="仅打印目标文件夹与上传/更新计划，不调用 gdrive 写操作")
    a = p.parse_args(argv)

    repo_root = lecture_mod._resolve_repo_root(a.root)
    upload_paths: list[Path] = []
    if a.upload is not None:
        upload_paths.extend(a.upload)
    if a.sidecars is not None:
        upload_paths.extend(a.sidecars)
    if upload_paths:
        if len(upload_paths) == 1:
            res = upload_or_update_master(
                upload_paths[0],
                slug_or_course=a.target,
                course=a.course,
                root=repo_root,
                parent_id=a.parent,
                allow_non_bgm=a.allow_non_bgm,
                gdrive_bin=a.gdrive_bin,
                dry_run=a.dry_run,
            )
        else:
            res = upload_or_update_deliverables(
                upload_paths,
                slug_or_course=a.target,
                course=a.course,
                root=repo_root,
                parent_id=a.parent,
                allow_non_bgm=a.allow_non_bgm,
                gdrive_bin=a.gdrive_bin,
                dry_run=a.dry_run,
            )
        print(json.dumps(res, ensure_ascii=False, indent=2))
        return 0

    c = resolve_course(a.target, course=a.course, root=repo_root)
    fname = folder_name_for_course(c)
    if a.ensure or a.lookup or c == "cs336":
        if a.dry_run and c != "cs336":
            print(json.dumps({"course": c, "name": fname, "id": None, "dry_run": True}, ensure_ascii=False, indent=2))
            return 0
        info = ensure_drive_folder(
            c,
            create=bool(a.ensure and not a.lookup),
            parent_id=a.parent,
            gdrive_bin=a.gdrive_bin,
        )
        print(json.dumps(info, ensure_ascii=False, indent=2))
        return 0

    print(json.dumps({"course": c, "name": fname, "id": CS336_RENDERS_FOLDER_ID if c == "cs336" else None}, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
