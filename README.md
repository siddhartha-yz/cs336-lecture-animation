# cs336-lecture-animation

把 Stanford CS336 做成**忠实于真实课堂原录、英文原声 + 纯中文字幕 + 画面双语锚点、可复剪的深度数学工程动画**。

## v2 双 Agent GitHub 协作流

| 角色 | 负责内容 | 规范入口 |
| :--- | :--- | :--- |
| **Gemini Agent** | 真实课堂原录采集与全深度精编（7 幕 84 镜 · 40–48m）、Gemini 原生 TTS（`Orus` 英文定轨）与 Lyria 3 四乐章配乐、GitHub Issue 派单、PR 代码与本地母片多模态审片（艺术设计 / 动画 Bug / 是否人类化） | [GEMINI.md](GEMINI.md) |
| **ChatGPT / 本地 Codex CLI（`gpt-6.2-astra` @ `max`）** | 认领 Issue、使用 Remotion 实现分幕场景与共享视觉组件、跑 3B1B 配色宪法与帧钟门禁、关键帧 `still` 抽检并配合宿主机独显渲染审片母片、提 PR 与返工 | [AGENTS.md](AGENTS.md) |

详细流程与标签状态机见：[制作流程 v2](docs/production-flow.md) · [视觉宪法 v2](production/cs336-lecture-animation/references/VISUAL_CONSTITUTION_v2.md) · [已验证镜头做法](production/cs336-lecture-animation/references/shot-study.md)。

## 快速开始（开一讲 v2）

```bash
# 1. Gemini Agent 立项（默认英文 gemini:Orus 原声 + 中文字幕 + 画面双语术语）
python3 pipeline/lecture.py new l01 --title '把字拼成词元' --format master --no-music

# 2. 填入真实原录参考 transcript.md、精编 narration.json（EN tts + ZH sub）、storyboard.md、sources.md
# 3. 用 Gemini TTS（或 ingest_web_tts.py 批量分块定轨）生成逐镜音轨，并用 Lyria 3 生成配乐（均不进 Git）
python3 pipeline/gemini_tts.py --intake intake/l01 --out local/voice/l01 --voice Orus
python3 pipeline/gemini_music.py --out local/music/l01

# 4. 锁稿校验后开 GitHub Issue (stage:ready-for-codex)
python3 pipeline/lecture.py check l01
python3 pipeline/check_palette.py

# 5. 唤起本地 Codex CLI（默认 gpt-6.2-astra @ max）认领 Issue，退出沙箱后由宿主机 RTX + NVENC 自动渲染母片
python3 pipeline/dispatch_codex.py --issue <issue_number>
```

## 历史讲次

| 讲次 | 入口 |
| :--- | :--- |
| **Lecture 12 · 能力的影子** | [原说明与复剪命令](LECTURE12.md) · [v6.2.0 发布页](https://github.com/siddhartha-yz/cs336-lecture-animation/releases/tag/v6.2.0) |
| **Lecture 15 上 · 后训练的困局** | [Remotion 工程](lectures/l15-upper/) · [镜表](lectures/l15-upper/docs/镜表.csv) · [来源](lectures/l15-upper/sources.md) |

GitHub 公共仓库与 Actions 只存放文本源稿、Remotion 代码、时钟校验与不含私音的单帧实渲检查；API 密钥、音频及渲染视频均留在 `local/`，不进入 Git。
