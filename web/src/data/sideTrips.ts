/**
 * 延伸出行攻略：从香港顺路去澳门，以及台湾签注 / 美国签证的办理路径。
 * 说明：仅作信息导航，所有要求、费用、时长以各官方机构最新公告为准。
 * 不抓取任何平台实时价格，不代办，不收集用户信息。
 */
import { tri, type Triple } from '../lib/i18n';

export interface TripGuide {
  id: string;
  icon: string;
  title: Triple;
  summary: Triple;
  points: Triple[];
  links: { label: string; url: string }[];
}

export const SIDE_TRIPS: TripGuide[] = [
  {
    id: 'macau',
    icon: '🎲',
    title: tri('从香港去澳门', '從香港去澳門', 'Hong Kong to Macao'),
    summary: tri(
      '澳门与香港同属粤港澳大湾区，从香港去澳门需单独办理澳门签注；持香港逗留身份不等于可以入境澳门。',
      '澳門與香港同屬粵港澳大灣區，從香港去澳門需另行辦理澳門簽注；持香港逗留身份不等於可以入境澳門。',
      'Macao is a separate immigration jurisdiction. A Hong Kong visa or entry permit does not grant entry to Macao; you need a separate Macao endorsement.',
    ),
    points: [
      tri('证件：内地居民需持有效往来港澳通行证 + 澳门有效签注（G 签个人旅游 / L 签团队旅游），香港签注不能用于澳门。', '證件：內地居民需持有效往來港澳通行證 + 澳門有效簽注（G 簽個人旅遊 / L 簽團隊旅遊），香港簽注不能用於澳門。', 'Documents: mainland residents need a valid Exit-Entry Permit with a separate Macao endorsement; a Hong Kong endorsement does not work for Macao.'),
      tri('签注办理：与香港签注在同一通行证上申请，可在户籍地或居住地出入境部门办理，部分城市支持自助机续签。', '簽注辦理：與香港簽注在同一通行證上申請，可在戶籍地或居住地出入境部門辦理，部分城市支援自助機續簽。', 'Endorsement: apply at the same Exit-Entry Administration; some cities offer self-service renewal machines.'),
      tri('交通：港澳客轮（上环港澳码头 / 尖沙咀中国客运码头 → 澳门外港 / 氹仔），航程约 1 小时；亦可经港珠澳大桥穿梭巴士。', '交通：港澳客輪（上環港澳碼頭 / 尖沙咀中國客運碼頭 → 澳門外港 / 氹仔），航程約 1 小時；亦可經港珠澳大橋穿梭巴士。', 'Transport: turbojet/ferry from Sheung Wan or Tsim Sha Tsui to Macao (about 1 hour), or the Hong Kong–Zhuhai–Macao Bridge shuttle bus.'),
      tri('停留：澳门签注每次停留天数以签注核准为准（常见 7 天）；预留通关与船班时间，节假日提前订票。', '停留：澳門簽注每次停留天數以簽注核准為準（常見 7 天）；預留通關與船班時間，節假日提前訂票。', 'Stay: length follows your endorsement (commonly 7 days). Book ferry tickets early on public holidays.'),
      tri('若在港持学生签：返回香港时确认香港签注/逗留许可仍有效，多次往返请留意签注次数。', '若在港持學生簽：返回香港時確認香港簽注/逗留許可仍有效，多次往返請留意簽注次數。', 'On a student visa: make sure your Hong Kong permit is still valid when returning, and watch endorsement counts for multiple trips.'),
    ],
    links: [
      { label: '国家移民管理局', url: 'https://www.nia.gov.cn/' },
      { label: '澳门治安警察局 · 出入境', url: 'https://www.fsm.gov.mo/' },
    ],
  },
  {
    id: 'taiwan',
    icon: '🏝️',
    title: tri('去台湾地区：签注与入台证', '去臺灣地區：簽注與入臺證', 'Taiwan area: permit and entry approval'),
    summary: tri(
      '内地居民赴台湾地区需「两证」：大陆居民往来台湾通行证 + 有效签注，以及台湾方面核发的入台证。',
      '內地居民赴臺灣地區需「兩證」：大陸居民往來臺灣通行證 + 有效簽注，以及臺灣方面核發的入臺證。',
      'Mainland residents need two documents: a Mainland Resident Travel Permit for Taiwan with a valid endorsement, plus an entry permit issued by the Taiwan area authorities.',
    ),
    points: [
      tri('通行证与签注：在户籍地出入境部门申请「大陆居民往来台湾通行证」及相应签注（如个人旅游 G 签、团队旅游 L 签）。', '通行證與簽注：在戶籍地出入境部門申請「大陸居民往來臺灣通行證」及相應簽注（如個人旅遊 G 簽、團隊旅遊 L 簽）。', 'Permit and endorsement: apply at your household-registration Exit-Entry Administration for the permit and the relevant endorsement.'),
      tri('入台证：由台湾地区方面核发，通常通过有资质的旅行社等机构代为申请，个人不能直接向台方申请。', '入臺證：由臺灣地區方面核發，通常透過有資質的旅行社等機構代為申請，個人不能直接向臺方申請。', 'Entry permit: issued by the Taiwan area authorities, usually arranged through authorised agencies; individuals cannot apply directly.'),
      tri('开放个人游的城市与签注政策会调整，出行前务必核对国家移民管理局与台方最新公告。', '開放個人遊的城市與簽注政策會調整，出行前務必核對國家移民管理局與臺方最新公告。', 'Eligible cities and endorsement rules change; check the latest official announcements before travelling.'),
      tri('从香港出发：部分航线需经第三地中转；持香港逗留身份不能替代上述两证。', '從香港出發：部分航線需經第三地中轉；持香港逗留身份不能替代上述兩證。', 'From Hong Kong: some routes require a third-point transfer; a Hong Kong permit does not replace these two documents.'),
    ],
    links: [
      { label: '国家移民管理局', url: 'https://www.nia.gov.cn/' },
      { label: '海峡两岸旅游交流协会', url: 'https://www.seatour.cn/' },
    ],
  },
  {
    id: 'us',
    icon: '🗽',
    title: tri('美国签证：B1/B2 与 F1 概览', '美國簽證：B1/B2 與 F1 概覽', 'US visa: B1/B2 and F1 overview'),
    summary: tri(
      '赴美需按目的申请非移民签证：旅游/商务多用 B1/B2，留学用 F1。流程以官方 DS-160 与面谈要求为准。',
      '赴美需按目的申請非移民簽證：旅遊/商務多用 B1/B2，留學用 F1。流程以官方 DS-160 與面談要求為準。',
      'Travel to the US requires a non-immigrant visa by purpose: B1/B2 for tourism or business, F1 for study. Follow the official DS-160 and interview requirements.',
    ),
    points: [
      tri('选类型：旅游探亲商务通常 B1/B2；赴美读学位需先获学校 I-20，再申请 F1；工作另有 H1B 等类别。', '選類型：旅遊探親商務通常 B1/B2；赴美讀學位需先獲學校 I-20，再申請 F1；工作另有 H1B 等類別。', 'Choose type: B1/B2 for tourism or business, F1 for degree study (after receiving I-20), H1B and others for work.'),
      tri('在线申请：填写 DS-160 表、上传照片、缴纳签证费，预约面谈时间与地点。', '線上申請：填寫 DS-160 表、上傳照片、繳納簽證費，預約面談時間與地點。', 'Apply online: complete DS-160, upload a photo, pay the fee and schedule an interview.'),
      tri('面谈准备：带齐护照、DS-160 确认页、预约信、照片及相关证明材料；如实回答，材料真实一致。', '面談準備：帶齊護照、DS-160 確認頁、預約信、照片及相關證明材料；如實回答，材料真實一致。', 'Interview: bring passport, DS-160 confirmation, appointment letter, photo and supporting documents; answer truthfully.'),
      tri('免签计划（ESTA）仅适用于指定国家的护照持有者，内地护照一般不适用；以美国国务院公告为准。', '免簽計畫（ESTA）僅適用於指定國家的護照持有者，內地護照一般不適用；以美國國務院公告為準。', 'The Visa Waiver Program (ESTA) only covers designated nationalities and generally does not cover mainland Chinese passports; follow State Department notices.'),
      tri('费用、办理时长与免签政策会调整，本站不代办公证、认证或签证，请以官方信息为准。', '費用、辦理時長與免簽政策會調整，本站不代辦公證、認證或簽證，請以官方資訊為準。', 'Fees, processing times and waiver policies change. We do not provide agency services; rely on official information.'),
    ],
    links: [
      { label: '美国国务院 · 签证', url: 'https://travel.state.gov/content/travel/en/us-visas.html' },
      { label: 'DS-160 在线申请', url: 'https://ceac.state.gov/GenNIV/Default.aspx' },
    ],
  },
];
