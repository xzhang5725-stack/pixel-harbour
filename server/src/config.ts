/**
 * 运行期配置。所有敏感值只从环境变量读取，绝不下发到前端。
 */
import { config as loadDotenv } from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * 无论从根目录还是 server/ 工作目录启动，都加载项目根 .env。
 * 原写法 `import 'dotenv/config'` 只读取 cwd/.env，
 * 在 `npm run start --workspace server` 下会静默丢失知乎密钥。
 */
/**
 * 部署沙箱会设置 IDE/Cube 环境标识，并从固定端口 3000 探测服务，
 * 但不会注入 PORT 环境变量；本地环境两者都没有。
 */
const injectedPort = process.env.PORT;
const cloudRuntime = Boolean(
  process.env.X_IDE_IS_CLOUDSTUDIO ||
    process.env.CUBE_CONTAINER_ID_SANDBOX ||
    process.env.E2B_SANDBOX,
);

const here = dirname(fileURLToPath(import.meta.url));
loadDotenv({ path: resolve(here, '../../.env') });
loadDotenv({ path: resolve(here, '../.env') });

function num(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/** 平台注入端口 > 云端默认 3000 > 本地默认 8787。 */
function portOrFallback(): number {
  if (injectedPort) {
    const parsed = Number(injectedPort);
    if (Number.isFinite(parsed)) return parsed;
  }
  return cloudRuntime ? 3000 : 8787;
}

export const config = {
  port: portOrFallback(),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  publicOrigin: process.env.PUBLIC_ORIGIN ?? '',

  /** 知乎开放平台 Access Secret。留空则走公开来源降级适配器。 */
  zhihuApiKey: process.env.ZHIHU_API_KEY ?? '',
  /** 内容类接口根路径：zhihu_search / global_search / hot_list 位于其下。 */
  zhihuApiBase: process.env.ZHIHU_API_BASE ?? 'https://developer.zhihu.com/api/v1/content',
  /** API 根路径：quota 等接口直接位于其下（不在 content 之下）。 */
  zhihuApiRoot: process.env.ZHIHU_API_ROOT ?? 'https://developer.zhihu.com/api/v1',
  /** 知乎「直答」大模型接口（OpenAI 兼容）。 */
  zhihuChatBase:
    process.env.ZHIHU_CHAT_BASE ?? 'https://developer.zhihu.com/v1/chat/completions',

  /** 腾讯位置服务 key，仅后端持有；前端通过 /_TMapService 反向代理调用。 */
  tmapKey: process.env.TMAP_KEY ?? '',
  tmapKeyGuard: (process.env.TMAP_KEY_GUARD ?? '127.0.0.1,localhost')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),

  /**
   * 开放地图数据层上游（均通过后端代理，前端零凭据）。
   * 注意：底图渲染使用腾讯位置服务（境内合规白名单）；
   * 这里仅用于读取矢量要素并叠加在合规底图上，不代理任何境外地图瓦片。
   */
  osmApiBase: process.env.OSM_API_BASE ?? 'https://api.openstreetmap.org/api/0.6',
  nominatimBase: process.env.NOMINATIM_BASE ?? 'https://nominatim.openstreetmap.org/search',
  govDataBase:
    process.env.GOV_DATA_BASE ?? 'https://data.gov.hk/en-data/api/3/action/package_search',
  mapDataCacheTtlMs: num('MAP_DATA_CACHE_TTL_MS', 30 * 60 * 1000),
  mapDataRateCapacity: num('MAP_DATA_RATE_CAPACITY', 30),
  mapDataRateRefillPerMin: num('MAP_DATA_RATE_REFILL_PER_MIN', 45),

  accountSecret: process.env.ACCOUNT_SECRET ?? 'pixelharbour-dev-secret-change-me',
  dataDir: process.env.DATA_DIR ?? './data',

  searchCacheTtlMs: num('SEARCH_CACHE_TTL_MS', 15 * 60 * 1000),
  searchRateCapacity: num('SEARCH_RATE_CAPACITY', 20),
  searchRateRefillPerMin: num('SEARCH_RATE_REFILL_PER_MIN', 30),
} as const;

export const hasZhihuKey = Boolean(config.zhihuApiKey);
export const hasTmapKey = Boolean(config.tmapKey);
