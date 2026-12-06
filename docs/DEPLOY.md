# 部署说明 · 像素港 PixelHarbour

本文档覆盖三种部署方式。所有方式产出的站点都是**全新独立 URL**，与任何第三方站点无数据、账号、Cookie、统计或部署关联。

---

## 0. 环境要求

| 项 | 要求 |
| --- | --- |
| Node.js | ≥ 20.11（推荐 22 LTS） |
| npm | ≥ 10（项目使用 npm workspaces） |
| 内存 | ≥ 512 MB |
| 磁盘 | ≥ 200 MB（含 node_modules 与构建产物） |

无需数据库 —— 账号数据以 JSON 文件落盘在 `DATA_DIR`。

---

## 1. 环境变量

复制 `.env.example` 为 `.env`：

```bash
cp .env.example .env
```


---

## 1.1 知乎开放平台接入（已实测可用）

| 变量 | 值 |
| --- | --- |
| `ZHIHU_API_KEY` | 控制台里的 **Access Secret**（40 位；不是 OAuth client_secret） |
| `ZHIHU_API_BASE` | `https://developer.zhihu.com/api/v1/content` |
| `ZHIHU_API_ROOT` | `https://developer.zhihu.com/api/v1` |
| `ZHIHU_CHAT_BASE` | `https://developer.zhihu.com/v1/chat/completions` |

鉴权头：`Authorization: Bearer <Access Secret>` + `X-Request-Timestamp: <秒级时间戳>`。

自检：

```bash
curl -s http://127.0.0.1:8787/api/health | jq '.capabilities, .zhihu'
# zhihuAuthorized: true  → 鉴权通过
# zhihu.status: error    → 看 message（20001 = 密钥无效）
```

已接入的接口与入口：

| 接口 | 用途 | 前端位置 | 额度策略 |
| --- | --- | --- | --- |
| `content/zhihu_search` | 站内搜索 | 助手「检索」 | TTL 15 分钟 + 令牌桶 |
| `content/global_search` | 全网搜索 | 助手「检索」（合并去重） | 同上 |
| `content/hot_list` | 热榜 | 顶栏跑马灯 | TTL 10 分钟 + 20/分钟 |
| `v1/chat/completions` | 直答大模型 | 助手「直答」（默认） | 8 次 / 12 分钟 |

安全约束：密钥只从 `server/src/config.ts` 读取，前端产物中不含任何密钥；
`/api/zhihu/hot` 在未授权时返回空数组并附原因，前端整条隐藏，不显示假数据。

> 换机器部署时若返回 `Code 20001`，先确认填的是 **Access Secret**，
> 再确认服务器出网可访问 `developer.zhihu.com`（本项目不经过任何中转代理）。

### 必需项

| 变量 | 说明 |
| --- | --- |
| `PORT` | 后端监听端口，默认 `8787` |
| `ACCOUNT_SECRET` | **生产环境务必修改**为随机长字符串，用于签发登录令牌 |

生成随机密钥：

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

### 可选项

| 变量 | 说明 |
| --- | --- |
| `ZHIHU_API_KEY` | 知乎开放平台 Access Secret。**留空功能仍完整可用**，搜索自动降级到公开来源 |
| `ZHIHU_API_ROOT` | 知乎开放平台 API 根路径，默认 `https://developer.zhihu.com/api/v1`（额度自检端点 `${ZHIHU_API_ROOT}/quota` 不在 `content/` 下） |
| `ZHIHU_API_BASE` | 知乎内容检索基址，默认 `https://developer.zhihu.com/api/v1/content` |
| `ZHIHU_CHAT_BASE` | 知乎「直答」大模型端点，默认 `https://developer.zhihu.com/v1/chat/completions` |
| `TMAP_KEY` | 腾讯位置服务 key。留空则地图进入列表模式，地址与官方链接不受影响 |
| `OSM_API_BASE` | OpenStreetMap 矢量要素上游，默认 `https://api.openstreetmap.org/api/0.6` |
| `NOMINATIM_BASE` | OSM 地名检索上游，默认 `https://nominatim.openstreetmap.org` |
| `GOV_DATA_BASE` | 香港政府数据一站通 CKAN 端点，默认 `https://data.gov.hk/en-data/api/3/action/package_search` |
| `MAP_DATA_CACHE_TTL_MS` | 地图数据缓存有效期，默认 1800000（30 分钟） |
| `MAP_DATA_RATE_CAPACITY` | 地图数据限流桶容量，默认 30 |
| `MAP_DATA_RATE_REFILL_PER_MIN` | 地图数据每分钟补充令牌数，默认 45 |
| `PUBLIC_ORIGIN` | 前端域名，用于 CORS 限制（同域部署可留空） |
| `DATA_DIR` | 账号数据目录，默认 `./data` |
| `SEARCH_CACHE_TTL_MS` | 搜索缓存有效期，默认 900000（15 分钟） |
| `SEARCH_RATE_CAPACITY` | 限流桶容量，默认 20 |
| `SEARCH_RATE_REFILL_PER_MIN` | 每分钟补充令牌数，默认 30 |
| `VITE_API_BASE` | 构建期变量。前后端分离部署时填后端地址，如 `https://api.example.com`；同域留空 |

> **密钥安全**：`ZHIHU_API_KEY` 与 `TMAP_KEY` 只在服务端读取（`server/src/config.ts`）。
> 前端代码中没有任何密钥，也不接受任何密钥参数。`.gitignore` 已忽略 `.env`。
> 切勿把 `.env` 提交到版本库或打进镜像。
>
> `.env` **仅后端读取**：前端构建产物中不含任何 `ZHIHU_API_KEY` / `TMAP_KEY` 字符串，
> 由 E2E 用例「前端不含知乎密钥字段」「前端不含 Bearer 凭证」「地图 SDK URL 不含 key 参数」持续校验。

### 获取知乎 Access Secret

1. 访问 <https://developer.zhihu.com/profile>，用知乎账号登录
2. 在个人中心点击「申请新 Access Secret」
3. 完成实名认证可获得更大额度（未实名额度很低）
4. 把密钥填入 `.env` 的 `ZHIHU_API_KEY`

可选：在同一页面查看各接口每日额度用量统计。

> ⚠️ **常见踩坑**：若个人中心里的 **client_secret** 与 **Access Secret** 是两个值，
> 必须填 **Access Secret**。填成 OAuth client_secret 时，官方接口会返回
> `Code 20001`（鉴权失败），本站运行期自检会如实把状态标记为
> `zhihuAuthorized: false`，界面同步提示降级，**不会**静默伪装成功。
>
> 自检命令：
>
> ```bash
> curl -s https://<你的域名>/api/health | jq '.zhihu'
> ```

### 获取腾讯位置服务 key

1. 访问 <https://lbs.qq.com/key/>
2. 创建应用，选择「WebService」或「JavaScript API GL」
3. 建议同时配置 Referer 白名单与 IP 白名单
4. 把密钥填入 `.env` 的 `TMAP_KEY`

密钥只用于服务端反向代理，前端拿不到明文。

---

## 1.1 地图与开放数据的上游说明

| 图层 | 上游 | 本站处理 |
| --- | --- | --- |
| 底图 | 腾讯位置服务 GL JS | 前端 SDK **不带 key**，key 在服务端通过 `/_TMapService` 代理 |
| 叠加矢量要素 | OpenStreetMap API 0.6 / Nominatim | 后端代理并解析为 GeoJSON；请求范围先钳制到 0.05° 以内，命中上游「too many nodes」时**自动收缩重试**（最多 5 次）；只保留有意义标签的要素 |
| 官方底图 | 香港地政总署测绘处 Vector Map API | 后端代理官方 PBF 瓦片 / 样式 / TileJSON / sprite / 字形；把 sprite、glyphs、source 全部改写到本站代理路径，并统一旧域名 |
| 开放数据集目录 | 香港政府数据一站通（CKAN） | 后端代理 `package_search`，输出数据集与资源列表 |

> **无需配置任何凭据**：OSM、地政总署、香港政府数据均为公开开放接口，默认可用。
> 未配置 `TMAP_KEY` 时，界面会默认打开地政总署官方地图。
> 若所在网络无法直连上游，可通过 `OSM_API_BASE` / `NOMINATIM_BASE` / `GOV_DATA_BASE`
> 指向自建镜像。

---

## 2. 本地 / 自有服务器部署

### 2.1 构建并启动

```bash
git clone <你的仓库>
cd hk-pixel-island
npm ci                       # 或 npm install
cp .env.example .env         # 按需修改
npm run build                # 构建前端 + 编译后端
npm start                    # 单进程同时提供静态站点与 API
```

访问 `http://<服务器IP>:8787`。

### 2.2 以服务运行（systemd）

`/etc/systemd/system/pixelharbour.service`：

```ini
[Unit]
Description=PixelHarbour
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/pixelharbour
ExecStart=/usr/bin/node server/dist/index.js
EnvironmentFile=/var/www/pixelharbour/.env
Restart=always
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ReadWritePaths=/var/www/pixelharbour/data

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now pixelharbour
sudo systemctl status pixelharbour
```

### 2.3 Nginx 反向代理（推荐）

```nginx
server {
    listen 443 ssl http2;
    server_name pixelharbour.example.com;   # ← 换成你的新域名

    ssl_certificate     /etc/letsencrypt/live/pixelharbour.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/pixelharbour.example.com/privkey.pem;

    client_max_body_size 4m;

    location / {
        proxy_pass         http://127.0.0.1:8787;
        proxy_http_version 1.1;
        proxy_set_header   Host              $host;
        proxy_set_header   X-Real-IP         $remote_addr;
        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
    }

    # 地图代理无需额外配置，转发规则已内置在 Node 端
}
```

同时设置 `.env`：

```bash
PUBLIC_ORIGIN=https://pixelharbour.example.com
```

### 2.4 Caddy（自动 HTTPS）

```caddyfile
pixelharbour.example.com {
    reverse_proxy 127.0.0.1:8787
}
```

---

## 3. Docker 部署

### Dockerfile

```dockerfile
# ---- 构建阶段 ----
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
COPY server/package.json server/
COPY web/package.json web/
RUN npm ci
COPY . .
RUN npm run build

# ---- 运行阶段 ----
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./
COPY --from=build /app/server/dist ./server/dist
COPY --from=build /app/web/dist ./web/dist
COPY --from=build /app/server/package.json ./server/package.json
RUN mkdir -p /app/data && chown -R node:node /app
USER node
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD node -e "fetch('http://127.0.0.1:8787/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server/dist/index.js"]
```

### docker-compose.yml

```yaml
services:
  pixelharbour:
    build: .
    restart: unless-stopped
    ports:
      - "127.0.0.1:8787:8787"
    env_file: .env
    volumes:
      - ./data:/app/data
```

```bash
docker compose up -d --build
docker compose logs -f
```

---

## 4. 前后端分离部署

前端是纯静态产物，可放到任意静态托管（Cloudflare Pages、Vercel、Netlify、对象存储 + CDN）。

### 4.1 构建前端

```bash
cd web
VITE_API_BASE=https://api.pixelharbour.example.com npm run build
# 产物在 web/dist
```

### 4.2 部署后端

后端只需要 `server/dist`、依赖与 `.env`，设置：

```bash
PUBLIC_ORIGIN=https://pixelharbour.example.com
```

### 4.3 注意

- 后端的 `/_TMapService/*` 代理只与前端同域可达即可 —— 若前端在另一域名，
  需让前端的 `serviceHost` 指向后端域名。目前前端固定为相对路径 `/_TMapService`，
  因此**分离部署时建议由前端域名的反向代理把 `/_TMapService` 转发到后端**，
  避免跨域与 key 泄露面扩大。
- 地图 key 始终只存在于后端，前端任何情况下都不需要持有。

---

## 5. 平台一键部署

### Render / Railway / Fly.io

- 构建命令：`npm ci && npm run build`
- 启动命令：`npm start`
- 健康检查路径：`/api/health`
- 环境变量：在平台控制台按 `.env.example` 配置

### Vercel（前端 + Serverless 后端）

Vercel 的 Serverless 运行时不适合常驻进程 + 文件落盘。
推荐：前端部署到 Vercel，后端部署到 Render/Railway，前端设 `VITE_API_BASE`。

---

## 6. 部署后验证清单

```bash
# 1. 健康检查
curl -s https://<你的域名>/api/health | jq

# 期望：capabilities.zhihuAuthorized 与 mapEnabled 反映实际配置状态
#      .zhihu 字段给出知乎运行期自检的真实结论（含失败原因）

# 2. 官方链接库
curl -s https://<你的域名>/api/knowledge | jq '.items | length'

# 3. 搜索（未配知乎时应自动降级且 degraded=true）
curl -s --get --data-urlencode "q=香港学生签 材料" \
  https://<你的域名>/api/search | jq '{adapter, degraded, n: (.items|length)}'

# 4. 地图代理（已配 key 时应返回腾讯的数据）
curl -s -o /dev/null -w "%{http_code}\n" \
  "https://<你的域名>/_TMapService/service/place/v1/suggestion?keyword=旺角"

# 5. 开放地图数据层
curl -s "https://<你的域名>/api/hkmap/sources" | jq '.sources[].id'          # basemap osm hkgov
curl -s "https://<你的域名>/api/hkmap/landsd/style" | jq '.sources.esri.tiles'  # 瓦片模板（已改写为绝对地址）
curl -s "https://<你的域名>/api/hkmap/landsd/tiles.json" | jq '.tiles'      # 官方 TileJSON
curl -s "https://<你的域名>/api/hkmap/landsd/sprite.json" | jq 'keys | length'
curl -s "https://<你的域名>/api/hkmap/geocode?q=九龙" | jq '.features | length'
curl -s "https://<你的域名>/api/hkmap/osm?bbox=114.160,22.300,114.178,22.318" | jq '{n: (.features|length), bbox}'

# 6. 知乎直答大模型
curl -s https://<你的域名>/api/zhida/models | jq '.models | length'

# 7. 首页可达
curl -s -o /dev/null -w "%{http_code}\n" https://<你的域名>/

# 8. 密钥未泄露到前端
curl -s https://<你的域名>/ | grep -c "TMAP_KEY\|ZHIHU_API_KEY"   # 应为 0
```

---

## 7. 安全清单

- [ ] `.env` 未提交到版本库（`.gitignore` 已忽略）
- [ ] `ACCOUNT_SECRET` 已改为随机长字符串
- [ ] 已配置 HTTPS（Web Speech API 在非 HTTPS 下不可用）
- [ ] `TMAP_KEY` 已配置 Referer 与 IP 白名单
- [ ] `ZHIHU_API_KEY` 仅存在于服务端环境变量
- [ ] 生产构建后前端产物中不含任何密钥（用第 6 节第 6 条验证）
- [ ] 反向代理已设置 `X-Forwarded-For`（限流依赖客户端 IP）
- [ ] `DATA_DIR` 已在容器中挂卷（账号数据持久化）

---

## 8. 运维

### 查看日志

```bash
journalctl -u pixelharbour -f          # systemd
docker compose logs -f                 # docker
```

### 备份账号数据

```bash
tar czf accounts-backup-$(date +%F).tar.gz data/
```

### 更新版本

```bash
git pull
npm ci
npm run build
sudo systemctl restart pixelharbour
```

---

## 9. 域名建议

本项目建议使用全新域名，与任何已有站点区分：

- `pixelharbour.example.com`
- `hk-pixel-harbour.vercel.app`
- 自有域名如 `pixelharbour.cn` / `pixelharbour.hk`

**注意**：域名注册前请自行核查可注册性与合规要求。本项目不与任何第三方站点共享域名、账号体系或后端。
