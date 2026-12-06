# 像素港变更明细 · 第五批（独立副本）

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
