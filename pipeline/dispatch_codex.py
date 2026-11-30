#!/usr/bin/env python3
"""Dispatch a GitHub Issue or PR review rework to local Codex CLI (gpt-6.2-astra @ max)."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import sys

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


def build_issue_prompt(issue):
    return (
        f"你正在本仓库执行 GitHub Issue #{issue['number']}（{issue['title']}）。\n"
        f"链接：{issue.get('url', '')}\n\n"
        "请严格遵循根目录 `AGENTS.md`：\n"
        f"1. 开始前先将 Issue #{issue['number']} 标签从 `stage:ready-for-codex` 切换为 `stage:in-progress`。\n"
        "2. 从当前工作流主干切出特性分支，仅在 `lectures/<id>/`（及本单授权的共享组件）内使用 Remotion 实现。\n"
        "3. 严禁修改 `intake/<id>/` 定稿文本或已锁定的 Gemini TTS 音轨；所有镜头帧数严格遵循 `voice-manifest.json` 的 60fps 整数帧表。\n"
        "4. 提交 PR 前必须依次跑通：`python3 pipeline/lecture.py check <id>`、`python3 -m unittest discover -s pipeline/tests`、`npm run typecheck`、`npm run lint:visuals`、`npm run check:frames`。\n"
        "5. 本地渲染预览 MP4 到 `local/renders/<id>/`，并用 `pipeline/review_clips.py` 切出 `<10 MB` 审片切片到 `local/review-clips/<id>/`（严禁将音视频提交到 Git）。\n"
        f"6. 推送分支并提交 PR（正文关联 `Closes #{issue['number']}`，贴出自检与 `review-index.json` 摘要），给 PR 打上 `stage:in-review` 与 `owner:gemini`。\n\n"
        "--- Issue 正文 ---\n"
        f"{issue.get('body', '').strip()}\n"
    )


def build_pr_rework_prompt(pr):
    reviews = pr.get("reviews") or []
    latest_reviews = "\n\n".join(
        f"[{r.get('state', '')}] {r.get('body', '').strip()}"
        for r in reviews[-3:]
        if r.get("body", "").strip()
    )
    return (
        f"你正在返工 GitHub PR #{pr['number']}（{pr['title']}），分支：`{pr.get('headRefName', '')}`。\n"
        f"链接：{pr.get('url', '')}\n\n"
        "请严格遵循根目录 `AGENTS.md`：\n"
        f"1. 切到分支 `{pr.get('headRefName', '')}`，逐条修复下方最新 Review 中的所有 Blocking 问题；只修坏镜和相邻接点，不破坏已验收镜头，不改动 `intake/` 或锁定音轨。\n"
        "2. 重新跑通全部本地门禁（`lecture.py check`、`unittest`、`typecheck`、`lint:visuals`、`check:frames`）。\n"
        "3. 重新渲染并更新 `local/review-clips/<id>/` 下的 `<10 MB` 审片切片与 `review-index.json`。\n"
        f"4. 推送更新到 PR #{pr['number']}，在 PR 下评论说明逐条修复结果与最新切片路径，并将标签切回 `stage:in-review`、`owner:gemini`。\n\n"
        "--- 最新 Review 意见 ---\n"
        f"{latest_reviews or '请执行 gh pr view 查看完整 Review 与评论。'}\n"
    )


def build_codex_command(
    prompt,
    model=DEFAULT_MODEL,
    effort=DEFAULT_EFFORT,
    sandbox=DEFAULT_SANDBOX,
    allow_network=True,
    output_file=None,
    codex_bin="codex",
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
        str(ROOT),
    ]
    if allow_network and sandbox == "workspace-write":
        cmd += ["-c", "sandbox_workspace_write.network_access=true"]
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
    p.add_argument("--dry-run", action="store_true", help="仅打印生成的命令与提示词，不实际执行")
    a = p.parse_args()

    codex_bin = shutil.which("codex")
    if not codex_bin and not a.dry_run:
        p.exit(1, "未找到 codex 命令，请先安装 @openai/codex 并加入 PATH\n")

    if a.issue is not None:
        data = fetch_gh_json("issue", a.issue)
        prompt = build_issue_prompt(data)
        out_file = ROOT / "local" / "codex-runs" / f"issue-{a.issue}-last.md"
    else:
        data = fetch_gh_json("pr", a.pr)
        prompt = build_pr_rework_prompt(data)
        out_file = ROOT / "local" / "codex-runs" / f"pr-{a.pr}-last.md"

    cmd = build_codex_command(
        prompt,
        model=a.model,
        effort=a.effort,
        sandbox=a.sandbox,
        allow_network=not a.no_network,
        output_file=out_file,
        codex_bin=codex_bin or "codex",
    )
    if a.dry_run:
        print("CMD:", " ".join(cmd[:-1]), "<PROMPT>")
        print("\n=== PROMPT ===\n" + prompt)
        return

    out_file.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(cmd, check=True)
    print(f"Codex 执行结束，最终回复已保存至：{out_file}")


if __name__ == "__main__":
    main()
