import io
from contextlib import redirect_stdout
from pathlib import Path
import re
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import gcp_vm


class GcpWorkstationTests(unittest.TestCase):
    def test_tiers_and_zone_region_helpers(self):
        self.assertEqual(gcp_vm.region_from_zone("asia-northeast1-a"), "asia-northeast1")
        self.assertEqual(gcp_vm.region_from_zone("us-central1-a"), "us-central1")
        with self.assertRaises(ValueError):
            gcp_vm.region_from_zone("asia-northeast1")

        self.assertEqual(gcp_vm.TIERS["trial"]["vcpus"], 8)
        self.assertEqual(gcp_vm.TIERS["trial"]["ram_gb"], 32)
        self.assertEqual(gcp_vm.TIERS["turbo"]["vcpus"], 16)
        self.assertEqual(gcp_vm.TIERS["turbo"]["ram_gb"], 64)
        self.assertEqual(gcp_vm.TIERS["turbo"]["disk_size_gb"], 150)
        self.assertEqual(gcp_vm.TIERS["turbo"]["recommended_native_workers"], 12)
        self.assertEqual(gcp_vm.default_bucket_name("My_CS336_Proj"), "gs://cs336-anim-my-cs336-proj")

    def test_gcloud_metrics_env_appends_without_clobbering(self):
        e1 = gcp_vm.build_gcloud_env({})
        self.assertEqual(e1["CLOUDSDK_METRICS_ENVIRONMENT"], "datacloud.antigravity")
        e2 = gcp_vm.build_gcloud_env({"CLOUDSDK_METRICS_ENVIRONMENT": "existing.tool"})
        self.assertEqual(e2["CLOUDSDK_METRICS_ENVIRONMENT"], "existing.tool datacloud.antigravity")
        e3 = gcp_vm.build_gcloud_env({"CLOUDSDK_METRICS_ENVIRONMENT": "datacloud.antigravity"})
        self.assertEqual(e3["CLOUDSDK_METRICS_ENVIRONMENT"], "datacloud.antigravity")

    def test_init_and_create_commands_for_both_tiers(self):
        enable_cmd, bucket_cmd = gcp_vm.build_init_commands("demo-proj", "asia-northeast1-a")
        self.assertIn("compute.googleapis.com", enable_cmd)
        self.assertIn("storage.googleapis.com", enable_cmd)
        self.assertIn("gs://cs336-anim-demo-proj", bucket_cmd)
        self.assertIn("--location=asia-northeast1", bucket_cmd)
        self.assertIn("--uniform-bucket-level-access", bucket_cmd)
        self.assertIn("--public-access-prevention", bucket_cmd)

        trial_cmd = gcp_vm.build_create_command("demo-proj", tier="trial", zone="us-central1-a")
        self.assertIn("--machine-type=n2-standard-8", trial_cmd)
        self.assertIn("--boot-disk-size=120GB", trial_cmd)
        self.assertIn("--provisioning-model=SPOT", trial_cmd)
        self.assertIn("--instance-termination-action=STOP", trial_cmd)
        self.assertIn("--zone=us-central1-a", trial_cmd)

        turbo_cmd = gcp_vm.build_create_command("demo-proj", tier="turbo", zone="asia-northeast1-a")
        self.assertIn("--machine-type=c3d-standard-16", turbo_cmd)
        self.assertIn("--boot-disk-size=150GB", turbo_cmd)
        self.assertIn("--boot-disk-type=pd-balanced", turbo_cmd)
        self.assertIn("--provisioning-model=SPOT", turbo_cmd)

        no_spot_cmd = gcp_vm.build_create_command("demo-proj", tier="turbo", spot=False)
        self.assertNotIn("--provisioning-model=SPOT", no_spot_cmd)

    def test_startup_script_idempotency_and_idle_auto_shutdown(self):
        script = gcp_vm.render_startup_script(idle_minutes=45, recommended_native_workers=12)
        for token in (
            "bubblewrap",
            "/etc/apparmor.d/bwrap",
            "apparmor_parser -r /etc/apparmor.d/bwrap",
            "ffmpeg",
            "fonts-noto-cjk",
            "fonts-wqy-zenhei",
            "@openai/codex",
            "setup_22.x",
            "githubcli-archive-keyring.gpg",
            'CS336_NATIVE_WORKERS="${CS336_NATIVE_WORKERS:-12}"',
            "local/tmp",
            "IDLE_LIMIT_MIN=45",
            "OnUnitActiveSec=5min",
            "systemctl poweroff",
            "cs336-idle-shutdown.timer",
            "render-40m|render-native",
        ):
            self.assertIn(token, script)
        # Startup script must never embed or create .env secrets
        self.assertNotIn("GEMINI_API_KEY", script)
        self.assertNotIn("CODEX_CLOUD_ENV", script)
        with self.assertRaises(ValueError):
            gcp_vm.render_startup_script(idle_minutes=5)

    def test_sync_commands_strictly_exclude_dotenv_and_keys(self):
        # 1. Explicit secret paths must be rejected upfront
        for bad in (".env", "local/.env", "local/.env.prod", "local/my.pem", "local/secret.key", "local/service-account.json", "../.env", "lectures/l07"):
            with self.assertRaises(ValueError, msg=f"Should reject {bad}"):
                gcp_vm.assert_safe_sync_relpath(bad)

        # 2. Exclude regex must match .env, .env.local, *.pem, *.key, credentials.json via re.match (gcloud rsync semantics)
        pat = re.compile(gcp_vm.SECRET_EXCLUDE_REGEX)
        for secret in (".env", "sub/.env", ".env.local", "sub/.env.local", "keys/id.pem", "priv.key", "sub/gcp-credentials.json", "service-account.json", "sub/tmp/cache.bin"):
            self.assertIsNotNone(pat.match(secret), f"Regex must exclude via re.match: {secret}")
        for normal in ("l07/act-01.wav", "l07/bgm-01.mp3", "CS336-L07-audio-music-outputs.zip"):
            self.assertIsNone(pat.match(normal), f"Regex must not exclude {normal}")

        # 3. Sync-down default regex keeps *-full*.mp4 (top-level or per-lecture) and excludes secrets & non-full clips (including subdirs)
        down_pat = re.compile(gcp_vm.NON_FULL_MP4_EXCLUDE_REGEX)
        for keep in ("l07-40m-full.mp4", "l07-40m-full-bgm.mp4", "l07/l07-40m-full.mp4", "l07/l07-40m-full-bgm.mp4"):
            self.assertIsNone(down_pat.match(keep), f"Regex must keep {keep}")
        for skip in ("l07-40m-act1.mp4", "l07/l07-40m-act2.mp4", "sub/shot01.mp4", ".env", "sub/.env"):
            self.assertIsNotNone(down_pat.match(skip), f"Regex must exclude {skip}")

        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            up_cmds = gcp_vm.build_sync_up_commands("demo-proj", root=root)
            self.assertEqual(len(up_cmds), len(gcp_vm.SYNC_UP_SUBDIRS))
            for cmd in up_cmds:
                self.assertEqual(cmd[:3], ["gcloud", "storage", "rsync"])
                self.assertTrue(any(arg.startswith("--exclude=") and r"\.env" in arg for arg in cmd))

            down_cmd = gcp_vm.build_sync_down_command("demo-proj", lecture="l07", root=root)
            self.assertEqual(down_cmd[3], "gs://cs336-anim-demo-proj/renders/l07")
            self.assertEqual(down_cmd[4], str(root / "local" / "renders" / "l07"))

    def test_cli_dry_run_all_subcommands_and_ssh_snippet(self):
        for args in (
            ["init", "--project", "demo-proj", "--dry-run"],
            ["create", "--project", "demo-proj", "--tier", "trial", "--dry-run"],
            ["create", "--project", "demo-proj", "--tier", "turbo", "--print-startup-script", "--dry-run"],
            ["start", "--project", "demo-proj", "--dry-run"],
            ["stop", "--project", "demo-proj", "--dry-run"],
            ["status", "--project", "demo-proj", "--dry-run"],
            ["delete", "--project", "demo-proj", "--dry-run"],
            ["ssh-config", "--project", "demo-proj", "--dry-run"],
            ["sync-up", "--project", "demo-proj", "--dry-run"],
            ["sync-down", "--project", "demo-proj", "--lecture", "l07", "--dry-run"],
        ):
            buf = io.StringIO()
            with redirect_stdout(buf):
                rc = gcp_vm.main(args)
            self.assertEqual(rc, 0, f"dry-run failed for {args}")
            out = buf.getvalue()
            if args[0] == "ssh-config":
                self.assertIn("Host cs336-cloud", out)
                self.assertIn("HostName <EXTERNAL_IP>", out)
            else:
                self.assertIn("CLOUDSDK_METRICS_ENVIRONMENT=datacloud.antigravity", out)
                self.assertIn("[dry-run]", out)

        # Delete without --yes must NOT add --quiet (preserve confirmation guard)
        del_default = gcp_vm.build_lifecycle_command("delete", "demo-proj")
        self.assertNotIn("--quiet", del_default)
        del_yes = gcp_vm.build_lifecycle_command("delete", "demo-proj", yes=True)
        self.assertIn("--quiet", del_yes)


if __name__ == "__main__":
    unittest.main()
