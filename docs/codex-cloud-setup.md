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

## 当前实测状态（2026-12-02 更新 · 必读）

1. **新版 Codex Cloud（CaaS）环境已建好并发布**：在 **<https://chatgpt.com/settings/codex-cloud>** 已创建并发布 `cs336-lecture-animation` 云环境（绑定 `siddhartha-yz/cs336-lecture-animation` `main` 分支，新版 CaaS Config ID：`asenvcfg_2aa7ec9ec07c81919e311db243249f4a`）。
2. **旧版 URL 已下线**：旧的 `/codex/settings/environments` 与 `/codex/cloud/settings/environments` 已被 OpenAI 重定向下线，不再签发旧版 `env_xxxxxxxx`。
3. **上游 CLI 已知缺陷（`openai/codex` #50182 / #56995）**：当前本机 `codex-cli 0.172.0` 的 `codex cloud exec/list --env` 及 GitHub `@codex` 仍请求旧版 `wham` 接口，无法识别新版 CaaS 环境（会报 `no cloud environments are available for this workspace` 或 HTTP 500）。
4. **当前 `.env` 约定**：在官方 `codex-cli` 修复对新版 CaaS 环境的支持前，**仓库根目录 `.env` 故意不写 `CODEX_CLOUD_ENV`**，避免触发 CLI 自动云端路由报错。

### 当前推荐的双轨低负载工作模式

- **轨道 1 · Codex 网页云端（零本机编码开销）**：直接在 <https://chatgpt.com> 选择云环境 `cs336-lecture-animation` 发起云端编码任务（容器直接读入库的 `intake/<id>/voice-manifest.json` + `word-timings.json`），云端推分支/开 PR 后，本机仅拉取代码做单路原生 Skia + NVENC 渲染。
- **轨道 2 · 本地低负载受控模式（CLI 自动化派单/返工）**：显式使用 `--local` 并控并发与单路渲染，避免打爆内存：
  ```bash
  # 示例：低负载并发编码（codex_workers=2）+ 单路渲染（render_workers=1）+ 原生 Skia
  python3 pipeline/orchestrate_40m.py l03 \
    --acts 6 7 --prs 50 49 --local \
    --codex-workers 2 --render-workers 1 --engine native

  # 单幕低负载原生 Skia 渲染（带全局 flock 单路锁 + --native-workers 3 + nice 19）
  python3 pipeline/render_host.py l03 --act 6 --worktree feat/l03-40m-act6 --engine native --native-workers 3
  ```

---

## 第 1 步：维护新版 Codex Cloud 环境（Web 端）

1. 打开 **<https://chatgpt.com/settings/codex-cloud>**，编辑 `cs336-lecture-animation` 云环境（绑定 `siddhartha-yz/cs336-lecture-animation`、`main` 分支）。
2. 建议 **Install script** 遍历所有已建讲次安装依赖（避免只装 `l01`）：

```bash
set -euo pipefail
for dir in lectures/l*; do
  if [ -f "$dir/package-lock.json" ]; then
    (cd "$dir" && npm ci --prefer-offline --no-audit)
  fi
done
python3 -m unittest discover -s pipeline/tests
```

> **为什么云端容器不需要上传 `.wav` 音频？**
> 仓库已将纯文本的 `intake/<id>/voice-manifest.json`（每镜 60fps 整数帧表）与 `intake/<id>/word-timings.json`（逐词/分句帧点与字幕窗）提交到 Git。Codex Cloud 容器直接读取这两份 JSON 即可 100% 精确编写动画并跑通全部 `typecheck` / `check:frames` 门禁。

---

## 第 2 步：待上游 CLI 修复后再启用 `.env` 自动云端路由

待未来新版 `codex-cli` 修复 `openai/codex` #50182 / #56995 并支持新版 CaaS 环境 ID 后，再在仓库根目录 `.env` 写入 1 行配置（`.env` 已在 `.gitignore` 中，绝不会提交到 Git）：

```bash
echo 'CODEX_CLOUD_ENV=<新版CLI支持的环境ID>' >> .env
```

配置后，`pipeline/dispatch_codex.py` 与 `pipeline/orchestrate_40m.py` 会自动切换至 Cloud-First 自动路由（需要回退本地时传 `--local`）。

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
