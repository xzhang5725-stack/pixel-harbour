# 像素港变更明细（CHANGELOG）

> 约定：此后每一次交付都必须在本文件追加一节，并单独保留一份 `docs/CHANGELOG-<批次>.md`。
> 每节须包含：用户反馈、根因、改动文件、验证结果、已知边界。

## 2026-12-06 · 第十批（背景皮肤差异化 / 小标豆腐块修复 / 粤语转普通话）

### 1. 用户反馈与对应改动

| # | 用户反馈 | 根因 | 改动 |
| --- | --- | --- | --- |
| 1 | 背景皮肤差异化太小 | 原 5 套皮肤仅换两层渐变，且只作用于两个容器；面板纸面/文字/装饰完全不变，切换几乎无感 | `quest.ts` 为每套皮肤增加 paper/ink/accent/pattern/decor 五个维度；`App.tsx` 注入 `data-skin`、`data-skin-dark` 与 5 个 CSS 变量；screen 容器加装饰标记；`pixel-harbour.css` 让皮肤覆盖主色板并铺纹理；皮肤面板预览加入装饰与纹理。深色皮肤保持浅色纸面，避免深底深字不可读 |
| 2 | 截图中小标样式还是没改（红色空心方框） | 两处根因：① `CollectBoard` 的 `task` 分类没有图标，回退成 `ICON.doc` 空心方框；② `App.tsx` 风险卡 emoji（🪪🎓💰🔍）被像素字体接管，缺少字形渲染成豆腐块 | ① `CollectBoard` 为 `task` 增加专属 `task/taskDone` 清单图标与琥珀色，新增 `colorOf/iconOf` 统一取色取图标；② `.risk-card__icon` 及所有 `[class*='__icon']` 显式回退到 `Segoe UI Emoji / Apple Color Emoji / Noto Color Emoji` |
| 3 | 听取别人的粤语转成普通话的版本还没有更新 | 新手教学第 5 步承诺「听别人的粤语/英语回答转述成普通话」，但从未实现 | 新增后端 `/api/retell`（本地确定性词典映射，100% 可控、不回答问题、不消耗模型额度）；`cantoneseTts` 新增 `zh-CN` 普通话声线与 `synthesizeMandarin`，TTS 路由支持 `locale=zh-CN`；前端 `api.ts` 加 `retell()`/`mandarinTtsUrl()`；`PhraseCards` 加转述区，支持输入→转普通话→真人普通话朗读→失败回退浏览器中文声线；三语文案齐全 |

### 2. 改动文件

- `web/src/lib/quest.ts`、`web/src/App.tsx`、`web/src/components/SkinPanel.tsx`：皮肤差异化。
- `web/src/components/CollectBoard.tsx`：小标图标与配色。
- `web/src/components/PhraseCards.tsx`、`web/src/lib/api.ts`、`web/src/lib/i18n.tsx`：转述前端。
- `server/src/routes/retell.ts`（新增）、`server/src/routes/tts.ts`、`server/src/lib/cantoneseTts.ts`、`server/src/index.ts`：转述后端与普通话 TTS。
- `server/test/retell.test.ts`（新增）、`scripts/e2e-batch10.mjs`（新增）、`scripts/verify-visual.mjs`：测试。
- `web/src/styles/pixel-harbour.css`：皮肤样式、emoji 回退、转述区样式。

### 3. 验证结果

- typecheck 通过；单测后端 24/24（新增 6 项转述）、前端 63/63。
- build 成功，资源 `index-C7M4_iyv.js` / `index-CZnPlv6k.css`。
- E2E 24/24、控制台异常 0；新功能验收 8/8。
- 视觉脚本新增 `risk-cards.png`、`skin-night.png`；三语残留 0；深色皮肤人工确认可读。
- 实测：`我而家要去中环，你系边度？` → `我现在要去中环，你在哪里？`；普通话 TTS 返回可解码 mp3（12096 bytes）。

### 4. 已知边界

- 转述采用本地词典映射，覆盖高频粤语口语与常见英文短语；未识别的表达原样返回并提示，不编造译文。
- 普通话 TTS 依赖在线神经语音服务；不可用时回退浏览器 `zh-CN` 声线（较机械）。
- 深色皮肤仅改变页面背景与面板纸面，为保证可读性不反转全局文字色。

---

## 2026-12-06 · 第九批（能力边界确认 / 刘看山官方形象保留 / 发布再次受阻）

### 1. 用户反馈与对应改动

| # | 用户反馈 | 根因 | 改动 |
| --- | --- | --- | --- |
| 1 | 询问哪个话题不在能力覆盖范围内，并一度要求不要刘看山形象换装，随后要求「能力范围内就保留」 | 版权法律效力判定、平台 DNS 故障、实时房价、微信/QQ 文件内容读取确实超出项目侧能力；但刘看山官方素材接入属于赛事规则内的实现工作，在能力范围内 | 先按第一条指令撤销，后按第二条指令完整恢复：`Mascot.tsx` 的 `official` 形态分支、`MascotProps.official`、合规注释全部还原；SVG 像素重绘仍保留用于 22 种动态形态 |

净效果：代码与第八批一致，仅重新构建生成新哈希 `index-C837APws.js`。

### 2. 改动文件

- `web/src/components/Mascot.tsx`：撤销后完整恢复 `official` 分支与相关注释。
- 其余文件未改动；`web/public/kanshan-official.png` 与 `pixel-harbour.css` 中 11 处官方形象样式保持原样。

### 3. 验证结果

- `npm run typecheck` 通过；`npm test` 前端 63/63、后端 18/18。
- `npm run build` 通过，资源 `index-C837APws.js`。
- `node scripts/e2e-v2.mjs` 24/24，控制台异常 0。
- `node scripts/verify-visual.mjs` 12 张截图；`start.png`、`hero.png` 人工确认刘看山官方素材正常显示；`en-ui-cjk []`、`hant-ui-hans []`。
- 本地服务 `http://127.0.0.1:8787/` 返回 200，已指向 `index-C837APws.js`。

### 4. 已知边界

- 线上发布仍被发布沙箱域名解析失败阻断（`ENOTFOUND … ap-shanghai.agentos-run.net`），本批再次上传失败；线上仍为旧版 `（线上实例当前 502）`，需待平台网络恢复后重发。
- 版权授权的法律效力需由项目方自行确认，代码只能引用赛事规则。

---

## 2026-12-06 · 第八批（刘看山官方素材接入 / 知乎官方 Skill 与 CLI）

### 1. 用户反馈与对应改动

| # | 用户反馈 | 根因 | 改动 |
| --- | --- | --- | --- |
| 1 | 其他选手可直接使用刘看山 IP，应直接使用官方形象、尽可能贴合 | 此前按保守合规策略只用 20×20 像素重绘，未下载赛事官方素材包 | 从黑客松官网「技术支持 → OFFICIAL IP → 三视图素材」下载官方素材包；绿幕版抠透明后生成 `web/public/kanshan-official.png`；`Mascot` 新增 `official` 形态并在启动页/首页/助手/新手教学/结果页 NPC 条直接使用 |
| 2 | 助手按钮文字换行 | 官方形象占位后按钮宽度不足 | `.agent-fab` 最小宽度 156px 且禁止换行 |
| 3 | 形象来源与授权表述需要准确 | 文档仍写「未取得授权/不引用图片文件」 | 更新 `Mascot.tsx` 授权文案、`i18n.tsx` 中英映射、`en-questions.ts` TSV、`Hero.tsx` 徽标、`docs/DATA-SOURCES.md` 第 9 节 |
| 4 | 下载官方 Skill 并按需要调用 | 项目只用后端直连接口，未安装官方 Skill/CLI | 官方 Skill v0.8.0 安装到 `~/.workbuddy/skills/zhihu`；安装 CLI 0.7.0 至用户目录并配置已有 Access Secret；验证凭证有效并完成最小业务请求；用 CLI `search zhihu` 检索相关实践，确认其他参赛作品直接使用官方素材 |

### 2. 改动文件

- 新增：`web/public/kanshan-official.png`（官方素材包绿幕版抠透明，526×768）
- 修改：`web/src/components/Mascot.tsx`、`web/src/components/{Hero,StartScreen,Onboarding,AgentWidget,App}.tsx`、`web/src/styles/pixel-harbour.css`、`web/src/lib/i18n.tsx`、`web/src/data/en-questions.ts`、`docs/DATA-SOURCES.md`、`scripts/verify-visual.mjs`（补 `start.png` / `hero.png`）
- 外部安装（不在项目目录）：`C:/Users/ASUS/.workbuddy/skills/zhihu/`（官方 Skill v0.8.0）、`C:/Users/ASUS/AppData/Local/ZhihuCLI/current/zhihu-cli.exe`（CLI 0.7.0，凭证存系统钥匙串）
- 原始素材留存：`_qa-artifacts-backup/kanshan/kanshan-three-views.zip`、`_qa-artifacts-backup/zhihu-skill/zhihu-cli-skill.zip`

### 3. 验证结果

| 项目 | 结果 |
| --- | --- |
| `npm run typecheck` | 前后端通过 |
| `npm test` | 前端 63/63，后端 18/18 |
| `npm run build` | 成功，前端资源 `index-C7M4_iyv.js` |
| `node scripts/e2e-v2.mjs` | **24/24**，控制台异常 0 |
| `node scripts/verify-visual.mjs` | 12 张截图；`en-ui-cjk []`、`hant-ui-hans []`；无 ErrorBoundary |
| 截图人工抽查 | `start.png` / `hero.png` 中刘看山官方形象位置与大小正常，不遮挡文字 |
| 官方 CLI | `auth status --verify` 返回 `verification: valid`；`me contents --limit 1` 成功；`search zhihu` 返回真实条目 |
| 线上分享链接 | `https://pixel-harbour-66652.app.workbuddy.host/?sharecode=N4P4IEBDNX` |
| 线上资源 | **发布未完成**：本批再次因 `ENOTFOUND … agentos-run.net` 上传失败，链接当前 HTTP 502，未切换到 `index-C7M4_iyv.js` |

### 4. 已知边界

- 刘看山官方素材仅按黑客松赛事规则用于本作品展示，不代表知乎官方立场；商标与形象版权归知乎所有。商用、独立发行或衍生品开发前须另行取得书面授权。
- 官方素材为固定姿态图片；22 种动态像素形态仍保留在任务/场景动画中，两者并存。
- 官方 CLI 凭证保存在系统钥匙串；Skill 与 CLI 更新需用户同意后执行；CLI 调用会消耗对应开放平台额度。
- 上一批发布因发布沙箱域名解析失败未完成；本批构建尚未同步到线上（详见交接报告第 21、22 节）。

---

## 2026-12-06 · 第七批（14 张截图体验改造 / 新手教学 / 词卡与助手升级 / 地图崩溃修复）

### 1. 用户反馈与对应改动

| # | 用户反馈 | 根因 | 改动 |
| --- | --- | --- | --- |
| 1 | 未选旅游时结果页出现空白「行程」 | 结果页步骤数组固定渲染，未按已选目的过滤 | `MemoView.tsx` / `App.tsx` 按目的动态生成步骤，未选旅游不出现行程 tab |
| 2 | 「需求条件矩阵」「条件跳转问答」太晦涩 | 直接暴露内部术语 | `Hero.tsx` / `MatrixView.tsx` / `QuestionCard.tsx` 改为一眼能懂的大白话 |
| 3 | 点「下一步」跳到页面底部，页面过长 | 状态切换沿用旧滚动位置；缺少页内跳转 | `App.tsx` / `flowMachine.ts` 切步骤、切题、进结果页后 `scrollTo(0)`；结果页保留分步导航 |
| 4 | 选交通工具后没有针对性建议 | 建议文案与交通方式无关 | `TripPlan.tsx` 按港铁/巴士/渡轮/的士/步行分别给具体建议 |
| 5 | 助手「项目知识库 / 游戏化」看不懂 | 分类命名沿用内部术语 | `AgentWidget.tsx` 改为「关于像素港 / 其他问题」，其他问题给选项，长者模式加介绍，答案一律问答式展示，面板放大 |
| 6 | 浮动按钮叫「拖我」不清楚 | 按钮文案只提示拖拽 | 改为「像素港助手」 |
| 7 | 首次进入缺少游玩介绍 | 无引导流程 | 新增 `Onboarding.tsx`：4~5 步弹窗 + 像素箭头模拟点击，讲解界面、按钮、用途，含时段选择；仅首次展示 |
| 8 | 手机顶部内容过多、语言切换不便 | 三种语言按钮并排占空间 | `App.tsx` / `i18n.tsx` 改为单按钮下拉；补返回入口；时段选择并入教学 |
| 9 | 「选目的」「背包」「收」不懂；合成后无反馈 | 术语未解释、缺结果反馈 | `MaterialUpload.tsx` / `MemoView.tsx`：背包说明隐私与用途，合成后跳到「全部」并提示；支持拖拽/复制上传与标准命名参考，明确不读取上传内容 |
| 10 | 词卡入口不清、已学要隐藏可复习、扩到 1000 词、任意词搜索与朗读、整段练习 | 原词库 500 条、无已学流、搜索只匹配词表 | 新增 `cantoneseExtra.ts` / `cantoneseExtra2.ts`，按粤拼去重后共 **1045 条唯一词**；`PhraseCards.tsx` 支持已学自动隐藏、已学词库复习、任意词/名字搜索朗读、≤50 字整段练习；入口标注清楚 |
| 11 | 旅游板块缺住宿帮助 | 无住宿模块 | 新增 `data/accommodation.ts` 并在行程中展示：价格区间参考、比价渠道、手续费与旺季提醒；不编造实时房价 |
| 12 | 助手要像 Agent，能简答并看知乎真实回答 | 原为搜索结果列表 | `AgentWidget.tsx` 改为「简要回答 / 查看知乎回答」双路径，复用官方知乎接口 |
| 13 | 三语切换后整页变成 ErrorBoundary | `MapPanel` 初始化 effect 依赖 `L`；语言切换触发地图重建，但 OSM 叠加 effect 仍持有旧 `mapReady=true`，对新地图 `addSource` 抛 `Style is not done loading.` | `MapPanel.tsx` 用 `LRef` 读取最新文案、初始化只由 `attempt` 驱动、重建前重置 `mapReady/status`、叠加层加 `isStyleLoaded()` 守卫 |
| 14 | 视觉脚本出现「错误页也被判定三语通过」 | 脚本只看控件文案，崩溃后控件消失即空数组 | `verify-visual.mjs` 订阅运行时异常/控制台错误，并在语言切换后断言不存在 `.ph-error-boundary`，存在即抛错 |

### 2. 改动文件

- 新增：`web/src/components/Onboarding.tsx`、`web/src/data/accommodation.ts`、`web/src/data/cantoneseExtra.ts`、`web/src/data/cantoneseExtra2.ts`
- 重写/修改：`web/src/components/PhraseCards.tsx`、`web/src/components/AgentWidget.tsx`、`web/src/components/MaterialUpload.tsx`、`web/src/components/MemoView.tsx`、`web/src/components/Hero.tsx`、`web/src/components/MatrixView.tsx`、`web/src/components/QuestionCard.tsx`、`web/src/components/TripPlan.tsx`、`web/src/components/MapPanel.tsx`、`web/src/App.tsx`、`web/src/machine/flowMachine.ts`、`web/src/machine/questions.ts`、`web/src/data/cantonese500.ts`、`web/src/data/en-questions.ts`、`web/src/lib/i18n.tsx`、`web/src/styles/pixel-harbour.css`、`web/src/styles/pixel-daypart.css`
- 测试/脚本：`web/test/handover.test.ts`、`scripts/e2e-v2.mjs`（新增 `setLang()` / `dismissOnboarding()`）、`scripts/verify-visual.mjs`（运行时错误断言）
- 文档：`docs/CHANGELOG.md`、`docs/CHANGELOG-2026-12-06-batch7.md`、`docs/BUG-AUDIT.md` 第九节、`docs/HANDOVER-REPORT.md` 第 21 节、`docs/TEST-CASES.md` 第七批验收脚本

### 3. 验证结果

| 项目 | 结果 |
| --- | --- |
| `npm run typecheck` | 前后端通过 |
| `npm test` | 前端 63/63，后端 18/18 |
| `npm run build` | 成功，前端资源 `index-BJnwxsZK.js` |
| `node scripts/e2e-v2.mjs` | **24/24**，控制台异常 0 |
| `node scripts/verify-visual.mjs` | 10 张截图；`en-ui-cjk []`、`hant-ui-hans []`；无 ErrorBoundary |
| 词卡唯一性 | 1045 条，重复 0 |
| 发音实测 | 男声切换生效；真实点击后 `.is-speaking=1`、按钮显示「正在朗读…」、无错误提示 |
| 截图人工抽查 | `phrases-en.png` / `phrases-hant.png` / `study-finder.png` 均为正常界面 |
| 线上分享链接 | `https://pixel-harbour-66652.app.workbuddy.host/?sharecode=N4P4IEBDNX` |
| 线上资源 | **发布未完成**：连续两次上传均因 `ENOTFOUND`（发布沙箱域名解析失败）中断；现有线上链接当前返回 502，尚未切换到 `index-BJnwxsZK.js` |

### 4. 已知边界

- 线上发布受发布沙箱域名解析故障（`ENOTFOUND … agentos-run.net`）阻断，本地最终版已构建并通过全部回归；需在发布服务恢复后重新发布，线上链接才能从 502 恢复并切换到 `index-BJnwxsZK.js`。
- 住宿价格为区间参考与比价渠道引导，不是实时房价；手续费、旺季与汇率以平台和酒店公布为准。
- 词卡 1045 条为学习材料，粤拼与释义为参考；已学记录保存在本机，清除浏览器数据后需重新学习。
- 上传材料仅在浏览器内记录文件名与用途，不读取、不上传文件内容；记录存本机。
- 真人粤语 TTS 依赖微软 Edge 在线服务，网络不可用时降级系统粤语声线。
- 官方地图使用香港地政总署底图，不依赖 `TMAP_KEY`；样式重载期间 OSM 叠加层会跳过本轮绘制，待 load 后补齐。

---
## 2026-12-06 · 第六批（部署端口修复与最终版发布）

### 1. 用户反馈与对应改动

| # | 用户反馈 | 根因 | 改动 |
| --- | --- | --- | --- |
| 1 | 手机端和电脑端都要看到今天修复后的最终版 | 此前线上链接指向旧构建（资源哈希 `index-9Nb-PjEC.js`），本地最新构建为 `（线上实例当前 502）` | 修复部署启动配置并重新发布成功，线上已切换为 `（线上实例当前 502）` |
| 2 | 发布时服务不在指定端口响应 | 部署沙箱**不注入** `PORT`，但固定从 3000 探测；项目 `.env` 原固定 `PORT=8787`，且没有云端默认端口 | 配置层读取 `.env` 前固化 `PORT`；识别 `X_IDE_IS_CLOUDSTUDIO` / `CUBE_CONTAINER_ID_SANDBOX` / `E2B_SANDBOX` 云端标识，无 PORT 时默认 3000，本地仍默认 8787；`.env` 移除固定端口 |
| 3 | 对应密钥要加进去 | 知乎密钥已在项目根 `.env`；腾讯地图 key 为空 | 保留并确认 `.env` 随部署包上传；线上 health 显示 `zhihuAuthorized=true`；官方地图使用香港地政总署底图，不依赖 TMAP_KEY |
| 4 | 上传阶段多次超时 | 上传包含约 12MB 调试截图 | 将 `docs/e2e` 大图与 `scripts/_shots` 移至工作区备份目录，上传包由 22MB 降至 9.7MB |

### 2. 改动文件

- 修改：`server/src/config.ts`（平台端口优先、云端默认 3000、本地默认 8787）
- 修改：`server/src/index.ts`（启动时输出实际端口与环境标识，便于发布诊断）
- 修改：`.env`（移除固定 `PORT=8787`，保留知乎/账号等密钥）
- 修改：`.env.example`（端口改为注释说明）
- 迁移：`docs/e2e/*.png`、`scripts/_shots/*.png` → `D:/WorkBuddyData/2026-12-05-17-27-09/_qa-artifacts-backup/2026-12-06/`
- 文档：`docs/CHANGELOG.md`、`docs/CHANGELOG-2026-12-06-deploy.md`、`docs/BUG-AUDIT.md`、`docs/HANDOVER-REPORT.md`、`docs/TEST-CASES.md`

### 3. 验证结果

| 项目 | 结果 |
| --- | --- |
| `PORT=3001` | `port=3001` |
| `X_IDE_IS_CLOUDSTUDIO=1` 无 PORT | `port=3000` |
| 本地无注入 | `port=8787` |
| `npm run typecheck` | 前后端通过 |
| `npm test` | 前端 63/63，后端 18/18 |
| `npm run build` | 成功，前端资源 `（线上实例当前 502）` |
| `node scripts/e2e-v2.mjs` | **24/24**，控制台异常 0 |
| `node scripts/verify-visual.mjs` | 10 张截图，三语残留 0 |
| 线上分享链接 | `https://pixel-harbour-66652.app.workbuddy.host/?sharecode=N4P4IEBDNX`，`verified=true` |
| 线上资源哈希 | `（线上实例当前 502）`，与本地最终版一致 |
| 线上 `/api/health` | `zhihuAuthorized=true`，`cantoneseTts.enabled=true`，`mapDataLayer=true` |
| 线上粤语 TTS | `HTTP 200`，`audio/mpeg`，11232 bytes |

### 4. 已知边界

- `.env` 中 `TMAP_KEY` 为空；腾讯底图模块仍停用，但香港地政总署官方地图与 OSM 叠加层不依赖该 key。
- 云端沙箱设置 `X_IDE_IS_CLOUDSTUDIO` 等标识但不注入 `PORT`；端口回退逻辑据此选择 3000。若平台未来改为注入 `PORT`，注入值优先。
- 大体积调试截图已移出部署目录，保留在工作区备份目录；运行时与 E2E 不依赖这些历史截图。

---

## 2026-12-05 · 第五批（用户实测反馈：真人粤语人声 / 全链路自测修复）

### 1. 用户反馈与对应改动

| # | 用户反馈 | 根因 | 改动 |
| --- | --- | --- | --- |
| 1 | 语音太僵硬，希望直接用真人声 | 原实现用浏览器 `speechSynthesis`，并以 pitch/rate 夸张设置模拟「小松鼠/小青蛙/小熊」，本质是机械合成音 | 改为服务端神经语音：新增 `server/src/lib/cantoneseTts.ts`，通过微软 Edge 在线 TTS 的 `zh-HK` 真人声线合成 MP3；新增 `GET /api/tts`、`GET /api/tts/voices`；声线改为晓曼（自然女声）、云龙（稳重男声）、晓佳（轻快女声），不再变声 |
| 2 | 发音不是粤语 | `xml:lang` 与声线未锁定粤语，系统缺 `zh-HK` 语音时浏览器回退普通话声线读粤语词 | SSML 固定 `xml:lang="zh-HK"` + 白名单声线 `zh-HK-*-Neural`；前端失败回退时严格匹配 `yue-/zh-HK` 或名称含 Cantonese/粵語，**不再用普通话代替** |
| 3 | 自测：词卡数据有 7 组重复词条 | 500 条由多分类拼接，跨分类出现「唔该晒 / 起身 / 邻居 / 找钱 / 八达通 / 千」等重复 | 替换为 7 条不重复日常用语（久仰、晒衫、添饭、找数、即刻、唔使客气、打扰晒）；单测新增粤语词条唯一性断言 |
| 4 | 自测：切换声线时上一条朗读不停止 | `setVoice` 只改状态，未暂停 `Audio` 与 `speechSynthesis` | 切声线时暂停音频、取消语音队列、清空朗读状态 |
| 5 | 自测：加载中重复点击会重复触发 | 发音按钮无 busy 保护 | 增加 `busyRef` 按词条去重；`Audio.play()` 被自动播放策略拦截时给出「请再点一次」提示而非误报粤语声线缺失 |
| 6 | 自测：音频服务需可观测与防护 | 新接口无白名单、无缓存 | 文本限长 160 字、声线白名单、进程内 LRU 缓存 400 条、请求去重、12 秒超时、403 时钟偏差重试一次；健康检查暴露 `cantoneseTts` 声线信息 |

### 2. 改动文件

- 服务端新增：`server/src/lib/cantoneseTts.ts`、`server/src/routes/tts.ts`、`server/test/tts.test.ts`
- 服务端修改：`server/src/index.ts`（注册路由、health 字段）、`server/package.json` 与锁文件（新增 `ws`）
- 前端修改：`web/src/components/PhraseCards.tsx`、`web/src/lib/i18n.tsx`、`web/src/styles/pixel-harbour.css`
- 测试/脚本：`web/test/handover.test.ts`、`scripts/e2e-v2.mjs`、`scripts/verify-visual.mjs`
- 文档：本文件、`docs/BUG-AUDIT.md` 第七节、`docs/HANDOVER-REPORT.md` 第 19 节、`docs/TEST-CASES.md`

### 3. 验证结果

| 项目 | 结果 |
| --- | --- |
| `npm run typecheck` | 前后端通过 |
| `npm test` | 前端 63/63，后端 18/18 |
| `npm run build` | 成功 |
| `node scripts/e2e-v2.mjs` | **24/24**，控制台异常 0 |
| 真人发音实测 | 三种声线均返回 200；`zh-HK-HiuMaanNeural` 音频 2.28 秒、峰值 0.425，可解码且有声；非法声线 400 |
| 交互走查 | 真实鼠标点击发音 → `.is-speaking` 出现、按钮显示「正在朗读…」、无错误提示、声线切换生效 |
| 三语扫描 | 词卡控件英文中文残留 0、繁中简体残留 0；首页与问卷流程残留 0 |
| 视觉截图 | `scripts/_shots/` 下 10 张（含 `phrases-speaking.png`、`phrases-en.png`、`phrases-hant.png`） |

### 4. 已知边界

- 真人声线依赖微软 Edge 在线语音服务；网络不可用时自动降级为系统粤语声线，系统也无粤语声线时给出明确提示，不会用普通话顶替。
- 音频在服务端进程内缓存与去重，服务重启后缓存清空；缓存上限 400 条。
- 跟读录音仍只存页面内存，不上传、刷新即失效。
- 500 条词卡为日常用语学习材料，粤拼与释义为参考，不代表香港官方语言培训标准。

## 2026-12-05 · 第四批（用户实测反馈：区域覆盖 / 语音跟读 / 长者服务 / 场景分区 / 分步）

### 1. 用户反馈与对应改动

| # | 用户反馈 | 根因 | 改动 |
| --- | --- | --- | --- |
| 1 | 旅游地点集中在港岛、九龙 | `buildItinerary` 无区域配额，`pick()` 按偏好分排序导致市区景点反复命中 | `itinerary.ts` 新增 14 个新界/离岛景点（文化博物馆、三栋屋、黄金海岸、南生围、流浮山、龙跃头、马鞍山、大棠、愉景湾、长沙泳滩、东平洲、大帽山、船湾淡水湖、西九艺术公园），总景点 54；按 `AREA_CYCLE` 四区轮换安排每天上午，全天型景点也优先匹配当日区域 |
| 2 | 想看各大学校园但不知地铁与预约 | 结果页没有访问型院校信息 | 新增 `data/campusVisits.ts`：9 所院校的港铁站/出口、接驳、入校规则、预约要点、看点、官网与预约链接；新增 `components/CampusVisits.tsx`，折叠在逐日行程下方，按区域筛选；大学信息逐条核对官网与 2026 年公开访客政策 |
| 3 | 粤语词卡只有 10 句 | 数据层仅 10 条 | 新增 `data/cantonese500.ts`：10 类共 **500** 条日常词语与短句，含粤拼、简/繁/英释义；`PhraseCards.tsx` 重写为分类、搜索、每次 60 条分页展示、随机抽卡、已学进度持久化 |
| 4 | 词卡要发音、活泼小动物音、多种声线可选 | 原版无音频 | 使用浏览器 Web Speech API（`zh-HK`），设三种声线：小松鼠（pitch 1.7 / rate 1.12）、小青蛙（1.35 / 0.98）、小熊（0.85 / 0.90）；声线选择持久化；不支持时给出明确提示 |
| 5 | 要跟读录音、回听自己发音 | 原版无录音 | `MediaRecorder` + `getUserMedia` 实现逐词录音，录完可播放对比；录音只存内存 Blob URL，页面卸载即释放，不上传；麦克风拒绝时提示授权 |
| 6 | 老人用粤语/方言问问题应有回答 | 助手只识别普通话/繁体/英文关键词 | 新增 `data/elderCare.ts`：粤语与方言特征识别、8 条长者 FAQ（证件、紧急电话、医疗、交通、防骗、天气、语言、助手用法）；助手检测到方言自动开启长者模式并放大字号，也可手动开关 |
| 7 | 金币太集中、场景内容少、不会切换 | 金币固定 5 枚一条直线；场景仅一个画面 | 金币改为按分支固定种子伪随机散布，**每分支 3 区 × 6 枚 = 18 枚**；场景新增 `ZONE_EXTRAS` 与 `ZoneArt`，每分支 3 个区域共 8~9 个可点击热点，角色走到画面边缘或点按钮即切区；学习区加入香港中学**校服 / DSE 考试 / 科目差异 / 升学路径**科普 |
| 8 | 页面过长、要上下滚很多次 | 结果页一次渲染全部面板 | 结果页新增 5 步导航（清单 / 行程 / 院校 / 学习 / 全部），默认仅显示清单；全部视图保留完整内容；步骤栏 sticky |
| 9 | 字体、流畅度与其余 bug | — | 保持 400 字重锁定与禁用合成粗体；分步与 60 条分页降低 DOM 数量；E2E 全流程无控制台异常 |

### 2. 改动文件

- 新增：`web/src/data/campusVisits.ts`、`web/src/data/cantonese500.ts`、`web/src/data/elderCare.ts`、`web/src/components/CampusVisits.tsx`
- 重写：`web/src/components/PhraseCards.tsx`
- 修改：`web/src/data/itinerary.ts`、`web/src/components/PixelWorld.tsx`、`web/src/components/AgentWidget.tsx`、`web/src/components/TripPlan.tsx`、`web/src/App.tsx`、`web/src/lib/i18n.tsx`、`web/src/styles/pixel-harbour.css`
- 测试/脚本：`web/test/handover.test.ts`、`scripts/e2e-v2.mjs`、`scripts/verify-visual.mjs`
- 文档：本文件、`docs/BUG-AUDIT.md` 第六节、`docs/HANDOVER-REPORT.md` 第 18 节、`docs/TEST-CASES.md`

### 3. 验证结果

| 项目 | 结果 |
| --- | --- |
| `npm run typecheck` | 前后端通过 |
| `npm test` | 前端 63/63，后端 16/16 |
| `npm run build` | 成功 |
| `node scripts/e2e-v2.mjs` | **23/23**，控制台异常 0 |
| 视觉截图 | `scripts/_shots/{scene,scene-zone2,result-checklist,result,campus,phrases,study-finder}.png` |
| 三语扫描 | 英文/繁中/简体残留 0（首页与问卷流程扫描） |

### 4. 已知边界

- 浏览器 TTS 使用系统粤语声线，三种「小动物声线」通过音高与语速区分，并非真正的动物音色；系统未安装粤语语音时会回退到中文声线或给出提示。
- 录音需麦克风授权；录音仅保存在当前页面内存，刷新后不可恢复，也不上传服务器。
- 大学访客政策会随考试、活动与极端天气调整，卡片同时给出官网与预约链接，出发前须再核对。
- 14 天行程对旅游签注用户仅为规划参考，实际停留期限以香港入境事务处为准。
- 香港中学与 DSE 科普为制度概览，具体科目与校服以各校及香港考试及评核局公布为准。

---

## 2026-12-06 第十一批 · 体验反馈报告驱动修复（batch11）

**用户反馈**：提供 `像素港_用户体验反馈报告.html`，要求认真读取并据此更新完善。

**根因与改动摘要**（详见 `docs/CHANGELOG-2026-12-06-batch11.md`）：

1. **P0 答案错配**：`WalkProgress` 按数组下标标记完成，改按 questionId 判定（`answeredIds`）。
2. **P0 首次流程跳阶段**：RESTORE 无条件跳 questions，改为按草稿 `phase` 恢复到原阶段；新增 restoreReady 门控。
3. **P0 「看完了，开始」不跳转**：ReadyPrompt 确认改为真实状态迁移。
4. **P1**：未答题校验、跳过提示、侧边栏关闭按钮、切题滚动聚焦、清空数据 XP 归零、引导文案对齐、英文回退与顶栏 title 三语化、草稿按更新时间取较新者。
5. **P2**：趣味问答滚动锁定、热榜折叠为港口广播、官方链接错配、博士筛选重复、随机词卡高亮、背包说明、徽章改名「启航徽章」。
6. **视觉**：令牌别名归一、时段顶栏变色、按钮四态、焦点框、CRT 文字层保护、响应式断点、减少动效。
7. **新增内容**：新手工具箱（香港 101 / 术语词典 / 费用总表 CSV / 情景对比）、页脚更新日志。

**改动文件**：新增 `web/src/data/newcomerKit.ts`、`web/src/components/NewcomerKit.tsx`、`scripts/e2e-batch11.mjs`；修改 `App.tsx`、`flowMachine.ts`、`storage.ts`、`i18n.tsx`、`WalkProgress.tsx`、`Sidebar.tsx`、`HotBar.tsx`、`HkQuiz.tsx`、`PhraseCards.tsx`、`CollectBoard.tsx`、`StudyFinder.tsx`、`Onboarding.tsx`、`universities.ts`、`en-questions.ts`、`quest.ts`、`pixel-harbour.css` 等。

**验证结果**：typecheck 通过；单测前端 63/63、后端 24/24；build 成功（`index-BRhwPBbu.js`）；E2E 主 24/24、batch10 8/8、batch11 18/18；控制台异常 0；视觉截图 14 张，三语残留 0。

**已知边界**：令牌归一为别名过渡层未重写全部组件；官方 3D 吉祥物与像素重绘并存（按用户要求保留）；费用/情景为区间参考非承诺；全站搜索、通关证书 PNG、打字机 NPC 未在本批实现。

---

## 2026-12-06 第十二批 · 第二轮严格体验报告（batch12）

**用户反馈**：提供 `像素港_第二轮严格体验报告_多视角版.html`，要求据此更新并交付本地与分享可点链接。

**根因与改动摘要**（详见 `docs/CHANGELOG-2026-12-06-batch12.md`）：

1. **P0 必办清单模式**：新增独立 checklist（must/advice/pitfall/official + doneAt + 官方链接），打勾划掉、保留原位、5 秒撤销、A4 打印，与背包收集玩法并存。
2. **P0 分类错配**：背包「必办」不再混入避坑条目（移除 `badge==='必读'` 判定）。
3. **P0 结果页矛盾**：标题改读 `mustDoStats()`，未完成显示「还差 N 件事」。
4. **P0 全局模式**：四档阅读模式（标准/长辈/学生/专注），长辈模式真正放大全站字号与按钮并隐藏游戏化模块；助手双向联动 + 读给我听。
5. **视觉核心**：4×4 Bayer 同色系抖动背景（4px 网格、双图层 240ms 交叉淡入）+ 防穿模三层约束。
6. **P1**：顶栏设置抽屉（599×546 从 228px→92px）、方案摘要卡 + 预算计算器、全站搜索、港口广播改本地香港提醒、未选目的提示、版权折叠、岛卡 hover。
7. **i18n**：新增约 50 条英文译文 + 繁体单字映射，三语残留 0。

**改动文件**：新增 `checklist.ts`/`checklistPrint.ts`/`mode.ts`/`dither.ts`、`MustDoChecklist.tsx`/`DitherBackdrop.tsx`/`PlanSummary.tsx`/`SiteSearch.tsx`/`e2e-batch12.mjs`；修改 `App.tsx`、`CollectBoard.tsx`、`IslandMap.tsx`、`HotBar.tsx`、`AgentWidget.tsx`、`i18n.tsx`、`hant.ts`、`pixel-harbour.css` 等。

**验证结果**：typecheck 通过；单测前端 63/后端 24；build 成功（`index-DbJ25gKg.js`）；E2E 主 24/24、batch10 8/8、batch11 18/18、batch12 22/22；控制台异常 0；三语残留 0；窄屏 599×546 / 320×568 视觉确认。

**已知边界**：清单为本地待办非跨设备同步；费用为区间参考非承诺；像素形象按用户要求保留官方素材；分享链接发布受平台 DNS 状态影响。

---

## 2026-12-06 第十三批 · 趣味问答卡顿修复（batch13）

**用户反馈**：点击进入趣味问答以后页面卡顿，要求纠正（详见 `docs/CHANGELOG-2026-12-06-batch13.md`）。

**根因与改动摘要**：

1. **P0 全屏遮罩重绘**：`.modal-backdrop` 的 `repeating-conic-gradient` + 8px 平铺使弹窗打开后帧率由 61fps 降至 52fps；改为静态双色 + 内描边 + `contain`。
2. **P0 题库一次挂载 300 项**：改为按分类预分组、默认每类 20 题（共 120），按需展开；DOM 从约 4500 降至约 4350。
3. **P0 答对阻塞整页**：`onCorrect` 用 `startTransition` 降优先级，反馈先渲染；组件 `memo` 化 + `quizCompleted` 稳定引用。
4. **P1 重复解析历史**：`stats / passed / recent` 共用一次 localStorage 读取快照。
5. **P1 反面经验**：通配符暂停动画导致整树样式重算、打开耗时 30ms→65ms，已改为只暂停具体动画节点。

**改动文件**：修改 `web/src/components/HkQuiz.tsx`、`web/src/App.tsx`、`web/src/lib/i18n.tsx`、`web/src/styles/pixel-harbour.css`；新增 `scripts/diag-quiz-perf.mjs`、`scripts/e2e-batch13.mjs`、`docs/CHANGELOG-2026-12-06-batch13.md`。

**验证结果**：性能 52→58–59fps、题库 300→120 项、打开约 30ms、长任务 0；typecheck 通过；单测 63+24；E2E 主 24/24、batch10 8/8、batch11 18/18、batch12 22/22、batch13 9/9；控制台 0、三语残留 0；构建 `index-B2Sp_P99.js`。

**已知边界**：headless 帧率仅作相对对比；分批不改变题库与解锁规则。分享链接已完成重新发布并在线上验证。

---

## 2026-12-06 第十四批 · 移动端助手 / 问答入口 / 首页分页（batch14）

**用户反馈**：手机端助手展开后变竖条变形；结果页词卡文字超框且趣味问答点不开；首页「下一步」以下内容需另起一页（详见 `docs/CHANGELOG-2026-12-06-batch14.md`）。

**根因与改动摘要**：

1. **P0 助手定位双源竞争**：`innerWidth` 计算的内联宽高 + React `inset` 简写与媒体查询互相覆盖，X5 内核下展开变成窄条；改为 `visualViewport + matchMedia` 判定窄屏，定位完全交给 `.is-mobile` CSS，全宽底部抽屉 76vh。
2. **P0 问答弹窗被祖先裁剪**：弹窗原本在内容面板内，分页隐藏后不可见；`createPortal` 挂到 `document.body`，并移除 batch13 的 `contain: layout paint`。
3. **P1 点击偶发失效**：入口增加 `pointerup` 备用触发（350ms 去重）与打开前置顶。
4. **P1 中文换行**：正文与按钮组统一 `overflow-wrap: anywhere` / `flex-wrap: wrap`，横向溢出归零。
5. **P2 首页信息过载**：新增 `plan / extras` 二级分页，地图与下一步留在第一页，说明、工具箱、问答、小任务移至第二页。

**改动文件**：修改 `web/src/components/AgentWidget.tsx`、`web/src/components/HkQuiz.tsx`、`web/src/App.tsx`、`web/src/lib/i18n.tsx`、`web/src/styles/pixel-harbour.css`；新增 `scripts/diag-mobile.mjs`、`scripts/e2e-batch14.mjs`、`docs/CHANGELOG-2026-12-06-batch14.md`。

**验证结果**：typecheck 通过；单测 63+24；E2E 主 24/24、batch10 8/8、batch11 18/18、batch12 22/22、batch13 9/9、batch14 13/13（390×844 与 320×568 各一轮）；控制台 0、横向溢出 0；构建 `index-DM8PLZrq.js` / `index-DbXaVDMf.css`。

**已知边界**：X5 真机不可自动化，验证基于 Chromium 移动视口；分页保留隐藏 DOM 以兼容既有回归脚本。

---

## 2026-12-06 黑客松参赛材料包（HACKATHON-S3）

**用户反馈**：给出三张官方赛道截图，要求判断像素港属于哪个模块，并根据赛事官网说明需准备的内容并完成材料（详见 `docs/CHANGELOG-2026-12-06-hackathon-submission.md`）。

**判断依据**：像素港的三语检索、跨语言理解与转述、知乎搜索 / 直答 Agent 知识梳理、个性化清单与学习路径，命中赛道 01「AI × 知识与探索」的核心方向；刘看山 IP 陪伴与粤港澳场景分别为 02/03 的局部元素，不作为赛道主张。

**改动文件**：新增 `docs/HACKATHON-S3-SUBMISSION.md`；同步更新四份交付文档。

**验证结果**：赛道方向与官网/截图交叉核对；提交时间、组队规则、材料类型与原创要求经多来源一致性核对；本批无代码改动，线上与本地构建保持 `index-DM8PLZrq.js`。

**已知边界**：提交页需登录，字段以实际表单为准；报名、建队、提交与邮件需账号持有者执行；公开预览链接存在原创性合规疑问，已附确认邮件模板。

---

## 2026-12-07 GitHub 干净链接与计划书升级（GITHUB-PAGES）

**用户反馈**：Demo 链接不要有平台字样与分享码乱码；把代码上传到 GitHub 并给出链接；计划书进一步完善，突出优势与趣味性，并提及知乎对港板块插件定位。

**改动文件**：`web/src/components/HotBar.tsx`、`PhraseCards.tsx`、`MapPanel.tsx` 改为 `API_BASE + withShare` 跨域路径；新增 `scripts/build-ghpages.mjs` 与 `docs/` 部署产物；`scripts/e2e-v2.mjs` 兼容跨域 TTS 断言；新增 `scripts/diag-pages.mjs`；升级 `docs/HACKATHON-S3-SUBMISSION.md`；同步四份交付文档（详见 `docs/CHANGELOG-2026-12-07-github-pages.md`）。

**验证结果**：typecheck 通过；单测 63+24；E2E 主流程本地与 GitHub Pages 各 24/24、batch10 8/8、batch11 18/18、batch12 22/22、batch13 9/9、batch14 13/13；控制台 0。仓库 README 200、`.env` 404；Pages 跨域 health 200 / TTS 11KB。临时令牌已删除。

**已知边界**：Pages 版依赖平台后端，后端 502 时按既有降级运行；公开仓库与预览链接的合规疑问待官方确认。

---

## 2026-12-07 最终提交字段与素材（FINAL-SUBMISSION）

**用户反馈**：按六张表单截图整理最终完整答案；任务书/计划书必须契合主题、题目与比赛要求。

**改动文件**：新增 `docs/FINAL-SUBMISSION-ANSWERS.md`、`docs/submission-assets/cover.png`、`docs/submission-assets/icon.png`、`scripts/build_submission_assets.py`；更新 `docs/HACKATHON-S3-SUBMISSION.md` 与四份交付文档（详见 `docs/CHANGELOG-2026-12-07-final-submission.md`）。

**验证结果**：项目名称 10 字无表情；Demo 与 GitHub 链接均 HTTP 200；封面 1920×1080 PNG 201 KB；ICON 512×512 PNG 16 KB；两图视觉复查文字清晰、无重叠、无平台字样。计划书逐项覆盖创作思路、技术方案、知乎社区场景价值及赛道/题目契合。

**已知边界**：队伍信息待填；预览链接合规确认待官方回复；本批不改动 Demo 功能，无需重新发布。


