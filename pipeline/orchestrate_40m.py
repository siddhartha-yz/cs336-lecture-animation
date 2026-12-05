#!/usr/bin/env python3
"""Decoupled multi-Act production orchestrator: independent Codex (local or Cloud) coding queue + host render queue + parallel review media prep."""
import argparse
import asyncio
import json
import os
from pathlib import Path
import sys
import time

import dispatch_codex
import render_host
import review_clips

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CODEX_WORKERS = 4
DEFAULT_RENDER_WORKERS = 2
DEFAULT_CLOUD_RENDER_WORKERS = 1


def _build_child_env(env: dict | None = None, root: Path = ROOT, create_tmp: bool = True) -> dict:
    return render_host.ensure_disk_tmpdir(env, root=root, create=create_tmp)


async def _run_async(cmd: list[str], cwd: Path = ROOT, env: dict | None = None) -> tuple[int, str, str]:
    child_env = _build_child_env(env, root=ROOT, create_tmp=True)
    proc = await asyncio.create_subprocess_exec(
        *cmd,
        cwd=str(cwd),
        env=child_env,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    out, err = await proc.communicate()
    return proc.returncode, out.decode("utf-8", errors="replace"), err.decode("utf-8", errors="replace")


async def extract_review_keyframes_parallel(
    mp4_path: Path,
    cues: list[dict],
    out_dir: Path,
    sample_indices: tuple[int, ...] = (0, 1, 3, 5, 6, 8, 10, 11),
    ffmpeg: str = "ffmpeg",
) -> list[str]:
    """Extract 1080p PNG keyframes in parallel via asyncio.gather (<0.5s for 8 frames)."""
    out_dir.mkdir(parents=True, exist_ok=True)
    if not cues:
        return []
    act_start_s = float(cues[0].get("start_s", 0.0))

    async def grab_one(idx: int) -> str | None:
        if idx < 0 or idx >= len(cues):
            return None
        c = cues[idx]
        local_mid = max(0.5, (float(c.get("start_s", act_start_s)) - act_start_s) + float(c.get("seconds", 10.0)) * 0.55)
        out_png = out_dir / f"cue{idx + 1:02d}_{c['id']}.png"
        rc, _, _ = await _run_async([
            ffmpeg, "-hide_banner", "-loglevel", "error", "-nostdin", "-y",
            "-ss", f"{local_mid:.2f}", "-i", str(mp4_path), "-frames:v", "1", str(out_png),
        ])
        return str(out_png) if rc == 0 and out_png.is_file() else None

    results = await asyncio.gather(*(grab_one(i) for i in sample_indices))
    return [p for p in results if p]


async def prepare_review_media_fast(
    mp4_path: Path,
    cues: list[dict],
    out_dir: Path,
    max_mb: float = 38.0,
) -> tuple[str, list[str]]:
    """Extract 8 keyframes in parallel and (only if >max_mb) transcode 720p30 preview via NVENC p4 / x264 veryfast."""
    pngs = await extract_review_keyframes_parallel(mp4_path, cues, out_dir)
    vid_for_read = mp4_path
    if mp4_path.is_file() and mp4_path.stat().st_size > int(max_mb * 1024 * 1024):
        compact = out_dir / f"{mp4_path.stem}_review_720p.mp4"
        ff_bin, enc = review_clips.resolve_ffmpeg_and_encoder("ffmpeg", "auto", root=ROOT)
        if enc == "nvenc":
            cmd = [
                ff_bin, "-hide_banner", "-loglevel", "error", "-nostdin", "-y",
                "-i", str(mp4_path), "-vf", "scale=1280:720", "-r", "30",
                "-c:v", "h264_nvenc", "-preset", "p4", "-b:v", "1200k",
                "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", str(compact),
            ]
        else:
            cmd = [
                ff_bin, "-hide_banner", "-loglevel", "error", "-nostdin", "-y",
                "-i", str(mp4_path), "-vf", "scale=1280:720", "-r", "30",
                "-c:v", "libx264", "-preset", "veryfast", "-crf", "24",
                "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", str(compact),
            ]
        rc, _, _ = await _run_async(cmd)
        if rc == 0 and compact.is_file():
            vid_for_read = compact
    return str(vid_for_read), pngs


def parse_act_targets(
    acts: list[int],
    issues: list[int] | None = None,
    prs: list[int] | None = None,
    render_only: bool = False,
) -> dict[int, tuple[str, int] | None]:
    if issues and prs:
        raise ValueError("--issues 与 --prs 不能同时指定")
    if render_only:
        if issues or prs:
            raise ValueError("--render-only 不能与 --issues / --prs 同时使用")
        return {act: None for act in acts}
    if issues is not None:
        if len(issues) != len(acts):
            raise ValueError(f"--issues 数量（{len(issues)}）必须与 --acts 数量（{len(acts)}）一致")
        return {act: ("issue", int(num)) for act, num in zip(acts, issues)}
    if prs is not None:
        if len(prs) != len(acts):
            raise ValueError(f"--prs 数量（{len(prs)}）必须与 --acts 数量（{len(acts)}）一致")
        return {act: ("pr", int(num)) for act, num in zip(acts, prs)}
    raise ValueError("必须显式指定 --issues <编号...>、--prs <编号...> 或 --render-only，避免静默跳过 Codex 派发")


def build_decoupled_plan(
    lecture: str,
    acts: list[int],
    codex_workers: int | None = None,
    render_workers: int | None = None,
    engine: str = "auto",
    targets: dict[int, tuple[str, int] | None] | None = None,
    cloud: bool = False,
    cloud_env: str | None = None,
    attempts: int = 1,
    cloud_submit_only: bool = False,
    apply_attempt: int | None = None,
    model: str | None = None,
    effort: str | None = None,
    native_workers: int | None = None,
    allow_network: bool = False,
) -> dict:
    eff_codex = codex_workers if codex_workers is not None else (max(1, len(acts)) if cloud else DEFAULT_CODEX_WORKERS)
    eff_render = render_workers if render_workers is not None else (DEFAULT_CLOUD_RENDER_WORKERS if cloud else DEFAULT_RENDER_WORKERS)
    eff_model = model or dispatch_codex.DEFAULT_MODEL
    eff_effort = effort or dispatch_codex.DEFAULT_EFFORT
    plan = {
        "lecture": lecture.lower(),
        "acts": list(acts),
        "mode": "cloud" if cloud else "local",
        "codex_workers": max(1, int(eff_codex)),
        "render_workers": max(1, int(eff_render)),
        "engine": engine,
        "model": eff_model,
        "effort": eff_effort,
        "allow_network": bool(allow_network),
        "branches": [f"feat/{lecture.lower()}-40m-act{a}" for a in acts],
    }
    if native_workers is not None:
        plan["native_workers"] = int(native_workers)
    if cloud:
        plan["cloud_env"] = dispatch_codex.lookup_cloud_env(cloud_env) or None
        plan["attempts"] = int(attempts)
        plan["cloud_submit_only"] = bool(cloud_submit_only)
        plan["auto_render"] = not cloud_submit_only and (int(attempts) == 1 or apply_attempt is not None)
    if targets is not None:
        plan["targets"] = {
            str(a): (f"{targets[a][0]}#{targets[a][1]}" if targets.get(a) else "render-only")
            for a in acts
        }
    return plan


async def run_act_decoupled(
    lecture: str,
    act_no: int,
    issue_or_pr: tuple[str, int] | None,
    codex_sem: asyncio.Semaphore,
    render_sem: asyncio.Semaphore,
    engine: str = "auto",
    concurrency: int | None = None,
    skip_codex: bool = False,
    cloud: bool = False,
    cloud_env: str | None = None,
    cloud_branch: str | None = None,
    attempts: int = 1,
    apply_attempt: int | None = None,
    cloud_submit_only: bool = False,
    poll_interval: int = dispatch_codex.DEFAULT_CLOUD_POLL_SECONDS,
    cloud_timeout: int = dispatch_codex.DEFAULT_CLOUD_TIMEOUT_SECONDS,
    model: str | None = None,
    effort: str | None = None,
    native_workers: int | None = None,
    allow_network: bool = False,
) -> dict:
    branch = f"feat/{lecture.lower()}-40m-act{act_no}"
    t0 = time.time()
    codex_s = 0.0
    if not skip_codex and issue_or_pr is not None:
        kind, num = issue_or_pr
        flag = "--issue" if kind == "issue" else "--pr"
        dispatch_cmd = [
            sys.executable, "pipeline/dispatch_codex.py",
            flag, str(num), "--worktree", branch, "--skip-post-render",
            "--model", model or dispatch_codex.DEFAULT_MODEL,
            "--effort", effort or dispatch_codex.DEFAULT_EFFORT,
        ]
        if allow_network:
            dispatch_cmd.append("--allow-network")
        if cloud:
            dispatch_cmd += [
                "--cloud",
                "--cloud-env", dispatch_codex.resolve_cloud_env(cloud_env),
                "--attempts", str(int(attempts)),
                "--poll-interval", str(int(poll_interval)),
                "--cloud-timeout", str(int(cloud_timeout)),
            ]
            if cloud_branch:
                dispatch_cmd += ["--cloud-branch", cloud_branch]
            if apply_attempt is not None:
                dispatch_cmd += ["--apply-attempt", str(int(apply_attempt))]
            if cloud_submit_only:
                dispatch_cmd.append("--cloud-submit-only")
        else:
            dispatch_cmd.append("--local")
        async with codex_sem:
            tc0 = time.time()
            rc, out, err = await _run_async(dispatch_cmd)
            codex_s = time.time() - tc0
            if rc != 0:
                raise RuntimeError(f"[{lecture} Act {act_no}] Codex failed ({rc}):\n{err[-800:]}\n{out[-800:]}")
    # Skip local host render if cloud submit-only or Best-of-N awaits manual attempt selection
    should_render = not (cloud and (cloud_submit_only or (int(attempts) > 1 and apply_attempt is None)))
    render_s = 0.0
    if should_render:
        # Codex semaphore is now released immediately so another Act can code while this Act renders on host!
        async with render_sem:
            tr0 = time.time()
            cmd = [
                sys.executable, "pipeline/render_host.py",
                lecture.lower(), "--act", str(act_no), "--worktree", branch,
                "--engine", engine, "--skip-check",
            ]
            if concurrency is not None:
                cmd += ["--concurrency", str(concurrency)]
            if native_workers is not None:
                cmd += ["--native-workers", str(native_workers)]
            rc, out, err = await _run_async(cmd)
            render_s = time.time() - tr0
            if rc != 0:
                raise RuntimeError(f"[{lecture} Act {act_no}] Host render failed ({rc}):\n{err[-800:]}\n{out[-800:]}")
    return {
        "lecture": lecture.lower(),
        "act": act_no,
        "branch": branch,
        "mode": "cloud" if cloud else "local",
        "codex_seconds": round(codex_s, 1),
        "render_seconds": round(render_s, 1),
        "render_skipped": not should_render,
        "total_seconds": round(time.time() - t0, 1),
    }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("lecture", help="讲次 slug（如 l01、mit1806-l01、phys101-l01）")
    p.add_argument("--acts", type=int, nargs="+", default=None, help="要调度的分幕列表（缺省自动读取 intake/<slug>/brief.json 分幕数，默认 1..7）")
    p.add_argument("--issues", type=int, nargs="+", help="与 --acts 一一对应的 GitHub Issue 编号（用于 Codex 首轮编码）")
    p.add_argument("--prs", type=int, nargs="+", help="与 --acts 一一对应的 GitHub PR 编号（用于 Codex 返工）")
    p.add_argument("--codex-workers", type=int, default=None, help=f"Codex 编码并发上限（本地默认 {DEFAULT_CODEX_WORKERS}，--cloud 默认全幕并发）")
    p.add_argument("--render-workers", type=int, default=None, help=f"宿主机渲染并发上限（本地默认 {DEFAULT_RENDER_WORKERS}，--cloud 默认 {DEFAULT_CLOUD_RENDER_WORKERS} 以减轻本机负载）")
    p.add_argument("--cloud", action="store_true", help="显式将全部 Codex 编码任务派发到 OpenAI Codex Cloud 云端容器（若 .env 或环境变量已配 CODEX_CLOUD_ENV 则默认自动启用）")
    p.add_argument("--local", action="store_true", help="强制使用本地 Codex CLI（覆盖 .env 中的 CODEX_CLOUD_ENV 自动云端路由）")
    p.add_argument("--cloud-env", default=None, help=f"Codex Cloud 环境 ID（缺省读取环境变量或 .env 中的 {dispatch_codex.CLOUD_ENV_VAR}）")
    p.add_argument("--cloud-branch", default=None, help="Codex Cloud 检出的远端分支（默认 Issue 用 main，PR 用 headRefName）")
    p.add_argument("--attempts", type=int, default=1, help="Codex Cloud 每幕 Best-of-N 尝试次数（1..4，默认 1）")
    p.add_argument("--apply-attempt", type=int, default=None, help="云端 Best-of-N 完成后显式指定 apply 第几个 attempt（1-based）")
    p.add_argument("--cloud-submit-only", action="store_true", help="仅并发提交全部 Codex Cloud 任务后立刻退出，不等待也不渲染")
    p.add_argument("--poll-interval", type=int, default=dispatch_codex.DEFAULT_CLOUD_POLL_SECONDS)
    p.add_argument("--cloud-timeout", type=int, default=dispatch_codex.DEFAULT_CLOUD_TIMEOUT_SECONDS)
    p.add_argument("--model", default=None, help=f"可选覆盖 Codex 模型（默认 {dispatch_codex.DEFAULT_MODEL}）")
    p.add_argument("--effort", choices=dispatch_codex.VALID_EFFORTS, default=None, help=f"可选覆盖 Codex 推理档位（默认 {dispatch_codex.DEFAULT_EFFORT}，支持 --effort max）")
    p.add_argument("--allow-network", action="store_true", help="显式允许本地 Codex 沙箱联网（默认关闭，防搜 arXiv 耗额）")
    p.add_argument("--engine", choices=("auto", "native", "remotion"), default="auto")
    p.add_argument("--concurrency", type=int, help="可选覆盖单幕 Remotion 并发线程数")
    p.add_argument("--native-workers", type=int, default=None, help=f"可选覆盖原生 Skia 渲染并发 worker 数（默认由 render_host.py 设为 {render_host.DEFAULT_NATIVE_WORKERS}）")
    p.add_argument("--render-only", action="store_true", help="跳过 Codex，仅用双队列渲染指定分幕")
    p.add_argument("--dry-run", action="store_true", help="仅打印双信号量调度计划，不执行")
    a = p.parse_args()

    resolved_acts = a.acts
    if resolved_acts is None:
        brief_path = ROOT / "intake" / a.lecture.lower() / "brief.json"
        if brief_path.is_file():
            b = json.loads(brief_path.read_text(encoding="utf-8"))
            if isinstance(b.get("act_scene_counts"), list) and b["act_scene_counts"]:
                resolved_acts = list(range(1, len(b["act_scene_counts"]) + 1))
            elif b.get("acts"):
                resolved_acts = list(range(1, int(b["acts"]) + 1))
        if resolved_acts is None:
            resolved_acts = [1, 2, 3, 4, 5, 6, 7]

    if a.dry_run and not a.render_only and a.issues is None and a.prs is None:
        targets = None
    else:
        try:
            targets = parse_act_targets(resolved_acts, issues=a.issues, prs=a.prs, render_only=a.render_only)
        except ValueError as exc:
            p.error(str(exc))

    try:
        in_cloud = dispatch_codex.resolve_cloud_mode(
            cloud_flag=a.cloud,
            local_flag=a.local,
            explicit_env=a.cloud_env,
        )
    except ValueError as exc:
        p.error(str(exc))

    if in_cloud and not a.render_only and not a.dry_run:
        try:
            dispatch_codex.resolve_cloud_env(a.cloud_env)
        except ValueError as exc:
            p.error(str(exc))

    plan = build_decoupled_plan(
        a.lecture, resolved_acts, a.codex_workers, a.render_workers, a.engine,
        targets=targets, cloud=in_cloud, cloud_env=a.cloud_env,
        attempts=a.attempts, cloud_submit_only=a.cloud_submit_only,
        apply_attempt=a.apply_attempt, model=a.model, effort=a.effort,
        native_workers=a.native_workers, allow_network=a.allow_network,
    )
    if a.dry_run:
        print(json.dumps(plan, ensure_ascii=False, indent=2))
        return

    async def _run():
        codex_sem = asyncio.Semaphore(plan["codex_workers"])
        render_sem = asyncio.Semaphore(plan["render_workers"])
        return await asyncio.gather(*(
            run_act_decoupled(
                a.lecture, act_no, targets[act_no], codex_sem, render_sem,
                engine=a.engine, concurrency=a.concurrency, skip_codex=a.render_only,
                cloud=in_cloud, cloud_env=a.cloud_env, cloud_branch=a.cloud_branch,
                attempts=a.attempts, apply_attempt=a.apply_attempt,
                cloud_submit_only=a.cloud_submit_only,
                poll_interval=a.poll_interval, cloud_timeout=a.cloud_timeout,
                model=a.model, effort=a.effort, native_workers=a.native_workers,
                allow_network=a.allow_network,
            )
            for act_no in resolved_acts
        ))

    outcomes = asyncio.run(_run())
    print(json.dumps(outcomes, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
