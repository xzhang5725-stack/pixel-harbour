/**
 * 问卷问题定义。
 *
 * 每条问题的 scope 决定它在「变更目的」时是否被清理：
 *   common = 共通字段（永远保留）
 *   study / work / travel = 分支字段（分支取消时清理）
 *
 * visibleWhen 实现条件跳转：前置条件不满足时，后续相关问题不显示。
 */
import type { Question, MatrixRow } from './flowMachine';
import { MAINLAND_PERMIT_MAX_DAYS } from '../data/travel';
import { WORK_MODES } from '../data/work';

export const QUESTIONS: Question[] = [
  // ================= 共通字段 =================
  {
    id: 'common_name',
    scope: 'common',
    group: '基础信息',
    title: '怎么称呼你？',
    description: '用于生成备忘录抬头，可以填昵称。不填也可以。',
    type: 'text',
    tips: ['这一项会保留在所有分支中，切换目的不会被清除'],
  },
  {
    id: 'common_city',
    scope: 'common',
    group: '基础信息',
    title: '你目前在哪座城市？',
    description: '用于推荐出发口岸、火车与航班方案。',
    type: 'text',
    tips: ['例如：深圳、广州、上海、成都'],
  },
  {
    id: 'common_start',
    scope: 'common',
    group: '基础信息',
    title: '预计什么时候出发？',
    description: '用于排列时间线。',
    type: 'date',
  },
  {
    id: 'common_budget',
    scope: 'common',
    group: '基础信息',
    title: '这次的总预算大约是多少（人民币）？',
    description: '仅用于给出量级参考，不会提交给任何机构。',
    type: 'number',
    unit: '元',
    min: 0,
    tips: ['填一个大致数字即可，用于区分「短期考察」与「长期落地」的方案'],
  },

  // ================= 学习分支 =================
  {
    id: 'study_stage',
    scope: 'study',
    group: '学习 · 现状',
    title: '你目前处在哪个阶段？',
    type: 'single',
    options: [
      { value: 'applying', label: '正在申请港校', hint: '准备材料或已递交' },
      { value: 'offered', label: '已收到录取', hint: '准备办学生签' },
      { value: 'not_offered', label: '还没拿到录取', hint: '包括未申请或被拒' },
      { value: 'studying', label: '已在港就读', hint: '续期、IANG 或转专业' },
    ],
    required: true,
  },
  {
    id: 'study_level',
    scope: 'study',
    group: '学习 · 现状',
    title: '你目前的最高学历是？',
    type: 'single',
    options: [
      { value: 'highschool', label: '高中 / 中专' },
      { value: 'college', label: '大专' },
      { value: 'bachelor', label: '本科' },
      { value: 'master', label: '硕士' },
      { value: 'phd', label: '博士' },
    ],
    required: true,
  },
  {
    id: 'study_target',
    scope: 'study',
    group: '学习 · 目标',
    title: '你想在港读什么类型的课程？',
    type: 'single',
    options: [
      { value: 'ug', label: '本科（学士学位）' },
      { value: 'subdegree', label: '副学士 / 高级文凭' },
      { value: 'taught_master', label: '授课型硕士' },
      { value: 'research_master', label: '研究型硕士 / MPhil / PhD' },
      { value: 'short', label: '短期课程 / 交换生' },
      { value: 'lang', label: '语言进修' },
    ],
    required: true,
  },
  {
    id: 'study_field',
    scope: 'study',
    group: '学习 · 目标',
    title: '目标专业方向是？',
    type: 'text',
    tips: ['例如：商科、金融、CS、教育、护理、法律、设计'],
  },
  {
    id: 'study_english',
    scope: 'study',
    group: '学习 · 语言与成绩',
    title: '英语水平（雅思 / 托福总分，或自评）？',
    type: 'text',
    tips: ['有成绩请填总分，没有可填「未考」', '多数港校授课型课程要求雅思 6.5 左右（以各校官网为准）'],
  },
  {
    id: 'study_not_offered_reason',
    scope: 'study',
    group: '学习 · 备选方案',
    title: '目前的申请状态具体是？',
    description: '我们会据此给出可行的替代方向，而不是全盘否定。',
    type: 'single',
    visibleWhen: (a) => a.study_stage === 'not_offered',
    options: [
      { value: 'not_applied', label: '还没开始申请' },
      { value: 'applying', label: '申请中，还没出结果' },
      { value: 'rejected', label: '被拒了' },
      { value: 'score_low', label: '成绩不够 / 语言不达标' },
    ],
    required: true,
  },
  {
    id: 'study_preference',
    scope: 'study',
    group: '学习 · 备选方案',
    title: '如果原计划走不通，你更倾向哪条替代路径？',
    type: 'multi',
    visibleWhen: (a) => a.study_stage === 'not_offered' || a.study_stage === 'applying',
    options: [
      { value: 'subdegree', label: '副学士 / 高级文凭，再衔接本科' },
      { value: 'taught_master', label: '换申授课型硕士' },
      { value: 'short', label: '先读短期课程过渡' },
      { value: 'workfirst', label: '先工作，攒经验后再进修' },
      { value: 'otherregion', label: '先去其他地区积累背景' },
      { value: 'visit', label: '先旅游考察再决定' },
      { value: 'boost', label: '先做背景提升（语言/实习/作品集）' },
    ],
    tips: ['可多选。结果页会按你的选择展开对应的详细路径。'],
  },
  {
    id: 'study_duration',
    scope: 'study',
    group: '学习 · 计划',
    title: '计划读多久？',
    type: 'single',
    options: [
      { value: '1y', label: '1 年以内' },
      { value: '1-2y', label: '1-2 年' },
      { value: '2-3y', label: '2-3 年' },
      { value: '3y+', label: '3 年以上' },
      { value: 'unsure', label: '还不确定' },
    ],
  },
  {
    id: 'study_iang_aware',
    scope: 'study',
    group: '学习 · 计划',
    title: '是否了解 IANG（非本地毕业生留港／回港就业安排）？',
    type: 'single',
    visibleWhen: (a) =>
      a.study_stage === 'offered' ||
      a.study_stage === 'studying' ||
      a.study_target === 'taught_master' ||
      a.study_target === 'research_master',
    options: [
      { value: 'yes', label: '了解，已经查过官方说明' },
      { value: 'heard', label: '听说过，不太确定' },
      { value: 'no', label: '完全不了解' },
    ],
    tips: ['结果页会附上入境事务处 IANG 官方页面链接。'],
  },
  {
    id: 'study_visa_needed',
    scope: 'study',
    group: '学习 · 计划',
    title: '是否需要办理学生签证？',
    type: 'single',
    visibleWhen: (a) => a.study_stage === 'offered' || a.study_stage === 'studying',
    options: [
      { value: 'first', label: '是，首次申请学生签' },
      { value: 'renew', label: '是，办理延长逗留期限' },
      { value: 'done', label: '已办好，在港就读中' },
    ],
  },

  // ================= 工作分支 =================
  {
    id: 'wk_mode',
    scope: 'work',
    group: '工作 · 需求类型',
    title: '你的工作需求属于哪一类？',
    type: 'single',
    options: WORK_MODES.map((m) => ({
      value: m.id,
      label: m.title,
      hint: m.subtitle,
    })),
    required: true,
  },
  {
    id: 'wk_role',
    scope: 'work',
    group: '工作 · 岗位方向',
    title: '目标岗位方向是？',
    type: 'single',
    visibleWhen: (a) => a.wk_mode === 'fulltime' || a.wk_mode === 'parttime',
    options: [
      { value: 'teacher', label: '教师 / 教育' },
      { value: 'nurse', label: '护理 / 医疗' },
      { value: 'finance', label: '金融 / 证券 / 基金' },
      { value: 'it', label: 'IT / 数据 / 人工智能' },
      { value: 'engineering', label: '工程 / 建造 / 机电' },
      { value: 'sales', label: '销售 / 零售 / 客户成功' },
      { value: 'other', label: '其他（在备忘录中补充说明）' },
    ],
    required: true,
  },
  {
    id: 'wk_exp',
    scope: 'work',
    group: '工作 · 背景',
    title: '相关工作经验年限？',
    type: 'single',
    visibleWhen: (a) => a.wk_mode === 'fulltime' || a.wk_mode === 'parttime',
    options: [
      { value: '0', label: '应届 / 无经验' },
      { value: '1-3', label: '1-3 年' },
      { value: '3-5', label: '3-5 年' },
      { value: '5+', label: '5 年以上' },
    ],
  },
  {
    id: 'wk_edu',
    scope: 'work',
    group: '工作 · 背景',
    title: '最高学历？',
    type: 'single',
    visibleWhen: (a) => a.wk_mode === 'fulltime' || a.wk_mode === 'parttime' || a.wk_mode === 'cert',
    options: [
      { value: 'highschool', label: '高中 / 中专' },
      { value: 'college', label: '大专' },
      { value: 'bachelor', label: '本科' },
      { value: 'master', label: '硕士及以上' },
    ],
  },
  {
    id: 'wk_lang_canto',
    scope: 'work',
    group: '工作 · 语言能力',
    title: '你的粤语水平？',
    type: 'level',
    visibleWhen: (a) => a.wk_mode === 'fulltime' || a.wk_mode === 'parttime',
    options: [
      { value: 'none', label: '不会' },
      { value: 'basic', label: '略懂' },
      { value: 'conversational', label: '日常对话' },
      { value: 'fluent', label: '流利' },
      { value: 'native', label: '母语级' },
    ],
    required: true,
  },
  {
    id: 'wk_lang_eng',
    scope: 'work',
    group: '工作 · 语言能力',
    title: '你的英语水平？',
    type: 'level',
    visibleWhen: (a) => a.wk_mode === 'fulltime' || a.wk_mode === 'parttime' || a.wk_mode === 'cert',
    options: [
      { value: 'none', label: '不会' },
      { value: 'basic', label: '基础' },
      { value: 'intermediate', label: '中级' },
      { value: 'advanced', label: '高级' },
      { value: 'fluent', label: '流利/母语' },
    ],
    required: true,
  },
  {
    id: 'wk_employer',
    scope: 'work',
    group: '工作 · 入境路径',
    title: '目前是否已有香港雇主？',
    type: 'single',
    visibleWhen: (a) => a.wk_mode === 'fulltime',
    options: [
      { value: 'yes', label: '已有雇主并愿意担保' },
      { value: 'offer', label: '已拿到 offer，担保在办' },
      { value: 'no', label: '还没有，需要自己找' },
    ],
    tips: ['没有雇主也可以先看高才/优才等不需要担保的路径。'],
  },
  {
    id: 'wk_campus_job',
    scope: 'work',
    group: '工作 · 入境路径',
    title: '是否为在港学生想找校内兼职？',
    type: 'single',
    visibleWhen: (a) => a.wk_mode === 'parttime',
    options: [
      { value: 'yes', label: '是，我在港读书' },
      { value: 'no', label: '不是学生' },
    ],
  },
  {
    id: 'wk_cert_field',
    scope: 'work',
    group: '工作 · 考证',
    title: '想考哪类资格？',
    type: 'single',
    visibleWhen: (a) => a.wk_mode === 'cert',
    options: [
      { value: 'securities', label: '证券 / 基金从业' },
      { value: 'hkicpa', label: '香港注册会计师（QP）' },
      { value: 'teacher-reg', label: '教师资格与注册' },
      { value: 'engineer', label: '工程师专业资格' },
      { value: 'nursing', label: '护士注册 / 执业转换' },
      { value: 'other', label: '其他' },
    ],
    required: true,
  },
  {
    id: 'wk_cert_level',
    scope: 'work',
    group: '工作 · 考证',
    title: '目前的备考基础？',
    type: 'single',
    visibleWhen: (a) => a.wk_mode === 'cert',
    options: [
      { value: 'zero', label: '完全零基础' },
      { value: 'some', label: '有相关知识，没考过' },
      { value: 'retake', label: '考过，没通过' },
      { value: 'passed', label: '已通过，在等证书' },
    ],
  },
  {
    id: 'wk_cert_time',
    scope: 'work',
    group: '工作 · 考证',
    title: '希望多久内拿到资格？',
    type: 'single',
    visibleWhen: (a) => a.wk_mode === 'cert',
    options: [
      { value: '3m', label: '3 个月内' },
      { value: '6m', label: '3-6 个月' },
      { value: '1y', label: '6-12 个月' },
      { value: 'flex', label: '不着急，慢慢来' },
    ],
  },
  {
    id: 'wk_scam_seen',
    scope: 'work',
    group: '工作 · 风险确认',
    title: '你是否见过「包过」「代办」类广告？',
    type: 'single',
    visibleWhen: (a) => a.wk_mode === 'cert' || a.wk_mode === 'fulltime',
    options: [
      { value: 'yes', label: '见过，有人向我推销过' },
      { value: 'maybe', label: '不确定哪些靠谱' },
      { value: 'no', label: '没有' },
    ],
    tips: ['选择「见过」会在结果页展开完整的辟谣与风险提示。'],
  },

  // ================= 旅游分支 =================

  {
    id: 'tr_doc',
    scope: 'travel',
    group: '旅游 · 证件',
    title: '你用什么证件赴港？',
    type: 'single',
    options: [
      {
        value: 'mainland_permit',
        label: '港澳通行证（旅游签注）',
        hint: `每次停留最长 ${MAINLAND_PERMIT_MAX_DAYS} 天`,
        warning: `持旅游签注每次逗留不超过 ${MAINLAND_PERMIT_MAX_DAYS} 天，下面的停留天数将被限制在 ${MAINLAND_PERMIT_MAX_DAYS} 天以内。`,
      },
      { value: 'passport', label: '护照（免签证 / 其他签注）' },
      {
        value: 'entry_permit',
        label: '逗留签 / 学生签（已进入许可）',
        hint: '持有效学生签或逗留许可，停留时间按许可期限',
        advice: '逗留签说明：如果你已持有效的学生签证、进入许可或其他逗留身份（如 IANG、受养人签注），来港旅游不受旅游签注每次 7 天的限制，停留时间以你签证/进入许可上列明的逗留期限为准。出行前请确认逗留仍未过期，并随身携带有效证件。',
      },
      { value: 'other', label: '其他证件' },
    ],
    required: true,
  },

  {
    id: 'tr_permit_status',
    scope: 'travel',
    group: '旅游 · 证件',
    title: '港澳通行证的签注办好了吗？',
    type: 'single',
    visibleWhen: (a) => a.tr_doc === 'mainland_permit',
    options: [
      { value: 'yes', label: '已办好且有有效签注' },
      { value: 'need', label: '还没办 / 需要续签' },
      { value: 'unsure', label: '不确定签注类型' },
    ],
    tips: ['签注有效期与可停留天数是两件事，结果页会详细解释。'],
  },

  {
    id: 'tr_companion',
    scope: 'travel',
    group: '旅游 · 行程',
    title: '同行情况？',
    type: 'single',
    options: [
      { value: 'solo', label: '独自出行' },
      { value: 'couple', label: '两人同行' },
      { value: 'family', label: '带小孩的家庭' },
      { value: 'group', label: '3 人以上' },
    ],
  },

  {
    id: 'tr_days',
    scope: 'travel',
    group: '旅游 · 行程',
    title: '计划停留几天？',
    description: `若使用港澳通行证旅游签注，最多只能停留 ${MAINLAND_PERMIT_MAX_DAYS} 天。`,
    type: 'single',
    options: [1, 2, 3, 4, 5, 6, 7, 8, 10, 14].map((d) => ({
      value: String(d),
      label: `${d} 天`,
      hint: d === 7 ? '港澳通行证旅游签注的停留上限' : undefined,
      warning:
        d > MAINLAND_PERMIT_MAX_DAYS
          ? `超过 ${MAINLAND_PERMIT_MAX_DAYS} 天：港澳通行证旅游签注不支持，请改用其他证件或调整为 ${MAINLAND_PERMIT_MAX_DAYS} 天以内。`
          : undefined,
    })),
    required: true,
  },

  {
    id: 'tr_prefs',
    scope: 'travel',
    group: '旅游 · 偏好',
    title: '这次最想体验什么？（可多选）',
    type: 'multi',
    options: [
      { value: 'scenery', label: '看风景 / 自然风光' },
      { value: 'islands', label: '离岛 / 上岛' },
      { value: 'city', label: '城市街景 / 室内景点' },
      { value: 'shopping', label: '购物' },
      { value: 'photo', label: '打卡拍照' },
      { value: 'food', label: '吃美食' },
      { value: 'family', label: '亲子 / 家庭' },
    ],
    required: true,
    tips: ['可多选。结果页会按你的偏好生成逐日路线建议。'],
  },

  {
    id: 'tr_age',
    scope: 'travel',
    group: '旅游 · 偏好',
    title: '同行者大致的年龄段？',
    description: '用于调整每日强度：亲子与长辈同行会减少全天型景点，增加室内与短时停留。',
    type: 'single',
    options: [
      { value: 'kids', label: '带小孩（12 岁以下）' },
      { value: 'student', label: '学生 / 年轻人' },
      { value: 'adult', label: '成年人' },
      { value: 'senior', label: '长辈（60 岁以上）' },
      { value: 'mixed', label: '年龄段混合' },
    ],
  },
  {
    id: 'tr_pace',
    scope: 'travel',
    group: '旅游 · 行程',
    title: '每天希望玩到什么强度？',
    type: 'single',
    options: [
      { value: 'relaxed', label: '轻松：每天 2 个重点，留休息时间', hint: '适合亲子、长辈或首次到访' },
      { value: 'standard', label: '标准：上午 / 下午 / 晚上各一处' },
      { value: 'intense', label: '充实：尽量多看，接受步行较多' },
    ],
  },

  {
    id: 'tr_transport',
    scope: 'travel',
    group: '旅游 · 交通',
    title: '倾向怎么过去？',
    description: '选一个你最可能用的方式，我会给出针对它的实用建议。',
    type: 'single',
    options: [
      { value: 'hsr', label: '高铁', hint: '最快，适合带行李', advice: '高铁建议：在西九龙站一次完成两地出入境（「一地两检」）。提前在 12306 买票，带港澳通行证与有效签注，至少提前 45 分钟到站。深圳北出发约 20 分钟，广州南约 1 小时。' },
      { value: 'flight', label: '飞机', hint: '远程出发更省时', advice: '飞机建议：香港机场在大屿山，进市区可选机场快线（约 24 分钟到中环）、机场巴士或的士。国际/跨境航班建议提前 2-3 小时到机场。行李多可优先机场快线，最稳。' },
      { value: 'land', label: '陆路口岸', hint: '深圳各区常用', advice: '陆路建议：按目的地选口岸——去罗湖/上水走罗湖，去福田/会展走福田，去屯门/西部走深圳湾。早晚高峰过关排队较久，避开 7-9 点与 18-20 点更省时。带好通行证与签注原件。' },
      { value: 'bus', label: '跨境巴士', hint: '直达市区不用换乘', advice: '跨境巴士建议：多在口岸上车、直达香港市区多个落客点，适合行李多不想换乘。班次夜间减少，建议先查末班车时间。票价约 100-250 元人民币，节假日可能加价。' },
      { value: 'ferry', label: '渡轮', hint: '看海景但看天气', advice: '渡轮建议：受天气影响大，台风或大风时可能停航，出发前务必查班次与天文台公告。中环/尖沙咀码头位置方便，但班次不如陆路密。' },
      { value: 'unsure', label: '还没定', advice: '还没定也没关系：结论页会给每种方式的对比与官方购票入口。一般「快」选高铁、「便宜」选陆路口岸、「行李多」选跨境巴士或机场快线。到时按预算和时间再决定即可。' },
    ],
  },





];

/**
 * 需求—所需条件一一对应矩阵。
 * 流程第一步完整展示此矩阵，用户确认后再填写个人情况。
 */
export const REQUIREMENT_MATRIX: MatrixRow[] = [
  // 学习
  {
    branch: 'study',
    need: '在港就读学位课程',
    condition: '已被港校录取 + 有效旅行证件 + 资金证明 + 学习计划',
    evidence: '录取通知、学历证明、银行存款证明、学习计划',
    source: { label: '入境事务处：学生签证／进入许可', url: 'https://www.gov.hk/sc/nonresidents/visarequire/visasentrypermits/applystudy.htm' },
  },
  {
    branch: 'study',
    need: '在港就读并毕业后留港工作',
    condition: '完成符合资格的课程 + 取得毕业后正式逗留资格（IANG）',
    evidence: '毕业证明、IANG 申请文件',
    source: { label: '入境事务处：IANG', url: 'https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/IANGentrants.htm' },
  },
  {
    branch: 'study',
    need: '延长在港逗留期限（续签）',
    condition: '仍在读同一课程 + 逗留期限届满前提出申请',
    evidence: '续签申请文件、成绩与在读证明',
    source: { label: '延长逗留期限（学生）', url: 'https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/students.htm' },
  },
  {
    branch: 'study',
    need: '读副学士 / 高级文凭',
    condition: '满足自资院校入学要求（学历 + 英文要求）',
    evidence: '高中/大学成绩、英文证明',
    source: { label: '香港都会大学（副学位）', url: 'https://www.hkmu.edu.hk/' },
  },
  {
    branch: 'study',
    need: '读短期课程 / 交换',
    condition: '学校录取 + 按课程类型确认签证要求（部分短期课程不需要学生签）',
    evidence: '课程录取确认、护照与签注',
    source: { label: '香港理工大学 学习与课程', url: 'https://www.polyu.edu.hk/study/' },
  },
  // 工作
  {
    branch: 'work',
    need: '受雇于香港雇主全职工作',
    condition: '雇主担保 + 岗位符合相应签证要求 + 申请人符合资格',
    evidence: '雇佣合同、雇主申请文件、学历与工作证明',
    source: { label: '入境事务处：一般就业政策', url: 'https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/GEPentrants.htm' },
  },
  {
    branch: 'work',
    need: '以内地人才计划来港任职',
    condition: '具备香港所需专才技能 + 已获香港雇主聘用',
    evidence: '雇佣确认、专业资格证明、雇主申请文件',
    source: { label: '入境事务处：输入内地人才计划', url: 'https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/ASMTPentrants.htm' },
  },
  {
    branch: 'work',
    need: '不依赖雇主担保来港（高才 / 优才）',
    condition: '符合收入或名校背景要求（高才）/ 综合计分要求（优才）',
    evidence: '收入证明、学历与工作证明、语文能力证明',
    source: { label: '入境事务处：高才计划', url: 'https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/TTPSentrants.htm' },
  },
  {
    branch: 'work',
    need: '毕业后留港求职（IANG）',
    condition: '在港完成符合资格的课程并获得毕业生逗留身份',
    evidence: '毕业证明、就业计划与证明',
    source: { label: '入境事务处：IANG', url: 'https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/IANGentrants.htm' },
  },
  {
    branch: 'work',
    need: '从事特定受规管行业（金融 / 医疗 / 教育）',
    condition: '取得对应监管机构的注册或资格',
    evidence: '注册证明、资格证书、考试成绩',
    source: { label: '证监会（金融类）', url: 'https://www.sfc.hk/en/' },
  },
  {
    branch: 'work',
    need: '持学生签在读期间做校内兼职',
    condition: '学校与入境处批准，工时受限制',
    evidence: '学校批准文件、工作证明',
    source: { label: '入境事务处：学生签逗留条件', url: 'https://www.immd.gov.hk/hks/services/visas/study.html' },
  },
  // 旅游
  {
    branch: 'travel',
    need: '以旅游身份短期赴港',
    condition: '有效港澳通行证 + 有效旅游签注；每次停留不超过 7 天',
    evidence: '通行证原件、签注页',
    source: { label: '国家移民管理局', url: 'https://www.nia.gov.cn/' },
  },
  {
    branch: 'travel',
    need: '乘高铁经西九龙往返',
    condition: '有效证件与签注 + 购票；西九龙站一次性完成两地出入境手续',
    evidence: '车票、证件',
    source: { label: '中国铁路 12306', url: 'https://www.12306.cn/' },
  },
  {
    branch: 'travel',
    need: '经陆路口岸往返',
    condition: '有效证件与签注 + 选择开放中的管制站',
    evidence: '证件、签注',
    source: { label: '管制站开放时间', url: 'https://www.immd.gov.hk/hkt/contactus/control_points.html' },
  },
  {
    branch: 'travel',
    need: '在港使用支付与交通',
    condition: '八达通或可境外支付的银行卡 / 钱包；少量现金备用',
    evidence: '无需证件（八达通按需实名）',
    source: { label: '八达通乘客服务', url: 'https://www.octopus.com.hk/' },
  },
];

export const MATRIX_BRANCH_LABEL: Record<string, string> = {
  study: '来港学习',
  work: '来港工作',
  travel: '来港旅游',
};
