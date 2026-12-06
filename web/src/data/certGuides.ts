/**
 * 岗位方向 → 证书报考须知。
 *
 * 旧版只列了证书名字（「教师资格与注册」），没有告诉用户
 * 「我能不能报、什么时候报、要交什么、多少钱」。
 * 这里按岗位补齐四件事：报考条件、考试/申请窗口、所需材料、费用与时长，
 * 每条都附官方入口，且不编造具体日期（只写月份区间并提示以官网为准）。
 */

export interface CertGuide {
  id: string;
  /** 证书名 */
  title: string;
  /** 发证 / 监管机构 */
  authority: string;
  /** 报考条件（逐条） */
  requirements: string[];
  /** 考试或申请窗口 */
  window: string;
  /** 需要准备的材料 */
  materials: string[];
  /** 费用区间 */
  fee: string;
  /** 周期 */
  duration: string;
  /** 官方入口 */
  links: { label: string; url: string }[];
  /** 常见驳回 / 失败原因 */
  pitfalls: string[];
  /** 适合哪些岗位 id */
  roles: string[];
}

export const CERT_GUIDES: CertGuide[] = [
  {
    id: 'teacher-reg',
    title: '教师注册（检定教员 / 准用教员）',
    authority: '香港教育局 · 教师注册组',
    requirements: [
      '持有认可的教学资格（本地教育学士 / 学位教师教育文凭 PGDE，或同等资历）',
      '非本地学历须先由评审机构评估等同本地资历',
      '语文科教师须通过教育局的语文能力要求（普通话 / 英文）',
      '通过《基本法及香港国安法》测试（新入职教师要求）',
      '无性罪行定罪纪录（部分学校要求 SCRC 查核）',
    ],
    window: '全年可递交注册申请；语文能力评核一般每年上半年报名、年中考试，具体以教育局公告为准。',
    materials: [
      '注册申请表（教育局表格）',
      '学历证书与成绩单（非中文/英文需附认可翻译）',
      '师资培训证明（PGDE 或同等）',
      '身份证明文件副本',
      '语文能力证明（如适用）',
      '无犯罪纪录 / SCRC 结果（如学校要求）',
    ],
    fee: '注册本身一般不收费；学历评估与语文评核另计，约 HK$500-2,000。',
    duration: '材料齐全后一般 4-8 周；学历评估可能更久。',
    links: [
      { label: '教育局：教师注册', url: 'https://www.edb.gov.hk/tc/teacher/qualification-training-development/qualification/teacher-registration/index.html' },
      { label: '教育局：语文能力要求', url: 'https://www.edb.gov.hk/tc/teacher/qualification-training-development/qualification/language-requirement/index.html' },
    ],
    pitfalls: [
      '只有学位、没有师资培训 → 通常只能申请「准用教员」，需学校担保且限期补训',
      '非本地学历未做评估就直接递交 → 会被要求补交评估结果，白等一轮',
      '语文科目未达要求 → 不能任教该科目，但仍可任教其他科目',
    ],
    roles: ['teacher'],
  },
  {
    id: 'nurse-reg',
    title: '护士注册（注册护士 / 登记护士）',
    authority: '香港护士管理局（NCHK）',
    requirements: [
      '完成认可的护理课程（注册护士为学位或文凭课程，登记护士为高级文凭）',
      '非本地培训护士须通过护士管理局的执业考试（含笔试与实习试）',
      '通过语文能力要求（中文或英文）',
      '品格良好、无相关刑事纪录',
    ],
    window: '执业考试一般每年举办一至两次，报名期以护士管理局公告为准；注册申请全年受理。',
    materials: [
      '注册 / 登记申请表',
      '护理课程毕业证书与完整成绩单',
      '实习 / 临床时数证明',
      '身份证明文件副本',
      '语文能力证明',
      '执业考试合格证明（非本地培训者）',
    ],
    fee: '执业考试费约 HK$2,000-3,000；注册费按年期计。',
    duration: '考试到注册通常 3-6 个月；非本地学历评估另计。',
    links: [
      { label: '香港护士管理局', url: 'https://www.nchk.org.hk/' },
      { label: '医院管理局：招聘', url: 'https://www.ha.org.hk/visitor/ha_visitor_index.asp?Content_ID=10036' },
    ],
    pitfalls: [
      '临床时数不足 → 报名时直接被拒，先补齐再报',
      '只过笔试未过实习试 → 需重考实习部分，不能直接注册',
      '粤语沟通不足 → 临床岗位面试容易失分，建议先补口语',
    ],
    roles: ['nurse'],
  },
  {
    id: 'sfc-license',
    title: '证监会持牌代表 / 负责人员',
    authority: '证券及期货事务监察委员会（SFC）',
    requirements: [
      '受雇于持牌法团（个人不能自行申请牌照）',
      '通过相关受规管活动的认可考试（如证券、期货、资产管理卷别）',
      '具备相应学历或行业经验（负责人员另有 3 年相关经验要求）',
      '通过《基本法及香港国安法》测试（部分机构要求）',
    ],
    window: '考试全年滚动开考（HKSI 承办）；牌照申请由雇主递交，SFC 审理期一般 8-12 周。',
    materials: [
      '认可考试成绩单',
      '学历证明与工作履历',
      '雇主出具的职位与职责说明',
      '无犯罪纪录声明',
    ],
    fee: '考试每卷约 HK$1,000-1,500；牌照申请费由机构承担。',
    duration: '从考试到获批一般 3-6 个月。',
    links: [
      { label: 'SFC：持牌人及注册人', url: 'https://www.sfc.hk/zh-HK/Regulatory-functions/Licensing' },
      { label: '香港证券及投资学会（HKSI）', url: 'https://www.hksi.org/' },
    ],
    pitfalls: [
      '以为可以个人申请牌照 → 必须先拿到持牌机构 offer',
      '考的卷别与岗位不对应 → 需重考对应卷别',
      '负责人员（RO）经验不足 → 只能先做持牌代表',
    ],
    roles: ['finance'],
  },
  {
    id: 'hkicpa',
    title: '香港注册会计师（HKICPA QP）',
    authority: '香港会计师公会（HKICPA）',
    requirements: [
      '认可会计学位，或非会计学位 + 转换课程',
      '完成 QP 三个模块（A 财务汇报、B 财务管理、C 审计与资讯科技）',
      '通过综合考试（Capstone）',
      '具备认可雇主下的实务经验（一般 3 年）',
    ],
    window: 'QP 每年两次注册期（约 1 月与 7 月），模块考试分别在 6 月与 12 月。',
    materials: [
      '学位证书与成绩单',
      'QP 注册申请表',
      '雇主实务经验证明（申请执业证书时）',
      '身份证明文件',
    ],
    fee: '注册费约 HK$1,000；每模块约 HK$4,000-5,000；总投入常达 HK$30,000 以上。',
    duration: '通常 2-4 年（视免考与考试进度）。',
    links: [
      { label: 'HKICPA：QP 课程', url: 'https://www.hkicpa.org.hk/en/Membership/How-to-join/Qualification-Programme' },
    ],
    pitfalls: [
      '非会计学位直接报 QP → 需先修转换课程，否则注册被拒',
      '实务经验雇主不被认可 → 年限不算，需换认可雇主',
      '以为考完试就是 CPA → 还要满足经验要求才能申请执业证书',
    ],
    roles: ['finance'],
  },
  {
    id: 'hkie',
    title: '香港工程师学会（HKIE）会员与专业资格',
    authority: '香港工程师学会（HKIE）',
    requirements: [
      '认可工程学位（或同等学历，需通过学历评估）',
      '完成 Scheme A 训练或等效的工程训练（一般 2-3 年）',
      '通过专业评审（Professional Assessment）',
      '相关界别（土木、结构、机电、电子等）须对应申请',
    ],
    window: '会员申请全年受理；专业评审一般每年两次（约上半年与下半年）。',
    materials: [
      '学位证书与成绩单',
      '训练记录日志（Training Log）',
      '培训导师签署的证明',
      '项目报告与作品说明',
    ],
    fee: '入会费与年费合计约 HK$2,000-4,000；评审费另计。',
    duration: '从毕业到取得专业资格一般 3-5 年。',
    links: [
      { label: 'HKIE：会员申请', url: 'https://www.hkie.org.hk/en/membership/application/' },
    ],
    pitfalls: [
      '训练记录缺失 → 评审时要补，常见拖半年以上',
      '非认可学位未做评估 → 不能进入 Scheme A',
      '界别选错 → 评审内容与岗位不匹配，需重新申请',
    ],
    roles: ['engineering'],
  },
  {
    id: 'it-cert',
    title: 'IT 岗位常见认证（云 / 数据 / 安全）',
    authority: '各厂商与专业机构（AWS、Microsoft、Google、ISC² 等）',
    requirements: [
      '无强制学历门槛，多数认证按考试通过即可',
      '云厂商认证建议先有 1 年以上相关实操经验',
      '安全类认证（如 CISSP）要求 5 年相关经验，或先考 Associate 版本',
      '部分雇主认可本地培训机构的结业证明作为加分项',
    ],
    window: '全年可预约考试（线上监考或考试中心），随报随考。',
    materials: ['有效身份证明', '考试预约确认', '（CISSP 等）工作经验证明与背书人'],
    fee: '单科约 US$100-700；CISSP 约 US$749。',
    duration: '备考 1-3 个月，考后即时出成绩（部分需 2-4 周审核）。',
    links: [
      { label: 'AWS 认证', url: 'https://aws.amazon.com/certification/' },
      { label: 'Microsoft Learn 认证', url: 'https://learn.microsoft.com/zh-hk/credentials/' },
      { label: 'ISC²（CISSP）', url: 'https://www.isc2.org/certifications/cissp' },
    ],
    pitfalls: [
      '只刷题不理解 → 换题型就挂，面试也答不出',
      '考了与岗位无关的证 → 对求职加分有限，先看 JD 要求',
      '忽略认证有效期 → 多数需每 3 年续证并积累学分',
    ],
    roles: ['it'],
  },
  {
    id: 'sales-none',
    title: '销售 / 零售 / 客户成功：通常无强制证书',
    authority: '—',
    requirements: [
      '多数岗位不要求专业证书，看重语言能力与行业经验',
      '受监管产品销售（保险、强积金、证券）须持对应牌照',
      '部分雇主对应粤语 / 英语口语有明确要求',
    ],
    window: '如涉及受监管产品，牌照由雇主代为申请，审理约 4-8 周。',
    materials: ['履历与业绩证明', '语言能力证明（如适用）', '（受监管岗位）牌照申请材料'],
    fee: '一般无；受监管牌照费用由雇主承担。',
    duration: '无证书路径时，求职周期通常 2-8 周。',
    links: [
      { label: '劳工处：互动就业服务', url: 'https://www.jobs.gov.hk/' },
    ],
    pitfalls: [
      '误以为「卖保险不需要牌照」→ 无牌销售属违规',
      '只强调产品知识、不准备客户案例 → 面试通过率低',
    ],
    roles: ['sales', 'other'],
  },
];

/** 按岗位 id 取对应的证书须知（可能多条）。 */
export function guidesForRole(role: string): CertGuide[] {
  return CERT_GUIDES.filter((g) => g.roles.includes(role));
}

/** 按证书方向（wk_cert_field）取须知。 */
export function guidesForField(field: string): CertGuide[] {
  const map: Record<string, string[]> = {
    securities: ['sfc-license'],
    hkicpa: ['hkicpa'],
    teacher: ['teacher-reg'],
    engineer: ['hkie'],
    nursing: ['nurse-reg'],
    it: ['it-cert'],
  };
  const ids = map[field] ?? [];
  return CERT_GUIDES.filter((g) => ids.includes(g.id));
}
