# 像素港变更明细 · 第八批（2026-12-06）

> 本文件是 `docs/CHANGELOG.md` 第八批的独立留存副本。

## 1. 用户反馈、根因与改动

| # | 用户反馈 | 根因 | 改动 |
| --- | --- | --- | --- |
| 1 | 其他选手可直接使用刘看山 IP，应直接使用官方形象、更贴合 | 此前只用像素重绘，未下载赛事官方素材 | 从官网 OFFICIAL IP 下载三视图素材包；绿幕抠透明生成 `web/public/kanshan-official.png`；`Mascot` 新增 `official` 形态并用于启动页、首页、助手、教学与结果页 |
| 2 | 助手按钮文字换行 | 官方形象占位后宽度不足 | `.agent-fab` 最小宽度 156px、禁止换行 |
| 3 | 授权表述需准确 | 文档仍写未授权 | 更新 Mascot 授权文案、i18n 中英映射、Hero 徽标、`DATA-SOURCES.md` 第 9 节 |
| 4 | 下载官方 Skill 并按需调用 | 未安装官方 Skill/CLI | 安装 Skill v0.8.0 到用户技能目录、CLI 0.7.0 到用户目录，配置已有 Secret 并验证；CLI 搜索确认其他选手直接使用官方素材 |

## 2. 改动文件

- 新增：`web/public/kanshan-official.png`
- 修改：`Mascot.tsx`、`Hero.tsx`、`StartScreen.tsx`、`Onboarding.tsx`、`AgentWidget.tsx`、`App.tsx`、`pixel-harbour.css`、`i18n.tsx`、`en-questions.ts`、`docs/DATA-SOURCES.md`、`scripts/verify-visual.mjs`
- 外部安装：`~/.workbuddy/skills/zhihu/`（Skill v0.8.0）、`~/AppData/Local/ZhihuCLI/current/zhihu-cli.exe`（CLI 0.7.0）
- 原始素材：`_qa-artifacts-backup/kanshan/`、`_qa-artifacts-backup/zhihu-skill/`

## 3. 验证结果

- typecheck 通过；单测前端 63/63、后端 18/18。
- build 成功，`index-CeWSi2mq.js`。
- E2E 24/24，控制台异常 0。
- 视觉脚本 12 张截图；三语残留 0；无 ErrorBoundary。
- `start.png` / `hero.png` 人工抽查：官方形象显示正常。
- 知乎 CLI：`auth status --verify` valid；`me contents --limit 1` 成功；`search zhihu` 返回真实结果。

## 4. 已知边界

- 官方素材仅限黑客松赛事展示；商用需书面授权。
- 官方素材为静态姿态，动态像素形态继续保留。
- CLI 凭证存系统钥匙串；调用消耗开放平台额度；更新需用户同意。
- 本批构建尚未同步到线上，发布状态见交接报告。
