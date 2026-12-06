/**
 * 学习 / 留学分支：学生签准备事项清单、模板、案例、时间线。
 *
 * 所有要求以入境事务处官方文件核对清单为准；本站仅做整理与导航。
 */

export interface ChecklistItem {
  id: string;
  /** 分组：必办 / 建议办 / 选办 */
  tier: 'required' | 'recommended' | 'optional';
  title: string;
  detail: string;
  /** 办理/准备时间参考 */
  timing: string;
  /** 相关模板 id */
  templateIds?: string[];
  /** 官方来源 */
  officialLinks?: { label: string; url: string }[];
  /** 注意事项 */
  notes?: string[];
}

export interface DocumentTemplate {
  id: string;
  title: string;
  purpose: string;
  /** 模板正文（Markdown 风格） */
  body: string;
  /** 使用提示 */
  tips: string[];
}

/** 学生签准备事项清单（内地学生 + 非内地学生通用框架）。 */
export const STUDY_VISA_CHECKLIST: ChecklistItem[] = [
  {
    id: 'sv-admission',
    tier: 'required',
    title: '获得正式录取通知（Offer）',
    detail:
      '拿到学校发出的录取通知书原件/电子版。这是申请学生签的前置条件——没有录取无法递交学生签申请。',
    timing: '一般在开放申请后的数周至数月内发放',
    notes: ['接受录取后学校会寄出正式通知，注意保留纸质件与电子件', '留意有条件录取的补件期限'],
    officialLinks: [
      { label: '各校官方招生页见「港校官方链接」板块', url: 'https://admissions.hku.hk/' },
    ],
  },
  {
    id: 'sv-id',
    tier: 'required',
    title: '有效旅行证件（护照 / 往来港澳通行证及有效签注）',
    detail:
      '内地学生通常使用《往来港澳通行证》及其有效签注入境香港；非内地学生一般使用护照。证件有效期须覆盖整个逗留期。',
    timing: '递交申请前完成',
    notes: [
      '证件剩余有效期过短可能导致申请被拒',
      '往来港澳通行证须有有效赴港签注',
      '签注过期需先在内地公安机关出入境管理部门办理签注',
    ],
    officialLinks: [
      { label: '国家移民管理局', url: 'https://www.nia.gov.cn/' },
      { label: '国家移民管理局 自助服务', url: 'https://s.nia.gov.cn/' },
    ],
  },
  {
    id: 'sv-photo',
    tier: 'required',
    title: '证件照片（符合规格）',
    detail: '近期正面免冠彩色证件照，须符合入境事务处要求的尺寸、背景与格式。',
    timing: '递交时提交',
    notes: ['可在快照店或自助照相设施拍摄，拍摄时说明用途为「香港学生签」'],
  },
  {
    id: 'sv-forms',
    tier: 'required',
    title: '申请表格（ID 91 与相关附表）',
    detail:
      '按官方指引填写并签署。表格可在入境事务处网站下载，或使用可填写 PDF。',
    timing: '与递交申请同步',
    officialLinks: [
      {
        label: '入境事务处：学生签证／进入许可（含表格下载）',
        url: 'https://www.gov.hk/sc/nonresidents/visarequire/visasentrypermits/applystudy.htm',
      },
    ],
  },
  {
    id: 'sv-funds',
    tier: 'required',
    title: '证明文件：录取通知、资金证明、学习计划、学历证明等',
    detail:
      '按官方「须递交的申请表格及文件核对清单」逐项准备。非内地学生与内地学生的证明文件清单不同，请以对应栏目为准。',
    timing: '递交前备齐',
    templateIds: ['tpl-fund-statement', 'tpl-study-plan', 'tpl-material-checklist'],
    notes: [
      '资金证明通常需要显示存款人姓名、金额与银行盖章',
      '学历证明须附教务处盖章或可验证的电子版',
      '内地学生还需提交相关批文/确认文件（以官方清单为准）',
    ],
    officialLinks: [
      {
        label: '入境事务处：学生签申请手续与文件核对清单',
        url: 'https://www.gov.hk/sc/nonresidents/visarequire/visasentrypermits/applystudy.htm',
      },
    ],
  },
  {
    id: 'sv-apply',
    tier: 'required',
    title: '递交申请（网上申请或指定地点）',
    detail:
      '按官方指引选择适合的递交方式。网上申请可全程追踪进度。',
    timing: '建议在开学前尽早递交',
    officialLinks: [
      {
        label: '学生签官方递交与查询',
        url: 'https://www.gov.hk/sc/nonresidents/visarequire/visasentrypermits/applystudy.htm',
      },
    ],
  },
  {
    id: 'sv-arrival',
    tier: 'required',
    title: '抵港后办理学生签签发与逗留条件确认',
    detail:
      '抵港后按指示领取进入许可，并留意逗留期限、报读学校与工作限制等逗留条件。',
    timing: '抵港后尽快',
    officialLinks: [
      { label: '入境事务处：学生服务总览（含逗留条件）', url: 'https://www.immd.gov.hk/hks/services/visas/study.html' },
    ],
  },
  {
    id: 'sv-hkid',
    tier: 'recommended',
    title: '预约办理香港身份证',
    detail:
      '获准在港逗留并获发进入许可的 newcomers，须在抵港后 30 天内办理香港身份证登记。需先在官方系统预约。',
    timing: '抵港后 30 天内',
    officialLinks: [
      { label: '网上预约申领身份证', url: 'https://www.gov.hk/icbooking' },
      { label: '人事登记办事处地址与办公时间', url: 'https://www.immd.gov.hk/hkt/press/press-releases/20250618.html' },
    ],
  },
  {
    id: 'sv-bank',
    tier: 'recommended',
    title: '开立香港银行账户',
    detail:
      '部分学费缴纳、奖学金发放与日常生活需要本地账户。可先准备好开户证明（录取通知、身份证、住址证明）。',
    timing: '抵港后 1-2 周',
    notes: ['开户通常需要面见，提前预约', '不同银行对非本地学生的最低存款要求不同，以银行公告为准'],
    officialLinks: [{ label: '香港金融管理局：持牌银行与货币兑换商', url: 'https://www.hkma.gov.hk/' }],
  },
  {
    id: 'sv-hkid-followup',
    tier: 'recommended',
    title: '确认学生签续期与 IANG 衔接',
    detail:
      '在读期间须在逗留期限到期前办理延长逗留期限。毕业后若符合条件，可申请 IANG 留港求职。',
    timing: '逗留期限届满前 3 个月',
    officialLinks: [
      { label: '延长逗留期限（学生）', url: 'https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/students.htm' },
      { label: 'IANG 官方说明', url: 'https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/IANGentrants.htm' },
    ],
  },
  {
    id: 'sv-accommodation',
    tier: 'recommended',
    title: '住宿安排',
    detail: '校内宿舍需按学校通知申请；校外租房可从学校平台或持牌地产代理处了解房源。',
    timing: '获录取后即开始留意',
    notes: ['签约前确认佣金与租期条款', '香港租房一般要求押金与按月租金'],
  },
  {
    id: 'sv-orientation',
    tier: 'optional',
    title: '抵港前的行前准备（住宿、手机卡、八达通、汇率）',
    detail:
      '办理港澳通行证签注、准备换汇与支付方式、了解八达通与手机网络情况，让落地更顺畅。',
    timing: '出发前一周',
    officialLinks: [
      { label: '八达通乘客服务', url: 'https://www.octopus.com.hk/' },
      { label: '香港金融管理局：外币兑换指引', url: 'https://www.hkma.gov.hk/' },
    ],
  },
];

/** 学生签办理时间线。 */
export interface TimelineStep {
  order: number;
  phase: string;
  title: string;
  detail: string;
  duration: string;
}

export const STUDY_TIMELINE: TimelineStep[] = [
  {
    order: 1,
    phase: '选校阶段',
    title: '确定目标院校与专业',
    detail: '在港校官方招生页核对课程要求、学制、开学时间与申请截止日期。',
    duration: '1-3 个月',
  },
  {
    order: 2,
    phase: '申请阶段',
    title: '递交申请与准备材料',
    detail: '按各校要求提交成绩单、推荐信、语言成绩与作品集；同步准备资金证明与学习计划。',
    duration: '2-6 周',
  },
  {
    order: 3,
    phase: '录取阶段',
    title: '接收录取并确认入读',
    detail: '核对录取条件（若有），确认后学校发出正式录取通知。',
    duration: '2-8 周',
  },
  {
    order: 4,
    phase: '签证阶段',
    title: '办理港澳通行证签注 + 递交学生签申请',
    detail:
      '先在内地办妥往来港澳通行证及有效赴港签注，再按入境事务处清单递交学生签申请。',
    duration: '证件 1-2 周 + 签注 7 个工作日左右 + 学生签审批',
  },
  {
    order: 5,
    phase: '抵港阶段',
    title: '抵港、领证、办身份证',
    detail: '抵港后领取进入许可，30 天内预约办理香港身份证，开立银行账户与八达通。',
    duration: '抵港后 1-4 周',
  },
  {
    order: 6,
    phase: '在读阶段',
    title: '注册入学、续期准备',
    detail: '完成注册与迎新；在逗留期限届满前 3 个月准备延长逗留期限所需材料。',
    duration: '每年',
  },
  {
    order: 7,
    phase: '毕业阶段',
    title: '毕业与 IANG 衔接',
    detail: '毕业后如符合条件，凭 IANG 留港求职或回港就业。',
    duration: '毕业后即时',
  },
];

/** 填写模板。 */
export const STUDY_TEMPLATES: DocumentTemplate[] = [
  {
    id: 'tpl-fund-statement',
    title: '资金证明说明（模板）',
    purpose: '向签证官说明资金来源、金额与足以覆盖学期的计算逻辑。',
    body: `资金证明说明

一、申请人资料
姓名：____________
证件号码：____________
拟就读院校及课程：____________
拟入读学年：____________
已缴学费金额：____________

二、资金来源说明
1. 存款来源：本人 / 父母 / 法定监护人 / 其他 ____________
2. 资金形成过程（简述）：____________
3. 相关证明文件清单：
   - 银行存款证明（银行盖章）：____________
   - 资助人声明（如适用）：____________
   - 收入证明 / 资产证明：____________

三、金额计算
学费（以录取通知为准）：____________
住宿及生活费预算：____________
合计可支配资金：____________
可支配资金 ÷ 学年月数 = 每月可支配金额：____________

四、声明
本人确认以上资料真实、准确，并知悉香港入境事务处可能要求补充其他证明文件。

签署：____________  日期：____________`,
    tips: [
      '金额与存款证明上的数字必须对得上',
      '资助人声明需与资助人身份证明一并提交',
      '不要填写无法提供凭证的数字',
    ],
  },
  {
    id: 'tpl-study-plan',
    title: '学习计划模板',
    purpose: '说明就读动机、课程内容、未来的学习与职业规划。',
    body: `学习计划

一、个人背景
最高学历：____________
就读院校与专业：____________
毕业时间：____________
现有工作/实习经历：____________
语言能力（粤语/英语）：____________

二、为什么选择该课程
（说明课程与你的背景、目标之间的关联，200-400 字）
____________

三、课程内容与我的匹配点
已修读的相关课程 / 经历：
1. ____________
2. ____________
与本课程共通的知识基础：____________

四、学习计划
- 第一个学期重点：____________
- 第二个学期重点：____________
- 毕业前的目标（毕业项目 / 实习 / 论文方向）：____________

五、毕业后的规划
短期（1 年内）：____________
长期（3-5 年）：____________

六、其他说明
（可补充：为何选择香港而非其他地区、是否有在港实习或工作的经验等）
____________

签署：____________  日期：____________`,
    tips: [
      '动机要具体，避免泛泛而谈',
      '把课程名称与你修过的具体课程对应起来',
      '毕业规划应体现你在认真思考这件事',
    ],
  },
  {
    id: 'tpl-material-checklist',
    title: '材料核对表',
    purpose: '递交前逐项打勾，避免因漏件被退回。',
    body: `学生签材料核对表（递交前逐项确认）

【必备】
□ 有效旅行证件（通行证+签注 / 护照）原件及复印件
□ 证件照片（符合规格）
□ 申请表格及附表，已完整填写并签署
□ 学校录取通知（正式版）
□ 资金证明（银行盖章）
□ 学历证明 / 成绩单（附证明文件）
□ 学习计划
□ 其他按个案要求补充的文件

【视情况】
□ 在港保证人文件（如适用）
□ 住宿证明（如适用）
□ 内地学生相关批文/确认文件（如适用）
□ 委托他人递交的授权书（如适用）

【递交前最后确认】
□ 所有文件在有效期内
□ 所有复印件清晰可读
□ 已预约/已知递交地点与办公时间
□ 已记录递交回执编号
□ 已保存递交日期，以便日后查询审批进度

递交日期：____________
递交地点：____________
回执编号：____________`,
    tips: ['对照入境事务处官网的正式清单再核一遍', '回执编号一定要拍照留存'],
  },
];

/** 案例（脱敏、仅作流程参考）。 */
export interface StudyCase {
  id: string;
  title: string;
  background: string;
  steps: string[];
  outcome: string;
  lesson: string;
}

export const STUDY_CASES: StudyCase[] = [
  {
    id: 'case-1',
    title: '内地本科应届 → 港校授课型硕士',
    background: '某 211 高校会计学本科毕业，雅思 6.5，毕业后未就业。',
    steps: [
      '对比港大、中大、浸会三校的会计相关授课型硕士课程与申请要求',
      '按各校要求递交成绩单与语言成绩',
      '获浸会录取并确认入读',
      '办理往来港澳通行证及赴港签注',
      '按官方清单递交学生签申请（含资金证明与学习计划）',
      '抵港后 30 天内预约办理香港身份证，开立银行账户',
    ],
    outcome: '完成注册入学，在读期间参与学校安排的实习。',
    lesson: '语言成绩可以在申请期间补考，但资金证明与学习计划要提前写好，不能临时赶。',
  },
  {
    id: 'case-2',
    title: '未获录取 → 转向副学士 + 衔接本科',
    background: '某内地学生高考分数未达港校本科要求，但希望尽快在港学习。',
    steps: [
      '查询香港都会大学等院校的副学士与高级文凭课程',
      '准备副学士申请材料（含高中成绩与英语证明）',
      '获副学士录取，办理学生签',
      '在读期间保持成绩，衔接第三年本科课程',
    ],
    outcome: '以副学士入学，后续衔接本科课程，继续在港完成本科学业。',
    lesson: '未获本科录取不等于来不了，先读起来，路径可以调整。',
  },
  {
    id: 'case-3',
    title: '先工作后进修（工作转学签）',
    background: '某内地人士先持工作身份在港从事 IT 工作 1 年，之后希望攻读硕士。',
    steps: [
      '通过雇主申请并取得工作身份来港',
      '在职期间积累项目经验与英语能力',
      '申请授课型硕士并取得录取',
      '按官方要求办理转入学习身份',
      '毕业后申请 IANG 留港求职',
    ],
    outcome: '完成硕士学位并利用 IANG 继续在港发展。',
    lesson: '旅游身份不能直接转工作，一切转换都要走正式签证路径。',
  },
];
