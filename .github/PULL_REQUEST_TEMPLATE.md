## 关联任务

- Closes #

## 变更概要

- 讲次 ID：
- 实现范围（Pilot 首幕 / 整片 / 审片返工）：
- 本次新增或修改的主要 Remotion 场景与组件：

## 本地门禁自检（提交前必填）

- [ ] `python3 pipeline/lecture.py check <id>` 通过
- [ ] `python3 pipeline/check_palette.py lectures/<id>` 通过（3B1B 色板严格合规）
- [ ] `python3 pipeline/check_guardrails.py lectures/<id>` 通过（无旧版硬切误判、无字幕尾空窗、原生渲染器限流合规）
- [ ] `python3 -m unittest discover -s pipeline/tests` 通过
- [ ] `cd lectures/<id> && npm run typecheck` 通过
- [ ] `cd lectures/<id> && npm run lint:visuals` 通过
- [ ] `cd lectures/<id> && npm run check:frames` 通过
- [ ] 确认未修改 `intake/<id>/` 定稿文本，未提交任何 `.mp4` / `.mp3` / `.wav` / 密钥文件

## 本地审片母片（宿主机独显渲染，供 Gemini 直接多模态审查）

- 宿主机渲染目标 / 母片路径（不进 Git，沙箱退出后由 `pipeline/render_host.py` 产出）：`local/renders/<id>/...`
- 规格（分辨率 / 帧率 / 总帧数 / 时长）：

## 审片状态流转

提交 PR 后请确保已打上标签：`stage:in-review`、`owner:gemini`。
