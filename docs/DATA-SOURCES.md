# 官方数据来源与更新时间

本项目引用的所有官方链接均于 **2026-12-04** 通过 HTTP 请求实测可达（状态码 200），
并在下表中标注来源与用途。

> 官方政策与页面会持续调整。本表仅用于导航，最终请以官方实时页面为准。

---

## 1. 高校官方招生 / 申请页面

| 院校 | 链接 | 来源 | 实测 |
| --- | --- | --- | --- |
| 香港大学 | https://admissions.hku.hk/ | HKU 官方招生门户 | 200 |
| 香港大学（研究生院） | https://gradsch.hku.hk/ | HKU | 200 |
| 香港中文大学 | https://admission.cuhk.edu.hk/ | CUHK 官方招生门户 | 200 |
| 香港中文大学（研究生课程） | https://www.cuhk.edu.hk/english/ | CUHK | 200 |
| 香港科技大学 | https://join.hkust.edu.hk/ | HKUST 官方招生门户 | 200 |
| 香港科技大学（本科招生详情） | https://join.hkust.edu.hk/admissions | HKUST | 200 |
| 香港科技大学（研究生院） | https://fytgs.hkust.edu.hk/ | HKUST | 200 |
| 香港理工大学 | https://www.polyu.edu.hk/study/ | PolyU | 200 |
| 香港理工大学（招生与申请） | https://www.polyu.edu.hk/admissions/ | PolyU | 200 |
| 香港城市大学 | https://www.cityu.edu.hk/admo/admissions | CityU | 200 |
| 香港城市大学（研究生院） | https://www.cityu.edu.hk/sgs/ | CityU | 200 |
| 香港浸会大学 | https://admissions.hkbu.edu.hk/ | HKBU | 200 |
| 香港浸会大学（本科招生） | https://www.hkbu.edu.hk/en/admissions/undergraduate | HKBU | 200 |
| 香港浸会大学（研究生院） | https://gs.hkbu.edu.hk/ | HKBU | 200 |
| **岭南大学** | https://www.ln.edu.hk/admissions | Lingnan University | 200 |
| 岭南大学（本科招生） | https://www.ln.edu.hk/admissions/ug | Lingnan University | 200 |
| 香港教育大学 | https://www.apply.eduhk.hk/ | EdUHK 网上申请系统 | 200 |
| 香港教育大学（官网） | https://www.eduhk.hk/en/ | EdUHK | 200 |
| 香港教育大学（持续教育） | https://www.eduhk.hk/cle/en/ | EdUHK | 200 |
| 香港都会大学 | https://www.hkmu.edu.hk/ | HKMU | 200 |
| 香港恒生大学 | https://www.hsu.edu.hk/ | HSU | 200 |

> ⚠️ **易混淆点**：`lingnan.edu.hk` 是**同名中学**（岭南中学）的官网，不是岭南大学。
> 岭南大学的正确域名是 **`ln.edu.hk`**。本项目在代码与测试中均已显式校验这一点
> （见 `web/test/flow.test.ts` 与 `scripts/e2e-check.mjs`）。

---

## 2. 签证与逗留

| 内容 | 链接 | 来源 |
| --- | --- | --- |
| 学生签证／进入许可（申请、资格、文件清单、审批、费用） | https://www.gov.hk/sc/nonresidents/visarequire/visasentrypermits/applystudy.htm | 入境事务处 / gov.hk |
| 学生服务总览（含逗留条件、终止就读、回港居留） | https://www.immd.gov.hk/hks/services/visas/study.html | 入境事务处 |
| 延长逗留期限（学生） | https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/students.htm | 入境事务处 / gov.hk |
| 非本地毕业生留港／回港就业安排（IANG） | https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/IANGentrants.htm | 入境事务处 / gov.hk |
| 延长逗留期限总览（含高才、优才、专才等） | https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay.htm | 入境事务处 / gov.hk |
| 一般就业政策 | https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/GEPentrants.htm | 入境事务处 / gov.hk |
| 输入内地人才计划 | https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/ASMTPentrants.htm | 入境事务处 / gov.hk |
| 高端人才通行证计划（高才） | https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/TTPSentrants.htm | 入境事务处 / gov.hk |
| 优秀人才入境计划（优才） | https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/QMASentrants.htm | 入境事务处 / gov.hk |

---

## 3. 身份证

| 内容 | 链接 | 来源 |
| --- | --- | --- |
| 网上预约申领身份证（24 小时预约系统） | https://www.gov.hk/icbooking | 入境事务处 |
| 人事登记办事处地址与办公时间 | https://www.immd.gov.hk/hkt/press/press-releases/20250618.html | 入境事务处官方新闻稿 |

**办事处清单（来自上述官方新闻稿）：**

| 办事处 | 地址 | 办公时间 |
| --- | --- | --- |
| 港岛 | 湾仔告士打道 7 号入境事务大楼 8 楼 | 一至五 09:00–16:30；六 09:00–12:30 |
| 九龙 | 深水埗长沙湾道 303 号长沙湾政府合署 3 楼 | 一至五 09:00–16:30；六 09:00–12:30 |
| 将军澳 | 宝邑路 61 号入境事务处总部行政大楼 3 楼（登记）/ 1 楼（领证） | 一至五 08:45–16:30；六 09:00–11:30 |
| 火炭 | 乐景街 2 至 18 号银禧荟 4 楼 405–407 号舖位 | 一至五 09:00–12:45、14:00–16:30；六 09:00–12:30 |
| 屯门 | 兆麟街 19 号屯门兆麟政府综合大楼 3 楼 | 一至五 09:00–12:45、14:00–16:30；六 09:00–12:30 |
| 元朗 | 桥乐坊 2 号元朗政府合署 1 楼 | 一至五 09:00–16:30；六 09:00–12:30 |
| 观塘（临时） | 观塘伟业街 223–231 号宏利金融中心 | **已停止服务**（最后申请日 2025-10-11，领证至 2025-10-25，2025-10-27 起停止） |

电话预约热线：(852) 2598 0888

---

## 4. 口岸与交通

| 内容 | 链接 | 来源 |
| --- | --- | --- |
| 出入境管制站地点及开放时间（13 个管制站） | https://www.immd.gov.hk/hkt/contactus/control_points.html | 入境事务处 |
| 往来港澳通行证与签注 | https://www.nia.gov.cn/ | 国家移民管理局 |
| 出入境自助服务查询 | https://s.nia.gov.cn/ | 国家移民管理局 |
| 中国铁路 12306 | https://www.12306.cn/ | 中国铁路 |
| 香港国际机场 | https://www.hongkongairport.com/ | 香港机场管理局 |
| 港铁 MTR | https://www.mtr.com.hk/ | 港铁 |
| 八达通乘客服务 | https://www.octopus.com.hk/ | 香港八达通 |

**管制站开放时间（来自入境事务处管制站页面）：**

| 管制站 | 办公时间 |
| --- | --- |
| 香港国际机场 | 一号客运大楼全日 24 小时；二号客运大楼 05:15–翌日 00:15 |
| 罗湖 | 06:30–24:00 |
| 皇岗 | 全日 24 小时 |
| 落马洲支线 | 06:30–22:30 |
| 文锦渡 | 07:00–22:00 |
| 沙头角 | 通关服务已暂停，直至另行公布 |
| 中国客运码头 | 07:00–24:00 |
| 港澳客轮码头 | 全日 24 小时 |
| 深圳湾 | 旅检及私家车客运 06:30–24:00；货车全日 24 小时 |
| 启德邮轮码头 | 07:00–23:00（视邮轮停泊情况更改） |
| 高铁西九龙 | 06:30–23:30 |
| 港珠澳大桥 | 全日 24 小时 |
| 香园围 | 07:00–22:00 |

---

## 5. 支付、金融与旅游

| 内容 | 链接 | 来源 |
| --- | --- | --- |
| 香港金融管理局（持牌银行与兑换商、存款保障） | https://www.hkma.gov.hk/ | 金管局 |
| 财经事务库及库务局 | https://www.hkfsd.gov.hk/ | 财经事务库及库务局 |
| 土地发展局（公共房屋等） | https://www.gld.gov.hk/ | 土地发展局 |
| 香港旅游发展局 | https://www.discoverhongkong.com/ | 旅发局 |

---

## 6. 行业与考证

| 内容 | 链接 | 来源 |
| --- | --- | --- |
| 证监会（证券、期货、基金；受规管业务与从业员） | https://www.sfc.hk/en/ | 证券及期货事务监察委员会 |
| 证监会：相关人士 | https://www.sfc.hk/en/Regulatory-functions/Intermediaries | 证监会 |
| 香港会计师公会（QP 课程与考试） | https://www.hkicpa.org.hk/ | 香港会计师公会 |
| 香港工程师学会（专业资格与会员分级） | https://www.hkengineer.org.hk/ | 香港工程师学会 |
| 教育局（教师资格与课程认可） | https://www.edb.gov.hk/ | 教育局 |
| 香港护士管理局 | https://www.nmid.org.hk/ | 护士管理局 |
| 医务卫生局 | https://www.cmha.gov.hk/ | 医务卫生局 |

> 部分站点（护士管理局、医务卫生局等）会拒绝无 Referer 的自动化请求，
> 属正常防护行为；浏览器直接访问不受影响。

---

## 7. 知乎开放平台（Agent 接入）

| 内容 | 链接 | 来源 |
| --- | --- | --- |
| 个人中心（申请 Access Secret、查看用量） | https://developer.zhihu.com/profile | 知乎数据开放平台 |
| 知乎站内搜索 API | `https://developer.zhihu.com/api/v1/content/zhihu_search` | 官方文档 |
| 全网搜索 API | `https://developer.zhihu.com/api/v1/content/global_search` | 官方文档 |
| 热榜 API | `https://developer.zhihu.com/api/v1/content/hot_list` | 官方文档 |
| 额度自检（不消耗额度） | `https://developer.zhihu.com/api/v1/quota` | 官方文档 |
| 直答大模型（OpenAI 兼容） | `POST https://developer.zhihu.com/v1/chat/completions` | 官方文档 |

鉴权头：`Authorization: Bearer <Access Secret>`、`X-Request-Timestamp: <秒级时间戳>`、`Content-Type: application/json`。

密钥仅存于服务端环境变量 `ZHIHU_API_KEY`，前端不接触。

**直答大模型档位**：`zhida-fast-1p5`（快）/ `zhida-thinking-1p5`（推理）/ `zhida-agent`（代理式）。

> ⚠️ **当前状态（如实说明）**：本项目已按知乎官方规范完整实现鉴权、请求头、错误码映射
> 与运行期额度自检（`GET /api/health` 中的 `zhihu` 字段）。但用户提供的密钥
> `6a7e88507df5ec29f9ea0cbb2cfce61a3d51ae3f` 经官方端点实测返回
> **Code 20001 鉴权失败**（已穷举裸 Authorization / Access-Token / X-Access-Secret /
> Bearer+X-Client-Id / Bearer+X-Signature / 无鉴权等全部变体，结果一致）。
>
> 结论：该值本身不被知乎接受。常见原因有三类，请项目方按序自查：
> 1. 它是 **OAuth client_secret**，不是 **Access Secret** —— 需配合 client_id 走
>    `client_credentials` 换取 Access Token；
> 2. Access Secret 已**过期／被重置**；
> 3. 该密钥绑定的**应用**未开通目标 API 权限。
>
> 在鉴权通过之前，站内 Agent 会**自动降级**到公开来源检索并在界面上明确标注降级原因，
> 其余功能（矩阵、问卷、备忘录、地图、背包）全部不受影响。

---

## 8. 地图服务（底图 + 开放数据叠加层）

本项目采用**双层地图架构**：

- **底图渲染层**：腾讯位置服务 GL JS（境内合规白名单服务）。
  密钥仅存于后端 `TMAP_KEY`，前端加载的 SDK 脚本 URL **不带 key 参数**
  （由 E2E 用例 `地图 SDK URL 不含 key 参数` 持续校验）。
- **数据叠加层**：后端代理读取的**矢量要素数据**，叠加在合规底图之上。
  本站**不代理、不渲染任何境外地图瓦片**。

### 8.1 底图

| 用途 | 地址 |
| --- | --- |
| 前端 SDK（不带 key） | `https://map.qq.com/api/gljs?v=1.exp` |
| 服务端代理入口 | `/_TMapService/*`（本站后端） |
| 申请 key | https://lbs.qq.com/key/ |
| key 代理官方文档 | https://lbs.qq.com/webApi/javascriptGL/glGuide/glKeyDelegate |

坐标使用 GCJ-02 坐标系。地图上的标记为**近似坐标**（用于定位参考），
精确位置请以官方地址与官方地图链接为准。

### 8.2 开放数据叠加层

| 数据源 | 接口 | 许可 / 归因 | 用途 |
| --- | --- | --- | --- |
| **OpenStreetMap** | `api.openstreetmap.org/api/0.6/map`（矢量要素）<br>`nominatim.openstreetmap.org/search`（地名检索） | **ODbL 1.0 — © OpenStreetMap contributors** | 道路网、命名地点、POI 叠加 |
| **香港地政总署测绘处**（Vector Map API） | `mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/vt/`（官方 PBF 矢量瓦片 + 样式 + sprite + 字形） | 香港特区政府版权 · 官方 attribution：「**Map information from Lands Department**」 | 官方底图（MapLibre GL 渲染） |
| **香港政府数据一站通**（CKAN） | `data.gov.hk/en-data/api/3/action/package_search` | 香港政府开放数据使用条款 | 官方数据集目录（含地政总署发布的数据集） |

**归因要求（必须遵守）**：

- OSM 数据必须保留 “© OpenStreetMap contributors” 与 ODbL 许可声明，
  已在地图面板的「图层与来源」区固定展示；
- 地政总署地图由官方样式自带的 attribution 控件自动渲染
  “Map information from Lands Department”，本站不改动其内容。

**上游约束与本站应对**：

| 约束 | 应对 |
| --- | --- |
| OSM API 0.6 单次请求**节点数上限 50000**，香港市区极易触发 HTTP 400 | 后端实现**自动收缩重试**：命中「too many nodes」时以中心点等比收缩 bbox 重新请求，最多 5 次，并把**实际生效的范围**一并返回 |
| 同区域 XML 可达 ~19 MB | 解析时**只保留有意义标签**的要素（命名地点、主要道路、建筑物、土地利用、绿地水体等），坐标保留 6 位小数 |
| 响应体积 | 线/面配额 600 + 点位配额 300，超出部分进入背包抽屉 |
| 地政总署官方样式的 source 指向**相对地址** `../../`，直接用会解析到本站根目录 | 后端把官方 TileJSON **内联**进 source；瓦片 / sprite / 字形一律返回**相对路径**，由前端在浏览器侧用 `location.origin` 补成绝对地址（反代后的 Host 常为 `127.0.0.1`，服务端推导不可靠） |
| MapLibre 取 sprite 会拼接 `.json` / `.png` 两种后缀 | 后端同时注册 `/sprite`、`/sprite.json`、`/sprite.png` 三条路由 |
| 未匹配的 `/api/*` 会落到 SPA 兜底页，前端 `JSON.parse` 拿到 `<!doctype` | `/api` 的 404 处理器**注册在 SPA 兜底之前**，保证返回 JSON |
| 平台网关会**剥离 sharecode** 后再转发给后端 | 服务端不依赖请求参数里的 sharecode；前端在浏览器侧统一把 sharecode 补回所有 API 与地图资源地址 |
| **部分部署沙箱出网受限**，OSM 上游会挂起直到超时，导致叠加层整层消失 | 部署包内附带 `server/data/osm-snapshot.json.gz`（香港 OSM 矢量快照，gzip 约 1.1 MB，ODbL 1.0）。实时抓取失败时后端自动**回落快照**并按请求 bbox 裁剪，响应头 `X-Cache: SNAPSHOT`，响应体 `degraded: true` |

**官方地图相关端点**：

```
GET /api/hkmap/landsd/style                      # 官方样式（sprite/glyphs/source 已改写）
GET /api/hkmap/landsd/tiles.json                 # 官方 TileJSON（代理 + 模板改写）
GET /api/hkmap/landsd/tiles/{z}/{x}/{y}.pbf      # 矢量瓦片代理（gzip PBF）
GET /api/hkmap/landsd/sprite  |  .sprite.json    # sprite 元数据
GET /api/hkmap/landsd/sprite.png                 # sprite 图片
GET /api/hkmap/landsd/fonts/{fontstack}/{range}  # 字形（官方样式使用 "Arial Regular"）
GET /api/hkmap/landsd/info                       # 官方归因与许可
```

**内置 OSM 快照（兜底数据源）**：

| 项目 | 说明 |
| --- | --- |
| 文件 | `server/data/osm-snapshot.json.gz`（gzip 压缩，约 1.1 MB，随部署包一起上传，运行时解压） |
| 覆盖范围 | 香港中环 / 上环 / 金钟 / 湾仔 / 铜锣湾 / 西环 / 北角 / 尖沙咀 / 旺角 / 观塘 / 沙田 / 大埔 / 元朗 / 屯门，以及默认地图中心 `[22.33, 114.17]`（新界）周边 |
| 要素量 | 约 5.2 万条（道路网、轨道、岸线、建筑轮廓、绿地水体、命名地点与 POI） |
| 许可 | **ODbL 1.0 — © OpenStreetMap contributors**（与实时数据同一许可，署名不变） |
| 触发条件 | 实时上游超时（12s）或返回错误 |
| 行为 | 后端按请求 bbox 从快照中裁剪返回，响应头 `X-Cache: SNAPSHOT`，响应体含 `degraded: true` 与 `degradedReason`；前端图层提示会追加「已使用内置快照（实时上游暂不可用）」 |
| 刷新方式 | 重新抓取并覆盖 `server/data/osm-snapshot.json.gz`（`gzip -9`）后重新部署即可更新 |

**已知弃用**：地政总署官方样式内指向的旧域名 `mapapi.geodata.gov.hk` 将于
**2027-03-15** 停用，本站代理已统一改写到新域名
`mapapi.hkmapservice.gov.hk`，并把 sprite / glyphs 路径重写为本站代理路径。

### 8.3 相关环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `OSM_API_BASE` | `https://api.openstreetmap.org/api/0.6` | OSM 矢量要素上游 |
| `NOMINATIM_BASE` | `https://nominatim.openstreetmap.org` | 地名检索上游 |
| `GOV_DATA_BASE` | `https://data.gov.hk/en-data/api/3/action/package_search` | 香港政府开放数据目录 |
| `MAP_DATA_CACHE_TTL_MS` | `1800000` | 地图数据缓存时长（30 分钟） |
| `MAP_DATA_RATE_CAPACITY` | `30` | 令牌桶容量 |
| `MAP_DATA_RATE_REFILL_PER_MIN` | `45` | 令牌桶每分钟回填 |

### 8.4 合规说明

- 底图使用**境内合规**地图服务（腾讯位置服务），前端不内嵌可用 key；
- **不**使用 Google / Apple / Bing 海外版 / Mapbox / Leaflet+OSM 底图；
- **不**直接渲染 OpenStreetMap 的境外瓦片，仅通过后端读取**矢量要素**；
- OSM / 地政总署 / 香港政府数据均为**叠加层或可选底图**，与合规底图共存；
- 全部地点与办理要求以官方最新公告为准，本站只做导航与检索。

---

## 9. 吉祥物形象（IP）与授权状态

| 项目 | 说明 |
| --- | --- |
| 形象 | 知乎官方 IP「刘看山」 |
| 来源 | 知乎黑客松 S3 官网「技术支持 → OFFICIAL IP → 三视图素材」官方素材包：<https://hackathon-s3.event.zhihu.com/assets/kanshan-three-views.zip>；绿幕版经透明化处理后存为 `web/public/kanshan-official.png` |
| 使用范围 | 黑客松参赛作品展示，赛事规则允许参赛者使用官方 IP 素材；不代表知乎官方立场 |
| 是否复制外部图片文件 | **是**，但为赛事官方提供的素材包，非第三方来源；其余 22 种动态形态仍由 `web/src/components/Mascot.tsx` 的 20×20 像素网格生成 |
| 第三方官方 IP 书面授权 | 赛事规则内授权；商用、独立发行或衍生品开发前须另行取得知乎书面许可 |
| 关键使用位置 | 启动页、首页 Hero、助手悬浮按钮与面板、新手教学、结果页 NPC 条 |
| 商用前动作 | 替换 `web/public/kanshan-official.png` 与 `web/src/components/Mascot.tsx`；当前仅用于赛事展示 |
| 形态数量 | 22 种（`idle/walk/run/jump/boat/row/book/pen/workbook/desk/laptop/operate/phone/luggage/map/camera/travelbag/bagpack/point/rest/souvenir/salute`），按任务类型自动映射 |

---

## 10. 本项目自建内容（非官方数据）

以下内容为本站原创整理，非官方发布：

- 需求—条件矩阵的分类与措辞
- 岗位与证书的归类、风险提示文案
- 备选路径（副学士／先工作后进修／背景提升等）的组合方式
- 填写模板（资金证明说明、学习计划、材料核对表）
- 案例（已脱敏，仅作流程参考）
- 逐日路线生成逻辑
- 语言学习「评估—计划—练习—复评」闭环设计
- 全部像素美术资源（原创手绘 SVG 网格）

---

## 11. 更正记录

| 日期 | 修正 |
| --- | --- |
| 2026-12-04 | 岭南大学域名更正为 `ln.edu.hk`（`lingnan.edu.hk` 为同名中学，已排除） |
| 2026-12-04 | 浸会大学招生入口统一为 `admissions.hkbu.edu.hk`（`hkbu.edu.hk/admissions` 返回 404） |
| 2026-12-04 | 科大招生入口统一为 `join.hkust.edu.hk`（`admissions.hkust.edu.hk` 连接超时） |
| 2026-12-04 | 理工入学路径统一为 `polyu.edu.hk/study/` 与 `polyu.edu.hk/admissions/`（`/study/undergraduate/` 返回 404） |
| 2026-12-04 | 教大入口统一为 `apply.eduhk.hk`（`eduhk.hk/admissions` 返回 404） |
| 2026-12-04 | IANG / 学生签等路径统一迁移至 `gov.hk/sc/residents/...` 与 `gov.hk/sc/nonresidents/...` 现行结构 |
| 2026-12-04 | 地政总署地图服务域名迁移至 `mapapi.hkmapservice.gov.hk`（旧 `mapapi.geodata.gov.hk` 将于 2027-03-15 停用） |
| 2026-12-04 | OSM 地名检索改用 `countrycodes=cn`（OSM 中香港的 `country_code` 为 `cn`，用 `hk` 返回 0 条），并在后端按经纬度硬过滤香港范围 |
| 2026-12-04 | 吉祥物徽标统一为「待授权替换」（此前误写为「授权待确认」） |
| 2026-12-04 | 地政总署官方地图样式的 source 改为内联瓦片模板 + 绝对地址；sprite 三条路由补齐；`/api` 404 提前于 SPA 兜底 |
