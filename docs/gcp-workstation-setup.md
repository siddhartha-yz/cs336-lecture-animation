# GCP Spot 云开发机保姆级上手指南（路线 3 · 彻底解放本机）

本指南通过仓库内置脚本 [`pipeline/gcp_vm.py`](../pipeline/gcp_vm.py) 一键拉起 **GCP Spot 云开发机**，将 Antigravity Remote-SSH、Swarm、Codex CLI 与原生 Skia 渲染全量搬到云端，彻底告别本机内存/Swap 抖动与桌面卡顿。

---

## 为什么选这条路线？成本与防白烧钱机制

- **两档预设机型（均使用低价 Spot 实例，抢占自动 `STOP` 保留磁盘，随时一键 `start`）**：
  - **`--tier turbo`（默认推荐）**：`c3d-standard-16`（**16 vCPU / 64 GiB RAM** + `150 GB pd-balanced` SSD），原生 Skia 可直接开 `CS336_NATIVE_WORKERS=12`，40–48 分钟 7 幕全片零 Swap 压力。按东京区 Spot 约 `$0.18–$0.25/小时`（美中 `us-central1-a` 更低），¥63,683 日元（~$400 赠金）足够跑上千小时。
  - **`--tier trial`（Free Trial 8 核配额兼容）**：`n2-standard-8`（**8 vCPU / 32 GiB RAM** + `120 GB pd-balanced` SSD），无需升级 Billing 即可直接开跑（推荐 `CS336_NATIVE_WORKERS=6`）。
- **内置防白烧钱机制**：
  1. 启动脚本自动安装 `systemd` 定时器 `cs336-idle-shutdown.timer`，**每 5 分钟**检查是否存在活跃 `codex` / `render-40m` / `render-native` / `render_host.py` / `orchestrate_40m.py` / `ffmpeg` 进程或活跃 SSH 会话；
  2. **连续空闲 45 分钟**（可由 `--idle-minutes` 调整）自动执行 `systemctl poweroff`，**关机后算力费立刻归零**（仅剩极低的 SSD 存储费，约 `$0.01/GB/月`）。
- **零密钥泄漏设计**：`sync-up` / `sync-down` 强制排除 `.env`、`.env.*`、`*.pem`、`*.key`、`*credentials*.json`；任何 API Key 与 CLI 登录态仅在 SSH 进云开发机后单独配置。

---

## 第 1 步：Ubuntu 本机安装 `gcloud` CLI 并登录选项目

```bash
# 1. 安装 Google Cloud CLI（Ubuntu / Debian 官方源）
sudo apt-get update
sudo apt-get install -y apt-transport-https ca-certificates gnupg curl
curl -fsSL https://packages.cloud.google.com/apt/doc/apt-key.gpg \
  | sudo gpg --dearmor -o /usr/share/keyrings/cloud.google.gpg
echo "deb [signed-by=/usr/share/keyrings/cloud.google.gpg] https://packages.cloud.google.com/apt cloud-sdk main" \
  | sudo tee /etc/apt/sources.list.d/google-cloud-sdk.list
sudo apt-get update && sudo apt-get install -y google-cloud-cli

# 2. 浏览器授权登录并锁定目标项目
gcloud auth login
gcloud projects list
gcloud config set project <你的_PROJECT_ID>
```

---

## 第 2 步：（强烈推荐）点击 Billing Upgrade 解锁 16 核 + 设置预算告警

> **说明**：GCP Free Trial 默认限制单区最多 `8 vCPU`。在控制台点击 **Upgrade（升级为付费账号）** 后：
> - 不会立刻扣信用卡，**账户内赠金（Free Trial + Developer Program 赠金）依然优先全额抵扣**；
> - 立即解锁 16 核配额，可直接启动 `--tier turbo`（16 vCPU / 64 GiB RAM）。
> - 如果暂不想点 Upgrade，直接跳过此步并在第 3 步加 `--tier trial` 即可。

建议顺手在 GCP Console → **Billing → Budgets & alerts** 新增一条月度预算告警（如 `¥10,000` / `$50`，50% / 80% / 100% 发邮件提醒），双重兜底防超支。

---

## 第 3 步：一键初始化 API、同区私有 Bucket 并创建云开发机

仓库根目录执行（先 `--dry-run` 确认命令，再去掉 `--dry-run` 真正执行）：

```bash
# 1. 启用 Compute/Storage API 并创建同区私有 GCS Bucket（同区 0 流量费）
# 默认区 asia-northeast1-a（东京，兼顾直连延迟）；想更低价可改 --zone us-central1-a
python3 pipeline/gcp_vm.py init --dry-run
python3 pipeline/gcp_vm.py init

# 2. 创建 Spot 云开发机（默认 turbo: 16c64g；未 Upgrade 改为 --tier trial）
python3 pipeline/gcp_vm.py create --tier turbo --idle-minutes 45 --dry-run
python3 pipeline/gcp_vm.py create --tier turbo --idle-minutes 45

# 如遇某区 c3d-standard-16 Spot 缺货，可无缝指定备选机型：
# python3 pipeline/gcp_vm.py create --tier turbo --machine-type n2-standard-16
```

创建完成后等待约 `2–3 分钟`让幂等初始化脚本装完 Node 22、`@openai/codex`、`gh`、`ffmpeg`、中文字体与自动关机 timer（SSH 后可用 `tail -f /var/log/cs336-workstation-init.log` 查看进度）。

---

## 第 4 步：同步本地音频、BGM 与原录上云（绝不上传 `.env`）

在本机仓库根目录运行，通过同区私有 GCS 断点续传 `local/voice/`、`local/music/`、`local/transcripts/`、`local/human-queue/incoming/`：

```bash
python3 pipeline/gcp_vm.py sync-up --dry-run
python3 pipeline/gcp_vm.py sync-up
```

---

## 第 5 步：接入 Antigravity Remote-SSH（一键接管 Swarm + Codex + 渲染）

1. **确保本机已有 GCP SSH 密钥**（首次运行一次即可生成 `~/.ssh/google_compute_engine`）：
   ```bash
   gcloud compute ssh cs336-workstation --zone=asia-northeast1-a --command="echo SSH ready"
   ```
2. **导出 `~/.ssh/config` 片段**（`Host cs336-cloud`）：
   ```bash
   python3 pipeline/gcp_vm.py ssh-config
   # 或直接让 gcloud 自动写入 ~/.ssh/config：
   # python3 pipeline/gcp_vm.py ssh-config --apply-gcloud
   ```
3. 将输出的 `Host cs336-cloud` 片段粘贴进本机 `~/.ssh/config`。
4. 在 **Antigravity** 中打开 **Remote-SSH → Connect to Host → `cs336-cloud`**。
5. **首次在云开发机终端初始化仓库与凭据（仅执行一次）**：
   ```bash
   gh auth login          # 登录 GitHub
   codex login            # 登录 ChatGPT / Codex CLI（不放本地 .env）
   git clone https://github.com/siddhartha-yz/cs336-lecture-animation.git ~/cs336-lecture-animation
   cd ~/cs336-lecture-animation

   # 从同区私有 GCS 秒级拉回音频、BGM、原录与压缩包（0 流量费）
   python3 pipeline/gcp_vm.py sync-up --from-gcs --project <你的_PROJECT_ID>

   # 如需 Gemini API（TTS/配乐/对齐），仅在云端手动创建最小 .env（严禁写 CODEX_CLOUD_ENV）
   ```

---

## 第 6 步：云端满速生产与原生 Skia 渲染（`CS336_NATIVE_WORKERS=12`）

连上 `cs336-cloud` 后，在云端直接用 Antigravity Swarm + Codex + 原生 Skia 全速生产（`/etc/profile.d/cs336-cloud.sh` 已默认设置 `TMPDIR=~/cs336-lecture-animation/local/tmp` 与推荐并发）：

```bash
# 查看自动生效的并发与盘符临时目录
echo "CS336_NATIVE_WORKERS=$CS336_NATIVE_WORKERS TMPDIR=$TMPDIR"

# 云端单幕满速原生 Skia 渲染（16 核 64G 可直接开 12 worker，0 Swap 抖动）
python3 pipeline/render_host.py l07 --act 2 --worktree feat/l07-40m-act2 --engine native --native-workers 12

# 多幕流水线编排（可按需开 --codex-workers 4 --native-workers 12）
python3 pipeline/orchestrate_40m.py l07 --acts 3 4 5 6 --issues 115 116 117 118 \
  --local --effort max --codex-workers 2 --render-workers 1 --engine native --native-workers 12
```

---

## 第 7 步：日常启停、自动关机确认 & 拉片回本机审看

### 1. 成片回传本机审看（仅拉 `*-full*.mp4`，节省带宽）

```bash
# ① 在云开发机上推送本讲正片到同区私有 GCS
python3 pipeline/gcp_vm.py sync-down --to-gcs --lecture l07 --project <你的_PROJECT_ID>

# ② 在本机拉回 local/renders/l07/ 直接本地 mpv / 播放器丝滑审片
python3 pipeline/gcp_vm.py sync-down --lecture l07
```

### 2. 日常启停、查状态与验证自动关机

```bash
# 查看状态与当前公网 IP（Spot 重启后 IP 可能变动，重新跑一次 ssh-config 即可）
python3 pipeline/gcp_vm.py status
python3 pipeline/gcp_vm.py ssh-config

# 手动立刻关机省钱 / 下次一键开机恢复全部 worktree 与缓存
python3 pipeline/gcp_vm.py stop
python3 pipeline/gcp_vm.py start

# 云端检查空闲自动关机定时器是否正常运行
systemctl status cs336-idle-shutdown.timer --no-pager

# 全系列制作彻底结束后，永久删除云开发机（会交互确认）
python3 pipeline/gcp_vm.py delete
```
