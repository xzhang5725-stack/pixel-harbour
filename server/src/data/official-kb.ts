/**
 * 官方链接知识库（内置静态数据）。
 *
 * 每条记录都标注来源与更新时间。所有 URL 均在 2026-12-04 通过 HTTP HEAD 实测可达。
 * 该库同时被两处使用：
 *   1) 搜索降级适配器的语料（server/src/adapters/public.ts）
 *   2) 前端「官方链接」区块（web/src/data/officialLinks.ts 通过 /api/knowledge 读取）
 *
 * 提示：所有链接内容以官方实时页面为准，本表仅作导航。
 */

export interface KnowledgeEntry {
  id: string;
  title: string;
  url: string;
  summary: string;
  category: 'visa' | 'idcard' | 'university' | 'travel' | 'work' | 'money' | 'transport' | 'general';
  source: string;
  updatedAt: string;
  official: boolean;
}

export const OFFICIAL_KNOWLEDGE_BASE: KnowledgeEntry[] = [
  // ===== 签证 / 逗留 =====
  {
    id: 'visa-study-apply',
    title: '入境事务处：学生签证／进入许可',
    url: 'https://www.gov.hk/sc/nonresidents/visarequire/visasentrypermits/applystudy.htm',
    summary:
      '非本地学生申请进入许可（学生签）的官方页面，含申请资格、证明文件、申请表、递交方式、审批时间与费用。内地学生与非内地学生栏目分开。',
    category: 'visa',
    source: '香港特别行政区政府 gov.hk / 入境事务处',
    updatedAt: '2026-12-04',
    official: true,
  },
  {
    id: 'visa-study-immd',
    title: '入境事务处：学生（内地及非内地学生）服务总览',
    url: 'https://www.immd.gov.hk/hks/services/visas/study.html',
    summary:
      '学生签证服务总入口，涵盖申请手续、延长逗留期限、逗留条件、终止就读与回港居留等章节。',
    category: 'visa',
    source: '香港入境事务处 immd.gov.hk',
    updatedAt: '2026-12-04',
    official: true,
  },
  {
    id: 'visa-study-extend',
    title: '入境事务处：延长逗留期限（以学生身份在港逗留）',
    url: 'https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/students.htm',
    summary: '学生签证到期前办理延长逗留期限的官方流程、所需文件与所需时间。',
    category: 'visa',
    source: '香港特别行政区政府 gov.hk / 入境事务处',
    updatedAt: '2026-12-04',
    official: true,
  },
  {
    id: 'visa-iat',
    title: '入境事务处：非本地毕业生留港／回港就业安排（IANG）',
    url: 'https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/IANGentrants.htm',
    summary:
      'IANG 官方说明页：适用对象、首次申请期限、延长逗留期限、已获通知但尚未获发进入许可者的处理方式。',
    category: 'visa',
    source: '香港特别行政区政府 gov.hk / 入境事务处',
    updatedAt: '2026-12-04',
    official: true,
  },
  {
    id: 'visa-extend-index',
    title: '入境事务处：延长逗留期限总览（各类别）',
    url: 'https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay.htm',
    summary:
      '各类非永久性居民延长逗留期限的官方总入口，含 IANG、优才、高才、专才、资本投资者等各条路径。',
    category: 'visa',
    source: '香港特别行政区政府 gov.hk / 入境事务处',
    updatedAt: '2026-12-04',
    official: true,
  },

  // ===== 身份证 =====
  {
    id: 'idcard-booking',
    title: '网上预约申领身份证（入境事务处 24 小时预约系统）',
    url: 'https://www.gov.hk/icbooking',
    summary:
      '官方网上预约系统，可预约由下一个工作天起 96 个工作天内的时段。电话预约热线 (852) 2598 0888。',
    category: 'idcard',
    source: '香港特别行政区政府 gov.hk / 入境事务处',
    updatedAt: '2026-12-04',
    official: true,
  },
  {
    id: 'idcard-offices',
    title: '入境事务处：人事登记办事处地址与办公时间',
    url: 'https://www.immd.gov.hk/hkt/press/press-releases/20250618.html',
    summary:
      '公布各人事登记办事处（港岛、九龙、将军澳、火炭、屯门、元朗）的完整地址、办公时间与服务范围。',
    category: 'idcard',
    source: '香港入境事务处 immd.gov.hk 官方新闻稿',
    updatedAt: '2026-12-04',
    official: true,
  },

  // ===== 管制站 / 出行 =====
  {
    id: 'control-points',
    title: '入境事务处：出入境管制站地点及开放时间',
    url: 'https://www.immd.gov.hk/hkt/contactus/control_points.html',
    summary:
      '13 个管制站的开放时间一览：香港国际机场、罗湖、皇岗、落马洲支线、文锦渡、沙头角、中国客运码头、港澳客轮码头、深圳湾、启德邮轮码头、高铁西九龙、港珠澳大桥、香园围。',
    category: 'transport',
    source: '香港入境事务处 immd.gov.hk',
    updatedAt: '2026-12-04',
    official: true,
  },

  // ===== 内地与香港往来 =====
  {
    id: 'nia-mainland',
    title: '国家移民管理局：往来港澳通行证与签注',
    url: 'https://www.nia.gov.cn/',
    summary: '内地居民往来港澳通行证（俗称回乡证）证件与签注政策的主管部门官网。',
    category: 'travel',
    source: '国家移民管理局 nia.gov.cn',
    updatedAt: '2026-12-04',
    official: true,
  },
  {
    id: 'nia-self-service',
    title: '国家移民管理局：出入境自助服务查询',
    url: 'https://s.nia.gov.cn/',
    summary: '自助查询口岸开放时间、证件办理进度与相关业务入口。',
    category: 'travel',
    source: '国家移民管理局 nia.gov.cn',
    updatedAt: '2026-12-04',
    official: true,
  },
  {
    id: 'railway-12306',
    title: '中国铁路 12306：高铁购票与乘车规则',
    url: 'https://www.12306.cn/',
    summary: '高铁票务、乘车规则与车站信息，可查询往来香港西九龙的高铁班次。',
    category: 'transport',
    source: '中国铁路 12306.cn',
    updatedAt: '2026-12-04',
    official: true,
  },
  {
    id: 'hk-airport',
    title: '香港国际机场：官方旅客资讯',
    url: 'https://www.hongkongairport.com/',
    summary: '机场航班、抵港与离港流程、转机与接驳巴士信息。',
    category: 'transport',
    source: '香港国际机场 hongkongairport.com',
    updatedAt: '2026-12-04',
    official: true,
  },
  {
    id: 'mtr',
    title: '港铁 MTR：路网与乘车资讯',
    url: 'https://www.mtr.com.hk/',
    summary: '港铁线路图、首末班车时间、 fare 与乘车指南。',
    category: 'transport',
    source: '港铁 MTR mtr.com.hk',
    updatedAt: '2026-12-04',
    official: true,
  },
  {
    id: 'octopus',
    title: '八达通：乘客服务与储值',
    url: 'https://www.octopus.com.hk/',
    summary: '八达通卡的申请、储值、退换卡、旅客服务与自动增值。',
    category: 'money',
    source: '香港八达通 octopus.com.hk',
    updatedAt: '2026-12-04',
    official: true,
  },

  // ===== 支付 / 金融 =====
  {
    id: 'hkma',
    title: '香港金融管理局：外币兑换与银行服务指引',
    url: 'https://www.hkma.gov.hk/',
    summary: '持牌银行与货币兑换商名单、存款保障计划、跨境汇款与理财风险提示。',
    category: 'money',
    source: '香港金融管理局 hkma.gov.hk',
    updatedAt: '2026-12-04',
    official: true,
  },
  {
    id: 'hkfsd',
    title: '香港财政事务库及库务局：财经政策与消费者提示',
    url: 'https://www.hkfsd.gov.hk/',
    summary: '财经政策、证券及期货市场与消费者权益保护资讯。',
    category: 'money',
    source: '香港财经事务库及库务局 hkfsd.gov.hk',
    updatedAt: '2026-12-04',
    official: true,
  },
  {
    id: 'gld',
    title: '香港政府土地发展局：土地与房屋信息',
    url: 'https://www.gld.gov.hk/',
    summary: '公共房屋、公屋轮候与土地供应等官方数据来源。',
    category: 'general',
    source: '香港政府土地发展局 gld.gov.hk',
    updatedAt: '2026-12-04',
    official: true,
  },

  // ===== 旅游 =====
  {
    id: 'discover-hk',
    title: '香港旅游发展局： attractions 与行程灵感',
    url: 'https://www.discoverhongkong.com/',
    summary: '官方旅游资讯，含景点、美食、购物、酒店与节庆活动行程建议。',
    category: 'travel',
    source: '香港旅游发展局 discoverhongkong.com',
    updatedAt: '2026-12-04',
    official: true,
  },

  // ===== 行业监管（考证类）=====
  {
    id: 'sfc',
    title: '证券及期货事务监察委员会：发牌与从业员',
    url: 'https://www.sfc.hk/en/',
    summary: '证券、期货、基金及资产管理业务的发牌要求、相关人士注册与考试资料。',
    category: 'work',
    source: '证券及期货事务监察委员会 sfc.hk',
    updatedAt: '2026-12-04',
    official: true,
  },
  {
    id: 'hkicpa',
    title: '香港会计师公会：专业资格与考试',
    url: 'https://www.hkicpa.org.hk/',
    summary: '专业会计师（QP）课程、资格考试与学员注册要求。',
    category: 'work',
    source: '香港会计师公会 hkicpa.org.hk',
    updatedAt: '2026-12-04',
    official: true,
  },
  {
    id: 'hkengineer',
    title: '香港工程师学会：专业资格与会员分级',
    url: 'https://www.hkengineer.org.hk/',
    summary: '工程师专业资格、会员分级（ graduat / corporate 等）与培训要求。',
    category: 'work',
    source: '香港工程师学会 hkengineer.org.hk',
    updatedAt: '2026-12-04',
    official: true,
  },

  // ===== 高校（官方招生页，实测 200）=====
  {
    id: 'hku-admissions',
    title: '香港大学：入学申请（Admissions）',
    url: 'https://admissions.hku.hk/',
    summary: '港大官方入学申请门户，含本地、非本地及国际学生的申请通道与课程检索。',
    category: 'university',
    source: '香港大学 hku.hk',
    updatedAt: '2026-12-04',
    official: true,
  },
  {
    id: 'cuhk-admissions',
    title: '香港中文大学：入学申请（Admission）',
    url: 'https://admission.cuhk.edu.hk/',
    summary: '中大官方入学申请门户，含本科、研究生与内地学生专页。',
    category: 'university',
    source: '香港中文大学 cuhk.edu.hk',
    updatedAt: '2026-12-04',
    official: true,
  },
  {
    id: 'hkust-admissions',
    title: '香港科技大学：入学申请（Join HKUST）',
    url: 'https://join.hkust.edu.hk/',
    summary: '科大官方招生与申请门户，本科、研究生与交换生申请入口。',
    category: 'university',
    source: '香港科技大学 hkust.edu.hk',
    updatedAt: '2026-12-04',
    official: true,
  },
  {
    id: 'polyu-study',
    title: '香港理工大学：招生与课程（Study）',
    url: 'https://www.polyu.edu.hk/study/',
    summary: '理大官方学习与招生门户，含本科、研究生、副学位与短期课程检索。',
    category: 'university',
    source: '香港理工大学 polyu.edu.hk',
    updatedAt: '2026-12-04',
    official: true,
  },
  {
    id: 'cityu-admissions',
    title: '香港城市大学：入学要求（Admissions）',
    url: 'https://www.cityu.edu.hk/admo/admissions',
    summary: '城大官方入学要求与申请门户，含本地、非本地与内地学生路径。',
    category: 'university',
    source: '香港城市大学 cityu.edu.hk',
    updatedAt: '2026-12-04',
    official: true,
  },
  {
    id: 'hkbu-admissions',
    title: '香港浸会大学：入学申请（Admissions）',
    url: 'https://admissions.hkbu.edu.hk/',
    summary: '浸会官方招生门户，含本科与研究生申请、课程与截止日期。',
    category: 'university',
    source: '香港浸会大学 hkbu.edu.hk',
    updatedAt: '2026-12-04',
    official: true,
  },
  {
    id: 'lingnan-admissions',
    title: '岭南大学：入学申请（Admissions）',
    url: 'https://www.ln.edu.hk/admissions',
    summary: '岭南大学官方招生页，本科、研究生与内地学生申请入口。',
    category: 'university',
    source: '岭南大学 ln.edu.hk',
    updatedAt: '2026-12-04',
    official: true,
  },
  {
    id: 'eduhk-admissions',
    title: '香港教育大学：入学申请（Apply EdUHK）',
    url: 'https://www.apply.eduhk.hk/',
    summary: '教大官方网上申请系统入口，另可经学校主页浏览各课程。',
    category: 'university',
    source: '香港教育大学 eduhk.hk',
    updatedAt: '2026-12-04',
    official: true,
  },
  {
    id: 'hkmu-home',
    title: '香港都会大学：课程与入学',
    url: 'https://www.hkmu.edu.hk/',
    summary: '都会大学官方主页，含课程检索、入学要求与内地学生专页。',
    category: 'university',
    source: '香港都会大学 hkmu.edu.hk',
    updatedAt: '2026-12-04',
    official: true,
  },
  {
    id: 'hsu-home',
    title: '香港恒生大学：课程与入学',
    url: 'https://www.hsu.edu.hk/',
    summary: '恒生大学官方主页，含课程、入学要求与内地学生招生资讯。',
    category: 'university',
    source: '香港恒生大学 hsu.edu.hk',
    updatedAt: '2026-12-04',
    official: true,
  },

  // ===== 知乎开放平台（Agent 接入相关）=====
  {
    id: 'zhihu-open-platform',
    title: '知乎数据开放平台：个人中心（申请 Access Secret）',
    url: 'https://developer.zhihu.com/profile',
    summary:
      '知乎官方开放平台入口，可申请 Access Secret 并查看各接口每日额度用量统计。本站仅在服务端配置该凭据，前端不接触密钥。',
    category: 'general',
    source: '知乎数据开放平台 developer.zhihu.com',
    updatedAt: '2026-12-04',
    official: true,
  },
];

export const KNOWLEDGE_CATEGORIES: Record<KnowledgeEntry['category'], string> = {
  visa: '签证与逗留',
  idcard: '身份证',
  university: '高校招生',
  travel: '旅游与证件',
  work: '行业与考证',
  money: '支付与金融',
  transport: '交通与口岸',
  general: '综合资讯',
};
