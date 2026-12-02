#!/usr/bin/env python3
"""Dispatch a GitHub Issue or PR review rework to local Codex CLI (gpt-6.2-astra @ max), then render on host GPU."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import sys

import render_host

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_MODEL = "gpt-6.2-astra"
DEFAULT_EFFORT = "max"
DEFAULT_PR_EFFORT = "high"
DEFAULT_SANDBOX = "workspace-write"


def fetch_gh_json(kind, number):
    if kind == "issue":
        fields = "number,title,body,url,labels"
        cmd = ["gh", "issue", "view", str(number), "--json", fields]
    else:
        fields = "number,title,body,url,headRefName,labels,reviews,comments"
        cmd = ["gh", "pr", "view", str(number), "--json", fields]
    out = subprocess.check_output(cmd, cwd=ROOT, text=True)
    return json.loads(out)


def build_issue_prompt(issue, host_render=True, in_worktree=False):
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
    return (
        f"你正在本仓库执行 GitHub Issue #{issue['number']}（{issue['title']}）。\n"
        f"链接：{issue.get('url', '')}\n\n"
        "请严格遵循根目录 `AGENTS.md`：\n"
        f"1. 开始前先确认 Issue #{issue['number']} 状态（非 worktree 受管模式下切换为 `stage:in-progress`）。\n"
        "2. 从当前默认主干切出特性分支，仅在 `lectures/<id>/`（及本单授权的分片目录）内使用 Remotion 实现。\n"
        "3. 严禁修改 `intake/<id>/` 定稿文本或已锁定的 Gemini TTS 音轨；所有镜头帧数严格遵循 `voice-manifest.json` 的 60fps 整数帧表。\n"
        "4. 完成前必须跑通：`python3 pipeline/lecture.py check <id>`、`python3 pipeline/check_palette.py lectures/<id>`、`python3 -m unittest discover -s pipeline/tests`、`npm run typecheck`、`npm run check:frames`（已内置 `lint:visuals` 与并行分幕帧钟校验，无需重复单跑 `lint:visuals`）。\n"
        + render_step
        + git_step
        + "--- Issue 正文 ---\n"
        f"{issue.get('body', '').strip()}\n"
    )


def build_pr_rework_prompt(pr, host_render=True, in_worktree=False):
    reviews = pr.get("reviews") or []
    latest_reviews = "\n\n".join(
        f"[{r.get('state', '')}] {r.get('body', '').strip()}"
        for r in reviews[-3:]
        if r.get("body", "").strip()
    )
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
        f"1. 在分支 `{pr.get('headRefName', '')}` 上逐条修复下方最新 Review 中的所有 Blocking 问题；只修坏镜和相邻接点，不破坏已验收镜头，不改动 `intake/` 或锁定音轨。\n"
        "2. 重新跑通本地门禁（`lecture.py check`、`check_palette.py`、`unittest`、`typecheck`、`npm run check:frames`，已内置 `lint:visuals` 无需重复单跑）。\n"
        + render_step
        + git_step
        + "--- 最新 Review 意见 ---\n"
        f"{latest_reviews or '请执行 gh pr view 查看完整 Review 与评论。'}\n"
    )


def _git_ref_exists(ref_name: str, root: Path = ROOT) -> bool:
    return subprocess.run(
        ["git", "show-ref", "--verify", "--quiet", ref_name],
        cwd=root,
    ).returncode == 0


def link_worktree_shared_dirs(wt_dir: Path, root: Path = ROOT):
    wt_local = wt_dir / "local"
    root_local = root / "local"
    if root_local.is_dir() and not wt_local.exists() and not wt_local.is_symlink():
        # Avoid ELOOP self-cycle (local/worktrees/<slug>/local -> local) by linking shared asset subdirs only.
        wt_local.mkdir(parents=True, exist_ok=True)
        for sub in ("voice", "music", "renders", "transcripts", "review-frames"):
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
    allow_network=True,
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
        if allow_network:
            cmd += ["-c", "sandbox_workspace_write.network_access=true"]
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


def main():
    p = argparse.ArgumentParser(description=__doc__)
    target = p.add_mutually_exclusive_group(required=True)
    target.add_argument("--issue", type=int, help="派发给 Codex CLI 的 GitHub Issue 编号")
    target.add_argument("--pr", type=int, help="需要返工的 GitHub PR 编号")
    p.add_argument("--model", default=DEFAULT_MODEL, help=f"Codex 模型（默认 {DEFAULT_MODEL}）")
    p.add_argument("--effort", default=None, choices=VALID_EFFORTS, help=f"推理档位（默认 --issue 用 {DEFAULT_EFFORT}，--pr 局部返工用 {DEFAULT_PR_EFFORT}）")
    p.add_argument("--sandbox", default=DEFAULT_SANDBOX, choices=("read-only", "workspace-write", "danger-full-access"))
    p.add_argument("--no-network", action="store_true", help="禁止 workspace-write 沙箱联网（默认允许以支持 gh/git push）")
    p.add_argument("--worktree", help="在 local/worktrees/<branch> 下使用隔离 Git worktree 并发运行 Codex（如 feat/l01-40m-act3）")
    p.add_argument("--codex-render", action="store_true", help="回退为在 Codex 沙箱内软渲染母片（默认在沙箱外由宿主机高速渲染）")
    p.add_argument("--skip-post-render", action="store_true", help="Codex 退出后跳过自动触发 render_host.py（供双信号量编排器解耦调度）")
    p.add_argument("--sync-pr", action="store_true", help="--worktree 模式下在宿主机自动提交 lectures/ 改动并推送到远端分支")
    p.add_argument("--lecture", help="显式指定宿主机渲染讲次 ID（默认从分支名或标题自动推断）")
    p.add_argument("--act", type=int, help="显式指定宿主机渲染 40m 分幕编号（如 1..7）")
    p.add_argument("--engine", choices=("auto", "native", "remotion"), default="auto", help="宿主机渲染引擎（默认 auto：优先原生 Skia 直渲，回退 Vulkan 分片）")
    p.add_argument("--concurrency", type=int, help="宿主机 Remotion 并发线程数（默认取 CPU 线程数一半，上限 16）")
    p.add_argument("--dry-run", action="store_true", help="仅打印生成的命令与提示词，不实际执行")
    a = p.parse_args()

    codex_bin = shutil.which("codex")
    if not codex_bin and not a.dry_run:
        p.exit(1, "未找到 codex 命令，请先安装 @openai/codex 并加入 PATH\n")

    host_render = not a.codex_render
    in_wt = bool(a.worktree)
    resolved_effort = resolve_effort(a.effort, is_pr=(a.pr is not None))
    wt_suffix = f"-{Path(a.worktree).name.replace('/', '__')}" if a.worktree else ""
    if a.issue is not None:
        data = fetch_gh_json("issue", a.issue)
        prompt = build_issue_prompt(data, host_render=host_render, in_worktree=in_wt)
        out_file = ROOT / "local" / "codex-runs" / f"issue-{a.issue}{wt_suffix}-last.md"
        branch_hint = a.worktree or ""
    else:
        data = fetch_gh_json("pr", a.pr)
        prompt = build_pr_rework_prompt(data, host_render=host_render, in_worktree=in_wt)
        out_file = ROOT / "local" / "codex-runs" / f"pr-{a.pr}{wt_suffix}-last.md"
        branch_hint = a.worktree or data.get("headRefName", "")

    workdir = (
        prepare_worktree(a.worktree)
        if (a.worktree and not a.dry_run)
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

    cmd = build_codex_command(
        prompt,
        model=a.model,
        effort=resolved_effort,
        sandbox=a.sandbox,
        allow_network=not a.no_network,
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
    subprocess.run(cmd, check=True)
    print(f"Codex 执行结束，最终回复已保存至：{out_file}")

    if host_render and not a.skip_post_render and r_target:
        render_host.render_target(
            r_target,
            worktree=a.worktree,
            concurrency=a.concurrency,
            engine=a.engine,
            skip_check=True,
        )

    if a.worktree and a.sync_pr:
        subprocess.run(["git", "add", "lectures"], cwd=workdir, check=True)
        if subprocess.run(["git", "diff", "--cached", "--quiet"], cwd=workdir).returncode != 0:
            msg = f"feat: update implementation for {'Issue #' + str(a.issue) if a.issue else 'PR #' + str(a.pr)}"
            subprocess.run(["git", "commit", "-m", msg], cwd=workdir, check=True)
        cur_branch = subprocess.check_output(["git", "rev-parse", "--abbrev-ref", "HEAD"], cwd=workdir, text=True).strip()
        subprocess.run(["git", "push", "-u", "origin", cur_branch], cwd=workdir, check=True)


if __name__ == "__main__":
    main()
