/**
 * 像素港 PixelHarbour — 吉祥物「小白」多形态像素角色系统。
 *
 * 形象设定（依据项目方提供的参考图重绘）：
 *   白色圆润身体、头顶两枚尖耳、两只小点眼、中央一枚黑色大鼻、
 *   黑色短臂与短腿。整体为黑白高对比的极简像素造型。
 *
 * 合规说明：
 *   1. 像素形态由本站以像素网格（20×20）原创编排，渲染为 SVG 矩形，不引用外部图片；
 *      `official` 形态使用知乎黑客松 S3 官网「技术支持 → OFFICIAL IP → 三视图素材」
 *      提供的刘看山官方素材（赛事规则允许参赛作品使用）。
 *   2. 素材来源：https://hackathon-s3.event.zhihu.com/ （官方 IP 素材包），
 *      仅用于本次黑客松作品展示；不代表知乎官方立场，商标与形象版权归知乎所有。
 *   3. 商用、独立发行或衍生品开发前须另行取得知乎书面许可。
 */

/** 20×20 像素调色板。 */
const PALETTE: Record<string, string> = {
  W: '#ffffff', // 主体白
  K: '#241a35', // 描边 / 眼 / 鼻 / 四肢
  G: '#c9c2d4', // 浅灰（设备）
  D: '#7a6b8f', // 深灰（设备阴影）
  B: '#4dabf7', // 蓝（练习册 / 行李箱）
  L: '#a5d8ff', // 浅蓝
  R: '#ff6b6b', // 红（书包 / 提示）
  O: '#ff9f45', // 橙（书 / 旅行包）
  Y: '#ffd166', // 黄（铅笔 / 地图）
  T: '#1b9aaa', // 青
  N: '#8b5a2b', // 棕（桌面 / 木）
  S: '#d9a066', // 浅棕
  E: '#6b4423', // 深棕
  M: '#3ddc84', // 草绿
  V: '#9d5cff', // 紫
};

const GRID_W = 20;

/**
 * 基础身体骨架（站立）。
 * 列位约定：3/14 为小眼，7-8 为大鼻上沿，5-8 为大鼻中段，两侧 2/15 为手臂。
 */
const BODY: string[] = [
  '...KK.......KK......',
  '..KWWK.....KWWK.....',
  '..KWWK.....KWWK.....',
  '...KWWKKKKKWWWK.....',
  '...KWWWWWWWWWWK.....',
  '..KWWWWWWWWWWWWK....',
  '..KWKWWWWWWWWKWK....',
  '..KWKWWWWWWWWKWK....',
  '..KWKWWKKWWWWKWK....',
  '..KWKWWKKKKWWKWK....',
  '..KWWWWKKKKWWWWK....',
  '..KWWWWWWWWWWWWK....',
  '.KWWWWWWWWWWWWWWK...',
  '.KWKWWWWWWWWWWKWK...',
  '.KWKWWWWWWWWWWKWK...',
  '.KWWWWWWWWWWWWWWK...',
  '.KWWWWWWWWWWWWWWK...',
  '..KWWWWWWWWWWWWK....',
  '..KWWWWWWWWWWWWK....',
  '..KKK.....KKKK......',
];

/** 在基础骨架上覆盖若干行，生成姿态变体。 */
function variant(overrides: Record<number, string>): string[] {
  const rows = [...BODY];
  for (const key of Object.keys(overrides)) {
    rows[Number(key)] = overrides[Number(key)]!;
  }
  return rows;
}

const BLANK: string[] = Array.from({ length: GRID_W }, () => '.'.repeat(GRID_W));

/** 生成透明道具层（20×20，'.' 为透明）。 */
function prop(rows: string[]): string[] {
  const out = [...BLANK];
  rows.forEach((row, i) => {
    out[i] = row;
  });
  return out;
}

/** 拼合：道具层覆盖身体层。 */
function merge(body: string[], over: string[]): string[] {
  return body.map((row, i) => {
    const o = over[i] ?? '';
    let out = '';
    for (let x = 0; x < GRID_W; x += 1) {
      const c = o[x] ?? '.';
      out += c === '.' ? (row[x] ?? '.') : c;
    }
    return out;
  });
}

// ---------------------------------------------------------------------------
// 姿态与道具定义
// ---------------------------------------------------------------------------

/** 可选形态。 */
export type MascotPose =
  | 'wave'
  | 'think'
  | 'celebrate'
  | 'sleep'
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'boat'
  | 'row'
  | 'book'
  | 'pen'
  | 'workbook'
  | 'desk'
  | 'laptop'
  | 'operate'
  | 'phone'
  | 'luggage'
  | 'map'
  | 'camera'
  | 'travelbag'
  | 'bagpack'
  | 'point'
  | 'rest'
  | 'souvenir'
  | 'salute';

interface Sprite {
  rows: string[];
  /** 角色占地宽度（像素），用于居中定位 */
  width: number;
}

const POSES: Record<MascotPose, Sprite> = {
  idle: { rows: BODY, width: GRID_W },

  walk: {
    rows: variant({
      13: '.KWKWWWWWWWWWWKWK...',
      14: '.KWWWWWWWWWWWWWWK...',
      15: '.KWWWWWWWWWWWWWWK...',
      16: '..KWWWWWWWWWWWWK....',
      17: '..KWWWWWWWWWWWWK....',
      18: '..KKKWWWWWWWWKKKK...',
      19: '..KKK......KKKK.....',
    }),
    width: GRID_W,
  },

  run: {
    rows: variant({
      13: '.KWKWWWWWWWWWWKWK...',
      14: '.KWWWWWWWWWWWWWWK...',
      15: '..KWWWWWWWWWWWWK....',
      16: '..KWWWWWWWWWWWWK....',
      17: '..KKWWWWWWWWWWKK....',
      18: '.KKKWWWWWWWWWWWWK...',
      19: 'KKK..........KKK....',
    }),
    width: GRID_W,
  },

  jump: {
    rows: variant({
      13: 'KWKWWWWWWWWWWWWKWK..',
      14: 'KWWWWWWWWWWWWWWWWWK..',
      15: '.KWWWWWWWWWWWWWWK...',
      16: '.KWWWWWWWWWWWWWWK...',
      17: '..KWWWWWWWWWWWWK....',
      18: '..KKKWWWWWWWWKKK....',
      19: '...KK......KK.......',
    }),
    width: GRID_W,
  },

  /** 划船：坐姿，双手前伸握桨。 */
  boat: {
    rows: variant({
      6: '..KWKWWWWWWWWKWK....',
      7: '..KWKWWWWWWWWKWK....',
      8: '..KWKWWKKWWWWKWK....',
      9: '..KWKWWKKKKWWKWK....',
      10: '..KWWWWKKKKWWWWK....',
      11: '..KWWWWWWWWWWWWK....',
      12: '.KWWWWWWWWWWWWWWK...',
      13: 'KWKWWWWWWWWWWWWWWK..',
      14: 'KWWWWWWWWWWWWWWWWWK..',
      15: '.KWWWWWWWWWWWWWWK...',
      16: '.KWWWWWWWWWWWWWWK...',
      17: '..KKWWWWWWWWWWKK....',
      18: '...KKKWWWWWWKKK.....',
      19: '....KK......KK......',
    }),
    width: GRID_W,
  },

  /** 指路：伸手指路 + 路牌。 */
  row: { rows: BODY, width: GRID_W },

  /** 抱书（橙红硬皮书）。 */
  book: {
    rows: merge(
      BODY,
      prop([
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '..........RRRRR......',
        '.........RYYYYYR.....',
        '.........RYYYYYR.....',
        '.........RRRRRRR.....',
        '..........RRRRR......',
        '....................',
        '....................',
        '....................',
      ]),
    ),
    width: GRID_W,
  },

  /** 拿笔写字。 */
  pen: {
    rows: merge(
      variant({
        13: '.KWKWWWWWWWWWWKWK...',
        14: '.KWKWWWWWWWWWWKWK...',
        15: '.KWWWWWWWWWWWWWWK...',
        16: '.KWWWWWWWWWWWWWWK...',
      }),
      prop([
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '............YY......',
        '...........Y.Y......',
        '..........Y..Y......',
        '.........K...Y......',
        '....................',
        '....................',
        '....................',
        '....................',
      ]),
    ),
    width: GRID_W,
  },

  /** 抱练习册（蓝色）。 */
  workbook: {
    rows: merge(
      BODY,
      prop([
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '..........BBBBB......',
        '.........BLLLLLB.....',
        '.........BLLLLLB.....',
        '.........BBBBBBB.....',
        '..........BBBBB......',
        '....................',
        '....................',
        '....................',
      ]),
    ),
    width: GRID_W,
  },

  /** 桌前学习：木桌 + 摊开的书。 */
  desk: {
    rows: merge(
      variant({
        15: '.KWWWWWWWWWWWWWWK...',
        16: '.KWWWWWWWWWWWWWWK...',
        17: '..KWWWWWWWWWWWWK....',
      }),
      prop([
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '..NNNNNNNNNNNNNNNN..',
        '..NWWNNNNNNNNNNWWN..',
        '..NNNNNNNNNNNNNNNN..',
        '...N..............N..',
        '....................',
      ]),
    ),
    width: GRID_W,
  },

  /** 拿笔记本电脑。 */
  laptop: {
    rows: merge(
      variant({
        13: '.KWKWWWWWWWWWWKWK...',
        14: '.KWKWWWWWWWWWWKWK...',
        15: '.KWWWWWWWWWWWWWWK...',
        16: '.KWWWWWWWWWWWWWWK...',
      }),
      prop([
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '..........GGGG......',
        '.........GGGGGG.....',
        '.........GDDGGGG....',
        '.........GGGGGGGG...',
        '..........GGGGGG....',
        '....................',
        '....................',
        '....................',
      ]),
    ),
    width: GRID_W,
  },

  /** 电脑前工作：坐在工位，屏幕在侧。 */
  operate: {
    rows: merge(
      variant({
        13: '.KWKWWWWWWWWWWKWK...',
        14: '.KWKWWWWWWWWWWWWK...',
        15: '.KWWWWWWWWWWWWWWK...',
        16: '..KWWWWWWWWWWWWK....',
        17: '..KKWWWWWWWWWWKK....',
        18: '...KKWWWWWWWWKK.....',
        19: '....KK......KK......',
      }),
      prop([
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '..GGGGGGGGGGGG......',
        '..GDDDDDDDDDDDG......',
        '..GDLLLLLLLLLDG......',
        '..GDDDDDDDDDDDG......',
        '..GGGGGGGGGGGG......',
        '....DDDDDDDD........',
        '..NNNNNNNNNNNN......',
        '..N..........N......',
        '..N..........N......',
      ]),
    ),
    width: GRID_W,
  },

  /** 手机沟通。 */
  phone: {
    rows: merge(
      variant({
        13: '.KWKWWWWWWWWWWKWK...',
        14: '.KWKWWWWWWWWWWKWK...',
        15: '.KWWWWWWWWWWWWWWK...',
        16: '.KWWWWWWWWWWWWWWK...',
      }),
      prop([
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '..K..................',
        '..KG.................',
        '..KGG................',
        '..KG................',
        '..K..................',
        '....................',
        '....................',
        '....................',
        '....................',
      ]),
    ),
    width: GRID_W,
  },

  /** 拉行李箱。 */
  luggage: {
    rows: merge(
      BODY,
      prop([
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '...............GG....',
        '...............BB....',
        '...........BB.BBBB...',
        '..........BBBBBBBB...',
        '..........BBBBBBBB...',
        '..........KKKKKKKK...',
      ]),
    ),
    width: GRID_W,
  },

  /** 举地图。 */
  map: {
    rows: merge(
      variant({
        13: 'KWKWWWWWWWWWWWWWWK..',
        14: 'KWWWWWWWWWWWWWWWWWK..',
        15: '.KWWWWWWWWWWWWWWK...',
        16: '.KWWWWWWWWWWWWWWK...',
      }),
      prop([
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '.MMMMMMMMMMMMMMMMMM.',
        '.MYYMMMMMYMMMMMYYMM.',
        '.MYMYYMMMYYMYMYMYMM.',
        '.MMMMMMMMMMMMMMMMMM.',
        '.MYYMYMYMYMMMMYYMMM.',
        '.MMMMMMMMMMMMMMMMMM.',
        '....................',
        '....................',
        '....................',
      ]),
    ),
    width: GRID_W,
  },

  /** 拿相机。 */
  camera: {
    rows: merge(
      variant({
        13: '.KWKWWWWWWWWWWKWK...',
        14: '.KWKWWWWWWWWWWKWK...',
        15: '.KWWWWWWWWWWWWWWK...',
        16: '.KWWWWWWWWWWWWWWK...',
      }),
      prop([
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '.....KKKKKK.........',
        '....KKGGGGGGKK......',
        '....KGGKKGGGGK......',
        '....KGGKKGGGGK......',
        '....KKGGGGGGKK......',
        '.....KKKKKK.........',
        '....................',
        '....................',
        '....................',
      ]),
    ),
    width: GRID_W,
  },

  /** 背旅行包（橙色大包）。 */
  travelbag: {
    rows: merge(
      BODY,
      prop([
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '..OOOOOOOO..........',
        '..ONNNNNNO..........',
        '..ONNNNNNO..........',
        '..OOOOOOOO..........',
        '..ONNNNNNO..........',
        '..ONNNNNNO..........',
        '..OOOOOOOO..........',
        '..ONNNNNNO..........',
        '..OOOOOOOO..........',
        '..ONNNNNNO..........',
        '..OOOOOOOO..........',
        '....................',
      ]),
    ),
    width: GRID_W,
  },

  /** 背书包（红色）。 */
  bagpack: {
    rows: merge(
      BODY,
      prop([
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '..RRRRRR............',
        '..RNNNNR............',
        '..RNNNNR............',
        '..RRRRRR............',
        '..RNNNNR............',
        '..RNNNNR............',
        '..RRRRRR............',
        '..RNNNNR............',
        '..RRRRRR............',
        '..RNNNNR............',
        '..RRRRRR............',
        '....................',
      ]),
    ),
    width: GRID_W,
  },

  /** 伸人指路：一侧手臂伸直。 */
  point: {
    rows: variant({
      13: '.KWKWWWWWWWWWWWWWK..',
      14: '.KWKWWWWWWWWWWWWWWK.',
      15: '.KWWWWWWWWWWWWWWWWK.',
      16: '.KWWWWWWWWWWWWWWWWK.',
      17: '..KWWWWWWWWWWWWWWK..',
      18: '..KKKWWWWWWWWWWKKK..',
      19: '...KK......KKKK.....',
    }),
    width: GRID_W,
  },

  /** 路边休息：坐在草地上。 */
  rest: {
    rows: variant({
      12: '.KWWWWWWWWWWWWWWK...',
      13: '.KWKWWWWWWWWWWKWK...',
      14: '.KWKWWWWWWWWWWKWK...',
      15: '.KWWWWWWWWWWWWWWK...',
      16: '.KWWWWWWWWWWWWWWK...',
      17: '..KWWWWWWWWWWWWK....',
      18: '..KKKWWWWWWWWKKK....',
      19: '...KKKK....KKKK.....',
    }),
    width: GRID_W,
  },

  /** 拿纪念品。 */
  souvenir: {
    rows: merge(
      variant({
        13: '.KWKWWWWWWWWWWKWK...',
        14: '.KWKWWWWWWWWWWKWK...',
        15: '.KWWWWWWWWWWWWWWK...',
        16: '.KWWWWWWWWWWWWWWK...',
      }),
      prop([
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '.............TT.....',
        '............TT.TT....',
        '............TTTT.....',
        '.............TT......',
        '....................',
        '....................',
        '....................',
      ]),
    ),
    width: GRID_W,
  },


  /** 挥手打招呼（开场 / 引导）。 */
  wave: {
    rows: merge(
      variant({
        13: '.KWKWWWWWWWWWWWWK...',
        14: '.KWKWWWWWWWWWWWWK...',
      }),
      prop([
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '...................K',
        '..................KW',
        '..................KW',
        '.................KW.',
        '.................KW.',
        '................KK..',
        '....................',
        '...........Y........',
        '..........Y.Y.......',
        '...........Y........',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
      ]),
    ),
    width: GRID_W,
  },

  /** 思考（头顶问号）。 */
  think: {
    rows: merge(
      BODY,
      prop([
        '....................',
        '....................',
        '..............KKKK..',
        '.............K...K..',
        '.............K..K...',
        '...............KK...',
        '...............K....',
        '...............K....',
        '....................',
        '...............K....',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
      ]),
    ),
    width: GRID_W,
  },

  /** 庆祝（双手举起 + 彩纸）。 */
  celebrate: {
    rows: merge(
      variant({
        11: '.KWWWWWWWWWWWWWWK...',
        12: 'KWKWWWWWWWWWWWWWWK..',
        13: 'KWWWWWWWWWWWWWWWWK..',
        14: '.KWWWWWWWWWWWWWWK...',
        15: '.KWWWWWWWWWWWWWWK...',
        18: '..KKKWWWWWWWWKKK....',
        19: '...KK......KK.......',
      }),
      prop([
        '...Y..........R.....',
        '.......B............',
        '.............Y......',
        '...R................',
        '.........B..........',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
      ]),
    ),
    width: GRID_W,
  },

  /** 睡觉 / 休息（闭眼 + Z）。 */
  sleep: {
    rows: merge(
      variant({
        6: '..KWWWWWWWWWWWWK....',
        7: '..KWWWWWWWWWWWWK....',
      }),
      prop([
        '....................',
        '....................',
        '....................',
        '................Z...',
        '...............Z....',
        '...............ZZZ..',
        '....................',
        '..............Z.....',
        '.............Z......',
        '.............ZZZ....',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
      ]),
    ),
    width: GRID_W,
  },

  /** 立正敬礼（用于抵达/确认）。 */
  salute: {
    rows: variant({
      12: '.KWWWWWWWWWWWWWWK...',
      13: 'KWKWWWWWWWWWWWWWWK..',
      14: 'KWWWWWWWWWWWWWWWWWK..',
      15: '.KWWWWWWWWWWWWWWK...',
      16: '.KWWWWWWWWWWWWWWK...',
      17: '..KWWWWWWWWWWWWK....',
      18: '..KKKWWWWWWWWKKK....',
      19: '...KK......KK.......',
    }),
    width: GRID_W,
  },
};

export const MASCOT_POSES = Object.keys(POSES) as MascotPose[];

const POSE_LABEL: Record<MascotPose, string> = {
  wave: '挥手',
  think: '思考',
  celebrate: '庆祝',
  sleep: '睡觉',
  idle: '待机',
  walk: '行走',
  run: '奔跑',
  jump: '跳跃',
  boat: '划船',
  row: '划桨',
  book: '抱书',
  pen: '拿笔写字',
  workbook: '抱练习册',
  desk: '桌前学习',
  laptop: '拿电脑',
  operate: '电脑前工作',
  phone: '手机沟通',
  luggage: '拉行李箱',
  map: '举地图',
  camera: '拿相机',
  travelbag: '背旅行包',
  bagpack: '背书包',
  point: '伸手指路',
  rest: '路边休息',
  souvenir: '拿纪念品',
  salute: '立正报到',
};

/**
 * 任务类型 → 形态映射。
 * 让不同任务需求自动调用对应形象，无需业务代码逐一指定。
 */
export const TASK_POSE: Record<string, MascotPose> = {
  study: 'book',
  studyApply: 'pen',
  studyExam: 'workbook',
  studyDesk: 'desk',
  work: 'operate',
  workPartTime: 'phone',
  workCert: 'book',
  workInterview: 'laptop',
  workResume: 'pen',
  travel: 'luggage',
  travelRoute: 'map',
  travelPhoto: 'camera',
  travelGuide: 'point',
  travelShop: 'souvenir',
  travelRest: 'rest',
  document: 'workbook',
  agent: 'idle',
  confirm: 'salute',
  arrive: 'jump',
};

export function poseForTask(task?: string | null): MascotPose {
  if (!task) return 'idle';
  if (task in TASK_POSE) return TASK_POSE[task]!;
  return 'idle';
}

export interface MascotProps {
  /** 像素缩放倍数（1 = 20×20 CSS 像素） */
  scale?: number;
  pose?: MascotPose;
  className?: string;
  title?: string;
  /** 无障碍描述 */
  label?: string;
  /** 使用知乎黑客松官方提供的刘看山素材，而非像素重绘 */
  official?: boolean;
}

/**
 * React 组件：渲染像素吉祥物。
 * 输出纯 SVG path（按颜色合并），零外部依赖。
 */
export function Mascot({ scale = 3, pose = 'idle', className, title, label, official = false }: MascotProps) {
  const size = GRID_W * scale;
  const alt = label ?? title ?? `刘看山（${POSE_LABEL[pose]}）`;

  // 官方三视图素材（绿幕已抠成透明 PNG）：在关键身份位置直接使用，
  // 比 20×20 像素重绘更贴近知乎官方 IP 形象。
  if (official) {
    return (
      <img
        src={`${import.meta.env.BASE_URL}kanshan-official.png`}
        className={`kanshan-official ${className ?? ''}`.trim()}
        alt={alt}
        title={title}
        data-pose={pose}
        draggable={false}
        style={{ display: 'block', height: Math.round(size * 1.45), width: 'auto', objectFit: 'contain' }}
      />
    );
  }

  const sprite = POSES[pose] ?? POSES.idle;
  const groups = new Map<string, string[]>();

  sprite.rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch === '.') return;
      const fill = PALETTE[ch] ?? PALETTE.W!;
      const list = groups.get(fill) ?? [];
      list.push(`M${x} ${y}h1v1h-1z`);
      groups.set(fill, list);
    });
  });

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox={`0 0 ${GRID_W} ${GRID_W}`}
      role="img"
      aria-label={label ?? title ?? `像素吉祥物（${POSE_LABEL[pose]}）`}
      style={{ imageRendering: 'pixelated', display: 'block' }}
      data-pose={pose}
    >
      {title ? <title>{title}</title> : null}
      {[...groups.entries()].map(([fill, d]) => (
        <path key={fill} d={d.join('')} fill={fill} />
      ))}
    </svg>
  );
}

export { POSE_LABEL };

/** 吉祥物素材来源与授权状态（界面据此显示标注）。 */
export const MASCOT_LICENSE = {
  /** 形象名称 */
  codename: '刘看山',
  /** 素材来源 */
  source: '知乎官方 IP「刘看山」· 黑客松官方三视图素材 + 20×20 像素重绘',
  /** 参考图生成方式 */
  referenceOrigin: '官方素材包：https://hackathon-s3.event.zhihu.com/ → 技术支持 → OFFICIAL IP → 三视图素材',
  /**
   * 使用范围：知乎黑客松参赛作品。
   * 该范围由赛事规则与主办方授权决定，代码无法替代书面授权；
   * 对外商用、独立发行或衍生品开发前，须另行取得知乎书面许可。
   */
  authorization: 'hackathon',
  authorized: true,
  /** 界面徽标文案 */
  badge: '参赛使用',
  /** 是否仍需替换形象 */
  needsReplacement: false,
  /** 说明文案 */
  replaceHint:
    '关键位置直接使用黑客松官方提供的刘看山三视图素材（已在赛事规则授权范围内）；其余动态形态沿用 20×20 像素重绘。参赛范围内按赛事规则使用；商用前请向知乎取得书面授权。',
  /** 面向用户的授权说明 */
  notice:
    '本作品为知乎黑客松参赛项目，站内「刘看山」形象使用赛事官方素材包及像素重绘，仅用于赛事展示，不代表知乎官方立场；商标与形象版权归知乎所有。',
} as const;
