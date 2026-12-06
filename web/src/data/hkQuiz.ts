/**
 * 香港小知识题库（单选题）。
 * 所有事实均来自政府 / 官方机构公开资料，附有来源链接；答错不扣分，答对一次性奖励。
 */
import { tri, type Triple } from '../lib/i18n';

export interface QuizQuestion {
  id: string;
  q: Triple;
  options: [Triple, Triple, Triple, Triple];
  answer: number;
  /** 正确答案解析 + 小故事 */
  explain: Triple;
  source: string;
  sourceUrl: string;
}

export const QUIZ: QuizQuestion[] = [
  {
    id: 'tram-1904',
    q: tri('俗称「叮叮」的双层电车，是哪一年开始在香港岛投入服务的？', '俗稱「叮叮」的雙層電車，是哪一年開始在香港島投入服務的？', 'In which year did the double-decker "ding ding" trams start serving Hong Kong Island?'),
    options: [
      tri('1888 年', '1888 年', '1888'),
      tri('1904 年', '1904 年', '1904'),
      tri('1925 年', '1925 年', '1925'),
      tri('1949 年', '1949 年', '1949'),
    ],
    answer: 1,
    explain: tri(
      '答案是 1904 年。香港政府资料显示，双层电车自 1904 年起在港岛北岸行走，坚尼地城至筲箕湾的双程路轨约 13 公里。小故事：当年电车驶入石塘咀，带动港岛东西两侧发展，也留下了「塘西风月」的旧日记忆。今天坐上层前排，仍能看到新旧楼宇并排的街景。',
      '答案是 1904 年。香港政府資料顯示，雙層電車自 1904 年起在港島北岸行走，堅尼地城至筲箕灣的雙程路軌約 13 公里。小故事：當年電車驶入石塘咀，帶動港島東西兩側發展，也留下了「塘西風月」的舊日記憶。今天坐上層前排，仍能看到新舊樓宇並排的街景。',
      '1904. Government records show trams have run on Hong Kong Island’s north shore since then, with about 13 km of track from Kennedy Town to Shau Kei Wan. Story: the trams once reached Shek Tong Tsui, helping the island’s east and west grow together. The upper front seat still offers a view of old and new buildings side by side.',
    ),
    source: '香港政府 HK Connect · 多元共融',
    sourceUrl: 'https://www.hkconnect.gov.hk/sc/diverse.html',
  },
  {
    id: 'peak-1888',
    q: tri('山顶缆车在哪一年启用？', '山頂纜車在哪一年啟用？', 'When did the Peak Tram begin service?'),
    options: [
      tri('1888 年', '1888 年', '1888'),
      tri('1904 年', '1904 年', '1904'),
      tri('1967 年', '1967 年', '1967'),
      tri('1997 年', '1997 年', '1997'),
    ],
    answer: 0,
    explain: tri(
      '答案是 1888 年。山顶缆车连接中环花园道与太平山顶，全长约 1.4 公里。小故事：19 世纪山上已有酒店，客人上下山靠轿夫很不方便，于是有了缆车；它比港岛电车还早 16 年通车，是香港最早的公共交通「老字号」之一。',
      '答案是 1888 年。山頂纜車連接中環花園道與太平山頂，全長約 1.4 公里。小故事：19 世紀山上已有酒店，客人上下山靠轎夫很不方便，於是有了纜車；它比港島電車還早 16 年通車，是香港最早的公共交通「老字號」之一。',
      '1888. The funicular links Garden Road in Central to Victoria Peak over about 1.4 km. Story: a hilltop hotel made sedan-chair transport impractical, so a cable railway was built — 16 years before the trams, making it one of Hong Kong’s oldest public transport icons.',
    ),
    source: '香港政府 HK Connect · 多元共融',
    sourceUrl: 'https://www.hkconnect.gov.hk/sc/diverse.html',
  },
  {
    id: 'star-ferry-1880',
    q: tri('天星小轮自哪一年起开始服务？', '天星小輪自哪一年開始服務？', 'Since when has the Star Ferry been in service?'),
    options: [
      tri('1852 年', '1852 年', '1852'),
      tri('1880 年', '1880 年', '1880'),
      tri('1898 年', '1898 年', '1898'),
      tri('1904 年', '1904 年', '1904'),
    ],
    answer: 1,
    explain: tri(
      '答案是 1880 年。小故事：最初的渡海小木船被称作「哗啦哗啦」，因为船尾马达声响很大。后来九龙渡海小轮公司成立，1898 年被九龙仓收购并改名为「天星小轮」。政府资料还提到，天星小轮曾获美国旅游作家协会评为「全球十大最精彩渡轮游」之首。',
      '答案是 1880 年。小故事：最初的渡海小木船被稱作「嘩啦嘩啦」，因為船尾馬達聲響很大。後來九龍渡海小輪公司成立，1898 年被九龍倉收購並改名為「天星小輪」。政府資料還提到，天星小輪曾獲美國旅遊作家協會評為「全球十大最精彩渡輪遊」之首。',
      '1880. Story: early wooden ferries were nicknamed "wah la wah la" after their engine noise. The Kowloon Ferry Company was later acquired and renamed the Star Ferry in 1898. Government sources also cite a US travel writers’ association ranking it among the world’s top ten ferry rides.',
    ),
    source: '香港政府 HK Connect · 多元共融',
    sourceUrl: 'https://www.hkconnect.gov.hk/sc/diverse.html',
  },
  {
    id: 'palace-museum',
    q: tri('香港故宫文化博物馆于哪一年正式向公众开放？', '香港故宮文化博物館於哪一年正式向公眾開放？', 'In which year did the Hong Kong Palace Museum open to the public?'),
    options: [
      tri('2019 年', '2019 年', '2019'),
      tri('2021 年', '2021 年', '2021'),
      tri('2022 年', '2022 年', '2022'),
      tri('2024 年', '2024 年', '2024'),
    ],
    answer: 2,
    explain: tri(
      '答案是 2022 年。博物馆于 2022 年 6 月举行开幕典礼，同年 7 月 2 日正式开放。小故事：它是西九文化区与故宫博物院的合作项目，建筑有三个面向不同方位的中庭，设计回应了紫禁城的中轴线概念；馆内九个展览厅从香港角度讲述故宫文化。',
      '答案是 2022 年。博物館於 2022 年 6 月舉行開幕典禮，同年 7 月 2 日正式開放。小故事：它是西九文化區與故宮博物院的合作項目，建築有三個面向不同方位的中庭，設計回應了紫禁城的中軸線概念；館內九個展覽廳從香港角度講述故宮文化。',
      '2022. The opening ceremony was in June and public admission began on 2 July. Story: a collaboration between the West Kowloon Cultural District Authority and the Palace Museum, its three atria echo the axial layout of the Forbidden City, and nine galleries tell the story from a Hong Kong perspective.',
    ),
    source: '香港故宫文化博物馆官方新闻稿',
    sourceUrl: 'https://www.hkpm.org.hk/sc/about/press-release/hong-kong-palace-museum-celebrates-official-opening',
  },
  {
    id: 'ngong-ping',
    q: tri('昂坪 360 缆车全长约多少公里？', '昂坪 360 纜車全長約多少公里？', 'Approximately how long is the Ngong Ping 360 cable car?'),
    options: [
      tri('1.4 公里', '1.4 公里', '1.4 km'),
      tri('3 公里', '3 公里', '3 km'),
      tri('5.7 公里', '5.7 公里', '5.7 km'),
      tri('13 公里', '13 公里', '13 km'),
    ],
    answer: 2,
    explain: tri(
      '答案是约 5.7 公里。政府资料称昂坪 360 是亚洲最长的双缆索空中缆车旅程之一，从东涌前往大屿山昂坪市集，天坛大佛也坐落于此。小故事：坐缆车跨过机场与山海之间的山谷，是很多游客第一次认识大屿山的方式。',
      '答案是約 5.7 公里。政府資料稱昂坪 360 是亞洲最長的雙纜索空中纜車旅程之一，從東涌前往大嶼山昂坪市集，天壇大佛也坐落於此。小故事：坐纜車跨過機場與山海之間的山谷，是很多遊客第一次認識大嶼山的方式。',
      'About 5.7 km. Government sources describe it as one of Asia’s longest bicable gondola rides, running from Tung Chung to Ngong Ping Village, where the Big Buddha sits. Story: crossing the valley between the airport and the hills is many visitors’ first glimpse of Lantau.',
    ),
    source: '香港政府 HK Connect · 多元共融',
    sourceUrl: 'https://www.hkconnect.gov.hk/sc/diverse.html',
  },
  {
    id: 'heritage-count',
    q: tri('截至 2024 年 10 月，香港共有多少项法定古迹？', '截至 2024 年 10 月，香港共有多少項法定古蹟？', 'As of October 2024, how many statutory monuments does Hong Kong have?'),
    options: [
      tri('22 项', '22 項', '22'),
      tri('76 项', '76 項', '76'),
      tri('136 项', '136 項', '136'),
      tri('200 项', '200 項', '200'),
    ],
    answer: 2,
    explain: tri(
      '答案是 136 项。香港政府资料还提到，全港有 22 个项目获得联合国教科文组织亚太区文化遗产保护奖。小故事：中区有几条文物径，旧最高法院外观（建于 1912 年，现为终审法院大楼）和圣约翰座堂都在步行范围内，适合安排一段慢走的「建筑散步」。',
      '答案是 136 項。香港政府資料還提到，全港有 22 個項目獲得聯合國教科文組織亞太區文化遺產保護獎。小故事：中區有幾條文物徑，舊最高法院外觀（建於 1912 年，現為終審法院大樓）和聖約翰座堂都在步行範圍內，適合安排一段慢走的「建築散步」。',
      '136. Government data also notes 22 UNESCO Asia-Pacific heritage awards. Story: Central has heritage trails; the former Supreme Court façade (1912, now the Court of Final Appeal) and St John’s Cathedral are within walking distance — ideal for a slow architecture walk.',
    ),
    source: '香港政府 HK Connect · 多元共融',
    sourceUrl: 'https://www.hkconnect.gov.hk/sc/diverse.html',
  },
];
