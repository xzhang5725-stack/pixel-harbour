# 2026-12-06 第十三批 · 趣味问答卡顿修复（batch13）

## 用户反馈

点击进入趣味问答以后页面卡顿，要求纠正。

## 根因

1. `.modal-backdrop` 使用 `repeating-conic-gradient` 配 `background-size: 8px 8px` 全屏平铺，浏览器每帧重绘代价高；实测弹窗打开后帧率由 61 fps 降至 52 fps。
2. 题库页一次性挂载 300 个 `<details>`，DOM 约 4500 节点，切换页签与滚动成本高。
3. 作答后 `onCorrect` 同步触发 App 级积分/徽章更新，导致整页 4000+ 节点重渲染，反馈被阻塞。
4. 作答统计 `stats / passed / recent` 各自读取一次 localStorage，同一动作重复解析历史。
5. 初版用 `body.is-quiz-open .app-shell *` 暂停动画，反而触发整树样式重算，打开耗时从 30ms 升到 65ms；已改为只针对具体高频动画节点。

## 改动

- `web/src/styles/pixel-harbour.css`：全屏遮罩改为静态双色 + 内描边 + `contain: layout paint`；弹窗期间隐藏 `.dither-backdrop / .anim-scene / .pixel-world`，只暂停具体动画节点，不用通配符选择器。
- `web/src/components/HkQuiz.tsx`：弹窗开关同步 `body.is-quiz-open`；题库按分类预分组，默认每类渲染 20 题，按需展开；历史读取一次进 state，三个派生数据共用一个快照；`onCorrect` 用 `startTransition` 降为低优先级；组件 `memo` 化。
- `web/src/App.tsx`：`quizCompleted` 用 `useMemo` 稳定引用，两处 `HkQuiz` 复用。
- `web/src/lib/i18n.tsx`：新增 `quiz.bankMore` 三语文案，`quiz.bankHint` 补充分批说明。
- 新增 `scripts/diag-quiz-perf.mjs`（帧率 / 长任务 / DOM 诊断）与 `scripts/e2e-batch13.mjs`（9 项回归）。

## 验证结果

- 性能：打开后帧率 52 → 58–59 fps；题库 DOM 300 项 → 120 项（按需展开至 240）；打开耗时约 30ms；长任务 0；答对路径约 53ms（含两帧等待）。
- typecheck 通过；单测前端 63 / 后端 24；E2E 主 24/24、batch10 8/8、batch11 18/18、batch12 22/22、batch13 9/9；控制台异常 0；三语残留 0。
- 构建：`index-B2Sp_P99.js` / `index-BLt8xZyL.css`。
- 发布：链接地址不变；因上传节点 DNS 故障重试后成功，且显式指定 `startCmd` 让沙箱重建前端产物；线上哈希与本地一致，分享链接上 batch13 回归 9/9 通过。

## 已知边界

- 帧率来自 headless Chrome（禁用 GPU），用于修复前后相对对比，不代表真实设备绝对值。
- 题库分批只改变渲染策略，不改变题目数量、分类与解锁规则。
- 线上发布已恢复；本批修复在分享链接上已验证生效。
