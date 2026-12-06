# 像素港变更明细（CHANGELOG）

> 约定：此后每一次交付都必须在本文件追加一节，并单独保留一份 `docs/CHANGELOG-<批次>.md`。
> 每节须包含：用户反馈、根因、改动文件、验证结果、已知边界。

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
