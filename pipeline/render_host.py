#!/usr/bin/env python3
"""Host-side Remotion renderer running outside Codex sandbox with RTX GPU + NVENC + multi-core concurrency."""
import argparse
import contextlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
try:
    import fcntl
except ImportError:  # pragma: no cover
    fcntl = None

ROOT = Path(__file__).resolve().parents[1]
RENDER_LOCK_PATH = Path("/tmp/cs336-host-render.lock")
DEFAULT_NATIVE_WORKERS = 2
ACT_BRANCH_RE = re.compile(
    r"(?:^|/)(?:feat|fix|chore)[/_]+([a-z][a-z0-9]*(?:-[a-z0-9]+)*?)[-_](?:\d+m[-_])?(?:gold[-_])?act(\d+)\b"
    r"|(?<![a-zA-Z0-9_-])([a-z][a-z0-9]*(?:-[a-z0-9]+)*?)[-_](?:\d+m[-_])?act(\d+)\b",
    re.I,
)
SCAFFOLD_BRANCH_RE = re.compile(
    r"(?:^|/)(?:feat|fix|chore)[/_]+([a-z][a-z0-9]*(?:-[a-z0-9]+)*?)[-_](?:\d+m[-_])?scaffold\b",
    re.I,
)
ACT_TITLE_RE = re.compile(r"(?<![a-zA-Z0-9_-])([a-z][a-z0-9]*(?:-[a-z0-9]+)*)\b.*?\bAct\s*(\d+)\s*(?:/\s*\d+|\b)", re.I)
LEC_RE = re.compile(
    r"(?<![a-zA-Z0-9_-])(l\d{2}(?:-(?:upper|lower))?|[a-z][a-z0-9]*(?:-[a-z0-9]+)*-(?:l|lec|lecture|ep|ch|unit|part|w|m)?\d{1,3})(?![a-zA-Z0-9_-])",
    re.I,
)
GENERIC_SLUG_TOKEN_RE = re.compile(r"(?<![a-zA-Z0-9_/-])([a-z][a-z0-9]*(?:-[a-z0-9]+)+)(?![a-zA-Z0-9_-])", re.I)
_NON_SLUG_PHRASES = frozenset({
    "full-render", "act-render", "dry-run", "no-cache", "skip-check", "render-only",
    "in-review", "in-progress", "changes-requested", "ready-for-codex", "workspace-write",
    "read-only", "no-replace", "check-gpu",
})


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
    if not _rw_device("/dev/nvidiactl"):
        return False
    dev_dir = Path("/dev")
    gpu_nodes = [p for p in dev_dir.glob("nvidia[0-9]*") if _rw_device(str(p))] if dev_dir.is_dir() else []
    return bool(gpu_nodes) or _rw_device("/dev/nvidia0")


def default_concurrency(env: dict | None = None, cpu_threads: int | None = None) -> int:
    e = env if env is not None else os.environ
    raw = e.get("REMOTION_CONCURRENCY")
    if raw and raw.isascii() and raw.isdigit() and int(raw) >= 1:
        return int(raw)
    threads = cpu_threads if cpu_threads is not None else (os.cpu_count() or 8)
    return max(4, min(16, threads // 2))


def ensure_disk_tmpdir(
    base_env: dict | None = None,
    root: Path = ROOT,
    create: bool = True,
) -> dict:
    """Route TMPDIR/TMP/TEMP to NVMe disk (<repo>/local/tmp) so /tmp tmpfs never fills RAM/Swap."""
    env = dict(base_env if base_env is not None else os.environ)
    tmp_dir = (Path(root) / "local" / "tmp").resolve()
    if create:
        tmp_dir.mkdir(parents=True, exist_ok=True)
    tmp_str = str(tmp_dir)
    env["TMPDIR"] = tmp_str
    env["TMP"] = tmp_str
    env["TEMP"] = tmp_str
    return env


def build_gpu_env(
    base_env: dict | None = None,
    concurrency: int | None = None,
    platform: str = sys.platform,
    root: Path = ROOT,
    create_tmp: bool = False,
) -> dict:
    env = ensure_disk_tmpdir(base_env, root=root, create=create_tmp)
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
        root_local = root / "local"
        if root_local.is_dir() and not wt_local.exists() and not wt_local.is_symlink():
            wt_local.mkdir(parents=True, exist_ok=True)
            (root_local / "tmp").mkdir(parents=True, exist_ok=True)
            for sub in ("voice", "music", "renders", "transcripts", "review-frames", "tmp"):
                src = root_local / sub
                dst = wt_local / sub
                if src.exists() and not dst.exists() and not dst.is_symlink():
                    dst.symlink_to(src)
        src_nm = root / "lectures" / lec / "node_modules"
        dst_nm = cand / "lectures" / lec / "node_modules"
        if src_nm.is_dir() and dst_nm.parent.is_dir() and not dst_nm.exists() and not dst_nm.is_symlink():
            dst_nm.symlink_to(src_nm)
        lec_dir = cand / "lectures" / lec
    else:
        lec_dir = root / "lectures" / lec
    if not lec_dir.is_dir():
        raise FileNotFoundError(f"未找到讲次工程目录：{lec_dir}")
    return lec_dir


def infer_render_target(*hints: str, root: Path = ROOT, worktree: str | None = None) -> dict | None:
    joined = " | ".join(h for h in hints if h)
    base_dir = root
    if worktree:
        cand = Path(worktree)
        if not cand.is_dir():
            cand = root / "local" / "worktrees" / worktree.replace("/", "__")
        if cand.is_dir():
            base_dir = cand

    m_branch = ACT_BRANCH_RE.search(joined)
    if m_branch:
        lec = (m_branch.group(1) or m_branch.group(3)).lower()
        act_no = int(m_branch.group(2) or m_branch.group(4))
        return {"lecture": lec, "kind": "act", "act": act_no}
    m_title = ACT_TITLE_RE.search(joined)
    if m_title:
        lec = m_title.group(1).lower()
        act_no = int(m_title.group(2))
        if (base_dir / "lectures" / lec / "scripts" / "render-40m-act.mjs").is_file() or "40m" in joined.lower() or re.search(r"/\s*\d+", joined):
            return {"lecture": lec, "kind": "act", "act": act_no}

    lec: str | None = None
    m_scaf = SCAFFOLD_BRANCH_RE.search(joined)
    if m_scaf:
        lec = m_scaf.group(1).lower()
    if lec is None:
        m_lec = LEC_RE.search(joined)
        if m_lec:
            lec = m_lec.group(1).lower()
    if lec is None:
        slug_cands = [
            m.group(1).lower()
            for m in GENERIC_SLUG_TOKEN_RE.finditer(joined)
            if m.group(1).lower() not in _NON_SLUG_PHRASES
        ]
        # Prefer slugs with an existing lecture or intake directory on disk
        lec = next(
            (
                s for s in slug_cands
                if (base_dir / "lectures" / s).is_dir()
                or (root / "lectures" / s).is_dir()
                or (base_dir / "intake" / s).is_dir()
                or (root / "intake" / s).is_dir()
            ),
            slug_cands[0] if slug_cands else None,
        )
    if not lec:
        return None
    if "pilot" in joined.lower() or "试点" in joined:
        return {"lecture": lec, "kind": "script", "script": "render:pilot"}
    lec_dir = base_dir / "lectures" / lec if (base_dir / "lectures" / lec).is_dir() else (root / "lectures" / lec)
    pkg_file = lec_dir / "package.json"
    if pkg_file.is_file():
        scripts = json.loads(pkg_file.read_text(encoding="utf-8")).get("scripts", {})
        if ("full" in joined.lower() or "全片" in joined or "总装" in joined):
            if "render:40m:full" in scripts:
                return {"lecture": lec, "kind": "script", "script": "render:40m:full"}
            if "render:full" in scripts:
                return {"lecture": lec, "kind": "script", "script": "render:full"}
    return {"lecture": lec, "kind": "shots"}


@contextlib.contextmanager
def host_render_lock(lock_path: Path = RENDER_LOCK_PATH):
    """Serialize host renders across all pipelines/agents so multiple ffmpeg/Skia pools never collide."""
    if fcntl is None or os.environ.get("CS336_DISABLE_RENDER_LOCK") in ("1", "true"):
        yield
        return
    lock_path.parent.mkdir(parents=True, exist_ok=True)
    with open(lock_path, "a+", encoding="utf-8") as fh:
        fcntl.flock(fh.fileno(), fcntl.LOCK_EX)
        try:
            yield
        finally:
            fcntl.flock(fh.fileno(), fcntl.LOCK_UN)


@contextlib.contextmanager
def _temporary_no_subtitles_patch(lec_dir: Path, enabled: bool):
    """Temporarily make legacy render-40m-act.mjs / render-shots.mjs respect ANIM_BURN_SUBTITLES=0, restoring exact bytes on exit."""
    if not enabled:
        yield
        return
    originals: list[tuple[Path, bytes]] = []
    try:
        for rel in ("scripts/render-40m-act.mjs", "scripts/render-shots.mjs"):
            p = lec_dir / rel
            if not p.is_file():
                continue
            raw_bytes = p.read_bytes()
            text = raw_bytes.decode("utf-8", errors="ignore")
            if "ANIM_BURN_SUBTITLES" in text:
                continue
            patched = re.sub(
                r"\bshowCaps\s*:\s*true\b",
                "showCaps:process.env.ANIM_BURN_SUBTITLES!=='0'",
                text,
            )
            if patched != text:
                originals.append((p, raw_bytes))
                p.write_text(patched, encoding="utf-8")
        yield
    finally:
        for p, raw_bytes in originals:
            p.write_bytes(raw_bytes)


def build_render_env(
    base_env: dict | None = None,
    *,
    concurrency: int | None = None,
    engine: str = "auto",
    native_workers: int | None = None,
    skip_check: bool = False,
    burn_subtitles: bool | None = None,
    root: Path = ROOT,
    create_tmp: bool = True,
) -> dict:
    workers = concurrency or default_concurrency(base_env)
    env = build_gpu_env(base_env=base_env, concurrency=workers, root=root, create_tmp=create_tmp)
    env["CS336_RENDER_ENGINE"] = engine
    caller_nw = env.get("ANIM_NATIVE_WORKERS") or env.get("CS336_NATIVE_WORKERS")
    if native_workers is not None and native_workers >= 1:
        resolved_nw = str(native_workers)
    elif caller_nw and str(caller_nw).isdigit() and int(caller_nw) >= 1:
        resolved_nw = str(caller_nw)
    else:
        resolved_nw = str(DEFAULT_NATIVE_WORKERS)
    env["CS336_NATIVE_WORKERS"] = resolved_nw
    env["ANIM_NATIVE_WORKERS"] = resolved_nw
    if skip_check:
        env["CS336_SKIP_CHECK"] = "1"
    if burn_subtitles is False:
        env["ANIM_BURN_SUBTITLES"] = "0"
    elif burn_subtitles is True:
        env["ANIM_BURN_SUBTITLES"] = "1"
    return env


def _probe_systemd_user_scope() -> bool:
    if not sys.platform.startswith("linux") or not shutil.which("systemd-run"):
        return False
    try:
        r = subprocess.run(
            ["systemd-run", "--user", "--scope", "-p", "CPUWeight=15", "-p", "MemorySwapMax=0", "--", "true"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=5,
            check=False,
        )
        return r.returncode == 0
    except Exception:
        return False


def build_low_priority_prefix(
    enable: bool,
    *,
    memory_high: str = "4G",
    cpu_weight: int = 15,
    io_weight: int = 15,
    has_systemd_scope: bool | None = None,
    has_nice: bool | None = None,
    has_ionice: bool | None = None,
) -> list[str]:
    """Return a gentle Linux background-execution prefix (zero swap, low CPU/IO weight, nice 19, ionice idle)."""
    if not enable:
        return []
    prefix: list[str] = []
    use_sd = _probe_systemd_user_scope() if has_systemd_scope is None else has_systemd_scope
    if use_sd:
        prefix += [
            "systemd-run", "--user", "--scope",
            "-p", f"CPUWeight={int(cpu_weight)}",
            "-p", f"IOWeight={int(io_weight)}",
            "-p", "MemorySwapMax=0",
            "-p", f"MemoryHigh={memory_high}",
            "--",
        ]
    use_nice = bool(shutil.which("nice")) if has_nice is None else has_nice
    if use_nice:
        prefix += ["nice", "-n", "19"]
    use_ionice = bool(shutil.which("ionice")) if has_ionice is None else has_ionice
    if use_ionice:
        prefix += ["ionice", "-c", "3"]
    return prefix


def render_target(
    target: dict,
    worktree: str | None = None,
    out_mp4: Path | None = None,
    concurrency: int | None = None,
    replace: bool = True,
    engine: str = "auto",
    shards: int | None = None,
    no_cache: bool = False,
    skip_check: bool = False,
    dry_run: bool = False,
    root: Path = ROOT,
    native_workers: int | None = None,
    burn_subtitles: bool | None = None,
    low_priority: bool | None = None,
) -> list[str]:
    lec = target["lecture"].lower()
    lec_dir = resolve_lecture_workdir(lec, worktree=worktree, root=root)
    use_low_prio = (
        low_priority
        if low_priority is not None
        else (os.environ.get("CS336_LOW_PRIORITY") in ("1", "true"))
    )
    workers = concurrency or (min(4, default_concurrency()) if use_low_prio else default_concurrency())
    eff_nw = native_workers
    if use_low_prio and eff_nw is None:
        eff_nw = min(3, DEFAULT_NATIVE_WORKERS)
    env = build_render_env(
        concurrency=workers,
        engine=engine,
        native_workers=eff_nw,
        skip_check=skip_check,
        burn_subtitles=burn_subtitles,
        root=root,
        create_tmp=not dry_run,
    )
    kind = target["kind"]

    if kind == "act":
        act_no = int(target["act"])
        script_path = lec_dir / "scripts" / "render-40m-act.mjs"
        if not script_path.is_file():
            raise FileNotFoundError(f"{lec_dir} 缺少 scripts/render-40m-act.mjs")
        cmd = ["node", "scripts/render-40m-act.mjs", str(act_no)]
        if out_mp4 is not None:
            cmd.append(str(Path(out_mp4).resolve()))
        if engine != "auto":
            cmd.append(f"--engine={engine}")
        if shards is not None:
            cmd.append(f"--shards={shards}")
        if no_cache:
            cmd.append("--no-cache")
        if skip_check:
            cmd.append("--skip-check")
    elif kind == "script":
        npm_script = target["script"]
        cmd = ["npm", "run", npm_script]
        if out_mp4 is not None:
            resolved_out = str(Path(out_mp4).resolve())
            has_40m_master = (lec_dir / "scripts" / "render-40m-master.mjs").is_file()
            # Legacy scripts (render:pilot, render:act1, render:act2-3, render:act4, render:full on non-40m L01) take [voice-dir] [output.mp4]
            if npm_script == "render:pilot":
                voice_dir = str((root / "local" / "voice" / f"{lec}-pilot").resolve())
                cmd += ["--", voice_dir, resolved_out]
            elif not has_40m_master and npm_script in ("render:act1", "render:act2-3", "render:act4", "render:full"):
                voice_dir = str((root / "local" / "voice" / lec).resolve())
                cmd += ["--", voice_dir, resolved_out]
            else:
                cmd += ["--", resolved_out]
    elif kind == "shots":
        cmd = ["node", "scripts/render-shots.mjs", f"--workers={workers}", f"--engine={engine}"]
        if replace:
            cmd.append("--replace")
        if out_mp4 is not None:
            cmd.append(f"--out-dir={Path(out_mp4).resolve()}")
    else:
        raise ValueError(f"未知渲染模式：{kind}")

    if use_low_prio:
        cmd = build_low_priority_prefix(True) + cmd
    if dry_run:
        return cmd
    gpu_tag = "NVIDIA RTX + Vulkan/NVENC" if has_nvidia_gpu(env) else "CPU fallback"
    nw_tag = env.get("CS336_NATIVE_WORKERS", "auto")
    no_subs = env.get("ANIM_BURN_SUBTITLES") == "0"
    sub_tag = ", subtitles=off" if no_subs else ""
    prio_tag = ", low-priority(swap=0)" if use_low_prio else ""
    with host_render_lock():
        with _temporary_no_subtitles_patch(lec_dir, enabled=no_subs):
            print(f"[render_host] (engine={engine}, {gpu_tag}, concurrency={workers}, native_workers={nw_tag}{sub_tag}{prio_tag}) cwd={lec_dir} -> {' '.join(cmd)}", flush=True)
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
    p.add_argument("--engine", choices=("auto", "native", "remotion"), default="auto", help="渲染引擎：auto（优先原生 Skia 直渲）/ native / remotion（Vulkan 分片）")
    p.add_argument("--shards", type=int, help="Remotion 分片进程数（仅 --engine=remotion 时生效，默认 4）")
    p.add_argument("--no-cache", action="store_true", help="跳过镜头级内容哈希缓存，强制全量重渲")
    p.add_argument("--skip-check", action="store_true", help="跳过前置重复门禁校验（当上一环节刚通过门禁时使用）")
    p.add_argument("--concurrency", type=int, help="覆盖 Remotion 并发渲染线程数（默认自动取 CPU 线程数一半，上限 16）")
    p.add_argument("--native-workers", type=int, help=f"限制原生 Skia 渲染并发 worker 数（默认 {DEFAULT_NATIVE_WORKERS}，降低本机 CPU/内存峰值，可显式覆盖）")
    p.add_argument("--no-replace", action="store_true", help="--shots 模式下复用已存在的镜头 MP4")
    sub_grp = p.add_mutually_exclusive_group()
    sub_grp.add_argument("--no-subtitles", action="store_true", help="输出干净无硬字幕画面（设置 ANIM_BURN_SUBTITLES=0，兼容 L01–L17 零脏文件临时补丁）")
    sub_grp.add_argument("--burn-subtitles", action="store_true", help="显式开启硬字幕烧录（设置 ANIM_BURN_SUBTITLES=1）")
    p.add_argument("--low-priority", action="store_true", help="极低优先级模式（systemd 零 swap + CPUWeight=15 + nice 19 + ionice idle，不干扰前台桌面工作）")
    p.add_argument("--dry-run", action="store_true", help="仅打印解析后的命令与环境，不实际执行")
    a = p.parse_args()

    if a.check_gpu:
        env = build_gpu_env(concurrency=a.concurrency)
        info = {
            "nvidia_gpu_available": has_nvidia_gpu(env),
            "default_concurrency": int(env["REMOTION_CONCURRENCY"]),
            "default_native_workers": int(env.get("CS336_NATIVE_WORKERS", DEFAULT_NATIVE_WORKERS)),
            "tmpdir": env["TMPDIR"],
            "default_gl_backend": env.get("REMOTION_GL", "vulkan"),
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

    burn_opt = False if a.no_subtitles else (True if a.burn_subtitles else None)
    cmd = render_target(
        target,
        worktree=a.worktree,
        out_mp4=a.out,
        concurrency=a.concurrency,
        replace=not a.no_replace,
        engine=a.engine,
        shards=a.shards,
        no_cache=a.no_cache,
        skip_check=a.skip_check,
        dry_run=a.dry_run,
        native_workers=a.native_workers,
        burn_subtitles=burn_opt,
        low_priority=True if a.low_priority else None,
    )
    if a.dry_run:
        print("CMD:", " ".join(cmd))


if __name__ == "__main__":
    main()
