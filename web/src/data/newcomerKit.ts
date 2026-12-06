/**
 * 新手工具箱数据：香港 101 / 术语词典 / 费用与时间总表 / 情景对比。
 *
 * 来源与可信度：
 *   - official  = 香港入境事务处、运输署、教育局、政府一站通等官方公开说明
 *   - compiled  = 本站据公开资料整理，供量级参考
 * 所有费用与周期均为区间参考，办理时以官方最新公告为准。
 */
import { tri, type Triple } from '../lib/i18n';

export type SourceLevel = 'official' | 'compiled';

export interface SourceTag {
  level: SourceLevel;
  label: Triple;
  url?: string;
}

export const SOURCE_TAGS: Record<SourceLevel, SourceTag> = {
  official: {
    level: 'official',
    label: tri('官方', '官方', 'Official'),
  },
  compiled: {
    level: 'compiled',
    label: tri('本站整理', '本站整理', 'Compiled'),
  },
};

// ---------------------------------------------------------------------------
// 香港 101：零基础扫盲卡
// ---------------------------------------------------------------------------
export interface Hk101Card {
  id: string;
  icon: string;
  title: Triple;
  body: Triple;
  source: SourceTag;
}

export const HK101: Hk101Card[] = [
  {
    id: 'regions',
    icon: '🗺️',
    title: tri('行政区', '行政區', 'Districts'),
    body: tri(
      '香港分为香港岛、九龙、新界三大区域，外加离岛。港铁按区域连接，住得远不等于不方便，但通勤时间要算进日程。',
      '香港分為香港島、九龍、新界三大區域，外加離島。港鐵按區域連接，住得遠不等於不方便，但通勤時間要算進日程。',
      'Hong Kong has three main regions — Hong Kong Island, Kowloon and the New Territories — plus the Outlying Islands. The MTR links them all; a longer commute still needs time in your plan.',
    ),
    source: SOURCE_TAGS.compiled,
  },
  {
    id: 'currency',
    icon: '💵',
    title: tri('货币与支付', '貨幣與支付', 'Money & payment'),
    body: tri(
      '香港用港币（HKD）。小店与街市偏收现金，连锁店与大多数商户支持信用卡、八达通及主流电子钱包。建议备少量港币现金，大额消费刷卡更划算。',
      '香港用港幣（HKD）。小店與街市偏收現金，連鎖店與大多數商戶支援信用卡、八達通及主流電子錢包。建議備少量港幣現金，大額消費刷卡更划算。',
      'Hong Kong uses the Hong Kong dollar (HKD). Small shops and wet markets prefer cash; chains and most merchants take cards, Octopus and major e-wallets. Carry a little cash and use cards for larger purchases.',
    ),
    source: SOURCE_TAGS.compiled,
  },
  {
    id: 'language',
    icon: '🗣️',
    title: tri('语言现状', '語言現況', 'Languages'),
    body: tri(
      '法定语文为中文与英文。日常以粤语为主，旅游与服务业普遍会普通话和英语。看政府文件以中文版为准，签合同看中英双语版本。',
      '法定語文為中文與英文。日常以粵語為主，旅遊與服務業普遍會普通話和英語。看政府文件以中文版為準，簽合同看中英雙語版本。',
      'Chinese and English are the official languages. Cantonese is spoken daily; Mandarin and English are common in tourism and services. For government documents use the Chinese version; for contracts read the bilingual text.',
    ),
    source: SOURCE_TAGS.compiled,
  },
  {
    id: 'octopus',
    icon: '🚇',
    title: tri('八达通', '八達通', 'Octopus card'),
    body: tri(
      '八达通是香港通用的交通与消费储值卡，可用于港铁、巴士、渡轮、便利店。游客可在机场、港铁站购买实体卡，也可用手机开通。余额可退。',
      '八達通是香港通用的交通與消費儲值卡，可用於港鐵、巴士、渡輪、便利店。遊客可在機場、港鐵站購買實體卡，也可用手機開通。餘額可退。',
      'Octopus is a stored-value card for transport and shopping — MTR, buses, ferries and convenience stores. Visitors can buy a physical card at the airport or MTR stations, or add one to a phone. The balance is refundable.',
    ),
    source: SOURCE_TAGS.compiled,
  },
  {
    id: 'endorsement',
    icon: '🛂',
    title: tri('签注 vs 签证', '簽注 vs 簽證', 'Endorsement vs visa'),
    body: tri(
      '“签注”是内地往来港澳通行证上的赴港许可（如旅游签注）；“签证 / 进入许可”是香港入境事务处签发的逗留资格。前者在内地办，后者在香港端审批，两者不是一回事。',
      '「簽注」是內地往來港澳通行證上的赴港許可（如旅遊簽注）；「簽證 / 進入許可」是香港入境事務處簽發的逗留資格。前者在內地辦，後者在香港端審批，兩者不是一回事。',
      'An "endorsement" is the travel permit notation issued on the mainland travel document; a "visa / entry permit" is issued by Hong Kong\'s Immigration Department. Different authorities, different documents.',
    ),
    source: SOURCE_TAGS.official,
  },
  {
    id: 'apps',
    icon: '📱',
    title: tri('常用 App', '常用 App', 'Useful apps'),
    body: tri(
      '出行导航用高德 / Google Maps；港铁出行查 MTR Mobile；的士与巴士用 HKTaxi / Citymapper；在港支付与交通可用八达通 App；及时接收官方消息用「智方便」与政府新闻 App。',
      '出行導航用高德 / Google Maps；港鐵出行查 MTR Mobile；的士與巴士用 HKTaxi / Citymapper；在港支付與交通可用八達通 App；及時接收官方訊息用「智方便」與政府新聞 App。',
      'Navigation: Amap / Google Maps; MTR: MTR Mobile; taxis & buses: HKTaxi / Citymapper; payments & transport: Octopus app; official updates: iAM Smart and government news apps.',
    ),
    source: SOURCE_TAGS.compiled,
  },
  {
    id: 'emergency',
    icon: '☎️',
    title: tri('紧急电话', '緊急電話', 'Emergency'),
    body: tri(
      '香港紧急报警 / 救护 / 消防统一拨打 999。内地游客也可拨 110 / 120 经内地漫游转接。遇旅游纠纷可联系香港旅游发展局热线或消费者委员会。',
      '香港緊急報警 / 救護 / 消防統一撥打 999。內地遊客也可撥 110 / 120 經內地漫遊轉接。遇旅遊糾紛可聯繫香港旅遊發展局熱線或消費者委員會。',
      'Dial 999 for police, ambulance and fire in Hong Kong. Mainland visitors may also reach 110 / 120 via roaming. For travel disputes, contact the Hong Kong Tourism Board hotline or the Consumer Council.',
    ),
    source: SOURCE_TAGS.official,
  },
];

// ---------------------------------------------------------------------------
// 术语悬浮词典
// ---------------------------------------------------------------------------
export interface GlossaryTerm {
  id: string;
  term: string;
  en: string;
  short: Triple;
  detail: Triple;
  source: SourceTag;
}

export const GLOSSARY: GlossaryTerm[] = [
  {
    id: 'iang',
    term: 'IANG',
    en: 'Non-local graduates stay / return',
    short: tri('非本地毕业生留港 / 回港就业安排', '非本地畢業生留港 / 回港就業安排', 'Stay/return scheme for non-local graduates'),
    detail: tri(
      '在香港完成合资格课程的非本地毕业生，可申请留港或回港工作，无需先取得雇主担保。首申通常有 24 个月逗留期，续签需满足受雇或创业条件。',
      '在香港完成合資格課程的非本地畢業生，可申請留港或回港工作，無需先取得僱主擔保。首申通常有 24 個月逗留期，續簽需滿足受僱或創業條件。',
      'Non-local graduates of eligible HK programmes may stay or return to work without a job offer. The first grant is usually 24 months; extension requires employment or business activity.',
    ),
    source: SOURCE_TAGS.official,
  },
  {
    id: 'ttps',
    term: '高才通',
    en: 'Top Talent Pass Scheme',
    short: tri('高端人才通行证计划', '高端人才通行證計劃', 'Top Talent Pass Scheme'),
    detail: tri(
      '面向高收入人士与全球百强大学毕业生，分 A / B / C 三类，获批后可来港工作或创业，通常无需先在港获聘。收入与院校名单门槛以入境事务处最新公布为准。',
      '面向高收入人士與全球百強大學畢業生，分 A / B / C 三類，獲批後可來港工作或創業，通常無需先在港獲聘。收入與院校名單門檻以入境事務處最新公佈為準。',
      'For high earners and graduates of top-100 universities, in categories A / B / C. Successful applicants may work or start a business without a prior job offer. Thresholds follow the Immigration Department.',
    ),
    source: SOURCE_TAGS.official,
  },
  {
    id: 'qmasi',
    term: '优才',
    en: 'Quality Migrant Admission Scheme',
    short: tri('优秀人才入境计划', '優秀人才入境計劃', 'Quality Migrant Admission Scheme'),
    detail: tri(
      '以计分制遴选高技术人才或优才来港定居，无需先取得雇主聘用。综合计分考虑年龄、学历、工作经验、语言等；门槛与计分表以入境事务处最新公告为准。',
      '以計分制遴選高技術人才或優才來港定居，無需先取得僱主聘用。綜合計分考慮年齡、學歷、工作經驗、語言等；門檻與計分表以入境事務處最新公告為準。',
      'A points-based scheme to attract skilled and talented people to settle in Hong Kong without a job offer. Points cover age, education, experience and language; see the Immigration Department for the current criteria.',
    ),
    source: SOURCE_TAGS.official,
  },
  {
    id: 'gep',
    term: '一般就业政策',
    en: 'General Employment Policy',
    short: tri('专业人士来港就业的一般政策', '專業人士來港就業的一般政策', 'General Employment Policy for professionals'),
    detail: tri(
      '针对非内地专业人士，通常需先获香港雇主聘用，且岗位与申请人资历匹配、本地难以觅得合适人选。内地居民一般走「输入内地人才计划」。',
      '針對非內地專業人士，通常需先獲香港僱主聘用，且崗位與申請人資歷匹配、本地難以覓得合適人選。內地居民一般走「輸入內地人才計劃」。',
      'For non-mainland professionals, usually requires a job offer from a HK employer and a match of skills with a local recruitment difficulty. Mainland residents generally use the ASMTP instead.',
    ),
    source: SOURCE_TAGS.official,
  },
  {
    id: 'octopus-term',
    term: '八达通',
    en: 'Octopus',
    short: tri('交通与消费储值卡', '交通與消費儲值卡', 'Stored-value transport & payment card'),
    detail: tri(
      '可用于港铁、巴士、渡轮、便利店及众多零售商。实体卡可退余额；手机八达通支持线上加值。',
      '可用於港鐵、巴士、渡輪、便利店及眾多零售商。實體卡可退餘額；手機八達通支援線上加值。',
      'Usable on the MTR, buses, ferries, convenience stores and many retailers. Physical cards allow balance refunds; mobile Octopus supports top-up online.',
    ),
    source: SOURCE_TAGS.compiled,
  },
  {
    id: 'crossing',
    term: '过关',
    en: 'Immigration clearance',
    short: tri('出入境检查', '出入境檢查', 'Border inspection'),
    detail: tri(
      '内地与香港分属不同关税与出入境管辖区，往来需经口岸办理出境与入境手续。西九龙站「一地两检」可在同一大楼完成两地流程。',
      '內地與香港分屬不同關稅與出入境管轄區，往來需經口岸辦理出境與入境手續。西九龍站「一地兩檢」可在同一大樓完成兩地流程。',
      'The mainland and Hong Kong are separate immigration and customs jurisdictions. At West Kowloon Station, "co-location" lets you clear both sides in one building.',
    ),
    source: SOURCE_TAGS.official,
  },
];

// ---------------------------------------------------------------------------
// 费用与时间总表（区间参考，可导出 CSV）
// ---------------------------------------------------------------------------
export interface CostRow {
  id: string;
  branch: 'study' | 'work' | 'travel';
  item: Triple;
  cost: Triple;
  timing: Triple;
  source: SourceTag;
}

export const COST_ROWS: CostRow[] = [
  { id: 'c1', branch: 'travel', item: tri('港澳通行证 + 旅游签注', '港澳通行證 + 旅遊簽註', 'Travel permit + endorsement'), cost: tri('约 ¥100–150 / 次', '約 ¥100–150 / 次', '≈ CNY 100–150'), timing: tri('通常 7–10 个工作日', '通常 7–10 個工作日', '≈ 7–10 working days'), source: SOURCE_TAGS.compiled },
  { id: 'c2', branch: 'travel', item: tri('高铁往返（深圳—西九龙）', '高鐵往返（深圳—西九龍）', 'HSR return (Shenzhen–West Kowloon)'), cost: tri('约 ¥160–320 / 人', '約 ¥160–320 / 人', '≈ CNY 160–320'), timing: tri('单程约 20–60 分钟', '單程約 20–60 分鐘', '≈ 20–60 min each way'), source: SOURCE_TAGS.compiled },
  { id: 'c3', branch: 'travel', item: tri('在港住宿（经济型）', '在港住宿（經濟型）', 'Budget accommodation'), cost: tri('约 ¥400–900 / 晚', '約 ¥400–900 / 晚', '≈ CNY 400–900 / night'), timing: tri('按行程天数', '按行程天數', 'per night'), source: SOURCE_TAGS.compiled },
  { id: 'c4', branch: 'study', item: tri('港校授课型硕士学费', '港校授課型碩士學費', 'Taught master\'s tuition'), cost: tri('约 HK$120,000–400,000 / 年', '約 HK$120,000–400,000 / 年', '≈ HKD 120k–400k / year'), timing: tri('1–2 年居多', '1–2 年居多', 'mostly 1–2 years'), source: SOURCE_TAGS.compiled },
  { id: 'c5', branch: 'study', item: tri('学生签证申请费', '學生簽證申請費', 'Student visa fee'), cost: tri('约 HK$230 起', '約 HK$230 起', 'from ≈ HKD 230'), timing: tri('录取后 6–10 周', '錄取後 6–10 週', '≈ 6–10 weeks after offer'), source: SOURCE_TAGS.official },
  { id: 'c6', branch: 'study', item: tri('在港生活与住宿（自费）', '在港生活與住宿（自費）', 'Living & housing (self-funded)'), cost: tri('约 HK$8,000–20,000 / 月', '約 HK$8,000–20,000 / 月', '≈ HKD 8k–20k / month'), timing: tri('按学年', '按學年', 'per month'), source: SOURCE_TAGS.compiled },
  { id: 'c7', branch: 'work', item: tri('工作签证 / 进入许可', '工作簽證 / 進入許可', 'Work visa / entry permit'), cost: tri('约 HK$230–2,000（视类别）', '約 HK$230–2,000（視類別）', '≈ HKD 230–2,000 by type'), timing: tri('通常 4–12 周', '通常 4–12 週', '≈ 4–12 weeks'), source: SOURCE_TAGS.official },
  { id: 'c8', branch: 'work', item: tri('香港身份证申领', '香港身份證申領', 'HKID application'), cost: tri('首次申领通常免费', '首次申領通常免費', 'usually free for first issue'), timing: tri('预约后到场，约 4–6 周领证', '預約後到場，約 4–6 週領證', 'appointment + ≈ 4–6 weeks'), source: SOURCE_TAGS.official },
  { id: 'c9', branch: 'work', item: tri('专业资格 / 证书考试', '專業資格 / 證書考試', 'Professional certification'), cost: tri('约 HK$500–5,000 / 科', '約 HK$500–5,000 / 科', '≈ HKD 500–5,000 / subject'), timing: tri('按考试与备考周期', '按考試與備考週期', 'varies by exam'), source: SOURCE_TAGS.compiled },
];

// ---------------------------------------------------------------------------
// 情景对比器
// ---------------------------------------------------------------------------
export interface Scenario {
  id: string;
  title: Triple;
  fit: Triple;
  tradeoff: Triple;
  branch: 'study' | 'work' | 'travel';
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'short-trip',
    title: tri('3 天短途考察', '3 天短途考察', '3-day recce trip'),
    fit: tri('预算有限、想先看看环境', '預算有限、想先看看環境', 'limited budget, scout first'),
    tradeoff: tri('只能走马观花，签注停留上限 7 天', '只能走馬觀花，簽註停留上限 7 天', 'surface-level; 7-day endorsement cap'),
    branch: 'travel',
  },
  {
    id: 'taught-master',
    title: tri('一年授课型硕士 + IANG', '一年授課型碩士 + IANG', '1-year taught master\'s + IANG'),
    fit: tri('想尽快取得学历并留港求职', '想盡快取得學歷並留港求職', 'fast route to a degree + local job search'),
    tradeoff: tri('学费高、节奏紧，不等于一定有工作', '學費高、節奏緊，不等於一定有工作', 'costly and intense; no job guarantee'),
    branch: 'study',
  },
  {
    id: 'talent-scheme',
    title: tri('高才 / 优才直接落地', '高才 / 優才直接落地', 'Talent schemes direct entry'),
    fit: tri('已有名校背景或高收入、无需雇主', '已有名校背景或高收入、無需僱主', 'top-university or high-income, no sponsor'),
    tradeoff: tri('门槛高，获批后仍需落实居住与就业', '門檻高，獲批後仍需落實居住與就業', 'high bar; still need housing and work'),
    branch: 'work',
  },
];
