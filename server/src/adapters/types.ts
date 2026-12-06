/** 搜索适配器统一契约。新增来源只需实现该接口并注册到 registry。 */

export interface SearchItem {
  title: string;
  url: string;
  snippet: string;
  /** 来源平台标识，例如 zhihu / zhihu-global / wikipedia / local-official */
  source: string;
  /** 结果所属站点域名 */
  site?: string;
  /** 来源可信度标签 */
  trust: '官方' | '平台' | '社区';
  /** 官方/平台给出的更新时间（若有） */
  updatedAt?: string;
  /** 命中风险提示时附带说明 */
  caution?: string;
}

export interface SearchOutcome {
  items: SearchItem[];
  /** 实际使用的适配器名 */
  adapter: string;
  /** 是否处于降级状态（主适配器不可用） */
  degraded: boolean;
  /** 降级或限制说明，用于前端展示 */
  notice?: string;
}

export interface SearchAdapter {
  name: string;
  /** 展示给用户的名称 */
  label: string;
  /** 是否可用（如缺少授权密钥） */
  isAvailable(): boolean;
  /** 执行搜索 */
  search(query: string, limit: number): Promise<SearchItem[]>;
}
