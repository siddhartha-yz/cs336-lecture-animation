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


def build_issue_prompt(issue, host_render=True):
    if host_render:
        render_step = (
            "5. **沙箱内只做快速抽检，严禁跑全幕/全片母片长渲染**：用 `npm run still` 或 `<=120` 帧短片段抽检关键帧构图与接点无误即可；"
            "退出后由外部宿主机 `pipeline/render_host.py` 直接调用 RTX 独显（PRIME Offload + `angle-egl` + `h264_nvenc`）高并发生成 `local/renders/<id>/` 审片母片。\n"
        )
    else:
        render_step = (
            "5. 本地渲染带声审片母片 MP4 到 `local/renders/<id>/`（严禁将音视频提交到 Git；无需强制切 `<10 MB` 小片）。\n"
        )
    return (
        f"你正在本仓库执行 GitHub Issue #{issue['number']}（{issue['title']}）。\n"
        f"链接：{issue.get('url', '')}\n\n"
        "请严格遵循根目录 `AGENTS.md`：\n"
        f"1. 开始前先将 Issue #{issue['number']} 标签从 `stage:ready-for-codex` 切换为 `stage:in-progress`。\n"
        "2. 从当前工作流主干切出特性分支，仅在 `lectures/<id>/`（及本单授权的共享组件）内使用 Remotion 实现。\n"
        "3. 严禁修改 `intake/<id>/` 定稿文本或已锁定的 Gemini TTS 音轨；所有镜头帧数严格遵循 `voice-manifest.json` 的 60fps 整数帧表。\n"
        "4. 提交 PR 前必须依次跑通：`python3 pipeline/lecture.py check <id>`、`python3 pipeline/check_palette.py lectures/<id>`、`python3 -m unittest discover -s pipeline/tests`、`npm run typecheck`、`npm run lint:visuals`、`npm run check:frames`。\n"
        + render_step
        + f"6. 推送分支并提交 PR（正文关联 `Closes #{issue['number']}`，贴出自检与本地母片路径），给 PR 打上 `stage:in-review` 与 `owner:gemini`。\n\n"
        "--- Issue 正文 ---\n"
        f"{issue.get('body', '').strip()}\n"
    )


def build_pr_rework_prompt(pr, host_render=True):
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
    return (
        f"你正在返工 GitHub PR #{pr['number']}（{pr['title']}），分支：`{pr.get('headRefName', '')}`。\n"
        f"链接：{pr.get('url', '')}\n\n"
        "请严格遵循根目录 `AGENTS.md`：\n"
        f"1. 切到分支 `{pr.get('headRefName', '')}`，逐条修复下方最新 Review 中的所有 Blocking 问题；只修坏镜和相邻接点，不破坏已验收镜头，不改动 `intake/` 或锁定音轨。\n"
        "2. 重新跑通全部本地门禁（`lecture.py check`、`check_palette.py`、`unittest`、`typecheck`、`lint:visuals`、`check:frames`）。\n"
        + render_step
        + f"4. 推送更新到 PR #{pr['number']}，在 PR 下评论说明逐条修复结果与最新母片路径，并将标签切回 `stage:in-review`、`owner:gemini`。\n\n"
        "--- 最新 Review 意见 ---\n"
        f"{latest_reviews or '请执行 gh pr view 查看完整 Review 与评论。'}\n"
    )


def prepare_worktree(branch_name, base_ref="HEAD"):
    wt_dir = ROOT / "local" / "worktrees" / branch_name.replace("/", "__")
    if not wt_dir.exists():
        wt_dir.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["git", "worktree", "add", "-B", branch_name, str(wt_dir), base_ref], cwd=ROOT, check=True)
    # Share local/ voice & render artifacts and existing lecture node_modules into the isolated worktree
    wt_local = wt_dir / "local"
    if not wt_local.exists() and (ROOT / "local").is_dir():
        wt_local.symlink_to(ROOT / "local")
    for nm in (ROOT / "lectures").glob("*/node_modules"):
        target_nm = wt_dir / "lectures" / nm.parent.name / "node_modules"
        if target_nm.parent.is_dir() and not target_nm.exists():
            target_nm.symlink_to(nm)
    return wt_dir


def build_codex_command(
    prompt,
    model=DEFAULT_MODEL,
    effort=DEFAULT_EFFORT,
    sandbox=DEFAULT_SANDBOX,
    allow_network=True,
    output_file=None,
    codex_bin="codex",
    workdir=ROOT,
):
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
    if allow_network and sandbox == "workspace-write":
        cmd += ["-c", "sandbox_workspace_write.network_access=true"]
        if Path(workdir).resolve() != ROOT.resolve():
            cmd += ["--add-dir", str(ROOT / ".git"), "--add-dir", str(ROOT / "local")]
    if output_file is not None:
        cmd += ["-o", str(output_file)]
    cmd.append(prompt)
    return cmd


def main():
    p = argparse.ArgumentParser(description=__doc__)
    target = p.add_mutually_exclusive_group(required=True)
    target.add_argument("--issue", type=int, help="派发给 Codex CLI 的 GitHub Issue 编号")
    target.add_argument("--pr", type=int, help="需要返工的 GitHub PR 编号")
    p.add_argument("--model", default=DEFAULT_MODEL, help=f"Codex 模型（默认 {DEFAULT_MODEL}）")
    p.add_argument("--effort", default=DEFAULT_EFFORT, help=f"推理档位（默认 {DEFAULT_EFFORT}）")
    p.add_argument("--sandbox", default=DEFAULT_SANDBOX, choices=("read-only", "workspace-write", "danger-full-access"))
    p.add_argument("--no-network", action="store_true", help="禁止 workspace-write 沙箱联网（默认允许以支持 gh/git push）")
    p.add_argument("--worktree", help="在 local/worktrees/<branch> 下自动创建隔离 Git worktree 并发运行 Codex（如 feat/l01-40m-act3）")
    p.add_argument("--codex-render", action="store_true", help="回退为在 Codex 沙箱内软渲染母片（默认在沙箱外由宿主机独显渲染）")
    p.add_argument("--skip-post-render", action="store_true", help="Codex 退出后跳过自动触发 render_host.py（供外部编排脚本自行统一调度）")
    p.add_argument("--lecture", help="显式指定宿主机渲染讲次 ID（默认从分支名或标题自动推断）")
    p.add_argument("--act", type=int, help="显式指定宿主机渲染 40m 分幕编号（如 1..7）")
    p.add_argument("--concurrency", type=int, help="宿主机 Remotion 并发线程数（默认取 CPU 线程数一半，上限 16）")
    p.add_argument("--dry-run", action="store_true", help="仅打印生成的命令与提示词，不实际执行")
    a = p.parse_args()

    codex_bin = shutil.which("codex")
    if not codex_bin and not a.dry_run:
        p.exit(1, "未找到 codex 命令，请先安装 @openai/codex 并加入 PATH\n")

    host_render = not a.codex_render
    if a.issue is not None:
        data = fetch_gh_json("issue", a.issue)
        prompt = build_issue_prompt(data, host_render=host_render)
        out_file = ROOT / "local" / "codex-runs" / f"issue-{a.issue}-last.md"
        branch_hint = a.worktree or ""
    else:
        data = fetch_gh_json("pr", a.pr)
        prompt = build_pr_rework_prompt(data, host_render=host_render)
        out_file = ROOT / "local" / "codex-runs" / f"pr-{a.pr}-last.md"
        branch_hint = a.worktree or data.get("headRefName", "")

    workdir = prepare_worktree(a.worktree) if (a.worktree and not a.dry_run) else ROOT
    if a.worktree:
        render_clause = (
            "**严禁**在沙箱内执行全幕/全片 MP4 长渲染（如 `render-40m-act.mjs` 全量渲染），仅需完成代码实现、全部静态/帧钟门禁自检与单帧 `still` 抽检，"
            "并且**无需**在沙箱内执行 `git add` / `git commit` / `git push` / `gh pr create`——"
            "当你校验通过退出后，外部宿主机编排器会自动调用本机 RTX 独显极速渲染 1080p60 母片、提交代码并创建/更新 PR！"
            if host_render
            else "你只需专注完成代码实现、全部本地门禁自检与本地 1080p60 MP4 渲染，**无需**在沙箱内执行 `git add` / `git commit` / `git push` / `gh pr create`——"
            "当你校验通过并输出最终总结退出后，外部宿主编排器会自动提交你的代码、推送分支并创建/更新 PR！"
        )
        prompt += (
            "\n\n【重要沙箱说明】当前运行在独立 Git worktree 沙箱中（`.git` 元数据只读）。"
            "若该目录下已有未完成的前序代码，请直接在现有进度上继续完善。"
            f"{render_clause}\n"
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
        effort=a.effort,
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
        )


if __name__ == "__main__":
    main()
