/**
 * 内容合规审核：对搜索/抓取到的标题与摘要做轻量规则过滤。
 * 目标不是做完美的安全审查，而是拦截明显的高风险广告与违规话术，
 * 并且不会把违规内容当作"官方办理要求"呈现。
 */

/**
 * 高风险宣传用语：命中则整条结果丢弃。
 * 注意：同时兼容简体与繁体字形（如 证 / 證）。
 */
const BLOCK_PATTERNS: RegExp[] = [
  /包过|包過|包拿证|包拿證|内部渠道|內部渠道|百分百通过|百分百通過|保录取|保錄取|免面试保过|免面試保過/i,
  // 「代办香港身份证」「代办身份证」等：中间允许夹少量修饰词
  /代办.{0,6}身[份证證]|代辦.{0,6}身[份证證]/i,
  /帮你搞.{0,6}身[份证證]|幫你搞.{0,6}身[份证證]|代你.{0,6}身[份证證]/i,
  /假[证件證件]|伪造.{0,4}[证件證件]|偽造.{0,4}[证件證件]|办假|辦假|做假证|做假證|买卖.{0,4}身[份证證]|買賣.{0,4}身[份证證]/i,
  /走私|洗钱|洗錢|地下钱庄|地下錢莊/i,
  /代考|替考|枪手代写|槍手代寫/i,
];

/** 需要追加风险提示的用语：命中则保留但打上 caution 标签。 */
const CAUTION_PATTERNS: RegExp[] = [
  /买课|買課|保过|保過|特价课|特價課|培訓班|培训机构|培訓機構|保就业|保就業/i,
  /代办|代辦|中介费|中介費|中介承诺|中介承諾|咨询费|諮詢費|押金|按赞费|按讚費/i,
  /薪资.{0,4}保底|薪資.{0,4}保底|人工.{0,4}高|轻松.{0,4}月入|輕鬆.{0,4}月入/i,
];

/** 官方/权威来源域名，用于在结果中标注可信度。 */
const OFFICIAL_HOSTS = [
  'gov.hk',
  'immd.gov.hk',
  'nia.gov.cn',
  '12306.cn',
  'mtr.com.hk',
  'octopus.com.hk',
  'hkbu.edu.hk',
  'hku.hk',
  'cuhk.edu.hk',
  'hkust.edu.hk',
  'polyu.edu.hk',
  'cityu.edu.hk',
  'ln.edu.hk',
  'eduhk.hk',
  'hkmu.edu.hk',
  'hsu.edu.hk',
  'hkma.gov.hk',
  'sfc.hk',
  'hkicpa.org.hk',
  'hkengineer.org.hk',
  'discoverhongkong.com',
  'developer.zhihu.com',
];

export type ModerationVerdict = 'allow' | 'caution' | 'block';

export interface ModerationResult {
  verdict: ModerationVerdict;
  reason?: string;
}

export function moderateText(text: string): ModerationVerdict {
  const hitsBlock = BLOCK_PATTERNS.some((re) => re.test(text));
  if (hitsBlock) return 'block';
  const hitsCaution = CAUTION_PATTERNS.some((re) => re.test(text));
  if (hitsCaution) return 'caution';
  return 'allow';
}

export function isOfficialHost(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return OFFICIAL_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

/** 为结果生成来源可信度标签。 */
export function trustLabel(url: string): '官方' | '平台' | '社区' {
  if (isOfficialHost(url)) return '官方';
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (host.includes('zhihu.com')) return '平台';
    if (host.endsWith('.gov.cn') || host.endsWith('.gov.hk')) return '官方';
    return '社区';
  } catch {
    return '社区';
  }
}
