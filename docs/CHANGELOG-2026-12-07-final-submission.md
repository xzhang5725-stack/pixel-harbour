# 变更明细：2026-12-07 最终提交字段与素材（FINAL-SUBMISSION）

## 用户反馈

用户提供六张提交表单截图，要求把内容按「项目名称 / 作品链接 / 其他链接 / 产品说明计划书 / 封面图 / 项目 ICON」整理为一份最终完整答案，并强调任务书/计划书部分必须契合主题、题目与比赛要求。

## 根因

已有材料包内容完整但分散，缺少与当前表单字段逐项对应的最终可复制文案；封面图与 ICON 尚未生成，无法直接上传。

## 改动文件

- 新增 `docs/FINAL-SUBMISSION-ANSWERS.md`：六个字段的最终答案、可直接粘贴的计划书正文、提交前自检。
- 新增 `docs/submission-assets/cover.png`：1920×1080 16:9 封面，约 201 KB。
- 新增 `docs/submission-assets/icon.png`：512×512 正方形 ICON，约 16 KB。
- 新增 `scripts/build_submission_assets.py`：用现有授权刘看山素材与像素风格生成封面/ICON 的可复现脚本。
- 更新 `docs/HACKATHON-S3-SUBMISSION.md`：增加最终答案文件入口（随附）。
- 同步更新 `docs/CHANGELOG.md`、`docs/BUG-AUDIT.md`、`docs/HANDOVER-REPORT.md`、`docs/TEST-CASES.md`。

## 计划书契合点

- 明确赛道 01「AI × 知识与探索」，作品题目「像素港：来港知识探险」；
- 按官方表单提示覆盖「创作思路 / 技术方案 / 适配知乎社区的场景价值」；
- 将刘看山 IP 与粤港澳像素场景定位为交互载体，不抢夺知识主线；
- 将插件形态表述为「知乎对港内容板块的知识 Companion」——搜索/直答负责获取，像素港负责转述、分层与执行编排；
- 趣味性明确为提升完成率的设计手段，并声明不改变信息来源与可信分层。

## 验证结果

- 项目名称：10 字，低于 20 字上限，无表情符号；
- 作品链接：`https://xzhang5725-stack.github.io/pixel-harbour/` HTTP 200；
- GitHub 链接：`https://github.com/xzhang5725-stack/pixel-harbour` HTTP 200；
- 封面：1920×1080、PNG、201.0 KB，低于 5 MB；
- ICON：512×512、PNG、16.1 KB，低于 5 MB；
- 两张图经视觉复查：文字清晰无重叠、无乱码、无平台字样。

## 已知边界

- 队伍名称与成员信息未提供，表单若有该栏需用户自行填写；
- 「预览链接是否属于已公开发布」仍需官方确认，模板见 `docs/HACKATHON-S3-SUBMISSION.md` 第 9 节；
- 本批仅新增提交材料与素材，未改动线上 Demo 功能，无需重新发布。
