# 待制作讲次（`intake/`）

从仓库根目录初始化新讲（v2 默认启用 **真实课堂原录模式 + Gemini 原生 TTS**）：

```bash
python3 pipeline/lecture.py new l01 --title '把字拼成词元' --format master --no-music
```

## 目录内容

| 文件 | 放什么 |
| :--- | :--- |
| `brief.json` | 讲次、片名、时长类型（`master` / `engineering` / `derivation`）、`tts_engine`（`gemini` / `drama3`）、`voice`（默认 `gemini:Orus`）、`audio_language`（`en` / `zh`）、`subtitle_language`（`zh`）、`on_screen_terms`（`bilingual`）、`source_mode`（`transcript`）；核完定稿后把 `status` 从 `draft` 改成 `ready` |
| `transcript.md` | **真实课堂原录锚点与原话摘录**（附原视频 URL 与原片时间码；完整逐字稿存于 `local/transcripts/<id>/`） |
| `sources.md` | 讲义、论文、代码行号与实测数据核对表，以及素材许可 |
| `narration.json` | 从真实原录忠实精编的逐意群 `sub`（纯中文字幕）、`tts`（英文原声送读稿，禁分号/括注/公式源码）、`emotion`（`E1–E5`）、`kind` |
| `storyboard.md` | 与 `narration.json` 意群 ID 一一对齐的视觉物件、运动变量、不可变参考系、提问后 3s 思考窗与平滑叠化切点 |
| `music.json` | 配乐配置；支持 `"mode": "lyria"`（`local/music/<id>/` 多乐章配乐）或 `"mode": "none"` |

## 来源与写稿硬性原则

1. **原录优先，笔记核数**：口播骨架必须来自真实讲课实录（如 Stanford CS336 官方录像、Karpathy 原课录像），禁止直接拼凑代码大纲/Colab 笔记条目，也不允许 AI 凭空杜撰段子。
2. **双语字幕与送读分离**：默认英文 `tts` 保持自然课堂讲授语流（约 145–170 wpm，数字/符号按自然英语读法展开），中文 `sub` 保持干净地道可读，不在字幕里混入未格式化的代码下划线公式或播读注音。
3. **先校验再派单**：填入并核准后把 `brief.json` 的 `status` 改为 `ready`，跑通：
   ```bash
   python3 pipeline/lecture.py check <id>
   ```
   再通过 GitHub Issue（模板 `episode-spec.yml`）派发给本地 Codex CLI。

[小型输入例](../pipeline/example-intake/) 保留用于兼容旧版自动化测试；完整流程见 [制作流程 v2](../docs/production-flow.md)。
