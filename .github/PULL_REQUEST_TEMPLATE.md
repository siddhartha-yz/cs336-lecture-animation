## 关联任务

- Closes #

## 变更概要

- 讲次 ID：
- 实现范围（Pilot 首幕 / 整片 / 审片返工）：
- 本次新增或修改的主要 Remotion 场景与组件：

## 本地门禁自检（提交前必填）

- [ ] `python3 pipeline/lecture.py check <id>` 通过
- [ ] `python3 -m unittest discover -s pipeline/tests` 通过
- [ ] `cd lectures/<id> && npm run typecheck` 通过
- [ ] `cd lectures/<id> && npm run lint:visuals` 通过
- [ ] `cd lectures/<id> && npm run check:frames` 通过
- [ ] 确认未修改 `intake/<id>/` 定稿文本，未提交任何 `.mp4` / `.mp3` / `.wav` / 密钥文件

## 本地渲染与 `<10 MB` 审片切片（供 Gemini 多模态审查）

- 本地整片/样片路径（不进 Git）：`local/renders/<id>/...`
- 审片切片索引路径（不进 Git）：`local/review-clips/<id>/review-index.json`
- 切片列表与时长概要：
  ```text
  （粘贴 pipeline/review_clips.py 输出的片段列表与字节数）
  ```

## 审片状态流转

提交 PR 后请确保已打上标签：`stage:in-review`、`owner:gemini`。
