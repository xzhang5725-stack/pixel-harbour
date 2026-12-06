/**
 * 长者／方言服务：识别粤语与常见方言提问，给出大字、短句、口语化的回答。
 *
 * 内容只覆盖生活场景与本站使用方式；涉及证件、医疗、报警的要求一律引导官方渠道。
 */
import { tri, type Triple } from '../lib/i18n';

export interface ElderFaq {
  id: string;
  keywords: string[];
  q: Triple;
  a: Triple;
}

/** 粤语与常见方言特征字：命中即视为方言提问。 */
const CANTONESE = /[唔冇嘅啲咗喺佢哋乜睇食饮靓掂嬲揾嗰嚟嘢嘞咯啰喎啩咩]|(?:唔该|多谢|几多|点算|边度|系咪|早晨|返工|屋企|巴士|的士)/;
const DIALECT = /(?:阿拉|侬|俺|咱|咋|啥|嘎|晓得|巴适|么得|搞啥|弄啥|咋整|啥子|老伴|囡囡|阿公|阿婆|后生)/;

export function detectDialect(text: string): 'cantonese' | 'dialect' | null {
  if (CANTONESE.test(text)) return 'cantonese';
  if (DIALECT.test(text)) return 'dialect';
  return null;
}

export const ELDER_FAQS: ElderFaq[] = [
  {
    id: 'elder-id',
    keywords: ['证件', '通行证', '护照', '身份证', '签字', '签注', '證件', '通行證', 'id', 'document'],
    q: tri('我需要带什么证件？', '我需要帶什麼證件？', 'What documents should I bring?'),
    a: tri(
      '长者出门请带三样：① 港澳通行证或护照；② 香港身份证（如果在港停留超过 180 天）；③ 医院或药物的说明单（如果有）。证件放在贴身小袋，不要交给陌生人保管。具体入境要求请看香港入境事务处官网。',
      '長者出門請帶三樣：① 港澳通行證或護照；② 香港身份證（如在港停留超過 180 天）；③ 醫院或藥物說明單（如有）。證件放在貼身小袋，不要交給陌生人保管。具體入境要求請看香港入境事務處官網。',
      'Bring three things: (1) travel permit or passport; (2) HKID if staying over 180 days; (3) any hospital or medicine notes. Keep documents in a small pouch and never hand them to strangers. Check the Immigration Department website for exact rules.',
    ),
  },
  {
    id: 'elder-emergency',
    keywords: ['紧急', '报警', '急救', '救护', '999', '走失', '电话', '報警', '急救電話', 'emergency', 'police'],
    q: tri('遇到紧急情况打什么电话？', '遇到緊急情況打什麼電話？', 'What number do I call in an emergency?'),
    a: tri(
      '在香港，报警、消防、救护车都打 999，普通话可以说「我需要救护车／警察」。走失时先站在原地别乱走，找一个穿制服的港铁职员或警察帮忙，并给家人打电话。',
      '在香港，報警、消防、救護車都打 999，普通話可以說「我需要救護車／警察」。走失時先站在原地別亂走，找一位穿制服的港鐵職員或警察幫忙，並給家人打電話。',
      'In Hong Kong, call 999 for police, fire or ambulance. You can say "I need an ambulance" in Mandarin. If lost, stay where you are, find a uniformed MTR staff member or police officer, and call your family.',
    ),
  },
  {
    id: 'elder-medical',
    keywords: ['看病', '医院', '医生', '药', '诊所', '看醫生', '醫院', 'doctor', 'hospital'],
    q: tri('在香港怎么看病？', '在香港怎麼看病？', 'How do I see a doctor in Hong Kong?'),
    a: tri(
      '小病先去药房问药剂师，或直接去公立医院急症室。非紧急可先电话预约诊所。记得带证件与正在吃的药盒。公立急症室会按病情严重程度排队，不是先到先看。',
      '小病先去藥房問藥劑師，或直接去公立醫院急症室。非緊急可先電話預約診所。記得帶證件與正在吃的藥盒。公立急症室會按病情嚴重程度排隊，不是先到先看。',
      'For minor issues, ask a pharmacist or go to a public hospital emergency department. For non-urgent care, call a clinic for an appointment. Bring your ID and medicine boxes. Public emergency rooms triage by severity, not arrival order.',
    ),
  },
  {
    id: 'elder-transport',
    keywords: ['坐车', '地铁', ' bus', '巴士', '的士', '打车', '八达通', '交通', '地鐵', '打的', 'transport', 'mtr'],
    q: tri('在香港怎么坐车？', '在香港怎麼坐車？', 'How do I get around Hong Kong?'),
    a: tri(
      '最方便是办一张八达通卡，地铁、巴士、渡轮和小巴都能用。地铁站内有升降机，长者可以走宽闸机。的士起步价约 27 港币，现金或八达通都可付。过马路要看红绿灯，车辆靠左行驶。',
      '最方便是辦一張八達通卡，地鐵、巴士、渡輪和小巴都能用。地鐵站內有升降機，長者可以走寬閘機。的士起步價約 27 港幣，現金或八達通都可付。過馬路要看紅綠燈，車輛靠左行駛。',
      'An Octopus card works on the MTR, buses, ferries and minibuses. MTR stations have lifts and wide gates. Taxis start around HK$27 and take cash or Octopus. Watch the lights when crossing; traffic drives on the left.',
    ),
  },
  {
    id: 'elder-scam',
    keywords: ['被骗', '骗局', '中介', '收费', '押金', '诈骗', '被騙', '中介費', 'scam', 'fraud'],
    q: tri('怎么防止被骗？', '怎麼防止被騙？', 'How do I avoid scams?'),
    a: tri(
      '记住三句话：① 不要先把钱转给陌生人；② 不要把手提电话或证件交给别人操作；③ 说「保证拿到签证／工作」的收费中介不要信。遇到疑问先打 999 或找警方求助。',
      '記住三句話：① 不要先把錢轉給陌生人；② 不要把手提電話或證件交給別人操作；③ 說「保證拿到簽證／工作」的收費中介不要信。遇到疑問先打 999 或找警方求助。',
      'Remember three rules: never transfer money to a stranger first; never hand over your phone or documents; and avoid paid agents promising guaranteed visas or jobs. When in doubt, call 999 or ask the police.',
    ),
  },
  {
    id: 'elder-weather',
    keywords: ['台风', '下雨', '天气', '暴雨', '颱風', '天氣', 'typhoon', 'weather'],
    q: tri('台风天要注意什么？', '颱風天要注意什麼？', 'What should I do in a typhoon?'),
    a: tri(
      '天文台挂八号风球或红色暴雨警告时，尽量留在室内，不要去海边和山顶。港铁与巴士可能减班，出门前先看新闻或天文台网站。玻璃窗前要站远一点。',
      '天文台掛八號風球或紅色暴雨警告時，尽量留在室內，不要去海邊和山頂。港鐵與巴士可能減班，出門前先看新聞或天文台網站。玻璃窗前要站遠一點。',
      'During a No. 8 typhoon signal or red rainstorm, stay indoors and avoid the seaside and hilltops. Transport may be reduced; check the Observatory or news before leaving. Keep away from windows.',
    ),
  },
  {
    id: 'elder-language',
    keywords: ['听不懂', '粤语', '普通话', '语言', '翻譯', '聽不懂', '普通話', 'cantonese', 'language'],
    q: tri('听不懂粤语怎么办？', '聽不懂粵語怎麼辦？', 'What if I do not understand Cantonese?'),
    a: tri(
      '香港大部分服务人员会说普通话，商场和医院也有普通话指示。你可以说「唔该，请讲普通话」，或用手机打字给对方看。本站的「粤语口袋词卡」也能帮你认日常用词。',
      '香港大部分服務人員會說普通話，商場和醫院也有普通話指示。你可以說「唔該，請講普通話」，或用手機打字給對方看。本站的「粵語口袋詞卡」也能幫你認日常用詞。',
      'Most service staff speak Mandarin, and malls and hospitals have Mandarin signs. Say "Please speak Mandarin" or show typed text on your phone. The Cantonese pocket cards here also help with daily words.',
    ),
  },
  {
    id: 'elder-app',
    keywords: ['怎么用', '使用', '按钮', '字太小', '怎么用这个', '字太小了', 'how to use', 'font'],
    q: tri('这个助手怎么用？', '這個助手怎麼用？', 'How do I use this assistant?'),
    a: tri(
      '很简单：点右下角的助手头像打开窗口，在下面输入你想问的话，再按「发送」。字太小的话，按一下窗口里的「长者模式」，字会变大。也可以直接点上面的快捷问题。',
      '很簡單：點右下角的助手頭像開啟視窗，在下面輸入你想問的話，再按「傳送」。字太小的話，按一下視窗裡的「長者模式」，字會變大。也可以直接點上面的快捷問題。',
      'Tap the assistant icon at the bottom right, type your question and press Send. If the text is small, turn on Senior mode in the window. You can also tap one of the quick questions.',
    ),
  },
];

export function matchElderFaq(question: string): ElderFaq | null {
  const q = question.toLowerCase();
  return ELDER_FAQS.find((f) => f.keywords.some((k) => q.includes(k.toLowerCase()))) ?? null;
}

/** 长者模式的开场白（按界面语言切换）。 */
export function elderGreeting(lang: string): string {
  if (lang === 'en') return 'Senior mode is on. Ask in Cantonese or your local dialect; I will answer in short, clear sentences.';
  if (lang === 'zh-Hant') return '長者模式已開啟。你可以用粵語或家鄉話提問，我會用大字、短句慢慢回答。';
  return '长者模式已开启。你可以用粤语或家乡话提问，我会用大字、短句慢慢回答。';
}
