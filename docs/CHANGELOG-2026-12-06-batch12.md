# 像素港 PixelHarbour · 第十二批变更明细（2026-12-06）

## 用户反馈

提供 `像素港_第二轮严格体验报告_多视角版.html`（599×546 窄屏、长辈/中年/学生三视角），
要求据此进一步更新，并把本地最终版与分享链接都发可点击版本，完成后重新发布。

报告一句话结论：设计令牌、港口广播折叠、新手工具箱、英文正文、长者模式已落地；
但「必办清单不是待办玩法」「背景仍是纯色而非同色系像素点交错」是下一步最值得做的两件事。

## 根因与改动

### P0-1 独立必办清单模式（报告第八章）
- 根因：原「收进背包」是收集玩法，把事项移出列表、无完成日期，且把避坑条目混入「必办」。
- 新增 `web/src/lib/checklist.ts`：数据结构 `type: must|advice|pitfall|official` + `doneAt` + `officialUrl` + `deadline` + `source`，按目的生成 6/6/5 条必办项；`mustDoStats()` 为标题、进度、徽章的唯一数据源。
- 新增 `web/src/components/MustDoChecklist.tsx`：24×24 像素方框、点击/空格切换、整行删除线降透明度、保留原位、顶部分段进度、5 秒撤销、官方链接与来源徽标、建议/避坑/官方入口折叠区。
- 新增 `web/src/lib/checklistPrint.ts`：独立 A4 打印窗口，隐藏导航，保留方框与划线。
- `localStorage` 键 `pixelharbour:mustdo:v1` 持久化；清空数据同步归零。

### P0-2 分类错配（报告 P0）
- 根因：`CollectBoard.tsx` 把 `badge === '必读'` 的风险条目也判为必办。
- 改为只认 `kind === 'task' || badge === '必办'`；避坑内容不再进入背包「必办」。

### P0-3 结果页状态矛盾（报告 P0）
- 根因：标题硬编码「你已经走完这段旅程」，与 `WalkProgress` 的实际答题进度无关。
- 改为读取 `mustDoStats()`：全部完成显示「必办清单已全部完成」，否则显示「还差 N 件事」并给「去打勾」入口。

### P0-4 全局长辈 / 学生 / 专注模式（报告 P0）
- 根因：原「长者模式」只在助手内把回答改短，说明承诺的「字放大」未实现。
- 新增 `web/src/lib/mode.ts`：四档模式，`localStorage` 持久化，`body[data-mode]` 统一驱动。
- CSS：长辈模式正文 17px、行高 1.8、按钮 ≥44px、方框 32px；隐藏 XP/徽章/合成台/签到/小知识；学生/专注模式收敛信息密度。
- 助手长者模式与全局模式双向联动；新增「读给我听」复用普通话 TTS；回答区滚到最新。

### 视觉核心：同色系 4 阶抖动像素背景（报告第五章）
- 新增 `web/src/lib/dither.ts`：标准 4×4 Bayer 阈值矩阵，16 个 4px 方格映射到 4 个同色相色阶，生成 16×16 SVG data URI，CSS 以 16px 平铺，`image-rendering: pixelated`。
- 四套色阶：叶片绿（学习/完成）、夜紫（工作/夜晚）、海青（旅游/白天）、沙黄（黄昏），另含清晨与深夜。
- 新增 `web/src/components/DitherBackdrop.tsx`：双图层交叉淡入 240ms ease（不用 steps），切皮肤/时段只换色阶组。
- 防穿模：`z-index:-1` 背景层 + 半透明纸色洗层；正文容器实心纸面 `z-index:1`；装饰限制在卡片边缘安全框；减少动效偏好已支持。

### P1 窄屏与摘要（报告第四、七、九章）
- 顶栏设置类按钮收进「设置」抽屉；599×546 下顶栏从 228px(42%) 降到 92px(17%)；320×568 下 124px(22%)；阶段条 sticky。
- 未选目的时「下一步」按钮旁给出明确原因，版权长段改 `<details>` 折叠。
- 新增 `web/src/components/PlanSummary.tsx`：费用区间 / 周期 / 必须项数 3 个数字 + 「今天做什么」按钮；预算计算器联动院校与情景。
- 新增 `web/src/components/SiteSearch.tsx`：本地全站搜索「签注 / IANG / 租房 / 院校」直达对应板块。
- 港口广播改为本地「香港办事提醒」（证件/签注/IANG 等），香港相关知乎条目作为补充，不再出现无关新闻。
- 岛卡 hover 反馈、PRESS START 呼吸边框、CRT 默认关闭且不盖正文。

### i18n
- 新增约 50 条英文译文；`hant.ts` 补充批次 12 单字映射，简/繁/EN 三语残留 0。

## 改动文件

新增：`lib/checklist.ts`、`lib/checklistPrint.ts`、`lib/mode.ts`、`lib/dither.ts`、
`components/MustDoChecklist.tsx`、`components/DitherBackdrop.tsx`、`components/PlanSummary.tsx`、
`components/SiteSearch.tsx`、`scripts/e2e-batch12.mjs`。

修改：`App.tsx`、`components/CollectBoard.tsx`、`components/IslandMap.tsx`、`components/HotBar.tsx`、
`components/AgentWidget.tsx`、`lib/i18n.tsx`、`lib/hant.ts`、`styles/pixel-harbour.css`、
`scripts/e2e-batch11.mjs`（适配设置抽屉）、`scripts/verify-visual.mjs`（沿用批次11修复）。

## 验证结果

- `npm run typecheck` 通过；单测前端 63/63、后端 24/24 全通过。
- `npm run build` 成功，产物 `web/dist/assets/index-DbJ25gKg.js`。
- E2E：主流程 24/24、batch10 8/8、batch11 18/18、batch12 22/22；控制台异常 0。
- 三语：英文无中文残留、繁中无简体残留、简中无繁体残留。
- 视觉：verify-visual 14 张截图 + 窄屏 599×546 / 320×568 两张，背景抖动与防穿模确认。
- 窄屏顶栏：599×546 从 228px→92px（42%→17%），搜索/设置按钮可见。

## 已知边界

- 清单为本地待办数据，不做跨设备同步；打印依赖浏览器打印对话框。
- 费用区间与办理周期为公开资料整理，非承诺，以官方最新公告为准。
- 像素形象按用户要求保持刘看山官方素材，未改动。
- 时段切换的 240ms 过渡为透明度交叉淡入，非逐像素色相插值。
- 分享链接发布受平台上传节点 DNS 状态影响，若失败为平台基础设施问题，非代码缺陷。
