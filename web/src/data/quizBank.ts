/**
 * 香港小知识题库（约 300 题）。
 *
 * 数据设计：100 条核心事实（每条含中英问题、答案、解析小故事与官方来源），
 * 由 buildQuizBank() 生成三类题目，合计约 300 题：
 *   1. single  单选：给出问题，四选一；
 *   2. judge   判断：给出陈述，判断对错；
 *   3. reverse 反向：给出答案，反选对应问题（刷题变体）。
 *
 * 事实来源均为政府 / 官方机构公开页面；story 为便于理解的小故事，非考试依据。
 */
import { tri, triple, type Triple } from '../lib/i18n';

export type QuizCategory = 'history' | 'geo' | 'transport' | 'culture' | 'food' | 'life';
export type QuizType = 'single' | 'judge' | 'reverse';

export interface QuizQuestion {
  id: string;
  cat: QuizCategory;
  type: QuizType;
  q: Triple;
  options: Triple[];
  answer: number;
  explain: Triple;
  source: string;
  sourceUrl: string;
}

export const CATEGORIES: { id: QuizCategory; label: Triple; icon: string }[] = [
  { id: 'history', label: tri('历史沿革', '歷史沿革', 'History'), icon: '🏛' },
  { id: 'geo', label: tri('地理风貌', '地理風貌', 'Geography'), icon: '⛰' },
  { id: 'transport', label: tri('交通工具', '交通工具', 'Transport'), icon: '🚋' },
  { id: 'culture', label: tri('文化习俗', '文化習俗', 'Culture'), icon: '🎭' },
  { id: 'food', label: tri('饮食滋味', '飲食滋味', 'Food'), icon: '🥟' },
  { id: 'life', label: tri('生活常识', '生活常識', 'Daily life'), icon: '💡' },
];

export const TYPES: { id: QuizType; label: Triple }[] = [
  { id: 'single', label: tri('单选题', '單選題', 'Single choice') },
  { id: 'judge', label: tri('判断题', '判斷題', 'True or false') },
  { id: 'reverse', label: tri('反向题', '反向題', 'Reverse choice') },
];

interface Fact {
  id: string;
  cat: QuizCategory;
  qZh: string; qEn: string;
  aZh: string; aEn: string;
  storyZh: string; storyEn: string;
  src: number;
}

const SRC = [
  { name: '香港政府一站通 · 认识香港', url: 'https://www.gov.hk/sc/about/hongkong/' },
  { name: '香港政府 HK Connect · 多元共融', url: 'https://www.hkconnect.gov.hk/sc/diverse.html' },
  { name: '香港旅游发展局 · Discover Hong Kong', url: 'https://www.discoverhongkong.com/sc/' },
  { name: '香港运输署', url: 'https://www.td.gov.hk/sc/' },
  { name: '香港天文台', url: 'https://www.hko.gov.hk/sc/' },
  { name: '香港文化博物馆', url: 'https://www.heritagemuseum.gov.hk/' },
  { name: '香港教育局', url: 'https://www.edb.gov.hk/sc/' },
  { name: '渔农自然护理署', url: 'https://www.afcd.gov.hk/tc_chi/' },
  { name: '香港国际机场', url: 'https://www.hongkongairport.com/sc/' },
  { name: '港铁公司', url: 'https://www.mtr.com.hk/ch/customer/main/index.html' },
];

/** 100 条核心事实：id | 分类 | 中文问题 | 英文问题 | 中文答案 | 英文答案 | 中文小故事 | 英文小故事 | 来源序号 */
const FACTS_TSV = String.raw`
f001|history|香港在哪一年正式开埠？|In which year was Hong Kong established as a colony?|1842 年|1842|1842 年《南京条约》签订后，香港岛被割让，香港由此开埠，逐步成为转口贸易港。|After the Treaty of Nanking in 1842, Hong Kong Island was ceded and developed into a trading port.|0
f002|history|《南京条约》割让的是哪一处地方？|What territory was ceded under the Treaty of Nanking?|香港岛|Hong Kong Island|条约签订于 1842 年，割让的是香港岛；九龙半岛与New Territories分别是后来才纳入的。|Signed in 1842, it ceded Hong Kong Island; Kowloon and the New Territories came later.|0
f003|history|《北京条约》割让九龙半岛南部是在哪一年？|In which year was southern Kowloon ceded under the Convention of Peking?|1860 年|1860|1860 年的《北京条约》把九龙半岛南部（今尖沙咀一带）割让给英国。|The 1860 Convention of Peking ceded southern Kowloon, today’s Tsim Sha Tsui area.|0
f004|history|新界租借的年期是多少年？|For how many years was the New Territories leased?|99 年|99 years|1898 年《展拓香港界址专条》租借新界，为期 99 年，到 1997 年届满。|The 1898 Convention for the Extension of Hong Kong Territory leased the New Territories for 99 years, expiring in 1997.|0
f005|history|香港回归祖国是在哪一天？|On what date did Hong Kong return to China?|1997 年 7 月 1 日|1 July 1997|1997 年 7 月 1 日，中华人民共和国恢复对香港行使主权，香港特别行政区成立。|On 1 July 1997, China resumed the exercise of sovereignty and the HKSAR was established.|0
f006|history|香港日占时期结束于哪一年？|In which year did the Japanese occupation of Hong Kong end?|1945 年|1945|1941 年 12 月日军占领香港，1945 年 8 月日本投降后香港重光。|Japan occupied Hong Kong in December 1941; the occupation ended with Japan’s surrender in August 1945.|0
f007|history|《中华人民共和国香港特别行政区基本法》颁布于哪一年？|In which year was the Basic Law of the HKSAR promulgated?|1990 年|1990|基本法于 1990 年 4 月 4 日颁布，为「一国两制」提供法律框架。|The Basic Law was promulgated on 4 April 1990, providing the legal framework for “One Country, Two Systems”.|0
f008|history|香港大学创立于哪一年？|In which year was the University of Hong Kong founded?|1911 年|1911|香港大学于 1911 年成立，是香港历史最悠久的大学。|Founded in 1911, HKU is Hong Kong’s oldest university.|6
f009|history|香港中文大学创立于哪一年？|In which year was the Chinese University of Hong Kong founded?|1963 年|1963|香港中文大学于 1963 年成立，采用书院制与双语教学。|CUHK was founded in 1963, with a college system and bilingual teaching.|6
f010|history|香港科技大学创立于哪一年？|In which year was HKUST founded?|1991 年|1991|香港科技大学于 1991 年成立，以科研与工程教育见称。|HKUST was founded in 1991 and is known for research and engineering.|6
f011|history|香港故宫文化博物馆于哪一年正式开放？|In which year did the Hong Kong Palace Museum open to the public?|2022 年|2022|香港故宫文化博物馆于 2022 年 7 月 2 日正式向公众开放，位于西九文化区。|The Hong Kong Palace Museum opened on 2 July 2022 in the West Kowloon Cultural District.|1
f012|history|香港天文台成立于哪一年？|In which year was the Hong Kong Observatory founded?|1883 年|1883|香港天文台于 1883 年成立，负责天气观测与热带气旋警告。|The Hong Kong Observatory was founded in 1883 for weather and typhoon warnings.|4
f013|history|香港第一位特别行政区行政长官是谁？|Who was the first Chief Executive of the HKSAR?|董建华|Tung Chee-hwa|董建华于 1997 年出任香港特别行政区首任行政长官。|Tung Chee-hwa became the first Chief Executive of the HKSAR in 1997.|0
f014|history|香港最高法院旧址现为哪座建筑？|What building now occupies the old Supreme Court site?|终审法院大楼|Court of Final Appeal building|旧最高法院建于 1912 年，现为香港终审法院所在地，是中环文物径的一站。|Built in 1912, the former Supreme Court now houses the Court of Final Appeal on the Central Heritage Trail.|5
f015|history|香港法定古迹数量在 2024 年约为多少项？|About how many statutory monuments were there in Hong Kong in 2024?|约 136 项|about 136|截至 2024 年，香港有约 136 项法定古迹，另有 22 个项目获联合国教科文组织亚太区文化遗产保护奖。|As of 2024, Hong Kong had about 136 statutory monuments and 22 UNESCO Asia-Pacific heritage awards.|1
f016|history|香港的市花是哪一种花？|Which flower is Hong Kong’s city flower?|紫荆花|Bauhinia|洋紫荆于 1965 年被定为香港市花，也出现在香港区旗与区徽上。|The bauhinia was named city flower in 1965 and appears on the regional flag and emblem.|0
f017|history|香港回归前 last 一任港督是谁？|Who was the last British governor of Hong Kong?|彭定康|Chris Patten|彭定康是第 28 任、也是最后一任港督，任期至 1997 年 6 月 30 日。|Chris Patten was the 28th and last British governor, serving until 30 June 1997.|0
f018|history|香港哪一年成为联合国教科文组织「创意城市」文学之城？|In which year did Hong Kong join UNESCO’s Creative Cities Network as a City of Literature?|2022 年|2022|香港于 2022 年获评「文学之城」，加入联合国教科文组织创意城市网络。|Hong Kong was designated a UNESCO City of Literature in 2022.|2
f019|geo|香港主要由哪三大部分组成？|What are the three main parts of Hong Kong?|香港岛、九龙、新界|Hong Kong Island, Kowloon, New Territories|香港由香港岛、九龙半岛和新界三大部分组成，另有二百多个岛屿。|Hong Kong comprises Hong Kong Island, Kowloon and the New Territories, plus over 200 islands.|0
f020|geo|香港最高峰是哪一座？|What is the highest peak in Hong Kong?|大帽山|Tai Mo Shan|大帽山海拔约 957 米，是香港最高峰；山顶常有云雾，冬季偶有结霜。|Tai Mo Shan rises to about 957 m and is Hong Kong’s highest peak, often wrapped in cloud.|8
f021|geo|香港面积最大的岛屿是哪一个？|Which is the largest island of Hong Kong?|大屿山|Lantau Island|大屿山面积比香港岛更大，昂坪 360、天坛大佛与香港国际机场都在这里。|Lantau is larger than Hong Kong Island and hosts Ngong Ping 360, the Big Buddha and the airport.|2
f022|geo|香港共有大约多少个行政区？|How many administrative districts does Hong Kong have?|18 个|18|香港分为 18 个行政区，涵盖香港岛、九龙和新界各区。|Hong Kong has 18 administrative districts across the island, Kowloon and the New Territories.|0
f023|geo|香港与深圳之间的主要界河是哪一条？|Which river forms the main boundary between Hong Kong and Shenzhen?|深圳河|Sham Chun River|深圳河是香港与新界北部与深圳之间的主要界河。|The Sham Chun (Shenzhen) River forms the main boundary between Hong Kong and Shenzhen.|0
f024|geo|西贡哪一地点获列为世界地质公园？|Which Sai Kung site is part of a UNESCO Global Geopark?|西贡火山岩园区|Sai Kung Volcanic Rock Region|香港地质公园的西贡火山岩园区以六角形岩柱闻名，获列入世界地质公园网络。|The Sai Kung Volcanic Rock Region is known for hexagonal columns and forms part of a UNESCO Global Geopark.|7
f025|geo|米埔湿地属于哪项国际公约的湿地？|Under which international convention is Mai Po Wetland designated?|《拉姆萨尔公约》|Ramsar Convention|米埔和内后海湾湿地于 1995 年列入《拉姆萨尔公约》国际重要湿地名录，是候鸟栖息地。|Mai Po and Inner Deep Bay were designated a Ramsar wetland in 1995, a haven for migratory birds.|7
f026|geo|天坛大佛位于哪里？|Where is the Big Buddha located?|大屿山昂坪|Ngong Ping, Lantau|天坛大佛坐落于大屿山昂坪，建于宝莲禅寺旁，需登上 268 级台阶。|The Big Buddha stands at Ngong Ping on Lantau, beside the Po Lin Monastery, reached by 268 steps.|2
f027|geo|香港最著名的海港是哪一个？|Which is Hong Kong’s most famous harbour?|维多利亚港|Victoria Harbour|维多利亚港两岸是中环与尖沙咀，以夜景和「幻彩咏香江」灯光秀闻名。|Victoria Harbour lies between Central and Tsim Sha Tsui, famous for its night skyline and light show.|2
f028|geo|长洲最著名的传统节庆是哪一个？|Which traditional festival is Lantau… sorry, Cheung Chau famous for?|太平清醮|Cheung Chau Bun Festival|长洲太平清醮有飘色巡游和抢包山，吸引大量市民和游客。|The Cheung Chau Bun Festival features floating parades and bun-snatching, drawing big crowds.|5
f029|geo|香港岛最高的山峰是哪一座？|What is the highest peak on Hong Kong Island?|太平山（扯旗山）|Victoria Peak|太平山高约 552 米，山顶缆车可直达，是欣赏维港景色的经典地点。|Victoria Peak is about 552 m high and reachable byPeak Tram for harbour views.|2
f030|geo|南丫岛以什么自然风貌闻名？|What is Lamma Island known for?|海边村落与远足径|Seaside villages and hiking trails|南丫岛保留渔村风貌，有榕树湾、索罟湾和家乐径，适合慢游。|Lamma retains fishing-village charm with Yung Shue Wan, Sok Kwu Wan and family walks.|2
f031|geo|香港海岸线总长度大约是多少？|Approximately how long is Hong Kong’s coastline?|约 800 公里|about 800 km|香港海岸线曲折，全长约 800 公里，形成众多海湾和避风塘。|Hong Kong’s indented coastline stretches about 800 km, with many bays and typhoon shelters.|0
f032|geo|香港的三个主要离岛是哪些？|Which are three major outlying islands of Hong Kong?|大屿山、长洲、南丫岛|Lantau, Cheung Chau, Lamma|大屿山、长洲和南丫岛是热门离岛，各有缆车、节庆与渔村风貌。|Lantau, Cheung Chau and Lamma are popular outlying islands with cable cars, festivals and fishing villages.|2
f033|geo|香港湿地公园位于哪个区？|In which district is Hong Kong Wetland Park?|元朗区天水围|Tin Shui Wai, Yuen Long|香港湿地公园位于天水围，展示米埔湿地的生态与候鸟。|Hong Kong Wetland Park in Tin Shui Wai showcases the ecology of Mai Po and migratory birds.|7
f034|geo|香港最高的大楼是？|What is the tallest building in Hong Kong?|香港环球贸易广场（ICC）|International Commerce Centre (ICC)|环球贸易广场高约 484 米，是香港最高建筑，位于西九龙。|The ICC stands about 484 m tall in West Kowloon and is Hong Kong’s tallest building.|2
f035|geo|香港哪个地区以「天空之镜」般的滩涂闻名？|Which area is known for its “mirror-like” tidal flats?|香港湿地公园一带|Tin Shui Wai wetlands|天水围一带的湿地在退潮时水面如镜，是观鸟和摄影热点。|The wetlands near Tin Shui Wai reflect the sky at low tide, popular for birdwatching and photos.|7
f036|transport|俗称「叮叮」的电车在哪一年开始服务？|In which year did the “ding ding” trams start service?|1904 年|1904|双层电车自 1904 年起在港岛北岸行驶，路轨约 13 公里。|Trams have run on Hong Kong Island’s north shore since 1904, with about 13 km of track.|1
f037|transport|山顶缆车在哪一年启用？|In which year did the Peak Tram open?|1888 年|1888|山顶缆车于 1888 年通车，全长约 1.4 公里，是香港最古老的公共交通之一。|The Peak Tram opened in 1888, running about 1.4 km and among Hong Kong’s oldest public transport.|1
f038|transport|天星小轮自哪一年起开始服务？|Since when has the Star Ferry been in service?|1880 年|1880|天星小轮于 1880 年开始服务，1898 年改用现名，连接中环与尖沙咀。|The Star Ferry began in 1880, took its present name in 1898, and links Central and Tsim Sha Tsui.|1
f039|transport|昂坪 360 缆车全长约多少公里？|Approximately how long is the Ngong Ping 360 cable car?|约 5.7 公里|about 5.7 km|昂坪 360 从东涌到昂坪，全长约 5.7 公里，可远眺大屿山与机场。|Ngong Ping 360 runs about 5.7 km from Tung Chung to Ngong Ping, overlooking Lantau and the airport.|2
f040|transport|香港地铁（港铁）于哪一年首次通车？|In which year did the MTR first open?|1979 年|1979|港铁于 1979 年通车，首条线路为观塘线，从此改变市民出行方式。|The MTR opened in 1979 with the Kwun Tong line, transforming daily travel.|9
f041|transport|八达通卡于哪一年推出？|In which year was the Octopus card launched?|1997 年|1997|八达通于 1997 年推出，最初用于公共交通，后来扩展到零售与门禁。|Octopus launched in 1997 for public transport, later expanding to retail and access.|3
f042|transport|香港国际机场于哪一年启用？|In which year did Hong Kong International Airport open?|1998 年|1998|香港国际机场于 1998 年启用，位于赤鱲角，取代启德机场。|HKIA opened in 1998 at Chek Lap Kok, replacing Kai Tak Airport.|8
f043|transport|青马大桥于哪一年通车？|In which year did the Tsing Ma Bridge open?|1997 年|1997|青马大桥于 1997 年通车，连接青衣与马湾，是通往机场的重要通道。|The Tsing Ma Bridge opened in 1997, linking Tsing Yi and Ma Wan en route to the airport.|3
f044|transport|港珠澳大桥于哪一年正式通车？|In which year did the Hong Kong-Zhuhai-Macao Bridge open?|2018 年|2018|港珠澳大桥于 2018 年通车，连接香港、珠海与澳门，车程大幅缩短。|The HZMB opened in 2018, linking Hong Kong, Zhuhai and Macao.|3
f045|transport|广深港高铁香港西九龙站于哪一年投入服务？|In which year did the Hong Kong West Kowloon high-speed rail station open?|2018 年|2018|西九龙站于 2018 年投入服务，乘客可在站内完成一地两检。|West Kowloon Station opened in 2018, with co-location immigration checks in one building.|9
f046|transport|香港的士按颜色分区，市区的士是什么颜色？|What colour are urban taxis in Hong Kong?|红色|Red|红色的是市区的士，可行走大部分地区；绿色为新界的士，蓝色为大屿山的士。|Red taxis serve urban areas; green serve the New Territories and blue serve Lantau.|3
f047|transport|香港车辆靠哪一边行驶？|Which side of the road do vehicles drive on in Hong Kong?|靠左|On the left|香港沿用靠左行驶，与英国传统一致；过马路时请先看右边来车。|Hong Kong drives on the left, a British legacy; look right first when crossing.|3
f048|transport|香港双层巴士上层前排通常被称为什么位置？|What is the front upper-deck seat of a double-decker bus called?|「驾驶舱」视角|“Driver’s view” seat|坐双层巴士上层前排，视野开阔，很多游客专程体验这道「移动观景台」。|The front upper seat offers a panoramic view, a favourite “mobile lookout” for visitors.|2
f049|transport|香港的公共小巴分为哪两类？|What are the two types of public light buses in Hong Kong?|红色小巴与绿色小巴|Red and green minibuses|绿色小巴有固定路线和票价，红色小巴路线较弹性。|Green minibuses run fixed routes and fares; red minibuses are more flexible.|3
f050|transport|乘坐港铁时，票价优惠常用的卡是？|Which card is commonly used for MTR fare concessions?|八达通|Octopus|八达通可用于港铁、巴士、渡轮和零售，设有「港铁票价优惠」等机制。|Octopus works on MTR, buses, ferries and shops, with fare concession schemes.|9
f051|culture|粤剧在哪一年列入联合国教科文组织人类非遗代表作名录？|In which year was Cantonese opera inscribed on UNESCO’s intangible heritage list?|2009 年|2009|粤剧于 2009 年列入人类非物质文化遗产代表作名录，香港是重要传承地之一。|Cantonese opera was inscribed in 2009, with Hong Kong as a key centre of preservation.|5
f052|culture|长洲太平清醮最具代表性的活动是什么？|What is the signature event of the Cheung Chau Bun Festival?|抢包山|Bun snatching|抢包山在午夜举行，参赛者攀上包山塔摘取平安包，祈求消灾。|Bun snatching takes place at midnight as climbers scale towers to take lucky buns.|5
f053|culture|大坑舞火龙是香港哪个传统节日的活动？|Which festival features the Tai Hang dragon dance?|中秋节|Mid-Autumn Festival|大坑舞火龙在中秋节期间举行，已有百多年历史，火龙插满线香。|The Tai Hang fire dragon dance takes place at Mid-Autumn, a century-old tradition with incense sticks.|5
f054|culture|香港人端午节常吃的应节食品是什么？|What food is commonly eaten at the Dragon Boat Festival in Hong Kong?|粽子|Rice dumplings (zongzi)|端午节吃粽子、看龙舟，是香港家庭常见的节日安排。|Families eat zongzi and watch dragon boat races during the Dragon Boat Festival.|5
f055|culture|香港法定假期中，纪念抗战胜利的节日是？|Which public holiday commemorates victory over Japan?|抗战胜利纪念日|Victory over Japan Day|抗战胜利纪念日为 8 月 15 日，提醒市民铭记历史。|Victory over Japan Day falls on 15 August, reminding people of history.|0
f056|culture|香港书展每年通常在哪个会展场地举行？|Where is the annual Hong Kong Book Fair usually held?|香港会议展览中心|Hong Kong Convention and Exhibition Centre|香港书展每年 7 月在湾仔会展中心举行，是本地大型文化盛事。|The Hong Kong Book Fair is held each July at the HKCEC in Wan Chai.|2
f057|culture|香港电影中的「武侠片」以哪位导演最为人称道？|Which director is celebrated for Hong Kong wuxia films?|李安（及其他导演）|Ang Lee (among others)|李安以《卧虎藏龙》把华语武侠电影带向国际；香港也有众多武侠片经典。|Ang Lee brought wuxia cinema to global audiences with “Crouching Tiger, Hidden Dragon”.|5
f058|culture|香港的「庙街」以什么闻名？|What is Temple Street famous for?|夜市与平民美食|Night market and street food|庙街夜市有算命摊、唱片店和煲仔饭档，是香港市井文化的代表。|Temple Street night market has fortune tellers, record shops and claypot rice stalls.|2
f059|culture|香港茶餐厅特有的饮料「鸳鸯」是什么？|What is “Yuen Yeung” in a Hong Kong cha chaan teng?|咖啡混奶茶|Coffee mixed with milk tea|鸳鸯是咖啡与奶茶的混合饮品，茶餐厅的经典发明。|Yuen Yeung blends coffee and milk tea, a classic cha chaan teng invention.|2
f060|culture|香港人过年时常说的祝福语「恭喜发财」通常配什么动作？|What gesture often accompanies “Kung Hei Fat Choi”?|拱手作揖|Cupped-hand salute|拜年时拱手作揖、说「恭喜发财」，长辈会给利是。|People cup their hands in a salute, say the greeting, and elders give red packets.|5
f061|culture|香港的「凉茶」被列入哪一级别的非物质文化遗产？|At what level is herbal tea (leong cha) recognised as intangible heritage?|国家级|National level|凉茶配制技艺列入国家级非物质文化遗产名录，有清热祛湿等传统用途。|Herbal tea preparation is listed as national intangible cultural heritage.|5
f062|culture|香港的「大坑舞火龙」使用什么材料制作火龙？|What is the Tai Hang fire dragon made of?|稻草与线香|Straw and incense sticks|火龙以稻草扎成，插上点燃的线香，舞动时火光闪烁。|The dragon is made of straw and studded with lit incense sticks.|5
f063|culture|香港「天后诞」主要纪念哪位人物？|Who is commemorated at the Tin Hau Festival?|天后（妈祖）|Tin Hau (Mazu)|天后诞纪念海上守护神天后，渔民会巡游供奉，祈求风平浪静。|The festival honours Tin Hau, guardian of seafarers, with processions and prayers.|5
f064|culture|香港「抢包山」比赛中的平安包象征什么？|What do the lucky buns symbolise in bun snatching?|平安与福气|Peace and good fortune|平安包上印有「平安」二字，抢到象征好运与祝福。|The buns bear the word “peace”; catching one symbolises good luck.|5
f065|culture|香港电影金像奖每年大致在什么季节颁发？|In which season are the Hong Kong Film Awards usually held?|春季（约四月）|Spring (around April)|香港电影金像奖通常在每年四月举行，表彰本地电影成就。|The Hong Kong Film Awards are usually held in April, celebrating local cinema.|5
f066|culture|香港的「舞狮」在什么场合最常见？|On what occasions is lion dancing most common in Hong Kong?|春节与开业庆典|Chinese New Year and shop openings|春节、新店开业和节庆常有舞狮采青，寓意吉祥。|Lion dances mark Chinese New Year, new shop openings and festivals.|5
f067|culture|香港「维多利亚港」的夜景灯光秀叫什么？|What is the name of the harbour’s nightly light show?|幻彩咏香江|A Symphony of Lights|「幻彩咏香江」每晚在维港两岸上演，是全球大型灯光音乐汇演之一。|A Symphony of Lights lights up both harbour sides each night.|2
f068|culture|香港的公共图书馆由哪个部门管理？|Which department manages public libraries in Hong Kong?|康乐及文化事务署（康文署）|Leisure and Cultural Services Department (LCSD)|康文署管理香港公共图书馆系统与多项文化设施。|LCSD manages Hong Kong’s public library system and cultural venues.|6
f069|culture|香港「非遗」资料库中，「全真道堂科仪」属于哪类？|In which category is “Quanzhen Taoist ritual” listed in HK’s intangible heritage inventory?|仪式与节庆|Rituals and festivals|全真道堂科仪属香港非物质文化遗产清单中的仪式与节庆类别。|Quanzhen Taoist ritual appears under rituals and festivals in the inventory.|5
f070|culture|香港的「叮叮车」名称来自什么声音？|Where does the tram’s “ding ding” nickname come from?|车头的铃声|The bell sound at the front|电车行进时会响铃提醒行人，因此被称为「叮叮车」。|The tram rings a bell to warn pedestrians, hence the nickname.|1
f071|food|香港茶餐厅的「菠萝油」是什么？|What is a “pineapple bun with butter” in Hong Kong?|菠萝包夹冷黄油|Sweet bun with cold butter|菠萝包表面有酥皮，出炉后夹一片冷黄油，冷热交融是经典吃法。|A sweet crusty bun sliced and filled with cold butter, a much-loved local treat.|2
f072|food|「丝袜奶茶」的 name 来源于什么？|What does “silk-stocking milk tea” refer to?|过滤茶汤的棉纱袋|The cotton filter bag|奶茶反复用棉纱袋过滤，茶汤幼滑，因滤袋像丝袜而得名。|The tea is strained repeatedly through a cotton bag, giving a smooth texture.|2
f073|food|香港人吃早茶时常说的「一盅两件」指什么？|What does “one pot, two pieces” mean at dim sum?|一盅茶加两笼点心|A pot of tea with two dim sum dishes|「一盅两件」是港式早茶的经典搭配：一盅茶、两样点心。|It means a pot of tea and two dim sum items, a classic Cantonese breakfast.|2
f074|food|云吞面中的「云吞」指的是什么？|What is “wonton” in wonton noodles?|猪肉虾肉馅的面饺|Pork and shrimp dumplings|云吞是薄皮包猪肉虾肉的饺子上汤，配碱水面条。|Wontons are thin-skinned pork and shrimp dumplings served in soup with noodles.|2
f075|food|香港烧味中常见的「烧鹅」以哪个地区的最著名？|Which area is famous for roasted goose in Hong Kong?|深井|Sham Tseng|深井烧鹅以果木烤制、皮脆肉嫩闻名，是香港烧味的代表。|Sham Tseng is famed for wood-fired roasted goose with crisp skin.|2
f076|food|「煲仔饭」中的「仔」指的是什么？|What does “zai” mean in claypot rice?|小锅（瓦煲）|Small clay pot|煲仔饭用小瓦煲把米与配料一同煲熟，锅底有香脆饭焦。|Claypot rice is cooked in a small pot, forming a crisp rice crust at the base.|2
f077|food|香港「车仔面」的特色是什么？|What is the signature of “che zai” noodles?|自选配料与汤底|Choose-your-own toppings and broth|车仔面可自择面条、配料和汤底，价格亲民，是地道街头美食。|Diners choose noodles, toppings and broth, an affordable street food.|2
f078|food|香港街头常见的「鱼蛋」主要材料是什么？|What are fish balls mainly made of?|鱼肉与淀粉|Fish paste and starch|鱼蛋由鱼肉打成胶再搓成球，常配咖喱汁，是香港街头小吃代表。|Fish balls are made from fish paste and starch, often served with curry sauce.|2
f079|food|「杨枝甘露」的主要水果材料是什么？|What fruits are central to mango pomelo sago?|芒果与柚子|Mango and pomelo|杨枝甘露以芒果、柚子和西米做成，是港式甜品的经典。|Mango pomelo sago combines mango, pomelo and sago, a classic Hong Kong dessert.|2
f080|food|香港「蛋挞」的酥皮版本通常称为什么？|What is the flaky version of Hong Kong egg tarts called?|酥皮蛋挞|Flaky-crust egg tart|港式蛋挞有牛油酥皮与忌廉皮两种，酥皮蛋挞层次分明。|Hong Kong egg tarts come with flaky butter crust or shortcrust; the flaky one has distinct layers.|2
f081|food|香港「肠粉」的主要原料是什么？|What is the main ingredient of rice noodle rolls?|米浆|Rice batter|肠粉由米浆蒸成薄片卷起，配酱油、芝麻酱或辣酱。|Rice noodle rolls are steamed from rice batter and served with sauces.|2
f082|food|香港粥品中，「艇仔粥」最初源自哪里？|Where did “boat congee” originate?|水上人家（疍家）|Boat dwellers (Tanka)|艇仔粥源自水上人家在艇上熬煮的粥，配料丰富，后来上岸经营。|Boat congee began with boat dwellers, who cooked rice gruel on their boats.|2
f083|food|香港「大排档」通常指什么？|What is a “dai pai dong” in Hong Kong?|露天街头食档|Open-air street food stall|大排档是露天熟食档，现炒现吃，是中环和深水埗的街头饮食文化。|Dai pai dongs are open-air cooked-food stalls, a street-food tradition.|2
f084|food|港式「鸳鸯」中除了咖啡还有什么？|Besides coffee, what is in Yuen Yeung?|奶茶|Milk tea|鸳鸯结合咖啡的香与奶茶的滑，冷热皆宜。|Yuen Yeung blends the aroma of coffee with smooth milk tea, hot or iced.|2
f085|food|香港「糖水」一般在一天中的什么时候食用？|When is tong sui usually eaten in Hong Kong?|饭後或夜晚甜品时段|After dinner or late evening|糖水是港人饭后的甜品，如绿豆沙、芝麻糊、杨枝甘露。|Tong sui is a sweet soup dessert after meals, such as mung bean or sesame paste.|2
f086|life|香港的紧急求助电话号码是多少？|What is the emergency number in Hong Kong?|999|999|香港的紧急电话是 999，可接通警察、消防和救护服务。|Dial 999 for police, fire and ambulance services in Hong Kong.|0
f087|life|香港的一般供电电压是多少？|What is the standard voltage in Hong Kong?|220 伏特|220 volts|香港使用 220 伏特、50 赫兹交流电，插座多为英式三脚。|Hong Kong uses 220 V, 50 Hz AC, with British-style three-pin sockets.|0
f088|life|香港法定的饮酒年龄下限是多少岁？|What is the legal drinking age in Hong Kong?|18 岁|18|在香港，18 岁及以上人士可购买及饮用酒精饮品。|In Hong Kong, people aged 18 or above may buy and drink alcohol.|0
f089|life|香港的士司机在车内必须展示什么？|What must taxi drivers display inside the vehicle?|司机证与咪表|Driver’s permit and meter|香港的士须展示司机证，并使用咪表按里程收费。|Taxi drivers must display their permit and use a fare meter.|3
f090|life|香港天文台发出八号烈风或暴风信号代表什么？|What does the No. 8 tropical cyclone signal mean?|烈风或暴风显著影响香港|Gale or storm expected to affect Hong Kong|八号风球表示烈风或暴风会显著影响香港，学校停课、部分交通暂停。|Signal No. 8 means gale or storm force winds will significantly affect Hong Kong.|4
f091|life|香港的黄色暴雨警告表示什么？|What does the yellow rainstorm warning mean?|广泛大雨可能引发洪涝|Widespread heavy rain may cause flooding|黄色暴雨警告表示广泛地区有大雨，市民应留意积水与交通。|A yellow rainstorm warning indicates widespread heavy rain and possible flooding.|4
f092|life|香港天文台的热带气旋警告信号中，最高级别是几号？|What is the highest tropical cyclone warning signal in Hong Kong?|十号|No. 10|十号飓风信号是最高级别，代表飓风风力预计影响香港。|Signal No. 10 is the highest, indicating hurricane-force winds.|4
f093|life|香港公共场所全面禁烟从哪一年开始分阶段实施？|In which year did Hong Kong begin phased smoking bans in indoor public places?|2007 年|2007|香港自 2007 年起分阶段实施室内公共场所禁烟，保障二手烟危害。|Hong Kong began phasing in indoor smoking bans in 2007.|0
f094|life|香港的垃圾分类回收中，「三色回收桶」通常不包括哪一类？|Which item is NOT usually in the three-colour recycling bins?|厨余|Food waste|三色回收桶通常收集废纸、金属和塑料；厨余另有单独回收设施。|The three-colour bins collect paper, metal and plastic; food waste is collected separately.|7
f095|life|香港居民申请香港身份证的年龄门槛是多少岁？|At what age must Hong Kong residents register for an ID card?|11 岁|11|香港法例规定，年满 11 岁的居民须登记领取身份证。|Residents aged 11 or above must register for a Hong Kong Identity Card.|0
f096|life|香港的公立医院由哪个机构管理？|Which body manages public hospitals in Hong Kong?|医院管理局|Hospital Authority|香港公立医院由医院管理局管理，私营医疗机构则另有体系。|Public hospitals are run by the Hospital Authority; private care is separate.|0
f097|life|香港拨打本地电话一般需要加区号吗？|Do local calls in Hong Kong need an area code?|不需要|No|香港本地固网电话一般为 8 位数字，无需加区号；手机号码亦直接拨号。|Local landline numbers have 8 digits with no area code; mobiles are dialled directly.|0
f098|life|香港的士按咪表收费外，乘客通常还需支付什么？|Besides the meter fare, what else do taxi passengers usually pay?|隧道费与行李费等附加费|Tolls and luggage surcharges|的士车费包括咪表显示金额，另加隧道费、行李费等，需以现金或指定方式支付。|Taxi fares include meter charges plus tolls and luggage fees.|3
f099|life|香港天文台发布的「酷热天气警告」触发温度是多少？|At what temperature is the “Very Hot Weather Warning” issued?|摄氏 33 度|33°C|天文台在市区气温达 33 摄氏度或以上时会发出酷热天气警告。|The Observatory issues a Very Hot Weather Warning when temperatures reach 33°C.|4
f100|life|香港的「教育条例」由哪个部门主要负责执行？|Which department mainly enforces the Education Ordinance?|教育局|Education Bureau|教育局负责执行《教育条例》，规管学校注册与教育服务。|The Education Bureau enforces the Education Ordinance and school registration.|6
`;

const facts: Fact[] = FACTS_TSV.trim().split('\n').map((line) => {
  const [id, cat, qZh, qEn, aZh, aEn, storyZh, storyEn, src] = line.split('|');
  return { id, cat: cat as QuizCategory, qZh, qEn, aZh, aEn, storyZh, storyEn, src: Number(src) } as Fact;
});

/** 同一分类内抽取干扰答案，避免跨类别干扰项过于突兀。 */
function distractors(fact: Fact, count: number): Fact[] {
  const pool = facts.filter((f) => f.cat === fact.cat && f.id !== fact.id && f.aZh !== fact.aZh);
  const start = Math.abs(fact.id.charCodeAt(2) * 7 + fact.id.charCodeAt(3));
  const out: Fact[] = [];
  for (let i = 0; i < count; i++) out.push(pool[(start + i * 3) % pool.length]!);
  return out;
}

function shuffle<T>(arr: T[], seed: number): T[] {
  const a = [...arr];
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

function explain(fact: Fact): Triple {
  return triple(
    `${fact.storyZh} 小知识：${fact.qZh} 答案是「${fact.aZh}」。`,
    `${fact.storyZh} 小知識：答案是「${fact.aZh}」。`,
    `${fact.storyEn} Quick fact: ${fact.qEn} Answer — ${fact.aEn}.`,
  );
}

/** 生成三类题目，共 100 × 3 = 300 题。 */
function buildQuizBank(): QuizQuestion[] {
  const out: QuizQuestion[] = [];
  facts.forEach((f, idx) => {
    const src = SRC[f.src]!;
    const seed = idx * 37 + 11;

    // 1) 单选题
    {
      const wrong = distractors(f, 3);
      const all = shuffle([f, ...wrong], seed);
      out.push({
        id: `${f.id}-s`, cat: f.cat, type: 'single',
        q: triple(f.qZh, f.qZh, f.qEn),
        options: all.map((x) => triple(x.aZh, x.aZh, x.aEn)),
        answer: all.indexOf(f),
        explain: explain(f), source: src.name, sourceUrl: src.url,
      });
    }

    // 2) 判断题：偶数题给正确陈述，奇数题给错误陈述
    {
      const isTrue = idx % 2 === 0;
      const wrong = distractors(f, 1)[0]!;
      const shownAnswer = isTrue ? f.aZh : wrong.aZh;
      const shownEn = isTrue ? f.aEn : wrong.aEn;
      out.push({
        id: `${f.id}-j`, cat: f.cat, type: 'judge',
        q: triple(
          `「${f.qZh}」的答案是「${shownAnswer}」，这个说法正确吗？`,
          `「${f.qZh}」的答案是「${shownAnswer}」，這個說法正確嗎？`,
          `“${f.qEn}” — the answer is “${shownEn}”. True or false?`,
        ),
        options: [tri('正确', '正確', 'True'), tri('错误', '錯誤', 'False')],
        answer: isTrue ? 0 : 1,
        explain: explain(f), source: src.name, sourceUrl: src.url,
      });
    }

    // 3) 反向题：给出答案，反选对应问题
    {
      const wrong = distractors(f, 3);
      const all = shuffle([f, ...wrong], seed + 5);
      out.push({
        id: `${f.id}-r`, cat: f.cat, type: 'reverse',
        q: triple(
          `答案是「${f.aZh}」。以下哪一个问题与它对应？`,
          `答案是「${f.aZh}」。以下哪一個問題與它對應？`,
          `The answer is “${f.aEn}”. Which question does it belong to?`,
        ),
        options: all.map((x) => triple(x.qZh, x.qZh, x.qEn)),
        answer: all.indexOf(f),
        explain: explain(f), source: src.name, sourceUrl: src.url,
      });
    }
  });
  return out;
}

export const QUIZ_BANK: QuizQuestion[] = buildQuizBank();

/** 每轮抽题：按题型、分类筛选，打乱后取 n 题，避免按固定顺序重复。 */
export function drawQuestions(opts: {
  cat?: QuizCategory | 'all';
  type?: QuizType | 'all';
  n: number;
  seed?: number;
  exclude?: string[];
}): QuizQuestion[] {
  const pool = QUIZ_BANK.filter((q) =>
    (opts.cat === undefined || opts.cat === 'all' || q.cat === opts.cat) &&
    (opts.type === undefined || opts.type === 'all' || q.type === opts.type) &&
    !(opts.exclude ?? []).includes(q.id),
  );
  return shuffle(pool, opts.seed ?? Date.now() % 233280).slice(0, opts.n);
}
