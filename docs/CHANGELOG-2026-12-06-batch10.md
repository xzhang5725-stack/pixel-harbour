# 2026-12-06 第十批变更明细 · 皮肤差异化 / 小标修复 / 粤语转普通话

## 用户反馈

1. 目前的背景皮肤差异化太小了，进行更新。
2. 截图里背包卡片的「小标样式」还是没改（红色空心方框）。
3. 听取别人的粤语转成普通话的版本还没有更新。
4. 再纠正一些 bug、自己尝试使用、完善细节，最后给包含所有新更改的最新分享链接。

## 根因与改动

### 1. 背景皮肤差异化

- 根因：5 套皮肤仅换两层渐变，且只作用于 `.app-shell` 与 `.content-col > .screen`；面板纸面、文字、装饰均不变，切换几乎无感。
- 改动：
  - `web/src/lib/quest.ts`：每套皮肤增加 `paper / ink / accent / pattern / decor / mood` 六维属性。
  - `web/src/App.tsx`：注入 `data-skin`、`data-skin-dark` 与 `--skin-paper/--skin-ink/--skin-accent/--skin-pattern`；screen 容器加 `data-skin-decor`。
  - `web/src/components/SkinPanel.tsx`：色板预览叠加纹理与装饰 emoji。
  - `web/src/styles/pixel-harbour.css`：皮肤覆盖 `--v3-paper/--v3-ocean`，纹理铺到内容区，装饰标记置右上角。

### 2. 小标豆腐块

- 根因 A：`CollectBoard` 的 `task` 分类未定义图标，回退 `ICON.doc` 空心方框，且颜色错误取「必办」红。
- 根因 B：风险卡 emoji（🪪🎓💰🔍）被像素字体接管，缺少字形渲染成红色空心方框。
- 改动：
  - `CollectBoard`：新增 `task/taskDone` 清单图标与琥珀色，`colorOf()/iconOf()` 统一取色取图标。
  - `pixel-harbour.css`：`.risk-card__icon` 与所有 `[class*='__icon']` 回退系统 emoji 字体。

### 3. 粤语转普通话

- 根因：新手教学第 5 步承诺该功能，但代码从未实现。
- 改动：
  - `server/src/routes/retell.ts`（新增）：本地确定性词典映射，粤语/英文→普通话；只转换不回答，不消耗模型额度。
  - `server/src/lib/cantoneseTts.ts`：新增 `zh-CN` 普通话声线（xiaoxiao/yunxi）与 `synthesizeMandarin()`；SSML locale 可配。
  - `server/src/routes/tts.ts`：支持 `locale=zh-CN`。
  - `server/src/index.ts`：注册 retell 路由。
  - `web/src/lib/api.ts`：`retell()` / `mandarinTtsUrl()`。
  - `web/src/components/PhraseCards.tsx`：转述区（输入→转换→普通话朗读→失败回退）。
  - `web/src/lib/i18n.tsx`：11 条三语文案。

## 自查与细节修复

- 深色皮肤初版把 `--v3-ink` 全局改为浅色，导致题目卡片出现深底深字；已撤销全局 ink 覆盖，深色皮肤改用浅色纸面 + 深色背景，可读性达标。
- 转述曾尝试用大模型自由改写，但模型把问句当成要回答的问题（输出找换店攻略）；改为本地词典映射后稳定可复现，且符合「只转换不新增内容」的要求。
- 修正粤语映射：`你系边度→你在哪里`（原为「你是哪里」），英文 `take the MTR→坐地铁`、介词 `to→到`。

## 验证结果

- typecheck 通过；单测后端 24/24、前端 63/63。
- build 成功：`index-C7M4_iyv.js`、`index-CZnPlv6k.css`。
- E2E 24/24，控制台异常 0；新功能验收脚本 `scripts/e2e-batch10.mjs` 8/8。
- 视觉脚本 12+ 张截图，三语残留 0；`skin-night.png` 人工确认深色皮肤可读。
- 接口实测：
  - `我而家要去中环，你系边度？` → `我现在要去中环，你在哪里？`
  - `唔该，我想换钱，边度有找换店？` → `麻烦你，我想换钱，哪里有兑换店？`
  - 普通话 TTS `status=200 size=12096 type=audio/mpeg`。

## 已知边界

- 本地转述词典覆盖高频口语，未识别表达原样返回并提示，不编造译文。
- 普通话真人朗读依赖在线神经语音服务；不可用时回退浏览器 `zh-CN` 声线。
- 深色皮肤不反转全局文字色，以保证组件可读性。
- 线上发布状态以交接报告为准；若发布沙箱 DNS 解析失败，分享链接仍指向旧版。

## 发布状态（2026-12-06 17:5x）

- 使用同一应用连续两次发布，均因发布沙箱 DNS 解析失败中断：`SITES_UPLOAD_FAILED / ENOTFOUND … ap-shanghai.agentos-run.net`。
- 分享链接 `https://pixel-harbour-66652.app.workbuddy.host/?sharecode=N4P4IEBDNX` 当前返回 502（云端实例被回收）。
- 按发布工具规则停止自动重试；待平台网络恢复后用同一配置重发，不新建应用。
- 本地最终版 `http://127.0.0.1:8787/` HTTP 200，资源 `index-C7M4_iyv.js`，包含本批全部更改。
