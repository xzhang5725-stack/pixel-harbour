/**
 * 旅游行程生成器 V2。
 *
 * 旧版问题：slots 按偏好收集后用 `slots[i % slots.length]` 循环，
 * 偏好少于天数时第 1/2/3 天会出现完全相同的「美食日」。
 *
 * 新版规则：
 *   1. 每天拆成「上午 / 下午 / 晚上」三段，每段从对应时段的候选池取；
 *   2. 用「已用过的景点集合」做去重，同一个景点不会在多天重复出现；
 *   3. 偏好只决定候选池的加权顺序，不决定天数，因此 1~7 天都不会雷同；
 *   4. 每天带雨天备选、预算区间、交通方式与一句现场提示。
 */

export type Slot = 'morning' | 'afternoon' | 'evening';

export interface Spot {
  id: string;
  name: string;
  /** 所属区域，用于同日就近安排 */
  area: 'hk-island' | 'kowloon' | 'nt' | 'islands';
  /** 适合的时段 */
  slots: Slot[];
  /** 偏好标签，与 TRAVEL_PREFERENCES 的 id 对应 */
  tags: string[];
  /** 一句话亮点 */
  highlight: string;
  /** 现场提示（排队、预约、末班车等） */
  tip: string;
  /** 建议停留 */
  duration: string;
  /** 人均花费（港币） */
  cost: string;
  /** 交通方式 */
  transit: string;
  /** 是否室内（雨天备选用） */
  indoor: boolean;
  /** 对应的像素地标（没有就不画） */
  landmark?: 'skyline' | 'ferris' | 'tram' | 'bigbudda' | 'temple' | 'ferry' | 'dims' | 'airport' | 'hightrain';
  /** 用于拉取知乎引用的检索词 */
  query: string;
}

export const SPOTS: Spot[] = [
  // ---------- 港岛 ----------
  {
    id: 'peak',
    name: '太平山顶',
    area: 'hk-island',
    slots: ['afternoon', 'evening'],
    tags: ['scenery', 'photo', 'city'],
    highlight: '维港全景最经典的机位，日落到亮灯这段最值得等。',
    tip: '山顶缆车常排 40-90 分钟，建议网上买票走快速通道，或改乘 15 路巴士上山。',
    duration: '2-3 小时',
    cost: '缆车来回约 HK$88，凌霄阁摩天台另计',
    transit: '中环站 J2 出口步行至花园道缆车站',
    indoor: false,
    landmark: 'skyline',
    query: '香港太平山顶 攻略 日落',
  },
  {
    id: 'central-escalator',
    name: '中环半山扶梯与周边',
    area: 'hk-island',
    slots: ['morning', 'afternoon'],
    tags: ['city', 'photo'],
    highlight: '全球最长的户外扶梯系统，沿线是壁画、老店与咖啡馆。',
    tip: '06:00-10:00 只下行、10:00 后只上行，别逆着方向走。',
    duration: '1.5-2 小时',
    cost: '免费',
    transit: '港铁中环站 D2 出口',
    indoor: false,
    query: '香港中环半山扶梯 周边 散步',
  },
  {
    id: 'tram',
    name: '叮叮车（港岛电车）',
    area: 'hk-island',
    slots: ['morning', 'afternoon', 'evening'],
    tags: ['city', 'photo'],
    highlight: '上层最前排是免费的城市观景台，从西营盘坐到铜锣湾最好看。',
    tip: '后门上车、前门投币下车，HK$3 全程一价，备好硬币或八达通。',
    duration: '40-60 分钟',
    cost: 'HK$3 / 程',
    transit: '沿德辅道中任一电车站',
    indoor: false,
    landmark: 'tram',
    query: '香港叮叮车 路线 体验',
  },
  {
    id: 'sheung-wan',
    name: '上环 · 摩罗上街与古董街',
    area: 'hk-island',
    slots: ['morning', 'afternoon'],
    tags: ['city', 'shopping', 'photo'],
    highlight: '旧货、瓷器、老招牌，拍照比购物更有收获。',
    tip: '多数店 11:00 后才开，周日部分休息。',
    duration: '1-1.5 小时',
    cost: '免费逛',
    transit: '港铁上环站 A2 出口',
    indoor: false,
    query: '香港上环 摩罗上街 古董街',
  },
  {
    id: 'causeway',
    name: '铜锣湾购物区',
    area: 'hk-island',
    slots: ['afternoon', 'evening'],
    tags: ['shopping', 'city'],
    highlight: '时代广场、希慎广场、崇光百货集中在步行范围内。',
    tip: '周末人流极大；退税需在同店满额并保留单据。',
    duration: '2-4 小时',
    cost: '视消费',
    transit: '港铁铜锣湾站',
    indoor: true,
    query: '香港铜锣湾 购物 攻略',
  },
  {
    id: 'stanley',
    name: '赤柱市集与海滨',
    area: 'hk-island',
    slots: ['morning', 'afternoon'],
    tags: ['scenery', 'shopping', 'family'],
    highlight: '南区海湾小镇，市集 + 美利楼 + 海滨长廊。',
    tip: '6/6A/260 巴士沿山路，容易晕车的坐前排。',
    duration: '3 小时',
    cost: '巴士约 HK$12',
    transit: '中环交易广场巴士总站乘 6 / 260',
    indoor: false,
    query: '香港赤柱 市集 一日游',
  },
  {
    id: 'ocean-park',
    name: '香港海洋公园',
    area: 'hk-island',
    slots: ['morning', 'afternoon'],
    tags: ['family', 'scenery'],
    highlight: '水族馆 + 机动游戏 + 山顶缆车看南区海景。',
    tip: '全天项目，建议早开园入场；缆车与海洋列车排队时段错开走。',
    duration: '全天',
    cost: '成人约 HK$498',
    transit: '港铁南港岛线海洋公园站',
    indoor: false,
    query: '香港海洋公园 攻略 路线',
  },
  {
    id: 'lan-kwai',
    name: '兰桂坊与中环夜市',
    area: 'hk-island',
    slots: ['evening'],
    tags: ['city', 'food'],
    highlight: '斜坡上的酒吧街，适合夜里走走看城市另一面。',
    tip: '周五周六最热闹；注意随身物品，酒后别自行驾车。',
    duration: '1-2 小时',
    cost: '视消费',
    transit: '港铁中环站 D1 出口',
    indoor: false,
    query: '香港兰桂坊 夜生活 体验',
  },

  // ---------- 九龙 ----------
  {
    id: 'tst-promenade',
    name: '尖沙咀海滨与星光大道',
    area: 'kowloon',
    slots: ['afternoon', 'evening'],
    tags: ['city', 'photo', 'scenery'],
    highlight: '正对港岛天际线，20:00「幻彩咏香江」灯光表演。',
    tip: '灯光秀约 10 分钟，提前 20 分钟占栏杆位；海风大带外套。',
    duration: '1.5-2 小时',
    cost: '免费',
    transit: '港铁尖东站 J 出口',
    indoor: false,
    landmark: 'skyline',
    query: '香港星光大道 幻彩咏香江 机位',
  },
  {
    id: 'star-ferry',
    name: '天星小轮（尖沙咀↔中环）',
    area: 'kowloon',
    slots: ['morning', 'afternoon', 'evening'],
    tags: ['scenery', 'photo', 'city'],
    highlight: '十几分钟、几块钱，看维港最划算的方式。',
    tip: '下层更靠水面、上层视野更好；傍晚班次最抢手。',
    duration: '20 分钟',
    cost: 'HK$5 左右',
    transit: '尖沙咀天星码头',
    indoor: false,
    landmark: 'ferry',
    query: '香港天星小轮 维港 体验',
  },
  {
    id: 'mplus',
    name: '西九文化区 · M+ 与香港故宫',
    area: 'kowloon',
    slots: ['morning', 'afternoon'],
    tags: ['city', 'photo'],
    highlight: '当代视觉文化与故宫藏品，室内，雨天首选。',
    tip: '需网上预约时段票；两馆之间步行约 10 分钟。',
    duration: '3-4 小时',
    cost: 'M+ 约 HK$140，故宫约 HK$60 起',
    transit: '港铁九龙站 / 柯士甸站步行',
    indoor: true,
    query: 'M+ 博物馆 香港故宫 预约 攻略',
  },
  {
    id: 'temple-street',
    name: '庙街夜市',
    area: 'kowloon',
    slots: ['evening'],
    tags: ['food', 'photo', 'city'],
    highlight: '霓虹、大排档、算命摊，港片味最浓的一条街。',
    tip: '19:00 后才热闹；大排档先问价再下单。',
    duration: '1.5 小时',
    cost: '人均 HK$80-150',
    transit: '港铁佐敦站 A 出口',
    indoor: false,
    landmark: 'temple',
    query: '香港庙街 夜市 美食',
  },
  {
    id: 'mongkok',
    name: '旺角 · 女人街与波鞋街',
    area: 'kowloon',
    slots: ['afternoon', 'evening'],
    tags: ['shopping', 'city'],
    highlight: '街头摊档密度最高的一段，球鞋与杂货集中。',
    tip: '摊档可议价；球鞋认准正规代理店，小心高仿。',
    duration: '2 小时',
    cost: '视消费',
    transit: '港铁旺角站 E2 出口',
    indoor: false,
    query: '香港旺角 女人街 波鞋街',
  },
  {
    id: 'cha-chaan',
    name: '茶餐厅早餐（九龙老店）',
    area: 'kowloon',
    slots: ['morning'],
    tags: ['food'],
    highlight: '丝袜奶茶 + 菠萝油 + macaroni 汤，港式一天的正确开场。',
    tip: '早市翻台快，拼台正常；现金更快。',
    duration: '45 分钟',
    cost: '人均 HK$45-70',
    transit: '佐敦 / 油麻地一带步行',
    indoor: true,
    landmark: 'dims',
    query: '香港茶餐厅 早餐 推荐 老店',
  },
  {
    id: 'dimsum',
    name: '九龙茶楼点心',
    area: 'kowloon',
    slots: ['morning', 'afternoon'],
    tags: ['food', 'family'],
    highlight: '推车点心与一盅两件，建议 11:00 前到避开排队。',
    tip: '多数茶楼要取号，热门店周末等 1 小时以上。',
    duration: '1-1.5 小时',
    cost: '人均 HK$80-160',
    transit: '港铁佐敦 / 深水埗一带',
    indoor: true,
    landmark: 'dims',
    query: '香港点心 茶楼 推荐',
  },
  {
    id: 'sham-shui-po',
    name: '深水埗 · 街市与电子街',
    area: 'kowloon',
    slots: ['morning', 'afternoon'],
    tags: ['food', 'shopping', 'photo'],
    highlight: '布料、电子零件、街头小食，最市井的一片。',
    tip: '多摊只收现金；鸭寮街电子摊真假混杂，别买贵价件。',
    duration: '2 小时',
    cost: '人均 HK$50 起',
    transit: '港铁深水埗站',
    indoor: false,
    query: '香港深水埗 鸭寮街 街市 小食',
  },
  {
    id: 'kowloon-park',
    name: '九龙公园与清真寺外景',
    area: 'kowloon',
    slots: ['morning'],
    tags: ['family', 'scenery'],
    highlight: '闹市中的绿地，适合带孩子放放电。',
    tip: '清晨有太极与鸟笼阵；泳池为季节性开放。',
    duration: '1 小时',
    cost: '免费',
    transit: '港铁尖沙咀站 A1 出口',
    indoor: false,
    query: '香港九龙公园 亲子 散步',
  },

  // ---------- 新界 ----------
  {
    id: 'sai-kung',
    name: '西贡海鲜街与码头',
    area: 'nt',
    slots: ['morning', 'afternoon'],
    tags: ['food', 'scenery'],
    highlight: '现挑海鲜现做，顺带坐小艇看桥咀洲。',
    tip: '先问清单价与加工费；小艇按人头议价，确认回程时间。',
    duration: '半天',
    cost: '人均 HK$200-400',
    transit: '钻石山站乘 92 巴士',
    indoor: false,
    query: '香港西贡 海鲜 一日游',
  },
  {
    id: 'tai-o',
    name: '大澳渔村',
    area: 'islands',
    slots: ['morning', 'afternoon'],
    tags: ['scenery', 'photo'],
    highlight: '棚屋水乡与咸鱼香，和市区完全是两个香港。',
    tip: '东涌乘 11 号巴士约 50 分钟，山路弯多；末班车要提前确认。',
    duration: '半天',
    cost: '巴士约 HK$12',
    transit: '港铁东涌站 B 出口转 11 路',
    indoor: false,
    query: '香港大澳 渔村 攻略',
  },
  {
    id: 'ngong-ping',
    name: '昂坪 360 与天坛大佛',
    area: 'islands',
    slots: ['morning', 'afternoon'],
    tags: ['scenery', 'photo', 'family'],
    highlight: '25 分钟缆车飞越海湾与山脊，终点是天坛大佛与宝莲寺。',
    tip: '水晶车厢要加钱；大风或雷雨会停运，出门先查官网运行状态。',
    duration: '半天到全天',
    cost: '缆车来回约 HK$270',
    transit: '港铁东涌站 B 出口即缆车站',
    indoor: false,
    landmark: 'bigbudda',
    query: '昂坪360 天坛大佛 攻略',
  },
  {
    id: 'cheung-chau',
    name: '长洲',
    area: 'islands',
    slots: ['morning', 'afternoon'],
    tags: ['islands', 'food', 'scenery'],
    highlight: '租单车环岛、吃大鱼蛋、看张保仔洞，半天就很满足。',
    tip: '中环 5 号码头出发；渡轮班次有限，返程时刻先拍照记下。',
    duration: '半天',
    cost: '渡轮单程约 HK$14-28',
    transit: '中环 5 号码头',
    indoor: false,
    landmark: 'ferry',
    query: '长洲 一日游 攻略',
  },
  {
    id: 'lamma',
    name: '南丫岛（榕树湾→索罟湾）',
    area: 'islands',
    slots: ['morning', 'afternoon'],
    tags: ['islands', 'scenery', 'food'],
    highlight: '一条家乐径走通两个码头，终点吃海鲜。',
    tip: '全程约 1.5 小时步行，带水；两个码头班次不同，别坐错回程。',
    duration: '半天',
    cost: '渡轮单程约 HK$18-24',
    transit: '中环 4 号码头',
    indoor: false,
    query: '南丫岛 家乐径 攻略',
  },
  {
    id: 'disney',
    name: '香港迪士尼乐园',
    area: 'islands',
    slots: ['morning', 'afternoon'],
    tags: ['family'],
    highlight: '全天园区，晚上城堡烟火收尾。',
    tip: '用官方 App 看排队时长与表演时间；穿舒适鞋。',
    duration: '全天',
    cost: '成人约 HK$639 起',
    transit: '港铁迪士尼线欣澳转车',
    indoor: false,
    query: '香港迪士尼 攻略 一天',
  },

  // ---------- 以下为长天数（8-14 天）扩充景点，均来自官方景点介绍与公开常识 ----------
  {
    id: 'hkcec', name: '香港会议展览中心与金紫荆广场', area: 'hk-island',
    slots: ['morning', 'afternoon'], tags: ['city', 'photo'],
    highlight: '湾仔海滨的地标建筑群，广场上的金紫铜雕是回归纪念地标。',
    tip: '室外广场免费；展会期间部分区域不开放，出发前查官网活动表。',
    duration: '1-1.5 小时', cost: '免费', transit: '港铁湾仔站步行约 10 分钟', indoor: false,
    query: '香港会展中心 金紫荆广场 游览',
  },
  {
    id: 'central-market', name: '中环街市', area: 'hk-island',
    slots: ['morning', 'afternoon', 'evening'], tags: ['food', 'city', 'shopping', 'photo'],
    highlight: '百年建筑活化后的市集，地下有小食与手作店，楼上可看老香港建筑结构。',
    tip: '中午与傍晚最热闹；部分小店只收现金或八达通。',
    duration: '1-1.5 小时', cost: '人均 HK$50 起', transit: '港铁中环站 D2 出口', indoor: true,
    query: '中环街市 美食 手作',
  },
  {
    id: 'tai-kwun', name: '大馆（前中区警署建筑群）', area: 'hk-island',
    slots: ['morning', 'afternoon'], tags: ['city', 'photo'],
    highlight: '旧警署、法院与监狱组成的古迹群，免费参观，夜间灯光也好看。',
    tip: '部分展馆需预约；周一个别展区休馆，先查官网开放时间。',
    duration: '1.5-2 小时', cost: '免费', transit: '港铁中环站 D2 出口上坡', indoor: true,
    query: '大馆 香港 古迹 预约',
  },
  {
    id: 'repulse-bay', name: '浅水湾', area: 'hk-island',
    slots: ['morning', 'afternoon'], tags: ['scenery', 'photo', 'family'],
    highlight: '新月形沙滩与天后宫，是港岛南区最经典的看海点。',
    tip: '夏季注意防晒与离岸流；泳滩开放情况以泳滩告示为准。',
    duration: '1.5-2 小时', cost: '免费', transit: '中环交易广场乘 6 / 260 巴士', indoor: false,
    query: '浅水湾 香港 沙滩 交通',
  },
  {
    id: 'shek-o', name: '石澳', area: 'hk-island',
    slots: ['morning', 'afternoon'], tags: ['scenery', 'photo'],
    highlight: '彩色小屋与海岸线，适合慢走拍照，电影取景地。',
    tip: '巴士班次不多，回程末班要记牢；村内道路窄，注意来车。',
    duration: '2-3 小时', cost: '巴士约 HK$10', transit: '筲箕湾站转 9 号巴士', indoor: false,
    query: '石澳 香港 一日游 交通',
  },
  {
    id: 'wan-chai-food', name: '湾仔老街小食线', area: 'hk-island',
    slots: ['evening'], tags: ['food', 'city'],
    highlight: '从湾仔站走到会展海滨，沿线茶餐厅、烧味与小食店密集。',
    tip: '晚市排队较长，热门店可先取号；街边小食注意卫生与价格。',
    duration: '1-1.5 小时', cost: '人均 HK$80-150', transit: '港铁湾仔站', indoor: false,
    query: '湾仔 美食 小食 推荐',
  },
  {
    id: 'science-museum', name: '香港科学馆', area: 'kowloon',
    slots: ['morning', 'afternoon'], tags: ['family', 'city'],
    highlight: '互动展项多，适合带孩子；与太空馆、文化中心连成一线。',
    tip: '逢周四（公众假期除外）部分日子免费；常规日票价以官网为准。',
    duration: '2 小时', cost: '常设展约 HK$30', transit: '港铁尖沙咀站 B2 出口', indoor: true,
    query: '香港科学馆 开放时间 门票',
  },
  {
    id: 'space-museum', name: '香港太空馆', area: 'kowloon',
    slots: ['morning', 'afternoon'], tags: ['family', 'city', 'scenery'],
    highlight: '天象节目与太空展览，白天看展、晚上看维港都很顺路。',
    tip: '天象节目要单独买票且场次有限，先在网上查时间。',
    duration: '1.5 小时', cost: '展览约 HK$10 起', transit: '港铁尖沙咀站 J 出口', indoor: true,
    query: '香港太空馆 天象节目 订票',
  },
  {
    id: 'k11-musea', name: 'K11 MUSEA 与海滨长廊', area: 'kowloon',
    slots: ['afternoon', 'evening'], tags: ['shopping', 'city', 'photo'],
    highlight: '尖沙咀海滨的大型商场，室内躲雨、室外看维港夜景。',
    tip: '商场免费开放；餐饮高峰 12:00-13:30 与 18:00-19:30 排队较长。',
    duration: '2 小时', cost: '视消费', transit: '港铁尖东站 J 出口', indoor: true,
    query: 'K11 MUSEA 尖沙咀 攻略',
  },
  {
    id: 'kowloon-city', name: '九龙寨城公园', area: 'kowloon',
    slots: ['morning', 'afternoon'], tags: ['city', 'photo', 'family'],
    highlight: '由旧寨城遗址改建的园林，保留城墙与衙门遗迹。',
    tip: '园区免费；部分展馆有开放时段，避开正午高温。',
    duration: '1 小时', cost: '免费', transit: '港铁乐富站或黄大仙站步行', indoor: false,
    query: '九龙寨城公园 开放时间',
  },
  {
    id: 'yau-ma-tei', name: '油麻地戏院与庙街周边', area: 'kowloon',
    slots: ['evening'], tags: ['food', 'photo', 'city'],
    highlight: '老戏院、霓虹招牌与大排档，是港片感最集中的夜游路线。',
    tip: '夜间人流多，贵重物品随身；大排档先问价再下单。',
    duration: '1.5 小时', cost: '人均 HK$80-150', transit: '港铁油麻地站 A 出口', indoor: false,
    query: '油麻地 夜游 庙街 美食',
  },
  {
    id: 'tai-po', name: '大埔墟与广福宫', area: 'nt',
    slots: ['morning', 'afternoon'], tags: ['food', 'scenery', 'photo'],
    highlight: '老街区、传统市场与 HK$3 的老字号小食，能看见新界的日常。',
    tip: '市场上午最热闹；部分老店只收现金。',
    duration: '2 小时', cost: '人均 HK$50 起', transit: '港铁大埔墟站步行', indoor: false,
    query: '大埔墟 老街 小食 攻略',
  },
  {
    id: 'sha-tin', name: '沙田新城市广场与城门河', area: 'nt',
    slots: ['morning', 'afternoon'], tags: ['shopping', 'family', 'scenery'],
    highlight: '商场、河滨步道与博物馆集中，雨天与亲子都好安排。',
    tip: '周末商场人多；河滨步道夏季炎热，带水。',
    duration: '2 小时', cost: '视消费', transit: '港铁沙田站', indoor: true,
    query: '沙田 新城市广场 城门河',
  },
  {
    id: 'wetland-park', name: '香港湿地公园', area: 'nt',
    slots: ['morning', 'afternoon'], tags: ['family', 'scenery', 'photo'],
    highlight: '木栈道与观鸟屋，离市区不远却像另一个世界。',
    tip: '逢周三休馆（公众假期除外）； 望远镜可在访客中心租借。',
    duration: '2-3 小时', cost: '成人约 HK$30', transit: '港铁天水围站转轻铁', indoor: true,
    query: '香港湿地公园 开放时间 交通',
  },
  {
    id: 'peng-chau', name: '坪洲', area: 'islands',
    slots: ['morning', 'afternoon'], tags: ['islands', 'scenery', 'photo'],
    highlight: '离中环最近的慢生活小岛，环岛步行与海边咖啡都很舒服。',
    tip: '渡轮班次比长洲少；岛上店铺多在中午后开门。',
    duration: '半天', cost: '渡轮约 HK$20', transit: '中环 6 号码头', indoor: false,
    query: '坪洲 一日游 渡轮',
  },
  {
    id: 'mui-wo', name: '梅窝与银湾', area: 'islands',
    slots: ['morning', 'afternoon'], tags: ['islands', 'scenery', 'family'],
    highlight: '大屿山南岸的小镇，适合骑行与看海，衔接大澳或昂坪。',
    tip: '自行车租赁按小时计；周末人多先订。',
    duration: '半天', cost: '渡轮约 HK$25', transit: '中环 6 号码头', indoor: false,
    query: '梅窝 银湾 大屿山 攻略',
  },
  {
    id: 'citygate', name: '东涌 Citygate Outlets', area: 'islands',
    slots: ['morning', 'afternoon', 'evening'], tags: ['shopping', 'family', 'city'],
    highlight: '离机场与昂坪缆车站最近的折扣商场，适合抵离港当天。',
    tip: '先查品牌折扣与退换货规则；大额购物保留单据。',
    duration: '2 小时', cost: '视消费', transit: '港铁东涌站 C 出口', indoor: true,
    query: '东涌 Citygate Outlets 攻略',
  },

  // ---------- 新界与离岛深度补充：让长天数旅程不局限于港岛九龙 ----------
  {
    id: 'heritage-museum', name: '香港文化博物馆（沙田）', area: 'nt',
    slots: ['morning', 'afternoon'], tags: ['family', 'city', 'photo'],
    highlight: '介绍香港历史、戏剧与粤剧的常设展，室内且适合亲子。',
    tip: '部分专题展需另行购票；逢周二休馆（公众假期除外），出发前查官网。',
    duration: '2 小时', cost: '常设展约 HK$10', transit: '港铁沙田站步行约 15 分钟', indoor: true,
    query: '香港文化博物馆 沙田 开放时间',
  },
  {
    id: 'sam-tung-uk', name: '荃湾三栋屋博物馆', area: 'nt',
    slots: ['morning', 'afternoon'], tags: ['city', 'photo', 'family'],
    highlight: '由客家围村活化而成的博物馆，能看见新界传统民居格局。',
    tip: '免费入场；逢周三休馆（公众假期除外）。',
    duration: '1 小时', cost: '免费', transit: '港铁荃湾站步行约 10 分钟', indoor: true,
    query: '三栋屋博物馆 荃湾 开放时间',
  },
  {
    id: 'golden-coast', name: '屯门黄金海岸与咖啡湾', area: 'nt',
    slots: ['morning', 'afternoon'], tags: ['scenery', 'family', 'photo'],
    highlight: '人工沙滩与海滨长廊，比市区海滩安静，适合慢走。',
    tip: '夏季注意防晒；泳滩开放情况以现场告示为准。',
    duration: '2 小时', cost: '免费', transit: '屯门市中心转 K51 巴士', indoor: false,
    query: '屯门 黄金海岸 交通 攻略',
  },
  {
    id: 'nam-sang-wai', name: '元朗南生围', area: 'nt',
    slots: ['morning', 'afternoon'], tags: ['scenery', 'photo'],
    highlight: '鱼塘、芦苇与横水渡，是香港少见的湿地田园景致。',
    tip: '横水渡按班次或包船，先问价；夏季蚊虫多，带驱蚊用品。',
    duration: '2 小时', cost: '渡船约 HK$10 起', transit: '西铁线元朗站转 609 小巴', indoor: false,
    query: '南生围 横水渡 元朗 攻略',
  },
  {
    id: 'lau-fau-shan', name: '流浮山与后海湾', area: 'nt',
    slots: ['morning', 'afternoon'], tags: ['food', 'scenery', 'photo'],
    highlight: '生蚝与海鲜老店集中，退潮时可看后海湾泥滩与候鸟。',
    tip: '海鲜按时价，先确认重量与做法收费；观鸟请保持距离。',
    duration: '2 小时', cost: '人均 HK$150 起', transit: '西铁线天水围站转 33 巴士', indoor: false,
    query: '流浮山 海鲜 后海湾 交通',
  },
  {
    id: 'lung-yuet-tau', name: '粉岭龙跃头文物径', area: 'nt',
    slots: ['morning', 'afternoon'], tags: ['city', 'photo'],
    highlight: '围村、祠堂与古塔串成一条历史步道，人少且免费。',
    tip: '部分村落仍为私人住宅，请勿进入祠堂内部或打扰居民。',
    duration: '2 小时', cost: '免费', transit: '东铁线粉岭站转 54K 小巴', indoor: false,
    query: '龙跃头文物径 粉岭 路线',
  },
  {
    id: 'ma-on-shan', name: '马鞍山公园与海滨', area: 'nt',
    slots: ['morning', 'afternoon'], tags: ['scenery', 'family', 'photo'],
    highlight: '吐露港边的草坡与烧烤区，视野开阔，适合傍晚散步。',
    tip: '夏季正午暴晒，建议清晨或傍晚；留意烧烤区开放时段。',
    duration: '1.5-2 小时', cost: '免费', transit: '屯马线马鞍山站步行约 10 分钟', indoor: false,
    query: '马鞍山公园 吐露港 散步',
  },
  {
    id: 'tai-tong', name: '大棠红叶与郊野公园', area: 'nt',
    slots: ['morning', 'afternoon'], tags: ['scenery', 'photo', 'family'],
    highlight: '冬季枫香树转红，是香港本地最热门的赏叶路线。',
    tip: '红叶期约 12 月至翌年 1 月，非当季就是普通郊野径；穿防滑鞋。',
    duration: '2-3 小时', cost: '免费', transit: '西铁线朗屏站转 K66 巴士', indoor: false,
    query: '大棠 红叶 季节 交通',
  },
  {
    id: 'discovery-bay', name: '愉景湾', area: 'islands',
    slots: ['morning', 'afternoon'], tags: ['islands', 'scenery', 'family', 'photo'],
    highlight: '大屿山东北的低密度社区与海滨，异国感强，适合半日慢游。',
    tip: '从中环 3 号码头乘渡轮约 25 分钟；村内电瓶车与巴士班次先查。',
    duration: '半天', cost: '渡轮约 HK$30', transit: '中环 3 号码头', indoor: false,
    query: '愉景湾 渡轮 半日游',
  },
  {
    id: 'cheung-sha-beach', name: '长沙泳滩与大屿山南岸', area: 'islands',
    slots: ['morning', 'afternoon'], tags: ['islands', 'scenery', 'family'],
    highlight: '大屿山最长的沙滩之一，衔接梅窝与大澳的南岸线路。',
    tip: '泳滩仅在开放季节有救生员；离岛巴士班次少，先查末班。',
    duration: '半天', cost: '巴士约 HK$10', transit: '东涌站转 3M / 11 巴士', indoor: false,
    query: '大屿山 长沙泳滩 交通',
  },
  {
    id: 'tung-ping-chau', name: '东平洲', area: 'islands',
    slots: ['morning', 'afternoon'], tags: ['islands', 'scenery', 'photo'],
    highlight: '页岩石滩与海蚀地貌，退潮时像走进天然地质课堂。',
    tip: '仅周末及公众假期有渡轮从马料水出发，航程约 1.5 小时；须查当日潮汐。',
    duration: '全天', cost: '渡轮来回约 HK$150', transit: '大学站转马料水码头渡轮', indoor: false,
    query: '东平洲 渡轮 潮汐 攻略',
  },
  {
    id: 'tai-mo-shan', name: '大帽山郊野公园', area: 'nt',
    slots: ['morning'], tags: ['scenery', 'photo'],
    highlight: '香港最高峰所在，天气晴朗时可看云海与新界全景。',
    tip: '车路只到山顶停车场，最后一段需步行；大雾或寒冷天气勿勉强登顶。',
    duration: '3-4 小时', cost: '免费', transit: '荃湾站转 51 巴士', indoor: false,
    query: '大帽山 登顶 交通 攻略',
  },
  {
    id: 'sham-chung', name: '船湾淡水湖与大埔尾', area: 'nt',
    slots: ['morning', 'afternoon'], tags: ['scenery', 'family', 'photo'],
    highlight: '水库环湖径与远山景色，节奏比市区景点慢很多。',
    tip: '环湖一圈需数小时，可按体力折返；沿途补给点少，带水与食物。',
    duration: '半天', cost: '免费', transit: '大埔墟站转 20C 小巴', indoor: false,
    query: '船湾淡水湖 大埔尾 行山',
  },
  {
    id: 'hong-kong-railway', name: '西九艺术公园与铁路博物馆', area: 'kowloon',
    slots: ['morning', 'afternoon'], tags: ['family', 'city', 'photo'],
    highlight: '旧铁路博物馆与海滨草坪，适合亲子和傍晚散步。',
    tip: '博物馆逢周二休馆（公众假期除外）；草坪周末野餐人多。',
    duration: '2 小时', cost: '博物馆免费', transit: '港铁红磡站步行约 10 分钟', indoor: true,
    query: '香港铁路博物馆 西九艺术公园',
  },
];

/** 一天的行程。 */
export interface DayPlanV2 {
  day: number;
  /** 主题（按当天实际安排生成，不复用模板名） */
  theme: string;
  morning: Spot | null;
  afternoon: Spot | null;
  evening: Spot | null;
  /** 当天交通要点 */
  transit: string;
  /** 当天预算区间 */
  budget: string;
  /** 雨天备选（室内景点） */
  rainPlan: string;
  /** 当天一句提醒 */
  note: string;
}

const AREA_LABEL: Record<Spot['area'], string> = {
  'hk-island': '港岛',
  kowloon: '九龙',
  nt: '新界',
  islands: '离岛',
};

/** 行程按天轮换区域，避免长天数路线全部挤在港岛与九龙。 */
const AREA_CYCLE: Spot['area'][] = ['hk-island', 'kowloon', 'nt', 'islands'];

/** 稳定哈希：同一 seed 下同一景点得到相同抖动值，保证「刷新」可复现。 */
function jitter(id: string, seed: number): number {
  let h = (seed * 2654435761) >>> 0;
  for (let i = 0; i < id.length; i += 1) {
    h = (Math.imul(h ^ id.charCodeAt(i), 16777619)) >>> 0;
  }
  return (h % 1000) / 1000;
}

/** 按偏好给景点打分：命中偏好越多越靠前；seed 提供随机变体。 */
function score(spot: Spot, prefs: string[], seed = 0): number {
  const hit = spot.tags.filter((t) => prefs.includes(t)).length;
  return hit * 10 + spot.tags.length + jitter(spot.id, seed) * 9;
}

/** 从候选里挑一个没用过、且尽量同区的景点。 */
function pick(
  pool: Spot[],
  slot: Slot,
  used: Set<string>,
  prefs: string[],
  preferArea?: Spot['area'],
  seed = 0,
): Spot | null {
  const cands = pool
    .filter((s) => s.slots.includes(slot) && !used.has(s.id))
    .sort((a, b) => {
      // 同区优先，其次偏好分
      const areaA = preferArea && a.area === preferArea ? 1 : 0;
      const areaB = preferArea && b.area === preferArea ? 1 : 0;
      if (areaA !== areaB) return areaB - areaA;
      return score(b, prefs, seed) - score(a, prefs, seed);
    });
  const hit = cands[0] ?? null;
  if (hit) used.add(hit.id);
  return hit;
}

/**
 * 生成逐日行程。
 * 同一个景点只会出现一次；若景点池被用尽，剩余天数标为自由安排而不是重复。
 */
export interface ItineraryOptions {
  /** tr_age 的答案 */
  age?: string;
  /** tr_pace 的答案 */
  pace?: string;
  /** 路线变体种子：0-99，用于「换一批推荐」；同一 seed 结果稳定 */
  seed?: number;
}

export function buildItinerary(prefs: string[], days: number, opts: ItineraryOptions = {}): DayPlanV2[] {
  const total = Math.max(1, Math.min(days, 14));
  const seed = ((opts.seed ?? 0) % 100 + 100) % 100;
  const gentle = opts.age === 'kids' || opts.age === 'senior' || opts.age === 'mixed';
  const relaxed = opts.pace === 'relaxed' || gentle;
  const intense = opts.pace === 'intense';
  const effPrefs = gentle && !prefs.includes('family') ? [...prefs, 'family'] : prefs;
  const used = new Set<string>();
  const out: DayPlanV2[] = [];

  // 全天型景点（迪士尼 / 海洋公园 / 离岛）优先占满一天
  const fullDay = SPOTS.filter((s) => s.duration.includes('全天') || s.duration.includes('半天'));

  for (let d = 1; d <= total; d += 1) {
    const targetArea = AREA_CYCLE[(d - 1) % AREA_CYCLE.length] as Spot['area'];
    // 第一天不排全天型，先适应节奏
    const allowFullDay = d >= 2;
    const fd =
      allowFullDay
        ? fullDay
            .filter((s) => !used.has(s.id))
            .sort((a, b) => {
              const areaA = a.area === targetArea ? 1 : 0;
              const areaB = b.area === targetArea ? 1 : 0;
              if (areaA !== areaB) return areaB - areaA;
              return score(b, effPrefs, seed) - score(a, effPrefs, seed) - (gentle && b.indoor ? 5 : 0);
            })[0]
        : undefined;

    let morning: Spot | null = null;
    let afternoon: Spot | null = null;
    let evening: Spot | null = null;

    if (fd && !gentle && score(fd, effPrefs, seed) >= 20) {
      // 全天型：上午+下午都给它，晚上就近找夜景
      used.add(fd.id);
      morning = fd;
      afternoon = fd;
      evening = pick(SPOTS, 'evening', used, prefs, fd.area, seed);
    } else {
      morning = pick(SPOTS, 'morning', used, effPrefs, targetArea, seed);
      afternoon = pick(SPOTS, 'afternoon', used, effPrefs, morning?.area ?? targetArea, seed);
      evening = relaxed ? null : pick(SPOTS, 'evening', used, effPrefs, afternoon?.area ?? morning?.area ?? targetArea, seed);
    }

    const picked = [morning, afternoon, evening].filter(Boolean) as Spot[];
    const uniq = [...new Map(picked.map((s) => [s.id, s])).values()];

    // 主题按当天实际内容生成
    const areas = [...new Set(uniq.map((s) => AREA_LABEL[s.area]))];
    const mainTags = [...new Set(uniq.flatMap((s) => s.tags))].filter((t) => prefs.includes(t));
    const theme =
      uniq.length === 0
        ? '自由安排'
        : morning && afternoon && morning.id === afternoon.id
          ? `${morning.name}整日`
          : `${areas.join(' · ')}${mainTags.length ? `（${tagLabel(mainTags[0]!)}）` : ''}`;

    const indoorAlt = SPOTS.filter((s) => s.indoor && !uniq.some((u) => u.id === s.id))
      .sort((a, b) => score(b, prefs, seed) - score(a, prefs, seed))[0];

    out.push({
      day: d,
      theme,
      morning,
      afternoon: morning && afternoon && morning.id === afternoon.id ? null : afternoon,
      evening,
      transit: uniq.length ? [...new Set(uniq.map((s) => s.transit))].join('；') : '按当天状态自由安排',
      budget: uniq.length ? budgetOf(uniq) : '—',
      rainPlan: indoorAlt
        ? `若下雨改去${indoorAlt.name}（室内，${indoorAlt.duration}）`
        : '若下雨改为商场与博物馆线路',
      note: gentle
        ? '同行有小孩或长辈：每段之间预留休息，优先室内与短时停留；出发前查无障碍设施与洗手间位置。'
        : relaxed
          ? '轻松节奏：每天只安排两个重点，剩余时间可自由散步或回酒店休息。'
          : intense
            ? '充实节奏：步行较多，穿舒适鞋并留意每段交通衔接。'
            : uniq[0]?.tip ?? '第一天别排太满，先适应节奏与交通。',
    });
  }

  return out;
}

function tagLabel(tag: string): string {
  const map: Record<string, string> = {
    scenery: '风景',
    islands: '离岛',
    city: '城市',
    shopping: '购物',
    food: '美食',
    photo: '拍照',
    family: '亲子',
  };
  return map[tag] ?? tag;
}

/** 把当天景点的花费合成一个区间说明。 */
function budgetOf(spots: Spot[]): string {
  const nums = spots
    .map((s) => s.cost.match(/\d+/g))
    .filter(Boolean)
    .flatMap((m) => (m as string[]).map(Number));
  if (nums.length === 0) return '以门票与餐饮实际为准';
  const low = Math.min(...nums);
  const high = nums.reduce((a, b) => a + b, 0);
  return `人均约 HK$${low} - ${high}（不含住宿与购物）`;
}

/** 取某个景点的像素地标（用于行程卡配图）。 */
export function spotById(id: string): Spot | undefined {
  return SPOTS.find((s) => s.id === id);
}
