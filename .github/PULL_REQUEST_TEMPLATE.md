## 关联任务

- Closes #

## 变更概要

- 讲次 ID（`<slug>`）：
- 实现范围（Pilot 首幕样板 / Act k 分幕 / 整集总装 / 一次过审返工 / 规范与工具更新）：
- 声音配置（英文 `Orus` / CS229 中文 Vertex AI `Algieba` `gemini:Algieba` / N/A）：
- 本次新增或修改的主要场景、组件或流水线脚本：

## 确定性门禁自检（提交前必填）

- [ ] `python3 pipeline/lecture.py check <slug>` 通过（严格一手真源、0 编造、非提问镜 0 `?`/`？`、中文口播 0 技术术语连字符）
- [ ] `python3 pipeline/act_audio.py verify-boundaries <slug> --verify-stt` 通过（0 `[TTS-GLITCH-SILENCE]` `>=1.40s` 声码器崩坏、0 Prompt-Leak、0 `#449` 跨镜错切）
- [ ] `python3 pipeline/check_palette.py lectures/<slug>` 通过（16+1 3B1B 色板严格合规）
- [ ] `python3 pipeline/check_guardrails.py --strict-sub-coverage --strict-gold lectures/<slug>` 通过（0 `[TEX-RAW]`/`[TEX-CJK]`/`[TEX-WRITE-FLOOR]`、0 汉字拼数、原生限流合规）
- [ ] `python3 -m unittest discover -s pipeline/tests` 通过
- [ ] `cd lectures/<slug> && python3 scripts/rebuild-font.py && npm run typecheck && npm run check:frames` 通过（0 缺字、0 unexpected hard cuts、0 帧钟漂移）
- [ ] 严格遵守 [VISUAL_CONSTITUTION_v3.md](production/cs336-lecture-animation/references/VISUAL_CONSTITUTION_v3.md) 精炼 3B1B Cinema 黄金平衡：
  - [ ] 12 条 Hard Bans 全清零：0 PPT 标题/角标药丸、0 顶部闪烁 `headings()`/`anchors()` 横幅、0 `g.glass()` 仪表盘卡片、0 灰线占位框、0 `"Act N"`/`"Next:"` 报幕、0 手动横拼 `g.tex`、0 公式交接重叠、0 非零 `write:` 底值、0 标签裁边（`>=40px` 边距）、0 字幕区（`y=890..1080`）侵入
  - [ ] 保留鲜活 3B1B Cinema 质感（`cinema3d.ts` 3D 数学舞台、`gradRect`、克制 `glow`、`zoomRibbon`/`bezier` 流带与 55%–70% 纯黑留白）
- [ ] 确认未修改 `intake/<slug>/` 定稿文本（若为动画实现 PR），未修改主检出目录及其他 OPEN PR，未提交任何 `.mp4` / `.mp3` / `.wav` / 密钥文件

## 零 Swap 原生出片与外挂字幕交付（不进 Git）

- 渲染命令规范：`--engine native --low-priority --native-workers 3 --no-subtitles`（`systemd-run` 零 Swap 低优先级，临时目录在 NVMe `local/tmp/`）
- 本地终版母片路径：`local/renders/<slug>/<slug>-40m-full-bgm.mp4`
- 外挂双语字幕：`subtitles.py build <slug> --backend vertex --workers 3 --soft-mux`（`.zh.srt` / `.en.srt` / `.zh.vtt`，已校验 0 覆盖断档与平台跨词敏感拼接）
- Google Drive 归档（`<COURSE>-Renders`）：

## 一次过审签核（One-Pass Review Signoff · “只审一遍就够” · GitHub CI 强校验）

> **硬性红线（由 `.github/workflows/studio-strict-gates.yml` 与 `studio/bin/studio render` 双重阻断）**：凡涉及剧集动画/字幕的 PR，在提交渲染与开启审核前**必须**由独立的只读对抗式审查子代理完成全片审计并签核 `PASS`，严禁编排者自审放行。

- [ ] 已派出独立只读对抗式审查子代理（Independent Read-Only Adversarial Reviewer）完成 4 项审计（全片 50ms WAV RMS 字幕边界 + 词钟塌缩扫描、6 幕动画词钟同步核验、1080p 关键帧与 3× 英文字迹锐度目检、编码器与缓存失效检查），0 阻塞项
  - Reviewer Session ID / 审查子代理会话 ID：``
  - Verdict / 终审结论：`PASS`（若有阻塞项须填 `HOLD` 并先修复复核）
  - `intake/review-signoff.json` 校验通过（`./studio/bin/studio signoff <slug>` 4/4 SHA-256 哈希一致）
- [ ] `./studio/bin/studio check <slug>` 全 6 项硬门禁通过（含 `[SUB-SEGMENTS-MISSING/DRIFT]`、`[V4-NO-BT-TIMING]`、`[V4-NO-BOX-SLOP]`、`[WORD-CLOCK-COLLAPSE]`、`[SUB-WAV-DRIFT]`、0 硬切、0 碰撞、60f 纸卡闪烁=0）
- [ ] `ffprobe` 校验通过：`1920x1080@60fps`、`start_time = 0`、`AV Δ <= 50ms`、`zho`+`eng` `mov_text` 字幕轨完整
- [ ] 已从**最终编码成品 MP4** 抽帧（含 3× 英文字迹放大图）亲眼目视核验，且临时抽帧已清理
- [ ] 已对终版 MP4 抽听关键节点与 3s 思考窗（0 杂音/0 截断/0 爆音/BGM `-41 dB` 侧链闪避克制）

## 审片状态流转

- 初提 PR 标 `stage:in-review`；完成五步签核 0 阻塞项后标 `stage:approved`。
- **所有整集最终 PR 必须保持 OPEN，等待用户本人审看确认后再合并。**
