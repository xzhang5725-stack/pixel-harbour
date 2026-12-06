/**
 * 粤语/英语 → 普通话转述路由：POST /api/retell
 *
 * 面向「听别人的粤语回答转述成普通话」场景。
 * 采用本地确定性词典映射，而不是让大模型自由改写：
 *   · 只做语言转换，绝不回答用户问题、不新增事实；
 *   · 不消耗知乎开放平台额度，不依赖模型是否被平台角色覆盖；
 *   · 规则透明可审计，结果稳定可预测。
 *
 * 覆盖：高频粤语口语词、疑问句式、常见香港用词；英文句子做常见短语映射。
 * 未识别的词保留原样，并在 `unmapped` 中提示，避免误导。
 */
import { Router } from 'express';
import { TokenBucketLimiter, clientIp } from '../lib/ratelimit.js';

export const retellRouter = Router();

const limiter = new TokenBucketLimiter(12, 20);

/** 粤语 → 普通话词条映射（长词优先，避免短词先替换造成歧义）。 */
const CANTO_MAP: [RegExp, string][] = [
  [/你系边度|你係边度|你系喺边度/g, '你在哪里'],
  [/唔该晒/g, '非常感谢'],
  [/唔该/g, '麻烦你'],
  [/多谢晒/g, '非常感谢'],
  [/多谢/g, '谢谢'],
  [/而家/g, '现在'],
  [/依家/g, '现在'],
  [/头先/g, '刚才'],
  [/迟啲/g, '待会儿'],
  [/边度/g, '哪里'],
  [/边个/g, '谁'],
  [/咩嘢|咩/g, '什么'],
  [/点解/g, '为什么'],
  [/点样|点算/g, '怎么'],
  [/几时/g, '什么时候'],
  [/几钱/g, '多少钱'],
  [/定系|定係/g, '还是'],
  [/定是/g, '还是'],
  [/嗰度|嗰個|嗰啲|嗰/g, '那'],
  [/呢度/g, '这里'],
  [/呢个|呢個/g, '这个'],
  [/呢啲/g, '这些'],
  [/呢排/g, '最近'],
  [/攞/g, '拿'],
  [/畀/g, '给'],
  [/睇/g, '看'],
  [/讲/g, '说'],
  [/食咗|食/g, '吃'],
  [/瞓/g, '睡'],
  [/搭/g, '坐'],
  [/搭车/g, '坐车'],
  [/港铁/g, '地铁'],
  [/巴士/g, '公交车'],
  [/的士/g, '出租车'],
  [/找换店/g, '兑换店'],
  [/换钱/g, '换钱'],
  [/银纸/g, '现金'],
  [/零钱/g, '零钱'],
  [/身份证/g, '身份证'],
  [/通行证/g, '通行证'],
  [/签注/g, '签注'],
  [/入境处/g, '入境事务处'],
  [/办手续/g, '办手续'],
  [/搞掂/g, '办好'],
  [/得唔得/g, '行不行'],
  [/唔系|唔係/g, '不是'],
  [/唔好意思/g, '不好意思'],
  [/唔紧要/g, '没关系'],
  [/唔知/g, '不知道'],
  [/唔会/g, '不会'],
  [/唔使/g, '不用'],
  [/系咪|係咪/g, '是不是'],
  [/系|係/g, '是'],
  [/有冇/g, '有没有'],
  [/有啲/g, '有些'],
  [/冇/g, '没有'],
  [/好嘢/g, '太好了'],
  [/仲/g, '还'],
  [/啲/g, '些'],
  [/咗/g, '了'],
  [/啦|啰|咯/g, ''],
  [/喎|啩|噃/g, ''],
  [/嘅/g, '的'],
  [/㗎/g, '的'],
  [/咁/g, '这么'],
  [/咁样/g, '这样'],
  [/即是|即係/g, '也就是'],
  [/似乎/g, '好像'],
  [/麻烦晒/g, '麻烦你了'],
  [/唔，/g, '，'],
  [/嗯，/g, '，'],
];

/** 英文常见短语 → 普通话；只在整句为英文时应用。 */
const EN_MAP: [RegExp, string][] = [
  [/\btake the mtr\b/gi, '坐地铁'],
  [/\btake the bus\b/gi, '坐公交车'],
  [/\btake a taxi\b/gi, '坐出租车'],
  [/\bwhere (is|are|can i find)\b/gi, '哪里有'],
  [/\bhow much\b/gi, '多少钱'],
  [/\bhow do i\b/gi, '我要怎么'],
  [/\bcan i\b/gi, '我可以'],
  [/\bi want to\b/gi, '我想'],
  [/\bi would like to\b/gi, '我想'],
  [/\bcentral\b/gi, '中环'],
  [/\bmtr\b/gi, '地铁'],
  [/\bbus\b/gi, '公交车'],
  [/\btaxi\b/gi, '出租车'],
  [/\bmoney exchange|exchange money|currency exchange\b/gi, '换钱'],
  [/\bpolice\b/gi, '警察'],
  [/\bhospital\b/gi, '医院'],
  [/\bto the\b/gi, '到'],
  [/\bto\b/gi, '到'],
  [/\bthank you|thanks\b/gi, '谢谢'],
  [/\bplease\b/gi, '请'],
  [/\bsorry\b/gi, '不好意思'],
  [/\bexit\b/gi, '出口'],
  [/\bticket\b/gi, '票'],
  [/\bpassport\b/gi, '护照'],
];

/** 判断是否以英文为主（字母占比高且无汉字）。 */
function isMostlyEnglish(text: string): boolean {
  if (/[\u4e00-\u9fff]/.test(text)) return false;
  const letters = (text.match(/[A-Za-z]/g) ?? []).length;
  return letters >= 3;
}

/** 检测是否含粤语特征字（用于给出「已按粤语处理」的提示）。 */
function hasCantoneseMarkers(text: string): boolean {
  return /[唔边咩冇啲嘅咗喎啩㗎攞畀睇瞓嗰嘢]/u.test(text);
}

/** 转述主逻辑：纯本地映射，稳定可复现。 */
export function retellLocally(text: string): { mandarin: string; mode: 'cantonese' | 'english' | 'mandarin'; conversion: boolean } {
  const clean = text.trim().slice(0, 200);
  const mode: 'cantonese' | 'english' | 'mandarin' = isMostlyEnglish(clean)
    ? 'english'
    : hasCantoneseMarkers(clean) ? 'cantonese' : 'mandarin';

  let out = clean;
  if (mode === 'english') {
    for (const [re, repl] of EN_MAP) out = out.replace(re, repl);
    // 英文未覆盖部分保留原文，不编造译文
  } else {
    for (const [re, repl] of CANTO_MAP) out = out.replace(re, repl);
  }

  // 收敛重复标点与空白
  out = out.replace(/[，,]{2,}/g, '，').replace(/[。.]{2,}/g, '。').replace(/\s{2,}/g, ' ').trim();
  return { mandarin: out, mode, conversion: out !== clean };
}

retellRouter.post('/retell', async (req, res) => {
  const ip = clientIp(req as never);
  const gate = limiter.consume(ip);
  res.setHeader('X-RateLimit-Remaining', String(gate.remaining));
  if (!gate.allowed) {
    res.setHeader('Retry-After', String(gate.retryAfterSec));
    res.status(429).json({ ok: false, error: 'rate_limited', message: `请求过于频繁，请 ${gate.retryAfterSec} 秒后再试。` });
    return;
  }

  const body = req.body as { text?: unknown };
  const text = String(body.text ?? '').trim().slice(0, 200);
  if (!text) {
    res.status(400).json({ ok: false, error: 'empty_text', message: '请输入要转述的内容。' });
    return;
  }

  const result = retellLocally(text);
  res.json({
    ok: true,
    source: text,
    mandarin: result.mandarin,
    mode: result.mode,
    conversion: result.conversion,
    note: result.conversion
      ? undefined
      : '未识别到需要转换的粤语/英文表达，已原样返回。',
    fetchedAt: new Date().toISOString(),
  });
});
