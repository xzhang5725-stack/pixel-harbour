/**
 * 人事登记办事处（办理香港身份证）地点数据。
 *
 * 来源：入境事务处官方新闻稿
 *   https://www.immd.gov.hk/hkt/press/press-releases/20250618.html
 * 坐标：腾讯地图使用的 GCJ-02 坐标系（近似值，用于地图定位参考）
 * 更新时间：2026-12-04
 *
 * 提醒：具体办公时间与是否仍提供服务，以官方页面实时公告为准。
 */

export interface IdCardOffice {
  id: string;
  name: string;
  address: string;
  /** 办公时间（官方文本摘要） */
  hours: string;
  /** 交通指引 */
  transit: string;
  /** 地图坐标（GCJ-02，近似） */
  lat: number;
  lng: number;
  /** 备注 */
  note?: string;
  /** 该办事处是否仍在运作 */
  active: boolean;
  source: string;
  updatedAt: string;
}

export const ID_CARD_OFFICES: IdCardOffice[] = [
  {
    id: 'hk-island',
    name: '港岛办事处',
    address: '香港湾仔告士打道 7 号入境事务大楼 8 楼',
    hours: '星期一至五：09:00 - 16:30；星期六：09:00 - 12:30；星期日及公众假期休息',
    transit: '港铁湾仔站 A5 出口',
    lat: 22.2799,
    lng: 114.1728,
    active: true,
    source: '入境事务处 immd.gov.hk',
    updatedAt: '2026-12-04',
  },
  {
    id: 'kowloon',
    name: '九龙办事处',
    address: '九龙深水埗长沙湾道 303 号长沙湾政府合署 3 楼',
    hours: '星期一至五：09:00 - 16:30；星期六：09:00 - 12:30；星期日及公众假期休息',
    transit: '港铁深水埗站 C1 出口',
    lat: 22.3296,
    lng: 114.1613,
    active: true,
    source: '入境事务处 immd.gov.hk',
    updatedAt: '2026-12-04',
  },
  {
    id: 'tseung-kwan-o',
    name: '将军澳办事处',
    address: '将军澳宝邑路 61 号入境事务处总部行政大楼 3 楼（登记服务）及行政大楼 1 楼（领证服务）',
    hours: '星期一至五：08:45 - 16:30；星期六：09:00 - 11:30',
    transit: '港铁将军澳站，步行约 5 分钟',
    lat: 22.3153,
    lng: 114.2625,
    active: true,
    source: '入境事务处 immd.gov.hk',
    updatedAt: '2026-12-04',
  },
  {
    id: 'fo-tan',
    name: '火炭办事处',
    address: '火炭乐景街 2 至 18 号银禧荟 4 楼 405 至 407 号舖位',
    hours: '星期一至五：09:00 - 12:45、14:00 - 16:30；星期六：09:00 - 12:30',
    transit: '港铁火炭站步行可达',
    lat: 22.3873,
    lng: 114.1903,
    active: true,
    source: '入境事务处 immd.gov.hk',
    updatedAt: '2026-12-04',
  },
  {
    id: 'tuen-mun',
    name: '屯门办事处',
    address: '屯门兆麟街 19 号屯门兆麟政府综合大楼 3 楼',
    hours: '星期一至五：09:00 - 12:45、14:00 - 16:30；星期六：09:00 - 12:30',
    transit: '港铁屯门站 C1 出口',
    lat: 22.3893,
    lng: 113.9763,
    active: true,
    source: '入境事务处 immd.gov.hk',
    updatedAt: '2026-12-04',
  },
  {
    id: 'yuen-long',
    name: '元朗办事处',
    address: '元朗桥乐坊 2 号元朗政府合署 1 楼',
    hours: '星期一至五：09:00 - 16:30；星期六：09:00 - 12:30',
    transit: '港铁元朗站步行可达',
    lat: 22.4444,
    lng: 114.0225,
    active: true,
    source: '入境事务处 immd.gov.hk',
    updatedAt: '2026-12-04',
  },
  {
    id: 'kwun-tong',
    name: '观塘（临时）办事处',
    address: '观塘伟业街 223 至 231 号宏利金融中心 2 楼 1 号舖位（登记服务）及宏利金融中心 A 座 3 楼 1B 号舖位（领证服务）',
    hours: '星期一至六：08:00 - 22:00',
    transit: '港铁观塘站',
    lat: 22.3104,
    lng: 114.2286,
    note: '临时办事处，已公布停止服务（最后申请日期 2025 年 10 月 11 日，领证服务至 2025 年 10 月 25 日，2025 年 10 月 27 日起停止服务）。请以官方最新公告为准。',
    active: false,
    source: '入境事务处 immd.gov.hk 官方新闻稿',
    updatedAt: '2026-12-04',
  },
];

export const ID_CARD_BOOKING_URL = 'https://www.gov.hk/icbooking';
export const ID_CARD_PHONE = '(852) 2598 0888';

/** 身份证办理流程步骤。 */
export const ID_CARD_STEPS: { title: string; detail: string; link?: { label: string; url: string } }[] = [
  {
    title: '1. 确认你是否需要办理',
    detail:
      '首次抵港的新来港人士（持单程证抵港者除外）通常需要在获准逗留后 30 天内办理香港身份证登记。年满 11 岁的香港居民也须登记身份证。',
  },
  {
    title: '2. 网上预约',
    detail:
      '各人事登记办事处实行配额制度，必须先预约取得配额。可预约由下一个工作天起 96 个工作天内的日子。',
    link: { label: '网上预约申领身份证（官方）', url: ID_CARD_BOOKING_URL },
  },
  {
    title: '3. 准备文件并到场',
    detail:
      '按预约时间前往指定办事处，携带所需旅行证件与相关证明文件，按职员指引完成登记与拍照程序。',
    link: {
      label: '人事登记办事处地址与办公时间',
      url: 'https://www.immd.gov.hk/hkt/press/press-releases/20250618.html',
    },
  },
  {
    title: '4. 领取身份证',
    detail:
      '新智能身份证一般于申请后约 10 个工作天起，以邮寄或亲身领取方式送出（以办事处告知为准）。',
  },
  {
    title: '5. 谨防代办广告',
    detail:
      '办理香港身份证没有任何"代办包过"服务。正规途径只有官方预约 + 本人到场这一条。',
    link: { label: '查看风险提示', url: '#risk' },
  },
];
