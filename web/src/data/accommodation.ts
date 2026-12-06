/**
 * 香港住宿参考信息。
 *
 * 数据是公开渠道的**区间参考**，不是实时房价，也不代表任何平台报价。
 * 用户应到比价平台按自己的日期查询实时价格；本站不代订、不收手续费。
 * 来源与时间见底部，价格一律标注「约」「参考」，避免误导。
 */
import { tri, type Triple } from '../lib/i18n';

export interface StayTier {
  id: string;
  label: Triple;
  /** 港币每晚参考区间（平日/淡季） */
  weekday: string;
  /** 港币每晚参考区间（周末/旺季） */
  peak: string;
  example: Triple;
}

/** 价格参考：综合携程/Trip.com、美团、公开攻略的区间，仅作量级提示。 */
export const STAY_TIERS: StayTier[] = [
  {
    id: 'hostel',
    label: tri('青旅床位 / 平价宾馆', '青旅床位 / 平價賓館', 'Hostel bed / budget guesthouse'),
    weekday: '约 HK$150–350 / 晚',
    peak: '约 HK$300–600 / 晚',
    example: tri('美丽都大厦宾馆、YHA 美荷楼等', '美麗都大廈賓館、YHA 美荷樓等', 'e.g. Mirador Mansion guesthouses, YHA Mei Ho House'),
  },
  {
    id: 'economy',
    label: tri('经济型 / 二至三星酒店', '經濟型 / 二至三星酒店', 'Economy / 2–3 star hotel'),
    weekday: '约 HK$350–700 / 晚',
    peak: '约 HK$700–1,200 / 晚',
    example: tri('旺角、佐敦、油麻地一带的连锁酒店', '旺角、佐敦、油麻地一帶的連鎖酒店', 'Mong Kok, Jordan and Yau Ma Tei chain hotels'),
  },
  {
    id: 'comfort',
    label: tri('舒适型 / 四星酒店', '舒適型 / 四星酒店', 'Comfort / 4 star hotel'),
    weekday: '约 HK$650–1,200 / 晚',
    peak: '约 HK$1,200–2,000 / 晚',
    example: tri('帝京、康得思、木的地等', '帝京、康得思、木的地等', 'e.g. Royal Garden, Cordis, The Mira'),
  },
  {
    id: 'luxury',
    label: tri('豪华 / 五星海景', '豪華 / 五星海景', 'Luxury / 5 star sea view'),
    weekday: '约 HK$1,200–3,500 / 晚',
    peak: '约 HK$2,500–5,000+ / 晚',
    example: tri('丽思卡尔顿、四季、唯港荟等', '麗思卡爾頓、四季、唯港薈等', 'e.g. Ritz-Carlton, Four Seasons, Hotel ICON'),
  },
];

export interface BookingChannel {
  id: string;
  label: Triple;
  url: string;
  note: Triple;
}

/** 比价渠道：只给官方入口链接，不抓取、不承诺价格。 */
export const BOOKING_CHANNELS: BookingChannel[] = [
  { id: 'trip', label: tri('携程 / Trip.com', '攜程 / Trip.com', 'Trip.com / Ctrip'), url: 'https://hk.trip.com/hotels/hong-kong-hotels-list-58/', note: tri('中文界面，房源多，常有港币/人民币切换', '中文介面，房源多，常有港幣/人民幣切換', 'Chinese UI, many listings, HKD/CNY switching') },
  { id: 'meituan', label: tri('美团 / 大众点评', '美團 / 大眾點評', 'Meituan / Dianping'), url: 'https://www.meituan.com/', note: tri('内地用户常用，注意是否含税费与服务费', '內地用戶常用，注意是否含稅費與服務費', 'Popular in mainland; check taxes and service fees') },
  { id: 'agoda', label: tri('Agoda', 'Agoda', 'Agoda'), url: 'https://www.agoda.com/', note: tri('常有大湾区特价，退改条款要看清', '常有大灣區特價，退改條款要看清', 'Often has Greater Bay Area deals; check cancellation terms') },
  { id: 'booking', label: tri('Booking.com', 'Booking.com', 'Booking.com'), url: 'https://www.booking.com/', note: tri('免费取消房源较多，适合行程未定', '免費取消房源較多，適合行程未定', 'Many free-cancellation rooms, good if plans are flexible') },
  { id: 'douyin', label: tri('抖音 / 直播特价', '抖音 / 直播特價', 'Douyin / livestream deals'), url: 'https://www.douyin.com/', note: tri('可能有低价套餐，务必核实是否带「附加费」「不可退」', '可能有低價套餐，務必核實是否帶「附加費」「不可退」', 'May have cheap bundles; verify extra fees and refund rules') },
];

export const STAY_NOTES: Triple[] = [
  tri('香港房间普遍偏小，同样的钱在香港住到的面积通常比内地小一档，订房前看清「平方米 / 尺」。', '香港房間普遍偏小，同樣的錢在香港住到的面積通常比內地小一檔，訂房前看清「平方米 / 尺」。', 'Rooms in Hong Kong are small — the same budget usually buys less space than in mainland China. Check the square metres before booking.'),
  tri('旺季：6、9 月相对便宜；11 月展会季、春节、五一、暑假、跨年最贵，同样房间可能贵一倍以上。', '旺季：6、9 月相對便宜；11 月展會季、春節、五一、暑假、跨年最貴，同樣房間可能貴一倍以上。', 'Peak seasons: June and September are cheaper; November trade fairs, Chinese New Year, May Day, summer and New Year can double prices.'),
  tri('周日入住通常最划算，周五、周六最贵。行程能挪的话，住周日到周四能省不少。', '週日入住通常最划算，週五、週六最貴。行程能挪的話，住週日到週四能省不少。', 'Sunday check-in is usually cheapest; Friday and Saturday are priciest. Sunday–Thursday stays save more.'),
  tri('注意手续费与汇率：内地平台常用人民币结算，可能有 1–3% 货币转换费或跨境手续费；用港币结算更透明。', '注意手續費與匯率：內地平台常用人民幣結算，可能有 1–3% 貨幣轉換費或跨境手續費；用港幣結算更透明。', 'Watch fees and FX: mainland platforms often bill in CNY with a 1–3% conversion or cross-border fee; HKD billing is more transparent.'),
  tri('房源离港铁站步行 5 分钟内最方便，但更贵；愿意多走 10 分钟或住荃湾、葵涌等非核心区，同样预算能住更大。', '房源離港鐵站步行 5 分鐘內最方便，但更貴；願意多走 10 分鐘或住荃灣、葵涌等非核心區，同樣預算能住更大。', 'Within 5 minutes of an MTR station is convenient but pricier; walking 10 more minutes or staying in Tsuen Wan / Kwai Chung gets more space for the same budget.'),
];

export const STAY_SOURCE = tri(
  '价格区间参考：携程 / Trip.com、美团、公开旅游攻略（2026-12 检索），仅作量级提示；实时价格以你查询当天的平台报价为准。本站不代订、不收任何手续费。',
  '價格區間參考：攜程 / Trip.com、美團、公開旅遊攻略（2026-12 檢索），僅作量級提示；即時價格以你查詢當天的平台報價為準。本站不代訂、不收任何手續費。',
  'Price ranges are references from Trip.com, Meituan and public travel guides (retrieved 2026-12), for scale only. Real-time prices depend on the platform on the day you search. We do not book or charge any fee.',
);
