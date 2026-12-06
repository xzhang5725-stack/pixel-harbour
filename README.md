# 像素港 PixelHarbour

> 高饱和度像素游戏风的「香港一站式服务网站」。
> 独立品牌、独立域名、独立部署，与任何第三方站点无数据 / 账号 / Cookie / 统计 / 部署关联。

来港学习、来港工作、来港旅游三条主线，用一张**岛屿地图**开始，把「需求 → 所需条件 → 材料 → 顺序 → 时间线」一次理清，最后生成可打印、可导出的**备忘录**。

---

## 一、快速开始

```bash
# 1. 安装依赖（npm workspaces，一次装齐前后端）
npm install

# 2. 复制环境变量示例
cp .env.example .env

# 3. 同时启动前后端（开发模式）
npm run dev
#   前端 http://localhost:5173
#   后端 http://localhost:8787

# 4. 生产构建并启动
npm run build
npm start          # 访问 http://localhost:8787
```

运行测试：

```bash
npm test           # 前后端全部测试
npm run typecheck  # TypeScript 严格模式检查
```

---

## 二、目录结构

```
hk-pixel-island/
├── package.json              # npm workspaces 根配置
├── .env.example              # 环境变量示例（绝不提交真实密钥）
├── docs/
│   ├── DEPLOY.md              # 部署说明
│   ├── TEST-CASES.md          # 测试用例与验收对照
│   └── DATA-SOURCES.md        # 官方数据来源与更新时间
├── server/                   # Node + Express 后端
│   └── src/
│       ├── index.ts           # 入口：挂载 /api、/_TMapService、静态托管
│       ├── config.ts          # 环境变量集中读取（唯一读取密钥的地方）
│       ├── adapters/          # 可插拔搜索适配器
│       │   ├── registry.ts    # 主备适配器调度 + 降级
│       │   ├── zhihu.ts       # 知乎开放平台（官方授权通道 + 额度自检）
│       │   ├── zhida.ts       # 知乎「直答」大模型适配器
│       │   └── public.ts      # 公开来源降级（维基百科 + 官方链接库）
│       ├── data/
│       │   └── official-kb.ts # 官方链接知识库（32 条，标注来源与更新时间）
│       ├── lib/               # 缓存、限流、内容审核、知乎运行期状态、分享码、内置 OSM 快照
│       └── routes/            # search / tmap / account / hkmap / zhida
│   └── data/
│       └── osm-snapshot.json.gz  # 内置 OSM 矢量快照（gzip，沙箱出网受限时作为实时抓取的兜底）
└── web/                      # React + TypeScript + Vite 前端
    └── src/
        ├── machine/           # XState 状态机 + 问题定义 + 需求矩阵
        ├── components/        # 岛屿地图、吉祥物、岛屿场景、行走进度条、背包格、问题卡片、地图、Agent、备忘录
        ├── data/              # 高校 / 学习 / 工作 / 旅游 / 身份证领域数据
        ├── lib/               # 本地存储、备忘录生成与导出、背包转换、API 客户端、分享码透传
        └── styles/pixel.css   # 像素风设计系统（V2 视觉 token）
```

---

## 三、核心设计

### 3.1 流程：先矩阵，后个人情况

```
岛屿地图（多选目的）
      ↓
需求—所需条件一一对应矩阵   ← 先完整展示全貌，再填个人情况
      ↓
个人情况问答（条件跳转）      ← 前置条件不满足时，不显示后续问题
      ↓
备忘录式结果页（必办/建议办/选办）
```

矩阵先行是刻意的设计：用户先看到「找工作需要什么、留学需要什么」的全貌，再回答自己的具体情况，避免一上来就被问题清单淹没。

### 3.2 状态机与条件跳转

状态机（XState v5）位于 `web/src/machine/flowMachine.ts`：

| 状态 | 含义 |
| --- | --- |
| `island` | 岛屿地图，选择目的（可多选） |
| `matrix` | 需求条件矩阵 |
| `questions` | 个人情况问答 |
| `result` | 备忘录结果页 |

每个问题通过 `visibleWhen(answers)` 谓词声明前置条件。例如：

- 选了「来港学习」且「当前阶段 = 还没拿到录取」→ 才出现「备选方案」相关问题
- 选了「来港工作」且「工作类型 = 兼职」→ 才出现「是否为在港学生」问题
- 选了「来港旅游」且「证件 = 港澳通行证」→ 才出现「签注办好了吗」问题

### 3.3 变更目的时只清理受影响字段

问题按 `scope` 分三类：`common`（共通）、`study`、`work`、`travel`。

取消某个分支时：

1. `previewCleanup()` 计算将被清理的字段 → 前端弹窗列出清单
2. 用户确认后 `applyCleanup()` **只**移除该分支的答案
3. 共通字段与其他分支的答案完整保留
4. 目的变更历史记录在 `branchHistory`，可在侧边栏回看

```ts
// 取消「工作」分支后：
applyCleanup({ common_name: '小明', wk_mode: 'fulltime', study_stage: 'applying' }, ['study'])
// → { common_name: '小明', study_stage: 'applying' }   ← 只有 wk_mode 被清理
```

### 3.4 本地保存（未登录也生效）

- **IndexedDB**（`pixelharbour` 库）保存完整草稿、历史记录与偏好
- **localStorage** 保存轻量索引 + 完整镜像，作为降级
- 每次回答后 250ms 防抖自动写入
- 顶栏提供「导出备份 / 导入备份 / 清空数据」
- IndexedDB 不可用（隐私模式等）时自动回退到 localStorage，功能不中断

可选的账号与云端备份在后端 `/api/account/*`（自建体系，与第三方无关联）。**未登录同样可以完整使用全部功能。**

---

## 四、Agent 与搜索

### 4.1 密钥安全模型

```
浏览器 ──(无 key)──▶ 本站后端 /api/search ──(注入 key)──▶ 知乎开放平台
                                   │
                                   └──(无授权时)──▶ 公开来源：维基百科 + 官方链接库
```

- `ZHIHU_API_KEY` **只**从服务端环境变量读取（`server/src/config.ts`）
- 前端代码中没有任何密钥，也不接受任何密钥参数
- `.env.example` 已注释「严禁提交真实密钥」，`.gitignore` 已忽略 `.env`

### 4.2 知乎开放平台接入

在 <https://developer.zhihu.com/profile> 申请 Access Secret 后填入 `.env`：

```bash
ZHIHU_API_KEY=your-access-secret
```

后端会按官方文档调用：

| 接口 | 用途 |
| --- | --- |
| `GET {base}/zhihu_search` | 知乎站内搜索 |
| `GET {base}/global_search` | 全网搜索 |

请求头：`Authorization: Bearer <secret>` + `X-Request-Timestamp: <秒级时间戳>`。

### 4.3 降级策略

**未配置密钥时功能依然完整可用**，搜索自动切换到公开来源，界面明确提示：

> 未配置知乎开放平台 Access Secret，当前使用公开来源检索（维基百科 + 官方链接库）。

降级来源全部合法公开：维基百科公开 REST API + 本地官方链接知识库（32 条，标注来源与更新时间）。

其他降级点：

| 情况 | 行为 |
| --- | --- |
| 知乎接口超时 / 返回错误 | 自动降级到公开来源，响应体带 `degraded: true` 与原因 |
| 知乎有授权但无结果 | 同样补充公开来源结果 |
| 未配置 `TMAP_KEY` | 地图自动切换为「列表模式」，地址与官方链接照常可用 |
| 搜索请求过频 | 返回 429 + `Retry-After` |
| 浏览器不支持语音识别 | 自动降级为手动输入，顶部提示 |

### 4.4 搜索结果处理

- **缓存**：TTL 15 分钟 + LRU 淘汰，响应头 `X-Cache: HIT/MISS`
- **限流**：按 IP 令牌桶，默认容量 20、每分钟补 30
- **内容审核**：命中「包过 / 代办身份证 / 伪造证件」等高风险话术的结果整条丢弃；命中推广话术的结果保留但打上 caution 标签
- **来源引用**：每条结果带 URL、摘要、更新时间与可信度标签（官方 / 平台 / 社区）

---

## 五、地图服务说明

本项目采用**双层地图架构**：合规底图负责渲染，开放矢量数据负责叠加。

### 5.1 底图（境内合规）

```
浏览器 ──(不带 key)──▶ https://map.qq.com/api/gljs?v=1.exp
   │                            │
   └── serviceHost ──▶ 本站 /_TMapService/* ──(注入 TMAP_KEY)──▶ apis.map.qq.com
```

- 前端 SDK 加载 URL **不带** `key` 参数
- 服务端按腾讯官方文档的路径规则做白名单代理（`/service`、`/checkKey`、`/oversea`）
- 其他路径一律拒绝，避免本服务被当作任意转发器
- 浏览器 Network 面板中看不到明文 key

申请 key：<https://lbs.qq.com/key/> → 填入 `.env` 的 `TMAP_KEY`。

未配置时地图区域显示说明卡片，下方仍完整列出所有办事处的地址、办公时间、交通与官方预约入口。

### 5.2 开放数据叠加层（后端代理矢量要素）

| 数据源 | 用途 | 许可 / 归因 |
| --- | --- | --- |
| **OpenStreetMap**（API 0.6 / Nominatim） | 路网、命名地点、POI 叠加 | ODbL 1.0 — © OpenStreetMap contributors |
| **香港地政总署测绘处**（Vector Map API） | 官方底图（PBF 矢量瓦片 + 样式 + sprite + 字形） | 官方 attribution：Map information from Lands Department |
| **香港政府数据一站通**（CKAN） | 官方数据集目录 | 香港政府开放数据使用条款 |

**关键约束与应对**：

- 本站**不代理、不渲染任何境外地图瓦片**，只读取**矢量要素**叠加在合规底图上；
- OSM API 0.6 有 **50000 节点**硬上限，香港市区极易触发 400 —— 后端实现
  **自动收缩重试**（以中心点等比收缩 bbox，最多 3 次），并返回实际生效范围；
- 同区域 XML 可达 ~19 MB —— 解析时只保留有意义的标签要素，坐标保留 6 位小数；
- 响应配额：线/面 600 + 点位 300；
- 全部图层统一走 **TTL 缓存 + 令牌桶限流**，任一上游失败只降级该图层。

接口：

```
GET /api/hkmap/sources                      # 数据源清单（含许可与更新时间）
GET /api/hkmap/geocode?q=九龙               # OSM 地名检索（后端按经纬度硬过滤香港范围）
GET /api/hkmap/osm?bbox=minLon,minLat,maxLon,maxLat   # OSM 矢量要素（超限自动收缩）
GET /api/hkmap/gov?q=map                    # 香港政府开放数据集目录
GET /api/hkmap/landsd/style                 # 地政总署官方样式（sprite/glyphs/source 已重写到本站代理）
GET /api/hkmap/landsd/tiles.json            # 官方 TileJSON（代理 + 模板改写）
GET /api/hkmap/landsd/tiles/{z}/{x}/{y}.pbf # 官方矢量瓦片代理（gzip PBF）
GET /api/hkmap/landsd/sprite(.json|.png)    # sprite
GET /api/hkmap/landsd/fonts/:fontstack/:range
GET /api/hkmap/landsd/info                  # 官方归因与许可
```

> 地政总署旧域名 `mapapi.geodata.gov.hk` 将于 **2027-03-15** 停用，本站已统一改写到
> `mapapi.hkmapservice.gov.hk`。

**两套底图可随时切换**：
- 🗺 **合规底图 · 腾讯位置服务**（境内合规，需 `TMAP_KEY`）
- 🏛 **香港官方地图 · 地政总署测绘处**（无需任何密钥，默认可用）

未配置 `TMAP_KEY` 时，地图面板会**默认直接打开地政总署官方地图**，并在页面上说明原因。
OSM 叠加层另有「按当前视野重取」按钮，可按地图当前范围重新读取开放矢量数据。

---

## 五之二、像素视觉系统

### 5.3 吉祥物形象（22 种形态）

`web/src/components/Mascot.tsx` 用 **20×20 像素网格**在代码中编排出形象，
不引用任何外部图片文件。形态与任务类型自动映射：

| 任务 | 形态 | 任务 | 形态 |
| --- | --- | --- | --- |
| 来港学习 | 抱书 `book` | 工作（全职） | 操作电脑 `operate` |
| 申请材料 | 执笔 `pen` | 兼职 | 手机沟通 `phone` |
| 考试 | 抱练习册 `workbook` | 考证 | 抱书 `book` |
| 桌面学习 | 伏案 `desk` | 面试 | 笔记本 `laptop` |
| 旅游 | 拉行李箱 `luggage` | 路线规划 | 举地图 `map` |
| 拍照 | 相机 `camera` | 指路 | 伸手 `point` |
| 休息 | 坐下 `rest` | 纪念品 | 手持 `souvenir` |

另有 `idle / walk / run / jump / boat / row / travelbag / bagpack / salute` 等状态形态。

### 5.4 三套差异化岛屿场景

`web/src/components/IslandScenes.tsx` 为三条主线各做一套独立景观，
避免「几种需求下看起来完全一样」：

| 分支 | 场景 | 元素 |
| --- | --- | --- |
| 来港学习 | **晨光校园** | 红砖教学楼 + 钟塔、青绿穹顶图书馆、书本雕塑、悬浮学位帽、远山 |
| 来港工作 | **夜色写字楼** | 深紫夜空 + 星月、玻璃幕墙亮窗高楼、竖排霓虹招牌、塔吊、红蓝集装箱 |
| 来港旅游 | **白昼港湾** | 摩天轮、港式竖招牌、红色叮叮车、海面波纹、码头、棕榈树、维港天际线 |

未选中的场景降饱和处理，选中后高饱和度呈现。

### 5.5 行走式进度条

`web/src/components/WalkProgress.tsx` 把进度条做成「吉祥物在最下方的陆地上行走」：
天空 + 沙地 + 草地三层像素地面，沿途小旗标记每一道题（已完成亮绿 ✓、当前亮黄），
吉祥物按百分比横向移动并切换行走 / 立正 / 敬礼姿态。侧边栏为紧凑模式，
备忘录页为整幅「旅程完成」模式。

### 5.6 背包格收纳

`web/src/components/Backpack.tsx` + `web/src/lib/pack.ts`：
生成备忘录后，全部材料 / 步骤 / 模板 / 官方链接 / 案例 / 风险提示都会被
**可视化为背包里的格子** —— 像素背包的包内空间即为格子阵列，
每格带类型色与 5×5 像素图标；**点击任意一格即展开该格内容**（摘要、正文、官方链接），
底部抽屉可查看按分组排列的全部物品全文。颜色对应关系在图例中固定展示。

类型与配色：材料 `#4dabf7` · 时间线 `#9d5cff` · 模板 `#ff9f45` · 官方链接 `#1b9aaa` ·
案例 `#3ddc84` · 风险提示 `#ff6b6b` · 必办 `#ffd166` · 小贴士 `#c9a0ff`。

---

## 六、语音输入

使用 Web Speech API：

- 英语：`lang='en-US'`
- 粤语：优先 `lang='yue-Hant-HK'`，浏览器不支持时自动降级 `zh-HK`
- **兼容性**：Chrome / Edge 支持较好，Firefox 默认不支持 → 自动降级为手动输入
- **隐私**：浏览器会把音频发送到浏览器厂商的服务器处理，因此仅在用户主动点击「语音输入」时才启动；界面明确提示

输入框始终可用，可随时手动输入。

---

## 七、吉祥物与 IP 使用

吉祥物为知乎官方 IP **刘看山**，用于**知乎黑客松参赛作品**展示。

| 项 | 说明 |
| --- | --- |
| 形象来源 | 知乎官方 IP「刘看山」，按公开形象特征做像素重绘 |
| 素材方式 | 全部由 `web/src/components/Mascot.tsx` 以 **20×20 像素网格在代码内编排**，渲染为 SVG 矩形；全站**不引用任何 `.png / .jpg` 官方图片** |
| 使用范围 | 赛事展示（参赛作品）。代码无法替代授权文件，对外商用 / 独立发行 / 衍生品开发前须另行取得知乎**书面许可** |
| 界面标注 | 全站统一标注「参赛使用」徽标，页脚与吉祥物说明处注明「不代表知乎官方立场，商标与形象版权归知乎所有」 |
| 替换成本 | 只需改 `web/src/components/Mascot.tsx` 一个文件；`MASCOT_LICENSE` 集中管理名称、徽标、说明文案 |

> 本项目未获得、也无权代发知乎的授权文件。上述「参赛使用」表述依据赛事参赛事实，
> 不等同于商业授权；如需对外发布，请走知乎官方 IP 合作流程取得书面许可。

## 七之二、信息架构：单屏互斥，需求不串场

页面被拆成四个**互斥单屏**（选岛 → 条件矩阵 → 填情况 → 备忘录），
任一时刻只渲染当前阶段，不会出现「只选了工作，页面下滑却刷出学习/旅游内容」的长堆叠页面。

具体做法：

- **分支速览用标签页**：矩阵页只展示**已选分支**的内容，
  且每个分支一张独立标签页（学习 / 工作 / 旅游），一次只展开一个；
- **身份证与官方资料默认折叠**：相关官方链接收在 `<details>` 里，不主动占用版面；
- **旅游分支不渲染身份证区块**（按分支条件渲染，不是无条件渲染）；
- 顶栏 `ScreenHead` 实时显示当前路径与步骤指示。

---

## 七之三、知乎「直答」大模型接入

除检索类接口外，本站还接入了知乎的 **直答大模型**（OpenAI 兼容）：

```bash
POST {ZHIHU_CHAT_BASE}
{ "model": "zhida-fast-1p5 | zhida-thinking-1p5 | zhida-agent", "messages": [...], "stream": false }
```

- 模型档位可通过 `GET /api/zhida/models` 查询
- 输出统一经过 `moderateText()` 合规审核（block 拦截 / caution 附提示）
- 系统提示词限定「只讲官方办理流程、区分官方要求与经验分享、不推销中介代办、简体中文分点 ≤400 字」
- 独立限流：8 次 / 12 分钟

> ✅ **当前实测状态（2026-12-04）**：服务端 `.env` 中的 `ZHIHU_API_KEY` 经官方端点实测通过：
> `GET /api/v1/quota` 返回 `Code:0`，`zhihu_search` / `global_search` / `hot_list` 均正常返回数据，
> 直答 `v1/chat/completions` 可正常生成回答。
>
> 密钥仅存在于服务端 `.env`（已被 `.gitignore` 忽略），前端构建产物中不包含该值。
> 若换环境部署，请在 `https://developer.zhihu.com/profile` 取 **Access Secret**（不是 OAuth client_secret）
> 填入 `ZHIHU_API_KEY`，否则官方接口会返回 `Code 20001`。
> 未配置或鉴权失败时，站内 Agent 自动降级到公开来源并在界面明确说明，其余功能全部不受影响。

---

## 七之四、V3 视觉与互动升级（8-BIT OS）

### 字体：中文也是像素字

| 项 | 做法 |
| --- | --- |
| 中文像素字体 | 内置 **Ark Pixel 12px proportional**（OFL 1.1）与 **Zpix**，`woff2` 随包分发，离线可用，不依赖任何 CDN |
| 字号栅格 | 全站只允许 **12 / 24 / 36 px** 三档；`line-height` 固定 24px 整数倍 |
| 字距 | `letter-spacing: 0 !important` —— 非零字距会让字形落在半像素上，抗锯齿会把点阵边缘糊成灰边 |
| 字重 | 像素字只有一档字重，强调改用「底色 + 描边」，禁用 `font-synthesis` 伪粗体 |
| 验证 | 同一段文字的渲染颜色数：像素字体 22 色 vs 系统黑体 91 色（无灰阶过渡即为真点阵） |

### 视觉系统

- **抖动背景**：4px 棋盘 `repeating-conic-gradient` 替代平滑渐变，海面用 7 级硬色阶
- **窗口化控件**：`.pxwin` 提供标题栏、三枚系统键、双层内嵌描边、四角铆钉
- **8-bit 按钮**：内高光 + 内阴影 + 4px 实心投影，按下位移 4px，`transition: none`
- **CRT 扫描线**：`body.crt::after` 1px 扫描线 + 6s 阶梯闪烁，顶栏可开关
- **语义收敛**：选中 = 左侧 6px 色条 + 浅底；完成 = 绿色；危险 = 珊瑚红，不再滥用高饱和色

### 互动感

| 能力 | 实现 |
| --- | --- |
| 开场画面 | `StartScreen`：星空点阵 + PRESS START 闪烁 + 载入条，Enter / 空格 / 点击进入，每会话一次 |
| 8-bit 音效 | `lib/sfx.ts`：Web Audio 实时合成方波，11 种音效（点击 / 悬停 / 确认 / 取消 / 错误 / 成功 / 打字…），零音频文件，全局事件委托，顶栏可静音并记住选择 |
| 像素弹窗 | `ConfirmDialog`：统一替代 `window.confirm`，Esc 取消 / Enter 确认，危险操作默认聚焦「取消」 |
| NPC 对话 | `SpeechBubble`：打字机逐字显示 + 逐字音效，点击翻页，按当前屏幕给出不同提示 |
| 知乎热榜 | `HotBar`：`/api/zhihu/hot` 代理 + 10 分钟缓存，跑马灯悬停暂停，未授权时整条隐藏 |
| 吉祥物 | 26 种像素姿态（新增 `wave / think / celebrate / sleep`），全部为代码内 20×20 网格编排 |

### 知乎 API 接入现状

| 接口 | 用途 | 前端入口 |
| --- | --- | --- |
| `content/zhihu_search` | 站内检索 | 助手「检索」模式 |
| `content/global_search` | 全网检索 | 助手「检索」模式（合并去重） |
| `content/hot_list` | 热榜 | 顶栏跑马灯 |
| `v1/chat/completions` | 直答大模型 | 助手「直答」模式（默认） |
| `v1/quota` | 额度自检 | `/api/health` 能力状态 |

直答提示词已固定「问题默认指中国香港」，避免模型反问「哪个国家」。直答失败时自动回退到检索。


## 七之五、V4：行程、证书、三语与昼夜

| 能力 | 实现位置 | 说明 |
| --- | --- | --- |
| 逐日行程 | `web/src/data/itinerary.ts` | 27 个景点、按上午/下午/晚上分槽，用「已用集合」去重；1~7 天不会出现重复日。每天带预算区间、交通、雨天备选、现场提示 |
| 证书报考须知 | `web/src/data/certGuides.ts` | 8 类证书：报考条件、考季、材料、费用、周期、常见驳回原因、官方入口 |
| 卡住了怎么办 | `web/src/data/fixes.ts` | 8 个高频卡点，每条约 3-4 步可执行动作 |
| 知乎引用 | `server/src/routes/refs.ts` + `components/ZhihuRefs.tsx` | 30 分钟缓存、限流、只放行知乎图床；前端显示 `@作者` 与原文链接，图片标注「侵权可删」 |
| 三语 | `web/src/lib/i18n.tsx` | 简 / 繁 / EN；繁体用词表转换 + Zpix 字体，英文为手写短句；`<html lang>` 同步 |
| 昼夜光景 | `web/src/lib/daypart.ts` + `pixel-daypart.css` | 本地时间分清晨/上午/正午/午后/夜晚，五套色板；可点顶栏手动切换 |
| 可拖拽助手 | `components/AgentWidget.tsx` | Pointer 事件拖拽、视口内吸附、位置持久化 |
| 打印 | `pixel-daypart.css` 的 `@media print` | 隐藏交互区、白底、细节全展开、链接打印出 URL、分节防跨页 |
| 地图回挂 | `components/MemoView.tsx` | 结果页「办事地点」折叠区，只用地政总署底图，已去掉 OSM 黄点 |

三语覆盖范围：界面文案与步骤名完全切换；数据层正文保留简体（繁体经词表转换），英文只译标题与关键动作——避免出现半中半英的机器翻译。

## 八、内容免责

本站内容仅为信息整理与导航，**不构成法律或专业建议**。所有办理要求、费用与时间以香港入境事务处及相关机构最新公告为准。

本站明确**不提供**：代办任何证件、代考、代写材料、包过承诺、课程销售。
凡以此为名的广告均附有风险提示与辟谣说明。

---

## 九、部署

详见 [`docs/DEPLOY.md`](docs/DEPLOY.md)。要点：

- 需要 Node.js ≥ 20.11
- `npm run build && npm start` 即可单进程同时提供静态前端与 API
- 生产环境务必设置 `ACCOUNT_SECRET` 与 `TMAP_KEY`
- 建议在反向代理（Nginx / Caddy）终止 TLS，并配置 CORS 白名单

---

## 十、测试

详见 [`docs/TEST-CASES.md`](docs/TEST-CASES.md)。

```bash
npm test
# web:  26 项通过
# server: 10 项通过

npm run test:e2e   # 端到端交互验证（38 项，含零控制台错误校验）
```

覆盖：条件跳转、精准清理、停留天数上限、未录取替代路径、工作分支证书与风险、语言评估闭环、缓存、限流、内容审核、搜索降级、密钥不外泄、像素控件渲染。
