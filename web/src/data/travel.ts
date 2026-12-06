/**
 * 旅游分支数据：偏好、路线、口岸、交通、支付。
 *
 * 关键规则：使用港澳通行证（旅游签注 G/L）赴港，每次逗留不超过 7 天。
 * 该规则在问卷中强制校验，不可选择超过 7 天。
 */

/** 港澳通行证旅游签注的最长停留天数。 */
export const MAINLAND_PERMIT_MAX_DAYS = 7;

/** 停留时长选项（港澳通行证下上限被强制为 7）。 */
export const STAY_DURATION_OPTIONS = [
  { days: 1, label: '1 天（当天往返）', desc: '适合一日游，走访中环/尖沙咀主要景点' },
  { days: 2, label: '2 天', desc: '市区 + 主题景点组合' },
  { days: 3, label: '3 天', desc: '首次到访的常见时长' },
  { days: 4, label: '4 天', desc: '加一日离岛或海洋公园' },
  { days: 5, label: '5 天', desc: '慢节奏，含购物与美食日' },
  { days: 6, label: '6 天', desc: '充分覆盖主要区域' },
  { days: 7, label: '7 天', desc: '港澳通行证旅游签注的停留上限' },
  { days: 8, label: '8 天', desc: '超过 7 天需使用符合期限的其他证件或拆分行程' },
  { days: 10, label: '10 天', desc: '超过 7 天需使用符合期限的其他证件或拆分行程' },
  { days: 14, label: '14 天', desc: '深度游；使用旅游签注时请拆成两次行程' },
];

/** 旅行偏好（多选）。 */
export interface TravelPreference {
  id: string;
  label: string;
  emoji: string;
  /** 该偏好对应的推荐要点 */
  recommendations: string[];
  /** 建议停留的天数占比 */
  timeShare: string;
}

export const TRAVEL_PREFERENCES: TravelPreference[] = [
  {
    id: 'scenery',
    label: '看风景 / 自然风光',
    emoji: '🏞️',
    recommendations: [
      '大屿山：昂坪、大澳渔村、山顶缆车（需提前看天气与缆车开放情况）',
      '西贡：桥咀洲连岛、咸田、桥咀洲 beach 需查潮汐表',
      '青衣、九针：青衣自然径，适合轻徒步',
      '维多利亚港与太平山夜景',
    ],
    timeShare: '建议安排 2 天',
  },
  {
    id: 'islands',
    label: '离岛 / 上岛',
    emoji: '⛴️',
    recommendations: [
      '大屿山（东涌/梅窝）：需乘昂坪 360 或船班，注意班次与提前购票',
      '南丫岛：榕树湾索道、洪圣爷庙，适合半日',
      '坪洲：悠闲，公共交通班次较少，需留意回程',
      '长洲：方便，适合 1 日慢游',
      '离岛渡轮与离岛巴士班次较少，出发前务必查时刻表',
    ],
    timeShare: '建议安排 1 天',
  },
  {
    id: 'city',
    label: '城市街景 / 室内景点',
    emoji: '🏙️',
    recommendations: [
      '中环—上环：半山扶梯、摩罗上街、化身 cake 排队区',
      '尖沙咀：星光大道、海港城、K11 Musea',
      '金钟—太古：商场与美术馆（室内为主，避雨首选）',
      '西九文化区：M+ 与故宫文化博物馆（需预约）',
    ],
    timeShare: '建议安排 2 天',
  },
  {
    id: 'shopping',
    label: '购物',
    emoji: '🛍️',
    recommendations: [
      '铜锣湾：渣甸坊、皇室堡、时代广场（时尚与百货）',
      '尖沙咀咀海港城与海港城 Telford（品牌较集中）',
      '上环荷李活商业中心（潮流与小众）',
      '旺角女人街、波鞋街（波鞋街转名为「波鞋街」周边）',
      'Citygate Outlets（东涌，接近机场与离岛）',
      '提醒：注意假货与代购风险，付款优先用正规渠道',
    ],
    timeShare: '建议安排 1 天',
  },
  {
    id: 'photo',
    label: '打卡拍照',
    emoji: '📸',
    recommendations: [
      '西九龙高鐵站：维多利亚港与「天空繁星」光纤艺术',
      '石澳、浅水湾：海岸线与落日',
      '油麻地庙街与霓虹招牌（夜间，注意人流）',
      '中环街市（砵甸乍街）：百年建筑与手作小店',
      '鲤鱼门、将军澳：工业与旧香港氛围',
    ],
    timeShare: '建议穿插在各天',
  },
  {
    id: 'food',
    label: '吃美食',
    emoji: '🍜',
    recommendations: [
      '茶餐厅：冰室文化，菠萝油与奶茶',
      '烧味：斩料师傅的烧鹅与叉烧',
      '点心：莲香楼等传统茶楼',
      '小食：鸡蛋仔、车仔面、煲仔饭',
      '海鲜：避风塘炒蟹（注意卫生与价格）',
      '甜品：丝袜奶茶配蛋挞、芒果糯米糍',
      '建议用 OpenRice 等平台查营业时间，热门店可提前取号',
    ],
    timeShare: '建议安排 1 天',
  },
  {
    id: 'family',
    label: '亲子 / 家庭',
    emoji: '👨‍👩‍👧',
    recommendations: [
      '香港迪士尼乐园（建议 1 整天）',
      '海洋公园（建议 1 整天，山顶缆车观景）',
      '香港科学馆与太空馆（西九）',
      '星光大道与尖沙咀海滨',
      '雨天备选：室内馆与商场',
    ],
    timeShare: '建议安排 2 天',
  },
];

/** 按偏好组合生成的一日路线建议。 */
export interface DayPlan {
  day: number;
  theme: string;
  spots: string[];
  transit: string;
  tip: string;
}

/** 生成路线：依据偏好权重分配到天数。 */
export function buildDayPlans(prefs: string[], days: number): DayPlan[] {
  const active = TRAVEL_PREFERENCES.filter((p) => prefs.includes(p.id));
  const plans: DayPlan[] = [];

  const city = active.find((p) => p.id === 'city');
  const scenery = active.find((p) => p.id === 'scenery');
  const islands = active.find((p) => p.id === 'islands');
  const food = active.find((p) => p.id === 'food');
  const shopping = active.find((p) => p.id === 'shopping');
  const photo = active.find((p) => p.id === 'photo');
  const family = active.find((p) => p.id === 'family');

  const slots: Omit<DayPlan, 'day'>[] = [];

  if (family) {
    slots.push({
      theme: '主题乐园日',
      spots: ['香港迪士尼乐园（全天）'],
      transit: '港铁东涌线往欣澳站，出闸即达',
      tip: '提前在官方 App 查看表演时间与快速通票；穿舒适鞋。',
    });
    slots.push({
      theme: '海港与海洋日',
      spots: ['香港海洋公园', '浅水湾（顺路）'],
      transit: '南港岛线往海洋公园站',
      tip: '山顶缆车看海景，注意末班时间。',
    });
  }

  if (islands) {
    slots.push({
      theme: '离岛日',
      spots: islands.recommendations.slice(0, 3),
      transit: '中环 5 号码头乘渡轮至东涌/南丫岛，或乘 昂坪 360',
      tip: '离岛交通班次少，先查返程时间再定行程；留意末班船。',
    });
  }

  if (city) {
    slots.push({
      theme: '中环上环城市漫步',
      spots: ['半山扶梯 → 摩罗上街 → 中环街市 → 半山观景台'],
      transit: '港铁中环站 + 半山扶梯',
      tip: '扶梯是单向系统，上行体验最佳，注意排队时间。',
    });
    slots.push({
      theme: '尖沙咀与西九文化区',
      spots: ['尖沙咀海滨星光大道', 'K11 Musea', 'M+ 与故宫文化博物馆（需预约）'],
      transit: '港铁尖沙咀站步行可达',
      tip: '博物馆建议提前网上预约免费时段。',
    });
  }

  if (scenery) {
    slots.push({
      theme: '山海风景日',
      spots: scenery.recommendations.slice(0, 3),
      transit: '港铁东涌线往东涌，再转巴士至山径入口',
      tip: '查潮汐与天气；夏季注意防晒与补水。',
    });
  }

  if (shopping) {
    slots.push({
      theme: '购物日',
      spots: shopping.recommendations.slice(0, 3),
      transit: '港铁铜锣湾站、尖沙咀站、旺角站',
      tip: '结账用正规渠道，注意退税与单据保存。',
    });
  }

  if (food) {
    slots.push({
      theme: '美食日',
      spots: ['茶餐厅早餐', '烧味午餐', '点心下午茶', '街头小食与糖水'],
      transit: '以港铁与步行串联，集中在铜锣湾/尖沙咀',
      tip: '热门餐厅提前取号；留意小费与支付方式。',
    });
  }

  if (photo) {
    slots.push({
      theme: '打卡日',
      spots: photo.recommendations.slice(0, 3),
      transit: '港铁加短途步行，傍晚安排海边日落机位',
      tip: '日落前 1 小时到位；夜间注意人流行走。',
    });
  }

  if (slots.length === 0) {
    slots.push({
      theme: '经典初次到访',
      spots: ['中环—太平山', '尖沙咀星光大道与海港城', '铜锣湾购物与美食', '浅水湾与石澳'],
      transit: '港铁为主',
      tip: '第一天不要排太满，先适应节奏。',
    });
  }

  for (let i = 0; i < Math.max(days, 1); i++) {
    plans.push({ day: i + 1, ...slots[i % slots.length]! });
  }
  return plans;
}

/** 内地与香港的交通方式。 */
export interface TransportOption {
  id: string;
  mode: string;
  from: string;
  to: string;
  duration: string;
  cost: string;
  detail: string;
  officialLinks: { label: string; url: string }[];
}

export const TRANSPORT_OPTIONS: TransportOption[] = [
  {
    id: 'hsr',
    mode: '高铁',
    from: '广州南 / 深圳北 / 长沙等',
    to: '香港西九龙',
    duration: '广州南约 1 小时；深圳北约 20 分钟',
    cost: '视出发地与班次而定',
    detail:
      '在西九龙站一次性完成内地与香港的出入境手续。注意「一地两检」的流程：上车前需先过内地安检与香港出境检查，下车后走香港入境通道。',
    officialLinks: [{ label: '中国铁路 12306', url: 'https://www.12306.cn/' }],
  },
  {
    id: 'flight',
    mode: '飞机',
    from: '各国际机场',
    to: '香港国际机场',
    duration: '约 3-5 小时（含往返与过关）',
    cost: '视航线而定',
    detail:
      '香港国际机场位于大屿山，连接市区有机场快线（约 24 分钟到中环）、巴士与出租车。抵港后需先到机场入境大堂办理入境手续。',
    officialLinks: [{ label: '香港国际机场', url: 'https://www.hongkongairport.com/' }],
  },
  {
    id: 'land-port',
    mode: '陆路口岸',
    from: '深圳各区',
    to: '香港各区',
    duration: '视口岸与过关排队情况',
    cost: '地铁/巴士单程约几十元人民币',
    detail:
      '深圳湾、罗湖、福田、皇岗等口岸连接不同区域。选择哪个口岸取决于你的目的地与行李量：去福田/罗湖方向走福田或罗湖；去西部/南山走深圳湾。',
    officialLinks: [{ label: '入境事务处：管制站开放时间', url: 'https://www.immd.gov.hk/hkt/contactus/control_points.html' }],
  },
  {
    id: 'cross-border-bus',
    mode: '跨境巴士',
    from: '深圳/广州各口岸',
    to: '香港市区多个上落点',
    duration: '约 1.5-3 小时',
    cost: '单程约 100-250 元人民币',
    detail: '班车多在指定口岸上车、途经口岸直达市区上下客点，不必自己换乘地铁。深夜时段班次减少。',
    officialLinks: [{ label: '入境事务处：管制站开放时间', url: 'https://www.immd.gov.hk/hkt/contactus/control_points.html' }],
  },
  {
    id: 'ferry',
    mode: '渡轮',
    from: '深圳/珠海/中山',
    to: '香港中环/尖沙咀/屯门等码头',
    duration: '约 40-90 分钟',
    cost: '单程约 150-300 元人民币',
    detail:
      '往返深圳湾与九市区班次较密。渡轮受天气影响较大，台风季可能停航，出发前确认班次。',
    officialLinks: [{ label: '入境事务处：管制站开放时间', url: 'https://www.immd.gov.hk/hkt/contactus/control_points.html' }],
  },
];

/** 口岸清单（开放时间来自入境事务处管制站页面）。 */
export interface ControlPoint {
  id: string;
  name: string;
  hours: string;
  note: string;
  /** 适合去往的方向 */
  serves: string;
}

export const CONTROL_POINTS: ControlPoint[] = [
  { id: 'airport', name: '香港国际机场', hours: '一号客运大楼全日 24 小时；二号客运大楼 05:15 - 翌日 00:15', note: '旅客轮候时间较短', serves: '抵离港航班' },
  { id: 'lohu', name: '罗湖', hours: '06:30 - 24:00', note: '主要陆路边境，繁忙时段轮候较长', serves: '深圳东部、东铁线罗湖站' },
  { id: 'huanggang', name: '皇岗', hours: '全日 24 小时', note: '首个采用合作查验、一次放行模式的陆路边境管制站', serves: '跨境巴士与货车' },
  { id: 'lomachen', name: '落马洲支线', hours: '06:30 - 22:30', note: '东铁线落马洲站', serves: '福田口岸方向' },
  { id: 'man Kam To', name: '文锦渡', hours: '07:00 - 22:00', note: '旅客轮候时间较短', serves: '新界东北、跨境巴士' },
  { id: 'stout', name: '沙头角', hours: '通关服务已暂停，直至另行公布', note: '暂停服务', serves: '—' },
  { id: 'china-ferry', name: '中国客运码头', hours: '07:00 - 24:00', note: '旅客轮候时间较短', serves: '内河航线' },
  { id: 'hk-macau-ferry', name: '港澳客轮码头', hours: '全日 24 小时', note: '旅客轮候时间较短', serves: '往澳门航线' },
  { id: 'shenzhen-bay', name: '深圳湾', hours: '旅检大楼及私家车客运 06:30 - 24:00；货车全日 24 小时', note: '繁忙陆路边境之一', serves: '深圳西部、南山' },
  { id: 'kaitak', name: '启德邮轮码头', hours: '07:00 - 23:00（视邮轮停泊情况更改）', note: '旅客轮候时间较短', serves: '邮轮旅客' },
  { id: 'west-kowloon', name: '高铁西九龙', hours: '06:30 - 23:30', note: '繁忙时段轮候较长', serves: '高铁往来内地' },
  { id: 'hzm-bridge', name: '港珠澳大桥', hours: '全日 24 小时', note: '连接香港、珠海、澳门的陆路边境管制站', serves: '珠海、澳门' },
  { id: 'huanggang2', name: '香园围', hours: '07:00 - 22:00', note: '首个可让人车直达的陆路边境管制站', serves: '新界东' },
];

/** 港澳通行证与签注说明。 */
export interface PermitGuide {
  title: string;
  detail: string;
  officialLinks: { label: string; url: string }[];
}

export const PERMIT_GUIDE: PermitGuide[] = [
  {
    title: '证件名称',
    detail:
      '《往来港澳通行证》，俗称「回乡证」。由内地公安机关出入境管理部门签发，用来进出香港和澳门。',
    officialLinks: [{ label: '国家移民管理局', url: 'https://www.nia.gov.cn/' }],
  },
  {
    title: '旅游签注（G 签 / L 签）',
    detail:
      '个人旅游签注为 G 签，团队旅游签注为 L 签。持此签注每次在香港的逗留时间不超过 7 天。签注有 3 个月一次、3 个月两次、1 年一次、1 年二次等类型，在有效期内可多次进出，每次停留仍不超过 7 天。',
    officialLinks: [{ label: '国家移民管理局 自助服务查询', url: 'https://s.nia.gov.cn/' }],
  },
  {
    title: '如何办理',
    detail:
      '可在户籍地或居住地的出入境管理部门窗口办理，部分城市支持自助签注设备现场制发。需准备身份证、照片等材料。具体所需材料与办理时间以当地出入境管理部门要求为准。',
    officialLinks: [{ label: '国家移民管理局', url: 'https://www.nia.gov.cn/' }],
  },
  {
    title: '「一签多行」',
    detail:
      '深圳户籍居民或持深圳居住证的非深户可申请「一签多行」：一年内可不限次数往来香港，但每次逗留仍不超过 7 天。其余城市通常是 1 年一次或两次。',
    officialLinks: [{ label: '国家移民管理局', url: 'https://www.nia.gov.cn/' }],
  },
  {
    title: '逗留签 / 学生签（停留更长）',
    detail:
      '已持有效学生签、进入许可或其他逗留身份（如 IANG、受养人签注）的人来港，停留时间以签证/进入许可上列明的逗留期限为准，不受旅游签注「每次 7 天」限制。出行前确认逗留仍未过期，并随身携带有效证件。',
    officialLinks: [{ label: '香港入境事务处', url: 'https://www.immd.gov.hk/' }],
  },
  {
    title: '签注有效期 ≠ 可停留天数',
    detail:
      '常见误区：很多人以为「1 年两次」可以在香港待一年。实际是——每次入境的停留上限是 7 天，用完一次就要再次入境才能重新计算。',
    officialLinks: [{ label: '国家移民管理局 自助服务查询', url: 'https://s.nia.gov.cn/' }],
  },
];

/** 交通卡与支付提示。 */
export interface PaymentTip {
  id: string;
  title: string;
  detail: string;
  officialLinks?: { label: string; url: string }[];
}

export const PAYMENT_TIPS: PaymentTip[] = [
  {
    id: 'octopus',
    title: '八达通（Octopus）',
    detail:
      '香港最通用的电子支付工具，坐车、便利店、快餐店都能用。旅客版八达通（旅客卡）可在机场或指定网点购买并充值，押金通常可退。',
    officialLinks: [{ label: '八达通乘客服务', url: 'https://www.octopus.com.hk/' }],
  },
  {
    id: 'alipay-wechat',
    title: '支付宝 / 微信支付',
    detail:
      '香港多数大型商超、连锁餐厅与便利店已支持「境外钱包 + 实时汇率」付款。留意是否免手续费，以及部分小店仍只收八达通或现金。',
  },
  {
    id: 'card',
    title: '银行卡与现金',
    detail:
      '银联卡、Visa、Mastercard 在多数商家可用；小额商户可能不收卡。建议随身备少量港币现金用于小店、渡轮与庙街等场景。',
    officialLinks: [{ label: '香港金融管理局：持牌货币兑换商', url: 'https://www.hkma.gov.hk/' }],
  },
  {
    id: 'fx',
    title: '汇率与兑换',
    detail:
      '在内地银行或正规兑换点换汇；香港的兑换店集中在中环、尖沙咀与机场。留意银行点差与街边兑换店溢价，金额大时优先找持牌兑换商。',
    officialLinks: [{ label: '香港金融管理局', url: 'https://www.hkma.gov.hk/' }],
  },
  {
    id: 'sim',
    title: '通讯',
    detail:
      '可开通漫游、买本地电话卡，或用香港提供的旅游流量包。地图与支付类 App 建议提前下载离线地图。',
  },
];

/** 旅游风险提示。 */
export const TRAVEL_RISKS: { title: string; detail: string }[] = [
  {
    title: '行前买好保险并存好紧急电话',
    detail: '含医疗与紧急转运的旅游保险成本不高但很有必要；公立医院与急症室费用较高，旅行警示与紧急电话应提前记下。',
  },
  {
    title: '证件原件随身，财物看好',
    detail: '港澳通行证与有效签注是入境必备，照片与复印件无效；人流密集处（旺角、尖沙咀、地铁车厢）注意随身财物。证件遗失须尽快向内地出入境部门报失并办理补发。',
  },
  {
    title: '远离「低价购物团」',
    detail: '街头拉客的低价购物团常把时间塞满购物点，行程自由度极低。想自由行请自己订交通与住宿。',
  },
];
