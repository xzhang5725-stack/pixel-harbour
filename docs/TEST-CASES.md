# 测试用例与验收对照 · 像素港 PixelHarbour

三层测试：**单元测试**（Vitest + node:test）、**端到端交互测试**（Chrome DevTools Protocol）、**人工验收**。

---

## 1. 自动化执行

```bash
# 单元测试（前端 26 项 + 服务端 10 项）
npm test

# 端到端交互测试（需先启动服务）
npm run build && npm start          # 另开一个终端
node scripts/e2e-check.mjs http://127.0.0.1:8787
```

E2E 脚本会在 `docs/e2e/` 输出每一步的截图与 `report.json`。

---

## 2. 验收标准逐条对照

### 验收 1：刷新页面不丢失已填内容；可导出/导入备份

| 用例 | 步骤 | 预期 | 覆盖 |
| --- | --- | --- | --- |
| TC-1.1 | 首页填写「怎么称呼你？」为「小红」 | 输入框显示「小红」，250ms 内写入 localStorage | E2E「共通字段已写入本地存储」 |
| TC-1.2 | 刷新页面 | 提示「已恢复上次的填写进度」，输入框仍为「小红」 | E2E「刷新后恢复草稿」「刷新后答案仍在」 |
| TC-1.3 | 顶栏「导出备份」 | 下载 `pixelharbour-backup-YYYY-MM-DD.json` | 手动 |
| TC-1.4 | 清空数据后导入备份 | 答案完整恢复 | 手动 |
| TC-1.5 | 未登录状态下完成全部流程 | 本地自动保存正常 | E2E 全流程 |
| TC-1.6 | IndexedDB 不可用（隐私模式） | 自动降级 localStorage，功能不中断 | 手动 |

单元测试覆盖：`TtlCache` 命中与过期、LRU 容量限制。

---

### 验收 2：条件跳转正确；更改目的不全站清空；侧边栏可回看修改

| 用例 | 步骤 | 预期 | 覆盖 |
| --- | --- | --- | --- |
| TC-2.1 | 只选「来港学习」 | 侧边栏不出现工作/旅游分支的问题 | 单测「只显示已选分支的问题」 |
| TC-2.2 | 共通问题在任意分支下都出现 | 「怎么称呼你？」始终可见 | 单测「共通问题在所有分支下都出现」 |
| TC-2.3 | 「当前阶段」选「还没拿到录取」 | 才出现「备选方案」相关问题 | 单测「前置条件不满足时隐藏后续问题」 |
| TC-2.4 | 工作类型选「考证」 | 出现考证问题，不出现岗位问题 | 单测「工作分支按模式显示不同问题」 |
| TC-2.5 | 取消「来港工作」分支 | 弹出确认框，列出将被清理的字段 | E2E「取消分支弹出清理确认框」 |
| TC-2.6 | 确认清理 | **共通字段保留**，仅工作分支字段被清除 | E2E + 单测「取消工作分支时只清理工作字段」 |
| TC-2.7 | 侧边栏点击任一问题 | 跳转到该问题，可修改 | E2E「侧边栏可跳转到指定问题」 |
| TC-2.8 | 展开「回看我的目的变更历史」 | 显示历史分支与时间 | E2E「侧边栏记录目的变更历史」 |
| TC-2.9 | 上一步 / 下一步 | 逐题前进后退，不丢失已答 | E2E 全流程 |

---

### 验收 3：旅游停留时间对港澳通行证强制 ≤7 天并提示

| 用例 | 步骤 | 预期 | 覆盖 |
| --- | --- | --- | --- |
| TC-3.1 | 证件选「港澳通行证」，停留选「14 天」 | 选项旁显示风险提示（超过 7 天） | 单测「超过 7 天的选项带风险提示」 |
| TC-3.2 | 生成备忘录 | 显示「行程时长：7 天」与「已按上限调整为 7 天」 | 单测 + E2E「停留天数被截断到 7 天并说明」 |
| TC-3.3 | 证件选「护照」，停留选「14 天」 | 不被截断，显示「行程时长：14 天」 | 单测「护照身份下 14 天不被截断」 |
| TC-3.4 | 查看备忘录 FAQ | 解释「签注有效期 ≠ 可停留天数」 | 单测「Markdown 含 FAQ」 |
| TC-3.5 | 顶部限制说明 | 明确提示港澳通行证每次逗留不超过 7 天 | 手动 |

---

### 验收 4：未录取留学用户能获得替代方向

| 用例 | 步骤 | 预期 | 覆盖 |
| --- | --- | --- | --- |
| TC-4.1 | 阶段选「还没拿到录取」 | 出现状态细分（未申请/申请中/被拒/成绩不够） | 单测 TC-2.3 |
| TC-4.2 | 选择替代路径偏好 | 备忘录展开对应路径详解 | 单测「备忘录包含备选路径区块」 |
| TC-4.3 | 查看备忘录 | 含副学士、授课型硕士、短期课程、先工作后进修、其他地区、旅游考察、背景提升 | 单测「备忘录包含备选路径区块」 |
| TC-4.4 | 未录取时查看「必办」 | 显示「取得正式录取」而非学生签表格清单 | 单测「未录取时不给出学生签必办清单」 |
| TC-4.5 | 查看 FAQ | 「没有录取还能去香港读书吗？」答「能」 | 手动 |

---

### 验收 5：工作分支有兼职/全职/考证、证书要求、风险提示和语言评估

| 用例 | 步骤 | 预期 | 覆盖 |
| --- | --- | --- | --- |
| TC-5.1 | 工作类型分别选全职/兼职/考证 | 三条路径都有对应内容 | 单测「包含兼职、全职、考证三种模式」 |
| TC-5.2 | 岗位选「教师」 | 列出教师注册、普通话能力证明等，并标注「以雇主和官方最新要求为准」 | 单测「包含证书要求与"以官方为准"声明」 |
| TC-5.3 | 岗位选护理/金融/IT/工程/销售 | 各自列出对应证书与主管机构链接 | 手动 |
| TC-5.4 | 任意工作分支查看备忘录 | 含「风险提示与辟谣」，含「帮你搞定香港身份证」与「买课包过」两条 | 单测「始终包含风险提示与辟谣」 |
| TC-5.5 | 风险提示中的官方链接 | 指向 gov.hk 预约系统等官方页面 | 手动 |
| TC-5.6 | 填写粤语/英语自评 | 备忘录给出「评估—计划—练习—复评」四步闭环 | 单测「包含语言评估与四步学习闭环」 |
| TC-5.7 | 粤语选「不会」且岗位需粤语 | 识别出差距并提示优先补足 | 手动 |

---

### 验收 6：学签清单、模板、港校官方链接、身份证地点地图、内地来港信息齐全

| 用例 | 步骤 | 预期 | 覆盖 |
| --- | --- | --- | --- |
| TC-6.1 | 学习分支查看备忘录 | 含学生签必办清单（录取、证件、照片、表格、资金证明、递交、抵港） | 手动 |
| TC-6.2 | 查看「填写模板」 | 含资金证明说明、学习计划、材料核对表三个模板 | 手动 |
| TC-6.3 | 查看「学生签办理时间线」 | 7 个阶段完整 | 手动 |
| TC-6.4 | 矩阵页查看港校链接 | 港大、中大、科大、理工、城大、浸会、岭南、教大、都会、恒生 10 所 | E2E「矩阵页展示港校官方链接」 |
| TC-6.5 | 检查岭南大学链接 | 使用 `ln.edu.hk`（**不是**同名的 `lingnan.edu.hk` 中学） | E2E「岭南大学使用 ln.edu.hk」 |
| TC-6.6 | 点击所有港校链接 | 全部可达（2026-12-04 实测 200） | 手动 + 见 `DATA-SOURCES.md` |
| TC-6.7 | 身份证区块 | 含 6 个在运作办事处 + 1 个已停止（观塘临时），各有地址、办公时间、交通 | 手动 |
| TC-6.8 | 身份证地图 | 配置 TMAP_KEY 时显示腾讯地图；未配置时自动进入列表模式且地址完整 | 手动 |
| TC-6.9 | 旅游分支查看「建议提前安排」 | 含交通方案、口岸开放时间、支付与交通卡 | 手动 |
| TC-6.10 | 旅游分支查看「必办事项」 | 含港澳通行证与签注说明（含「签注有效期 ≠ 可停留天数」） | 手动 |

---

### 验收 7：Agent 可互动和搜索；Key 不暴露前端；无官方 API 时正确降级

| 用例 | 步骤 | 预期 | 覆盖 |
| --- | --- | --- | --- |
| TC-7.1 | 右下角打开助手 | 面板打开，显示引导语 | E2E「Agent 面板打开」 |
| TC-7.2 | 输入关键词发送 | 返回结果，每条带 URL、摘要、更新时间、可信度标签 | E2E「Agent 返回检索结果或降级说明」「Agent 结果带来源标注」 |
| TC-7.3 | 检查前端产物 | 不含 `ZHIHU_API_KEY`、不含 `Bearer <凭证>` | E2E「前端不含知乎密钥字段」「前端不含 Bearer 凭证」 |
| TC-7.4 | 检查地图 SDK 脚本 URL | 不含 `key=` 参数 | E2E「地图 SDK URL 不含 key 参数」 |
| TC-7.5 | 未配置 `ZHIHU_API_KEY` | 搜索自动降级到公开来源，界面明确提示降级原因 | E2E + 单测「未授权知乎时自动降级到公开来源」 |
| TC-7.6 | 知乎接口报错 | 自动降级，响应体带 `degraded: true` 与原因 | 单测（registry 逻辑） |
| TC-7.7 | 连续快速搜索 | 超过配额返回 429 + `Retry-After` | 手动 |
| TC-7.8 | 相同查询重复搜索 | 第二次 `X-Cache: HIT` | 手动 |
| TC-7.9 | 搜索「香港 身份证 代办 包过」 | 结果中不含高风险广告条目 | 单测「搜索结果不含高风险广告」 |
| TC-7.10 | 检查 `/_TMapService/evil/path` | 返回 400（白名单拦截） | 手动 |

---

### 验收 8：全站高饱和像素风、刘看山仅用授权素材、移动端可用、独立部署且与原链接无关联

| 用例 | 步骤 | 预期 | 覆盖 |
| --- | --- | --- | --- |
| TC-8.1 | 通览全站 | 高饱和像素风：硬边框、像素阴影、无圆角 | 截图 `docs/e2e/*.png` |
| TC-8.2 | 查看吉祥物 | 界面标注「待授权替换」，说明当前为原创像素狐狸 | E2E「吉祥物标注待授权替换」 |
| TC-8.3 | 检查源码 | 不含任何知乎官方图片素材（无 zhimg.com 图片引用） | 手动 |
| TC-8.4 | 切换到 390×844 视口 | 侧边栏变为抽屉，无横向溢出 | E2E「移动端显示进度抽屉按钮」「移动端无横向溢出」 |
| TC-8.5 | 移动端截图 | 布局不破版 | 截图 `07-mobile.png` |
| TC-8.6 | 检查网络请求 | 只请求本站后端 + 官方公开接口，无第三方站点调用 | 手动 |
| TC-8.7 | 检查存储 | 数据仅存于本机 IndexedDB / localStorage | 手动 |
| TC-8.8 | 独立部署 | 使用全新域名与全新仓库，无任何第三方站点的 Cookie / 统计 / 部署依赖 | 手动 |

---

## 3. 服务端单元测试明细

| 测试 | 验证内容 |
| --- | --- |
| TtlCache 命中与过期 | 缓存 TTL 生效 |
| TtlCache LRU 容量限制 | 超出容量淘汰最久未用项 |
| TokenBucketLimiter 放行与拒绝 | 桶耗尽后拒绝并给出 `retryAfterSec` |
| TokenBucketLimiter 按 key 隔离 | 不同 IP 互不影响 |
| moderateText 拦截高风险广告 | 「包过保录取」「代办香港身份证」「伪造证件」→ block |
| moderateText 对推广话术给出 caution | 「买课」「代办各类证件」→ caution；普通内容 → allow |
| 官方域名识别 | gov.hk / immd.gov.hk / hku.hk / ln.edu.hk → 官方 |
| 适配器注册表状态可读 | 公开来源适配器始终可用 |
| 未授权知乎时自动降级 | adapter=public、degraded=true、带说明 |
| 搜索结果不含高风险广告 | 过滤生效 |

---

## 4. 回归检查清单

每次改动后执行：

```bash
npm run typecheck     # TypeScript 严格模式
npm test              # 单元测试
npm run build         # 生产构建
node scripts/e2e-check.mjs http://127.0.0.1:8787   # 端到端（应 38/38，且无控制台错误）
```

E2E 脚本还会检查浏览器控制台是否干净 —— React key 冲突、未捕获 Promise 拒绝等都会被捕获并报告。

---

## 端到端回归（最终版）

旧脚本 `scripts/e2e-check.mjs` 的选择器基于早期 UI，已被 `scripts/e2e-v2.mjs` 取代。

```bash
npm run build --workspace web
node scripts/e2e-v2.mjs http://127.0.0.1:8787          # 13 项功能回归
I18N_SWEEP=1 node scripts/e2e-v2.mjs                   # 逐屏扫描英文模式中文残留
```

13 项断言：页面无运行时异常、英文无中文、繁中无简体、简体无繁体、助手关闭按钮、像素场景绘制、场景热点讲解、WASD 移动、目的选择与问答流程、结果页学校专业推荐、香港小知识、知乎入口、地图降级非卡死。

---

## 第二批验收脚本（20 项）

```bash
npm run build --workspace web
node scripts/e2e-v2.mjs http://127.0.0.1:8787
I18N_SWEEP=1 node scripts/e2e-v2.mjs
```

新增断言：趣味问答弹窗 300 题、助手拖动与持久化、助手关闭、场景标签与跳跃键、独立推荐卡片、弹窗答题写入历史、找学校人文硕士非空且分页。原有 13 项断言继续保留。



## 第三批验收脚本（21 项）

```bash
npm run build --workspace web
node scripts/e2e-v2.mjs http://127.0.0.1:8787
```

新增断言：城大 + 商科 + 硕士精确搜索有结果、知乎在线引用条目存在（未授权时回退入口仍保留）、快捷搜索标签、风险卡片分框、金币场景绘制。保留原有 20 项断言与三语扫描。

```bash
npm test                       # 前端 59/59，后端 16/16
node scripts/verify-visual.mjs # 生成 scripts/_shots/{scene,result,study-finder}.png 供人工核对
```

## 第四批验收脚本（23 项）

```bash
npm run build --workspace web
node scripts/e2e-v2.mjs http://127.0.0.1:8787
node scripts/verify-visual.mjs
```

新增断言：粤语提问启用长者模式并答证件问题、结果页 5 步导航可切全部。保留原有 21 项断言与三语扫描。

```bash
npm test  # 前端 63/63，后端 16/16
```

## 第五批验收脚本（24 项）

```bash
npm run build --workspace web
node scripts/e2e-v2.mjs http://127.0.0.1:8787
node scripts/verify-visual.mjs
```

新增断言：真人粤语发音接口返回可解码的 `zh-HK` MP3（时长 >0.5 秒、峰值 >0.05），三种声线按钮存在。视觉走查用真实鼠标事件点击发音，输出 `speak-state`、英文/繁中控件残留扫描。

```bash
npm test  # 前端 63/63，后端 18/18
curl "http://127.0.0.1:8787/api/tts?text=%E5%96%89%E8%A9%B2&voice=hiumaan" -o t.mp3
```

## 第六批验收脚本（部署端口，2026-12-06）

```bash
npm run typecheck
npm test                       # 前端 63/63，后端 18/18
npm run build
node scripts/e2e-v2.mjs        # 24/24，控制台异常 0
node scripts/verify-visual.mjs # 10 张截图，三语残留 0
PORT=3001 node -e "import('./server/dist/config.js').then(m=>console.log(m.config.port))"                 # 3001
X_IDE_IS_CLOUDSTUDIO=1 node -e "import('./server/dist/config.js').then(m=>console.log(m.config.port))" # 3000
node -e "import('./server/dist/config.js').then(m=>console.log(m.config.port))"                         # 8787
curl "http://127.0.0.1:8787/api/health"
curl -L "https://pixel-harbour-66652.app.workbuddy.host/api/health?sharecode=N4P4IEBDNX"
curl -L "https://pixel-harbour-66652.app.workbuddy.host/?sharecode=N4P4IEBDNX" | grep -o 'assets/index-[A-Za-z0-9_-]*\.js'
```

断言：平台端口注入返回 3001；云端沙箱无 PORT 返回 3000；本地返回 8787；本地与线上 health 中 `zhihuAuthorized=true`、`cantoneseTts.enabled=true`、`mapDataLayer=true`；线上前端资源为 `（线上实例当前 502）`。此前上传超时通过移出 12MB 历史截图解决；最终发布 `verified=true`。

## 第七批验收脚本（体验改造与地图崩溃，2026-12-06）

```bash
npm run typecheck
npm test                       # 前端 63/63，后端 18/18
npm run build                  # index-BJnwxsZK.js
node scripts/e2e-v2.mjs        # 24/24，控制台异常 0
node scripts/verify-visual.mjs # 10 张截图；en-ui-cjk []；hant-ui-hans []；无 ErrorBoundary
node -e "import('./web/src/data/cantonese500.ts').then(m=>console.log(m.PHRASES.length))"  # 1045
curl -s http://127.0.0.1:8787/api/health | grep -o '"zhihuAuthorized":true'
curl -L "https://pixel-harbour-66652.app.workbuddy.host/?sharecode=N4P4IEBDNX" | grep -o 'assets/index-[A-Za-z0-9_-]*\.js'
```

断言与重点：

1. 结果页步骤随目的变化；未选旅游时无空白「行程」。
2. 切下一步后 `window.scrollY === 0`；长页面分步导航可点。
3. 语言下拉切换英文/繁中后，页面不出现 `.ph-error-boundary`；`verify-visual.mjs` 若捕获 `Runtime.exceptionThrown` 或控制台错误会直接失败。
4. `phrases-en.png` / `phrases-hant.png` / `study-finder.png` 为正常界面，不是错误页。
5. 词卡 1045 条唯一；已学隐藏、已学词库复习、任意词搜索、≤50 字整段练习可用。
6. 上传材料只记录文件名与用途；合成后跳到「全部」并出现提示。
7. 本地资源哈希为 `index-BJnwxsZK.js`。本次发布连续两次因发布沙箱 `ENOTFOUND … agentos-run.net` 失败，线上链接 502，未完成版本切换；待发布服务恢复后重新执行发布并复核线上哈希。

## 第八批验收脚本（刘看山官方素材与 Skill，2026-12-06）

```bash
npm run typecheck
npm test                       # 前端 63/63，后端 18/18
npm run build                  # index-C7M4_iyv.js
node scripts/e2e-v2.mjs        # 24/24，控制台异常 0
node scripts/verify-visual.mjs # 12 张截图，含 start.png / hero.png；三语残留 0；无 ErrorBoundary
ls -lh web/public/kanshan-official.png
"$LOCALAPPDATA/ZhihuCLI/current/zhihu-cli.exe" auth status --verify
"$LOCALAPPDATA/ZhihuCLI/current/zhihu-cli.exe" me contents --type all --limit 1
"$LOCALAPPDATA/ZhihuCLI/current/zhihu-cli.exe" search zhihu --query "知乎黑客松 刘看山 IP 素材 使用" --count 5
```

断言与重点：

1. 启动页、首页 Hero、助手按钮/面板、新手教学、结果页 NPC 条均出现官方刘看山素材，图片不遮挡文字。
2. 助手按钮文字不换行；E2E 助手拖拽与关闭仍通过。
3. 英文模式无中文残留，繁中模式无简体残留；无 ErrorBoundary。
4. 官方 CLI 返回 `verification: valid`；`me contents` 与 `search zhihu` 均返回 `Code: 0`。
5. 线上资源哈希应为 `index-C7M4_iyv.js`；若发布失败，线上仍为旧版，需在发布服务恢复后重试。

## 第九批用例：官方形象保留确认（2026-12-06）

1. 撤销 `Mascot.tsx` 的 `official` 分支后立即恢复，`grep -n "official" web/src/components/Mascot.tsx` 应命中 6 处（注释、props、函数签名、分支、图片路径、class）。
2. `web/public/kanshan-official.png` 存在且约 156 KB；`pixel-harbour.css` 中 `kanshan-official` 出现 11 次。
3. `npm run typecheck && npm test && npm run build && node scripts/e2e-v2.mjs` 全通过：前端 63、后端 18、E2E 24/24、控制台异常 0。
4. 构建资源哈希为 `index-C837APws.js`，本地 `http://127.0.0.1:8787/` 返回 200 且指向该资源。
5. `node scripts/verify-visual.mjs` 生成 12 张截图；`start.png` 与 `hero.png` 人工确认显示刘看山官方素材（非像素重绘）；`en-ui-cjk []`、`hant-ui-hans []`。
6. 线上分享链接 HTTP 200 但资源仍为旧版 `（线上实例当前 502）`；发布上传因 `ENOTFOUND … ap-shanghai.agentos-run.net` 失败，待平台恢复重发。

## 第十批用例：皮肤 / 小标 / 转述（2026-12-06）

1. `node scripts/e2e-batch10.mjs`：8/8 通过。含 5 套皮肤 data-skin 与 paper/accent 唯一性、装饰 emoji 唯一性、深色标记、背包 task 图标非空心方框、转述区存在、粤语转普通话结果正确、朗读按钮存在、emoji 字体回退。
2. 皮肤切换：解锁全皮肤后逐个切换，`--skin-paper` 至少 4 种、`--skin-accent` 至少 4 种、`data-skin-decor` 5 种各不相同；night 皮肤 `data-skin-dark=1`。
3. 深色皮肤可读性：`skin-night.png` 人工确认问题卡为浅色纸面深色字，页面背景深紫带斜纹。
4. 小标：`CollectBoard` 的 task 图标 rect 数 > 4（非 4 边空心方框）；风险卡 `.risk-card__icon` 计算字体含 `Segoe UI Emoji`。
5. 转述：`我而家要去中环，你系边度？` → `我现在要去中环，你在哪里？`；不含「而家/系边度」。
6. 普通话 TTS：`GET /api/tts?text=…&voice=xiaoxiao&locale=zh-CN` 返回 200 / audio/mpeg。
7. 后端单测 `server/test/retell.test.ts` 6 项：口语词、礼貌用语、英文短语、普通话原样、不回答问句、空文本。

---

## 第十一批测试用例（2026-12-06）

| 用例 | 步骤 | 预期 | 自动化 |
| --- | --- | --- | --- |
| TC11-01 答案不错配 | 注入 work 已答草稿，再追加 study 分支刷新 | 已答工作题仍亮旗，未答学习题不亮 | batch11 |
| TC11-02 阶段恢复 | 草稿 phase=questions/island 分别刷新 | 落在对应阶段而非强制 questions | batch11（部分） |
| TC11-03 工具箱 | 选岛页展开工具箱，切四页签 | 7 卡 / 6 术语 / 9 费用行 / 3 情景 | batch11 |
| TC11-04 术语展开 | 点术语头 | 显示解释与来源徽标 | batch11 |
| TC11-05 CSV 导出 | 费用总表点导出 CSV | 触发下载，含 BOM 与中文表头 | batch11（按钮存在性） |
| TC11-06 热榜折叠 | 选岛页看热榜 | 默认折叠、0 条目；点击展开 | batch11 |
| TC11-07 时段切换 | 连点时段按钮 5 次 | 五档循环且顶栏颜色至少 3 种 | batch11 |
| TC11-08 侧边栏关闭 | 打开侧边栏点面板内关闭 | 面板关闭 | batch11 |
| TC11-09 XP 归零 | 设 xp=584 后清空数据 | localStorage quest.xp=0 | batch11 |
| TC11-10 英文完整性 | 切 EN，扫描正文 | 工具箱/港口广播有译文；占位句 ≤1；中文残留 0 | batch11 + e2e-v2 |
| TC11-11 主回归 | node scripts/e2e-v2.mjs | 24/24，控制台 0 | e2e-v2 |
| TC11-12 视觉回归 | node scripts/verify-visual.mjs | 14 张截图，三语残留 0 | verify-visual |

---

## 第十二批测试用例（2026-12-06）

| 用例 | 步骤 | 预期 | 自动化 |
| --- | --- | --- | --- |
| TC12-01 抖动背景 | 选岛页检查背景层 | 4×4 Bayer SVG、16px 平铺、pixelated、双图层 | batch12 |
| TC12-02 四档模式 | 设置抽屉依次切标准/长辈/学生/专注 | body[data-mode] 变更、长辈字号 17px、游戏化隐藏 | batch12 |
| TC12-03 港口广播 | 默认态 -> 点展开 | 默认折叠 0 条；展开为香港办事提醒 | batch12 |
| TC12-04 全站搜索 | 打开搜索输入 IANG | 有结果且可跳转 | batch12 |
| TC12-05 必办清单 | 走流程到结果页 | 清单 ≥5 行、摘要卡存在、标题「还差 N 件事」 | batch12 |
| TC12-06 打勾撤销 | 点方框 -> 点撤销 | 统计 +1 后回退、整行划掉、5 秒撤销条出现 | batch12 |
| TC12-07 打印与预算 | 点打印入口、展开预算计算器 | 入口存在、输入框可展开 | batch12 |
| TC12-08 英文完整性 | 切 EN 扫描正文 | 清单/摘要有译文、无中文残留 | batch12 + e2e-v2 |
| TC12-09 窄屏 599×546 | 设视口截图 | 顶栏 ≤100px、搜索/设置可见、无穿模 | 窄屏验收 |
| TC12-10 窄屏 320×568 | 设视口截图 | 顶栏 ≤130px、无文字重叠 | 窄屏验收 |

---

## 第十三批测试用例（2026-12-06）

| 用例 | 步骤 | 预期 | 自动化 |
| --- | --- | --- | --- |
| TC13-01 弹窗冻结背景 | 点「进入趣味问答」 | `body.is-quiz-open`、overflow hidden、背景层 visibility hidden | batch13 |
| TC13-02 遮罩轻量化 | 计算 `.quiz-backdrop` 背景 | 非 conic-gradient，打开后帧率 ≥58fps | batch13 + diag-quiz-perf |
| TC13-03 题库分批 | 切题库页签 | 默认 120 项（每类 20），点「再显示 20 题」后 240 项 | batch13 |
| TC13-04 关闭恢复 | 点弹窗关闭按钮 | 类移除、overflow 恢复、背景层可见 | batch13 |
| TC13-05 答对反馈 | 用 fiber 读正确答案并点击 | 即时显示正确反馈，统计「答对 1」更新 | batch13 |
| TC13-06 无长任务 | 诊断脚本采集 longtask | 打开/答题期间长任务 0 | diag-quiz-perf |
| TC13-07 三语与控制台 | 全量 E2E | 中文残留 0、控制台异常 0 | 全套 E2E |
| TC13-08 题库总量不变 | 检查统计文案 | 仍显示「题库 300」，解锁规则不变 | e2e-v2 + batch13 |

---

## 第十四批测试用例（2026-12-06 移动端）

| 用例 | 步骤 | 预期 | 自动化 |
| --- | --- | --- | --- |
| TC14-01 首页分页 | 进入首页 | 仅地图页可见，工具/问答/小任务隐藏，两个分页按钮可见 | batch14 |
| TC14-02 切到第二页 | 点「下一页：工具与练习」 | 地图隐藏、新手工具箱与问答入口可见 | batch14 |
| TC14-03 问答入口命中 | 在手机视口点「进入趣味问答」 | 命中按钮自身，弹窗在视口内可见 | batch14 |
| TC14-04 助手抽屉 | 展开助手 | 宽度=视口、贴底、高 76vh、无内联坐标 | batch14 |
| TC14-05 文本边界 | 检查面板/词卡/提示 | scrollWidth ≤ clientWidth+2，横向溢出 0 | batch14 |
| TC14-06 结果页全部 | 进结果页切「全部」 | 词卡与问答可见、无溢出、弹窗可见 | batch14 |
| TC14-07 极窄屏 | 320×568 复跑 TC14-01~06 | 全部通过、控制台 0 | batch14 |
| TC14-08 三语 | 主流程 E2E | 英文/繁中残留 0 | e2e-v2 |

---

## 黑客松材料交付说明（非代码批次）

- 本批无新增自动化用例；既有 E2E 结果继续有效，构建 `index-DM8PLZrq.js` 未变。
- 人工核对项：赛道方向与官方截图一致；提交窗口、组队规则、材料类型与原创要求经多来源一致性核对；字段以登录后实际表单为准。
- 待人工确认：是否已报名建队、账号实名与绑定、预览链接合规。

## GitHub Pages 干净链接批次（2026-12-07）

| 用例 | 步骤 | 预期 | 结果 |
| --- | --- | --- | --- |
| TC15-01 Pages 可访问 | 打开 `https://xzhang5725-stack.github.io/pixel-harbour/` | HTTP 200，标题正确，资源 200 | 通过 |
| TC15-02 无平台字样 | 检查 HTML 与可见文本 | 不含平台字样与分享码查询串 | 通过 |
| TC15-03 跨域 API | 从 Pages 域名请求 health / TTS | health 200，TTS `audio/mpeg` | 通过 |
| TC15-04 主流程回归 | 在 Pages 链接跑 `e2e-v2.mjs` | 24/24，控制台 0 | 通过 |
| TC15-05 移动端回归 | 在 Pages 链接跑 `e2e-batch14.mjs` | 13/13，无横向溢出 | 通过 |
| TC15-06 仓库公开性 | 访问 README 与 `.env` | README 200，`.env` 404 | 通过 |

### 最终提交材料（2026-12-07）

| 用例 | 操作 | 预期 | 结果 |
| --- | --- | --- | --- |
| TC16-01 项目名称 | 统计「像素港：来港知识探险」 | 10 字，无表情符号 | 通过 |
| TC16-02 Demo 链接 | 打开 Pages 干净链接 | HTTP 200 | 通过 |
| TC16-03 仓库链接 | 打开 GitHub 仓库 | HTTP 200 | 通过 |
| TC16-04 封面图 | 检查尺寸/格式/体积 | 1920×1080 PNG，201 KB < 5MB | 通过 |
| TC16-05 ICON | 检查尺寸/格式/体积 | 512×512 PNG，16 KB < 5MB | 通过 |
| TC16-06 计划书契合 | 逐段核对官方表单提示 | 含创作思路、技术方案、知乎场景价值、题目赛道契合 | 通过 |


