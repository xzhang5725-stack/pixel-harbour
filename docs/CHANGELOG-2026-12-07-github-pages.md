# 2026-12-07 变更明细 · GitHub 干净链接与计划书升级

## 用户反馈

要求三项改进：
1. Demo 链接更好看，不要出现平台字样与分享码乱码；
2. 把代码上传到用户 GitHub 账户，并给出可提交的仓库链接；
3. 产品说明计划书进一步完善，更贴合比赛要求、突出优势与趣味性，并适当提及可放置到知乎作为对港板块插件。

## 根因

- 平台分享链接域名固定包含平台字样，`sharecode` 为网关强制参数，发布工具无参数可改。
- GitHub 连接器缺少建仓与写文件权限（403 `Resource not accessible by integration`）。
- 原计划书缺少知乎生态定位与趣味性两个得分维度，且未包含代码仓库字段。

## 改动文件

**应用代码**
- `web/src/components/HotBar.tsx`：API 路径改用 `API_BASE + withShare`，支持跨域调用。
- `web/src/components/PhraseCards.tsx`：TTS 路径改用 `API_BASE + withShare`。
- `web/src/components/MapPanel.tsx`：`serviceHost` 加 `API_BASE` 前缀，跨域保留地图能力。

**构建与部署**
- 新增 `scripts/build-ghpages.mjs`：构建 `base=/pixel-harbour/` 的 GitHub Pages 版本，注入 `ph-sharecode` meta，产物复制到 `docs/`。
- 新增 `docs/index.html`、`docs/assets/*`、`docs/kanshan-official.png`：GitHub Pages 部署产物。
- GitHub 仓库：`https://github.com/xzhang5725-stack/pixel-harbour`（公开，243+ 文件，`.env` 已排除）。
- GitHub Pages：`https://xzhang5725-stack.github.io/pixel-harbour/`（source = main /docs）。

**测试脚本**
- `scripts/e2e-v2.mjs`：TTS 断言兼容跨域名场景（跨域时不要求暴露 `x-voice-locale` 头，支持解码失败时校验 MPEG 帧头与体积）。
- 新增 `scripts/diag-pages.mjs`：Pages 跨域诊断脚本。

**文档**
- `docs/HACKATHON-S3-SUBMISSION.md`：新增「与知乎生态的结合：对港内容板块的知识 Companion」「趣味性与参与感」两节；补充干净 Demo 链接、GitHub 仓库链接、问答预案两条；更新状态与检查清单。
- `docs/CHANGELOG.md`、`BUG-AUDIT.md`、`HANDOVER-REPORT.md`、`TEST-CASES.md`：同步追加本批记录。

## 验证结果

- typecheck 通过；单测前端 63 + 后端 24。
- E2E：主流程本地 24/24、GitHub Pages 24/24；batch10 8/8、batch11 18/18、batch12 22/22、batch13 9/9、batch14 13/13；控制台异常 0。
- GitHub Pages：HTTP 200，资源 JS/CSS 200，页面无平台字样；跨域 API health 200、TTS 返回 `audio/mpeg` 11KB。
- 仓库公开可访问：README 200；`.env` 404（未泄露）。
- 临时上传令牌已生成、使用并删除，无长期凭据留存。

## 已知边界

- GitHub Pages 版本依赖平台后端提供知乎搜索 / 直答 / TTS / 地图代理；平台后端间歇性 502 时，前端按既有降级路径运行，核心流程不受影响。
- 仓库为公开，配合「公开预览链接」存在原创性合规疑问，需按材料第 9 节邮件模板向官方确认。
- GitHub Pages 在中国内地访问速度受网络环境影响；平台链接作为备用。
