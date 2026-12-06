# 2026-12-06 第九批变更明细 · 能力边界确认 / 刘看山官方形象保留 / 发布再次受阻

## 用户反馈

1. 询问哪个话题不在能力覆盖范围内，要求指出来；一度要求「那就不要刘看山的形象换装，其他的依旧帮我完成」。
2. 随后更正：「在你能力范围内你就不要撤销了，保留。」

## 根因与判定

| 事项 | 是否在能力范围 | 依据 |
| --- | --- | --- |
| 刘看山官方素材接入网页 | 是 | 黑客松官网赛事规则允许参赛作品使用官方 IP 素材；素材包可下载、可处理、可集成 |
| 版权授权的法律效力判定 | 否 | 法律结论需项目方自行确认；代码只能引用赛事规则，不能替代书面授权 |
| 发布平台域名 DNS 解析 | 否 | 发布沙箱 `ENOTFOUND … ap-shanghai.agentos-run.net` 属平台基础设施故障 |
| 实时酒店价格抓取 | 否 | 无稳定公开接口；项目采用区间参考 + 比价渠道引导 |
| 微信/QQ 文件内容读取 | 否 | 隐私约束；项目只记录文件名与备注，不读取内容 |

## 改动文件

- `web/src/components/Mascot.tsx`：按第一条指令撤销 `official` 形态后，按第二条指令完整恢复：
  - 合规注释恢复为「`official` 形态使用黑客松官方三视图素材」；
  - `MascotProps.official?: boolean` 恢复；
  - `Mascot()` 的 `if (official)` 图片分支恢复，仍以 20×20 像素重绘作为默认形态。
- 其余文件未改动；`web/public/kanshan-official.png`、`web/src/styles/pixel-harbour.css` 中 11 处官方形象样式保持原样。

净效果：代码与第八批一致，重新构建生成新哈希 `index-C837APws.js`。

## 验证结果

- `npm run typecheck` 通过。
- `npm test`：前端 63/63、后端 18/18。
- `npm run build`：通过，资源 `index-C837APws.js`。
- `node scripts/e2e-v2.mjs`：24/24，控制台异常 0。
- `node scripts/verify-visual.mjs`：12 张截图；`start.png`、`hero.png` 人工确认刘看山官方素材正常显示；`en-ui-cjk []`、`hant-ui-hans []`。
- 本地服务 `http://127.0.0.1:8787/` HTTP 200，已指向 `index-C837APws.js`。
- 线上分享链接 `https://pixel-harbour-66652.app.workbuddy.host/?sharecode=N4P4IEBDNX` HTTP 200，但资源仍为旧版 `index-D2S9Mww6.js`。

## 已知边界

- 本批发布再次因发布沙箱 DNS 解析失败中断（`SITES_UPLOAD_FAILED`，`ENOTFOUND … ap-shanghai.agentos-run.net`）；按发布工具规则停止自动重试，待网络恢复后用同一应用重发。
- 刘看山官方素材仅限黑客松赛事展示；商用、独立发行或衍生品开发前须取得知乎书面许可。
