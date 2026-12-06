/**
 * 香港高校官方招生 / 课程链接。
 *
 * 所有链接均于 2026-12-04 通过 HTTP 请求实测可达（状态 200）。
 * 注意：`ln.edu.hk` 才是岭南大学（`lingnan.edu.hk` 是同名中学，已排除）。
 */

export interface UniversityLink {
  id: string;
  name: string;
  shortName: string;
  /** 官方招生主入口 */
  admissionsUrl: string;
  /** 备用入口（院系/研究院等） */
  extraLinks?: { label: string; url: string }[];
  /** 学校官网 */
  homeUrl: string;
  /** 特色方向（原创描述，非官方措辞） */
  highlights: string[];
  /** 是否提供副学士/高级文凭 */
  offersSubdegree: boolean;
  source: string;
  updatedAt: string;
}

export const UNIVERSITIES: UniversityLink[] = [
  {
    id: 'hku',
    name: '香港大学 The University of Hong Kong',
    shortName: '港大',
    admissionsUrl: 'https://admissions.hku.hk/',
    homeUrl: 'https://www.hku.hk/',
    extraLinks: [
      { label: '研究生院', url: 'https://gradsch.hku.hk/' },
      { label: '本科招生', url: 'https://admissions.hku.hk/admissions/undergraduate' },
    ],
    highlights: ['综合性研究型大学', '医学院与牙医学院声誉突出', '英文授课为主'],
    offersSubdegree: false,
    source: '香港大学官网 admissions.hku.hk',
    updatedAt: '2026-12-04',
  },
  {
    id: 'cuhk',
    name: '香港中文大学 The Chinese University of Hong Kong',
    shortName: '中大',
    admissionsUrl: 'https://admission.cuhk.edu.hk/',
    homeUrl: 'https://www.cuhk.edu.hk/',
    extraLinks: [{ label: '研究生课程', url: 'https://www.gs.cuhk.edu.hk/' }],
    highlights: ['书院制办学', '医学与工程学科强', '中英双语环境'],
    offersSubdegree: false,
    source: '香港中文大学官网 admission.cuhk.edu.hk',
    updatedAt: '2026-12-04',
  },
  {
    id: 'hkust',
    name: '香港科技大学 The Hong Kong University of Science and Technology',
    shortName: '科大',
    admissionsUrl: 'https://join.hkust.edu.hk/',
    homeUrl: 'https://www.hkust.edu.hk/',
    extraLinks: [
      { label: '研究生院', url: 'https://fytgs.hkust.edu.hk/' },
      { label: '本科招生详情', url: 'https://join.hkust.edu.hk/admissions' },
    ],    highlights: ['理工科与信息科技见长', '创业生态活跃', '全英文授课'],
    offersSubdegree: false,
    source: '香港科技大学官网 join.hkust.edu.hk',
    updatedAt: '2026-12-04',
  },
  {
    id: 'polyu',
    name: '香港理工大学 The Hong Kong Polytechnic University',
    shortName: '理工',
    admissionsUrl: 'https://www.polyu.edu.hk/study/',
    homeUrl: 'https://www.polyu.edu.hk/',
    extraLinks: [
      { label: '招生与申请', url: 'https://www.polyu.edu.hk/admissions/' },
      { label: '持续学习与短期课程', url: 'https://www.polyu.edu.hk/study/' },
    ],
    highlights: ['应用型导向', '设计、酒店与康复治疗等特色专业', '副学位与短期课程丰富'],
    offersSubdegree: true,
    source: '香港理工大学官网 polyu.edu.hk',
    updatedAt: '2026-12-04',
  },
  {
    id: 'cityu',
    name: '香港城市大学 City University of Hong Kong',
    shortName: '城大',
    admissionsUrl: 'https://www.cityu.edu.hk/admo/admissions',
    homeUrl: 'https://www.cityu.edu.hk/',
    extraLinks: [{ label: '研究生院', url: 'https://www.cityu.edu.hk/sgs/' }],
    highlights: ['商科与创意媒体强', '与内地院校合作办学多', '应用型学科丰富'],
    offersSubdegree: true,
    source: '香港城市大学官网 cityu.edu.hk',
    updatedAt: '2026-12-04',
  },
  {
    id: 'hkbu',
    name: '香港浸会大学 Hong Kong Baptist University',
    shortName: '浸会',
    admissionsUrl: 'https://admissions.hkbu.edu.hk/',
    homeUrl: 'https://www.hkbu.edu.hk/',
    extraLinks: [
      { label: '本科招生', url: 'https://www.hkbu.edu.hk/en/admissions/undergraduate' },
      { label: '研究生院', url: 'https://gs.hkbu.edu.hk/' },
    ],
    highlights: ['传媒与影视制作突出', '中医药与传统养生', '社福与旅游休闲方向'],
    offersSubdegree: true,
    source: '香港浸会大学官网 admissions.hkbu.edu.hk',
    updatedAt: '2026-12-04',
  },
  {
    id: 'lingnan',
    name: '岭南大学 Lingnan University',
    shortName: '岭南',
    admissionsUrl: 'https://www.ln.edu.hk/admissions',
    homeUrl: 'https://www.ln.edu.hk/',
    extraLinks: [{ label: '本科招生', url: 'https://www.ln.edu.hk/admissions/ug' }],
    highlights: ['博雅教育取向', '商科与社会服务学科', '小班教学、师生比高'],
    offersSubdegree: false,
    source: '岭南大学官网 ln.edu.hk（注意：并非 lingnan.edu.hk）',
    updatedAt: '2026-12-04',
  },
  {
    id: 'eduhk',
    name: '香港教育大学 The Education University of Hong Kong',
    shortName: '教大',
    admissionsUrl: 'https://www.apply.eduhk.hk/',
    homeUrl: 'https://www.eduhk.hk/en/',
    extraLinks: [
      { label: '入学申请系统', url: 'https://www.apply.eduhk.hk/' },
      { label: '持续教育（短期课程）', url: 'https://www.eduhk.hk/cle/en/' },
    ],
    highlights: ['教育与师范类见长', '幼儿教育与特殊教育方向', '可读短期课程'],
    offersSubdegree: false,
    source: '香港教育大学官网 apply.eduhk.hk',
    updatedAt: '2026-12-04',
  },
  {
    id: 'hkmu',
    name: '香港都会大学 Hong Kong Metropolitan University',
    shortName: '都会',
    admissionsUrl: 'https://www.hkmu.edu.hk/',
    homeUrl: 'https://www.hkmu.edu.hk/',
    highlights: ['自资副学士与高级文凭齐全', '专业实用性导向', '内地学生专页完善'],
    offersSubdegree: true,
    source: '香港都会大学官网 hkmu.edu.hk',
    updatedAt: '2026-12-04',
  },
  {
    id: 'hsu',
    name: '香港恒生大学 The Hang Seng University of Hong Kong',
    shortName: '恒生',
    admissionsUrl: 'https://www.hsu.edu.hk/',
    homeUrl: 'https://www.hsu.edu.hk/',
    highlights: ['商科与数据科学方向', '自资本科与研究生', '商界合作紧密'],
    offersSubdegree: false,
    source: '香港恒生大学官网 hsu.edu.hk',
    updatedAt: '2026-12-04',
  },
];

/** 未录取情况下的其他可行方向。 */
export interface AlternativePath {
  id: string;
  title: string;
  detail: string;
  /** 适合谁 */
  fit: string;
  /** 大致周期 */
  duration: string;
  /** 官方链接 */
  links: { label: string; url: string }[];
}

export const ALTERNATIVE_PATHS: AlternativePath[] = [
  {
    id: 'subdegree',
    title: '副学士 / 高级文凭（自资）',
    detail:
      '由都会大学、恒生等院校提供的两年制副学士与高级文凭课程。部分课程可衔接本科（top-up），是"先入港再转本科"的常见跳板。入学门槛相对低，但需注意自资课程学费不由政府补贴。',
    fit: '高考分数不理想、或想先适应香港教学环境的人',
    duration: '通常 2 年，部分可衔接第三年本科',
    links: [
      { label: '香港都会大学 官方站点', url: 'https://www.hkmu.edu.hk/' },
      { label: '香港城市大学 入学要求', url: 'https://www.cityu.edu.hk/admo/admissions' },
    ],
  },
  {
    id: 'taught-master',
    title: '授课型硕士（一年制）',
    detail:
      '以课程与毕业项目为主，通常 1 年完成，无需写论文。若本科背景与目标专业有差距，可通过相关工作经历、GMAT/GRE 成绩或先修课程补足。',
    fit: '已有本科学位、希望一年内取得硕士学位的人',
    duration: '通常 1 年',
    links: [
      { label: '港大 研究生院', url: 'https://gradsch.hku.hk/' },
      { label: '中大 研究生院', url: 'https://gs.cuhk.edu.hk/' },
      { label: '科大 研究生院', url: 'https://fytgs.hkust.edu.hk/' },
    ],
  },
  {
    id: 'shortcourse',
    title: '短期课程 / 交换生 / 访学',
    detail:
      '各校持续教育学院与暑期项目提供数周至数月的课程，门槛低、周期短，可作为交换生或旁听形式体验港校课堂。',
    fit: '想在不办学生签的前提下短期体验的人',
    duration: '2 周 ~ 1 年',
    links: [
      { label: '理大 持续教育学院', url: 'https://www.cpce.polyu.edu.hk/' },
      { label: '教大 持续教育学院', url: 'https://www.eduhk.hk/cle/en/' },
    ],
  },
  {
    id: 'workfirst',
    title: '先工作后进修（工作转学签）',
    detail:
      '先以旅游或工作身份在港就职，取得实际工作经验后再申请进修，工作经验本身常被视为申请材料的一部分。注意：旅游身份不可直接转为工作，须依循正式工作签证路径。',
    fit: '需要收入来源、或希望降低首年经济压力的人',
    duration: '先工作 6-24 个月，再申请课程',
    links: [
      { label: '入境事务处 各类别延长逗留期限总览', url: 'https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay.htm' },
      { label: 'IANG 官方说明', url: 'https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/IANGentrants.htm' },
    ],
  },
  {
    id: 'otherregion',
    title: '其他地区作为跳板',
    detail:
      '新加坡、马来西亚、澳门等地的英联邦或英语授课院校可作为跳板，积累英语成绩与海外学习记录后再申请港校硕士。',
    fit: '需要提升背景硬实力的人',
    duration: '1-2 年',
    links: [
      { label: '香港教育局 教育局升学资讯', url: 'https://www.edb.gov.hk/' },
    ],
  },
  {
    id: 'visit',
    title: '旅游考察 / 探亲访问',
    detail:
      '以旅游或探亲身份实地考察校园、感受城市生活，再决定下一步。往返成本低、决策更稳妥。',
    fit: '尚未确定专业或学校的人',
    duration: '3-7 天',
    links: [
      { label: '香港旅游发展局', url: 'https://www.discoverhongkong.com/' },
      { label: '香港入境事务处 管制站', url: 'https://www.immd.gov.hk/hkt/contactus/control_points.html' },
    ],
  },
  {
    id: 'boost',
    title: '背景提升（语言 / 实习 / 科研 / 作品集）',
    detail:
      '语言成绩未达标可先考 IELTS/TOEFL 并重考；缺少实习可用远程实习或科研助理补足；商科与设计类可准备作品集。',
    fit: '材料里明显缺项的人',
    duration: '3-12 个月',
    links: [
      { label: '科大 本科招生详情（申请要求参考）', url: 'https://join.hkust.edu.hk/admissions' },
      { label: '浸会 研究生院', url: 'https://gs.hkbu.edu.hk/' },
    ],
  },
];
