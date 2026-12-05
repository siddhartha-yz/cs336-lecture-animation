#!/usr/bin/env python3
"""Dispatch a GitHub Issue or PR review rework to local Codex CLI or Codex Cloud, then render on host GPU."""
import argparse
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import time

import render_host

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_MODEL = "gpt-6.2-astra"
DEFAULT_EFFORT = "high"
DEFAULT_PR_EFFORT = "high"
DEFAULT_SANDBOX = "workspace-write"
DEFAULT_CLOUD_POLL_SECONDS = 20
DEFAULT_CLOUD_TIMEOUT_SECONDS = 3600
CLOUD_ENV_VAR = "CODEX_CLOUD_ENV"


def fetch_gh_json(kind, number):
    if kind == "issue":
        fields = "number,title,body,url,labels"
        cmd = ["gh", "issue", "view", str(number), "--json", fields]
    else:
        fields = "number,title,body,url,headRefName,labels,reviews,comments"
        cmd = ["gh", "pr", "view", str(number), "--json", fields]
    out = subprocess.check_output(cmd, cwd=ROOT, text=True)
    return json.loads(out)


def build_issue_prompt(issue, host_render=True, in_worktree=False, in_cloud=False):
    if in_cloud:
        render_step = (
            "5. **当前运行在 Codex Cloud 云端容器（无本地音频与独显）**：严禁跑整幕/全片 MP4 渲染；"
            "请以 `intake/<id>/voice-manifest.json`（存在 `local/voice/<id>/voice-manifest.json` 时优先）作为 60fps 整数帧表基准，跑通全部静态/帧钟门禁即可。\n"
        )
        git_step = (
            "6. **云端任务产出方式**：直接将最终代码改动留在当前工作树（无需执行 `git push` 或 `gh pr create`），"
            "由宿主机通过 `codex cloud apply` 拉回本地 worktree 后统一执行高速渲染与分支提交。\n\n"
        )
    else:
        if host_render:
            render_step = (
                "5. **沙箱内只做快速抽检，严禁跑全幕/全片母片长渲染**：用 `npm run still` 或 `<=120` 帧短片段抽检关键帧构图与接点无误即可；"
                "退出后由外部宿主机 `pipeline/render_host.py` 直接启用原生 Canvas 2D 多核直渲快车道（或 Vulkan + `h264_nvenc` 分片）与镜头哈希缓存生成 `local/renders/<id>/` 审片母片。\n"
            )
        else:
            render_step = (
                "5. 本地渲染带声审片母片 MP4 到 `local/renders/<id>/`（严禁将音视频提交到 Git；无需切 `<10 MB` 小片）。\n"
            )
        if in_worktree:
            git_step = (
                "6. **当前运行在受管 Git worktree 沙箱中**：无需在沙箱内执行 `git commit` / `git push` / `gh pr create`，"
                "完成代码与全部门禁校验后直接输出自检总结退出，由宿主机编排器统一执行高速渲染与分支同步。\n\n"
            )
        else:
            git_step = (
                f"6. 推送分支并提交 PR（正文关联 `Closes #{issue['number']}`，贴出自检与本地母片路径），给 PR 打上 `stage:in-review` 与 `owner:gemini`。\n\n"
            )
    step1 = (
        f"1. 你在 Codex Cloud 容器内执行 Issue #{issue['number']}，无需修改远程 GitHub Issue 标签。\n"
        if in_cloud
        else f"1. 开始前先确认 Issue #{issue['number']} 状态（非 worktree 受管模式下切换为 `stage:in-progress`）。\n"
    )
    step2 = (
        "2. 直接在当前检出分支的 `lectures/<id>/`（及本单授权的分片目录）内使用 Remotion 实现。\n"
        if in_cloud
        else "2. 从当前默认主干切出特性分支，仅在 `lectures/<id>/`（及本单授权的分片目录）内使用 Remotion 实现。\n"
    )
    return (
        f"你正在本仓库执行 GitHub Issue #{issue['number']}（{issue['title']}）。\n"
        f"链接：{issue.get('url', '')}\n\n"
        "请严格遵循根目录 `AGENTS.md`：\n"
        + step1
        + step2
        + "3. 严禁修改 `intake/<id>/` 定稿文本或已锁定的 Gemini TTS 音轨；所有镜头帧数严格遵循 `voice-manifest.json`（优先 `local/voice/<id>/`，云端回退 `intake/<id>/`）的 60fps 整数帧表，逐词/分句节拍优先直接读取纯文本 `intake/<id>/word-timings.json`（若存在预切片 `act<k>-brief.md` 则直接读该切片简报，免通读整讲大文件）；**严禁运行或加载任何本地 Whisper / PyTorch ASR 模型**（如 `whisper`、`faster-whisper`、`whisper-model`）；**彻底离线禁搜：严禁调用 web / arXiv / GitHub 搜索工具，严禁末尾自写 PIL 拼图或 `view_image` 循环看图脚本**。\n"
        + "   - **防复发与金标红线（`#345`/`#346`/`#449`）**：严禁在 `src/story.ts` 写入旧版 `Math.round(m.x/24)` / `m.a >= 0.45` / `|ΔsumA| >= 9.0` 硬切误判逻辑（必须复用 `src/hard-cuts.ts` 相邻帧真硬切检测）；严禁对平滑移动/扫描元素使用 `Math.round`/`Math.floor` 导致离散跳格；**`#345` 画面 `.ts` 内一切小数、百分比、容量与模型规模必须使用自然阿拉伯数字（如 `0.98`、`7B`、`25%`、`372 TB`，严禁写成 `零点九八`、`七 B`、`百分之二十五`、`八成零二` 等汉字拼数）**；**严禁意译省略英文中段转折从句或尾句**，每镜须保持完整 1:1 逐句覆盖、零首尾空格、无单条字幕 5–10s 拉伸冻结、末条字幕无早退尾空窗（`tail_gap <= 60f`）；**严禁在 `/tmp` 创建大体积抽帧/渲染临时目录**，必须使用 `local/tmp/` 并在脚本结束时清理。\n"
        + "4. 完成前必须跑通：`python3 pipeline/lecture.py check <id>`、`python3 pipeline/check_palette.py lectures/<id>`、`python3 pipeline/check_guardrails.py --strict-sub-coverage --strict-gold lectures/<id>`、`python3 -m unittest discover -s pipeline/tests`、`npm run typecheck`、`npm run check:frames`（已内置 `lint:visuals` 与并行分幕帧钟校验，无需重复单跑 `lint:visuals`）。\n"
        + render_step
        + git_step
        + "--- Issue 正文 ---\n"
        + f"{issue.get('body', '').strip()}\n"
    )


def build_pr_rework_prompt(pr, host_render=True, in_worktree=False, in_cloud=False):
    reviews = pr.get("reviews") or []
    latest_reviews = "\n\n".join(
        f"[{r.get('state', '')}] {r.get('body', '').strip()}"
        for r in reviews[-3:]
        if r.get("body", "").strip()
    )
    if in_cloud:
        render_step = (
            "3. **当前运行在 Codex Cloud 云端容器**：严禁跑整幕/全片 MP4 渲染；跑通全部静态、配色与帧钟门禁即可。\n"
        )
        git_step = (
            "4. **云端任务产出方式**：直接将修复改动留在当前工作树（无需执行 `git push`），"
            "由宿主机通过 `codex cloud apply` 拉回本地 worktree 后执行高速重渲与分支推送。\n\n"
        )
    else:
        if host_render:
            render_step = (
                "3. **沙箱内只抽检受改动的坏镜/接点关键帧（`npm run still` 或 `<=120` 帧短片段），不要在沙箱内全幕/全片软编长渲染**："
                "当你校验通过退出后，外部宿主机 `pipeline/render_host.py` 会自动调用本机 RTX 独显重新渲染更新 `local/renders/<id>/` 下的审片母片。\n"
            )
        else:
            render_step = "3. 重新渲染更新 `local/renders/<id>/` 下的本地审片母片。\n"
        if in_worktree:
            git_step = (
                "4. **当前运行在受管 Git worktree 沙箱中**：无需在沙箱内执行 `git commit` / `git push`，"
                "逐条修复并通过门禁后直接输出修复总结退出，由宿主机编排器执行独显重渲与分支同步。\n\n"
            )
        else:
            git_step = (
                f"4. 推送更新到 PR #{pr['number']}，在 PR 下评论说明逐条修复结果与最新母片路径，并将标签切回 `stage:in-review`、`owner:gemini`。\n\n"
            )
    return (
        f"你正在返工 GitHub PR #{pr['number']}（{pr['title']}），分支：`{pr.get('headRefName', '')}`。\n"
        f"链接：{pr.get('url', '')}\n\n"
        "请严格遵循根目录 `AGENTS.md`：\n"
        f"1. 在分支 `{pr.get('headRefName', '')}` 上逐条修复下方最新 Review 中的所有 Blocking 问题；只修坏镜和相邻接点，不破坏已验收镜头，不改动 `intake/` 或锁定音轨；逐词节拍直接读 `intake/<id>/word-timings.json`，**严禁加载本地 Whisper / PyTorch ASR 模型**。\n"
        "   - **防复发与金标红线（`#345`/`#346`）**：保留 `src/hard-cuts.ts` 相邻帧真硬切检测（严禁回退 24px 网格桶 / `m.a >= 0.45` 误判）；平滑移动/扫描元素禁用 `Math.round`/`Math.floor` 导致跳格；**`#345` 画面 `.ts` 数字一律用自然阿拉伯数字（严禁汉字拼数如 `零点九八`、`七 B`、`百分之xx`）**；**严禁意译省略英文中段转折从句或尾句**，每镜须保持 1:1 逐句覆盖、零首尾空格、无单条字幕 5–10s 拉伸冻结、末条字幕覆盖至有效尾音（`tail_gap <= 60f`）；**彻底离线禁搜 arXiv/GitHub，严禁末尾写 PIL/`view_image` 看图循环**；**严禁在 `/tmp` 创建大体积抽帧/渲染临时目录**，必须使用 `local/tmp/` 并在脚本结束时清理。\n"
        "2. 重新跑通本地门禁（`lecture.py check`、`check_palette.py`、`check_guardrails.py --strict-sub-coverage --strict-gold`、`unittest`、`typecheck`、`npm run check:frames`，已内置 `lint:visuals` 无需重复单跑）。\n"
        + render_step
        + git_step
        + "--- 最新 Review 意见 ---\n"
        + f"{latest_reviews or '请执行 gh pr view 查看完整 Review 与评论。'}\n"
    )


def _git_ref_exists(ref_name: str, root: Path = ROOT) -> bool:
    return subprocess.run(
        ["git", "show-ref", "--verify", "--quiet", ref_name],
        cwd=root,
    ).returncode == 0


def build_subprocess_env(base_env: dict | None = None, root: Path = ROOT, create_tmp: bool = True) -> dict:
    """Ensure Codex and child processes write temp files to NVMe local/tmp instead of /tmp tmpfs."""
    return render_host.ensure_disk_tmpdir(base_env, root=root, create=create_tmp)


def link_worktree_shared_dirs(wt_dir: Path, root: Path = ROOT):
    wt_local = wt_dir / "local"
    root_local = root / "local"
    if root_local.is_dir() and not wt_local.exists() and not wt_local.is_symlink():
        # Avoid ELOOP self-cycle (local/worktrees/<slug>/local -> local) by linking shared asset subdirs only.
        wt_local.mkdir(parents=True, exist_ok=True)
        (root_local / "tmp").mkdir(parents=True, exist_ok=True)
        for sub in ("voice", "music", "renders", "transcripts", "review-frames", "tmp"):
            src = root_local / sub
            dst = wt_local / sub
            if src.exists() and not dst.exists() and not dst.is_symlink():
                dst.symlink_to(src)
    for nm in (root / "lectures").glob("*/node_modules"):
        target_nm = wt_dir / "lectures" / nm.parent.name / "node_modules"
        if target_nm.parent.is_dir() and not target_nm.exists() and not target_nm.is_symlink():
            target_nm.symlink_to(nm)


def prepare_worktree(branch_or_path, base_ref="HEAD", root: Path = ROOT):
    cand = Path(branch_or_path)
    if cand.is_dir() and (cand / ".git").exists():
        wt_dir = cand.resolve()
        link_worktree_shared_dirs(wt_dir, root=root)
        return wt_dir

    branch_name = str(branch_or_path).strip()
    if not branch_name or branch_name.startswith("local/worktrees/"):
        raise ValueError(f"无效的分支名或不存在的 worktree 路径：{branch_or_path}")

    wt_dir = root / "local" / "worktrees" / branch_name.replace("/", "__")
    if not wt_dir.exists():
        wt_dir.parent.mkdir(parents=True, exist_ok=True)
        # Never pass '-B' on an existing branch so PR rework history is never wiped.
        if _git_ref_exists(f"refs/heads/{branch_name}", root=root):
            cmd = ["git", "worktree", "add", str(wt_dir), branch_name]
        elif _git_ref_exists(f"refs/remotes/origin/{branch_name}", root=root):
            cmd = ["git", "worktree", "add", "-b", branch_name, str(wt_dir), f"origin/{branch_name}"]
        else:
            cmd = ["git", "worktree", "add", "-b", branch_name, str(wt_dir), base_ref]
        subprocess.run(cmd, cwd=root, check=True)
    else:
        cur_branch = subprocess.check_output(
            ["git", "-C", str(wt_dir), "rev-parse", "--abbrev-ref", "HEAD"],
            text=True,
        ).strip()
        if cur_branch != branch_name:
            raise RuntimeError(f"worktree {wt_dir} 当前检出分支为 {cur_branch}，与请求的 {branch_name} 不一致")
    link_worktree_shared_dirs(wt_dir, root=root)
    return wt_dir


VALID_EFFORTS = ("low", "medium", "high", "max")


def build_codex_command(
    prompt,
    model=DEFAULT_MODEL,
    effort=DEFAULT_EFFORT,
    sandbox=DEFAULT_SANDBOX,
    allow_network=False,
    output_file=None,
    codex_bin="codex",
    workdir=ROOT,
    root=ROOT,
):
    if effort not in VALID_EFFORTS:
        raise ValueError(f"effort 必须属于 {VALID_EFFORTS}，当前：{effort!r}")
    cmd = [
        codex_bin,
        "exec",
        "-m",
        model,
        "-c",
        f'model_reasoning_effort="{effort}"',
        "-s",
        sandbox,
        "-C",
        str(workdir),
    ]
    if sandbox == "workspace-write":
        net_val = "true" if allow_network else "false"
        cmd += ["-c", f"sandbox_workspace_write.network_access={net_val}"]
        if Path(workdir).resolve() != Path(root).resolve():
            cmd += ["--add-dir", str(Path(root) / ".git"), "--add-dir", str(Path(root) / "local")]
    if output_file is not None:
        cmd += ["-o", str(output_file)]
    cmd.append(prompt)
    return cmd


def resolve_effort(explicit_effort: str | None, is_pr: bool) -> str:
    if explicit_effort is not None:
        if explicit_effort not in VALID_EFFORTS:
            raise ValueError(f"effort 必须属于 {VALID_EFFORTS}，当前：{explicit_effort!r}")
        return explicit_effort
    return DEFAULT_PR_EFFORT if is_pr else DEFAULT_EFFORT


def _read_dotenv_var(name: str, root: Path = ROOT) -> str:
    env_file = root / ".env"
    if not env_file.is_file():
        return ""
    for raw in env_file.read_text(encoding="utf-8", errors="ignore").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        if k.strip() == name:
            return v.strip().strip('"').strip("'")
    return ""


def lookup_cloud_env(explicit_env: str | None = None, root: Path = ROOT) -> str:
    return (explicit_env or os.environ.get(CLOUD_ENV_VAR, "") or _read_dotenv_var(CLOUD_ENV_VAR, root=root)).strip()


def resolve_cloud_mode(
    cloud_flag: bool = False,
    local_flag: bool = False,
    explicit_env: str | None = None,
    root: Path = ROOT,
) -> bool:
    if cloud_flag and local_flag:
        raise ValueError("--cloud 与 --local 不能同时指定")
    if local_flag:
        return False
    if cloud_flag:
        return True
    return bool(lookup_cloud_env(explicit_env, root=root))


def resolve_cloud_env(explicit_env: str | None, root: Path = ROOT) -> str:
    env_id = lookup_cloud_env(explicit_env, root=root)
    if not env_id:
        raise ValueError(
            f"Codex Cloud 模式必须通过 --cloud-env、环境变量 {CLOUD_ENV_VAR} 或仓库根目录 .env 中的 {CLOUD_ENV_VAR}=... 指定环境 ID"
            "（先在 https://chatgpt.com/codex 创建仓库环境，或运行 codex cloud 查看）"
        )
    return env_id


def build_codex_cloud_command(
    prompt,
    env_id,
    branch=None,
    attempts=1,
    model=None,
    effort=None,
    codex_bin="codex",
):
    resolved_env = resolve_cloud_env(env_id)
    attempts_int = int(attempts)
    if attempts_int < 1 or attempts_int > 4:
        raise ValueError(f"--attempts 必须在 1..4 之间，当前：{attempts!r}")
    cmd = [codex_bin, "cloud", "exec", "--env", resolved_env, "--attempts", str(attempts_int)]
    if branch and str(branch).strip():
        cmd += ["--branch", str(branch).strip()]
    if model:
        cmd += ["-c", f'model="{model}"']
    if effort:
        if effort not in VALID_EFFORTS:
            raise ValueError(f"effort 必须属于 {VALID_EFFORTS}，当前：{effort!r}")
        cmd += ["-c", f'model_reasoning_effort="{effort}"']
    cmd.append(prompt)
    return cmd


_CLOUD_TASK_PATTERNS = (
    re.compile(r"/tasks/(task_[A-Za-z0-9_-]{6,})"),
    re.compile(r"\b(task_[A-Za-z0-9_-]{6,})\b"),
    re.compile(r"task[_\s-]*id\s*[:=]\s*([A-Za-z0-9_-]{8,})", re.I),
)


def parse_cloud_task_id(output: str) -> str | None:
    if not output:
        return None
    for pat in _CLOUD_TASK_PATTERNS:
        m = pat.search(output)
        if m:
            return m.group(1)
    return None


_READY_TOKENS = ("ready", "completed", "succeeded", "done", "applied")
_FAILED_TOKENS = ("failed", "error", "errored", "cancelled", "canceled", "aborted")
_RUNNING_TOKENS = ("pending", "queued", "running", "in_progress", "in-progress", "working", "processing", "starting")


def parse_cloud_task_status(output: str) -> str:
    text = (output or "").strip()
    if not text:
        return "unknown"
    try:
        parsed = json.loads(text)
        if isinstance(parsed, dict):
            raw_state = str(parsed.get("status") or parsed.get("state") or "").strip().lower()
            if raw_state in _FAILED_TOKENS:
                return "failed"
            if raw_state in _READY_TOKENS:
                return "ready"
            if raw_state in _RUNNING_TOKENS:
                return "running"
    except json.JSONDecodeError:
        pass
    low = text.lower()
    # Prefer bracketed / labeled status lines first so arbitrary prompt words don't cause false positives.
    for pat in (
        re.compile(r"\[([a-z_-]+)\]"),
        re.compile(r"\b(?:status|state)\s*[:=]\s*([a-z_-]+)"),
    ):
        for m in pat.finditer(low):
            tok = m.group(1)
            if tok in _FAILED_TOKENS:
                return "failed"
            if tok in _READY_TOKENS:
                return "ready"
            if tok in _RUNNING_TOKENS:
                return "running"
    for tok in _FAILED_TOKENS:
        if re.search(rf"\b{re.escape(tok)}\b", low):
            return "failed"
    for tok in _READY_TOKENS:
        if re.search(rf"\b{re.escape(tok)}\b", low):
            return "ready"
    for tok in _RUNNING_TOKENS:
        if re.search(rf"\b{re.escape(tok)}\b", low):
            return "running"
    return "unknown"


def wait_for_cloud_task(
    task_id: str,
    codex_bin: str = "codex",
    poll_seconds: int = DEFAULT_CLOUD_POLL_SECONDS,
    timeout_seconds: int = DEFAULT_CLOUD_TIMEOUT_SECONDS,
) -> tuple[str, str]:
    deadline = time.time() + max(1, int(timeout_seconds))
    last_out = ""
    while True:
        proc = subprocess.run(
            [codex_bin, "cloud", "status", task_id],
            cwd=ROOT,
            capture_output=True,
            text=True,
        )
        last_out = ((proc.stdout or "") + "\n" + (proc.stderr or "")).strip()
        state = parse_cloud_task_status(last_out)
        if state in ("ready", "failed"):
            return state, last_out
        if time.time() >= deadline:
            return "timeout", last_out
        time.sleep(max(1, int(poll_seconds)))


def apply_cloud_task(
    task_id: str,
    workdir: Path,
    attempt: int | None = None,
    codex_bin: str = "codex",
) -> None:
    cmd = [codex_bin, "cloud", "apply"]
    if attempt is not None:
        cmd += ["--attempt", str(int(attempt))]
    cmd.append(task_id)
    subprocess.run(cmd, cwd=workdir, check=True)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    target = p.add_mutually_exclusive_group(required=True)
    target.add_argument("--issue", type=int, help="派发给 Codex 的 GitHub Issue 编号")
    target.add_argument("--pr", type=int, help="需要返工的 GitHub PR 编号")
    p.add_argument("--model", default=DEFAULT_MODEL, help=f"Codex 模型（默认 {DEFAULT_MODEL}）")
    p.add_argument("--effort", default=None, choices=VALID_EFFORTS, help=f"推理档位（默认 {DEFAULT_EFFORT}，复杂几何返工可传 --effort max）")
    p.add_argument("--sandbox", default=DEFAULT_SANDBOX, choices=("read-only", "workspace-write", "danger-full-access"))
    net_grp = p.add_mutually_exclusive_group()
    net_grp.add_argument("--allow-network", action="store_true", help="显式允许 workspace-write 沙箱联网（默认关闭以杜绝搜 arXiv 耗额）")
    net_grp.add_argument("--no-network", action="store_true", help="显式禁止沙箱联网（现已是默认行为，保留兼容）")
    p.add_argument("--worktree", help="在 local/worktrees/<branch> 下使用隔离 Git worktree 并发运行或接收云端 diff（如 feat/l01-40m-act3）")
    p.add_argument("--cloud", action="store_true", help="强制提交到 OpenAI Codex Cloud 云端容器执行（当 .env 或环境已设 CODEX_CLOUD_ENV 时默认自动走云端）")
    p.add_argument("--local", action="store_true", help="强制在本地 Codex CLI 执行（覆盖 .env/环境变量中的 CODEX_CLOUD_ENV 自动云端路由）")
    p.add_argument("--cloud-env", default=None, help=f"Codex Cloud 环境 ID（缺省自动读取环境变量或 .env 中的 {CLOUD_ENV_VAR}）")
    p.add_argument("--cloud-branch", default=None, help="Codex Cloud 检出的远端分支（默认 PR 用 headRefName，Issue 用 main）")
    p.add_argument("--attempts", type=int, default=1, help="Codex Cloud 并行 Best-of-N 尝试次数（1..4，默认 1）")
    p.add_argument("--apply-attempt", type=int, default=None, help="云端完成后显式指定 apply 第几个 attempt（1-based；当 --attempts>1 时需指定才会自动 apply）")
    p.add_argument("--cloud-submit-only", action="store_true", help="仅提交 Codex Cloud 任务并记录 task_id 后立即返回，不等待也不本地 apply")
    p.add_argument("--poll-interval", type=int, default=DEFAULT_CLOUD_POLL_SECONDS, help=f"Codex Cloud 状态轮询间隔秒数（默认 {DEFAULT_CLOUD_POLL_SECONDS}s）")
    p.add_argument("--cloud-timeout", type=int, default=DEFAULT_CLOUD_TIMEOUT_SECONDS, help=f"Codex Cloud 最长等待秒数（默认 {DEFAULT_CLOUD_TIMEOUT_SECONDS}s）")
    p.add_argument("--codex-render", action="store_true", help="回退为在 Codex 沙箱内软渲染母片（默认在沙箱外由宿主机高速渲染）")
    p.add_argument("--skip-post-render", action="store_true", help="Codex 退出后跳过自动触发 render_host.py（供双信号量编排器解耦调度）")
    p.add_argument("--sync-pr", action="store_true", help="--worktree 模式下在宿主机自动提交 lectures/ 改动并推送到远端分支")
    p.add_argument("--lecture", help="显式指定宿主机渲染讲次 ID（默认从分支名或标题自动推断）")
    p.add_argument("--act", type=int, help="显式指定宿主机渲染 40m 分幕编号（如 1..7）")
    p.add_argument("--engine", choices=("auto", "native", "remotion"), default="auto", help="宿主机渲染引擎（默认 auto：优先原生 Skia 直渲，回退 Vulkan 分片）")
    p.add_argument("--concurrency", type=int, help="宿主机 Remotion 并发线程数（默认取 CPU 线程数一半，上限 16）")
    p.add_argument("--native-workers", type=int, default=None, help=f"可选覆盖宿主机原生 Skia 渲染并发 worker 数（默认由 render_host.py 设为 {render_host.DEFAULT_NATIVE_WORKERS}）")
    p.add_argument("--dry-run", action="store_true", help="仅打印生成的命令与提示词，不实际执行")
    a = p.parse_args()

    codex_bin = shutil.which("codex")
    if not codex_bin and not a.dry_run:
        p.exit(1, "未找到 codex 命令，请先安装 @openai/codex 并加入 PATH\n")

    if a.apply_attempt is not None and (a.apply_attempt < 1 or a.apply_attempt > a.attempts):
        p.exit(2, f"--apply-attempt ({a.apply_attempt}) 必须在 1..{a.attempts} 之间\n")

    host_render = not a.codex_render
    in_wt = bool(a.worktree)
    try:
        in_cloud = resolve_cloud_mode(cloud_flag=a.cloud, local_flag=a.local, explicit_env=a.cloud_env)
    except ValueError as exc:
        p.exit(2, f"{exc}\n")
    resolved_effort = resolve_effort(a.effort, is_pr=(a.pr is not None))
    wt_suffix = f"-{Path(a.worktree).name.replace('/', '__')}" if a.worktree else ""
    if a.issue is not None:
        data = fetch_gh_json("issue", a.issue)
        prompt = build_issue_prompt(data, host_render=host_render, in_worktree=in_wt, in_cloud=in_cloud)
        out_file = ROOT / "local" / "codex-runs" / f"issue-{a.issue}{wt_suffix}-last.md"
        branch_hint = a.worktree or ""
        default_cloud_branch = "main"
    else:
        data = fetch_gh_json("pr", a.pr)
        prompt = build_pr_rework_prompt(data, host_render=host_render, in_worktree=in_wt, in_cloud=in_cloud)
        out_file = ROOT / "local" / "codex-runs" / f"pr-{a.pr}{wt_suffix}-last.md"
        branch_hint = a.worktree or data.get("headRefName", "")
        default_cloud_branch = data.get("headRefName") or "main"

    workdir = (
        prepare_worktree(a.worktree)
        if (a.worktree and not a.dry_run and not a.cloud_submit_only)
        else (ROOT / "local" / "worktrees" / str(a.worktree).replace("/", "__") if a.worktree else ROOT)
    )

    if a.lecture and a.act is not None:
        r_target = {"lecture": a.lecture, "kind": "act", "act": a.act}
    elif a.lecture:
        r_target = render_host.infer_render_target(branch_hint, data.get("title", ""), a.lecture) or {
            "lecture": a.lecture,
            "kind": "shots",
        }
    else:
        r_target = render_host.infer_render_target(branch_hint, data.get("title", ""))

    if in_cloud:
        try:
            cloud_env = resolve_cloud_env(a.cloud_env)
            cloud_branch = a.cloud_branch or default_cloud_branch
            cmd = build_codex_cloud_command(
                prompt,
                env_id=cloud_env,
                branch=cloud_branch,
                attempts=a.attempts,
                model=a.model,
                effort=resolved_effort,
                codex_bin=codex_bin or "codex",
            )
        except ValueError as exc:
            p.exit(2, f"{exc}\n")
    else:
        cmd = build_codex_command(
            prompt,
            model=a.model,
            effort=resolved_effort,
            sandbox=a.sandbox,
            allow_network=bool(a.allow_network and not a.no_network),
            output_file=out_file,
            codex_bin=codex_bin or "codex",
            workdir=workdir,
        )

    if a.dry_run:
        print("CMD:", " ".join(cmd[:-1]), "<PROMPT>")
        if host_render and r_target:
            print("POST_HOST_RENDER_TARGET:", json.dumps(r_target, ensure_ascii=False))
        print("\n=== PROMPT ===\n" + prompt)
        return

    out_file.parent.mkdir(parents=True, exist_ok=True)
    run_env = build_subprocess_env(root=ROOT, create_tmp=True)
    applied_diff = True
    if in_cloud:
        proc = subprocess.run(cmd, cwd=ROOT, env=run_env, capture_output=True, text=True)
        combined = ((proc.stdout or "") + "\n" + (proc.stderr or "")).strip()
        out_file.write_text(combined + "\n", encoding="utf-8")
        if proc.returncode != 0:
            p.exit(proc.returncode, f"Codex Cloud 提交失败：\n{combined}\n")
        task_id = parse_cloud_task_id(combined)
        meta_file = out_file.with_suffix(".cloud.json")
        meta = {
            "task_id": task_id,
            "env_id": cloud_env,
            "branch": cloud_branch,
            "attempts": a.attempts,
            "worktree": a.worktree,
            "status": "submitted",
        }
        meta_file.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Codex Cloud 任务已提交：task_id={task_id or '(未解析)'}，记录见 {meta_file}")
        if a.cloud_submit_only:
            return
        if not task_id:
            p.exit(1, f"无法从 Codex Cloud 输出中解析 task_id，请检查 {out_file}\n")
        state, status_out = wait_for_cloud_task(
            task_id,
            codex_bin=codex_bin or "codex",
            poll_seconds=a.poll_interval,
            timeout_seconds=a.cloud_timeout,
        )
        meta["status"] = state
        meta["last_status_output"] = status_out
        meta_file.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        if state != "ready":
            p.exit(1, f"Codex Cloud 任务 {task_id} 未成功就绪（状态：{state}）：\n{status_out}\n")
        if a.attempts > 1 and a.apply_attempt is None:
            applied_diff = False
            print(
                f"Codex Cloud 任务 {task_id} 的 {a.attempts} 份 Best-of-N 方案已全部就绪；"
                f"请先用 `codex cloud diff {task_id} --attempt 1..{a.attempts}` 或在 chatgpt.com/codex 挑选最优版本后，"
                f"执行 `codex cloud apply {task_id} --attempt <k>` 落地。"
            )
        else:
            apply_cloud_task(task_id, workdir=workdir, attempt=a.apply_attempt, codex_bin=codex_bin or "codex")
            print(f"已将 Codex Cloud 任务 {task_id} 的 diff 应用至：{workdir}")
    else:
        subprocess.run(cmd, env=run_env, check=True)
        print(f"Codex 执行结束，最终回复已保存至：{out_file}")

    if applied_diff and host_render and not a.skip_post_render and r_target:
        render_host.render_target(
            r_target,
            worktree=a.worktree,
            concurrency=a.concurrency,
            engine=a.engine,
            skip_check=True,
            native_workers=a.native_workers,
        )

    if applied_diff and a.worktree and a.sync_pr:
        subprocess.run(["git", "add", "lectures"], cwd=workdir, check=True)
        if subprocess.run(["git", "diff", "--cached", "--quiet"], cwd=workdir).returncode != 0:
            msg = f"feat: update implementation for {'Issue #' + str(a.issue) if a.issue else 'PR #' + str(a.pr)}"
            subprocess.run(["git", "commit", "-m", msg], cwd=workdir, check=True)
        cur_branch = subprocess.check_output(["git", "rev-parse", "--abbrev-ref", "HEAD"], cwd=workdir, text=True).strip()
        subprocess.run(["git", "push", "-u", "origin", cur_branch], cwd=workdir, check=True)


if __name__ == "__main__":
    main()
