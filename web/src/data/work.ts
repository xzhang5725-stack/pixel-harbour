/**
 * 工作分支数据：岗位、证书要求、风险提示、语言能力。
 *
 * 重要声明：所有证书要求均标注「以雇主和官方最新要求为准」。
 * 本站不售卖课程、不承诺包过、不提供代办服务。
 */

/** 三类工作需求。 */
export type WorkMode = 'parttime' | 'fulltime' | 'cert';

export interface WorkModeInfo {
  id: WorkMode;
  title: string;
  subtitle: string;
  /** 该模式下的关键问题 id 前缀 */
  questionKeys: string[];
  /** 典型入境身份路径说明 */
  identityPaths: { title: string; detail: string; link?: { label: string; url: string } }[];
}

export const WORK_MODES: WorkModeInfo[] = [
  {
    id: 'fulltime',
    title: '全职工作',
    subtitle: '受雇于香港雇主，长期在港任职',
    questionKeys: ['wk_role', 'wk_exp', 'wk_edu', 'wk_lang_canto', 'wk_lang_eng', 'wk_employer'],
    identityPaths: [
      {
        title: '一般就业政策（受雇于香港雇主）',
        detail:
          '由香港雇主为你申请工作签证并以受雇人身份来港。核心是雇主愿意为你担保。',
        link: {
          label: '入境事务处：一般就业政策',
          url: 'https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/GEPentrants.htm',
        },
      },
      {
        title: '输入内地人才计划（技术专才类别）',
        detail: '适用于具备香港所需专才技能、且已获香港雇主聘用的人士。',
        link: {
          label: '入境事务处：输入内地人才计划',
          url: 'https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/ASMTPentrants.htm',
        },
      },
      {
        title: 'IANG（非本地毕业生留港／回港就业安排）',
        detail:
          '如果你是在港毕业的非本地学生，毕业后可直接凭 IANG 留港求职，无需先有雇主担保。',
        link: {
          label: '入境事务处：IANG 官方说明',
          url: 'https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/IANGentrants.htm',
        },
      },
      {
        title: '高端人才通行证计划（高才）',
        detail: '按收入或名校背景申请，与雇主担保无关，可到港后再找工作。',
        link: {
          label: '入境事务处：高才计划',
          url: 'https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/TTPSentrants.htm',
        },
      },
    ],
  },
  {
    id: 'parttime',
    title: '兼职工作',
    subtitle: '课余或旅居期间的非全职岗位',
    questionKeys: ['wk_role', 'wk_exp', 'wk_edu', 'wk_lang_canto', 'wk_lang_eng', 'wk_campus_job'],
    identityPaths: [
      {
        title: '学生签证下的校园兼职',
        detail:
          '持学生签在读期间，院校对校内兼职通常有工时上限与审批要求，须先取得学校与入境处的批准。',
        link: {
          label: '入境事务处：学生签逗留条件',
          url: 'https://www.immd.gov.hk/hks/services/visas/study.html',
        },
      },
      {
        title: '旅游身份下的短期工作',
        detail: '旅游身份不可受雇于本地雇主工作。短期工作需依正式签证安排。',
      },
    ],
  },
  {
    id: 'cert',
    title: '考证提升',
    subtitle: '为特定岗位或专业资格做准备',
    questionKeys: ['wk_cert_field', 'wk_cert_level', 'wk_edu', 'wk_lang_eng', 'wk_cert_time'],
    identityPaths: [
      {
        title: '在港就读并考证',
        detail: '选择开设相关课程的院校，凭学生签在港备考与考试，毕业后可衔接 IANG。',
        link: {
          label: '入境事务处：学生签证／进入许可',
          url: 'https://www.gov.hk/sc/nonresidents/visarequire/visasentrypermits/applystudy.htm',
        },
      },
      {
        title: '回港后在国内使用资格',
        detail: '部分香港专业资格可通过互认或考试转换在内地使用，需以各机构最新公告为准。',
      },
    ],
  },
];

/** 岗位类别与对应证书要求。 */
export interface JobRole {
  id: string;
  title: string;
  /** 该岗位常见但非强制的证书 */
  certs: { name: string; note: string; link?: { label: string; url: string } }[];
  /** 关键能力描述 */
  skills: string[];
  /** 是否普遍需要本地语言 */
  needsCantonese: boolean;
  disclaimer: string;
}

export const JOB_ROLES: JobRole[] = [
  {
    id: 'teacher',
    title: '教师 / 教育',
    certs: [
      {
        name: '教师注册（教育局教师注册）',
        note: '学校教师须符合教育局的教师资格要求，包括学历、语文能力评估等。',
        link: { label: '教育局官网', url: 'https://www.edb.gov.hk/' },
      },
      {
        name: '普通话能力证明（教师职级评审相关）',
        note: '以教育局与评审委员会最新安排为准。',
      },
      {
        name: '特殊教育 / 幼稚教育额外训练',
        note: '特定岗位可能要求相关专门训练经历。',
      },
    ],
    skills: ['学科知识', '课堂教学与班级管理', '普通话及粤语（部分国际学校）'],
    needsCantonese: false,
    disclaimer: '教师资格与注册要求由教育局规定，以官方最新公告为准。',
  },
  {
    id: 'nurse',
    title: '护理 / 医疗',
    certs: [
      {
        name: '护士注册（香港护士管理局）',
        note: '本地受雇护士须向护士管理局注册；境外护士须完成转换程序。',
        link: { label: '香港护士管理局', url: 'https://www.nmid.org.hk/' },
      },
      {
        name: '医生注册（医务卫生局）',
        note: '须通过执业资格转换考试并注册。',
        link: { label: '医务卫生局', url: 'https://www.cmha.gov.hk/' },
      },
    ],
    skills: ['专业执照与注册', '临床双语沟通', '循证护理/医疗规范'],
    needsCantonese: true,
    disclaimer: '医疗类注册要求严格，以医务卫生局及护士管理局最新规定为准。',
  },
  {
    id: 'finance',
    title: '金融 / 证券 / 基金',
    certs: [
      {
        name: '证券及期货事务监察委员会（证监会）相关人士注册',
        note: '受规管活动的从事人员需按证监会要求注册或认可。',
        link: { label: '证监会官网', url: 'https://www.sfc.hk/en/' },
      },
      {
        name: '香港会计师公会专业资格（QP）',
        note: '执业注册会计师路径要求完成公会课程与资格考试。',
        link: { label: '香港会计师公会', url: 'https://www.hkicpa.org.hk/' },
      },
      {
        name: 'CFA / FRM / ACCA 等国际资格',
        note: '非香港法定要求，但为雇主普遍看重。',
      },
    ],
    skills: ['财务建模与分析', '法规与合规意识', '英文读写与口语'],
    needsCantonese: false,
    disclaimer: '金融类资格以雇主和监管机构最新要求为准。',
  },
  {
    id: 'it',
    title: 'IT / 数据 / 人工智能',
    certs: [
      {
        name: '厂商认证（AWS / Azure / GCP / Cisco 等）',
        note: '非香港法定要求，为常见加分项。',
      },
      {
        name: '专业工程师资格（部分工程岗）',
        note: '涉及工程责任的岗位可能需要相关学会的会员或工程师资格。',
        link: { label: '香港工程师学会', url: 'https://www.hkengineer.org.hk/' },
      },
    ],
    skills: ['系统设计与编码', '数据工程 / MLOps', '云原生与网络安全'],
    needsCantonese: false,
    disclaimer: 'IT 岗位多以技能与作品集为核心，证书以雇主要求为准。',
  },
  {
    id: 'engineering',
    title: '工程 / 建造 / 机电',
    certs: [
      {
        name: '工程师专业资格与学会会员分级',
        note: '部分岗位与注册制度（如屋宇署、机电工程署相关）挂钩，须持有效注册。',
        link: { label: '香港工程师学会', url: 'https://www.hkengineer.org.hk/' },
      },
      {
        name: '安全训练证书（工地上岗要求）',
        note: '建筑与工程现场普遍要求有效的安全训练证明。',
      },
    ],
    skills: ['规范与图纸审阅', '项目管理与安全合规', '本地工程法规'],
    needsCantonese: true,
    disclaimer: '工程类注册与上岗要求以屋宇署、机电工程署等机构最新规定为准。',
  },
  {
    id: 'sales',
    title: '销售 / 零售 / 客户成功',
    certs: [
      {
        name: '无强制证书（以雇主培训为主）',
        note: '该岗位通常不设法定证书门槛。',
      },
      {
        name: '证券/保险类销售需完成监管机构认可课程',
        note: '若涉及受规管产品销售，需完成相应认可培训。',
        link: { label: '证监会官网', url: 'https://www.sfc.hk/en/' },
      },
    ],
    skills: ['沟通与谈判', '客户关系管理', '粤语与普通话（内地客群岗位尤其重要）'],
    needsCantonese: true,
    disclaimer: '销售岗证书要求以雇主与监管机构最新规定为准。',
  },
];

/** 常见"考证"方向。 */
export interface CertTrack {
  id: string;
  title: string;
  who: string;
  exams: string[];
  officialLinks: { label: string; url: string }[];
}

export const CERT_TRACKS: CertTrack[] = [
  {
    id: 'securities',
    title: '证券从业 / 基金从业',
    who: '想在券商、资管、基金做投顾、研究或运营的人',
    exams: ['证监会认可的相关课程与考试', '受规管业务相关人士注册'],
    officialLinks: [{ label: '证券及期货事务监察委员会', url: 'https://www.sfc.hk/en/' }],
  },
  {
    id: 'hkicpa',
    title: '香港注册会计师（QP）',
    who: '希望从事审计与专业会计的人',
    exams: ['QP 课程', '专业level 考试', '最终考试'],
    officialLinks: [{ label: '香港会计师公会', url: 'https://www.hkicpa.org.hk/' }],
  },
  {
    id: 'teacher-reg',
    title: '教师资格与注册',
    who: '希望进入学校或教育机构的人',
    exams: ['教师注册资格检定', '语文能力评估（按岗位要求）'],
    officialLinks: [{ label: '教育局', url: 'https://www.edb.gov.hk/' }],
  },
  {
    id: 'engineer',
    title: '工程师专业资格',
    who: '工程、结构、机电等岗位',
    exams: ['专业评审（Professional Assessment）', '工程训练与经验累积'],
    officialLinks: [{ label: '香港工程师学会', url: 'https://www.hkengineer.org.hk/' }],
  },
  {
    id: 'nursing',
    title: '护士注册 / 执业转换',
    who: '护理与医疗背景的人',
    exams: ['境外护士转换考试', '本地注册程序'],
    officialLinks: [{ label: '香港护士管理局', url: 'https://www.nmid.org.hk/' }],
  },
];

/** 风险提示与辟谣。 */
export interface RiskNotice {
  id: string;
  title: string;
  /** 卡片特色图标，避免使用同一个方块 */
  icon: string;
  detail: string;
  severity: 'high' | 'medium';
  /** 官方澄清链接 */
  officialLinks?: { label: string; url: string }[];
}

export const RISK_NOTICES: RiskNotice[] = [
  {
    id: 'fake-hkid',
    icon: '🪪',
    title: '「帮你搞定香港身份证」——高风险广告',
    detail:
      '办理香港身份证是入境事务处人事登记办事处受理的官方程序，必须由申请人本人（或获授权的受养人）预约并亲自到场办理。任何声称"包办""不用到场""内部渠道代办"的中介广告都不可信，可能涉及伪造文件、非法使用他人资料甚至刑事责任。伪造出入境证件、学历证明或推荐信同属违法，会导致申请被拒并留下不良记录；本站不提供任何代办、代写或材料伪造服务。正规途径只有一条：在入境事务处 24 小时预约系统（www.gov.hk/icbooking）预约后，本人携带所需文件前往指定办事处。',
    severity: 'high',
    officialLinks: [
      { label: '网上预约申领身份证（官方）', url: 'https://www.gov.hk/icbooking' },
      { label: '人事登记办事处地址与办公时间', url: 'https://www.immd.gov.hk/hkt/press/press-releases/20250618.html' },
    ],
  },
  {
    id: 'guaranteed-pass',
    icon: '🎓',
    title: '「买课包过」「保录取」——不要为承诺付费',
    detail:
      '考试由发证机构独立评核，任何培训机构都无法"包过"。保录取的说法在正规院校的录取流程中不存在——录取取决于学业成绩、面试与审核结果。若课程方承诺保过，保录取却最终无法兑现，维权成本极高。正规做法是：选择官方认可并可查证的课程与机构，保留收据与合同条款，先做试听与退费条款确认。',
    severity: 'high',
    officialLinks: [
      { label: '教育局（教师资格与课程认可）', url: 'https://www.edb.gov.hk/' },
      { label: '证监会（受规管培训与考试）', url: 'https://www.sfc.hk/en/' },
    ],
  },
  {
    id: 'agent-fee',
    icon: '💰',
    title: '中介费用与退费陷阱',
    detail:
      '如果一家机构在签约前不提供明确的退费条款、或以"名额有限立即付费"施压，应当暂停。正规的中介服务可以对比、也可以不签。涉及大额支出前，至少确认三件事：收费明细、是否官价、退费条件。',
    severity: 'medium',
  },
  {
    id: 'verify-official',
    icon: '🔍',
    title: '一切以官方实时信息为准',
    detail:
      '签证要求、办事时间、所需材料与费用都可能调整。本站提供的是导航与清单，最终请以入境事务处、相关院校与监管机构的最新公告为准。',
    severity: 'medium',
  },
];

/** 语言能力自评档位。 */
export interface LanguageLevel {
  id: string;
  label: string;
  description: string;
}

export const CANTONESE_LEVELS: LanguageLevel[] = [
  { id: 'none', label: '不会', description: '无法听懂日常对话' },
  { id: 'basic', label: '略懂', description: '能听懂慢速简单介绍' },
  { id: 'conversational', label: '日常对话', description: '能应付购物、问路、简单社交' },
  { id: 'fluent', label: '流利', description: '能应付工作与办公场景' },
  { id: 'native', label: '母语级', description: '以粤语为母语' },
];

export const ENGLISH_LEVELS: LanguageLevel[] = [
  { id: 'none', label: '不会', description: '无法完成基础阅读与听力' },
  { id: 'basic', label: '基础', description: '能读简单文本、听懂慢速英语' },
  { id: 'intermediate', label: '中级', description: '日常交流与一般文件阅读' },
  { id: 'advanced', label: '高级', description: '学术与商务文档无障碍' },
  { id: 'fluent', label: '流利/母语', description: '可自如进行专业讨论' },
];

/**
 * 语言学习四步闭环：评估 → 计划 → 练习 → 复评。
 * 与 Web Speech API 语音识别联动，用于跟读练习。
 */
export interface LanguagePlanStep {
  phase: 'assess' | 'plan' | 'practice' | 'reassess';
  title: string;
  goal: string;
  actions: string[];
  duration: string;
}

export const LANGUAGE_PLAN: LanguagePlanStep[] = [
  {
    phase: 'assess',
    title: '第一步：能力评估',
    goal: '确定粤语与英语的起点水平',
    actions: [
      '完成本站的语言自评问卷',
      '用 Web Speech API 录制一段 30 秒自我介绍，系统给出识别文本与流利度参考',
      '对照本备忘录中的岗位要求，判断差距',
    ],
    duration: '约 30 分钟',
  },
  {
    phase: 'plan',
    title: '第二步：制定计划',
    goal: '把差距拆成可执行的周计划',
    actions: [
      '按岗位选择目标场景（面试、客服、开会、写作）',
      '设定每日 30-45 分钟的固定时段',
      '准备一份场景词表（100-200 词即可起步）',
    ],
    duration: '1 周规划',
  },
  {
    phase: 'practice',
    title: '第三步：跟读与情景练习',
    goal: '开口量优先于语法完美',
    actions: [
      '每天用语音识别做 10 分钟跟读，核对识别文本差异',
      '用目标语言做 3 句自我介绍录音，回听语速与停顿',
      '把工作场景改写成口语句子反复练习',
    ],
    duration: '持续 8-12 周',
  },
  {
    phase: 'reassess',
    title: '第四步：复评',
    goal: '确认是否达标',
    actions: [
      '重新完成语言自评问卷',
      '再做一次 30 秒录音，对比第一次的识别文本',
      '达标后把该语言写进简历与求职材料',
    ],
    duration: '每 8-12 周一次',
  },
];
