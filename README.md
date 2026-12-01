# cs336-lecture-animation

把 Stanford CS336 做成**忠实于真实课堂原录、可复剪的中文数学动画**。

## v2 双 Agent GitHub 协作流

| 角色 | 负责内容 | 规范入口 |
| :--- | :--- | :--- |
| **Gemini Agent** | 真实课堂原录采集与精编、分镜规划、Gemini 原生 TTS 配音与 Lyria 配乐、GitHub Issue 派单、PR 代码与本地母片多模态审片（艺术设计 / 动画 Bug / 是否人类化） | [GEMINI.md](GEMINI.md) |
| **ChatGPT / 本地 Codex CLI（`gpt-6.2-astra` @ `max`）** | 认领 Issue、使用 Remotion 实现动画工程、跑 3B1B 配色宪法与帧钟门禁、本地渲染审片母片、提 PR 与返工 | [AGENTS.md](AGENTS.md) |

详细流程与标签状态机见：[制作流程 v2](docs/production-flow.md) · [视觉宪法 v2](production/cs336-lecture-animation/references/VISUAL_CONSTITUTION_v2.md) · [已验证镜头做法](production/cs336-lecture-animation/references/shot-study.md)。

## 快速开始（开一讲 v2）

```bash
# 1. Gemini Agent 立项（默认 Gemini TTS + 真实课堂原录模式，暂不启本地配乐）
python3 pipeline/lecture.py new l01 --title '把字拼成词元' --format engineering --no-music

# 2. 填入真实原录 transcript.md、精编 narration.json、storyboard.md、sources.md
# 3. 用 Gemini 原生 TTS（--single-shot 省配额防漂移）与 Lyria 配乐生成音轨（不进 Git）
python3 pipeline/gemini_tts.py --intake intake/l01 --out local/voice/l01 --voice Orus --single-shot
python3 pipeline/gemini_music.py --out local/score/l01 --mix-video local/renders/l01/l01-pilot.mp4

# 4. 锁稿校验后开 GitHub Issue (stage:ready-for-codex)
python3 pipeline/lecture.py check l01
python3 pipeline/check_palette.py

# 5. 一键唤起本地 Codex CLI（默认 gpt-6.2-astra @ max）认领 Issue、实现 Remotion 并提 PR
python3 pipeline/dispatch_codex.py --issue <issue_number>
```

## 历史讲次

| 讲次 | 入口 |
| :--- | :--- |
| **Lecture 12 · 能力的影子** | [原说明与复剪命令](LECTURE12.md) · [v6.2.0 发布页](https://github.com/siddhartha-yz/cs336-lecture-animation/releases/tag/v6.2.0) |
| **Lecture 15 上 · 后训练的困局** | [Remotion 工程](lectures/l15-upper/) · [镜表](lectures/l15-upper/docs/镜表.csv) · [来源](lectures/l15-upper/sources.md) |

GitHub 公共仓库与 Actions 只存放文本源稿、Remotion 代码、时钟校验与不含私音的单帧实渲检查；API 密钥、音频及渲染视频均留在 `local/`，不进入 Git。
