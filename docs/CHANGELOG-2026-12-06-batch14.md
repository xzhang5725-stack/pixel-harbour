# 2026-12-06 第十四批变更明细 · 移动端助手 / 问答入口 / 首页分页

## 用户反馈

1. 手机端助手展开后变成窄长竖条，内容被裁切、`页面变形`（截图 1，09:18）。
2. 结果页「全部」视图中词卡说明文字超出卡片边框，且「进入趣味问答」点不开（截图 2，09:23）。
3. 首页「下一步」按钮以下的说明、工具箱、小任务过长，要求另起一页（截图 3，21:20）。

## 根因

1. **助手定位双源竞争**：`AgentWidget` 用 `window.innerWidth/innerHeight` 计算弹窗内联宽高，悬浮按钮的 `left/top/right/bottom` 又被 React 序列化为 `inset` 简写；移动端媒体查询与内联样式相互覆盖，微信 X5 等内核对这两者处理与标准 Chromium 不一致，展开后易出现窄条/越界。
2. **问答弹窗被祖先容器约束**：弹窗节点渲染在内容面板内部；首页分页后该面板处于隐藏状态时弹窗即使打开也不可见。batch13 为性能加入的 `contain: layout paint` 在部分 WebView 中也会裁剪 `fixed` 弹层。移动端偶发吞掉 `click`，缺少备用触发。
3. **中文长句无断行约束**：词卡说明与按钮组未统一 `overflow-wrap` / `flex-wrap`，窄屏下末行贴近或越过卡片边框。
4. **首页信息密度过高**：选岛页在「下一步」之后继续堆叠吉祥物说明、提示、新手工具箱、积分面板、趣味问答、随机任务与地标，首屏被稀释。

## 改动

| 文件 | 改动 |
| --- | --- |
| `web/src/components/AgentWidget.tsx` | 新增 `isCompactViewport()`（visualViewport + matchMedia 双重判定）；窄屏不写内联定位，改由 `.is-mobile` 类接管；悬浮按钮同样移除内联 inset。 |
| `web/src/components/HkQuiz.tsx` | 弹窗改用 `createPortal` 挂到 `document.body`；入口新增 `openQuiz()`（350ms 去重、`pointerup` 备用触发、打开前滚到顶部）。 |
| `web/src/App.tsx` | 首页新增 `islandPage` 二级分页：`plan` 仅保留地图与下一步，`extras` 放说明/工具箱/问答/小任务；DOM 保留以便既有回归脚本可达。 |
| `web/src/lib/i18n.tsx` | 新增 `island.page1 / page2 / page2Hint` 三语文案。 |
| `web/src/styles/pixel-harbour.css` | 移除 `contain: layout paint`；新增窄屏助手全宽底部抽屉（76vh）、FAB 上移、正文断行与按钮换行、首页分页样式。 |
| `scripts/diag-mobile.mjs` | 新增：468 / 390 / 320 三种视口下测量助手、问答命中与横向溢出。 |
| `scripts/e2e-batch14.mjs` | 新增：13 项移动端专项回归，覆盖首页分页、问答弹窗、助手抽屉与结果页。 |

## 验证结果

- `npm run typecheck` 通过；单测前端 63 / 后端 24 全通过。
- E2E：主流程 24/24、batch10 8/8、batch11 18/18、batch12 22/22、batch13 9/9、batch14 13/13（390×844 与 320×568 各跑一次）。
- 移动端实测：助手面板宽度等于视口宽度（468/390/320）、贴底且高度 76vh、无内联坐标；问答弹窗在视口内可见；横向溢出 0 处；控制台异常 0。
- 构建：`index-DM8PLZrq.js` / `index-DbXaVDMf.css`。
- 发布：已用显式 `startCmd: npm run build && node server/dist/index.js` 重新发布，线上与本地哈希一致；分享链接 batch14 回归 13/13 通过。

## 已知边界

- 微信 X5 真机无法在本环境自动化，验证基于 Chromium 移动视口模拟（468/390/320）；已针对 X5 常见差异（inset 简写、fixed 祖先裁剪、click 吞事件）做防御性处理。
- 首页分页保留隐藏 DOM 以兼容既有测试，不减少首屏实际渲染负担（视觉与可点击区域已隔离）。
