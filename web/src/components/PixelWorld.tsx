/**
 * 可交互像素场景：学习 / 工作 / 旅游。
 *
 * 目标：解决原来「课桌、教学楼只是色块，既看不出完整画面也不能互动」的问题。
 *  - 完整像素画：天空、地面、建筑、道具、角色全部用 SVG 像素块绘制，无外部图片依赖；
 *  - 鼠标 / 触屏点击：每个热点可点，出现 NPC 讲解并显示白色指示物；
 *  - WASD / 方向键：角色按 30fps 固定步长移动，带碰撞体与边界限制，不穿模；
 *  - 移动端：提供方向按钮，同样的碰撞规则；
 *  - 彩蛋：部分道具可重复点击触发隐藏成就（由上层回调发奖，且一次性）。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { playSfx } from '../lib/sfx';
import { tri, type Triple, useLang } from '../lib/i18n';
import { QUIZ_BANK } from '../data/quizBank';
import type { Branch } from '../machine/flowMachine';

const COIN_TEXT = {
  title: tri('金币小课堂', '金幣小課堂', 'Coin classroom'),
  found: tri('捡到金币！答对这道题 +5 XP', '撿到金幣！答對這題 +5 XP', 'Coin found! Answer correctly for +5 XP'),
  correct: tri('答对了，金币已收进背包！', '答對了，金幣已收進背包！', 'Correct — coin added to your bag!'),
  wrong: tri('再想想，正确答案是：', '再想想，正確答案是：', 'Try again. Correct answer:'),
  close: tri('收起题目', '收起題目', 'Close question'),
  count: tri('金币', '金幣', 'Coins'),
};

export interface Hotspot {
  id: string;
  label: Triple;
  desc: Triple;
  x: number;
  y: number;
  w: number;
  h: number;
  /** 可重复点击触发彩蛋 */
  secret?: boolean;
  /** 科普型讲解（非彩蛋） */
  kind?: 'fact';
}

const W = 720;
const H = 300;
const GROUND = 218;
const ACTOR_W = 18;
const ACTOR_H = 26;

const HOTSPOTS: Record<Branch, Hotspot[]> = {
  study: [
    { id: 'gate', label: tri('大学校门', '大學校門', 'University gate'), desc: tri('先看清招生简章与课程代码，再准备材料；校门口的公告栏会更新截止日期。', '先看清招生簡章與課程代碼，再準備材料；校門口的公告欄會更新截止日期。', 'Check the admissions page and programme code first; the notice board shows deadlines.'), x: 92, y: 122, w: 96, h: 96 },
    { id: 'building', label: tri('教学楼', '教學樓', 'Classroom block'), desc: tri('教学楼里的教室对应不同专业。点开「找学校来学习」，可按专业方向和学历层次查具体课程。', '教學樓裡的教室對應不同專業。點開「找學校來學習」，可按專業方向和學歷層次查具體課程。', 'Classrooms map to different majors. Open Find a School to filter programmes by field and level.'), x: 262, y: 72, w: 150, h: 146 },
    { id: 'desk', label: tri('自习课桌', '自習課桌', 'Study desk'), desc: tri('这张桌子提醒你：语言成绩和作品集要提前准备，截止日前至少留出两周缓冲。', '這張桌子提醒你：語言成績和作品集要提前準備，截止日前至少留出兩週緩衝。', 'This desk is a reminder: prepare language scores and portfolios early, with a two-week buffer.'), x: 470, y: 176, w: 92, h: 42 },
    { id: 'lamp', label: tri('校园路灯', '校園路燈', 'Campus lamp'), desc: tri('灯下藏着一枚像素硬币。再点两试试看？', '燈下藏著一枚像素硬幣。再點兩試試看？', 'A pixel coin hides under the lamp. Try clicking twice more?'), x: 604, y: 118, w: 24, h: 100, secret: true },
  ],
  work: [
    { id: 'office', label: tri('写字楼', '寫字樓', 'Office tower'), desc: tri('写字楼代表全职岗位。投简历前先确认签证是否允许该职位，别把「可投」当成「可签」。', '寫字樓代表全職崗位。投履歷前先確認簽證是否允許該職位，別把「可投」當成「可簽」。', 'The tower means full-time jobs. Confirm your visa covers the role before applying.'), x: 220, y: 48, w: 168, h: 170 },
    { id: 'metro', label: tri('地铁口', '地鐵口', 'Metro entrance'), desc: tri('港铁八达通与乘车码都可用；高峰期留意车厢拥挤，证件与手机要分开放。', '港鐵八達通與乘車碼都可用；高峰期留意車廂擁擠，證件與手機要分開放。', 'Octopus and QR payment both work. Watch your documents in crowded carriages.'), x: 92, y: 178, w: 88, h: 40 },
    { id: 'desk', label: tri('办公工位', '辦公工位', 'Work desk'), desc: tri('考证不是越多越好。先看招聘公告里真正写明的证书，再决定要不要花时间考。', '考證不是越多越好。先看招聘公告裡真正寫明的證書，再決定要不要花時間考。', 'More certificates are not always better. Check job ads for the ones actually required.'), x: 452, y: 172, w: 108, h: 46 },
    { id: 'billboard', label: tri('霓虹广告牌', '霓虹廣告牌', 'Neon billboard'), desc: tri('这块广告牌会闪烁。连点三次，看有没有隐藏彩蛋。', '這塊廣告牌會閃爍。連點三次，看有沒有隱藏彩蛋。', 'This billboard flickers. Click three times for a hidden surprise.'), x: 608, y: 78, w: 70, h: 62, secret: true },
  ],
  travel: [
    { id: 'ferris', label: tri('摩天轮', '摩天輪', 'Ferris wheel'), desc: tri('摩天轮适合看维港全景。周末排队较长，建议开园前到或改到傍晚。', '摩天輪適合看維港全景。週末排隊較長，建議開園前到或改到傍晚。', 'The wheel offers harbour views. Weekend queues are long; arrive early or come at dusk.'), x: 82, y: 58, w: 112, h: 120 },
    { id: 'ferry', label: tri('渡轮码头', '渡輪碼頭', 'Ferry pier'), desc: tri('离岛渡轮班次比港铁稀疏，先查末班船，再安排岛上行程。', '離島渡輪班次比港鐵稀疏，先查末班船，再安排島上行程。', 'Ferries run less often than the MTR. Check the last sailing before planning.'), x: 280, y: 176, w: 130, h: 42 },
    { id: 'tram', label: tri('叮叮车', '叮叮車', 'Tram'), desc: tri('叮叮车只在港岛北岸运行，上层前排是经典观景位；下车记得按铃。', '叮叮車只在港島北岸運行，上層前排是經典觀景位；下車記得按鈴。', 'Trams run only on Hong Kong Island’s north shore. Ring the bell to get off.'), x: 466, y: 170, w: 128, h: 48 },
    { id: 'kiosk', label: tri('街头报摊', '街頭報攤', 'Street kiosk'), desc: tri('老报摊藏着一张旧海报。多点几下试试？', '老報攤藏著一張舊海報。多點幾下試試？', 'An old poster hides at this kiosk. Click a few more times?'), x: 626, y: 150, w: 52, h: 68, secret: true },
  ],
};

/** 每个区域追加的可点击建筑；与基础上热点合成本区域可互动内容。 */
const ZONE_EXTRAS: Record<Branch, Hotspot[][]> = {
  study: [
    [
      { id: 'notice', label: tri('公告栏', '公告欄', 'Notice board'), desc: tri('申请季最常见的三类信息：截止日期、面试安排、语言成绩寄送方式。', '申請季最常見的三類資訊：截止日期、面試安排、語言成績寄送方式。', 'Three common notices: deadlines, interviews and how to send language scores.'), x: 200, y: 150, w: 58, h: 68 },
      { id: 'bike', label: tri('单车棚', '單車棚', 'Bicycle shed'), desc: tri('校园自行车要停在指定区域；新生可先熟悉校园地图再安排路线。', '校園自行車要停在指定區域；新生可先熟悉校園地圖再安排路線。', 'Park bicycles only in marked areas. New students should study the campus map early.'), x: 420, y: 176, w: 44, h: 42 },
      { id: 'tree', label: tri('校园老树', '校園老樹', 'Old campus tree'), desc: tri('香港校园常见榕树与凤凰木；夏天在树下走比操场凉快好几度。', '香港校園常見榕樹與鳳凰木；夏天在樹下走比操场涼快好幾度。', 'Banyan and flame trees are common on HK campuses; shaded paths are much cooler in summer.'), x: 18, y: 132, w: 58, h: 86 },
    ],
    [
      { id: 'lab', label: tri('实验室', '實驗室', 'Laboratory'), desc: tri('理工科实验课按小组排时间，选课前先看实验时段与先修科目。', '理工科實驗課按小組排時間，選課前先看實驗時段與先修科目。', 'Lab sessions are scheduled by group. Check lab hours and prerequisites before enrolling.'), x: 176, y: 112, w: 72, h: 106 },
      { id: 'library', label: tri('图书馆', '圖書館', 'Library'), desc: tri('港校图书馆凭学生卡进入；考试周座位紧张，热门时段要提早。', '港校圖書館憑學生卡進入；考試週座位緊張，熱門時段要提早。', 'HK university libraries require a student card. Seats fill up fast during exam weeks.'), x: 444, y: 84, w: 108, h: 92 },
      { id: 'locker', label: tri('储物柜', '儲物櫃', 'Lockers'), desc: tri('储物柜要自备锁；贵重物品别留在柜里过夜。', '儲物櫃要自備鎖；貴重物品別留在櫃裡過夜。', 'Bring your own lock and never leave valuables overnight.'), x: 620, y: 162, w: 74, h: 56 },
    ],
    [
      { id: 'uniform', label: tri('香港中学校服', '香港中學校服', 'HK secondary uniform'), desc: tri('香港中学普遍有校服：白衬衫配西裤或百褶裙、毛衣或西装外套，夏季部分学校改浅色短袖。内地多数学校以运动服为主，日常穿法差别明显。', '香港中學普遍有校服：白襯衫配西褲或百褶裙、毛衣或西装外套，夏季部分學校改淺色短袖。內地多數學校以運動服為主，日常穿法差別明顯。', 'HK secondary schools usually require a smart uniform: white shirt with trousers or a pleated skirt, often with a jumper or blazer. Mainland schools more often use sportswear.'), x: 78, y: 128, w: 92, h: 90, kind: 'fact' },
      { id: 'exam', label: tri('考试制度', '考試制度', 'Exam system'), desc: tri('香港中学是中一至中六，中六应考香港中学文凭试（DSE）；内地是初中三年加高中三年、高考统一录取。DSE 科目含中英数通识与选修，评分 1–7 级。', '香港中學是中一至中六，中六應考香港中學文憑試（DSE）；內地是初中三年加高中三年、高考統一錄取。DSE 科目含中英數通識與選修，評分 1–7 級。', 'HK secondary school runs S1–S6, ending with the HKDSE. The mainland system has three junior and three senior years plus the Gaokao. DSE is graded 1–7.'), x: 250, y: 128, w: 100, h: 90, kind: 'fact' },
      { id: 'subject', label: tri('科目差异', '科目差異', 'Subject differences'), desc: tri('香港中学科目除中英数外还有通识、物理、化学、生物、历史、地理、经济与资讯科技；选修从高中开始，大学申请看 DSE 成绩与面试。', '香港中學科目除中英數外還有通識、物理、化學、生物、歷史、地理、經濟與資訊科技；選修從高中開始，大學申請看 DSE 成績與面試。', 'Beyond Chinese, English and Maths, HK schools offer Liberal Studies, sciences, history, geography, economics and IT. Electives start in senior years.'), x: 430, y: 112, w: 120, h: 106, kind: 'fact' },
      { id: 'pathways', label: tri('升学讲座', '升學講座', 'Pathways talk'), desc: tri('香港院校录取会看 DSE、面试与课外活动；内地高考体系更看重统一考试成绩。两条路径都建议早做语言准备。', '香港院校錄取會看 DSE、面試與課外活動；內地高考體系更看重統一考試成績。兩條路徑都建議早做語言準備。', 'HK admissions consider DSE, interviews and activities; the mainland route relies more on the Gaokao. Prepare language skills early either way.'), x: 596, y: 148, w: 92, h: 70, kind: 'fact' },
    ],
  ],
  work: [
    [
      { id: 'turnstile', label: tri('大堂闸机', '大堂閘機', 'Lobby gate'), desc: tri('很多公司需要访客证才能上楼；抵达前先与 HR 确认证件与到访时段。', '很多公司需要訪客證才能上樓；抵達前先與 HR 確認證件與到訪時段。', 'Many offices issue a visitor pass. Confirm ID and arrival time with HR beforehand.'), x: 96, y: 170, w: 80, h: 48 },
      { id: 'mail', label: tri('收发室', '收發室', 'Mail room'), desc: tri('重要信件与合同别只靠快递柜；签收后立刻拍照留底并写上日期。', '重要信件與合約別只靠快遞櫃；簽收後立刻拍照留底並寫上日期。', 'Do not leave contracts in lockers. Photograph and date important documents on arrival.'), x: 430, y: 168, w: 90, h: 50 },
    ],
    [
      { id: 'busstop', label: tri('巴士站', '巴士站', 'Bus stop'), desc: tri('香港巴士上车投币不找零，八达通最方便；下车前按铃，否则可能不停站。', '香港巴士上車投幣不找零，八達通最方便；下車前按鈴，否則可能不停站。', 'Buses need exact change or Octopus. Press the bell before your stop or the bus may skip it.'), x: 280, y: 158, w: 110, h: 60 },
      { id: 'crossing', label: tri('斑马线', '斑馬線', 'Zebra crossing'), desc: tri('香港车辆靠左行驶，过马路先看右边再看左边；绿灯闪烁时别抢行。', '香港車輛靠左行駛，過馬路先看右邊再看左邊；綠燈閃爍時別搶行。', 'Traffic drives on the left: look right, then left. Do not start crossing on a flashing green.'), x: 460, y: 226, w: 120, h: 20 },
      { id: 'taxi', label: tri('的士站', '的士站', 'Taxi stand'), desc: tri('红色是市区 taxi，绿色走新界、蓝色走大屿山；上车前确认打表。', '紅色是市區的士，綠色走新界、藍色走大嶼山；上車前確認打表。', 'Red taxis cover urban HK, green the New Territories and blue Lantau. Check the meter.'), x: 600, y: 168, w: 92, h: 50 },
    ],
    [
      { id: 'meeting', label: tri('会议室', '會議室', 'Meeting room'), desc: tri('面试时准时到、带纸质简历两份；回答签证问题时如实说明现有身份与可开始日期。', '面試時準時到、帶紙質履歷兩份；回答簽證問題時如實說明現有身份與可開始日期。', 'Arrive on time with two printed CVs. Be clear about your visa status and start date.'), x: 96, y: 104, w: 110, h: 114 },
      { id: 'cert', label: tri('证书墙', '證書牆', 'Certificate wall'), desc: tri('香港雇主更看重相关经验与语言能力；专业资格只在对应岗位才真正加分。', '香港僱主更看重相關經驗與語言能力；專業資格只在對應崗位才真正加分。', 'Employers value relevant experience and language skills. Certifications help only for matching roles.'), x: 280, y: 110, w: 110, h: 108 },
      { id: 'cafe', label: tri('茶水间', '茶水間', 'Pantry'), desc: tri('茶水间是观察团队氛围的好地方；礼貌问一句就能知道公司是否真的实行弹性工时。', '茶水間是觀察團隊氣氛的好地方；禮貌問一句就能知道公司是否真的實行彈性工時。', 'The pantry reveals team culture. A polite question can confirm whether flexitime is real.'), x: 596, y: 150, w: 90, h: 68 },
    ],
  ],
  travel: [
    [
      { id: 'skyline', label: tri('维港天际线', '維港天際線', 'Harbour skyline'), desc: tri('尖沙咀海滨看港岛天际线最经典；20:00「幻彩咏香江」约 10 分钟，提前 20 分钟占位。', '尖沙咀海濱看港島天際線最經典；20:00「幻彩詠香江」約 10 分鐘，提前 20 分鐘佔位。', 'The TST waterfront faces the island skyline; the 20:00 light show lasts about 10 minutes.'), x: 440, y: 104, w: 130, h: 114 },
    ],
    [
      { id: 'island-pier', label: tri('离岛码头', '離島碼頭', 'Outlying island pier'), desc: tri('中环各号码头去不同岛：4 号去南丫、5 号去长洲、6 号去坪洲与梅窝，别排错队。', '中環各號碼頭去不同島：4 號去南丫、5 號去長洲、6 號去坪洲與梅窩，別排錯隊。', 'Central piers serve different islands: No.4 Lamma, No.5 Cheung Chau, No.6 Peng Chau and Mui Wo.'), x: 88, y: 168, w: 132, h: 50 },
      { id: 'island', label: tri('小岛环线', '小島環線', 'Island loop'), desc: tri('长洲与南丫岛适合半日环岛：租单车或走家乐径，回程渡轮时刻先拍照记下。', '長洲與南丫島適合半日環島：租單車或走家樂徑，回程渡輪時刻先拍照記下。', 'Cheung Chau and Lamma suit half-day loops: rent a bike or walk the Family Walk, and photograph the return timetable.'), x: 300, y: 126, w: 140, h: 92 },
      { id: 'village', label: tri('渔村', '漁村', 'Fishing village'), desc: tri('大澳棚屋与咸鱼香是离岛最生活化的一面；山路弯多，容易晕车先吃药。', '大澳棚屋與鹹魚香是離島最生活化的一面；山路彎多，容易暈車先吃藥。', 'Tai O stilt houses are the most local side of the islands. The road is winding; take motion sickness medicine early.'), x: 540, y: 136, w: 142, h: 82 },
    ],
    [
      { id: 'heritage', label: tri('围村文物径', '圍村文物徑', 'Walled village trail'), desc: tri('新界龙跃头、吉庆围保留围村格局；祠堂多为私人地方，参观时不要擅自入内。', '新界龍躍頭、吉慶圍保留圍村格局；祠堂多為私人地方，參觀時不要擅自入內。', 'Lung Yuet Tau and Kat Hing Wai preserve walled-village layouts. Ancestral halls are private; do not enter.'), x: 250, y: 132, w: 130, h: 86 },
      { id: 'hike', label: tri('行山径', '行山徑', 'Hiking trail'), desc: tri('香港郊野径标识清楚，但夏季炎热；带足水、防晒与离线地图，别独自行走偏僻路段。', '香港郊野徑標識清楚，但夏季炎熱；帶足水、防曬與離線地圖，別獨自行走偏僻路段。', 'HK country trails are well marked but hot in summer. Carry water, sun protection and an offline map.'), x: 450, y: 140, w: 120, h: 78 },
      { id: 'mtr-stop', label: tri('港铁站', '港鐵站', 'MTR station'), desc: tri('去新界与离岛多用屯马线、东铁线或机场快线；八达通坐全程都有折扣。', '去新界與離島多用屯馬線、東鐵線或機場快線；八達通坐全程都有折扣。', 'Use the Tuen Ma, East Rail or Airport Express lines for the New Territories and islands; Octopus gives a fare discount.'), x: 600, y: 158, w: 92, h: 60 },
    ],
  ],
};

/** 每个分支的区域名，随角色走动切换。 */
const ZONE_LABELS: Record<Branch, Triple[]> = {
  study: [
    tri('校门区', '校門區', 'Campus gate'),
    tri('教学区', '教學區', 'Teaching block'),
    tri('香港中学科普区', '香港中學科普區', 'HK school facts'),
  ],
  work: [
    tri('写字楼大堂', '寫字樓大堂', 'Office lobby'),
    tri('通勤街道', '通勤街道', 'Commute streets'),
    tri('办公与面试', '辦公與面試', 'Work & interviews'),
  ],
  travel: [
    tri('维港海滨', '維港海濱', 'Harbourfront'),
    tri('离岛渡轮', '離島渡輪', 'Island ferries'),
    tri('新界与离岛', '新界與離島', 'New Territories & islands'),
  ],
};

/**
 * 行走车道必须落在所有道具碰撞盒下方。
 * 场景道具底部统一为 GROUND(218)，角色高 ACTOR_H(26)，
 * 若车道取 GROUND+8，则角色顶部 200 会与建筑重叠，导致出生点即被判碰撞、WASD 完全失效。
 */
const ROAD_Y = GROUND + ACTOR_H + 2;
const COIN_Y = ROAD_Y - 2;

interface Coin { id: string; x: number; y: number; qIndex: number; zone: number }

/**
 * 金币按分支使用固定种子伪随机散布：每个区域 6 枚，位置不重复，
 * 刷新页面后仍稳定（持久化 id 不会错乱），但视觉上不再排成一条直线。
 */
function makeCoins(branch: Branch): Coin[] {
  const seed = branch === 'study' ? 37 : branch === 'work' ? 91 : 163;
  let state = seed;
  const rand = () => {
    state = (state * 1103515245 + 12345) & 0x7fffffff;
    return state / 0x7fffffff;
  };
  const out: Coin[] = [];
  let n = 0;
  for (let zone = 0; zone < 3; zone += 1) {
    const xs: number[] = [];
    for (let i = 0; i < 6; i += 1) {
      let x = 0;
      for (let attempt = 0; attempt < 20; attempt += 1) {
        const candidate = 28 + Math.round(rand() * 664);
        if (xs.every((v) => Math.abs(v - candidate) > 48)) { x = candidate; break; }
        x = candidate;
      }
      xs.push(x);
      out.push({
        id: `${branch}-${n}`,
        x,
        // 每区前两枚放在建筑屋顶高度，其余在地面，增加寻找乐趣
        y: i < 2 ? 118 + (i % 2) * 26 : COIN_Y + (n % 2 === 0 ? 0 : 4),
        qIndex: (n * 7 + seed) % 300,
        zone,
      });
      n += 1;
    }
  }
  return out;
}

function collides(x: number, y: number, spots: Hotspot[]): boolean {
  const box = { x: x - ACTOR_W / 2, y: y - ACTOR_H, w: ACTOR_W, h: ACTOR_H };
  return spots.some((o) => box.x < o.x + o.w && box.x + box.w > o.x && box.y < o.y + o.h && box.y + box.h > o.y);
}

function useLowPower(): boolean {
  const [low, setLow] = useState(false);
  useEffect(() => {
    const m = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const n = window.matchMedia?.('(max-width: 640px)');
    const update = () => setLow(Boolean(m?.matches || n?.matches));
    update();
    m?.addEventListener?.('change', update);
    n?.addEventListener?.('change', update);
    return () => { m?.removeEventListener?.('change', update); n?.removeEventListener?.('change', update); };
  }, []);
  return low;
}

/** 通用天空装饰：云、飞鸟、远景，纯 SVG 像素块，让背景不再是一整块色块。 */
function SkyDecor({ tone = 'day' }: { tone?: 'day' | 'night' | 'dusk' }) {
  const cloud = tone === 'night' ? '#6a6492' : tone === 'dusk' ? '#ffd9c0' : '#ffffff';
  const bird = tone === 'night' ? '#a89cc8' : '#5b4a6b';
  return (
    <g opacity={tone === 'night' ? 0.8 : 1}>
      {/* 云 */}
      <g fill={cloud}>
        <rect x="196" y="34" width="42" height="10" /><rect x="206" y="26" width="26" height="10" />
        <rect x="470" y="52" width="38" height="9" /><rect x="480" y="45" width="22" height="9" />
      </g>
      {/* 飞鸟 */}
      <g fill="none" stroke={bird} strokeWidth="2">
        <path d="M360 44 l5 -4 l5 4" /><path d="M374 36 l4 -3 l4 3" />
        {tone !== 'night' ? <path d="M640 40 l5 -4 l5 4" /> : null}
      </g>
      {/* 远景山丘 */}
      <path d="M0 218 L0 190 L60 172 L128 196 L196 168 L268 200 L340 174 L410 198 L486 170 L560 196 L640 176 L720 200 L720 218 Z"
        fill={tone === 'night' ? '#2b2550' : tone === 'dusk' ? '#f0bfa8' : '#d8e9c8'} opacity="0.55" />
    </g>
  );
}

/** 按分支绘制场景背景；固定建筑只在 zone 0 出现，避免与切换区的建筑重叠。 */
function SceneArt({ branch, zone }: { branch: Branch; zone: number }) {
  if (branch === 'study') {
    return (
      <g>
        <rect width={W} height={GROUND} fill="#ffe7bd" />
        <rect y={GROUND} width={W} height={H - GROUND} fill="#86bf7f" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => <rect key={i} x={i * 110} y={GROUND} width="52" height={H - GROUND} fill="#78b471" />)}
        <circle cx="98" cy="54" r="30" fill="#ffd166" opacity="0.9" />
        <SkyDecor tone="day" />
        {zone === 0 ? (
          <g>
            {/* 校门 */}
            <rect x="92" y="146" width="20" height="72" fill="#8a5a3b" /><rect x="168" y="146" width="20" height="72" fill="#8a5a3b" />
            <rect x="88" y="136" width="112" height="14" fill="#4b3327" /><rect x="104" y="126" width="80" height="12" fill="#f5d99a" stroke="#4b3327" strokeWidth="2" />
            <text x="118" y="136" fontSize="9" fill="#4b3327">HK CAMPUS</text>
            {/* 教学楼 */}
            <rect x="262" y="72" width="150" height="146" fill="#dc8f63" stroke="#4b3327" strokeWidth="4" />
            <rect x="252" y="58" width="170" height="18" fill="#4b3327" />
            {[0, 1, 2].map((row) => [0, 1, 2, 3].map((col) => (
              <rect key={`${row}-${col}`} x={276 + col * 32} y={90 + row * 38} width="22" height="22" fill="#bfe9ff" stroke="#4b3327" strokeWidth="2" />
            )))}
            <rect x="322" y="188" width="30" height="30" fill="#5c3c2e" />
            {/* 课桌 */}
            <rect x="470" y="176" width="92" height="12" fill="#a5673f" stroke="#4b3327" strokeWidth="2" />
            <rect x="482" y="188" width="10" height="30" fill="#6f4a30" /><rect x="542" y="188" width="10" height="30" fill="#6f4a30" />
            <rect x="492" y="160" width="26" height="16" fill="#fff8e8" stroke="#4b3327" strokeWidth="2" />
            {/* 路灯 */}
            <rect x="612" y="122" width="8" height="96" fill="#40334b" /><rect x="598" y="114" width="36" height="10" fill="#ffd166" stroke="#40334b" strokeWidth="2" />
            {/* 树 */}
            <rect x="40" y="176" width="12" height="44" fill="#7d5235" /><rect x="18" y="132" width="56" height="50" fill="#4f9b5a" stroke="#2f5e38" strokeWidth="3" />
            <rect x="676" y="170" width="12" height="50" fill="#7d5235" /><rect x="652" y="126" width="58" height="52" fill="#4f9b5a" stroke="#2f5e38" strokeWidth="3" />
          </g>
        ) : null}
      </g>
    );
  }
  if (branch === 'work') {
    return (
      <g>
        <rect width={W} height={GROUND} fill="#191434" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <circle key={i} cx={30 + i * 96} cy={26 + (i % 3) * 20} width="3" height="3" r="2" fill="#ffe9a8" />)}
        <SkyDecor tone="night" />
        <rect y={GROUND} width={W} height={H - GROUND} fill="#39345f" />
        {zone === 0 ? (
          <g>
            {/* 写字楼 */}
            <rect x="220" y="48" width="168" height="170" fill="#5866a0" stroke="#161228" strokeWidth="4" />
            {[0, 1, 2, 3, 4].map((row) => [0, 1, 2, 3].map((col) => (
              <rect key={`${row}-${col}`} x={234 + col * 38} y={66 + row * 28} width="24" height="16" fill={(row + col) % 3 === 0 ? '#ffd166' : '#9ad7ff'} stroke="#161228" strokeWidth="2" />
            )))}
            {/* 地铁口 */}
            <rect x="92" y="178" width="88" height="40" fill="#2d2a4d" stroke="#ffd166" strokeWidth="3" />
            <text x="108" y="204" fontSize="16" fill="#ffd166">MTR</text>
            {/* 工位 */}
            <rect x="452" y="172" width="108" height="12" fill="#7b6ab0" stroke="#161228" strokeWidth="2" />
            <rect x="462" y="184" width="10" height="34" fill="#4c4277" /><rect x="540" y="184" width="10" height="34" fill="#4c4277" />
            <rect x="494" y="148" width="30" height="24" fill="#9ad7ff" stroke="#161228" strokeWidth="2" />
            {/* 霓虹牌 */}
            <rect x="608" y="78" width="70" height="62" fill="#4a255f" stroke="#ff6bd6" strokeWidth="3" />
            <text x="616" y="112" fontSize="18" fill="#ff9f45">HK</text>
          </g>
        ) : null}
        <rect x="0" y={GROUND - 8} width={W} height="8" fill="#f3c98b" opacity="0.35" />
      </g>
    );
  }
  return (
    <g>
      <rect width={W} height={GROUND} fill="#c8ecff" />
      <rect y={GROUND} width={W} height={H - GROUND} fill="#6fb4d8" />
      <rect x="0" y="128" width="180" height="90" fill="#79b783" /><rect x="540" y="120" width="180" height="98" fill="#79b783" />
      <circle cx="600" cy="58" r="28" fill="#ffe27a" />
      <SkyDecor tone="dusk" />
      {zone === 0 ? (
        <g>
          {/* 摩天轮 */}
          <circle cx="138" cy="112" r="50" fill="none" stroke="#3b3350" strokeWidth="5" />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = (i * Math.PI) / 3;
            return <g key={i}><line x1="138" y1="112" x2={138 + Math.cos(a) * 50} y2={112 + Math.sin(a) * 50} stroke="#3b3350" strokeWidth="3" /><rect x={130 + Math.cos(a) * 50} y={104 + Math.sin(a) * 50} width="16" height="14" fill={i % 2 ? '#ff6b6b' : '#ffd166'} stroke="#3b3350" strokeWidth="2" /></g>;
          })}
          <rect x="134" y="112" width="8" height="106" fill="#3b3350" />
          {/* 码头与渡轮 */}
          <rect x="280" y="176" width="130" height="12" fill="#a5673f" stroke="#3b3350" strokeWidth="3" />
          <rect x="292" y="188" width="10" height="30" fill="#6f4a30" /><rect x="388" y="188" width="10" height="30" fill="#6f4a30" />
          <rect x="318" y="196" width="64" height="24" fill="#f7f2e4" stroke="#3b3350" strokeWidth="3" />
          <rect x="344" y="184" width="14" height="12" fill="#ff6b6b" />
          {/* 叮叮车 */}
          <rect x="466" y="170" width="128" height="38" fill="#f4c542" stroke="#3b3350" strokeWidth="3" />
          <rect x="476" y="178" width="46" height="20" fill="#bfe9ff" /><rect x="530" y="178" width="52" height="20" fill="#bfe9ff" />
          <circle cx="490" cy="210" r="7" fill="#3b3350" /><circle cx="572" cy="210" r="7" fill="#3b3350" />
          {/* 报摊 */}
          <rect x="626" y="150" width="52" height="68" fill="#b45f45" stroke="#3b3350" strokeWidth="3" />
          <rect x="632" y="158" width="40" height="22" fill="#fff3d6" />
          <text x="8" y="24" fontSize="13" fill="#2f5e78">VICTORIA HARBOUR</text>
        </g>
      ) : null}
    </g>
  );
}

/** 区域专属背景与建筑：随角色走动切换，画面主题与可点内容同步变化。 */
function ZoneArt({ branch, zone }: { branch: Branch; zone: number }) {
  if (branch === 'study') {
    if (zone === 0) return (
      <g>
        <rect x="190" y="152" width="76" height="66" fill="#f6e2b8" stroke="#4b3327" strokeWidth="3" />
        <rect x="198" y="160" width="60" height="12" fill="#8ecae6" />
        <rect x="198" y="178" width="26" height="10" fill="#bfe9ff" /><rect x="230" y="178" width="26" height="10" fill="#ffd166" />
        <rect x="420" y="182" width="44" height="36" fill="#a5673f" stroke="#4b3327" strokeWidth="2" />
        <circle cx="440" cy="176" r="12" fill="#6f4a30" />
        <rect x="316" y="184" width="10" height="34" fill="#7a5230" />
        <circle cx="321" cy="172" r="24" fill="#4f9b5a" stroke="#2f5e38" strokeWidth="3" />
      </g>
    );
    if (zone === 1) return (
      <g>
        <rect x="176" y="112" width="72" height="106" fill="#9ec5d8" stroke="#4b3327" strokeWidth="3" />
        <rect x="186" y="126" width="52" height="26" fill="#bfe9ff" /><rect x="186" y="162" width="52" height="26" fill="#ffd166" />
        <rect x="444" y="84" width="108" height="92" fill="#f3d9a4" stroke="#4b3327" strokeWidth="4" />
        <rect x="454" y="96" width="88" height="16" fill="#7a4b32" />
        {[0, 1, 2].map((r) => <g key={r}>{[0, 1, 2, 3, 4].map((c) => <rect key={c} x={454 + c * 17} y={120 + r * 16} width="12" height="10" fill="#bfe9ff" />)}</g>)}
        <rect x="620" y="162" width="74" height="56" fill="#8a5a3b" stroke="#4b3327" strokeWidth="3" />
        {[0, 1, 2].map((i) => <rect key={i} x={628 + i * 22} y="170" width="16" height="40" fill="#c98f55" />)}
      </g>
    );
    return (
      <g>
        <rect x="78" y="128" width="92" height="90" fill="#fff6e4" stroke="#4b3327" strokeWidth="3" />
        <rect x="90" y="142" width="30" height="36" fill="#f7f2e4" stroke="#4b3327" strokeWidth="2" />
        <path d="M104 178 L104 142 L122 142 L122 178 Z" fill="#4b6fa8" />
        <rect x="140" y="142" width="22" height="60" fill="#8f5b86" />
        <rect x="250" y="128" width="100" height="90" fill="#ffe8b8" stroke="#4b3327" strokeWidth="3" />
        <text x="266" y="152" fontSize="14" fill="#4b3327">DSE 1-7</text>
        {[0, 1, 2, 3].map((i) => <rect key={i} x={262 + i * 21} y={172} width="14" height="30" fill={i % 2 ? '#8ecae6' : '#ffd166'} stroke="#4b3327" strokeWidth="2" />)}
        <rect x="430" y="112" width="120" height="106" fill="#e7d7f2" stroke="#4b3327" strokeWidth="3" />
        <text x="442" y="136" fontSize="12" fill="#4b3327">S1-S6</text>
        {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={440 + i * 21} y={150} width="15" height="52" fill={i % 2 ? '#bde0fe' : '#ffc8dd'} stroke="#4b3327" strokeWidth="2" />)}
        <rect x="596" y="148" width="92" height="70" fill="#f3d9a4" stroke="#4b3327" strokeWidth="3" />
        <text x="606" y="176" fontSize="12" fill="#4b3327"> pathways </text>
      </g>
    );
  }
  if (branch === 'work') {
    if (zone === 0) return (
      <g>
        <rect x="96" y="170" width="80" height="48" fill="#2d2a4d" stroke="#ffd166" strokeWidth="2" />
        {[0, 1, 2].map((i) => <rect key={i} x={104 + i * 24} y="182" width="16" height="28" fill="#5866a0" />)}
        <rect x="430" y="168" width="90" height="50" fill="#7b6ab0" stroke="#161228" strokeWidth="2" />
        <rect x="442" y="178" width="66" height="28" fill="#f7f2e4" />
        <rect x="96" y="102" width="110" height="60" fill="#332c5e" opacity="0.55" />
      </g>
    );
    if (zone === 1) return (
      <g>
        <rect x="280" y="158" width="110" height="60" fill="#3d3868" stroke="#ffd166" strokeWidth="2" />
        <text x="292" y="184" fontSize="16" fill="#ffd166">BUS</text>
        <rect x="460" y="226" width="120" height="20" fill="#f7f2e4" opacity="0.8" />
        {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={466 + i * 24} y="230" width="14" height="12" fill="#241a35" />)}
        <rect x="600" y="168" width="92" height="50" fill="#ff6b6b" stroke="#161228" strokeWidth="3" />
        <rect x="612" y="178" width="34" height="20" fill="#ffd166" />
      </g>
    );
    return (
      <g>
        <rect x="96" y="104" width="110" height="114" fill="#6c609f" stroke="#161228" strokeWidth="3" />
        <rect x="110" y="120" width="82" height="40" fill="#9ad7ff" />
        <rect x="280" y="110" width="110" height="108" fill="#4a255f" stroke="#ff6bd6" strokeWidth="2" />
        {[0, 1, 2].map((i) => <rect key={i} x={292 + i * 32} y={126} width="24" height="72" fill={i % 2 ? '#ffd166' : '#9ad7ff'} />)}
        <rect x="596" y="150" width="90" height="68" fill="#7b6ab0" stroke="#161228" strokeWidth="2" />
        <rect x="608" y="162" width="24" height="44" fill="#ffd166" />
      </g>
    );
  }
  if (zone === 0) return (
    <g>
      <rect x="440" y="104" width="130" height="114" fill="#ffd9b8" stroke="#3b3350" strokeWidth="3" />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={450 + i * 30} y={120 + (i % 2) * 34} width="22" height="42" fill={i % 2 ? '#bde0fe' : '#f7f2e4'} />)}
      <rect x="0" y="138" width="62" height="80" fill="#79b783" opacity="0.8" />
    </g>
  );
  if (zone === 1) return (
    <g>
      <rect x="88" y="168" width="132" height="50" fill="#a5673f" stroke="#3b3350" strokeWidth="3" />
      <rect x="100" y="154" width="108" height="14" fill="#f7f2e4" stroke="#3b3350" strokeWidth="2" />
      <rect x="300" y="126" width="140" height="92" fill="#4f9b5a" stroke="#2f5e38" strokeWidth="3" />
      <rect x="316" y="110" width="108" height="18" fill="#8fc47a" />
      <rect x="540" y="136" width="142" height="82" fill="#6fb4d8" stroke="#3b3350" strokeWidth="3" />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={556 + i * 30} y={154 + (i % 2) * 20} width="22" height="22" fill="#f7f2e4" />)}
    </g>
  );
  return (
    <g>
      <rect x="100" y="100" width="100" height="118" fill="#f3d9a4" stroke="#3b3350" strokeWidth="3" />
      <circle cx="150" cy="126" r="22" fill="#ffd166" stroke="#3b3350" strokeWidth="3" />
      <rect x="250" y="132" width="130" height="86" fill="#c98f55" stroke="#3b3350" strokeWidth="3" />
      <rect x="262" y="146" width="106" height="16" fill="#f7f2e4" />
      <path d="M450 218 L490 150 L530 218 Z" fill="#4f9b5a" stroke="#2f5e38" strokeWidth="3" />
      <path d="M520 218 L566 140 L612 218 Z" fill="#79b783" stroke="#2f5e38" strokeWidth="3" />
      <rect x="600" y="158" width="92" height="60" fill="#2d2a4d" stroke="#ffd166" strokeWidth="2" />
      <text x="612" y="192" fontSize="14" fill="#ffd166">MTR</text>
    </g>
  );
}

export function PixelWorld({
  branch,
  onVisit,
  onEasterEgg,
  onCoin,
  onCoinAnswer,
  collectedCoins = [],
}: {
  branch: Branch;
  /** 首次点击热点的回调（上层负责一次性奖励） */
  onVisit?: (id: string) => void;
  /** 彩蛋触发回调 */
  onEasterEgg?: (id: string) => void;
  /** 拾取金币 */
  onCoin?: (id: string) => void;
  /** 金币小课堂答对 */
  onCoinAnswer?: (id: string) => void;
  /** 已拾取的金币（持久化） */
  collectedCoins?: string[];
}) {
  const { t, tr, L } = useLang();
  const [zone, setZone] = useState(0);
  const zoneRef = useRef(0);
  zoneRef.current = zone;
  const spots = useMemo(
    () => [...HOTSPOTS[branch], ...(ZONE_EXTRAS[branch][zone] ?? [])],
    [branch, zone],
  );
  const coins = useMemo(() => makeCoins(branch), [branch]);
  const zoneCoins = useMemo(() => coins.filter((c) => c.zone === zone), [coins, zone]);
  const lowPower = useLowPower();
  const [selected, setSelected] = useState<string | null>(null);
  const [pos, setPos] = useState({ x: 360, y: ROAD_Y });
  const stateRef = useRef({ x: 360, y: ROAD_Y });
  const keys = useRef<Set<string>>(new Set());
  const clicks = useRef<Record<string, number>>({});
  const visited = useRef<Set<string>>(new Set());
  // 跳跃：仅影响视觉高度，不参与碰撞（避免穿模）；落地后回到行走车道。
  const [jumpY, setJumpY] = useState(0);
  const jumpRef = useRef(0);
  const [activeCoin, setActiveCoin] = useState<Coin | null>(null);
  const [coinAnswer, setCoinAnswer] = useState<number | null>(null);
  const takenRef = useRef<Set<string>>(new Set(collectedCoins));
  const [taken, setTaken] = useState<Set<string>>(() => new Set(collectedCoins));

  const takeCoin = useCallback((coin: Coin) => {
    if (takenRef.current.has(coin.id)) return;
    takenRef.current.add(coin.id);
    setTaken(new Set(takenRef.current));
    setCoinAnswer(null);
    setActiveCoin(coin);
    playSfx('checkin');
    onCoin?.(coin.id);
  }, [onCoin]);

  /** 走到画面边缘或点按钮时切换区域，人物从新区域中央继续走。 */
  const changeZone = useCallback((nextRaw: number) => {
    const next = (nextRaw + 3) % 3;
    if (next === zoneRef.current) return;
    zoneRef.current = next;
    setZone(next);
    stateRef.current = { x: nextRaw < 0 ? W - 24 : nextRaw > 2 ? 24 : 360, y: ROAD_Y };
    setPos(stateRef.current);
    setSelected(null);
    keys.current.clear();
    setActiveCoin(null);
    setCoinAnswer(null);
    playSfx('open');
  }, []);

  const jump = useCallback(() => {
    if (jumpRef.current > 0) return;
    jumpRef.current = 1;
    playSfx('jump');
    const start = performance.now();
    const DURATION = 420;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / DURATION);
      setJumpY(Math.round(-Math.sin(p * Math.PI) * 34));
      if (p < 1) requestAnimationFrame(step);
      else { jumpRef.current = 0; setJumpY(0); }
    };
    requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    zoneRef.current = 0;
    setZone(0);
    stateRef.current = { x: 360, y: ROAD_Y };
    setPos({ x: 360, y: ROAD_Y });
    setJumpY(0);
    jumpRef.current = 0;
    setSelected(null);
    keys.current.clear();
    setActiveCoin(null);
    setCoinAnswer(null);
  }, [branch]);

  useEffect(() => {
    takenRef.current = new Set(collectedCoins);
    setTaken(new Set(collectedCoins));
  }, [collectedCoins]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'spacebar'].includes(k)) {
        keys.current.add(k === 'spacebar' ? ' ' : k);
        if (k === ' ' || k === 'spacebar') jump();
        e.preventDefault();
      }
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key === ' ' ? ' ' : e.key.toLowerCase());
    const blur = () => keys.current.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, [jump]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const STEP = 1000 / 30;
    const tick = (now: number) => {
      acc += Math.min(100, now - last);
      last = now;
      while (acc >= STEP) {
        acc -= STEP;
        const s = stateRef.current;
        const k = keys.current;
        let dx = 0;
        let dy = 0;
        if (k.has('a') || k.has('arrowleft')) dx -= 3;
        if (k.has('d') || k.has('arrowright')) dx += 3;
        if (k.has('w') || k.has('arrowup')) dy -= 3;
        if (k.has('s') || k.has('arrowdown')) dy += 3;
        if (dx || dy) {
          // 走到边缘切到相邻区域，场景中建筑与金币同步变化。
          if (dx < 0 && s.x <= 16) { changeZone(zoneRef.current - 1); continue; }
          if (dx > 0 && s.x >= W - 16) { changeZone(zoneRef.current + 1); continue; }
          const nx = Math.min(W - 14, Math.max(14, s.x + dx));
          const ny = Math.min(H - 8, Math.max(30, s.y + dy));
          // 分轴碰撞：命中障碍时沿墙滑动，而不是直接穿透或卡死。
          if (!collides(nx, ny, spots)) { s.x = nx; s.y = ny; }
          else if (!collides(nx, s.y, spots)) s.x = nx;
          else if (!collides(s.x, ny, spots)) s.y = ny;
          const near = zoneCoins.find((c) => !takenRef.current.has(c.id) && Math.abs(s.x - c.x) < 16 && Math.abs(s.y - c.y) < 24);
          if (near) takeCoin(near);
        }
      }
      setPos({ x: stateRef.current.x, y: stateRef.current.y });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [spots, zoneCoins, takeCoin, changeZone]);

  const visit = useCallback((id: string) => {
    setSelected(id);
    playSfx('confirm');
    if (!visited.current.has(id)) {
      visited.current.add(id);
      onVisit?.(id);
    }
    const spot = spots.find((s) => s.id === id);
    if (spot?.secret) {
      clicks.current[id] = (clicks.current[id] ?? 0) + 1;
      if (clicks.current[id] >= 3) {
        clicks.current[id] = 0;
        playSfx('legendary');
        onEasterEgg?.(id);
      }
    }
  }, [spots, onVisit, onEasterEgg]);

  const selectedSpot = spots.find((s) => s.id === selected);
  const coinQuestion = activeCoin ? QUIZ_BANK[activeCoin.qIndex % QUIZ_BANK.length] : null;
  const answerCoin = useCallback((idx: number) => {
    if (!activeCoin || !coinQuestion || coinAnswer !== null) return;
    setCoinAnswer(idx);
    if (idx === coinQuestion.answer) {
      playSfx('legendary');
      onCoinAnswer?.(activeCoin.id);
    } else {
      playSfx('cancel');
    }
  }, [activeCoin, coinQuestion, coinAnswer, onCoinAnswer]);
  const move = useCallback((dx: number, dy: number) => {
    if (dx < 0 && stateRef.current.x <= 16) { changeZone(zoneRef.current - 1); return; }
    if (dx > 0 && stateRef.current.x >= W - 16) { changeZone(zoneRef.current + 1); return; }
    const s = stateRef.current;
    const nx = Math.min(W - 14, Math.max(14, s.x + dx * 12));
    const ny = Math.min(H - 8, Math.max(30, s.y + dy * 12));
    if (!collides(nx, ny, spots)) { s.x = nx; s.y = ny; }
    else if (!collides(nx, s.y, spots)) s.x = nx;
    else if (!collides(s.x, ny, spots)) s.y = ny;
    setPos({ x: s.x, y: s.y });
    const near = zoneCoins.find((c) => !takenRef.current.has(c.id) && Math.abs(s.x - c.x) < 16 && Math.abs(s.y - c.y) < 24);
    if (near) takeCoin(near);
    playSfx('click');
  }, [spots, zoneCoins, takeCoin, changeZone]);

  return (
    <div className="pixel-world" data-branch={branch}>
      <div className="pixel-world__hint">
        ⌨️ {L('用 WASD / 方向键移动，空格键跳跃；点击建筑与道具查看讲解；手机用下方按钮。')}
      </div>
      <svg className="pixel-world__canvas" viewBox={`0 0 ${W} ${H}`} shapeRendering="crispEdges" role="img" aria-label={L('可交互像素场景')}>
        <SceneArt branch={branch} zone={zone} />
        <ZoneArt branch={branch} zone={zone} />
        {/* 道路 */}
        <rect x="0" y={ROAD_Y} width={W} height="14" fill="#e7d6a8" stroke="#6a5540" strokeWidth="2" />
        {spots.map((o) => (
          <g key={o.id} className={`pixel-world__spot ${selected === o.id ? 'is-selected' : ''}`}
            onClick={() => visit(o.id)} role="button" tabIndex={0}
            aria-label={tr(o.label)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); visit(o.id); } }}>
            <rect x={o.x} y={o.y} width={o.w} height={o.h} fill="transparent" />
            {selected === o.id ? (
              <g className={lowPower ? '' : 'pixel-world__marker'}>
                <rect x={o.x + o.w / 2 - 5} y={o.y - 18} width="10" height="12" fill="#ffffff" stroke="#241a35" strokeWidth="2" />
                <rect x={o.x + o.w / 2 - 2} y={o.y - 6} width="4" height="6" fill="#ffffff" />
              </g>
            ) : null}
          </g>
        ))}
        {/* 金币：走到附近自动拾取，也可直接点击；纯 SVG 像素块 */}
        {zoneCoins.map((c) => taken.has(c.id) ? null : (
          <g key={c.id} className="pixel-world__coin" role="button" tabIndex={0}
            aria-label={`${tr(COIN_TEXT.count)} ${c.id}`}
            onClick={() => takeCoin(c)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); takeCoin(c); } }}>
            <rect x={c.x - 6} y={c.y - 6} width="12" height="12" fill="#ffd166" stroke="#8a5a12" strokeWidth="2" />
            <rect x={c.x - 2} y={c.y - 3} width="4" height="6" fill="#fff3bf" />
          </g>
        ))}
        {/* 角色：脚底贴地；跳跃时整体上移 */}
        <g transform={`translate(${Math.round(pos.x)},${Math.round(pos.y + jumpY)})`} className={lowPower ? '' : 'pixel-world__actor'}>
          {jumpY !== 0 ? <ellipse cx="0" cy={2 - jumpY} rx="12" ry="4" fill="rgba(36,26,53,.22)" /> : null}
          <rect x="-7" y="-22" width="14" height="11" fill="#4a3a63" />
          <rect x="-6" y="-12" width="12" height="9" fill="#ffd166" />
          <rect x="-9" y="-9" width="4" height="6" fill="#ffd166" /><rect x="5" y="-9" width="4" height="6" fill="#ffd166" />
          <rect x="-4" y="-3" width="3" height="3" fill="#1a1024" /><rect x="1" y="-3" width="3" height="3" fill="#1a1024" />
          <rect x="-5" y="0" width="4" height="3" fill="#2a2235" /><rect x="2" y="0" width="4" height="3" fill="#2a2235" />
        </g>
      </svg>

      <div className="pixel-world__zonebar" role="group" aria-label={t('scene.zone')}>
        <button type="button" className="btn btn--sm btn--ghost" onClick={() => changeZone(zone - 1)} data-sfx="click">← {t('scene.prev')}</button>
        <span className="pixel-world__zonename">🗺️ {t('scene.zone')} {zone + 1}/3 · {tr(ZONE_LABELS[branch][zone]!)}</span>
        <button type="button" className="btn btn--sm btn--ghost" onClick={() => changeZone(zone + 1)} data-sfx="click">{t('scene.next')} →</button>
      </div>

      <div className="pixel-world__npc" role="status">
        <div className="pixel-world__npc-name">🗨️ {selectedSpot ? tr(selectedSpot.label) : tr(ZONE_LABELS[branch][zone]!)}</div>
        <p>{selectedSpot ? tr(selectedSpot.desc) : L('点击场景里的建筑、桌椅或路灯，我会告诉你它们在这里代表什么。')}</p>
      </div>

      {coinQuestion ? (
        <div className="pixel-world__coinquiz" role="status">
          <div className="pixel-world__coinquiz-head">
            🪙 {tr(COIN_TEXT.title)} · {taken.size}/{coins.length} {tr(COIN_TEXT.count)}
            <button type="button" className="btn btn--sm btn--ghost" data-sfx="cancel" onClick={() => { setActiveCoin(null); setCoinAnswer(null); }}>{tr(COIN_TEXT.close)}</button>
          </div>
          <p className="pixel-world__coinquiz-q">{tr(coinQuestion.q)}</p>
          <div className="pixel-world__coinquiz-options">
            {coinQuestion.options.map((opt, idx) => (
              <button key={idx} type="button" data-sfx="click"
                className={`btn btn--sm ${coinAnswer === null ? 'btn--ghost' : idx === coinQuestion.answer ? 'btn--primary' : coinAnswer === idx ? 'btn--ghost' : 'btn--ghost'}`}
                onClick={() => answerCoin(idx)}>{tr(opt)}</button>
            ))}
          </div>
          {coinAnswer !== null ? (
            <p className="pixel-world__coinquiz-feedback">
              {coinAnswer === coinQuestion.answer ? tr(COIN_TEXT.correct) : `${tr(COIN_TEXT.wrong)} ${tr(coinQuestion.options[coinQuestion.answer]!)}`}
              <span> · {tr(coinQuestion.explain)}</span>
            </p>
          ) : <p className="muted">{tr(COIN_TEXT.found)}</p>}
        </div>
      ) : (
        <p className="muted pixel-world__coinhint">🪙 {tr(COIN_TEXT.count)} {taken.size}/{coins.length}</p>
      )}

      <div className="pixel-world__dpad" role="group" aria-label={L('方向控制')}>
        <button type="button" onClick={() => move(0, -1)} aria-label="up" data-sfx="click">↑</button>
        <button type="button" onClick={() => move(-1, 0)} aria-label="left" data-sfx="click">←</button>
        <button type="button" onClick={() => move(0, 1)} aria-label="down" data-sfx="click">↓</button>
        <button type="button" onClick={() => move(1, 0)} aria-label="right" data-sfx="click">→</button>
        <button type="button" className="pixel-world__jump" onClick={jump} aria-label={L('跳跃')} data-sfx="click">↑ {L('跳')}</button>
      </div>
      <p className="muted pixel-world__legend">{t('game.sceneLegend')}</p>
    </div>
  );
}
