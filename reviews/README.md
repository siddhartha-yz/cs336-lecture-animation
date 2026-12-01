# 审片记录（`reviews/`）

本目录用于归档 **Gemini Agent** 对各讲 PR 与本机 `local/renders/<id>/` 审片母片的结构化审查结论（仅存 Markdown 记录，不存音视频）。

建议命名：`reviews/<id>/pr-<pr_number>-r<round>.md`。

每条问题必须包含：
1. **严重级别**：`Blocking`（必须修）或 `Non-blocking`（可选留档）
2. **类别**：`画面` / `声音` / `音画同步` / `事实` / `代码`
3. **定位**：时间码（`MM:SS.mmm`）或 60fps 帧号（`#frame`）与对应镜号
4. **现象与改法**：实际看到或听到的具体现象，以及可执行的修复要求
