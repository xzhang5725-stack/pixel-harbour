/**
 * 像素港内置知识库（不依赖网络）。
 *
 * 规则：
 *   1. 项目相关问题优先由本地知识库回答，保证与页面规则一致；
 *   2. 无关问题礼貌引导，并给出可提问的示例；
 *   3. 全量三语，避免助手在 EN/繁中出现中文残留。
 */
import { tri, type Triple } from '../lib/i18n';

export interface FaqEntry {
  id: string;
  /** 意图关键词（简/繁/英均匹配） */
  keywords: string[];
  q: Triple;
  a: Triple;
}

/** 项目总结：用于「像素港是什么」类问题。 */
export const PROJECT_SUMMARY: Triple = tri(
  '像素港是一款像素风的「香港一站式服务指南」。你在岛屿地图上选择来港学习、工作或旅游（可多选），系统先列出每条路要什么条件，再按你的情况问相关问题，最后生成可打印的备忘录。它帮你把「需求 → 条件 → 材料 → 顺序 → 时间线」一次理清。积分只保存在你的浏览器本机，不影响任何线上账号。',
  '像素港是一款像素風的「香港一站式服務指南」。你在島嶼地圖上選擇來港學習、工作或旅遊（可多選），系統先列出每條路要什麼條件，再按你的情況問相關問題，最後產生可列印的備忘錄。它幫你把「需求 → 條件 → 材料 → 順序 → 時間線」一次理清。積分只儲存在你的瀏覽器本機，不影響任何線上帳號。',
  'Pixel Harbour is a pixel-art guide to Hong Kong. Pick one or more goals on the island map — study, work, or travel. You first see a needs-to-requirements matrix, then answer only the questions that apply to you, and finally get a printable memo. It turns "what I need → conditions → documents → order → timeline" into one clear plan. Points stay in your browser and are not connected to any online account.',
);

/** 积分规则：避免 FAQ 与页面文案不一致。 */
export const POINTS_RULES: Triple = tri(
  '积分规则：选定第一座岛 +20，三线并行 +40，首次答题 +15，答完当前路径 +60，收集 5 件材料 +30，用过一次直答 +20，必办齐备后合成徽章 +120，每日签到 +5。每件材料收纳 +15、取出 -15，因此反复收纳不会刷分；成就只解锁一次。',
  '積分規則：選定第一座島 +20，三線並行 +40，首次答題 +15，答完當前路徑 +60，收集 5 件材料 +30，用過一次直答 +20，必辦齊備後合成徽章 +120，每日簽到 +5。每件材料收納 +15、取出 -15，因此反覆收納不會刷分；成就只解鎖一次。',
  'Points: first island +20, all three goals +40, first answer +15, finish the path +60, collect 5 items +30, use the assistant once +20, craft the badge after all required items +120, daily check-in +5. Each item gives +15 when taken and -15 when returned, so you cannot farm points; achievements unlock only once.',
);

export const FAQ: FaqEntry[] = [
  {
    id: 'how-to-use',
    keywords: ['怎样使用', '怎么使用', '如何使用', '怎么用', '使用指南', 'how to use', 'get started', '開始使用'],
    q: tri('怎样使用像素港？', '怎樣使用像素港？', 'How do I use Pixel Harbour?'),
    a: tri(
      '三步走：① 在首页岛屿地图点选目的，可多选；② 看完要什么条件后，按你的情况逐题回答，不适用的题会自动跳过；③ 点「生成备忘录」，按必办/建议办/选办查看材料、模板、时间线和官方链接。所有进度自动存在本机，刷新也不会丢。',
      '三步走：① 在首頁島嶼地圖點選目的，可多選；② 看完要什麼條件後，按你的情況逐題回答，不適用的題會自動跳過；③ 點「產生備忘錄」，按必辦/建議辦/選辦查看材料、模板、時間線和官方連結。所有進度自動儲存在本機，重新整理也不會丟。',
      'Three steps: (1) pick your goals on the island map — you can select several; (2) review the matrix, then answer only the questions that apply; (3) build the memo and review required / recommended / optional items, templates, timelines and official links. Progress is saved locally, so refreshing is safe.',
    ),
  },
  {
    id: 'what-can-do',
    keywords: ['能帮我做什么', '能帮什么', '帮我做什么', '功能', 'what can you do', 'features'],
    q: tri('能帮我做什么？', '能幫我做什麼？', 'What can you do?'),
    a: tri(
      '我可以：解释项目规则、概括你的专属清单、告诉你积分和步行进度怎么算、说明避坑要点、带你切换语言；也可以检索公开资料、跳到备忘录结果页。想按专业找学校，就到顶栏「找学校学习」。',
      '我可以：解釋專案規則、概括你的專屬清單、告訴你積分和步行進度怎麼算、說明避坑重點、帶你切換語言；也可以檢索公開資料、跳到備忘錄結果頁。想按專業找學校，就到頂欄「找學校學習」。',
      'I can explain the rules, summarise your checklist, calculate points and walk progress, clarify common pitfalls, switch languages, search public sources, and jump to your memo. To browse schools by subject, open "Find a school" in the top bar.',
    ),
  },
  {
    id: 'how-to-play',
    keywords: ['怎样玩', '怎么玩', '玩法', '游戏', 'how to play', 'gameplay'],
    q: tri('怎样玩？', '怎樣玩？', 'How do I play?'),
    a: tri(
      '把流程当作闯关：选岛 = 选关卡，答题 = 打怪，收材料进背包 = 收集装备，合成徽章 = 通关。选中岛屿时会有白色指示物上下跳动；顶栏有等级、成就和每日签到。游戏化只是帮你保持节奏，不影响真实办理要求。',
      '把流程當作闖關：選島 = 選關卡，答題 = 打怪，收材料進背包 = 收集裝備，合成徽章 = 通關。選中島嶼時會有白色指示物上下跳動；頂欄有等级、成就和每日簽到。遊戲化只是幫你保持節奏，不影響真實辦理要求。',
      'Treat it as a game: islands are levels, questions are encounters, collecting documents is gear, and crafting the badge is the final stage. A white marker bounces on the selected island. Levels, achievements and daily check-in are in the top bar. Gamification never changes real application rules.',
    ),
  },
  {
    id: 'earn-points',
    keywords: ['怎样获得积分', '怎么获得积分', '获得积分', '赚积分', ' earn points', 'xp'],
    q: tri('怎样获得积分？', '怎樣獲得積分？', 'How do I earn points?'),
    a: tri(POINTS_RULES['zh-Hans'], POINTS_RULES['zh-Hant'], POINTS_RULES.en),
  },
  {
    id: 'spend-points',
    keywords: ['积分能做什么', '积分有什么用', '消耗积分', 'spend points', 'use points'],
    q: tri('积分能做什么？', '積分能做什麼？', 'What can I spend points on?'),
    a: tri(
      '积分目前用于解锁等级称号和成就展示（例如「材料猎手」「落脚大师」），只保存在本机浏览器，不兑换现金、不抵扣费用、也不代表任何官方资格。反复收纳同一件材料不会增加积分。',
      '積分目前用於解鎖等級稱号和成就展示（例如「材料獵手」「落腳大師」），只儲存在本機瀏覽器，不兌換現金、不抵扣費用、也不代表任何官方資格。反覆收納同一件材料不會增加積分。',
      'Points unlock level titles and achievements (for example "Collector" and "Master"). They stay in your browser, cannot be cashed in, do not reduce any fee, and are not an official credential. Taking and returning the same item repeatedly does not increase points.',
    ),
  },
  {
    id: 'walk-progress',
    keywords: ['步行进度', '步行进度怎么算', '进度怎么算', 'walk progress'],
    q: tri('步行进度怎么计算？', '步行進度怎麼計算？', 'How is walk progress calculated?'),
    a: tri(
      '进度 = 已回答问题数 ÷ 当前路径可见问题总数。每答一题，吉祥物向前走一段，对应小旗亮起；当前题的旗子标为黄色，未开始的旗子不亮。结果页点击任意已完成的小旗，可以查看该节点的名称、完成状态、完成时间、奖励和说明。',
      '進度 = 已回答問題數 ÷ 當前路徑可見問題總數。每答一題，吉祥物向前走一段，對應小旗亮起；當前題的旗子標為黃色，未開始的旗子不亮。結果頁點擊任意已完成的小旗，可以查看該節點的名稱、完成狀態、完成時間、獎勵和說明。',
      'Progress = answered questions ÷ visible questions on your path. Each answer moves the mascot forward and lights a flag; the current flag is yellow and future flags stay dark. On the result page, click any completed flag to see its name, status, completion time, reward and notes.',
    ),
  },
  {
    id: 'node-reward',
    keywords: ['完成节点', '节点奖励', '完成有什么奖励', 'node reward'],
    q: tri('完成节点有什么奖励？', '完成節點有什麼獎勵？', 'What do I get for finishing a node?'),
    a: tri(
      '完成一个节点会把该问题记为已完成，并计入步行进度；首次答完当前路径会解锁「问到底」成就（+60 积分）。每个问题只计一次，重复修改答案不会重复发奖。成就解锁时右上角会弹出奖励提示，3 秒后自动关闭，也可以点叉立即关。',
      '完成一個節點會把該問題記為已完成，並計入步行進度；首次答完當前路徑會解鎖「問到底」成就（+60 積分）。每個問題只計一次，重複修改答案不會重複發獎。成就解鎖時右上角會彈出獎勵提示，3 秒後自動關閉，也可以點叉立即關閉。',
      'Finishing a node marks it complete and advances walk progress. Finishing the path the first time unlocks the "All answered" achievement (+60 points). Each question counts once; editing an answer does not pay again. The reward toast closes after 3 seconds, or immediately when you click the cross.',
    ),
  },
  {
    id: 'reward-popup',
    keywords: ['奖励弹窗', '弹窗怎么关', '自动关闭', 'reward popup', 'close popup'],
    q: tri('奖励弹窗怎么关闭？', '獎勵彈窗怎麼關閉？', 'How do I close the reward popup?'),
    a: tri(
      '奖励弹窗出现后，如果不操作，会在 3 秒后自动消失；点右侧的「×」会立即关闭。多个成就会排队显示，不会互相覆盖，也不会重复触发。',
      '獎勵彈窗出現後，如果不操作，會在 3 秒後自動消失；點右側的「×」會立即關閉。多個成就會排隊顯示，不會互相覆蓋，也不會重複觸發。',
      'The reward toast disappears automatically after 3 seconds, or immediately when you click the cross. Multiple achievements are queued, so none are overwritten and none trigger twice.',
    ),
  },
  {
    id: 'pitfalls',
    keywords: ['避坑', '注意什么', '风险', '低价购物团', 'pitfalls', 'scam'],
    q: tri('避坑要注意什么？', '避坑要注意什麼？', 'What pitfalls should I watch out for?'),
    a: tri(
      '重点四条：① 远离街头拉客的低价购物团，行程会被购物点占满；② 港澳通行证与有效签注必须随身带原件，照片和复印件无效；③ 购买含医疗与紧急转运的旅游保险，并把紧急电话存好；④ 任何声称「包过、代办证件、内部推荐」的中介都不要相信，本站也不提供代办服务。',
      '重點四條：① 遠離街頭拉客的低價購物團，行程會被購物點佔滿；② 港澳通行證與有效簽註必須隨身帶原件，照片和影本無效；③ 購買含醫療與緊急轉運的旅遊保險，並把緊急電話存好；④ 任何聲稱「包過、代辦證件、內部推薦」的中介都不要相信，本站也不提供代辦服務。',
      'Four key points: (1) avoid low-price shopping tours — your itinerary will be filled with shops; (2) carry the original travel permit and valid endorsement; photos and copies are not accepted; (3) buy insurance covering medical care and emergency evacuation and save emergency numbers; (4) never trust agents promising "guaranteed passes", document proxies or "internal referrals". We do not provide such services either.',
    ),
  },
  {
    id: 'language',
    keywords: ['切换语言', '语言', '英文', '繁体', 'change language', 'english'],
    q: tri('如何切换语言？', '如何切換語言？', 'How do I change the language?'),
    a: tri(
      '点顶栏语言按钮，在「简 / 繁 / EN」之间选择即可立即生效，选择会保存在本机，下次打开仍然是你选的语言。繁体模式下全站使用繁体字，英文模式下界面、FAQ 和港校专业信息均为英文。',
      '點頂欄語言按鈕，在「簡 / 繁 / EN」之間選擇即可立即生效，選擇會儲存在本機，下次開啟仍然是你選的語言。繁體模式下全站使用繁體字，英文模式下介面、FAQ 和港校專業資訊均為英文。',
      'Use the language buttons in the top bar: 简 / 繁 / EN. The change is instant and saved locally. Traditional Chinese mode converts the whole site; English mode translates the interface, FAQ and school information.',
    ),
  },
];

/** 无关问题的引导语（三语）。 */
export const UNRELATED: Triple = tri(
  '我主要回答像素港相关的问题。你可以试着问我：怎样使用像素港？怎样获得积分？步行进度怎么计算？避坑要注意什么？',
  '我主要回答像素港相關的問題。你可以試著問我：怎樣使用像素港？怎樣獲得積分？步行進度怎麼計算？避坑要注意什麼？',
  'I mainly answer questions about Pixel Harbour. Try asking: how do I use it? How do I earn points? How is walk progress calculated? What pitfalls should I avoid?',
);

/** 搜索意图：这些词出现时走联网检索，而不是本地知识库。 */
export const SEARCH_INTENT = ['检索', '搜索', '最新', '官网', '新闻', 'search', 'latest'];

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, '');

/** 判断问题是否属于像素港知识库；返回命中的 FAQ。 */
export function matchFaq(question: string): FaqEntry | null {
  const q = norm(question);
  let best: FaqEntry | null = null;
  let bestLen = 0;
  for (const entry of FAQ) {
    let hit = 0;
    for (const kw of entry.keywords) {
      const k = norm(kw);
      if (k && q.includes(k)) hit = Math.max(hit, k.length);
    }
    // 问题本身的三语标题也算关键词
    for (const label of [entry.q['zh-Hans'], entry.q['zh-Hant'], entry.q.en]) {
      const k = norm(label);
      if (k && q.includes(k)) hit = Math.max(hit, k.length);
    }
    if (hit > bestLen) {
      best = entry;
      bestLen = hit;
    }
  }
  return best;
}

/** 是否与像素港相关：命中 FAQ、项目名、游戏词或明确的页面动作。 */
export function isProjectRelated(question: string): boolean {
  const q = norm(question);
  if (matchFaq(question)) return true;
  return ['像素港', 'pixelharbour', 'pixelharbour', '选岛', '選島', '积分', '積分', '背包', '备忘录', '備忘錄', '港校', '步行', '成就', '岛屿'].some(
    (k) => q.includes(norm(k)),
  );
}

export function isSearchIntent(question: string): boolean {
  const q = norm(question);
  return SEARCH_INTENT.some((k) => q.includes(norm(k)));
}
