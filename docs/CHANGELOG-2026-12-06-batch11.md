# 2026-12-06 第十一批变更明细 · 体验反馈报告驱动的 P0/P1/P2 修复与新内容

## 用户反馈

用户提供 `像素港_用户体验反馈报告.html`（挑刺式体验报告），要求认真读取并据此进一步更新完善。报告核心结论：内容量扎实、风险提示到位，但 P0 级问题（答案错配、首次流程跳阶段、看条件按钮不跳转）毁信任；P1 级（完成度矛盾、跳过无反馈、侧边栏关不掉、切题不滚动、XP 不稳、引导与界面不符、英文只翻译顶栏）影响使用；另有 P2 细节与视觉语言不统一、以及九项新增内容建议。

## 根因与改动

### P0-1 答案按题序错配（严重）

- 根因：`WalkProgress` 用 `reached: i < answered` 按数组下标标记完成节点。分支变化导致题目序列重排后，前 N 题被误标为已完成，而真正答过的题却显示未开始。答案本身已按 questionId 存储，只有进度展示层错配。
- 改动：
  - `web/src/components/WalkProgress.tsx`：新增 `answeredIds` 属性，完成态改为 `answeredSet.has(nodeId)` 判定；未提供时退回旧逻辑。
  - `web/src/App.tsx` / `web/src/components/Sidebar.tsx`：所有调用点传入按 questionId 过滤的 `answeredIds`。

### P0-2 首次流程跳过选岛与看条件（严重）

- 根因：状态机 `RESTORE` 事件无条件 `target: '.questions'`（只要 branches 非空）；草稿也未记录阶段，刷新后一律落在填情况。
- 改动：
  - `web/src/machine/flowMachine.ts`：`RESTORE` 负载新增 `phase`，按 `island / matrix / result / questions` 分流到对应状态。
  - `web/src/lib/storage.ts`：`DraftSnapshot` 新增 `phase`。
  - `web/src/App.tsx`：草稿保存阶段；恢复时读取；新增 `restoreReady` 门控，避免自动保存先于恢复覆盖草稿。

### P0-3 「看完了，开始」不跳转（严重）

- 根因：`ReadyPrompt` 的确认按钮只设 `setReadyStage(null)`，不触发状态迁移。
- 改动：`web/src/App.tsx`：matrix 阶段确认时 `send({ type: 'CONFIRM_BRANCHES' })` 并滚到顶；result 阶段滚到背包。

### P1 流程与进度

- 完成度矛盾：末题作答即计入（WalkProgress 按 id 后自然修复）；`generateResult` 增加未答题校验，弹确认框列题目名，可选「回去补答 / 仍要生成」。
- 跳过空题：非必填空题点下一步时 toast 提示「已跳过…可返回补填」。
- 侧边栏：`Sidebar` 面板头新增明显「✕ 关闭」按钮（原仅靠 Esc 与遮罩）。
- 切题滚动：`App.tsx` 切题后聚焦题目标题（`tabIndex=-1`）再 `scrollIntoView`；CSS 加 `scroll-margin-top: 104px` 避开 sticky 顶栏。
- XP 不稳：根因是清空只调 `clearAll()`，未重置 quest/gameplay/walkHistory，且弹窗承诺「清空偏好」却留下 XP。改动：清空时同步 `EMPTY_QUEST` / `EMPTY_GAMEPLAY` / `{}` 步行记录。另修复 `loadDraft()` 只认 IndexedDB 导致陈旧库覆盖新镜像的问题——改为按 `updatedAt` 取较新者。
- 引导与界面：Onboarding 五档时段、结果页五标签改为与实现一致（简繁英三处）。
- 英文模式：补 `common.backToTop` 键；`tx()` 保留逐词替换后英文兜底，但在 `EN_PHRASES` 中补齐所有新文案，消除重复占位句；顶栏 4 处硬编码中文 `title` 改为 `L()`。

### P2 细节

- 趣味问答：打开时锁定背景滚动并置顶，消除「面板在页面很下方、滚动后才出现」。
- 知乎热榜：`HotBar` 改为可折叠「港口广播」，默认折叠且记忆偏好；域名语义色化，明确标注「非本站内容」。
- 官方链接：港大「入学申请主页」与主链接重复→改「本科招生」；中大「研究生课程」原指向英文首页→改 `gs.cuhk.edu.hk`。
- 找学校：快捷筛选「博士」与学历层次重复→替换为「工程」。
- 随机词卡：改为直接滚到并高亮抽中卡片（`data-phrase-id` + `.is-highlight`）。
- 背包说明：新增「点一次只收一件，必办合成时自动计入不重复」提示。
- 成就改名：「落脚徽章 / SETTLED」→「启航徽章 / SET SAIL」（对求职者更中性）；三语词典同步。

### 视觉语言统一

- 令牌归一过渡层：`--px-*` 别名映射到 `--v3-*` 真源，避免主题切换颜色漂移。
- 时段切换可见：顶栏底色按五档变化（此前只换背景）。
- 按钮四态（默认/hover/pressed/disabled）、`focus-visible` 黄色虚线框、CRT 只作用装饰层不盖正文、正文 14px/1.7 下限、960/640 断点、页脚给助手留 96px、`prefers-reduced-motion` 全部补齐。
- 中文像素字体：确认已自托管 ArkPixel / Zpix woff2（报告所见为字体加载前的回退栈，实际已接入 `--v3-f`）。

### 新增内容（报告第五节）

- 新增 `web/src/data/newcomerKit.ts`：香港 101（7 卡）、术语词典（6 条，含 IANG/高才通/优才/一般就业政策/八达通/过关）、费用时间总表（9 行）、情景对比（3 套），每条带「官方 / 本站整理」来源标识。
- 新增 `web/src/components/NewcomerKit.tsx`：`web/src/App.tsx` 挂到选岛页，四页签、术语展开、费用表按目的筛选 + 导出带 BOM 的 CSV。
- 页脚新增「本次更新 · 2026-12-06」折叠区，列出六条变更摘要。

## 改动文件

- 新增：`web/src/data/newcomerKit.ts`、`web/src/components/NewcomerKit.tsx`、`scripts/e2e-batch11.mjs`
- 修改：`web/src/App.tsx`、`web/src/machine/flowMachine.ts`、`web/src/lib/storage.ts`、`web/src/lib/i18n.tsx`、`web/src/components/WalkProgress.tsx`、`web/src/components/Sidebar.tsx`、`web/src/components/ReadyPrompt.tsx`（文案未改）、`web/src/components/HotBar.tsx`、`web/src/components/HkQuiz.tsx`、`web/src/components/PhraseCards.tsx`、`web/src/components/CollectBoard.tsx`、`web/src/components/StudyFinder.tsx`、`web/src/components/Onboarding.tsx`、`web/src/components/BackToTop.tsx`、`web/src/data/universities.ts`、`web/src/data/en-questions.ts`、`web/src/lib/quest.ts`、`web/src/styles/pixel-harbour.css`、`scripts/verify-visual.mjs`
- 文档：`docs/CHANGELOG.md`、本文件、`docs/BUG-AUDIT.md`、`docs/HANDOVER-REPORT.md`、`docs/TEST-CASES.md`

## 验证结果

| 项目 | 结果 |
| --- | --- |
| `npm run typecheck` | 前后端通过 |
| `npm test` | 前端 63/63，后端 24/24 |
| `npm run build` | 成功，`index-BRhwPBbu.js` |
| `node scripts/e2e-v2.mjs` | 24/24，控制台异常 0 |
| `node scripts/e2e-batch10.mjs` | 8/8，控制台异常 0 |
| `node scripts/e2e-batch11.mjs` | 18/18，控制台异常 0 |
| `node scripts/verify-visual.mjs` | 14 张截图，英文/繁中残留扫描 0 |
| `/api/health` | zhihuAuthorized=true，粤语/普通话 TTS、retell 就绪 |

## 已知边界

- 令牌归一为过渡层（`--px-*` 别名到 `--v3-*`），未重写全部组件样式；旧组件仍引用别名，行为一致但源码未全部收敛。
- 吉祥物官方 3D 素材与像素重绘并存（用户明确要求保留官方形象），未做报告建议的「全站统一像素精灵」。
- 香港 101 / 费用总表 / 情景对比为区间参考与决策参考，非个性化承诺；费用与周期以官方最新公告为准。
- 全站搜索、通关证书 PNG、打字机 NPC、1-bit 像素图标替换未在本批实现，留待后续。
