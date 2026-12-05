#!/usr/bin/env python3
"""One-click GCP Spot cloud workstation lifecycle & GCS asset sync CLI for CS336 animation production."""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import re
import shlex
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_INSTANCE_NAME = "cs336-workstation"
DEFAULT_ZONE = "asia-northeast1-a"
DEFAULT_TIER = "turbo"
DEFAULT_SSH_HOST_ALIAS = "cs336-cloud"
DEFAULT_IDLE_MINUTES = 45
MIN_IDLE_MINUTES = 10
METRICS_TAG = "datacloud.antigravity"

TIERS: dict[str, dict] = {
    "trial": {
        "machine_type": "n2-standard-8",
        "vcpus": 8,
        "ram_gb": 32,
        "disk_size_gb": 120,
        "disk_type": "pd-balanced",
        "recommended_native_workers": 6,
        "description": "8 vCPU / 32 GiB RAM Spot（兼容未点 Upgrade 的 Free Trial 8 核配额上限）",
    },
    "turbo": {
        "machine_type": "c3d-standard-16",
        "vcpus": 16,
        "ram_gb": 64,
        "disk_size_gb": 150,
        "disk_type": "pd-balanced",
        "recommended_native_workers": 12,
        "description": "16 vCPU / 64 GiB RAM Spot + 150GB pd-balanced SSD（点击 Billing Upgrade 后解锁，原生 Skia 可开 --native-workers 12）",
    },
}

SYNC_UP_SUBDIRS: tuple[str, ...] = (
    "local/voice",
    "local/music",
    "local/transcripts",
    "local/human-queue/incoming",
)

# Regex passed to `gcloud storage rsync --exclude` (which anchors via re.match on relative paths)
# to guarantee secrets & ephemeral dirs never leave the machine, even when nested in subdirectories.
SECRET_EXCLUDE_REGEX = (
    r"(^|.*/)(\.env($|\.)|\.git($|/)|node_modules($|/)|worktrees($|/)|tmp($|/)|build($|/)|"
    r".*\.(pem|key|p12|pfx|jks)$|.*(credentials|service[-_]?account).*\.json$)"
)

# Extra pattern for sync-down when only pulling/pushing final master MP4s (*-full*.mp4).
NON_FULL_MP4_EXCLUDE_REGEX = (
    r"(^|.*/)(\.env($|\.)|.*\.(pem|key|p12|pfx|jks)$|.*(credentials|service[-_]?account).*\.json$)|"
    r"^(?!(.*/)?[^/]*-full[^/]*\.mp4$).+$"
)

ZONE_RE = re.compile(r"^[a-z]+-[a-z0-9]+-[a-z]$")
LECTURE_RE = re.compile(r"^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$")
FORBIDDEN_SYNC_TOKENS = (".env", ".pem", ".key", ".p12", "credentials", "service-account", "service_account")


def region_from_zone(zone: str) -> str:
    z = (zone or "").strip()
    if not ZONE_RE.fullmatch(z):
        raise ValueError(f"无效的 GCP zone：{zone!r}（示例：asia-northeast1-a、us-central1-a）")
    return z.rsplit("-", 1)[0]


def default_bucket_name(project: str) -> str:
    slug = re.sub(r"[^a-z0-9-]+", "-", (project or "project").lower()).strip("-")
    slug = re.sub(r"-{2,}", "-", slug) or "project"
    name = f"cs336-anim-{slug}"[:63].rstrip("-")
    return f"gs://{name}"


def normalize_bucket_uri(bucket: str | None, project: str) -> str:
    if not bucket:
        return default_bucket_name(project)
    b = bucket.strip().rstrip("/")
    return b if b.startswith("gs://") else f"gs://{b}"


def build_gcloud_env(base_env: dict | None = None, tag: str = METRICS_TAG) -> dict:
    """Append CLOUDSDK_METRICS_ENVIRONMENT without clobbering existing attribution tags."""
    env = dict(base_env if base_env is not None else os.environ)
    existing = env.get("CLOUDSDK_METRICS_ENVIRONMENT", "").strip()
    tokens = existing.split() if existing else []
    if tag not in tokens:
        tokens.append(tag)
    env["CLOUDSDK_METRICS_ENVIRONMENT"] = " ".join(tokens)
    return env


def resolve_project(explicit_project: str | None = None, *, gcloud_bin: str = "gcloud", dry_run: bool = False) -> str:
    for cand in (
        explicit_project,
        os.environ.get("GCP_PROJECT"),
        os.environ.get("GOOGLE_CLOUD_PROJECT"),
        os.environ.get("CLOUDSDK_CORE_PROJECT"),
    ):
        if cand and cand.strip():
            return cand.strip()
    if shutil.which(gcloud_bin):
        proc = subprocess.run(
            [gcloud_bin, "config", "get-value", "project"],
            env=build_gcloud_env(),
            capture_output=True,
            text=True,
        )
        val = (proc.stdout or "").strip()
        if proc.returncode == 0 and val and val != "(unset)":
            return val
    if dry_run:
        return "<GCP_PROJECT_ID>"
    raise ValueError("未指定 GCP 项目 ID；请传 --project <PROJECT_ID> 或先运行 `gcloud config set project <PROJECT_ID>`")


def render_startup_script(
    *,
    idle_minutes: int = DEFAULT_IDLE_MINUTES,
    recommended_native_workers: int = 12,
    remote_repo_dir: str = "$HOME/cs336-lecture-animation",
) -> str:
    if int(idle_minutes) < MIN_IDLE_MINUTES:
        raise ValueError(f"--idle-minutes 必须 >= {MIN_IDLE_MINUTES}，当前：{idle_minutes!r}")
    if int(recommended_native_workers) < 1:
        raise ValueError(f"recommended_native_workers 必须 >= 1，当前：{recommended_native_workers!r}")

    return f"""#!/usr/bin/env bash
set -euo pipefail

LOG_FILE="/var/log/cs336-workstation-init.log"
exec > >(tee -a "$LOG_FILE") 2>&1
echo "[cs336-init] $(date -Is) starting idempotent workstation bootstrap..."

export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq \\
  git curl ca-certificates gnupg lsb-release bubblewrap \\
  ffmpeg fontconfig python3 python3-pip python3-venv python3-fonttools python3-brotli \\
  unzip jq tmux htop iproute2 \\
  fonts-noto-cjk fonts-wqy-zenhei \\
  libx11-xcb1 libgbm1 libnss3 libatk-bridge2.0-0 libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 libxrandr2
apt-get install -y -qq libasound2t64 || apt-get install -y -qq libasound2 || true

# 1. Node.js 22.x (idempotent)
if ! command -v node >/dev/null 2>&1 || ! node -v | grep -q '^v22\\.'; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y -qq nodejs
fi

# 2. OpenAI Codex CLI + Ubuntu 24.04 AppArmor bwrap userns profile (idempotent)
if ! command -v codex >/dev/null 2>&1; then
  npm install -g @openai/codex
fi
if [ -d /etc/apparmor.d ]; then
  cat <<'EOF' > /etc/apparmor.d/bwrap
abi <abi/4.0>,
include <tunables/global>

profile bwrap /{{usr/bin/bwrap,usr/lib/node_modules/@openai/codex/node_modules/@openai/codex-linux-*/vendor/*/codex-resources/bwrap}} flags=(unconfined) {{
  userns,

  include if exists <local/bwrap>
}}
EOF
  if command -v apparmor_parser >/dev/null 2>&1; then
    apparmor_parser -r /etc/apparmor.d/bwrap || true
  fi
fi

# 3. GitHub CLI (gh, idempotent)
if ! command -v gh >/dev/null 2>&1; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg \\
    -o /etc/apt/keyrings/githubcli-archive-keyring.gpg
  chmod go+r /etc/apt/keyrings/githubcli-archive-keyring.gpg
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" \\
    > /etc/apt/sources.list.d/github-cli.list
  apt-get update -qq
  apt-get install -y -qq gh
fi

fc-cache -f >/dev/null 2>&1 || true

# 4. Shell profile defaults: NVMe/SSD local/tmp TMPDIR + recommended native Skia workers (zero secrets written)
cat <<'EOF' > /etc/profile.d/cs336-cloud.sh
export CS336_NATIVE_WORKERS="${{CS336_NATIVE_WORKERS:-{int(recommended_native_workers)}}}"
_cs336_repo="{remote_repo_dir}"
if [ -d "$_cs336_repo" ]; then
  mkdir -p "$_cs336_repo/local/tmp"
  export TMPDIR="$_cs336_repo/local/tmp"
  export TMP="$TMPDIR"
  export TEMP="$TMPDIR"
fi
EOF
chmod 0644 /etc/profile.d/cs336-cloud.sh

# 5. Anti-burn idle auto-poweroff guard (checks every 5m; powers off after {int(idle_minutes)}m continuous idle)
cat <<'EOF' > /usr/local/bin/cs336-idle-shutdown.sh
#!/usr/bin/env bash
set -euo pipefail

IDLE_LIMIT_MIN={int(idle_minutes)}
STEP_MIN=5
STATE_FILE="/run/cs336-idle-minutes"

is_busy() {{
  # Active coding / rendering / encoding workloads
  if pgrep -f '(^|/| )(codex|render-40m|render-native|render_host\\.py|orchestrate_40m\\.py|ffmpeg)(\\s|$)' >/dev/null 2>&1; then
    return 0
  fi
  # Active interactive terminal or Antigravity Remote-SSH sessions
  if who | grep -q 'pts/'; then
    return 0
  fi
  if command -v ss >/dev/null 2>&1 && ss -tnH state established '( sport = :22 )' | grep -q .; then
    return 0
  fi
  return 1
}}

if is_busy; then
  echo 0 > "$STATE_FILE"
  exit 0
fi

cur=0
if [ -f "$STATE_FILE" ]; then
  cur="$(cat "$STATE_FILE" 2>/dev/null || echo 0)"
fi
if ! [[ "$cur" =~ ^[0-9]+$ ]]; then
  cur=0
fi
next=$((cur + STEP_MIN))
echo "$next" > "$STATE_FILE"
logger -t cs336-idle-shutdown "Idle for ${{next}}/${{IDLE_LIMIT_MIN}} minutes."

if [ "$next" -ge "$IDLE_LIMIT_MIN" ]; then
  logger -t cs336-idle-shutdown "Idle threshold (${{IDLE_LIMIT_MIN}}m) reached; powering off to stop compute billing."
  systemctl poweroff
fi
EOF
chmod 0755 /usr/local/bin/cs336-idle-shutdown.sh

cat <<'EOF' > /etc/systemd/system/cs336-idle-shutdown.service
[Unit]
Description=CS336 Cloud Workstation Idle Auto-Shutdown Check

[Service]
Type=oneshot
ExecStart=/usr/local/bin/cs336-idle-shutdown.sh
EOF

cat <<'EOF' > /etc/systemd/system/cs336-idle-shutdown.timer
[Unit]
Description=Run CS336 idle auto-shutdown check every 5 minutes

[Timer]
OnBootSec=5min
OnUnitActiveSec=5min
Unit=cs336-idle-shutdown.service

[Install]
WantedBy=timers.target
EOF

systemctl daemon-reload
systemctl enable --now cs336-idle-shutdown.timer
echo "[cs336-init] $(date -Is) bootstrap complete."
"""


def assert_safe_sync_relpath(relpath: str) -> str:
    clean = relpath.strip().replace("\\", "/").lstrip("./").rstrip("/")
    if not clean or clean.startswith("/") or ".." in Path(clean).parts:
        raise ValueError(f"同步路径必须为仓库内相对路径且不能包含 '..'：{relpath!r}")
    low = clean.lower()
    for tok in FORBIDDEN_SYNC_TOKENS:
        if tok in low:
            raise ValueError(f"严禁同步敏感凭据或 .env 文件：{relpath!r}")
    if not (clean == "local" or clean.startswith("local/")):
        raise ValueError(f"为保护代码与密钥安全，同步路径必须位于 local/ 下：{relpath!r}")
    return clean


def build_init_commands(project: str, zone: str, bucket: str | None = None, gcloud_bin: str = "gcloud") -> list[list[str]]:
    region = region_from_zone(zone)
    bucket_uri = normalize_bucket_uri(bucket, project)
    enable_cmd = [
        gcloud_bin,
        "services",
        "enable",
        "compute.googleapis.com",
        "storage.googleapis.com",
        f"--project={project}",
    ]
    bucket_cmd = [
        gcloud_bin,
        "storage",
        "buckets",
        "create",
        bucket_uri,
        f"--project={project}",
        f"--location={region}",
        "--default-storage-class=STANDARD",
        "--uniform-bucket-level-access",
        "--public-access-prevention",
    ]
    return [enable_cmd, bucket_cmd]


def build_create_command(
    project: str,
    *,
    name: str = DEFAULT_INSTANCE_NAME,
    zone: str = DEFAULT_ZONE,
    tier: str = DEFAULT_TIER,
    machine_type: str | None = None,
    disk_size_gb: int | None = None,
    spot: bool = True,
    startup_script_file: Path | str = "<startup-script.sh>",
    gcloud_bin: str = "gcloud",
) -> list[str]:
    if tier not in TIERS:
        raise ValueError(f"未知 --tier：{tier!r}（可选：{', '.join(TIERS)}）")
    region_from_zone(zone)
    spec = TIERS[tier]
    resolved_machine = (machine_type or spec["machine_type"]).strip()
    resolved_disk = int(disk_size_gb if disk_size_gb is not None else spec["disk_size_gb"])
    if resolved_disk < 50:
        raise ValueError(f"--disk-size 至少需要 50 GB，当前：{resolved_disk}")

    cmd = [
        gcloud_bin,
        "compute",
        "instances",
        "create",
        name,
        f"--project={project}",
        f"--zone={zone}",
        f"--machine-type={resolved_machine}",
        "--image-family=ubuntu-2404-lts-amd64",
        "--image-project=ubuntu-os-cloud",
        f"--boot-disk-size={resolved_disk}GB",
        f"--boot-disk-type={spec['disk_type']}",
        "--scopes=https://www.googleapis.com/auth/devstorage.read_write",
        f"--labels=app=cs336-animation,tier={tier},managed-by=gcp-vm-py",
        f"--metadata-from-file=startup-script={startup_script_file}",
    ]
    if spot:
        cmd += ["--provisioning-model=SPOT", "--instance-termination-action=STOP"]
    return cmd


def build_lifecycle_command(
    action: str,
    project: str,
    *,
    name: str = DEFAULT_INSTANCE_NAME,
    zone: str = DEFAULT_ZONE,
    yes: bool = False,
    gcloud_bin: str = "gcloud",
) -> list[str]:
    region_from_zone(zone)
    if action == "status":
        return [
            gcloud_bin,
            "compute",
            "instances",
            "describe",
            name,
            f"--project={project}",
            f"--zone={zone}",
            "--format=json(name,status,machineType,zone,networkInterfaces[0].accessConfigs[0].natIP,scheduling.provisioningModel,disks[0].diskSizeGb)",
        ]
    if action in ("start", "stop", "delete"):
        cmd = [gcloud_bin, "compute", "instances", action, name, f"--project={project}", f"--zone={zone}"]
        if action == "delete" and yes:
            cmd.append("--quiet")
        return cmd
    raise ValueError(f"不支持的生命周期动作：{action!r}")


def render_ssh_config_snippet(
    external_ip: str,
    *,
    host_alias: str = DEFAULT_SSH_HOST_ALIAS,
    user: str | None = None,
    identity_file: str = "~/.ssh/google_compute_engine",
) -> str:
    resolved_user = (user or os.environ.get("USER") or "ubuntu").strip()
    return (
        f"Host {host_alias}\n"
        f"    HostName {external_ip}\n"
        f"    User {resolved_user}\n"
        f"    IdentityFile {identity_file}\n"
        f"    ServerAliveInterval 30\n"
        f"    ServerAliveCountMax 6\n"
        f"    StrictHostKeyChecking accept-new\n"
    )


def build_sync_up_commands(
    project: str,
    *,
    bucket: str | None = None,
    paths: list[str] | None = None,
    from_gcs: bool = False,
    root: Path = ROOT,
    gcloud_bin: str = "gcloud",
    only_existing: bool = False,
) -> list[list[str]]:
    bucket_uri = normalize_bucket_uri(bucket, project)
    rel_paths = [assert_safe_sync_relpath(p) for p in (paths if paths else list(SYNC_UP_SUBDIRS))]
    cmds: list[list[str]] = []
    for rel in rel_paths:
        local_path = root / rel
        if only_existing and not from_gcs and not local_path.exists():
            continue
        gcs_path = f"{bucket_uri}/sync/{rel}"
        src = gcs_path if from_gcs else str(local_path)
        dst = str(local_path) if from_gcs else gcs_path
        cmds.append([
            gcloud_bin,
            "storage",
            "rsync",
            src,
            dst,
            "--recursive",
            f"--exclude={SECRET_EXCLUDE_REGEX}",
            f"--project={project}",
        ])
    return cmds


def build_sync_down_command(
    project: str,
    *,
    bucket: str | None = None,
    lecture: str | None = None,
    to_gcs: bool = False,
    all_renders: bool = False,
    root: Path = ROOT,
    gcloud_bin: str = "gcloud",
) -> list[str]:
    bucket_uri = normalize_bucket_uri(bucket, project)
    if lecture:
        lec = lecture.strip().lower()
        if not LECTURE_RE.fullmatch(lec):
            raise ValueError(f"无效的讲次 ID：{lecture!r}（示例：l07、l08）")
        local_dir = root / "local" / "renders" / lec
        gcs_dir = f"{bucket_uri}/renders/{lec}"
    else:
        local_dir = root / "local" / "renders"
        gcs_dir = f"{bucket_uri}/renders"
    src = str(local_dir) if to_gcs else gcs_dir
    dst = gcs_dir if to_gcs else str(local_dir)
    exclude_re = SECRET_EXCLUDE_REGEX if all_renders else NON_FULL_MP4_EXCLUDE_REGEX
    return [
        gcloud_bin,
        "storage",
        "rsync",
        src,
        dst,
        "--recursive",
        f"--exclude={exclude_re}",
        f"--project={project}",
    ]


def _fmt_cmd(cmd: list[str]) -> str:
    return " ".join(shlex.quote(c) for c in cmd)


def _run_gcloud(cmd: list[str], *, dry_run: bool = False, capture: bool = False) -> subprocess.CompletedProcess | None:
    if dry_run:
        print(f"[dry-run] CLOUDSDK_METRICS_ENVIRONMENT={METRICS_TAG} {_fmt_cmd(cmd)}")
        return None
    if not shutil.which(cmd[0]):
        raise FileNotFoundError(f"未找到 `{cmd[0]}` 命令；请先参照 docs/gcp-workstation-setup.md 安装 Google Cloud CLI")
    return subprocess.run(cmd, env=build_gcloud_env(), check=True, capture_output=capture, text=capture)


def _add_common_args(sp: argparse.ArgumentParser, *, include_zone: bool = True, include_name: bool = True, include_bucket: bool = False):
    sp.add_argument("--project", default=None, help="GCP Project ID（默认读取 GCP_PROJECT / gcloud config）")
    if include_name:
        sp.add_argument("--name", default=DEFAULT_INSTANCE_NAME, help=f"VM 实例名（默认 {DEFAULT_INSTANCE_NAME}）")
    if include_zone:
        sp.add_argument("--zone", default=DEFAULT_ZONE, help=f"GCP 可用区（默认 {DEFAULT_ZONE}，可选 us-central1-a 等）")
    if include_bucket:
        sp.add_argument("--bucket", default=None, help="私有 GCS Bucket（默认 gs://cs336-anim-<project>）")
    sp.add_argument("--dry-run", action="store_true", help="仅打印将执行的命令，不实际调用 GCP")


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="command", required=True)

    sp_init = sub.add_parser("init", help="启用 Compute/Storage API 并创建同区私有 GCS Bucket")
    _add_common_args(sp_init, include_zone=True, include_name=False, include_bucket=True)

    sp_create = sub.add_parser("create", help="创建 Spot 云开发机并注入幂等初始化与空闲自动关机脚本")
    _add_common_args(sp_create, include_zone=True, include_name=True, include_bucket=False)
    sp_create.add_argument("--tier", choices=tuple(TIERS.keys()), default=DEFAULT_TIER, help=f"预设机型档位（默认 {DEFAULT_TIER}；未升级 Free Trial 选 trial）")
    sp_create.add_argument("--machine-type", default=None, help="可选覆盖机型（如 c3-standard-16、n2-standard-16）")
    sp_create.add_argument("--disk-size", type=int, default=None, help="可选覆盖系统盘容量 GB（trial 默认 120、turbo 默认 150）")
    sp_create.add_argument("--idle-minutes", type=int, default=DEFAULT_IDLE_MINUTES, help=f"连续空闲自动关机分钟数（默认 {DEFAULT_IDLE_MINUTES}）")
    sp_create.add_argument("--no-spot", action="store_true", help="改用按量标准机型（默认使用低价 Spot 实例）")
    sp_create.add_argument("--print-startup-script", action="store_true", help="与 --dry-run 同用时打印完整 startup-script")

    for act, help_txt in (
        ("start", "启动已关机的云开发机"),
        ("stop", "关机停止算力计费（保留 SSD 磁盘数据）"),
        ("status", "查询云开发机运行状态与公网 IP"),
        ("delete", "永久删除云开发机（默认需交互确认）"),
    ):
        sp = sub.add_parser(act, help=help_txt)
        _add_common_args(sp, include_zone=True, include_name=True, include_bucket=False)
        if act == "delete":
            sp.add_argument("--yes", action="store_true", help="跳过 gcloud 删除交互确认（谨慎使用）")

    sp_ssh = sub.add_parser("ssh-config", help="输出 Antigravity Remote-SSH ~/.ssh/config 片段或运行 gcloud config-ssh")
    _add_common_args(sp_ssh, include_zone=True, include_name=True, include_bucket=False)
    sp_ssh.add_argument("--host-alias", default=DEFAULT_SSH_HOST_ALIAS, help=f"SSH Host 别名（默认 {DEFAULT_SSH_HOST_ALIAS}）")
    sp_ssh.add_argument("--user", default=None, help="SSH 用户名（默认当前系统用户）")
    sp_ssh.add_argument("--identity-file", default="~/.ssh/google_compute_engine", help="SSH 私钥路径")
    sp_ssh.add_argument("--apply-gcloud", action="store_true", help="直接执行 `gcloud compute config-ssh` 写入 ~/.ssh/config")

    sp_up = sub.add_parser("sync-up", help="经私有 GCS 同步本地音频/配乐/原录上云（严禁上传 .env 与密钥）")
    _add_common_args(sp_up, include_zone=False, include_name=False, include_bucket=True)
    sp_up.add_argument("--paths", nargs="+", default=None, help="自定义 local/ 下子目录列表（默认 voice/music/transcripts/human-queue/incoming）")
    sp_up.add_argument("--from-gcs", action="store_true", help="在云开发机上运行：从 GCS 拉回素材到本机 local/")

    sp_down = sub.add_parser("sync-down", help="经私有 GCS 将云端渲染成品 (*-full*.mp4) 拉回本机审片")
    _add_common_args(sp_down, include_zone=False, include_name=False, include_bucket=True)
    sp_down.add_argument("--lecture", default=None, help="指定讲次 ID（如 l07、l08；留空同步全部 renders/）")
    sp_down.add_argument("--to-gcs", action="store_true", help="在云开发机上运行：将云端成品推送到 GCS")
    sp_down.add_argument("--all-renders", action="store_true", help="同步全部渲染产物（默认仅同步 *-full*.mp4 正片）")

    a = p.parse_args(argv)
    try:
        project = resolve_project(a.project, dry_run=a.dry_run)

        if a.command == "init":
            enable_cmd, bucket_cmd = build_init_commands(project, a.zone, bucket=a.bucket)
            _run_gcloud(enable_cmd, dry_run=a.dry_run)
            bucket_uri = normalize_bucket_uri(a.bucket, project)
            if not a.dry_run:
                probe = subprocess.run(
                    ["gcloud", "storage", "buckets", "describe", bucket_uri, f"--project={project}"],
                    env=build_gcloud_env(),
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                )
                if probe.returncode == 0:
                    print(f"[init] 私有 Bucket 已存在，跳过创建：{bucket_uri}")
                    return 0
            _run_gcloud(bucket_cmd, dry_run=a.dry_run)
            return 0

        if a.command == "create":
            spec = TIERS[a.tier]
            script_text = render_startup_script(
                idle_minutes=a.idle_minutes,
                recommended_native_workers=spec["recommended_native_workers"],
            )
            if a.dry_run:
                cmd = build_create_command(
                    project,
                    name=a.name,
                    zone=a.zone,
                    tier=a.tier,
                    machine_type=a.machine_type,
                    disk_size_gb=a.disk_size,
                    spot=not a.no_spot,
                )
                _run_gcloud(cmd, dry_run=True)
                if a.print_startup_script:
                    print("\n--- startup-script.sh ---\n" + script_text)
                return 0
            tmp_root = ROOT / "local" / "tmp"
            tmp_root.mkdir(parents=True, exist_ok=True)
            with tempfile.NamedTemporaryFile("w", suffix="-startup.sh", dir=tmp_root, delete=False, encoding="utf-8") as fh:
                fh.write(script_text)
                script_path = Path(fh.name)
            try:
                cmd = build_create_command(
                    project,
                    name=a.name,
                    zone=a.zone,
                    tier=a.tier,
                    machine_type=a.machine_type,
                    disk_size_gb=a.disk_size,
                    spot=not a.no_spot,
                    startup_script_file=script_path,
                )
                _run_gcloud(cmd, dry_run=False)
            finally:
                script_path.unlink(missing_ok=True)
            return 0

        if a.command in ("start", "stop", "status", "delete"):
            cmd = build_lifecycle_command(
                a.command,
                project,
                name=a.name,
                zone=a.zone,
                yes=getattr(a, "yes", False),
            )
            _run_gcloud(cmd, dry_run=a.dry_run)
            return 0

        if a.command == "ssh-config":
            if a.apply_gcloud:
                _run_gcloud(["gcloud", "compute", "config-ssh", f"--project={project}"], dry_run=a.dry_run)
                return 0
            ext_ip = "<EXTERNAL_IP>"
            if not a.dry_run:
                desc_cmd = build_lifecycle_command("status", project, name=a.name, zone=a.zone)
                proc = _run_gcloud(desc_cmd, dry_run=False, capture=True)
                info = json.loads(proc.stdout or "{}") if proc else {}
                nics = info.get("networkInterfaces") or []
                acs = nics[0].get("accessConfigs") if nics else []
                ext_ip = (acs[0].get("natIP") if acs else "") or "<VM_STOPPED_NO_IP>"
            print("# 将以下片段追加到本机 ~/.ssh/config，即可在 Antigravity Remote-SSH 连接 `cs336-cloud`：")
            print(render_ssh_config_snippet(ext_ip, host_alias=a.host_alias, user=a.user, identity_file=a.identity_file))
            print(f"# 或直接执行：CLOUDSDK_METRICS_ENVIRONMENT={METRICS_TAG} gcloud compute config-ssh --project={project}")
            return 0

        if a.command == "sync-up":
            cmds = build_sync_up_commands(
                project,
                bucket=a.bucket,
                paths=a.paths,
                from_gcs=a.from_gcs,
                root=ROOT,
                only_existing=not a.dry_run,
            )
            if not cmds:
                print("[sync-up] 未找到存在的本地待同步目录。")
                return 0
            for cmd in cmds:
                if a.from_gcs and not a.dry_run:
                    Path(cmd[4]).mkdir(parents=True, exist_ok=True)
                _run_gcloud(cmd, dry_run=a.dry_run)
            return 0

        if a.command == "sync-down":
            cmd = build_sync_down_command(
                project,
                bucket=a.bucket,
                lecture=a.lecture,
                to_gcs=a.to_gcs,
                all_renders=a.all_renders,
                root=ROOT,
            )
            if not a.to_gcs and not a.dry_run:
                Path(cmd[4]).mkdir(parents=True, exist_ok=True)
            _run_gcloud(cmd, dry_run=a.dry_run)
            return 0
    except (ValueError, FileNotFoundError, subprocess.CalledProcessError) as exc:
        print(f"错误：{exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
