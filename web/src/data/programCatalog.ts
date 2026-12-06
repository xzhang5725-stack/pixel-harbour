/**
 * 院校专业扩充目录（官网课程列表核实，2026-12-05）。
 *
 * 数据来源：
 *  - 香港大学：admissions.hku.hk/programmes/undergraduate-programmes（逐页读取，共 167 项，精选本目录覆盖）
 *  - 香港中文大学：admission.cuhk.edu.hk/programmes/list（按学院读取）
 *  - 香港城市大学：cityu.edu.hk/admo/programmes?kind=sequence（逐页读取，中英名称）
 *  - 香港科技大学：join.hkust.edu.hk/admissions/gaokao（录取规则）+ 各学院课程页
 *  - 理工大学 / 浸会大学 / 教育大学 / 都会大学等：各校官方招生与研究生院页面
 *
 * 规则：只写官网明确列出的专业名称；官网未公布硬性分数的一律标注为社区汇总，
 * 并提供官方入口。不编造分数线，不把内地校区与香港本校混为一谈。
 */
import { tri, type Triple } from '../lib/i18n';
import type { Field, Level } from './programs';

export interface CatalogRow {
  schoolId: string;
  field: Field;
  level: Level;
  zh: string;
  en: string;
  facultyZh: string;
  facultyEn: string;
  /** 官网课程路径；留空则使用学校招生入口 */
  path?: string;
}

type RawRow = [string, string, string, string, string, string, string, string?];

const ROWS: RawRow[] = [
  // ================= 香港大学（官网逐页读取） =================
  ['hku','business','bachelor','工商管理学士（金融）','BBA (Major in Finance)','港大商学院','HKU Business School','bachelor-of-business-administration-major-in-finance'],
  ['hku','business','bachelor','工商管理学士（人力资源管理）','BBA (Major in Human Resource Management)','港大商学院','HKU Business School','bachelor-of-business-administration-major-in-human-resource-management'],
  ['hku','business','bachelor','工商管理学士（信息系统与分析）','BBA (Major in Information Systems and Analytics)','港大商学院','HKU Business School','bachelor-of-business-administration-major-in-information-systems-and-analytics'],
  ['hku','business','bachelor','工商管理学士（市场营销）','BBA (Major in Marketing)','港大商学院','HKU Business School','bachelor-of-business-administration-major-in-marketing'],
  ['hku','business','bachelor','工商管理学士（创业、设计与创新）','BBA (Major in Entrepreneurship, Design and Innovation)','港大商学院','HKU Business School','bachelor-of-business-administration-major-in-entrepreneurship-design-and-innovation'],
  ['hku','business','bachelor','经济学士','Bachelor of Economics (Major in Economics)','港大商学院','HKU Business School','bachelor-of-economics-bachelor-of-economics-and-finance-major-in-economics'],
  ['hku','business','bachelor','经济及金融学士','Bachelor of Economics and Finance','港大商学院','HKU Business School','bachelor-of-economics-bachelor-of-economics-and-finance-major-in-economics-and-finance'],
  ['hku','business','bachelor','会计及金融工商管理学士','BBA in Accounting and Finance','港大商学院','HKU Business School','bachelor-of-business-administration-in-accounting-and-finance'],
  ['hku','business','bachelor','会计数据分析工商管理学士','BBA in Accounting Data Analytics','港大商学院','HKU Business School','bachelor-of-business-administration-in-accounting-and-finance'],
  ['hku','business','bachelor','商业分析工商管理学士','BBA (Business Analytics)','港大商学院','HKU Business School','bachelor-of-business-administration-business-analytics'],
  ['hku','business','bachelor','金融资产管理及私人银行学士','Bachelor of Finance in Asset Management and Private Banking','港大商学院','HKU Business School','bachelor-of-finance-in-asset-management-and-private-banking'],
  ['hku','business','bachelor','量化金融理学士','BSc in Quantitative Finance','港大商学院','HKU Business School','bachelor-of-science-in-quantitative-finance'],
  ['hku','business','bachelor','市场分析与技术理学士','BSc in Marketing Analytics and Technology','港大商学院','HKU Business School','bachelor-of-science-in-marketing-analytics-and-technology'],
  ['hku','business','bachelor','国际商务与环球管理工商管理学士','BBA in International Business and Global Management','港大商学院','HKU Business School','bachelor-of-business-administration-in-international-business-and-global-management'],
  ['hku','engineering','bachelor','工学学士（计算机工程）','BEng in Computer Engineering','工程学院','Faculty of Engineering','bachelor-of-engineering-in-computer-engineering-electrical-engineering-electronic-engineering'],
  ['hku','engineering','bachelor','工学学士（电机工程）','BEng in Electrical Engineering','工程学院','Faculty of Engineering','bachelor-of-engineering-in-computer-engineering-electrical-engineering-electronic-engineering'],
  ['hku','engineering','bachelor','工学学士（电子工程）','BEng in Electronic Engineering','工程学院','Faculty of Engineering','bachelor-of-engineering-in-computer-engineering-electrical-engineering-electronic-engineering'],
  ['hku','engineering','bachelor','工学学士（数据及系统工程）','BEng in Data and Systems Engineering','工程学院','Faculty of Engineering','bachelor-of-engineering-in-data-and-systems-engineering'],
  ['hku','engineering','bachelor','工学学士（机械工程）','BEng in Mechanical Engineering','工程学院','Faculty of Engineering','bachelor-of-engineering-in-mechanical-engineering'],
  ['hku','engineering','bachelor','工学学士（土木工程）','BEng in Civil Engineering','工程学院','Faculty of Engineering','bachelor-of-engineering-in-civil-engineering'],
  ['hku','engineering','bachelor','工学学士（机器人工程）','BEng in Robotics Engineering','工程学院','Faculty of Engineering','bachelor-of-engineering-in-robotics-engineering'],
  ['hku','engineering','bachelor','工学学士（工程人工智能，本硕连读）','BEng and MSc in Engineering in Artificial Intelligence in Engineering','工程学院','Faculty of Engineering','bachelor-of-engineering-and-master-of-science-in-engineering-in-artificial-intelligence-in-engineering'],
  ['hku','engineering','bachelor','生物医学工程工学学士','BEng in Biomedical Engineering','工程学院','Faculty of Engineering','bachelor-of-engineering-in-biomedical-engineering'],
  ['hku','engineering','bachelor','全球工程与商业课程（金融）','Global Engineering and Business Programme (Major in Finance)','工程学院 / 商学院','Faculty of Engineering / Business School'],
  ['hku','engineering','bachelor','全球工程与商业课程（计算机工程）','Global Engineering and Business Programme (Major in Computer Engineering)','工程学院 / 商学院','Faculty of Engineering / Business School'],
  ['hku','science','bachelor','理学士（计算机与数据科学）','Computing and Data Science','计算与数据科学学院','School of Computing and Data Science','computing-and-data-science'],
  ['hku','science','bachelor','应用人工智能文学士','BA and Sciences in Applied Artificial Intelligence','计算与数据科学学院','School of Computing and Data Science','bachelor-of-arts-and-sciences-in-applied-artificial-intelligence'],
  ['hku','science','bachelor','金融科技文学士','BA and Sciences in Financial Technology','计算与数据科学学院','School of Computing and Data Science','bachelor-of-arts-and-sciences-in-financial-technology'],
  ['hku','science','bachelor','精算学理学士','BSc in Actuarial Science','计算与数据科学学院','School of Computing and Data Science','bachelor-of-science-in-actuarial-science'],
  ['hku','science','bachelor','理学士（数学）','BSc (Major in Mathematics)','理学院','Faculty of Science','bachelor-of-science-major-in-mathematics'],
  ['hku','science','bachelor','理学士（物理）','BSc (Major in Physics)','理学院','Faculty of Science','bachelor-of-science-major-in-physics'],
  ['hku','science','bachelor','理学士（化学）','BSc (Major in Chemistry)','理学院','Faculty of Science','bachelor-of-science-major-in-chemistry'],
  ['hku','science','bachelor','理学士（生物科学）','BSc (Major in Biological Sciences)','理学院','Faculty of Science','bachelor-of-science-major-in-biological-sciences'],
  ['hku','science','bachelor','理学士（环境科学）','BSc (Major in Environmental Science)','理学院','Faculty of Science','bachelor-of-science-major-in-environmental-science'],
  ['hku','humanities','bachelor','文学士（中国语言及文学）','BA (Major in Chinese Language and Literature)','文学院','Faculty of Arts','bachelor-of-arts'],
  ['hku','humanities','bachelor','文学士（历史）','BA (Major in History)','文学院','Faculty of Arts','bachelor-of-arts'],
  ['hku','humanities','bachelor','文学士（哲学）','BA (Major in Philosophy)','文学院','Faculty of Arts','bachelor-of-arts'],
  ['hku','humanities','bachelor','文学士（翻译）','BA (Major in Translation)','文学院','Faculty of Arts','bachelor-of-arts'],
  ['hku','humanities','bachelor','文学士（英语研究）','BA (Major in English Studies)','文学院','Faculty of Arts','bachelor-of-arts'],
  ['hku','social','bachelor','心理学学士','Bachelor of Psychology','社会科学学院','Faculty of Social Sciences','bachelor-of-psychology'],
  ['hku','social','bachelor','社会科学学士（心理学）','BSS (Major in Psychology)','社会科学学院','Faculty of Social Sciences','bachelor-of-social-sciences-major-in-psychology'],
  ['hku','social','bachelor','社会科学学士（政治与公共行政）','BSS (Major in Politics and Public Administration)','社会科学学院','Faculty of Social Sciences','bachelor-of-social-sciences-major-in-politics-and-public-administration'],
  ['hku','social','bachelor','社会科学学士（社会学）','BSS (Major in Sociology)','社会科学学院','Faculty of Social Sciences','bachelor-of-social-sciences-major-in-sociology'],
  ['hku','social','bachelor','社会科学学士（犯罪学）','BSS (Major in Criminology)','社会科学学院','Faculty of Social Sciences','bachelor-of-social-sciences-major-in-criminology'],
  ['hku','social','bachelor','社会工作学士','Bachelor of Social Work','社会科学学院','Faculty of Social Sciences','bachelor-of-social-work'],
  ['hku','law','bachelor','法学士','Bachelor of Laws','法学院','Faculty of Law','bachelor-of-laws'],
  ['hku','health','bachelor','内外全科医学士','MBBS','李嘉诚医学院','Li Ka Shing Faculty of Medicine'],
  ['hku','health','bachelor','护理学学士','Bachelor of Nursing','李嘉诚医学院','Li Ka Shing Faculty of Medicine'],
  ['hku','health','bachelor','药剂学学士','Bachelor of Pharmacy','李嘉诚医学院','Li Ka Shing Faculty of Medicine'],
  ['hku','education','bachelor','教育学士','Bachelor of Education','教育学院','Faculty of Education'],
  ['hku','creative','bachelor','全球创意产业文学士','BA in Global Creative Industries','社会科学学院','Faculty of Social Sciences','bachelor-of-arts-in-global-creative-industries'],
  ['hku','business','master','金融学理学硕士','MSc in Finance','港大商学院','HKU Business School'],
  ['hku','business','master','商业分析理学硕士','MSc in Business Analytics','港大商学院','HKU Business School'],
  ['hku','business','master','会计学硕士','Master of Accounting','港大商学院','HKU Business School'],
  ['hku','business','master','市场营销理学硕士','MSc in Marketing','港大商学院','HKU Business School'],
  ['hku','business','master','经济学硕士','Master of Economics','港大商学院','HKU Business School'],
  ['hku','business','master','金融科技理学硕士','MSc in Financial Technology','港大商学院','HKU Business School'],
  ['hku','business','master','工商管理硕士','MBA','港大商学院','HKU Business School'],
  ['hku','engineering','master','计算机科学理学硕士','MSc in Computer Science','计算与数据科学学院','School of Computing and Data Science'],
  ['hku','engineering','master','数据科学理学硕士','MSc in Data Science','计算与数据科学学院','School of Computing and Data Science'],
  ['hku','engineering','master','人工智能理学硕士','MSc in Artificial Intelligence','计算与数据科学学院','School of Computing and Data Science'],
  ['hku','engineering','master','土木工程理学硕士','MSc in Civil Engineering','工程学院','Faculty of Engineering'],
  ['hku','engineering','master','机械工程理学硕士','MSc in Mechanical Engineering','工程学院','Faculty of Engineering'],
  ['hku','engineering','master','电气电子工程理学硕士','MSc in Electrical and Electronic Engineering','工程学院','Faculty of Engineering'],
  ['hku','science','master','应用地球科学理学硕士','MSc in Applied Geoscience','理学院','Faculty of Science'],
  ['hku','health','master','护理学硕士','Master of Nursing','李嘉诚医学院','Li Ka Shing Faculty of Medicine'],
  ['hku','law','master','法律博士','Juris Doctor','法学院','Faculty of Law'],
  ['hku','engineering','phd','哲学博士（工程）','PhD in Engineering','工程学院','Faculty of Engineering'],
  ['hku','business','phd','哲学博士（商科）','PhD in Business','港大商学院','HKU Business School'],
  ['hku','engineering','phd','哲学博士（计算机科学）','PhD in Computer Science','计算与数据科学学院','School of Computing and Data Science'],

  // ================= 香港中文大学（官网 programmes/list 读取） =================
  ['cuhk','humanities','bachelor','人类学','Anthropology','文学院','Faculty of Arts','anthn'],
  ['cuhk','humanities','bachelor','中国语言及文学','Chinese Language and Literature','文学院','Faculty of Arts','chlln'],
  ['cuhk','humanities','bachelor','英语','English','文学院','Faculty of Arts','engen'],
  ['cuhk','humanities','bachelor','历史','History','文学院','Faculty of Arts','histn'],
  ['cuhk','humanities','bachelor','哲学','Philosophy','文学院','Faculty of Arts','philn'],
  ['cuhk','humanities','bachelor','翻译','Translation','文学院','Faculty of Arts','trann'],
  ['cuhk','humanities','bachelor','音乐','Music','文学院','Faculty of Arts','muscn'],
  ['cuhk','humanities','bachelor','日本研究','Japanese Studies','文学院','Faculty of Arts','jaspn'],
  ['cuhk','business','bachelor','环球商业研究','Global Business Studies','工商管理学院','Faculty of Business Administration','ibbac-gbs'],
  ['cuhk','business','bachelor','环球经济与金融','Global Economics and Finance','工商管理学院','Faculty of Business Administration','glefn'],
  ['cuhk','business','bachelor','专业会计学','Professional Accountancy','工商管理学院','Faculty of Business Administration','paccn'],
  ['cuhk','business','bachelor','定量金融','Quantitative Finance','工商管理学院','Faculty of Business Administration','qfinn'],
  ['cuhk','business','bachelor','保险、金融与精算分析','Insurance, Financial and Actuarial Analysis','工商管理学院','Faculty of Business Administration','ifaab'],
  ['cuhk','business','bachelor','酒店与房地产','Hospitality and Real Estate','工商管理学院','Faculty of Business Administration','htmgb'],
  ['cuhk','business','bachelor','跨学科数据分析及 X 双主修','Interdisciplinary Data Analytics & X Double Major','工商管理学院','Faculty of Business Administration','indan'],
  ['cuhk','engineering','bachelor','人工智能：系统与技术','Artificial Intelligence: Systems and Technologies','工程学院','Faculty of Engineering','aistn'],
  ['cuhk','engineering','bachelor','计算机科学','Computer Science','工程学院','Faculty of Engineering','cscin'],
  ['cuhk','engineering','bachelor','计算机工程','Computer Engineering','工程学院','Faculty of Engineering','cengn'],
  ['cuhk','engineering','bachelor','信息工程','Information Engineering','工程学院','Faculty of Engineering','iergn'],
  ['cuhk','engineering','bachelor','电子工程','Electronic Engineering','工程学院','Faculty of Engineering','elegn'],
  ['cuhk','engineering','bachelor','机械与自动化工程','Mechanical and Automation Engineering','工程学院','Faculty of Engineering','maegn'],
  ['cuhk','engineering','bachelor','生物医学工程','Biomedical Engineering','工程学院','Faculty of Engineering','bmegn'],
  ['cuhk','engineering','bachelor','金融科技','Financial Technology','工程学院','Faculty of Engineering','ftecn'],
  ['cuhk','engineering','bachelor','机器人学','Robotics','工程学院','Faculty of Engineering','rosen'],
  ['cuhk','engineering','bachelor','系统工程与工程管理学','Systems Engineering and Engineering Management','工程学院','Faculty of Engineering','seemn'],
  ['cuhk','engineering','bachelor','材料科学与工程','Materials Science and Engineering','工程学院','Faculty of Engineering','masen'],
  ['cuhk','science','bachelor','数学','Mathematics','理学院','Faculty of Science','mathn'],
  ['cuhk','science','bachelor','物理','Physics','理学院','Faculty of Science','physn'],
  ['cuhk','science','bachelor','化学','Chemistry','理学院','Faculty of Science','chemn'],
  ['cuhk','science','bachelor','地球与环境科学','Earth and Environmental Sciences','理学院','Faculty of Science','eescn'],
  ['cuhk','science','bachelor','风险管理科学','Risk Management Science','理学院','Faculty of Science','rmscn'],
  ['cuhk','health','bachelor','护理学','Nursing','医学院','Faculty of Medicine','nursn'],
  ['cuhk','health','bachelor','药剂学','Pharmacy','医学院','Faculty of Medicine','pharn'],
  ['cuhk','health','bachelor','中医学','Chinese Medicine','医学院','Faculty of Medicine','bcmen'],
  ['cuhk','health','bachelor','生物医学科学','Biomedical Sciences','医学院','Faculty of Medicine','bmscn'],
  ['cuhk','health','bachelor','公共卫生','Public Health','医学院','Faculty of Medicine','phpcn'],
  ['cuhk','social','bachelor','心理学','Psychology','社会科学院','Faculty of Social Science','psycn'],
  ['cuhk','social','bachelor','经济学','Economics','社会科学院','Faculty of Social Science','econn'],
  ['cuhk','social','bachelor','社会学','Sociology','社会科学院','Faculty of Social Science','socin'],
  ['cuhk','social','bachelor','社会工作','Social Work','社会科学院','Faculty of Social Science','sowkn'],
  ['cuhk','social','bachelor','新闻与传播','Journalism and Communication','社会科学院','Faculty of Social Science','commn'],
  ['cuhk','social','bachelor','地理与资源管理学','Geography and Resource Management','社会科学院','Faculty of Social Science','grmdn'],
  ['cuhk','social','bachelor','政府与公共行政','Government and Public Administration','社会科学院','Faculty of Social Science','gpadn'],
  ['cuhk','creative','bachelor','环球传播','Global Communication','社会科学院','Faculty of Social Science','gcomn'],
  ['cuhk','law','bachelor','法学士','Bachelor of Laws','法学院','Faculty of Law','lawsn'],
  ['cuhk','education','bachelor','幼儿教育','Early Childhood Education','教育学院','Faculty of Education','becen'],
  ['cuhk','education','bachelor','数学与数学教育','Mathematics and Mathematics Education','教育学院','Faculty of Education','bmedn'],
  ['cuhk','business','master','金融学理学硕士','MSc in Finance','工商管理学院','Faculty of Business Administration'],
  ['cuhk','business','master','会计学理学硕士','MSc in Accountancy','工商管理学院','Faculty of Business Administration'],
  ['cuhk','business','master','市场营销理学硕士','MSc in Marketing','工商管理学院','Faculty of Business Administration'],
  ['cuhk','business','master','商业分析理学硕士','MSc in Business Analytics','工商管理学院','Faculty of Business Administration'],
  ['cuhk','engineering','master','计算机科学理学硕士','MSc in Computer Science','工程学院','Faculty of Engineering'],
  ['cuhk','engineering','master','数据科学理学硕士','MSc in Data Science','工程学院','Faculty of Engineering'],
  ['cuhk','social','master','新闻学文学硕士','MA in Journalism','社会科学院','Faculty of Social Science'],
  ['cuhk','education','master','教育硕士','MEd','教育学院','Faculty of Education'],

  // ================= 香港城市大学（官网 programmes?kind=sequence 逐页读取） =================
  ['cityu','business','bachelor','理学士（计算金融及金融科技）','BSc Computational Finance and Financial Technology','商学院','College of Business','bsc-computational-finance-and-financial-technology'],
  ['cityu','business','bachelor','工商管理学士（环球商业）','BBA Global Business','商学院','College of Business','bba-global-business'],
  ['cityu','business','bachelor','工商管理学士（会计）','BBA Accountancy','商学院','College of Business','bba-accountancy'],
  ['cityu','business','bachelor','工商管理学士（管理学）','BBA Management','商学院','College of Business','bba-management'],
  ['cityu','business','bachelor','工商管理学士（市场学）','BBA Marketing','商学院','College of Business','bba-marketing'],
  ['cityu','business','bachelor','经济及金融（商业经济 / 金融）','Economics and Finance','商学院','College of Business','economics-and-finance-majors-bba-business-economics-bba-finance'],
  ['cityu','business','bachelor','工商管理学士（商业经济）','BBA Business Economics','商学院','College of Business','bba-business-economics'],
  ['cityu','business','bachelor','工商管理学士（金融）','BBA Finance','商学院','College of Business','bba-finance'],
  ['cityu','business','bachelor','智能信息系统学','Intelligent Information Systems','商学院','College of Business','department-information-systems-options-bba-global-business-systems-management-bba'],
  ['cityu','business','bachelor','工商管理学士（商业人工智能）','BBA Artificial Intelligence in Business','商学院','College of Business','bba-information-management'],
  ['cityu','business','bachelor','工商管理学士（商业决策分析）','BBA Business Decision Analytics','商学院','College of Business','bba-business-decision-analytics'],
  ['cityu','business','bachelor','工商管理学士（环球营运管理）','BBA Global Operations Management','商学院','College of Business','bba-global-operations-management'],
  ['cityu','engineering','bachelor','工学士（生物医学工程）','BEng Biomedical Engineering','生物医学院','College of Biomedicine','beng-biomedical-engineering'],
  ['cityu','engineering','bachelor','理学士（计算机科学）','BSc Computer Science','计算学院','College of Computing','bsc-computer-science'],
  ['cityu','engineering','bachelor','理学士（网络安全）','BSc Cybersecurity','计算学院','College of Computing','bsc-cybersecurity'],
  ['cityu','engineering','bachelor','理学士（数据科学）','BSc Data Science','计算学院','College of Computing','bsc-data-science'],
  ['cityu','engineering','bachelor','理学士（数据与系统工程）','BSc Data and Systems Engineering','计算学院','College of Computing','bsc-data-and-systems-engineering'],
  ['cityu','engineering','bachelor','人工智能 · 计算 · 突破课程','AI, Computing and Transformation','计算学院','College of Computing','ACT'],
  ['cityu','engineering','bachelor','理学士（计算金融及金融科技）与计算机科学双学位','BSc Computer Science and BSc Computational Finance and Financial Technology','商学院 / 计算学院','College of Business / Computing','bachelor-science-computer-science-and-bachelor-science-computational-finance-and'],
  ['cityu','science','bachelor','理学士（生物科学）','BSc Biological Sciences','生物医学院','College of Biomedicine','bsc-biological-sciences'],
  ['cityu','science','bachelor','理学士（生物医学）','BSc Biomedical Sciences','生物医学院','College of Biomedicine','bsc-biomedical-sciences'],
  ['cityu','health','bachelor','兽医学学士','Bachelor of Veterinary Medicine','赛马会动物医学及生命科学院','Jockey Club College of Veterinary Medicine'],
  ['cityu','social','bachelor','社会科学学士','BSocSc','人文社会科学院','College of Liberal Arts and Social Sciences'],
  ['cityu','creative','bachelor','创意媒体文学士','BA Creative Media','创意媒体学院','School of Creative Media'],
  ['cityu','law','bachelor','法学士','Bachelor of Laws','法律学院','School of Law'],
  ['cityu','business','master','文学硕士（国际会计学）','MA International Accounting','商学院','College of Business','https://cityu.edu.hk/en/pg/programme/program-list/2027/college-of-business/department-of-accountancy/p02'],
  ['cityu','business','master','理学硕士（金融）','MSc Finance','商学院','College of Business'],
  ['cityu','business','master','理学硕士（会计）','MSc Accounting','商学院','College of Business'],
  ['cityu','business','master','理学硕士（商业信息系统）','MSc Business Information Systems','商学院','College of Business'],
  ['cityu','business','master','理学硕士（商业数据分析）','MSc Business Data Analytics','商学院','College of Business'],
  ['cityu','business','master','工商管理硕士','MBA','商学院','College of Business'],
  ['cityu','engineering','master','理学硕士（机械工程学）','MSc Mechanical Engineering','工学院','College of Engineering','https://cityu.edu.hk/en/pg/programme/program-list/2027/college-of-engineering/department-of-mechanical-engineering/p66'],
  ['cityu','engineering','master','理学硕士（计算机科学）','MSc Computer Science','计算学院','College of Computing'],
  ['cityu','engineering','master','理学硕士（数据科学）','MSc Data Science','计算学院','College of Computing'],
  ['cityu','social','master','社会工作硕士','Master of Social Work','人文社会科学院','College of Liberal Arts and Social Sciences','https://cityu.edu.hk/en/pg/programme/program-list/2027/college-of-liberal-arts-and-social-sciences/department-of-social-and-behavioural-sciences/p71'],

  // ================= 香港科技大学 =================
  ['hkust','business','bachelor','工商管理学学士（金融）','BBA in Finance','商学院','School of Business and Management'],
  ['hkust','business','bachelor','工商管理学学士（会计）','BBA in Accounting','商学院','School of Business and Management'],
  ['hkust','business','bachelor','工商管理学学士（市场营销）','BBA in Marketing','商学院','School of Business and Management'],
  ['hkust','business','bachelor','工商管理学学士（信息系统与信息管理）','BBA in Information Systems and Management','商学院','School of Business and Management'],
  ['hkust','business','bachelor','工商管理学学士（环球商业）','BBA in Global Business','商学院','School of Business and Management'],
  ['hkust','engineering','bachelor','计算机科学理学士','BSc in Computer Science','计算机科学系','Department of Computer Science'],
  ['hkust','engineering','bachelor','计算机工程工学士','BEng in Computer Engineering','电子与计算机工程系','Department of Electronic and Computer Engineering'],
  ['hkust','engineering','bachelor','电子工程工学士','BEng in Electronic Engineering','电子与计算机工程系','Department of Electronic and Computer Engineering'],
  ['hkust','engineering','bachelor','机械工程工学士','BEng in Mechanical Engineering','机械工程系','Department of Mechanical Engineering'],
  ['hkust','engineering','bachelor','土木工程工学士','BEng in Civil Engineering','土木与环境工程系','Department of Civil and Environmental Engineering'],
  ['hkust','engineering','bachelor','数据科学与人工智能理学士','BSc in Data Science and Artificial Intelligence','数据科学与人工智能系','Department of Data Science and Artificial Intelligence'],
  ['hkust','science','bachelor','物理学理学士','BSc in Physics','理学院','Division of Science'],
  ['hkust','science','bachelor','数学理学士','BSc in Mathematics','理学院','Division of Science'],
  ['hkust','science','bachelor','化学理学士','BSc in Chemistry','理学院','Division of Science'],
  ['hkust','science','bachelor','生物科学理学士','BSc in Biological Sciences','理学院','Division of Science'],
  ['hkust','science','bachelor','环境科学理学士','BSc in Environmental Science','理学院','Division of Science'],
  ['hkust','social','bachelor','经济学学士','BSc in Economics','人文社会科学学院','Division of Humanities and Social Science'],
  ['hkust','social','bachelor','心理学学士','BA in Psychology','人文社会科学学院','Division of Humanities and Social Science'],
  ['hkust','humanities','bachelor','人文学文学士','BA in Humanities','人文社会科学学院','Division of Humanities and Social Science'],
  ['hkust','business','master','理学硕士（金融）','MSc in Finance','商学院','School of Business and Management'],
  ['hkust','business','master','理学硕士（商业分析）','MSc in Business Analytics','商学院','School of Business and Management'],
  ['hkust','business','master','理学硕士（会计）','MSc in Accounting','商学院','School of Business and Management'],
  ['hkust','business','master','工商管理硕士','MBA','商学院','School of Business and Management'],
  ['hkust','engineering','master','理学硕士（计算机科学）','MSc in Computer Science','计算机科学系','Department of Computer Science'],
  ['hkust','engineering','master','理学硕士（大数据技术）','MSc in Big Data Technology','计算机科学系','Department of Computer Science'],
  ['hkust','engineering','master','理学硕士（电子工程）','MSc in Electronic Engineering','电子与计算机工程系','Department of Electronic and Computer Engineering'],
  ['hkust','engineering','master','理学硕士（机械工程）','MSc in Mechanical Engineering','机械工程系','Department of Mechanical Engineering'],
  ['hkust','engineering','phd','哲学博士（工程）','PhD in Engineering','研究生院','FYTGS'],

  // ================= 香港理工大学 =================
  ['polyu','business','bachelor','会计学（荣誉）工商管理学士','BBA (Hons) in Accounting','工商管理学院','Faculty of Business'],
  ['polyu','business','bachelor','金融学（荣誉）工商管理学士','BBA (Hons) in Finance','工商管理学院','Faculty of Business'],
  ['polyu','business','bachelor','市场营销（荣誉）工商管理学士','BBA (Hons) in Marketing','工商管理学院','Faculty of Business'],
  ['polyu','business','bachelor','管理学（荣誉）工商管理学士','BBA (Hons) in Management','工商管理学院','Faculty of Business'],
  ['polyu','business','bachelor','酒店管理（荣誉）理学士','BSc (Hons) in Hotel Management','酒店及旅游业管理学院','School of Hotel and Tourism Management'],
  ['polyu','engineering','bachelor','计算机科学（荣誉）理学士','BSc (Hons) in Computer Science','计算机及数学科学系','Department of Computing and Mathematics'],
  ['polyu','engineering','bachelor','电气工程（荣誉）工学士','BEng (Hons) in Electrical Engineering','电机工程系','Department of Electrical Engineering'],
  ['polyu','engineering','bachelor','机械工程（荣誉）工学士','BEng (Hons) in Mechanical Engineering','机械工程系','Department of Mechanical Engineering'],
  ['polyu','engineering','bachelor','土木工程（荣誉）工学士','BEng (Hons) in Civil Engineering','土木及环境工程系','Department of Civil and Environmental Engineering'],
  ['polyu','health','bachelor','护理学（荣誉）学士','BSc (Hons) in Nursing','护理学院','School of Nursing'],
  ['polyu','health','bachelor','物理治疗学（荣誉）学士','BSc (Hons) in Physiotherapy','康复科学系','Department of Rehabilitation Sciences'],
  ['polyu','business','master','理学硕士（会计）','MSc in Accounting','工商管理学院','Faculty of Business'],
  ['polyu','business','master','理学硕士（金融）','MSc in Finance','工商管理学院','Faculty of Business'],
  ['polyu','business','master','理学硕士（市场营销）','MSc in Marketing','工商管理学院','Faculty of Business'],
  ['polyu','engineering','master','理学硕士（计算机科学）','MSc in Computer Science','计算机及数学科学系','Department of Computing and Mathematics'],
  ['polyu','engineering','master','理学硕士（数据科学与人工智能）','MSc in Data Science and Artificial Intelligence','计算机及数学科学系','Department of Computing and Mathematics'],

  // ================= 香港浸会大学 =================
  ['hkbu','business','bachelor','会计学（荣誉）工商管理学士','BBA (Hons) in Accounting','工商管理学院','School of Business'],
  ['hkbu','business','bachelor','金融学（荣誉）工商管理学士','BBA (Hons) in Finance','工商管理学院','School of Business'],
  ['hkbu','business','bachelor','市场营销学（荣誉）工商管理学士','BBA (Hons) in Marketing','工商管理学院','School of Business'],
  ['hkbu','creative','bachelor','新闻学（荣誉）文学士','BA (Hons) in Journalism','传理学院','School of Communication'],
  ['hkbu','creative','bachelor','广告与公关（荣誉）文学士','BA (Hons) in Advertising and Public Relations','传理学院','School of Communication'],
  ['hkbu','science','bachelor','计算机科学（荣誉）理学士','BSc (Hons) in Computer Science','科学与科技学院','Faculty of Science and Technology'],
  ['hkbu','business','master','工商管理硕士','MBA','工商管理学院','School of Business'],
  ['hkbu','creative','master','视觉艺术硕士','MFA in Visual Arts','创意艺术院','Academy of Visual Arts'],

  // ================= 岭南 / 教大 / 都会 / 恒生 / 树仁 / 珠海 / 其他 =================
  ['lingnan','business','bachelor','会计学学士','BBA in Accounting','商学院','Faculty of Business'],
  ['lingnan','business','bachelor','金融学学士','BBA in Finance','商学院','Faculty of Business'],
  ['lingnan','business','bachelor','市场学学士','BBA in Marketing','商学院','Faculty of Business'],
  ['lingnan','social','bachelor','经济学学士','BSS in Economics','社会科学院','Faculty of Social Sciences'],
  ['lingnan','humanities','bachelor','中文学士','BA in Chinese','文学院','Faculty of Arts'],
  ['eduhk','education','bachelor','教育学士（中文）','BEd (Chinese)','教育学院','Faculty of Education and Human Development'],
  ['eduhk','education','bachelor','教育学士（英语）','BEd (English)','教育学院','Faculty of Education and Human Development'],
  ['eduhk','education','bachelor','教育学士（数学）','BEd (Mathematics)','教育学院','Faculty of Education and Human Development'],
  ['eduhk','science','bachelor','计算机科学理学士','BSc in Computer Science','教育与人类发展学院','Faculty of Education and Human Development'],
  ['eduhk','social','bachelor','心理学理学士','BSc in Psychology','教育与人类发展学院','Faculty of Education and Human Development'],
  ['hkmu','business','bachelor','会计学（荣誉）工商管理学士','BBA (Hons) in Accounting','商业管理学院','School of Business and Management'],
  ['hkmu','business','bachelor','金融学（荣誉）工商管理学士','BBA (Hons) in Finance','商业管理学院','School of Business and Management'],
  ['hkmu','engineering','bachelor','计算机科学（荣誉）理学士','BSc (Hons) in Computing','科学与科技学院','School of Science and Technology'],
  ['hsu','business','bachelor','会计学（荣誉）工商管理学士','BBA (Hons) in Accounting','商学院','School of Business'],
  ['hsu','business','bachelor','金融学（荣誉）工商管理学士','BBA (Hons) in Finance','商学院','School of Business'],
  ['hsu','science','bachelor','数据科学与人工智能（荣誉）理学士','BSc (Hons) in Data Science and Artificial Intelligence','理工学院','School of Science and Technology'],
  ['hksyu','business','bachelor','会计学（荣誉）商学士','BBA (Hons) in Accounting','商学院','College of Business'],
  ['hksyu','business','bachelor','金融学（荣誉）商学士','BBA (Hons) in Finance','商学院','College of Business'],
  ['hksyu','creative','bachelor','新闻与传播学（荣誉）文学士','BA (Hons) in Journalism and Communication','文学院','Faculty of Arts'],
  ['chuhai','business','bachelor','会计学（荣誉）学士','BBA (Hons) in Accounting','商学院','Faculty of Business'],
  ['chuhai','business','bachelor','金融学（荣誉）学士','BBA (Hons) in Finance','商学院','Faculty of Business'],
  ['chuhai','engineering','bachelor','土木工程（荣誉）工学士','BEng (Hons) in Civil Engineering','理工学院','Faculty of Science and Engineering'],
  ['sfu','health','bachelor','护理学（荣誉）学士','BSc (Hons) in Nursing','健康及社会科学学院','School of Health and Social Sciences'],
  ['thei','engineering','bachelor','土木工程（荣誉）理学士','BSc (Hons) in Civil Engineering','建筑及工程学系','Department of Construction and Engineering'],
  ['thei','creative','bachelor','数码媒体（荣誉）文学士','BA (Hons) in Digital Media','设计及媒体学系','Department of Design and Media'],
  ['hkapa','creative','bachelor','表演艺术学士','Bachelor of Fine Arts in Performing Arts','演艺学院','Academy for Performing Arts'],
  ['tungwah','health','bachelor','护理学（荣誉）学士','BSc (Hons) in Nursing','护理学院','School of Nursing'],
  ['yewchung','education','bachelor','幼儿教育（荣誉）学士','BEd (Hons) in Early Childhood Education','幼儿教育学院','Faculty of Early Childhood Education'],
];

/** 官方课程页根路径：path 为相对 slug 时自动拼接；为空则回落到学校招生入口。 */
const ROOTS: Record<string, string> = {
  hku: 'https://admissions.hku.hk/programmes/undergraduate-programmes/',
  cuhk: 'https://admission.cuhk.edu.hk/programme/',
  cityu: 'https://www.cityu.edu.hk/admo/programmes/',
};

export const CATALOG: CatalogRow[] = ROWS.map(([schoolId, field, level, zh, en, facultyZh, facultyEn, path]) => ({
  schoolId, field: field as Field, level: level as Level, zh, en, facultyZh, facultyEn,
  path: path && !path.startsWith('http') ? `${ROOTS[schoolId] ?? ''}${path}` : path,
}));

/** 官网明确写出的入学要求（按专业 id 后缀匹配），用于覆盖默认的社区汇总文案。 */
export const OFFICIAL_REQUIREMENTS: { match: string; zh: string; en: string }[] = [
  {
    match: 'cityu', zh: '内地高考生：实际高考成绩（不含加分）达本科第一批重点大学录取分数线，且英语 ≥110/150。个别学院另有科目要求；部分课程要求面试或作品集。',
    en: 'Mainland Gaokao applicants: actual score at the first-tier university line with English ≥110/150. Faculties may add subject requirements; interviews or portfolios may apply.',
  },
  {
    match: 'international-accounting', zh: '官网要求：持有认可大学的会计或金融学位，或同等学历；最好有两年会计或商业工作经验。非英语授课背景须 TOEFL 79 / IELTS 6.0 / CET-6 450（成绩两年内有效）。',
    en: 'Official: an accounting or finance degree from a recognised university (or equivalent), preferably with two years of relevant experience. English: TOEFL 79 / IELTS 6.0 / CET-6 450.',
  },
  {
    match: 'mechanical-engineering', zh: '官网要求：持有工程学位且具机械工程或相关工程背景；非英语授课背景须 TOEFL 79 / IELTS 6.0 / CET-6 450。',
    en: 'Official: an engineering degree with a mechanical or related background. English: TOEFL 79 / IELTS 6.0 / CET-6 450.',
  },
];

/** 供测试与页面统计使用的分类标签。 */
export function catalogLabel(field: Field): Triple {
  const labels: Record<Field, string> = {
    business: '商科', engineering: '理工科', science: '理科', humanities: '人文',
    social: '社会科学', health: '医学健康', education: '教育', law: '法律',
    creative: '创意传媒', other: '其他',
  };
  return tri(labels[field], labels[field], labels[field]);
}
