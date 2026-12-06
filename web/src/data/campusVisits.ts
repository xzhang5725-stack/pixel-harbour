/**
 * 大学参观参考：港铁站点、接驳方式、入校规则与官方入口。
 *
 * 数据来源：各大学官网访客/校园资讯页与 2026 年公开访客政策汇总。
 * 政策会随校内活动调整，页面同时给出官方链接，出发前须再次核对。
 */
import { tri, type Triple } from '../lib/i18n';

export interface CampusVisit {
  id: string;
  name: Triple;
  area: '港岛' | '九龙' | '新界';
  /** 港铁站与出口 */
  mtr: Triple;
  /** 出站后接驳 */
  connection: Triple;
  /** 入校方式 */
  access: Triple;
  /** 预约要点 */
  booking: Triple;
  /** 校园看点 */
  highlight: Triple;
  /** 官方链接 */
  url: string;
  /** 预约链接（如与官网不同） */
  bookingUrl?: string;
}

export const CAMPUS_VISITS: CampusVisit[] = [
  {
    id: 'hku',
    name: tri('香港大学', '香港大學', 'The University of Hong Kong (HKU)'),
    area: '港岛',
    mtr: tri('港岛线「香港大学站」A2 / C 出口', '港島線「香港大學站」A2 / C 出口', 'HK Island Line, HKU Station, Exit A2 / C'),
    connection: tri('出站按指示牌步行约 5 分钟到本部校园；西营盘站 C 出口也可步行抵达。', '出站按指示牌步行約 5 分鐘到本部校園；西營盤站 C 出口亦可步行抵達。', 'Follow signs for a 5-minute walk to the main campus; Kennedy Town-bound Sai Ying Pun Station Exit C also works.'),
    access: tri('周一至周六 08:00–18:30 游客须网上实名预约；周日及香港公众假期通常免预约，特别安排以官网公告为准。', '週一至週六 08:00–18:30 遊客須網上實名預約；週日及香港公眾假期通常免預約，特別安排以官網公告為準。', 'Reservations are required Mon–Sat 08:00–18:30; Sundays and public holidays are usually walk-in. Check official announcements for special arrangements.'),
    booking: tri('官网「参观港大 → 登记 → 预约参观」，最多提前 14 天；每 14 日限约一次，最多另带 3 人。导赏团另行收费。', '官網「參觀港大 → 登記 → 預約參觀」，最多提前 14 天；每 14 日限約一次，最多另帶 3 人。導賞團另行收費。', 'Use Visit HKU → Register → Book a visit, up to 14 days ahead; one booking per 14 days, up to 3 companions. Guided tours are separate and paid.'),
    highlight: tri('本部大楼、陆佑堂、本部校园法定古迹与百年校园红墙。', '本部大樓、陸佑堂、本部校園法定古蹟與百年校園紅牆。', 'Main Building, Loke Yew Hall, declared monuments and the iconic red-brick wall.'),
    url: 'https://hku.hk/visitors/c_index.html',
    bookingUrl: 'https://tourist-registration-form.hku.hk/',
  },
  {
    id: 'cuhk',
    name: tri('香港中文大学', '香港中文大學', 'The Chinese University of Hong Kong (CUHK)'),
    area: '新界',
    mtr: tri('东铁线「大学站」A / C 出口', '東鐵線「大學站」A / C 出口', 'East Rail Line, University Station, Exit A / C'),
    connection: tri('出站可乘校内收费穿梭小巴上山（约 5.5 港币，八达通/现金），或沿山路步行约 20 分钟。', '出站可乘校內收費穿梭小巴上山（約 5.5 港幣，八達通/現金），或沿山路步行約 20 分鐘。', 'Take the paid campus shuttle (about HK$5.5, Octopus or cash) or walk uphill for about 20 minutes.'),
    access: tri('持有效证件在校门保安岗位登记即可入校，一般无需提前预约；图书馆、课室等非公共区域不开放。', '持有效證件在校門保安崗位登記即可入校，一般無需提前預約；圖書館、課室等非公共區域不開放。', 'Register at the gate with a valid ID; advance booking is generally not needed. Libraries and classrooms are not open to visitors.'),
    booking: tri('个人参观无需预约；团体或特别活动请联系校方。校园开放以当日公告为准。', '個人參觀無需預約；團體或特別活動請聯絡校方。校園開放以當日公告為準。', 'No booking for individual visits. Contact the university for groups or special events; opening is subject to daily notices.'),
    highlight: tri('天人合一、百万大道、大学图书馆与吐露港景致。', '天人合一、百萬大道、大學圖書館與吐露港景致。', 'Harmony in Infinite, the Million Dollar Avenue, university library and Tolo Harbour views.'),
    url: 'https://www.cuhk.edu.hk/chinese/university/visitors.html',
  },
  {
    id: 'hkust',
    name: tri('香港科技大学', '香港科技大學', 'The Hong Kong University of Science and Technology (HKUST)'),
    area: '新界',
    mtr: tri('彩虹站 C2 出口或坑口站 B1 出口（无地铁直达）', '彩虹站 C2 出口或坑口站 B1 出口（無地鐵直達）', 'Choice of Choi Hung Exit C2 or Hang Hau Exit B1; no direct MTR station'),
    connection: tri('彩虹站转 91 / 91M 巴士或 11 号小巴；坑口站转 11M 小巴（北闸）或 11 号小巴（南闸）。', '彩虹站轉 91 / 91M 巴士或 11 號小巴；坑口站轉 11M 小巴（北閘）或 11 號小巴（南閘）。', 'From Choi Hung: bus 91 / 91M or minibus 11. From Hang Hau: minibus 11M (north gate) or 11 (south gate).'),
    access: tri('校园大部分公共区域开放式参观，无需预约；图书馆需提前 4–14 天网上预约并凭二维码入内。', '校園大部分公共區域開放式參觀，無需預約；圖書館需提前 4–14 天網上預約並憑二維碼入內。', 'Most public areas are open without booking. The library needs an online reservation 4–14 days in advance with a QR code.'),
    booking: tri('个人参观无需预约；现场校园游需提交招生处表格，具体场次见官网。', '個人參觀無需預約；現場校園遊需提交招生處表格，具體場次見官網。', 'No booking for general visits. On-campus tours require a form from the admissions office; see the official page for dates.'),
    highlight: tri('清水湾海景、浑天仪、蘑菇观景台与学术廊。', '清水灣海景、渾天儀、蘑菇觀景台與學術廊。', 'Clear Water Bay views, the armillary sphere, the mushroom lookout and the Academic Concourse.'),
    url: 'https://hkust.edu.hk/zh-hans/visit',
    bookingUrl: 'https://join.hkust.edu.hk/zh-hans/campus-tour',
  },
  {
    id: 'polyu',
    name: tri('香港理工大学', '香港理工大學', 'The Hong Kong Polytechnic University (PolyU)'),
    area: '九龙',
    mtr: tri('屯马线 / 东铁线「红磡站」A1 / D 出口', '屯馬線 / 東鐵線「紅磡站」A1 / D 出口', 'Tuen Ma / East Rail Line, Hung Hom Station, Exit A1 / D'),
    connection: tri('A1 出口经天桥步行约 5–10 分钟直达校园，全程有盖。', 'A1 出口經天橋步行約 5–10 分鐘直達校園，全程有蓋。', 'From Exit A1, a covered footbridge leads to campus in about 5–10 minutes.'),
    access: tri('实行校园进出管理：访客二维码通常由校内教职员或学生通过 Guest Access 系统代为申请；散客一般不能直接入校。', '實行校園進出管理：訪客二維碼通常由校內教職員或學生透過 Guest Access 系統代為申請；散客一般不能直接入校。', 'Access is controlled: a visitor QR code is normally arranged by a staff member or student via Guest Access. Walk-in visitors are usually refused.'),
    booking: tri('请提前联系在校师生代登记；官方导赏团需另行报名。切勿相信门口「带人进校」的收费中介。', '請提前聯繫在校師生代登記；官方導賞團需另行報名。切勿相信門口「帶人進校」的收費中介。', 'Arrange registration with an campus contact in advance; official guided tours require separate sign-up. Avoid paid gate agents.'),
    highlight: tri('红磡校园建筑群、设计学院展厅与维港景致。', '紅磡校園建築群、設計學院展廳與維港景致。', 'The Hung Hom campus cluster, School of Design exhibitions and harbour views.'),
    url: 'https://www.polyu.edu.hk/',
  },
  {
    id: 'cityu',
    name: tri('香港城市大学', '香港城市大學', 'City University of Hong Kong (CityUHK)'),
    area: '九龙',
    mtr: tri('观塘线 / 东铁线「九龙塘站」C2 出口', '觀塘線 / 東鐵線「九龍塘站」C2 出口', 'Kwun Tong / East Rail Line, Kowloon Tong Station, Exit C2'),
    connection: tri('经又一城商场步行约 5 分钟到达校园，雨天不用撑伞。', '經又一城商場步行約 5 分鐘到達校園，雨天不用撐傘。', 'Walk about 5 minutes through Festival Walk to campus, sheltered from rain.'),
    access: tri('一般访客须至少提前 3 个工作天在网上登记，访问日期须在登记日起一周内；当天出示二维码与证件。', '一般訪客須至少提前 3 個工作天在網上登記，造訪日期須在登記日起一週內；當天出示二維碼與證件。', 'General visitors must register online at least 3 working days ahead; the visit date must be within one week. Bring the QR code and ID.'),
    booking: tri('官网「到访城大 → 访客造访校园」填表；校内食肆与设施不对非城大人员开放。', '官網「到訪城大 → 訪客造訪校園」填表；校內食肆與設施不對非城大人員開放。', 'Use About CityUHK → Visit Campus to register. Canteens and facilities are not open to non-members.'),
    highlight: tri('邵逸夫创意媒体中心、校园导航系统与九龙塘街区。', '邵逸夫創意媒體中心、校園導航系統與九龍塘街區。', 'Run Run Shaw Creative Media Centre, the way-finding system and the Kowloon Tong neighbourhood.'),
    url: 'https://cityu.edu.hk/zh-cn/about/campus',
    bookingUrl: 'https://banweb.cityu.edu.hk/pls/PROD/hwpksvrs_cityu.p_self06',
  },
  {
    id: 'hkbU',
    name: tri('香港浸会大学', '香港浸會大學', 'Hong Kong Baptist University (HKBU)'),
    area: '九龙',
    mtr: tri('观塘线 / 东铁线「九龙塘站」A2 出口', '觀塘線 / 東鐵線「九龍塘站」A2 出口', 'Kwun Tong / East Rail Line, Kowloon Tong Station, Exit A2'),
    connection: tri('步行约 10–15 分钟；或转乘 25M / 25MS 小巴到校门附近。', '步行約 10–15 分鐘；或轉乘 25M / 25MS 小巴到校門附近。', 'Walk for 10–15 minutes, or take minibus 25M / 25MS near the campus gate.'),
    access: tri('开放式校园，公共区域可自由参观，一般无需预约或登记。', '開放式校園，公共區域可自由參觀，一般無需預約或登記。', 'Open campus; public areas can be visited freely, usually without booking or registration.'),
    booking: tri('个人参观无需预约；团体活动请提前联系校方。', '個人參觀無需預約；團體活動請提前聯繫校方。', 'No booking for individuals. Contact the university in advance for group activities.'),
    highlight: tri('逸夫行政楼、传理学院与九龙城景致。', '逸夫行政樓、傳理學院與九龍城景致。', 'Shaw Tower, the School of Communication and Kowloon City views.'),
    url: 'https://www.hkbu.edu.hk/',
  },
  {
    id: 'lnu',
    name: tri('香港岭南大学', '香港嶺南大學', 'Lingnan University (Lingnan)'),
    area: '新界',
    mtr: tri('屯马线「兆康站」F 出口', '屯馬線「兆康站」F 出口', 'Tuen Ma Line, Siu Hong Station, Exit F'),
    connection: tri('步行约 10 分钟；或由上水站转 261 巴士直达校门。', '步行約 10 分鐘；或由上水站轉 261 巴士直達校門。', 'Walk for about 10 minutes, or take bus 261 from Sheung Shui to the campus gate.'),
    access: tri('开放式校园，访客可在门口登记身份信息后自由参观，无需预约。', '開放式校園，訪客可在門口登記身份資料後自由參觀，無需預約。', 'Open campus. Visitors may register at the gate and explore freely without booking.'),
    booking: tri('个人参观无需预约；岭大元宇宙 2.0 提供线上虚拟漫游。', '個人參觀無需預約；嶺大元宇宙 2.0 提供線上虛擬漫遊。', 'No booking for individuals. Lingnan Metaverse 2.0 offers a virtual campus tour.'),
    highlight: tri('博雅校园、饶宗颐文化馆与宁静的校园步道。', '博雅校園、饒宗頤文化館與寧靜的校園步道。', 'A liberal-arts campus, the Jao Tsung-I Academy and quiet campus walks.'),
    url: 'https://www.ln.edu.hk/cht/information-for/visitors',
  },
  {
    id: 'eduhk',
    name: tri('香港教育大学', '香港教育大學', 'The Education University of Hong Kong (EdUHK)'),
    area: '新界',
    mtr: tri('东铁线「大埔墟站」A3 出口', '東鐵線「大埔墟站」A3 出口', 'East Rail Line, Tai Po Market Station, Exit A3'),
    connection: tri('转乘 74K 巴士至香港教育大学站，约 15–20 分钟一班。', '轉乘 74K 巴士至香港教育大學站，約 15–20 分鐘一班。', 'Take bus 74K to EdUHK, roughly every 15–20 minutes.'),
    access: tri('持有效证件在校门保安岗位登记即可入校，一般开放至 23:00，无需预约。', '持有效證件在校門保安崗位登記即可入校，一般開放至 23:00，無需預約。', 'Register at the gate with a valid ID; generally open until 23:00, no booking needed.'),
    booking: tri('个人参观无需预约；校园提供 360 度线上导览可先看。', '個人參觀無需預約；校園提供 360 度線上導覽可先看。', 'No booking for individuals; a 360-degree online tour is available beforehand.'),
    highlight: tri('大埔校园、教育博物馆与吐露港远景。', '大埔校園、教育博物館與吐露港遠景。', 'The Tai Po campus, the Education Museum and Tolo Harbour views.'),
    url: 'https://www.eduhk.hk/zht/visitors',
  },
  {
    id: 'hmu',
    name: tri('香港都会大学', '香港都會大學', 'Hong Kong Metropolitan University (HKMU)'),
    area: '九龙',
    mtr: tri('屯马线「何文田站」', '屯馬線「何文田站」', 'Tuen Ma Line, Ho Man Tin Station'),
    connection: tri('由何文田站步行约 10 分钟到何文田校园。', '由何文田站步行約 10 分鐘到何文田校園。', 'Walk about 10 minutes from Ho Man Tin Station to the campus.'),
    access: tri('校园实行访客管理，建议先在官网查看访客安排或联系校方确认当日入校方式。', '校園實行訪客管理，建議先在官網查看訪客安排或聯絡校方確認當日入校方式。', 'Visitor access is managed. Check the official visitor arrangements or contact the university before going.'),
    booking: tri('以官网最新访客须知为准，出发前务必再次核实。', '以官網最新訪客須知為準，出發前務必再次核實。', 'Follow the latest official visitor notice and re-check before departure.'),
    highlight: tri('何文田校园、开放学习中心与成人教育特色。', '何文田校園、開放學習中心與成人教育特色。', 'The Ho Man Tin campus, the Open Learning Centre and its adult-education focus.'),
    url: 'https://www.hkmu.edu.hk/',
  },
];

/** 参观准备清单：与入校政策无关但实用的提醒。 */
export const CAMPUS_TIPS: Triple[] = [
  tri('随身携带港澳通行证或护照，校门登记需要有效证件。', '隨身攜帶港澳通行證或護照，校門登記需要有效證件。', 'Carry your travel permit or passport for gate registration.'),
  tri('先查官网当日公告：考试、毕业典礼与极端天气可能暂停参观。', '先查官網當日公告：考試、畢業典禮與極端天氣可能暫停參觀。', 'Check same-day notices: exams, ceremonies and severe weather may suspend visits.'),
  tri('教室、图书馆、宿舍多属非公共区域，不要擅自进入或拍摄。', '教室、圖書館、宿舍多屬非公共區域，不要擅自進入或拍攝。', 'Classrooms, libraries and hostels are usually non-public; do not enter or film without permission.'),
  tri('周末与公众假期人流不同；港大周日通常免预约但可能更拥挤。', '週末與公眾假期人流不同；港大週日通常免預約但可能更擁擠。', 'Weekends and holidays differ; HKU is usually walk-in on Sundays but can be crowded.'),
];
