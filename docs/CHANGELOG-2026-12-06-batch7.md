# 像素港变更明细 · 第七批（2026-12-06）

> 本文件是 `docs/CHANGELOG.md` 第七批的独立留存副本。

## 1. 用户反馈、根因与改动

| # | 用户反馈 | 根因 | 改动 |
| --- | --- | --- | --- |
| 1 | 未选旅游时结果页出现空白「行程」 | 结果页步骤数组固定渲染 | `MemoView.tsx` / `App.tsx` 按目的动态生成步骤 |
| 2 | 首页「需求条件矩阵」「条件跳转问答」晦涩 | 暴露内部术语 | `Hero.tsx` / `MatrixView.tsx` / `QuestionCard.tsx` 口语化 |
| 3 | 「下一步」跳到页面底部 | 状态切换保留旧滚动位置 | `App.tsx` / `flowMachine.ts` 切换后回到顶部；保留分步导航 |
| 4 | 交通建议无针对性 | 文案与方式无关 | `TripPlan.tsx` 按交通方式给具体建议 |
| 5 | 助手分类与「游戏化」难懂 | 内部术语 | `AgentWidget.tsx` 改「关于像素港 / 其他问题」，答案问答式，面板放大，长者模式介绍 |
| 6 | 浮动按钮「拖我」不清 | 只提示拖拽 | 改为「像素港助手」 |
| 7 | 首次进入没有游玩介绍 | 无引导 | 新增 `Onboarding.tsx`：4~5 步弹窗 + 像素箭头模拟点击，仅首次展示 |
| 8 | 手机顶部内容过多 | 三语言按钮并排 | 单按钮下拉；时段选择并入教学；补返回入口 |
| 9 | 「选目的」「背包」「收」不懂；合成后无反馈 | 缺解释与反馈 | `MaterialUpload.tsx` / `MemoView.tsx`：隐私声明、标准命名、合成后跳「全部」并提示 |
| 10 | 词卡入口不清、已学隐藏复习、1000 词、任意词搜索朗读、≤50 字整段练习 | 原 500 条且无复习流 | 新增两批补充词，按粤拼去重共 1045 条；`PhraseCards.tsx` 全面改造 |
| 11 | 旅游板块缺住宿帮助 | 无住宿模块 | 新增 `accommodation.ts`：价格区间、比价渠道、手续费与旺季提醒，不编造实时价 |
| 12 | 助手需像 Agent，可简答并看知乎回答 | 原为搜索结果列表 | 「简要回答 / 查看知乎回答」双路径 |
| 13 | 三语切换后整页 ErrorBoundary | `MapPanel` effect 依赖 `L`，切换语言重建地图时 OSM 层仍持有旧 `mapReady=true`，对新地图 `addSource` 抛 `Style is not done loading.` | `LRef` + 初始化仅由 `attempt` 驱动 + 重建前重置状态 + `isStyleLoaded()` 守卫 |
| 14 | 视觉脚本把崩溃误判为三语通过 | 崩溃后控件消失，残留扫描得到空数组 | `verify-visual.mjs` 订阅运行时错误，语言切换后断言无 `.ph-error-boundary` |

## 2. 改动文件

- 新增：`web/src/components/Onboarding.tsx`、`web/src/data/accommodation.ts`、`web/src/data/cantoneseExtra.ts`、`web/src/data/cantoneseExtra2.ts`
- 修改：`web/src/components/{PhraseCards,AgentWidget,MaterialUpload,MemoView,Hero,MatrixView,QuestionCard,TripPlan,MapPanel}.tsx`、`web/src/App.tsx`、`web/src/machine/{flowMachine,questions}.ts`、`web/src/data/{cantonese500,en-questions}.ts`、`web/src/lib/i18n.tsx`、`web/src/styles/{pixel-harbour,pixel-daypart}.css`
- 脚本：`scripts/e2e-v2.mjs`、`scripts/verify-visual.mjs`；测试：`web/test/handover.test.ts`

## 3. 验证结果

- `npm run typecheck`：通过。
- `npm test`：前端 63/63，后端 18/18。
- `npm run build`：通过，`index-BJnwxsZK.js`。
- `node scripts/e2e-v2.mjs`：24/24，控制台异常 0。
- `node scripts/verify-visual.mjs`：10 张截图，`en-ui-cjk []`、`hant-ui-hans []`，无 ErrorBoundary；截图人工抽查通过。
- 词卡：1045 条唯一，重复 0。
- 发音：真实点击后 `.is-speaking=1`，朗读状态正常，无错误提示。
- 发布：连续两次上传因发布沙箱域名解析失败（`ENOTFOUND … agentos-run.net`）中断；现有链接当前 502，尚未切换到 `index-BJnwxsZK.js`。

## 4. 已知边界

- 住宿价格是区间参考，不是实时数据；以平台与酒店公布为准。
- 词卡已学记录、上传记录均存本机，清除浏览器数据后不可恢复。
- 上传材料只记录文件名与用途，不读取内容。
- 真人粤语 TTS 依赖在线服务，失败时降级系统粤语声线。
- 地图样式重载期间 OSM 叠加层跳过本轮绘制，load 后补齐。
