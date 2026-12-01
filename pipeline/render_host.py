#!/usr/bin/env python3
"""Host-side Remotion renderer running outside Codex sandbox with RTX GPU + NVENC + multi-core concurrency."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
ACT_BRANCH_RE = re.compile(r"(?:^|/|\b)(l\d{2}(?:-(?:upper|lower))?)[-_](?:\d+m[-_])?act(\d+)\b", re.I)
ACT_TITLE_RE = re.compile(r"\b(L\d{2})\b.*?\bAct\s*(\d+)\s*(?:/\s*\d+|\b)", re.I)
LEC_RE = re.compile(r"\b(l\d{2}(?:-(?:upper|lower))?)\b", re.I)


def _rw_device(path: str) -> bool:
    return os.access(path, os.R_OK | os.W_OK)


def has_nvidia_gpu(env: dict | None = None, platform: str = sys.platform) -> bool:
    e = env if env is not None else os.environ
    if e.get("CS336_DISABLE_GPU") in ("1", "true"):
        return False
    if e.get("CS336_FORCE_GPU") in ("1", "true"):
        return True
    if not platform.startswith("linux"):
        return False
    if not os.access("/proc/driver/nvidia/version", os.R_OK):
        return False
    return _rw_device("/dev/nvidiactl") and _rw_device("/dev/nvidia0")


def default_concurrency(env: dict | None = None, cpu_threads: int | None = None) -> int:
    e = env if env is not None else os.environ
    raw = e.get("REMOTION_CONCURRENCY")
    if raw and raw.isdigit() and int(raw) >= 1:
        return int(raw)
    threads = cpu_threads if cpu_threads is not None else (os.cpu_count() or 8)
    return max(4, min(16, threads // 2))


def build_gpu_env(base_env: dict | None = None, concurrency: int | None = None, platform: str = sys.platform) -> dict:
    env = dict(base_env if base_env is not None else os.environ)
    if has_nvidia_gpu(env, platform):
        env.setdefault("__NV_PRIME_RENDER_OFFLOAD", "1")
        env.setdefault("__GLX_VENDOR_LIBRARY_NAME", "nvidia")
        env.setdefault("__VK_LAYER_NV_optimus", "NVIDIA_only")
    if concurrency is not None:
        env["REMOTION_CONCURRENCY"] = str(concurrency)
    else:
        env.setdefault("REMOTION_CONCURRENCY", str(default_concurrency(env)))
    return env


def resolve_lecture_workdir(lecture_id: str, worktree: str | None = None, root: Path = ROOT) -> Path:
    lec = lecture_id.lower()
    if worktree:
        cand = Path(worktree)
        if not cand.is_dir():
            cand = root / "local" / "worktrees" / worktree.replace("/", "__")
        if not cand.is_dir():
            raise FileNotFoundError(f"未找到 worktree 目录：{cand}")
        wt_local = cand / "local"
        if not wt_local.exists() and (root / "local").is_dir():
            wt_local.symlink_to(root / "local")
        src_nm = root / "lectures" / lec / "node_modules"
        dst_nm = cand / "lectures" / lec / "node_modules"
        if src_nm.is_dir() and dst_nm.parent.is_dir() and not dst_nm.exists():
            dst_nm.symlink_to(src_nm)
        lec_dir = cand / "lectures" / lec
    else:
        lec_dir = root / "lectures" / lec
    if not lec_dir.is_dir():
        raise FileNotFoundError(f"未找到讲次工程目录：{lec_dir}")
    return lec_dir


def infer_render_target(*hints: str, root: Path = ROOT) -> dict | None:
    joined = " | ".join(h for h in hints if h)
    m_branch = ACT_BRANCH_RE.search(joined)
    if m_branch:
        return {"lecture": m_branch.group(1).lower(), "kind": "act", "act": int(m_branch.group(2))}
    m_title = ACT_TITLE_RE.search(joined)
    if m_title:
        lec = m_title.group(1).lower()
        act_no = int(m_title.group(2))
        if (root / "lectures" / lec / "scripts" / "render-40m-act.mjs").is_file() or "40m" in joined.lower() or "/7" in joined:
            return {"lecture": lec, "kind": "act", "act": act_no}
    m_lec = LEC_RE.search(joined)
    if not m_lec:
        return None
    lec = m_lec.group(1).lower()
    if "pilot" in joined.lower() or "试点" in joined:
        return {"lecture": lec, "kind": "script", "script": "render:pilot"}
    lec_dir = root / "lectures" / lec
    pkg_file = lec_dir / "package.json"
    if pkg_file.is_file():
        scripts = json.loads(pkg_file.read_text(encoding="utf-8")).get("scripts", {})
        if "render:full" in scripts and ("full" in joined.lower() or "全片" in joined or "总装" in joined):
            return {"lecture": lec, "kind": "script", "script": "render:full"}
    return {"lecture": lec, "kind": "shots"}


def render_target(
    target: dict,
    worktree: str | None = None,
    out_mp4: Path | None = None,
    concurrency: int | None = None,
    replace: bool = True,
    dry_run: bool = False,
    root: Path = ROOT,
) -> list[str]:
    lec = target["lecture"].lower()
    lec_dir = resolve_lecture_workdir(lec, worktree=worktree, root=root)
    workers = concurrency or default_concurrency()
    env = build_gpu_env(concurrency=workers)
    kind = target["kind"]

    if kind == "act":
        act_no = int(target["act"])
        script_path = lec_dir / "scripts" / "render-40m-act.mjs"
        if not script_path.is_file():
            raise FileNotFoundError(f"{lec_dir} 缺少 scripts/render-40m-act.mjs")
        cmd = ["node", "scripts/render-40m-act.mjs", str(act_no)]
        if out_mp4 is not None:
            cmd.append(str(Path(out_mp4).resolve()))
    elif kind == "script":
        npm_script = target["script"]
        cmd = ["npm", "run", npm_script]
        if out_mp4 is not None:
            cmd += ["--", str(Path(out_mp4).resolve())]
    elif kind == "shots":
        cmd = ["node", "scripts/render-shots.mjs", f"--workers={workers}"]
        if replace:
            cmd.append("--replace")
    else:
        raise ValueError(f"未知渲染模式：{kind}")

    if dry_run:
        return cmd
    gpu_tag = "NVIDIA RTX + NVENC" if has_nvidia_gpu(env) else "CPU fallback"
    print(f"[render_host] ({gpu_tag}, concurrency={workers}) cwd={lec_dir} -> {' '.join(cmd)}", flush=True)
    subprocess.run(cmd, cwd=lec_dir, env=env, check=True)
    return cmd


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("lecture", nargs="?", help="讲次 ID（如 l01、l02）")
    p.add_argument("--check-gpu", action="store_true", help="输出当前宿主机独显与并发配置诊断 JSON")
    mode = p.add_mutually_exclusive_group()
    mode.add_argument("--act", type=int, help="渲染指定 40m 分幕编号（如 1..7，调用 scripts/render-40m-act.mjs）")
    mode.add_argument("--script", help="调用 lectures/<id>/package.json 中的指定渲染脚本（如 render:pilot、render:full）")
    mode.add_argument("--shots", action="store_true", help="按镜头并发渲染 native-shots（调用 scripts/render-shots.mjs）")
    p.add_argument("--worktree", help="在指定 Git worktree 分支或路径下执行宿主机渲染（如 feat/l01-40m-act3）")
    p.add_argument("--out", type=Path, help="可选输出 MP4 路径")
    p.add_argument("--concurrency", type=int, help="覆盖 Remotion 并发渲染线程数（默认自动取 CPU 线程数一半，上限 16）")
    p.add_argument("--no-replace", action="store_true", help="--shots 模式下复用已存在的镜头 MP4")
    p.add_argument("--dry-run", action="store_true", help="仅打印解析后的命令与环境，不实际执行")
    a = p.parse_args()

    if a.check_gpu:
        env = build_gpu_env(concurrency=a.concurrency)
        info = {
            "nvidia_gpu_available": has_nvidia_gpu(env),
            "default_concurrency": int(env["REMOTION_CONCURRENCY"]),
            "prime_offload": env.get("__NV_PRIME_RENDER_OFFLOAD"),
            "glx_vendor": env.get("__GLX_VENDOR_LIBRARY_NAME"),
            "vk_optimus": env.get("__VK_LAYER_NV_optimus"),
        }
        print(json.dumps(info, ensure_ascii=False, indent=2))
        return

    if not a.lecture:
        p.error("请提供讲次 ID（如 l01），或使用 --check-gpu 查看硬件状态")

    if a.act is not None:
        target = {"lecture": a.lecture, "kind": "act", "act": a.act}
    elif a.script:
        target = {"lecture": a.lecture, "kind": "script", "script": a.script}
    elif a.shots:
        target = {"lecture": a.lecture, "kind": "shots"}
    else:
        inferred = infer_render_target(a.worktree or "", a.lecture)
        target = inferred or {"lecture": a.lecture, "kind": "shots"}

    cmd = render_target(
        target,
        worktree=a.worktree,
        out_mp4=a.out,
        concurrency=a.concurrency,
        replace=not a.no_replace,
        dry_run=a.dry_run,
    )
    if a.dry_run:
        print("CMD:", " ".join(cmd))


if __name__ == "__main__":
    main()
