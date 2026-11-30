# 待制作讲次（`intake/`）

从仓库根目录初始化新讲（v2 默认启用 **真实课堂原录模式 + Gemini 原生 TTS**）：

```bash
python3 pipeline/lecture.py new l01 --title '把字拼成词元' --format engineering --no-music
```

## 目录内容

| 文件 | 放什么 |
| :--- | :--- |
| `brief.json` | 讲次、片名、时长类型、`tts_engine`（`gemini` / `drama3`）、`voice`（如 `gemini:Charon`）、`source_mode`（`transcript`）；核完定稿后把 `status` 从 `draft` 改成 `ready` |
| `transcript.md` | **真实课堂原录字幕底稿**（附原视频 URL 与原片时间码；v2 `source_mode: "transcript"` 必填） |
| `sources.md` | 讲义、论文、代码行号与实测数据核对表，以及素材许可 |
| `narration.json` | 从真实原录忠实精编的逐意群 `sub`（屏幕字幕）、`tts`（送读口播）、`emotion`（`E1–E5`）、`kind`、`N` 与整数 `seed` |
| `storyboard.md` | 对应意群号的视觉物件、运动变量、保持不变的参考系、停顿与切点 |
| `music.json` | 配乐配置；v2 试点默认 `{"mode": "none"}`（暂不生成本地配乐），需要配乐时再填乐段 |

## 来源与写稿硬性原则

1. **原录优先，笔记核数**：口播骨架必须来自真实讲课实录（如 Stanford CS336 官方录像、Karpathy 原课录像），禁止直接拼凑代码大纲/Colab 笔记条目，也不允许 AI 凭空杜撰段子。
2. **字幕与送读分离**：`sub` 保持干净可读的屏幕写法；`tts` 做轻度口语规范化（展开易错多音字与符号），不在字幕里烧进播读写法。
3. **先校验再派单**：填入并核准后把 `brief.json` 的 `status` 改为 `ready`，跑通：
   ```bash
   python3 pipeline/lecture.py check <id>
   ```
   再通过 GitHub Issue（模板 `episode-spec.yml`）派发给本地 Codex CLI。

[小型输入例](../pipeline/example-intake/) 保留用于兼容旧版自动化测试；完整流程见 [制作流程 v2](../docs/production-flow.md)。
