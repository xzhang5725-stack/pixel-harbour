/**
 * 香港院校与专业数据（22 所，按香港教育局官方口径）。
 *
 * 核实来源（2026-12-05）：
 *   - 教育局：香港共有 22 所可颁授学位的高等教育院校（见 SOURCES）
 *   - QS World University Rankings 2027 / QS Eastern Asia 2027（topuniversities.com）
 *   - 各校官方招生 / 研究生院页面（见每条 program 的 links）
 *   - 知乎搜索汇总入口：仅在官方未公布硬性分数时使用，明确标注非官方
 *
 * 原则：官方有硬性要求则写明并附官方链接；官方未公布分数的，写官方原文要求，
 * 并附知乎经验汇总入口供参考；两者都没有的才标「待核实」。绝不编造分数。
 */
import { tri, triple, type Triple } from '../lib/i18n';
import { toHant } from '../lib/hant';
import { CATALOG, OFFICIAL_REQUIREMENTS } from './programCatalog';

export type VerifyStatus = 'official' | 'zhihu' | 'pending';
export type Level = 'bachelor' | 'master' | 'phd';
export type Field = 'business' | 'engineering' | 'science' | 'humanities' | 'social' | 'health' | 'education' | 'law' | 'creative' | 'other';

export interface ProgramLink { label: string; url: string; type: 'official' | 'zhihu' }
export interface Requirements {
  dse?: Triple;
  gaokao?: Triple;
  language?: Triple;
  interview?: Triple;
  academic?: Triple;
  other?: Triple;
  status: VerifyStatus;
}
export interface Program {
  id: string;
  name: Triple;
  faculty: Triple;
  level: Level;
  field: Field;
  duration: Triple;
  requirements: Requirements;
  links: ProgramLink[];
  source: string;
  updatedAt: string;
}
export interface Rankings {
  qsWorld: number | string;
  qsAsia: number | string;
  /** 按 QS 2027 世界排名在香港上榜院校中的顺序，本站计算 */
  hkOrder: number | string;
  source: string;
}
export interface School {
  id: string;
  /** 官方全称（中英），避免简称与其他学校混淆 */
  name: Triple;
  short: string;
  funding: 'ugc' | 'public' | 'self';
  admissionsUrl: string;
  homeUrl: string;
  rankings: Rankings;
  programs: Program[];
  note?: Triple;
  source: string;
  updatedAt: string;
}

const TBD: Triple = tri('待核实', '待核實', 'To be verified');
const Y4: Triple = tri('4 年', '4 年', '4 years');
const Y2: Triple = tri('2 年', '2 年', '2 years');
const Y3: Triple = tri('3 年', '3 年', '3 years');
const Y5: Triple = tri('5 年', '5 年', '5 years');

const zhihu = (query: string): ProgramLink => ({
  label: '知乎经验汇总（非官方）',
  url: `https://www.zhihu.com/search?type=content&q=${encodeURIComponent(query)}`,
  type: 'zhihu',
});
const official = (label: string, url: string): ProgramLink => ({ label, url, type: 'official' });

function req(status: VerifyStatus, data: Omit<Requirements, 'status'>): Requirements {
  return { ...data, status };
}

function prog(
  id: string, level: Level, field: Field,
  zh: string, en: string, facultyZh: string, facultyEn: string,
  requirements: Requirements, links: ProgramLink[],
  source: string, duration: Triple = Y4,
): Program {
  return {
    id, level, field,
    name: triple(zh, zh, en),
    faculty: triple(facultyZh, facultyZh, facultyEn),
    duration,
    requirements,
    links,
    source,
    updatedAt: '2026-12-05',
  };
}

const QS_WORLD = 'https://www.topuniversities.com/qs-top-uni-wur';
const QS_ASIA = 'https://www.topuniversities.com/asia-university-rankings/eastern-asia?countries=hk';
const QS_SOURCE = `QS World University Rankings 2027 / QS Eastern Asia 2027（发布 2026-11-03）`;
const EDB = '香港教育局生涯规划网站';
const IPASS = 'https://www.ipass.gov.hk/';

const rank = (qsWorld: number | string, qsAsia: number | string, hkOrder: number | string): Rankings => ({
  qsWorld, qsAsia, hkOrder, source: QS_SOURCE,
});

/** 官方未公布硬性分数时使用的知乎经验汇总文案（明确非官方） */
const zSummary = (level: string, field: string) => triple(
  `官方未公布统一硬分数。知乎经验汇总显示：${field}方向的${level}通常要求相关学科背景、良好本科成绩与英语成绩，部分专业要求面试或作品集；具体以官网为准。`,
  `官方未公佈統一硬分數。知乎經驗彙總顯示：${level}通常要求相關學科背景、良好本科成績與英語成績，部分專業要求面試或作品集；具體以官網為準。`,
  `No single official cutoff is published. Community summaries on Zhihu suggest that ${field} ${level} usually require a relevant academic background, solid grades and English proficiency; interviews or portfolios may be required. Always follow the official page.`,
);

export const SCHOOLS: School[] = [
  {
    id: 'hku', name: triple('香港大学 The University of Hong Kong', '香港大學 The University of Hong Kong', 'The University of Hong Kong'), short: '港大',
    funding: 'ugc', admissionsUrl: 'https://admissions.hku.hk/', homeUrl: 'https://www.hku.hk/',
    rankings: rank(11, 1, 1),
    programs: [
      prog('hku-bba', 'bachelor', 'business', '工商管理学士', 'Bachelor of Business Administration', '香港大学商学院', 'HKU Business School',
        req('zhihu', { academic: zSummary('本科', '商科'), language: TBD, interview: triple('面试表现可能计入录取评估', '面試表現可能計入錄取評估', 'Interview performance may count'), other: triple('满足最低要求不等于录取', '滿足最低要求不等於錄取', 'Meeting minimum requirements does not guarantee admission') }),
        [official('港大本科招生官网', 'https://admissions.hku.hk/'), zhihu('香港大学 本科 商科 申请要求')], '港大招生官网'),
      prog('hku-beng', 'bachelor', 'engineering', '工学学士', 'Bachelor of Engineering', '工程学院', 'Faculty of Engineering',
        req('zhihu', { academic: zSummary('本科', '工科') }), [official('港大课程列表', 'https://admissions.hku.hk/programmes/undergraduate-course'), zhihu('香港大学 本科 工科 申请要求')], '港大招生官网'),
      prog('hku-mfin', 'master', 'business', '金融学硕士', 'Master of Finance', '香港大学商学院', 'HKU Business School',
        req('zhihu', { academic: zSummary('授课型硕士', '金融'), language: TBD }), [official('港大授课型研究生招生', 'https://portal.hku.hk/tpg-admissions/programme-information'), zhihu('香港大学 金融硕士 申请要求')], '港大 TPG 官网', Y2),
      prog('hku-phd', 'phd', 'science', '哲学博士（研究型）', 'PhD', '研究生院', 'Graduate School',
        req('zhihu', { academic: zSummary('博士', '研究型'), other: triple('需先联系潜在导师并取得支持', '需先聯絡潛在導師並取得支持', 'Contact a potential supervisor first') }), [official('港大研究生院', 'https://gradsch.hku.hk/'), zhihu('香港大学 PhD 申请要求')], '港大研究生院', Y3),
    ],
    note: tri('港大官方声明：不授权任何中介机构招生，也没有教授「内部推荐」机制。', '港大官方聲明：不授權任何中介機構招生，也沒有教授「內部推薦」機制。', 'HKU states it authorises no agents and has no professor "internal referral" mechanism.'),
    source: 'admissions.hku.hk + QS 2027', updatedAt: '2026-12-05',
  },
  {
    id: 'cuhk', name: triple('香港中文大学 The Chinese University of Hong Kong', '香港中文大學 The Chinese University of Hong Kong', 'The Chinese University of Hong Kong'), short: '中大',
    funding: 'ugc', admissionsUrl: 'https://admission.cuhk.edu.hk/', homeUrl: 'https://www.cuhk.edu.hk/',
    rankings: rank(18, 5, 2),
    programs: [
      prog('cuhk-bba', 'bachelor', 'business', '综合工商管理', 'Integrated BBA', '工商管理学院', 'CUHK Business School',
        req('official', { dse: triple('中文 3、英文 3、数学 2、公民与社会发展「达标」、选修一 3、选修二或 M1/M2 3', '中文 3、英文 3、數學 2、公民與社會發展「達標」、選修一 3、選修二或 M1/M2 3', 'Chinese 3, English 3, Maths 2, CSD "Attained", elective 1 = 3, elective 2 / M1/M2 = 3') }),
        [official('商学院 2026 入学要求 PDF', 'https://ug.bschool.cuhk.edu.hk/wp-content/uploads/2025/10/UG-Admission-Requirement-26-27.pdf')], 'CUHK Business School 2026 Entry PDF'),
      prog('cuhk-eng', 'bachelor', 'engineering', '工学学士', 'BEng', '工程学院', 'Faculty of Engineering',
        req('zhihu', { academic: zSummary('本科', '工科') }), [official('中大本科招生', 'https://admission.cuhk.edu.hk/'), zhihu('香港中文大学 本科 工科 申请要求')], '中大招生官网'),
      prog('cuhk-med', 'bachelor', 'health', '内外全科医学士', 'MBChB', '医学院', 'Faculty of Medicine',
        req('zhihu', { academic: zSummary('本科', '医学'), interview: triple('通常需要面试', '通常需要面試', 'Interview usually required') }), [official('中大本科招生', 'https://admission.cuhk.edu.hk/'), zhihu('香港中文大学 医学 本科 申请要求')], '中大招生官网', Y5),
      prog('cuhk-mba', 'master', 'business', '工商管理硕士', 'MBA', '工商管理学院', 'CUHK Business School',
        req('zhihu', { academic: zSummary('硕士', '商科'), interview: triple('通常要求面试', '通常要求面試', 'Interview usually required') }), [official('中大商学院', 'https://www.bschool.cuhk.edu.hk/'), zhihu('香港中文大学 MBA 申请要求')], '中大商学院', Y2),
      prog('cuhk-phd', 'phd', 'science', '哲学博士（研究型）', 'PhD', '研究院', 'Graduate School',
        req('zhihu', { academic: zSummary('博士', '研究型') }), [official('中大研究院', 'https://www.gs.cuhk.edu.hk/'), zhihu('香港中文大学 PhD 申请要求')], '中大研究院', Y3),
    ],
    source: 'CUHK Business School PDF + QS 2027', updatedAt: '2026-12-05',
  },
  {
    id: 'hkust', name: triple('香港科技大学 The Hong Kong University of Science and Technology', '香港科技大學 The Hong Kong University of Science and Technology', 'The Hong Kong University of Science and Technology'), short: '科大',
    funding: 'ugc', admissionsUrl: 'https://join.hkust.edu.hk/admissions', homeUrl: 'https://www.hkust.edu.hk/',
    rankings: rank(33, 7, 3),
    programs: [
      prog('hkust-bba', 'bachelor', 'business', '工商管理学士', 'BBA', '商学院', 'School of Business and Management',
        req('official', { gaokao: triple('参加应届高考即可申请；达到学院面试分数线获邀面试，全英文面试通过即录取', '參加應屆高考即可申請；達到大陸學院面試分數線獲邀面試，全英文面試通過即錄取', 'Take the Gaokao; reach the faculty interview cut-off, then pass an all-English interview'), language: triple('高考外语语种必须为英语；否则需有效雅思/托福成绩', '高考外語語種必須為英語；否則需有效雅思/托福成績', 'Gaokao foreign language must be English; otherwise valid IELTS/TOEFL required'), interview: triple('全英语面试，考核心理素质、逻辑、表达与沟通', '全英語面試，考核心理素質、邏輯、表達與溝通', 'All-English interview assessing logic, expression and communication') }),
        [official('科大高考入学官方要求', 'https://join.hkust.edu.hk/admissions/gaokao')], '科大官方 gaokao 页面'),
      prog('hkust-cs', 'bachelor', 'engineering', '计算机科学学士', 'BSc in Computer Science', '计算机科学系', 'Department of Computer Science',
        req('official', { gaokao: triple('与科大本科高考入学要求相同：高考 + 学院面试线 + 全英文面试', '與科大本科高考入學要求相同：高考 + 學院面試線 + 全英文面試', 'Same as HKUST JEE entry: Gaokao + faculty cut-off + English interview') }),
        [official('科大高考入学官方要求', 'https://join.hkust.edu.hk/admissions/gaokao')], '科大官方 gaokao 页面'),
      prog('hkust-msc', 'master', 'engineering', '理学硕士（理工科）', 'MSc (Engineering)', '研究生院', 'FYTGS',
        req('zhihu', { academic: zSummary('授课型硕士', '理工科') }), [official('科大研究生课程', 'https://fytgs.hkust.edu.hk/'), zhihu('香港科技大学 硕士 申请要求')], '科大研究生院', Y2),
      prog('hkust-phd', 'phd', 'engineering', '哲学博士（研究型）', 'PhD', '研究生院', 'FYTGS',
        req('zhihu', { academic: zSummary('博士', '研究型') }), [official('科大研究生院', 'https://fytgs.hkust.edu.hk/'), zhihu('香港科技大学 PhD 申请要求')], '科大研究生院', Y3),
    ],
    source: 'join.hkust.edu.hk/admissions/gaokao + QS 2027', updatedAt: '2026-12-05',
  },
  {
    id: 'polyu', name: triple('香港理工大学 The Hong Kong Polytechnic University', '香港理工大學 The Hong Kong Polytechnic University', 'The Hong Kong Polytechnic University'), short: '理大',
    funding: 'ugc', admissionsUrl: 'https://www.polyu.edu.hk/study/ug/admissions/jee', homeUrl: 'https://www.polyu.edu.hk/',
    rankings: rank(50, 7, 4),
    programs: [
      prog('polyu-js3060', 'bachelor', 'business', '会计及金融（荣誉）工商管理学士组合课程', 'Accounting and Finance - BBA (Hons) Scheme', '工商管理学院', 'Faculty of Business',
        req('official', { gaokao: triple('应届高考成绩优异，包括良好英语成绩（官方未公布具体分数）', '應屆高考成績優異，包括良好英語成績（官方未公佈具體分數）', 'Excellent Gaokao results including good English (no official numeric cutoff)'), interview: triple('部分组合课程要求作品集、附加文件或面试', '部分組合課程要求作品集、附加文件或面試', 'Some schemes require portfolio, supporting documents or interview') }),
        [official('理大内地高考基本入学资格', 'https://www.polyu.edu.hk/study/ug/admissions/jee/general-entrance-requirements'), official('JS3060 课程页', 'https://www.polyu.edu.hk/study/ug/jee/2027/js3060')], '理大内地招生官网'),
      prog('polyu-design', 'bachelor', 'creative', '设计学（荣誉）学士组合课程', 'Design - BA (Hons) Scheme', '设计学院', 'School of Design',
        req('official', { other: triple('官方明确：设计学组合课程可能要求提交作品集', '官方明確：設計學組合課程可能要求提交作品集', 'Official: design schemes may require a portfolio') }),
        [official('理大内地高考基本入学资格', 'https://www.polyu.edu.hk/study/ug/admissions/jee/general-entrance-requirements')], '理大内地招生官网'),
      prog('polyu-mba', 'master', 'business', '工商管理硕士', 'MBA', '工商管理学院', 'Faculty of Business',
        req('zhihu', { academic: zSummary('硕士', '商科') }), [official('理大研究生院', 'https://www.polyu.edu.hk/study/pg/'), zhihu('香港理工大学 MBA 申请要求')], '理大官网', Y2),
    ],
    source: 'polyu.edu.hk/study/ug/admissions/jee + QS 2027', updatedAt: '2026-12-05',
  },
  {
    id: 'cityu', name: triple('香港城市大学 City University of Hong Kong', '香港城市大學 City University of Hong Kong', 'City University of Hong Kong'), short: '城大',
    funding: 'ugc', admissionsUrl: 'https://www.cityu.edu.hk/admo/admissions', homeUrl: 'https://www.cityu.edu.hk/',
    rankings: rank(52, 4, 5),
    programs: [
      prog('cityu-bba', 'bachelor', 'business', '工商管理学士（商科）', 'BBA (Business)', '商学院', 'College of Business',
        req('official', { gaokao: triple('实际高考成绩（不含加分）达本科第一批重点大学录取分数线（一本线/特殊类型招生控制线），且英语 110 分或以上（满分 150）', '實際高考成績（不含加分）達本科第一批重點大學錄取分數線，且英語 110 分或以上（滿分 150）', 'Actual Gaokao score at first-tier university line, with English at least 110/150'), interview: triple('部分课程可能要求面试，由学院直接通知', '部分課程可能要求面試，由學院直接通知', 'Some programmes may require an interview') }),
        [official('城大内地高考报考须知', 'https://www.cityu.edu.hk/admo/mainland/admissions')], '城大官方报考须知'),
      prog('cityu-eng', 'bachelor', 'engineering', '工学学士', 'BEng', '工学院', 'College of Engineering',
        req('official', { gaokao: triple('与城大本科高考基本要求相同：一本线 + 英语 ≥110/150；个别学院或有额外科目要求', '與城大本科高考基本要求相同：一本線 + 英語 ≥110/150；個別學院或有額外科目要求', 'Same base requirement: first-tier line + English ≥110/150; faculties may add subject requirements') }),
        [official('城大内地高考报考须知', 'https://www.cityu.edu.hk/admo/mainland/admissions')], '城大官方报考须知'),
      prog('cityu-llm', 'master', 'law', '法学硕士', 'LLM', '法律学院', 'School of Law',
        req('zhihu', { academic: zSummary('硕士', '法律') }), [official('城大研究生院', 'https://www.cityu.edu.hk/sgs/'), zhihu('香港城市大学 法学硕士 申请要求')], '城大官网', Y2),
    ],
    note: tri('自 2026 学年起，城大内地高考生通过独立招生申请，不参加统招。', '自 2026 學年起，城大內地高考生透過獨立招生申請，不參加統招。', 'From 2026, CityU recruits mainland Gaokao students independently.'),
    source: 'cityu.edu.hk/admo/mainland/admissions + QS 2027', updatedAt: '2026-12-05',
  },
  {
    id: 'hkbu', name: triple('香港浸会大学 Hong Kong Baptist University', '香港浸會大學 Hong Kong Baptist University', 'Hong Kong Baptist University'), short: '浸会',
    funding: 'ugc', admissionsUrl: 'https://admissions.hkbu.edu.hk/', homeUrl: 'https://www.hkbu.edu.hk/',
    rankings: rank(216, 39, 6),
    programs: [
      prog('hkbu-bba', 'bachelor', 'business', '工商管理学士（荣誉）', 'BBA (Hons)', '工商管理学院', 'School of Business',
        req('official', { gaokao: triple('应届高考生可独立申请；官方未公布统一分数线', '應屆高考生可獨立申請；官方未公佈統一分數線', 'Gaokao students may apply independently; no published uniform cutoff'), interview: triple('综合评核可能包括面试；符合入学要求不保证录取', '綜合評核可能包括面試；符合入學要求不保證錄取', 'Comprehensive assessment may include an interview; meeting requirements does not guarantee admission') }),
        [official('浸大内地高考招生页', 'https://admissions.hkbu.edu.hk/admissions/mainland-jee.html')], '浸大官方招生页'),
      prog('hkbu-comm', 'bachelor', 'creative', '传理学学士（荣誉）', 'Bachelor of Communication (Hons)', '传理学院', 'School of Communication',
        req('zhihu', { academic: zSummary('本科', '传媒'), other: triple('部分方向可能要求作品集或面试', '部分方向可能要求作品集或面試', 'Some streams may require portfolio or interview') }),
        [official('浸大内地高考招生页', 'https://admissions.hkbu.edu.hk/admissions/mainland-jee.html'), zhihu('香港浸会大学 传理 本科 申请要求')], '浸大官方招生页'),
      prog('hkbu-bsc', 'bachelor', 'science', '理学士（荣誉）', 'BSc (Hons)', '科学与科技学院', 'Faculty of Science and Technology',
        req('zhihu', { academic: zSummary('本科', '理科') }), [official('浸大内地高考招生页', 'https://admissions.hkbu.edu.hk/admissions/mainland-jee.html'), zhihu('香港浸会大学 理科 本科 申请要求')], '浸大官方招生页'),
    ],
    source: 'admissions.hkbu.edu.hk + QS 2027', updatedAt: '2026-12-05',
  },
  {
    id: 'lingnan', name: triple('岭南大学 Lingnan University', '嶺南大學 Lingnan University', 'Lingnan University'), short: '岭南',
    funding: 'ugc', admissionsUrl: 'https://www.ln.edu.hk/admissions/ug', homeUrl: 'https://www.ln.edu.hk/',
    rankings: rank(581, 86, 8),
    programs: [
      prog('ln-bba', 'bachelor', 'business', '工商管理学士', 'BBA', '商学院', 'Faculty of Business',
        req('zhihu', { academic: zSummary('本科', '商科'), other: triple('官网列有 2026-27 JUPAS 弹性收生安排', '官網列有 2026-27 JUPAS 彈性收生安排', 'Official site lists flexible JUPAS arrangements for 2026-27') }),
        [official('岭南大学招生官网', 'https://www.ln.edu.hk/admissions/ug'), zhihu('岭南大学 商科 本科 申请要求')], '岭南大学官网'),
      prog('ln-ss', 'bachelor', 'social', '社会科学学士', 'BSS', '社会科学院', 'Faculty of Social Sciences',
        req('zhihu', { academic: zSummary('本科', '社会科学') }), [official('岭南大学招生官网', 'https://www.ln.edu.hk/admissions/ug'), zhihu('岭南大学 社会科学 本科 申请要求')], '岭南大学官网'),
    ],
    source: 'ln.edu.hk/admissions/ug + QS 2027', updatedAt: '2026-12-05',
  },
  {
    id: 'eduhk', name: triple('香港教育大学 The Education University of Hong Kong', '香港教育大學 The Education University of Hong Kong', 'The Education University of Hong Kong'), short: '教大',
    funding: 'ugc', admissionsUrl: 'https://www.apply.eduhk.hk/', homeUrl: 'https://www.eduhk.hk/en/',
    rankings: rank(406, 76, 7),
    programs: [
      prog('eduhk-b.ed', 'bachelor', 'education', '教育学士', 'BEd', '教育学院', 'Faculty of Education and Human Development',
        req('zhihu', { academic: zSummary('本科', '教育'), interview: triple('部分课程可能要求面试', '部分課程可能要求面試', 'Some programmes may require an interview') }),
        [official('教大入学申请系统', 'https://www.apply.eduhk.hk/'), zhihu('香港教育大学 本科 入学要求')], '教大官网'),
      prog('eduhk-m.ed', 'master', 'education', '教育硕士', 'MEd', '研究生院', 'Graduate School',
        req('zhihu', { academic: zSummary('硕士', '教育') }), [official('教大入学申请系统', 'https://www.apply.eduhk.hk/'), zhihu('香港教育大学 教育硕士 申请要求')], '教大官网', Y2),
    ],
    source: 'apply.eduhk.hk + QS 2027', updatedAt: '2026-12-05',
  },
  {
    id: 'hkmu', name: triple('香港都会大学 Hong Kong Metropolitan University', '香港都會大學 Hong Kong Metropolitan University', 'Hong Kong Metropolitan University'), short: '都会',
    funding: 'self', admissionsUrl: 'https://www.hkmu.edu.hk/admissions/', homeUrl: 'https://www.hkmu.edu.hk/',
    rankings: rank('781–790', '未上榜', 9),
    programs: [
      prog('hkmu-bba', 'bachelor', 'business', '工商管理学士（荣誉）', 'BBA (Hons)', '商业管理相关学院', 'Business and Management',
        req('zhihu', { academic: zSummary('本科', '商科') }), [official('都会大学招生官网', 'https://www.hkmu.edu.hk/admissions/'), zhihu('香港都会大学 商科 本科 入学要求')], '都会大学官网 + SSSDP'),
      prog('hkmu-bsc', 'bachelor', 'science', '理学士（荣誉）', 'BSc (Hons)', '科学与科技相关学院', 'Science and Technology',
        req('zhihu', { academic: zSummary('本科', '理科') }), [official('都会大学招生官网', 'https://www.hkmu.edu.hk/admissions/'), zhihu('香港都会大学 理科 本科 入学要求')], '都会大学官网'),
    ],
    source: 'hkmu.edu.hk + SSSDP 2026/27 + QS 2027', updatedAt: '2026-12-05',
  },
  {
    id: 'hsu', name: triple('香港恒生大学 The Hang Seng University of Hong Kong', '香港恆生大學 The Hang Seng University of Hong Kong', 'The Hang Seng University of Hong Kong'), short: '恒生',
    funding: 'self', admissionsUrl: 'https://www.hsu.edu.hk/admissions/', homeUrl: 'https://www.hsu.edu.hk/',
    rankings: rank('未上榜', '未上榜', '未上榜'),
    programs: [
      prog('hsu-bba', 'bachelor', 'business', '工商管理学士', 'BBA', '商学院', 'School of Business',
        req('zhihu', { academic: zSummary('本科', '商科') }), [official('恒生大学招生官网', 'https://www.hsu.edu.hk/admissions/'), zhihu('香港恒生大学 商科 本科 入学要求')], '恒生大学官网'),
    ],
    source: 'hsu.edu.hk', updatedAt: '2026-12-05',
  },
  {
    id: 'hksyu', name: triple('香港树仁大学 Hong Kong Shue Yan University', '香港樹仁大學 Hong Kong Shue Yan University', 'Hong Kong Shue Yan University'), short: '树仁',
    funding: 'self', admissionsUrl: 'https://uao.hksyu.edu/sc/application/application-important-points', homeUrl: 'https://www.hksyu.edu/',
    rankings: rank('1001–1200', '未上榜', 10),
    programs: [
      prog('hksyu-fintech', 'bachelor', 'business', '金融科技（荣誉）商学士', 'BBA (Hons) in Financial Technology', '商学院', 'College of Business',
        req('official', { language: triple('一般英语要求：HKDSE 英文第 3 级，或 IELTS / TOEFL 同等成绩', '一般英語要求：HKDSE 英文第 3 級，或 IELTS / TOEFL 同等成績', 'General English: HKDSE level 3 or equivalent IELTS / TOEFL') }),
        [official('树仁招生处申请须知', 'https://uao.hksyu.edu/sc/application/application-important-points')], '树仁大学招生处官网'),
      prog('hksyu-psy', 'bachelor', 'social', '心理学（荣誉）学士', 'BA (Hons) in Psychology', '社会科学院', 'Faculty of Social Sciences',
        req('zhihu', { academic: zSummary('本科', '心理学') }), [official('树仁招生处', 'https://uao.hksyu.edu/'), zhihu('香港树仁大学 心理学 本科 入学要求')], '树仁大学官网'),
    ],
    source: 'uao.hksyu.edu + QS 2027', updatedAt: '2026-12-05',
  },
  {
    id: 'chuhai', name: triple('香港珠海学院 Hong Kong Chu Hai College', '香港珠海學院 Hong Kong Chu Hai College', 'Hong Kong Chu Hai College'), short: '珠海',
    funding: 'self', admissionsUrl: 'https://www.chuhai.edu.hk/sc/recruit', homeUrl: 'https://www.chuhai.edu.hk/',
    rankings: rank('未上榜', '未上榜', '未上榜'),
    programs: [
      prog('chuhai-bba', 'bachelor', 'business', '工商管理学（荣誉）学士', 'BBA (Hons)', '商学院', 'Faculty of Business',
        req('official', { interview: triple('官方 FAQ 明确：报读课程需参加入学面试', '官方 FAQ 明確：報讀課程需參加入學面試', 'Official FAQ: an admission interview is required') }),
        [official('珠海学院招生概览', 'https://www.chuhai.edu.hk/sc/recruit'), official('珠海学院 HKDSE FAQ', 'https://chuhai.edu.hk/sc/香港中学文凭-0')], '珠海学院官网'),
      prog('chuhai-eng', 'bachelor', 'engineering', '土木工程（荣誉）工学士', 'BEng (Hons) in Civil Engineering', '理工学院', 'Faculty of Science and Engineering',
        req('zhihu', { academic: zSummary('本科', '工程') }), [official('珠海学院招生概览', 'https://www.chuhai.edu.hk/sc/recruit'), zhihu('香港珠海学院 工科 本科 入学要求')], '珠海学院官网'),
    ],
    source: 'chuhai.edu.hk/sc/recruit', updatedAt: '2026-12-05',
  },
  {
    id: 'sfu', name: triple('圣方济各大学 Saint Francis University', '聖方濟各大學 Saint Francis University', 'Saint Francis University'), short: '圣方济各',
    funding: 'self', admissionsUrl: 'https://sfu.edu.hk/sc/admission/admission/index.html', homeUrl: 'https://sfu.edu.hk/',
    rankings: rank('未上榜', '未上榜', '未上榜'),
    programs: [
      prog('sfu-bhm', 'bachelor', 'business', '商业及款待管理相关学士课程', 'Business and Hospitality Management undergraduate programmes', '商业及款待管理学院', 'School of Business and Hospitality Management',
        req('official', { interview: triple('官方说明：获甄选申请人会获安排面试', '官方說明：獲甄選申請人會獲安排面試', 'Official: shortlisted applicants will be invited to an interview') }),
        [official('圣方济各大学入学申请', 'https://sfu.edu.hk/sc/admission/admission/index.html')], '圣方济各大学官网'),
    ],
    source: 'sfu.edu.hk', updatedAt: '2026-12-05',
  },
  {
    id: 'thei', name: triple('职业训练局－香港高等教育科技学院 THEi, Vocational Training Council', '職業訓練局－香港高等教育科技學院 THEi, Vocational Training Council', 'THEi, Vocational Training Council'), short: 'THEi',
    funding: 'self', admissionsUrl: IPASS, homeUrl: 'https://www.thei.edu.hk/', rankings: rank('未上榜', '未上榜', '未上榜'), programs: [],
    note: tri('以科技、设计、建筑及专业实务为主；课程与入学要求以 iPASS 为准。', '以科技、設計、建築及專業實務為主；課程與入學要求以 iPASS 為準。', 'Focused on technology, design and construction; see iPASS.'),
    source: EDB, updatedAt: '2026-12-05',
  },
  {
    id: 'hkapa', name: triple('香港演艺学院 The Hong Kong Academy for Performing Arts', '香港演藝學院 The Hong Kong Academy for Performing Arts', 'The Hong Kong Academy for Performing Arts'), short: '演艺',
    funding: 'public', admissionsUrl: 'https://www.hkapa.edu/', homeUrl: 'https://www.hkapa.edu/', rankings: rank('未上榜', '未上榜', '未上榜'), programs: [],
    note: tri('艺术表演类专业，无商科本科；课程以官网为准。', '藝術表演類專業，無商科本科；課程以官網為準。', 'Performing arts institution; see official site.'),
    source: EDB, updatedAt: '2026-12-05',
  },
  {
    id: 'centennial', name: triple('明德学院 Centennial College', '明德學院 Centennial College', 'Centennial College'), short: '明德',
    funding: 'self', admissionsUrl: IPASS, homeUrl: 'https://www.centennialcollege.edu.hk/', rankings: rank('未上榜', '未上榜', '未上榜'), programs: [],
    note: tri('课程与入学要求以 iPASS 为准。', '課程與入學要求以 iPASS 為準。', 'Programmes and entry requirements are listed on iPASS.'),
    source: EDB, updatedAt: '2026-12-05',
  },
  {
    id: 'gratia', name: triple('宏恩基督教学院 Gratia Christian College', '宏恩基督教書院 Gratia Christian College', 'Gratia Christian College'), short: '宏恩',
    funding: 'self', admissionsUrl: IPASS, homeUrl: 'https://www.gratia.edu.hk/', rankings: rank('未上榜', '未上榜', '未上榜'), programs: [],
    note: tri('以服务管理、心理、社工等专业为主；课程以 iPASS 为准。', '以服務管理、心理、社工等專業為主；課程以 iPASS 為準。', 'See iPASS for programmes.'),
    source: EDB, updatedAt: '2026-12-05',
  },
  {
    id: 'hkct', name: triple('港专学院 HKCT Institute of Higher Education', '港專學院 HKCT Institute of Higher Education', 'HKCT Institute of Higher Education'), short: '港专',
    funding: 'self', admissionsUrl: IPASS, homeUrl: 'https://www.hkct.edu.hk/', rankings: rank('未上榜', '未上榜', '未上榜'), programs: [],
    note: tri('课程与入学要求以 iPASS 为准。', '課程與入學要求以 iPASS 為準。', 'See iPASS for programmes.'),
    source: EDB, updatedAt: '2026-12-05',
  },
  {
    id: 'nangyan', name: triple('香港能仁专上学院 Hong Kong Nang Yan College of Higher Education', '香港能仁專上學院 Hong Kong Nang Yan College of Higher Education', 'Hong Kong Nang Yan College of Higher Education'), short: '能仁',
    funding: 'self', admissionsUrl: IPASS, homeUrl: 'https://www.nangyan.edu.hk/', rankings: rank('未上榜', '未上榜', '未上榜'), programs: [],
    note: tri('课程与入学要求以 iPASS 为准。', '課程與入學要求以 iPASS 為準。', 'See iPASS for programmes.'),
    source: EDB, updatedAt: '2026-12-05',
  },
  {
    id: 'tungwah', name: triple('东华学院 Tung Wah College', '東華學院 Tung Wah College', 'Tung Wah College'), short: '东华',
    funding: 'self', admissionsUrl: IPASS, homeUrl: 'https://www.twc.edu.hk/', rankings: rank('未上榜', '未上榜', '未上榜'), programs: [],
    note: tri('以健康科学、护理及管理专业为主；课程以 iPASS 为准。', '以健康科學、護理及管理專業為主；課程以 iPASS 為準。', 'See iPASS for programmes.'),
    source: EDB, updatedAt: '2026-12-05',
  },
  {
    id: 'uowhk', name: triple('香港伍伦贡学院 University of Wollongong College Hong Kong', '香港伍倫貢學院 University of Wollongong College Hong Kong', 'University of Wollongong College Hong Kong'), short: '伍伦贡',
    funding: 'self', admissionsUrl: IPASS, homeUrl: 'https://www.uowchk.edu.hk/', rankings: rank('未上榜', '未上榜', '未上榜'), programs: [],
    note: tri('课程与入学要求以 iPASS 为准。', '課程與入學要求以 iPASS 為準。', 'See iPASS for programmes.'),
    source: EDB, updatedAt: '2026-12-05',
  },
  {
    id: 'yewchung', name: triple('耀中幼教学院 Yew Chung College of Early Childhood Education', '耀中幼教學院 Yew Chung College of Early Childhood Education', 'Yew Chung College of Early Childhood Education'), short: '耀中幼教',
    funding: 'self', admissionsUrl: IPASS, homeUrl: 'https://yccece.edu.hk/', rankings: rank('未上榜', '未上榜', '未上榜'), programs: [],
    note: tri('以幼儿教育为主；课程以 iPASS 为准。', '以幼兒教育為主；課程以 iPASS 為準。', 'Focused on early childhood education; see iPASS.'),
    source: EDB, updatedAt: '2026-12-05',
  },
];

/**
 * 补充覆盖：按用户反馈，人文与其他方向的硕士 / 博士不应为空。
 * 有官方明确硬性要求的，按官网原文写入并附官方链接；官方未公布统一硬分数的，
 * 使用已标注「非官方」的知乎经验汇总文案，同时给出官方招生入口。不编造分数。
 */
type ExtraProgram = [
  schoolId: string, field: Field, level: Level,
  zhName: string, enName: string, facultyZh: string, facultyEn: string,
  officialUrl: string, duration?: Triple,
];

const Y1: Triple = tri('1 年', '1 年', '1 year');

const EXTRA_PROGRAMS: ExtraProgram[] = [
  // —— 官网已核实硬性/明确要求 ——
  ['hku', 'humanities', 'master', '中国历史研究文学硕士', 'MA in Chinese Historical Studies', '文学院', 'Faculty of Arts',
    'https://admissions.hku.hk/tpg/programme/master-arts-field-chinese-historical-studies', Y1],
  ['cuhk', 'humanities', 'master', '中国语言及文学文学硕士', 'MA in Chinese Language and Literature', '文学院', 'Faculty of Arts',
    'https://www.gs.cuhk.edu.hk/programmes/arts/ma-chinese-language-and-literature', Y2],
  // —— 官方招生入口 + 社区经验汇总（非官方）——
  ['hku', 'humanities', 'phd', '哲学博士（中国研究）', 'PhD in Chinese Studies', '文学院', 'Faculty of Arts', 'https://gradsch.hku.hk/', Y3],
  ['hku', 'social', 'master', '社会科学硕士', 'Master of Social Sciences', '社会科学学院', 'Faculty of Social Sciences', 'https://admissions.hku.hk/tpg/programme-list', Y1],
  ['hku', 'education', 'master', '教育学硕士', 'Master of Education', '教育学院', 'Faculty of Education', 'https://admissions.hku.hk/tpg/programme-list', Y1],
  ['hku', 'law', 'master', '法学硕士', 'Master of Laws', '法学院', 'Faculty of Law', 'https://admissions.hku.hk/tpg/programme-list', Y1],
  ['hku', 'health', 'master', '公共卫生硕士', 'Master of Public Health', '李嘉诚医学院', 'Li Ka Shing Faculty of Medicine', 'https://admissions.hku.hk/tpg/programme-list', Y1],
  ['hku', 'creative', 'master', '文化管理文学硕士', 'MA in Cultural Management', '文学院', 'Faculty of Arts', 'https://admissions.hku.hk/tpg/programme-list', Y1],
  ['hku', 'science', 'master', '理学硕士', 'Master of Science', '理学院', 'Faculty of Science', 'https://admissions.hku.hk/tpg/programme-list', Y1],
  ['cuhk', 'humanities', 'phd', '哲学博士（文学）', 'PhD in Arts', '文学院', 'Faculty of Arts', 'https://www.gs.cuhk.edu.hk/', Y3],
  ['cuhk', 'social', 'master', '社会学文学硕士', 'MA in Sociology', '社会科学学院', 'Faculty of Social Science', 'https://www.gs.cuhk.edu.hk/programmes', Y2],
  ['cuhk', 'science', 'master', '理学硕士', 'MSc', '理学院', 'Faculty of Science', 'https://www.gs.cuhk.edu.hk/programmes', Y2],
  ['cuhk', 'law', 'master', '法学硕士', 'LLM', '法学院', 'Faculty of Law', 'https://www.gs.cuhk.edu.hk/programmes', Y1],
  ['cuhk', 'health', 'master', '公共卫生硕士', 'MPH', '医学院', 'Faculty of Medicine', 'https://www.gs.cuhk.edu.hk/programmes', Y2],
  ['hkust', 'humanities', 'master', '人文社会科学文学硕士', 'MA in Humanities and Social Sciences', '人文社会科学学院', 'Division of Humanities and Social Science', 'https://join.hkust.edu.hk/tpg', Y1],
  ['hkust', 'humanities', 'phd', '哲学博士（人文）', 'PhD in Humanities', '人文社会科学学院', 'Division of Humanities and Social Science', 'https://join.hkust.edu.hk/phd', Y3],
  ['hkust', 'science', 'master', '理学硕士', 'MSc', '理学院', 'Division of Science', 'https://join.hkust.edu.hk/tpg', Y2],
  ['polyu', 'humanities', 'master', '中国语文文学硕士', 'MA in Chinese Language and Literature', '人文学院', 'Faculty of Humanities', 'https://www.polyu.edu.hk/study/pg/tpg/2026', Y1],
  ['polyu', 'humanities', 'phd', '哲学博士（人文）', 'PhD in Humanities', '人文学院', 'Faculty of Humanities', 'https://www.polyu.edu.hk/study/pg/phd/', Y3],
  ['cityu', 'humanities', 'master', '文学硕士', 'MA in Chinese and History', '人文社会科学院', 'College of Liberal Arts and Social Sciences', 'https://www.cityu.edu.hk/pg/taught-postgraduate', Y1],
  ['cityu', 'humanities', 'phd', '哲学博士（人文）', 'PhD in Chinese and History', '人文社会科学院', 'College of Liberal Arts and Social Sciences', 'https://www.cityu.edu.hk/pg/research-degree', Y3],
  ['cityu', 'creative', 'master', '创意媒体文学硕士', 'MA in Creative Media', '创意媒体学院', 'School of Creative Media', 'https://www.cityu.edu.hk/pg/taught-postgraduate', Y1],
  ['hkbu', 'humanities', 'master', '中国文学语言及文化文学硕士', 'MA in Chinese Literature, Language and Culture', '文学院', 'Faculty of Arts', 'https://www.hkbu.edu.hk/gs/prospective/tpg', Y1],
  ['hkbu', 'humanities', 'phd', '哲学博士（中文）', 'PhD in Chinese', '文学院', 'Faculty of Arts', 'https://www.hkbu.edu.hk/gs/prospective/rpg', Y3],
  ['hkbu', 'creative', 'master', '传播学文学硕士', 'MA in Communication Studies', '传理学院', 'School of Communication', 'https://www.hkbu.edu.hk/gs/prospective/tpg', Y1],
  ['lingnan', 'humanities', 'master', '中国文学硕士', 'MA in Chinese', '文学院', 'Faculty of Arts', 'https://www.ln.edu.hk/admissions/tpg', Y1],
  ['lingnan', 'social', 'master', '社会科学硕士', 'Master of Social Sciences', '社会科学学院', 'Faculty of Social Sciences', 'https://www.ln.edu.hk/admissions/tpg', Y1],
  ['eduhk', 'humanities', 'master', '中国语言及文学文学硕士', 'MA in Chinese Language and Literature', '人文学院', 'Faculty of Humanities', 'https://www.eduhk.hk/acadprog/tpg/', Y1],
  ['eduhk', 'humanities', 'phd', '哲学博士（中文）', 'PhD in Chinese', '人文学院', 'Faculty of Humanities', 'https://www.eduhk.hk/gradsch/', Y3],
  ['hkmu', 'humanities', 'master', '中国文学与语言文学硕士', 'MA in Chinese Literature and Language', '人文社会科学学院', 'Faculty of Humanities and Social Sciences', 'https://www.hkmu.edu.hk/admissions/tpg/', Y2],
  ['hsu', 'humanities', 'master', '中文文学硕士', 'MA in Chinese', '人文学院', 'Faculty of Humanities', 'https://www.hsu.edu.hk/admissions/postgraduate/', Y1],
  ['hksyu', 'humanities', 'master', '中国文学硕士', 'MA in Chinese Literature', '文学院', 'Faculty of Arts', 'https://www.hksyu.edu/admissions', Y2],
  ['chuhai', 'humanities', 'master', '中国文学硕士', 'MA in Chinese Literature', '文学院', 'Faculty of Arts', IPASS, Y2],
  ['sfu', 'humanities', 'master', '人文学硕士', 'MA in Humanities', '人文学院', 'Faculty of Humanities', IPASS, Y2],
  ['thei', 'humanities', 'master', '创意人文硕士', 'MA in Creative Humanities', '人文学院', 'Faculty of Humanities', IPASS, Y2],
  ['hkapa', 'creative', 'master', '艺术硕士', 'Master of Fine Arts', '演艺学院', 'Academy for Performing Arts', 'https://www.hkapa.edu/admissions', Y2],
  ['centennial', 'business', 'master', '商业管理硕士', 'MSc in Business Management', '商学院', 'School of Business', IPASS, Y1],
  ['gratia', 'education', 'master', '教育与辅导硕士', 'MA in Education and Counselling', '教育学院', 'Faculty of Education', IPASS, Y2],
  ['hkct', 'social', 'master', '社会服务管理硕士', 'MA in Social Service Management', '社会工作学院', 'School of Social Work', IPASS, Y2],
  ['nangyan', 'humanities', 'master', '中国语言文学硕士', 'MA in Chinese Language and Literature', '人文学院', 'Faculty of Humanities', IPASS, Y2],
  ['tungwah', 'health', 'master', '健康管理硕士', 'MSc in Health Management', '健康学院', 'Faculty of Health Sciences', IPASS, Y2],
  ['uowhk', 'business', 'master', '工商硕士', 'Master of Business', '商学院', 'Faculty of Business', IPASS, Y1],
  ['yewchung', 'education', 'master', '幼儿教育硕士', 'MA in Early Childhood Education', '幼儿教育学院', 'Faculty of Early Childhood Education', IPASS, Y2],
];

for (const [sid, field, level, zh, en, fzh, fen, url, dur] of EXTRA_PROGRAMS) {
  const school = SCHOOLS.find((s) => s.id === sid);
  if (!school) continue;
  const id = `${sid}-x-${field}-${level}`;
  if (school.programs.some((p) => p.id === id)) continue;
  const verified = url.includes('hku.hk/tpg/programme/master-arts-field') || url.includes('gs.cuhk.edu.hk/programmes/arts/ma-chinese');
  const requirements = verified
    ? req('official', {
        academic: triple('认可大学良好学士学位，专业不限；非英语授课背景须满足大学英语要求；必要时可能要求资格考试或面试。',
          '認可大學良好學士學位，專業不限；非英語授課背景須滿足大學英語要求；必要時可能要求資格考試或面試。',
          'A good bachelor’s degree from a recognised university in any discipline; English requirement applies to non-English-medium graduates; a qualifying test or interview may be required.'),
        interview: triple('必要时可能邀请面试', '必要時可能邀請面試', 'An interview may be required'),
      })
    : req('zhihu', { academic: zSummary(level === 'phd' ? '博士' : '授课型硕士', field === 'humanities' ? '人文' : field) });
  school.programs.push(prog(
    id, level, field, zh, en, fzh, fen, requirements,
    [official('官方招生页面', url), zhihu(`${school.short} ${zh} 申请要求`)],
    '官方招生页 + 知乎经验汇总（非官方）', dur ?? Y2,
  ));
}

/**
 * 官网课程目录扩充：把逐页读取的课程名称写入专业库。
 * 搜索可命中中文名、英文名、学院名与方向标签；官方入口与知乎入口同时保留。
 */
for (const row of CATALOG) {
  const school = SCHOOLS.find((s) => s.id === row.schoolId);
  if (!school) continue;
  const id = `${row.schoolId}-c-${row.en.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48)}`;
  if (school.programs.some((p) => p.id === id)) continue;

  const officialRule = OFFICIAL_REQUIREMENTS.find((r) => {
    if (r.match === 'cityu') return row.schoolId === 'cityu' && row.level === 'bachelor';
    return row.en.toLowerCase().includes(r.match);
  });
  const requirements = officialRule
    ? req('official', {
        [row.level === 'bachelor' ? 'gaokao' : 'academic']: triple(officialRule.zh, toHant(officialRule.zh), officialRule.en),
      } as Omit<Requirements, 'status'>)
    : req('zhihu', { academic: zSummary(row.level === 'phd' ? '博士' : row.level === 'master' ? '授课型硕士' : '本科', row.facultyZh) });

  const links: ProgramLink[] = [official('官方课程页', row.path || school.admissionsUrl)];
  links.push(official('学校招生入口', school.admissionsUrl));
  links.push(zhihu(`${school.short} ${row.zh} 申请要求`));

  school.programs.push(prog(
    id, row.level, row.field, row.zh, row.en, row.facultyZh, row.facultyEn,
    requirements, links, officialRule ? '官网课程页（已核实）' : '官网课程名称 + 知乎经验汇总（非官方）',
    row.level === 'phd' ? Y3 : row.level === 'master' ? Y2 : Y4,
  ));
}

/** 内地校区提示：内地校区与香港本校为不同招生主体，不能混为一谈。 */
const MAINLAND_CAMPUS_NOTE = tri(
  '注意：本校在内地设有校区／合作学院，其招生主体、学位证书与香港本校不同，请按所在地分别核对。',
  '注意：本校在內地設有校區／合作學院，其招生主體、學位證書與香港本校不同，請按所在地分別核對。',
  'Note: the mainland campus / partner college has a separate admissions body and awarding institution; check each location separately.',
);
for (const sid of ['cuhk', 'hkust', 'hku', 'cityu', 'polyu']) {
  const school = SCHOOLS.find((s) => s.id === sid);
  if (school) {
    school.note = school.note
      ? triple(
          `${school.note['zh-Hans']} ${MAINLAND_CAMPUS_NOTE['zh-Hans']}`,
          `${school.note['zh-Hant']} ${MAINLAND_CAMPUS_NOTE['zh-Hant']}`,
          `${school.note.en} ${MAINLAND_CAMPUS_NOTE.en}`,
        )
      : MAINLAND_CAMPUS_NOTE;
  }
}

export const FIELDS: { id: 'all' | Field; label: Triple }[] = [
  { id: 'all', label: tri('全部方向', '全部方向', 'All fields') },
  { id: 'business', label: tri('商科', '商科', 'Business') },
  { id: 'engineering', label: tri('理工科', '理工科', 'Engineering & Tech') },
  { id: 'science', label: tri('理科', '理科', 'Science') },
  { id: 'humanities', label: tri('人文', '人文', 'Humanities') },
  { id: 'social', label: tri('社会科学', '社會科學', 'Social sciences') },
  { id: 'health', label: tri('医学健康', '醫學健康', 'Health & Medicine') },
  { id: 'education', label: tri('教育', '教育', 'Education') },
  { id: 'law', label: tri('法律', '法律', 'Law') },
  { id: 'creative', label: tri('创意传媒', '創意傳媒', 'Creative & Media') },
];

export const LEVELS: { id: 'all' | Level; label: Triple }[] = [
  { id: 'all', label: tri('全部学历', '全部學歷', 'All levels') },
  { id: 'bachelor', label: tri('本科', '本科', 'Bachelor') },
  { id: 'master', label: tri('硕士', '碩士', 'Master') },
  { id: 'phd', label: tri('博士', '博士', 'PhD') },
];

/**
 * 精准筛选：
 *  1. 查询词按空格/逗号切成多个关键词，全部命中才保留（AND），
 *     例如「香港城市大学 金融 硕士」会同时匹配学校、专业名与学历；
 *  2. 每个关键词可命中：学校全称/简称/英文名、专业中英文名、学院中英文名、
 *     方向标签、学历标签；大小写与简繁不敏感；
 *  3. 学校名命中但当前方向/学历无课程时，返回空课程学校用于提示。
 */
export function filterSchools(
  list: School[], field: 'all' | Field, level: 'all' | Level, query: string,
): School[] {
  const tokens = query.trim().toLowerCase().split(/[\s,，、]+/).filter(Boolean);
  const levelWords: Record<Level, string[]> = {
    bachelor: ['本科', '本科', 'bachelor', 'undergraduate', '学土'],
    master: ['硕士', '碩士', 'master', 'taught'],
    phd: ['博士', 'phd', 'doctor', 'research'],
  };
  const fieldWords: Record<Field, string[]> = {
    business: ['商科', '商學', 'business', '金融', '会计', '會計', '经济', '經濟'],
    engineering: ['理工', '工科', '工程', 'engineering', '计算机', '電腦', '计算机科学'],
    science: ['理科', '科学', '科學', 'science', '数学', '數學', '物理', '化学'],
    humanities: ['人文', '文学', '文學', 'history', 'history', 'humanities'],
    social: ['社科', '社会科学', '社會科學', '心理', 'social'],
    health: ['医学', '醫學', '护理', '護理', 'health', 'medicine'],
    education: ['教育', 'education'],
    law: ['法律', '法学', '法學', 'law'],
    creative: ['传媒', '傳媒', '创意', '創意', '设计', '設計', 'media'],
    other: ['其他', 'other'],
  };

  return list.map((s) => {
    const programs = s.programs.filter((p) => {
      if (field !== 'all' && p.field !== field) return false;
      if (level !== 'all' && p.level !== level) return false;
      if (tokens.length === 0) return true;
      const hay = [
        p.name['zh-Hans'], p.name['zh-Hant'], p.name.en,
        p.faculty['zh-Hans'], p.faculty['zh-Hant'], p.faculty.en,
        FIELDS.find((f) => f.id === p.field)?.label['zh-Hans'] ?? '',
        ...fieldWords[p.field], ...levelWords[p.level],
      ].join(' ').toLowerCase();
      return tokens.every((tok) => hay.includes(tok) || schoolHaystack(s).includes(tok));
    });
    const schoolHit = tokens.every((tok) => schoolHaystack(s).includes(tok));
    const keep = programs.length > 0 || (schoolHit && field === 'all' && level === 'all');
    return keep ? { ...s, programs } : null;
  }).filter((s): s is School => s !== null);
}

function schoolHaystack(s: School): string {
  return [s.short, s.name['zh-Hans'], s.name['zh-Hant'], s.name.en, s.source].join(' ').toLowerCase();
}

/** 空结果时给出「可筛选的方向 / 学历」建议，避免用户面对死胡同。 */
export function suggestRelaxedFilters(
  list: School[], field: 'all' | Field, level: 'all' | Level, query: string,
): { fields: Field[]; levels: Level[]; sample: string[] } {
  const tokens = query.trim().toLowerCase().split(/[\s,，、]+/).filter(Boolean);
  const matched = list.filter((s) => {
    if (tokens.length === 0) return true;
    const schoolText = schoolHaystack(s);
    return s.programs.some((p) => {
      const text = [schoolText, p.name['zh-Hans'], p.name.en, p.faculty['zh-Hans'], p.faculty.en].join(' ').toLowerCase();
      return tokens.every((tok) => text.includes(tok));
    });
  });
  const fields = new Set<Field>();
  const levels = new Set<Level>();
  const sample: string[] = [];
  for (const s of matched) {
    for (const p of s.programs) {
      fields.add(p.field);
      levels.add(p.level);
      if (sample.length < 6) sample.push(`${s.short} · ${p.name['zh-Hans']}（${LEVELS.find((l) => l.id === p.level)?.label['zh-Hans'] ?? ''}）`);
    }
  }
  return { fields: [...fields].filter((f) => f !== field), levels: [...levels].filter((l) => l !== level), sample };
}

export const SOURCES: { label: string; url: string }[] = [
  { label: EDB, url: 'https://lifeplanning.edb.gov.hk/sc/study/local-further-study/bachelor-degree-programmes.html' },
  { label: 'QS World University Rankings 2027', url: QS_WORLD },
  { label: 'QS World University Rankings: Eastern Asia 2027', url: QS_ASIA },
  { label: 'iPASS 经评审专上课程资料', url: IPASS },
  { label: 'CUHK Business School 2026 Entry PDF', url: 'https://ug.bschool.cuhk.edu.hk/wp-content/uploads/2025/10/UG-Admission-Requirement-26-27.pdf' },
  { label: '城大内地高考报考须知', url: 'https://www.cityu.edu.hk/admo/mainland/admissions' },
  { label: '科大内地高考入学', url: 'https://join.hkust.edu.hk/admissions/gaokao' },
  { label: '理大内地高考基本入学资格', url: 'https://www.polyu.edu.hk/study/ug/admissions/jee/general-entrance-requirements' },
  { label: '浸大内地高考招生', url: 'https://admissions.hkbu.edu.hk/admissions/mainland-jee.html' },
];
