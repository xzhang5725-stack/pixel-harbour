# 像素港变更明细 · 2026-12-06 部署端口修复与最终版发布

## 1. 用户反馈

- 手机端和电脑端都要看到今天修复后的最终版。
- 对应密钥要加进去。
- 重新尝试发布，直到成功。

## 2. 根因

- 部署沙箱设置 `X_IDE_IS_CLOUDSTUDIO` / `CUBE_CONTAINER_ID_SANDBOX` / `E2B_SANDBOX`，但**不注入** `PORT`，固定从 3000 探测服务。
- 项目 `.env` 原固定 `PORT=8787`，配置层无云端默认端口，导致服务监听 8787，平台探测 3000 失败。
- 上传包含约 12MB 历史调试截图，连续两次触发 `UND_ERR_HEADERS_TIMEOUT`。
- 线上旧构建资源为 `index-9Nb-PjEC.js`，本地最新为 `index-D2S9Mww6.js`。

## 3. 改动文件

- `server/src/config.ts`：平台注入 `PORT` 优先；云端环境无注入时默认 3000；本地默认 8787。
- `server/src/index.ts`：启动时输出实际端口与相关环境标识，便于发布诊断。
- `.env`：移除固定 `PORT=8787`，保留知乎/账号等密钥。
- `.env.example`：端口改为注释说明。
- `docs/e2e/*.png`、`scripts/_shots/*.png`：移至工作区备份目录 `_qa-artifacts-backup/2026-12-06/`。
- 文档：`docs/CHANGELOG.md`、本文件、`docs/BUG-AUDIT.md`、`docs/HANDOVER-REPORT.md`、`docs/TEST-CASES.md`。

## 4. 验证结果

| 项目 | 结果 |
| --- | --- |
| 端口优先级 | `PORT=3001` → 3001；云端标识无 PORT → 3000；本地 → 8787 |
| typecheck | 通过 |
| 单测 | 前端 63/63，后端 18/18 |
| build | 成功，`index-D2S9Mww6.js` |
| E2E | 24/24，控制台异常 0 |
| 视觉 | 10 张截图，三语残留 0 |
| 发布 | 成功，`verified=true` |
| 线上链接 | https://pixel-harbour-66652.app.workbuddy.host/?sharecode=N4P4IEBDNX |
| 线上资源 | `index-D2S9Mww6.js`，与本地一致 |
| 线上 health | 知乎已授权、粤语 TTS 可用、地图数据层可用 |
| 线上 TTS | HTTP 200，11232 bytes |

## 5. 已知边界

- `TMAP_KEY` 为空；腾讯底图停用，但香港地政总署官方地图与 OSM 叠加层不依赖该 key。
- 云端沙箱未来若改为注入 `PORT`，注入值优先于 3000 默认。
- 大体积调试截图已移出部署包，保留在工作区备份目录。
