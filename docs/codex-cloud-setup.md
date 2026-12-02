# Codex Cloud + Gemini Cloud 配置指南（Cloud-First v3）

本指南用于把 **编码、逐词节拍对齐与审片** 全面迁至云端（OpenAI Codex Cloud + Gemini Cloud），把本地机器的内存占用压到 `< 1 GB`（仅在最终出片时跑单路原生 Skia + RTX NVENC 低优先级直渲，告别本地 Whisper 与多路 Headless Chrome）。

---

## 架构分工一览

| 环节 | 执行位置 | 典型本机开销 | 说明 |
| :--- | :--- | :--- | :--- |
| 顶层策划、原录精编、TTS 配音、Lyria 配乐、多模态审片 | **Gemini Cloud** | ~0 MB | `intake/<id>/` 纯文本入库；音频留 `local/voice/<id>/` |
| 60fps 帧表与逐词/分句节拍对齐 | **Gemini Cloud / 零模型能量对齐** | `< 15 MB` | `pipeline/cloud_align.py` 输出纯文本 `intake/<id>/word-timings.json` 提交进 Git |
| 7 幕动画编码、静态门禁、帧钟校验、返工 | **OpenAI Codex Cloud** | ~0 MB（7 幕云端并发） | 容器只读 `intake/<id>/voice-manifest.json` + `word-timings.json`，无需任何 `.wav` 与 GPU |
| 1080p60 母片最终渲染 | **本机单路原生 Skia + RTX NVENC** | `~400 MB` RAM · `nice 19 / ionice -c 3` | `render_workers=1`，`--engine native`（`@napi-rs/canvas` 直送 `h264_nvenc`，约 2 分钟/幕，零 Chrome） |

---

## 第 1 步：在 ChatGPT Codex Cloud 创建仓库环境（一次性操作）

1. 打开 **<https://chatgpt.com/codex/settings/environments>**，点击 **Create environment**。
2. 连接 GitHub 仓库：`siddhartha-yz/cs336-lecture-animation`，默认分支选 `main`。
3. 在 **Setup script** 中粘贴以下初始化脚本（让云端容器启动时预装 Node 依赖并缓存，无需联网装 Whisper/PyTorch）：

```bash
set -euo pipefail
for dir in lectures/l*; do
  if [ -f "$dir/package-lock.json" ]; then
    (cd "$dir" && npm ci --prefer-offline --no-audit)
  fi
done
python3 -m unittest discover -s pipeline/tests
```

4. 保存环境后，复制页面 URL 或环境详情里的 **Environment ID**（格式通常为 `env_xxxxxxxx`）。也可在终端运行 `codex cloud list` 确认 CLI 登录态。

> **为什么云端容器不需要上传 `.wav` 音频？**
> 仓库已将纯文本的 `intake/<id>/voice-manifest.json`（每镜 60fps 整数帧表）与 `intake/<id>/word-timings.json`（逐词/分句帧点与字幕窗）提交到 Git。Codex Cloud 容器直接读取这两份 JSON 即可 100% 精确编写动画并跑通全部 `typecheck` / `check:frames` 门禁。

---

## 第 2 步：在仓库根目录 `.env` 写入 1 行配置

`.env` 已在 `.gitignore` 中，绝不会提交到 Git。把刚才复制的 Environment ID 写入仓库根目录 `.env`：

```bash
echo 'CODEX_CLOUD_ENV=env_你的环境ID' >> .env
```

配置完成后，**`pipeline/dispatch_codex.py` 与 `pipeline/orchestrate_40m.py` 会自动启用 Cloud-First 模式**（无需每次手敲 `--cloud` 与 `--cloud-env`）：
- 自动将所有 Codex 编码任务派发到 OpenAI Codex Cloud；
- `orchestrate_40m.py` 自动采用 **云端全幕并发编码（`codex_workers = len(acts)`）+ 本机单路渲染（`render_workers = 1`）**；
- 若某次临时需要回退到本地 Codex CLI，显式追加 `--local` 即可覆盖。

---

## 第 3 步：验证与常用命令

### 1. Dry-run 自检（确认自动识别到 `.env` 中的云端环境）

```bash
python3 pipeline/orchestrate_40m.py l03 --acts 1 2 3 4 5 6 7 --dry-run
```

看到输出中 `"mode": "cloud"`、`"codex_workers": 7`、`"render_workers": 1` 以及你的 `"cloud_env"` 即表示配置成功。

### 2. 新讲定轨后生成纯文本时间表（零本地 Whisper）

```bash
# 1) 同步不含本机路径的纯帧表到 intake/<id>/voice-manifest.json
python3 pipeline/lecture.py sync-manifest l03

# 2) 生成逐词/分句帧表 intake/<id>/word-timings.json（二选一）
# 方式 A：零模型 WAV 静音能量对齐（<15 MB 内存，离线 5 秒完成）
python3 pipeline/cloud_align.py l03 --mode energy

# 方式 B：Gemini Cloud 多模态音频精确词级对齐（需要 GEMINI_API_KEY）
python3 pipeline/cloud_align.py l03 --mode gemini

# 3) 提交纯文本 manifest 进 Git，供 Codex Cloud 容器读取
git add intake/l03/voice-manifest.json intake/l03/word-timings.json
git commit -m "chore(l03): sync cloud voice-manifest and word-timings"
git push origin main
```

### 3. 全集 7 幕云端并行编码 + 本机单路 Skia NVENC 轻载渲染

```bash
python3 pipeline/orchestrate_40m.py l03 \
  --acts 1 2 3 4 5 6 7 \
  --issues 101 102 103 104 105 106 107 \
  --engine native
```

### 4. 单幕 Issue 派单 / PR 返工（自动走云端）

```bash
# 新建单幕（自动读 .env 的 CODEX_CLOUD_ENV，完成后自动 apply 到 worktree 并本机单路渲染）
python3 pipeline/dispatch_codex.py --issue 101 --worktree feat/l03-40m-act1 --engine native

# PR 返工（自动云端修复 → apply → 本机单路重渲）
python3 pipeline/dispatch_codex.py --pr 112 --worktree feat/l03-40m-act1 --engine native

# 云端 Best-of-N 探索（提交 2 份方案后立刻退出，挑中最佳版本后再 --apply-attempt）
python3 pipeline/dispatch_codex.py --issue 101 --worktree feat/l03-40m-act1 --attempts 2 --cloud-submit-only
```

---

## 本机资源红线（硬约束）

1. **严禁运行任何本地 Whisper / PyTorch ASR 模型**（`whisper`、`faster-whisper`、`whisper-model`）：单实例即占用 `~2.2 GB` 内存，多并发直接打爆 swap。所有逐词节拍一律通过 `intake/<id>/word-timings.json` 提供。
2. **严禁启动多路 Headless Chrome / Remotion Chromium 渲染整幕**：正式出片优先使用原生 Skia (`@napi-rs/canvas`, `--engine native`) 直送 RTX `h264_nvenc`，且宿主机保持单路渲染（`render_workers=1`）并默认启用低优先级（`nice 19` + `ionice -c 3`）。
3. **禁止将 `.env`、`.wav`、`.mp3`、`.mp4` 提交到 Git**：仅提交纯文本 `intake/<id>/voice-manifest.json` 与 `intake/<id>/word-timings.json`。
