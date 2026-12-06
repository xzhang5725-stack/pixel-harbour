/**
 * 三语系统：zh-Hans / zh-Hant / en。
 *
 * 本版本相对原版的改进：
 *   1. 字典覆盖助手、奖励弹窗、步行进度、历史回看、港校专业、aria 等全部新增模块；
 *   2. tx() 在英文模式下不再直接返回简体原文：命中的词条给出英文；未命中的长文返回
 *      明确的英文提示并保留官方链接入口，避免"半中半英"或残留中文；
 *   3. 新增 tr() 用于结构化三语对象（港校专业名、招生要求等）。
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { toHant, toHans } from './hant';
import { EN_QUESTIONS } from '../data/en-questions';

export type Lang = 'zh-Hans' | 'zh-Hant' | 'en';

const KEY = 'pixelharbour:lang';

export interface Triple {
  'zh-Hans': string;
  'zh-Hant': string;
  en: string;
}

export function tri(zh: string, hant: string, en: string): Triple {
  return { 'zh-Hans': zh, 'zh-Hant': hant, en };
}

/** tri 的别名，便于数据层按语义命名 */
export const triple = tri;

/** 界面字典。新增文案必须三语同时补齐。 */
const D: Record<string, Triple> = {
  'app.name': tri('像素港', '像素港', 'Pixel Harbour'),
  'onboard.title': tri('新手引导 · 6 步认识像素港', '新手引導 · 6 步認識像素港', 'Quick guide · 6 steps to Pixel Harbour'),
  'app.tagline': tri('香港一站式像素指南', '香港一站式像素指南', 'A pixel guide to Hong Kong'),
  'nav.step1': tri('选岛', '選島', 'Islands'),
  'scene.study': tri('学习岛', '學習島', 'Study island'),
  'nav.step2': tri('看条件', '看條件', 'Requirements'),
  'nav.step3': tri('填情况', '填情況', 'Questions'),
  'nav.step4': tri('备忘录', '備忘錄', 'Memo'),
  'nav.study': tri('找学校学习', '找學校學習', 'Find a school'),
  'branch.study': tri('来港学习', '來港學習', 'Study in HK'),
  'branch.work': tri('来港工作', '來港工作', 'Work in HK'),
  'branch.travel': tri('来港旅游', '來港旅遊', 'Visit HK'),
  'nav.sound': tri('音效', '音效', 'Sound'),
  'nav.mute': tri('静音', '靜音', 'Muted'),
  'nav.import': tri('导入备份', '匯入備份', 'Import'),
  'nav.export': tri('导出备份', '匯出備份', 'Export'),
  'nav.clear': tri('清空数据', '清空資料', 'Reset'),
  'nav.lang': tri('语言', '語言', 'Language'),
  'nav.sidebar': tri('切换侧边栏', '切換側邊欄', 'Toggle sidebar'),
  'nav.progress': tri('进度', '進度', 'Progress'),
  'nav.crt': tri('开关 CRT 扫描线', '開關 CRT 掃描線', 'Toggle CRT scanlines'),
  'home.pick': tri('选择你的目的（可多选）', '選擇你的目的（可多選）', 'Pick your goals (multi-select)'),
  'home.next': tri('下一步：看看要什么条件', '下一步：看看要什麼條件', 'Next: see the requirements'),
  'home.start': tri('从岛屿地图开始', '從島嶼地圖開始', 'Start from the map'),
  'home.selected': tri('已选 {n} / 3 个目的。可多选，我们会合并生成一份备忘录。', '已選 {n} / 3 個目的。可多選，我們會合併產生一份備忘錄。', 'Selected {n} / 3 goals. We will merge them into one memo.'),
  'matrix.cta': tri('开始填情况', '開始填情況', 'Start answering'),
  'q.prev': tri('上一步', '上一步', 'Back'),
  'q.next': tri('下一步', '下一步', 'Next'),
  'q.make': tri('生成备忘录', '產生備忘錄', 'Build memo'),
  'q.changeGoal': tri('改目的', '改目的', 'Change goals'),
  'q.count': tri('第 {a}/{b} 题', '第 {a}/{b} 題', 'Question {a}/{b}'),
  'result.collect': tri('收纳与通关', '收納與通關', 'Collect & clear'),
  'result.print': tri('打印 / PDF', '列印 / PDF', 'Print / PDF'),
  'result.exportMd': tri('导出 MD', '匯出 MD', 'Export MD'),
  'result.copy': tri('复制全文', '複製全文', 'Copy'),
  'result.edit': tri('改答案', '改答案', 'Edit answers'),
  'result.craft': tri('合成', '合成', 'Craft'),
  'result.crafted': tri('已通关', '已通關', 'Cleared'),
  'bag.take': tri('收', '收', 'Take'),
  'bag.bag': tri('背包', '背包', 'Bag'),
  'bag.todo': tri('待办理', '待辦理', 'To do'),
  'bag.required': tri('必办', '必辦', 'Required'),
  'bag.materials': tri('材料', '材料', 'Docs'),
  'bag.timeline': tri('时间线', '時間線', 'Timeline'),
  'bag.official': tri('官方入口', '官方入口', 'Official'),
  'bag.risk': tri('避坑', '避坑', 'Pitfalls'),
  'bag.tips': tri('小贴士', '小貼士', 'Tips'),
  'xp.level': tri('等级', '等級', 'Lv.'),
  'ach.title': tri('成就', '成就', 'Achievements'),
  'progress.title': tri('进度与已答内容', '進度與已答內容', 'Progress'),
  'progress.goto': tri('查看结果', '查看結果', 'See result'),
  'ready.title': tri('准备出发', '準備出發', 'Ready?'),
  'ready.wait': tri('再等等', '再等等', 'Not yet'),
  'map.title': tri('办事地点', '辦事地點', 'Offices'),
  'fix.title': tri('卡住了怎么办', '卡住了怎麼辦', 'If you get stuck'),
  'trip.title': tri('逐日行程', '逐日行程', 'Day by day'),
  'trip.morning': tri('上午', '上午', 'AM'),
  'trip.afternoon': tri('下午', '下午', 'PM'),
  'trip.evening': tri('晚上', '晚上', 'Eve'),
  'trip.budget': tri('预算', '預算', 'Budget'),
  'trip.transit': tri('交通', '交通', 'Transport'),
  'trip.rain': tri('雨天备选', '雨天備選', 'Rain plan'),
  'cert.title': tri('证书报考须知', '證書報考須知', 'Cert requirements'),
  'ref.title': tri('知乎上的经验', '知乎上的經驗', 'From Zhihu'),
  'ref.more': tri('展开引用', '展開引用', 'Show'),
  'ref.loading': tri('读取中…', '讀取中…', 'Loading…'),
  'ref.count': tri('条', '條', 'results'),
  'ref.imageNote': tri('图片来自知乎 · 侵权可删', '圖片來自知乎 · 侵權可刪', 'Image from Zhihu · removable on request'),
  'ref.note': tri('以上为知乎用户公开内容摘录，版权归原作者；如侵权请联系删除。观点不代表本站立场。', '以上為知乎用戶公開內容摘錄，版權歸原作者；如侵權請聯繫刪除。觀點不代表本站立場。', 'Excerpts of public Zhihu content; copyright belongs to the authors. Views are their own.'),
  'common.close': tri('关闭', '關閉', 'Close'),
  'common.next': tri('继续', '繼續', 'Continue'),
  'common.back': tri('返回列表', '返回列表', 'Back to list'),
  'common.confirm': tri('确认', '確認', 'Confirm'),
  'common.cancel': tri('取消', '取消', 'Cancel'),
  'common.empty': tri('暂无内容', '暫無內容', 'Nothing here yet'),
  'common.source': tri('来源', '來源', 'Source'),
  'common.updated': tri('更新', '更新', 'Updated'),
  'common.backToTop': tri('回到顶部', '回到頂部', 'Back to top'),
  'common.pending': tri('待核实', '待核實', 'To be verified'),
  'common.official': tri('官方链接', '官方連結', 'Official link'),
  // Agent
  'agent.open': tri('打开助手（可拖动）', '開啟助手（可拖動）', 'Open assistant (draggable)'),
  'agent.close': tri('收起助手', '收起助手', 'Close assistant'),
  'agent.title': tri('像素港助手', '像素港助手', 'Pixel Harbour Assistant'),
  'agent.ask': tri('向助手提问', '向助手提問', 'Ask the assistant'),
  'agent.send': tri('发送', '發送', 'Send'),
  'agent.input': tri('问我任何问题，例如怎么换钱、怎么坐地铁…', '問我任何問題，例如怎麼換錢、怎麼坐地鐵…', 'Ask me anything, e.g. how to exchange money or ride the MTR…'),
  'agent.faq': tri('其他问题', '其他問題', 'Other questions'),
  'agent.pin': tri('固定', '固定', 'Pin'),
  'agent.unpin': tri('解锁', '解鎖', 'Unpin'),
  'agent.reset': tri('复位', '復位', 'Reset position'),
  'agent.dragging': tri('拖动中', '拖動中', 'Dragging'),
  'agent.dragme': tri('像素港助手', '像素港助手', 'Pixel Harbour Assistant'),
  'agent.unrelated': tri('我主要回答像素港相关的问题。你可以试着问我：', '我主要回答像素港相關的問題。你可以試著問我：', 'I mainly answer questions about Pixel Harbour. Try asking:'),
  'agent.busy': tri('正在思考…', '正在思考…', 'Thinking…'),
  'agent.guide': tri('使用指南', '使用指南', 'How to use'),
  'agent.knowledge': tri('关于像素港', '關於像素港', 'About Pixel Harbour'),
  'agent.modeAboutHint': tri('问这个网站怎么用、积分、背包、备忘录等问题，我从内置说明里给你准确答案。', '問這個網站怎麼用、積分、背包、備忘錄等問題，我從內建說明裡給你準確答案。', 'Ask how this site works — points, backpack, memo — and I answer from the built-in guide.'),
  'agent.modeOtherHint': tri('问任何生活问题：换钱、坐地铁、住宿、报警、吃住玩等。我先给简短回答，你还可以看知乎上的真实经验。', '問任何生活問題：換錢、坐地鐵、住宿、報警、吃住玩等。我先給簡短回答，你還可以看知乎上的真實經驗。', 'Ask any real-life question: money, MTR, hotels, emergency, food and fun. I give a short answer first, plus real experiences from Zhihu.'),
  'agent.viewZhihu': tri('看知乎上的真实回答', '看知乎上的真實回答', 'See real answers on Zhihu'),
  'agent.briefAnswer': tri('简要回答', '簡要回答', 'Short answer'),
  'agent.zhihuNote': tri('以上是 AI 简要回答，可能不完整；下面是从知乎等公开渠道找到的相关讨论，请自行判断。', '以上是 AI 簡要回答，可能不完整；下面是從知乎等公開管道找到的相關討論，請自行判斷。', 'The above is a brief AI answer and may be incomplete. Below are related discussions from Zhihu and other public sources — judge for yourself.'),
  'agent.elderIntro': tri('长者模式会把字放大、用短句回答，还能用粤语或家乡话提问。点上方「长者模式」即可开启。', '長者模式會把字放大、用短句回答，還能用粵語或家鄉話提問。點上方「長者模式」即可開啟。', 'Senior mode enlarges text and answers in short sentences. You can ask in Cantonese or your local dialect. Tap "Senior mode" above to turn it on.'),
  'agent.otherQ1': tri('在香港怎么换钱、哪里汇率好？', '在香港怎麼換錢、哪裡匯率好？', 'Where can I exchange money in Hong Kong for a good rate?'),
  'agent.otherQ2': tri('香港地铁怎么坐、怎么买票？', '香港地鐵怎麼坐、怎麼買票？', 'How do I ride the Hong Kong MTR and buy a ticket?'),
  'agent.otherQ3': tri('香港住宿贵吗，哪里订比较划算？', '香港住宿貴嗎，哪裡訂比較划算？', 'Is Hong Kong accommodation expensive? Where should I book?'),
  'agent.otherQ4': tri('遇到紧急情况打什么电话？', '遇到緊急情況打什麼電話？', 'What number do I call in an emergency?'),
  // Rewards
  'reward.title': tri('成就解锁', '成就解鎖', 'Achievement unlocked'),
  'reward.xp': tri('积分', '積分', 'points'),
  // Walk progress
  'walk.title': tri('步行进度', '步行進度', 'Walk progress'),
  'walk.done': tri('已完成', '已完成', 'Done'),
  'walk.current': tri('当前', '當前', 'Current'),
  'walk.todo': tri('未开始', '未開始', 'Not started'),
  'walk.detail': tri('完成内容', '完成內容', 'Completion detail'),
  'walk.completedAt': tri('完成时间', '完成時間', 'Completed at'),
  'walk.reward': tri('获得的奖励', '獲得的獎勵', 'Reward'),
  'walk.unknown': tri('此节点尚未完成', '此節點尚未完成', 'This node is not complete yet'),
  // Goal history
  'history.title': tri('目的变更历史', '目的變更歷史', 'Goal change history'),
  'history.empty': tri('还没有变更记录。改变目的后，这里会保存当时的完整结果快照。', '還沒有變更紀錄。改變目的後，這裡會保存當時的完整結果快照。', 'No changes yet. When you change goals, a full snapshot of the result is saved here.'),
  'history.time': tri('变更时间', '變更時間', 'Changed at'),
  'history.before': tri('变更前目的', '變更前目的', 'Previous goals'),
  'history.after': tri('变更后目的', '變更後目的', 'New goals'),
  'history.detail': tri('查看当时结果', '查看當時結果', 'View result snapshot'),
  'history.result': tri('当时的结果', '當時的結果', 'Result at that time'),
  'history.required': tri('必办 {n} 项', '必辦 {n} 項', '{n} required items'),
  'history.sections': tri('{n} 个分节', '{n} 個分節', '{n} sections'),
  // Study finder
  'study.title': tri('找学校来学习', '找學校來學習', 'Find a school'),
  'study.subtitle': tri('按专业方向与学历层次查看 22 所香港院校的学院、专业与招生要求，并参考 QS 世界 / 亚洲排名。', '按專業方向與學歷層次查看 22 所香港院校的學院、專業與招生要求，並參考 QS 世界 / 亞洲排名。', 'Browse 22 Hong Kong institutions by field and study level, with faculties, programmes, entry requirements and QS world / Asia rankings.'),
  'study.search': tri('搜索学校 / 专业 / 学院', '搜尋學校 / 專業 / 學院', 'Search school / programme / faculty'),
  'study.field': tri('专业方向', '專業方向', 'Field'),
  'study.all': tri('全部', '全部', 'All'),
  'study.business': tri('商科', '商科', 'Business'),
  'study.other': tri('其他方向', '其他方向', 'Other fields'),
  'study.none': tri('暂无商科本科专业', '暫無商科本科專業', 'No undergraduate business programme listed'),
  'study.filterEmpty': tri('没有符合条件的院校，请调整搜索或筛选条件。', '沒有符合條件的院校，請調整搜尋或篩選條件。', 'No match. Try a different search or filter.'),
  'study.duration': tri('学制', '學制', 'Duration'),
  'study.requirement': tri('招生要求', '招生要求', 'Entry requirements'),
  'study.language': tri('语言要求', '語言要求', 'Language requirement'),
  'study.interview': tri('面试要求', '面試要求', 'Interview'),
  'study.visit': tri('打开官方页面', '開啟官方頁面', 'Open official page'),
  'study.verified': tri('已核实', '已核實', 'Verified'),
  'study.count': tri('共 {n} 所院校', '共 {n} 所院校', '{n} institutions'),
  'study.sortName': tri('按名称', '按名稱', 'By name'),
  'study.sortRank': tri('按 QS 排名', '按 QS 排名', 'By QS rank'),
  'study.level': tri('学历层次', '學歷層次', 'Study level'),
  'study.academic': tri('学术背景', '學術背景', 'Academic background'),
  'study.otherReq': tri('其他要求', '其他要求', 'Other'),
  'study.officialReq': tri('官方要求', '官方要求', 'Official'),
  'study.zhihuReq': tri('知乎经验汇总（非官方）', '知乎經驗彙總（非官方）', 'Community (Zhihu)'),
  'study.rankWorld': tri('QS 世界', 'QS 世界', 'QS world'),
  'study.rankAsia': tri('QS 亚洲', 'QS 亞洲', 'QS Asia'),
  'study.rankHk': tri('香港排序', '香港排序', 'HK order'),
  'study.rankSource': tri('排名来源', '排名來源', 'Ranking source'),
  'study.sourceNote': tri('官方公布硬性分数时直接列出并附官网；官方未公布时给出官方原文要求，并附知乎经验汇总链接（非官方）。', '官方公佈硬性分數時直接列出並附官網；官方未公佈時給出官方原文要求，並附知乎經驗彙總連結（非官方）。', 'Official cut-offs are shown with official links when published. Otherwise, the official wording is shown with a community Zhihu link (unofficial).'),
  'study.sortUpdated': tri('按更新时间', '按更新時間', 'By update date'),
  'study.scope': tri('院校范围：香港教育局公布的 22 所可颁授学位院校', '院校範圍：香港教育局公布的 22 所可頒授學位院校', 'Scope: the 22 degree-awarding institutions listed by the HK Education Bureau'),
  'study.quick': tri('快捷搜索', '快捷搜尋', 'Quick search'),
  'study.relax': tri('清除筛选', '清除篩選', 'Clear filters'),
  'study.suggest': tri('试试这些关键词或放宽条件：', '試試這些關鍵詞或放寬條件：', 'Try these keywords or relax filters:'),
  'study.programCount': tri('共 {n} 个专业', '共 {n} 個專業', '{n} programmes'),
  // Study recommendations
  'recommend.title': tri('为你匹配的学校与专业', '為你匹配的學校與專業', 'Matched schools & programmes'),
  'recommend.subtitle': tri('根据你填写的课程类型和目标专业方向，从已核实的院校资料中排序推荐。', '根據你填寫的課程類型和目標專業方向，從已核實的院校資料中排序推薦。', 'Ranked from verified institution data using your study level and field.'),
  'recommend.notice': tri('推荐不等于录取承诺。硬性分数以官网最新公告为准；官网未公布时给出官方原文要求与非官方经验入口。', '推薦不等於錄取承諾。硬性分數以官網最新公告為準；官網未公佈時給出官方原文要求與非官方經驗入口。', 'Recommendation is not an offer. Follow official pages for cut-offs; unofficial notes are labelled.'),
  'recommend.more': tri('在找学校中筛选', '在找學校中篩選', 'Filter in Find a school'),
  'recommend.foot': tri('资料来源：各校招生官网、香港教育局、QS 2027；更新时间见找学校页面。', '資料來源：各校招生官網、香港教育局、QS 2027；更新時間見找學校頁面。', 'Sources: official admissions pages, EDB, QS 2027. See Find a school for dates.'),
  // Gameplay
  'game.daily': tri('每日签到', '每日簽到', 'Daily check-in'),
  'game.signed': tri('今日已签到', '今日已簽到', 'Checked in today'),
  'game.quest': tri('随机小任务', '隨機小任務', 'Mini quest'),
  'game.collect': tri('收集要素', '收集要素', 'Collectibles'),
  'game.egg': tri('彩蛋', '彩蛋', 'Easter egg'),
  'game.tip': tri('小提示', '小提示', 'Tip'),
  'game.sceneTitle': tri('像素场景 · 可互动', '像素場景 · 可互動', 'Interactive pixel scene'),
  'game.sceneDesc': tri('完整像素画面，支持点击建筑、WASD 行走与隐藏彩蛋。', '完整像素畫面，支援點擊建築、WASD 行走與隱藏彩蛋。', 'A full pixel scene with clickable objects, WASD walking and hidden eggs.'),
  'game.sceneEnter': tri('进入场景', '進入場景', 'Enter scene'),
  'game.sceneWork': tri('工作岛', '工作島', 'Work island'),
  'game.sceneTravel': tri('旅游岛', '旅遊島', 'Travel island'),
  'game.sceneLegend': tri('白色指示物表示当前选中的对象；点击隐藏道具三次可触发彩蛋。', '白色指示物表示當前選中的物件；點擊隱藏道具三次可觸發彩蛋。', 'The white marker shows the selected object. Click hidden props three times for an egg.'),
  // Quiz & easter eggs
  'quiz.title': tri('香港小知识 · 答对有奖', '香港小知識 · 答對有獎', 'HK trivia · earn points'),
  'quiz.subtitle': tri('单选题，答错无碍。解析里还有一段关于香港的小故事与官方出处。', '單選題，答錯無礙。解析裡還有一段關於香港的小故事與官方出處。', 'One choice per question; no penalty for a wrong answer. Each explanation includes a story and an official source.'),
  'quiz.progress': tri('已答对 {n}/{total}', '已答對 {n}/{total}', '{n}/{total} correct'),
  'quiz.correct': tri('答对了！获得 5 积分（每题仅一次）', '答對了！獲得 5 積分（每題僅一次）', 'Correct! +5 points (once per question)'),
  'quiz.wrong': tri('答错了也没关系，看看解析与出处吧。', '答錯了也沒關係，看看解析與出處吧。', 'No problem — read the explanation and source.'),
  'quiz.hint': tri('点击一个选项开始；答错不扣分。', '點擊一個選項開始；答錯不扣分。', 'Pick an option; wrong answers cost nothing.'),
  'quiz.next': tri('换一题', '換一題', 'Another question'),
  'quiz.rewardTitle': tri('香港文化小达人', '香港文化小達人', 'HK culture buff'),
  'quiz.rewardHint': tri('答对一题香港小知识', '答對一題香港小知識', 'Answered a Hong Kong trivia question'),
  'quiz.entryStats': tri('已答 {a} 题 · 答对 {b} 题 · 题库 {c} 题 · 正确率 {d}%', '已答 {a} 題 · 答對 {b} 題 · 題庫 {c} 題 · 正確率 {d}%', '{a} tried · {b} correct · {c} in bank · {d}% accuracy'),
  'quiz.open': tri('进入趣味问答', '進入趣味問答', 'Open quiz hub'),
  'island.page1': tri('选择目的', '選擇目的', 'Choose goals'),
  'island.page2': tri('下一页：工具与练习 →', '下一頁：工具與練習 →', 'Next: tools & practice →'),
  'island.page2Hint': tri('粤语词卡、趣味问答、新手工具箱与小任务都放在第二页，选择目的页只保留地图与下一步。', '粵語詞卡、趣味問答、新手工具箱與小任務都放在第二頁，選擇目的頁只保留地圖與下一步。', 'Cantonese cards, quizzes, newcomer toolkit and mini quests live on page two; page one keeps the map and Next.'),
  'quiz.hub': tri('刷题中心', '刷題中心', 'Practice hub'),
  'quiz.statTotal': tri('题库 {n}', '題庫 {n}', '{n} questions'),
  'quiz.statAttempted': tri('已答 {n}', '已答 {n}', '{n} tried'),
  'quiz.statPassed': tri('答对 {n}', '答對 {n}', '{n} correct'),
  'quiz.statAccuracy': tri('正确率 {n}%', '正確率 {n}%', '{n}% accuracy'),
  'quiz.tab.practice': tri('🎯 刷题', '🎯 刷題', '🎯 Practice'),
  'quiz.tab.exam': tri('📝 考试', '📝 考試', '📝 Exam'),
  'quiz.tab.bank': tri('📚 题库', '📚 題庫', '📚 Question bank'),
  'quiz.tab.history': tri('🕘 历史', '🕘 歷史', '🕘 History'),
  'quiz.filterCat': tri('分类：', '分類：', 'Category:'),
  'quiz.filterType': tri('题型：', '題型：', 'Type:'),
  'quiz.all': tri('全部', '全部', 'All'),
  'quiz.practiceHint': tri('每次随机抽一题，答对即解锁，可随时回看。', '每次隨機抽一題，答對即解鎖，可隨時回看。', 'A random question each time; correct answers unlock review.'),
  'quiz.startPractice': tri('开始刷题', '開始刷題', 'Start practice'),
  'quiz.startExam': tri('开始考试（10 题）', '開始考試（10 題）', 'Start exam (10 questions)'),
  'quiz.examHint': tri('随机 {n} 题，交卷后显示成绩；答错不扣分。', '隨機 {n} 題，交卷後顯示成績；答錯不扣分。', '{n} random questions; results shown at the end. No penalty for mistakes.'),
  'quiz.examResult': tri('考试完成！答对 {a}/{b} 题', '考試完成！答對 {a}/{b} 題', 'Exam complete! {a}/{b} correct'),
  'quiz.examNote': tri('答对的题目已解锁，可在题库中回看。', '答對的題目已解鎖，可在題庫中回看。', 'Correct answers are unlocked for review.'),
  'quiz.retry': tri('再考一次', '再考一次', 'Try again'),
  'quiz.qProgress': tri('第 {a}/{b} 题', '第 {a}/{b} 題', 'Question {a}/{b}'),
  'quiz.examScore': tri('当前答对 {n} 题', '當前答對 {n} 題', '{n} correct so far'),
  'quiz.emptyPrompt': tri('选好分类和题型，点击「开始刷题」或「开始考试」。', '選好分類和題型，點擊「開始刷題」或「開始考試」。', 'Pick a category and type, then start practice or exam.'),
  'quiz.bankHint': tri('按分类存放题目；答对后解锁，可展开查看解析与出处。每次先显示前 20 题，避免一次渲染全部题目。', '按分類存放題目；答對後解鎖，可展開查看解析與出處。每次先顯示前 20 題，避免一次渲染全部題目。', 'Questions are grouped by category; correct answers unlock explanations and sources. Only 20 are shown at a time to keep scrolling smooth.'),
  'quiz.bankMore': tri('再显示 {n} 题', '再顯示 {n} 題', 'Show {n} more'),
  'quiz.unlockedStats': tri('已解锁 {a}/{b}', '已解鎖 {a}/{b}', '{a}/{b} unlocked'),
  'quiz.answerLabel': tri('正确答案', '正確答案', 'Correct answer'),
  'quiz.locked': tri('答对后解锁此题', '答對後解鎖此題', 'Unlock by answering correctly'),
  'quiz.historyHint': tri('这里记录最近 12 次作答，仅保存在本机。', '這裡記錄最近 12 次作答，僅保存在本機。', 'Your latest 12 attempts, stored only on this device.'),
  'quiz.historyEmpty': tri('还没有作答记录，先去刷一题吧。', '還沒有作答記錄，先去刷一題吧。', 'No attempts yet — try a question first.'),
  'egg.title': tri('彩蛋：像素港的老朋友', '彩蛋：像素港的老朋友', 'Egg: an old friend of Pixel Harbour'),
  'egg.hint': tri('连点品牌标志五次，发现隐藏奖励', '連點品牌標誌五次，發現隱藏獎勵', 'Click the brand logo five times for a hidden reward'),
  'egg.repeat': tri('彩蛋已经领过啦，再去找找别的吧', '彩蛋已經領過啦，再去找找別的吧', 'You already found this egg; try another'),
  // Clarify / alerts
  'alert.important': tri('注意', '注意', 'Important'),
  'npc.dismiss': tri('知道了', '知道了', 'Got it'),
  'npc.default': tri('我是刘看山，点我可以听规则讲解；右上角可以关闭。', '我是劉看山，點我可以聽規則講解；右上角可以關閉。', 'I am Kan Shan. Click me for tips; close me any time.'),

  // 第四批：大学参观、粤语词卡语音、长者服务、场景分区与分步导航
  'campus.title': tri('大学参观参考', '大學參觀參考', 'Campus visits'),
  'campus.sub': tri('港铁怎么去、要不要预约、看什么——出发前仍请核对官网当日公告。', '港鐵怎麼去、要不要預約、看什麼——出發前仍請核對官網當日公告。', 'How to get there, whether booking is needed, and what to see. Re-check official notices before setting out.'),
  'campus.mtr': tri('港铁', '港鐵', 'MTR'),
  'campus.connect': tri('接驳', '接駁', 'Connection'),
  'campus.access': tri('入校', '入校', 'Access'),
  'campus.booking': tri('预约', '預約', 'Booking'),
  'campus.highlight': tri('看点', '看點', 'Highlights'),
  'campus.official': tri('官网', '官網', 'Official site'),
  'campus.reserve': tri('预约入口', '預約入口', 'Booking link'),
  'campus.tips': tri('参观前提醒', '參觀前提醒', 'Before you go'),
  'campus.all': tri('全部', '全部', 'All'),
  'campus.summary': tri('港铁怎么去、要不要预约', '港鐵怎麼去、要不要預約', 'MTR access and booking rules'),
  'area.港岛': tri('港岛', '港島', 'Hong Kong Island'),
  'area.九龙': tri('九龙', '九龍', 'Kowloon'),
  'area.新界': tri('新界', '新界', 'New Territories'),
  'area.离岛': tri('离岛', '離島', 'Outlying Islands'),
  'phrase.title': tri('粤语口袋词卡', '粵語口袋詞卡', 'Cantonese pocket cards'),
  'phrase.sub': tri('日常词语与短句：点卡片听真人粤语发音，按「跟读」录下自己的声音再对比。', '日常詞語與短句：點卡片聽真人粵語發音，按「跟讀」錄下自己的聲音再對比。', 'Everyday words and phrases: tap a card to hear a real Cantonese voice, then record yourself and compare.'),
  'phrase.search': tri('搜词、拼音或意思…', '搜詞、拼音或意思…', 'Search word, Jyutping or meaning…'),
  'phrase.play': tri('发音', '發音', 'Speak'),
  'phrase.record': tri('跟读', '跟讀', 'Record'),
  'phrase.stop': tri('停止', '停止', 'Stop'),
  'phrase.replay': tri('听我的', '聽我的', 'Play mine'),
  'phrase.voice': tri('声线', '聲線', 'Voice'),
  'phrase.loading': tri('准备真人发音…', '準備真人發音…', 'Preparing voice…'),
  'phrase.voiceHint': tri('真人粤语声线（需联网）；离线时自动改用系统粤语声线', '真人粵語聲線（需連網）；離線時自動改用系統粵語聲線', 'Real Cantonese voices (online); falls back to a system Cantonese voice offline'),
  'phrase.noCantoneseVoice': tri('系统未安装粤语声线，在线人声也暂不可用。', '系統未安裝粵語聲線，在線人聲亦暫時不可用。', 'No Cantonese voice is installed and the online voice is unavailable.'),
  'phrase.tapAgain': tri('浏览器阻止了自动播放，请再点一次发音按钮。', '瀏覽器阻止了自動播放，請再點一次發音按鈕。', 'Your browser blocked autoplay. Tap the speak button again.'),
  'phrase.learned': tri('已学', '已學', 'Learned'),
  'phrase.random': tri('随机一张', '隨機一張', 'Random card'),
  'phrase.mark': tri('标记已学', '標記已學', 'Mark learned'),
  'phrase.unsupported': tri('当前浏览器不支持语音合成或录音，可改用系统自带的粤语朗读。', '當前瀏覽器不支援語音合成或錄音，可改用系統自帶的粵語朗讀。', 'This browser does not support speech synthesis or recording. Try your system Cantonese voice instead.'),
  'phrase.micDenied': tri('麦克风未授权；请在浏览器地址栏允许麦克风后重试。', '麥克風未授權；請在瀏覽器網址列允許麥克風後重試。', 'Microphone permission was denied. Allow it in the address bar and try again.'),
  'phrase.speaking': tri('正在朗读…', '正在朗讀…', 'Speaking…'),
  'phrase.recording': tri('正在录音，再点一次结束…', '正在錄音，再點一次結束…', 'Recording — tap again to stop…'),
  'phrase.compare': tri('标准发音 / 我的跟读', '標準發音 / 我的跟讀', 'Standard / My recording'),
  'phrase.hint': tri('标记「已学」后这张卡会自动移到「已学」里，可随时点开复习；点「已学」里的「移回待学」可重新学习。', '標記「已學」後這張卡會自動移到「已學」裡，可隨時點開複習；點「已學」裡的「移回待學」可重新學習。', 'Marking a card as learned moves it to the Learned tab for review. Use "Move back" to study it again.'),
  'phrase.todo': tri('待学', '待學', 'To learn'),
  'phrase.unmark': tri('移回待学', '移回待學', 'Move back'),
  'phrase.learnedEmpty': tri('还没有标记已学的词卡。点卡片上的「标记已学」即可加入这里复习。', '還沒有標記已學的詞卡。點卡片上的「標記已學」即可加入這裡複習。', 'No learned cards yet. Tap "Mark learned" on a card to add it here.'),
  'phrase.practice': tri('整段练习：输入想说的话（最多 50 字），点发音整段读出来。', '整段練習：輸入想說的話（最多 50 字），點發音整段讀出來。', 'Full-text practice: type what you want to say (max 50 chars) and tap Speak.'),
  'phrase.practicePlaceholder': tri('例如：我想去中环，搭港铁还是巴士？', '例如：我想去中環，搭港鐵還是巴士？', 'e.g. I want to go to Central, by MTR or bus?'),
  'phrase.customTitle': tri('搜不到？直接读出来', '搜不到？直接讀出來', 'No match? Just say it'),
  'phrase.customHint': tri('词库里没有也没关系。输入你的名字或任何想说的词，点发音用真人粤语读出来。', '詞庫裡沒有也沒關係。輸入你的名字或任何想說的詞，點發音用真人粵語讀出來。', 'Not in the deck? Type your name or any word and tap Speak to hear it in Cantonese.'),
  'phrase.retell.title': tri('听懂别人：粤语 / 英语 → 普通话', '聽懂別人：粵語 / 英語 → 普通話', 'Understand others: Cantonese / English → Mandarin'),
  'phrase.retell.hint': tri('把别人说的粤语或英语打进来，转成普通话，再用普通话人声读给你听。只做语言转换，不新增内容。', '把別人說的粵語或英語打進來，轉成普通話，再用普通話人聲讀給你聽。只做語言轉換，不新增內容。', 'Type what someone said in Cantonese or English. We rewrite it in plain Mandarin and read it aloud. Language conversion only.'),
  'phrase.retell.placeholder': tri('例如：我而家要去中环，你系边度？', '例如：我而家要去中環，你喺邊度？', 'e.g. 我而家要去中环，你系边度？'),
  'phrase.retell.button': tri('转普通话', '轉普通話', 'Convert'),
  'phrase.retell.busy': tri('转换中…', '轉換中…', 'Converting…'),
  'phrase.retell.speak': tri('普通话朗读', '普通話朗讀', 'Speak Mandarin'),
  'phrase.retell.speaking': tri('正在朗读普通话…', '正在朗讀普通話…', 'Speaking Mandarin…'),
  'phrase.retell.result': tri('普通话：', '普通話：', 'Mandarin: '),
  'phrase.retell.empty': tri('请先输入要转述的内容。', '請先輸入要轉述的內容。', 'Please enter text to convert first.'),
  'phrase.retell.fail': tri('转述服务暂时不可用，请稍后再试。', '轉述服務暫時不可用，請稍後再試。', 'Conversion is temporarily unavailable. Please try again later.'),
  'phrase.retell.caution': tri('内容含推广或风险话术，请自行核实。', '內容含推廣或風險話術，請自行核實。', 'This contains promotional or risky wording. Please verify it yourself.'),
  'phrase.retell.limit': tri('最多 200 字', '最多 200 字', 'Max 200 characters'),
  'elder.title': tri('长者服务', '長者服務', 'Senior support'),
  'elder.on': tri('长者模式：开', '長者模式：開', 'Senior mode: on'),
  'elder.off': tri('长者模式：关', '長者模式：關', 'Senior mode: off'),
  'elder.hint': tri('可用粤语或家乡话提问，我会用大字与慢速回答。', '可用粵語或家鄉話提問，我會用大字與慢速回答。', 'Ask in Cantonese or a local dialect; replies use larger text and plain wording.'),
  'elder.detected': tri('听出你在用粤语／方言，已切换为长者模式。', '聽出你在用粵語／方言，已切換為長者模式。', 'Cantonese or a dialect was detected. Senior mode is now on.'),
  'scene.zone': tri('区域', '區域', 'Area'),
  'scene.next': tri('走到下一区 →', '走到下一區 →', 'Walk to next area →'),
  'scene.prev': tri('← 回到上一区', '← 回到上一區', '← Previous area'),
  'result.step1': tri('清单', '清單', 'Checklist'),
  'result.step2': tri('行程', '行程', 'Itinerary'),
  'result.step3': tri('院校', '院校', 'Schools'),
  'result.step4': tri('学习', '學習', 'Learn'),
  'result.step5': tri('全部', '全部', 'All'),
  'result.stepHint': tri('分步查看，减少来回滚动；想一次看完请选「全部」。', '分步查看，減少來回捲動；想一次看完請選「全部」。', 'Browse one step at a time to reduce scrolling; choose All to see everything.'),
};

interface LangCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  /** 数据层文本：简体原样；繁体词表+字符映射；英文使用词条译文或英文兜底。 */
  tx: (text: string) => string;
  /** 结构化三语对象 */
  tr: (value: Triple | string) => string;
  /** 包裹历史代码中的中文字符串：简中归一、繁中转换、英文查表或兜底 */
  L: (text: string) => string;
  dir: 'ltr';
}

const Ctx = createContext<LangCtx | null>(null);

/** 数据层短句英译词典：覆盖界面可见的高频标签。 */
const EN_PHRASES: Record<string, string> = {
  '先看要什么条件': 'See requirements first',
  '怎么用：左边是分好类的待办清单，点「收」就把这一项放进右边背包，表示「我准备好了」；背包只显示当前分类。必办全部收齐后，合成台会亮起，点「合成」获得通关徽章。点「收」不会删除清单，随时可以再点「放回」。': 'How to use: the left side is a sorted to-do list. Tap "Take" to move an item into your backpack on the right, meaning "I am ready". When all required items are collected, the crafting bench lights up — tap "Craft" to get your completion badge. Taking an item does not delete it from the list; you can put it back anytime.',
  '材料上传记录': 'Material upload log',
  '可以把微信、手机文件、电脑或 QQ 里的材料拖进下面的框，或点按钮选择文件。这里只记下文件名和你写的备注，帮你记住「准备到哪一步」；不会读取文件里的内容，也不会上传到任何地方。': 'Drag files from WeChat, your phone, computer or QQ into the box below, or tap the button to pick files. We only record the file name and your note to help you track progress. File contents are never read or uploaded anywhere.',
  '隐私说明': 'Privacy notice',
  '本功能只记录文件名文字，不打开文件、不读取内容、不联网上传。记录只保存在你的浏览器本机。请不要把证件号码等敏感信息写进备注。': 'This feature only records the file name as text. It never opens, reads or uploads file contents. Records stay in your browser. Please do not write sensitive details such as ID numbers into notes.',
  '把文件拖到这里，或点下面的按钮选择文件': 'Drop files here, or tap the button to choose files',
  '选择文件': 'Choose files',
  '备注，例如：身份证正反面已拍照（可留空）': 'Note, e.g. ID card photos taken (optional)',
  '备注': 'Note',
  '粘贴文件名': 'Paste file name',
  '命名参考': 'Naming tips',
  '删除记录': 'Delete record',
  '还没有上传记录。': 'No upload records yet.',
  '只问与你有关的问题': 'Only answer questions for you',
  '得到可打印的清单': 'Get a printable checklist',
  '自动保存在本机': 'Auto-saved on this device',
  '这一步：看看每条路要什么条件': 'Step: see what each path requires',
  '简单说：你想做的事，分别需要哪些条件、要准备哪些材料。一次只看一条，看完再填你的情况。': 'Simply put: what each goal needs and which documents to prepare. View one at a time, then fill in your situation.',
  必须: 'Required', 建议: 'Recommended', 选办: 'Optional', 必办: 'Required',
  材料: 'Documents', 流程: 'Process', 步骤: 'Steps', 时间线: 'Timeline',
  官方链接: 'Official link', 官方入口: 'Official link', 风险提示: 'Risk notice',
  学生签证: 'Student visa', 工作签证: 'Work visa', 港澳通行证: 'Travel permit',
  签注: 'Endorsement', 香港身份证: 'HKID', 面试: 'Interview', 语言要求: 'Language requirement',
  学费: 'Tuition', 住宿: 'Accommodation', 交通: 'Transport', 行程: 'Itinerary',
  景点: 'Attractions', 证书: 'Certificate', 考试: 'Exam', 报名: 'Registration',
  上午: 'Morning', 下午: 'Afternoon', 晚上: 'Evening', 预算: 'Budget',
  雨天备选: 'Rainy-day plan', 常见问题: 'FAQ', 来源: 'Source', 更新: 'Updated',
  版权归知乎所有: 'Artwork credit: Zhihu', 参赛使用: 'Competition use only',
  '选择你的目的（可多选）': 'Pick your goals (multi-select)',
  '每座岛是一条来港路径：学习岛是晨光中的校园，工作岛是夜色里的写字楼，旅游岛是白昼的港湾。选好后吉祥物会划船 / 走路 / 跳跃抵达，再展开专属问题。': 'Each island is a path to Hong Kong: study at sunrise, work at night, travel by day. Pick one or more and your mascot will sail, walk or jump there.',
  '材料清单与官方入口会在生成备忘录后按分类给出。': 'Your checklist and official links will be grouped in the memo.',
  '第 {a}/{b} 题': 'Question {a}/{b}',
  '按你选的偏好生成，每天不重复；点日期切换，下方可展开知乎上的实地经验。': 'Built from your preferences with no repeated days. Tap a day to switch; community notes are below.',
  '在开放地图上检索地点（如：九龙 图书馆）': 'Search places on the open map (e.g. Kowloon library)',
  '检索地点': 'Search places', '检索': 'Search', '检索中…': 'Searching…',
  '图层': 'Layers', '底图由香港地政总署提供；点位为本站标记，仅作导航参考。': 'Basemap by the Lands Department of Hong Kong; markers are ours, for navigation only.',
  '官方办事点': 'Official offices', '找不到地点？使用下方列表查看地址与官方链接。': 'Cannot find a place? See addresses and official links in the list below.',
  '加载中…': 'Loading…', '加载失败': 'Failed to load',
  '地图暂时不可用。地址、办公时间与官方链接仍然完整可用。': 'The map is unavailable. Addresses, hours and official links remain available.',
  '香港地政总署官方地图': 'Official map (Lands Department, HKSAR)',
  '正在加载官方矢量瓦片…': 'Loading official vector tiles…',
  'MapLibre 渲染器加载失败（可能是 CDN 不可达），已切换到离线像素地图。': 'MapLibre could not load; switched to the offline pixel map.',
  '地图初始化失败，已切换到离线像素地图。': 'Map could not start; switched to the offline pixel map.',
  '离线像素地图': 'Offline pixel map', '重试在线地图': 'Retry online map',
  '已就绪': 'Ready', '降级模式': 'Fallback mode',
  '以下为可点击的办事点；选中后查看地址与官方入口。': 'Tap an office below to see its address and official link.',
  '打开官方页面': 'Open official page',
  '用 WASD / 方向键移动，点击建筑与道具查看讲解；手机用下方方向键。': 'Move with WASD / arrow keys; click buildings and props for tips. On mobile use the direction pad.',
  '可交互像素场景': 'Interactive pixel scene', '方向控制': 'Direction pad',
  '点击场景里的建筑、桌椅或路灯，我会告诉你它们在这里代表什么。': 'Click a building, desk or lamp and I will explain what it means here.',
  '用 WASD / 方向键移动': 'Move with WASD / arrows',
  '点击建筑查看讲解': 'Click buildings for tips',
  '进入像素场景': 'Enter pixel scene',

  '知乎上的经验': 'Community notes (Zhihu)',
  '知乎密钥未配置，显示可验证的知乎搜索入口（非官方内容）。': 'No Zhihu API key configured. Showing verifiable Zhihu search links (unofficial).',
  '查看知乎讨论': 'View Zhihu discussion',
  '以上为公开讨论入口，非本站整理内容，观点不代表本站立场。': 'These are public discussion links, not our content; opinions are their authors’ own.',
  '读取中…': 'Loading…', '条': 'results',

  // ---- 全站硬编码文案兜底：确保所有页面在英文模式下无中文残留 ----
  '欢迎来到像素港 · 选择你的目的岛': 'Welcome to Pixel Harbour · pick your goal island',
  '已恢复上次的填写进度': 'Restored your previous progress',
  '已清空本地数据': 'Local data cleared',
  '关于吉祥物「刘看山」：知乎官方 IP「刘看山」· 本站以 20×20 像素网格原创重绘': 'About the mascot Kan Shan: an official Zhihu IP, redrawn from scratch on a 20x20 pixel grid',
  '知乎官方 IP「刘看山」· 黑客松官方三视图素材 + 20×20 像素重绘': 'Official Zhihu IP Kan Shan · hackathon official three-view asset + 20x20 pixel redraw',
  '本作品为知乎黑客松参赛项目，站内「刘看山」形象为像素重绘，仅用于赛事展示，不代表知乎官方立场；商标与形象版权归知乎所有。': 'This is a Zhihu hackathon entry. The Kan Shan pixel redraw is for the event only and does not represent Zhihu; trademarks and artwork remain with Zhihu.',
  '本作品为知乎黑客松参赛项目，站内「刘看山」形象使用赛事官方素材包及像素重绘，仅用于赛事展示，不代表知乎官方立场；商标与形象版权归知乎所有。': 'This is a Zhihu hackathon entry. Kan Shan uses the event official asset pack and a pixel redraw, for event display only; it does not represent Zhihu. Trademarks and artwork remain with Zhihu.',
  '形象由 20×20 像素网格在代码中编排，不引用任何官方图片文件。参赛范围内按赛事规则使用；商用前请向知乎取得书面授权，替换形象只需改 web/src/components/Mascot.tsx。': 'The figure is drawn in code on a 20x20 grid with no official image files. Use within the hackathon follows its rules; commercial use needs written permission from Zhihu. To swap the mascot, edit web/src/components/Mascot.tsx.',
  '关键位置直接使用黑客松官方提供的刘看山三视图素材（已在赛事规则授权范围内）；其余动态形态沿用 20×20 像素重绘。参赛范围内按赛事规则使用；商用前请向知乎取得书面授权。': 'Key surfaces use the official Kan Shan three-view asset provided by the hackathon (within event rules); dynamic forms keep the 20x20 pixel redraw. Commercial use requires written permission from Zhihu.',
  '维港天际线': 'Victoria Harbour skyline', '摩天轮': 'Ferris wheel', '叮叮车': 'Tram',
  '天坛大佛': 'Big Buddha', '庙街牌坊': 'Temple Street archway', '高铁': 'High-speed rail',
  '机场': 'Airport', '天星小轮': 'Star Ferry', '饮茶招牌': 'Dim sum sign',
  '数据本地存储于你的浏览器（IndexedDB + localStorage），不会上传到任何第三方。 搜索请求经由本站后端代理转发，密钥仅存在于服务端。': 'Data stays in your browser (IndexedDB + localStorage) and is never sent to third parties. Search requests go through our server proxy; API keys remain server-side.',
  '先看清每条路需要什么，再填写个人情况。一次只看一条分支。': 'See what each route needs before filling in your details. One branch at a time.',
  '条件与材料依据香港入境事务处及相关机构公开说明整理，仅作导航； 官方文件会调整，最终以递交时的官方清单为准。': 'Compiled from public guidance of the Immigration Department and related bodies, for navigation only. Rules change; the official checklist at submission prevails.',
  '这是全部条件。准备好了吗？看完我们就开始问你的情况。': 'These are all the conditions. Ready? Next we ask about your situation.',
  '看完了，开始': 'Done, let us start',
  '我会一题一题问，不适用的会自动跳过。准备好回答了吗？': 'I will ask one question at a time and skip those that do not apply. Ready to answer?',
  '准备好了': 'I am ready',
  '看地图的人': 'Map reader', '拿笔的记录员': 'Note-taker', '举旗的接站员': 'Flag-waving greeter',
  '行李都收好了？点开背包逐件确认，必办齐了就能合成徽章。': 'Bag packed? Open it and check each item; collect all required ones to craft the badge.',
  '去看背包': 'Open the bag',
  '🎤 语音输入': 'Voice input', '● 停止录音': 'Stop recording',
  '涵盖：': 'Includes:', '生成于': 'Generated on',
  '全部要求以香港官方最新公告为准': 'All requirements are subject to the latest official announcements',
  '左侧是按分类分好的待办理清单，点「收」或拖进右侧背包；背包只显示当前分类， 最多 12 格。必办全部收齐后，合成台会亮起。': 'Tasks are grouped on the left. Click Take or drag them into the bag on the right; the bag shows one category at a time, up to 12 slots. Collect all required items to unlock crafting.',
  '点「收」或拖进右边背包；长条较多时先展开。': 'Click Take or drag into the bag; expand long entries first.',
  '件待收': ' items to take', '件已收': ' items collected',
  '拖动或点击放入；双击格子可放回待办理台': 'Drag or click to add; double-click a slot to return it',
  '必办还差': 'Required items remaining: ', '件（': ' (', '）。': ').',
  '未满足': 'Not met', '启航徽章': 'Set sail badge',
  '恭喜走完这段流程。徽章只记录你在这台设备上的进度，不发生任何真实效力； 办理结果仍以香港入境事务处及相关机构为准。': 'You finished the flow. The badge only records progress on this device and has no real effect; outcomes still follow the Immigration Department and related bodies.',
  '官方地图由香港地政总署提供；点位是本站按你的分支筛出的办事地点。': 'The official basemap comes from the Lands Department of Hong Kong; markers show offices filtered to your chosen routes.',
  '展开全部建议与参考': 'Show all suggestions and references',
  '本备忘录由像素港 PixelHarbour 自动整理，仅作导航与准备参考。 所有办理要求、费用与时间以香港入境事务处及相关机构最新公告为准。': 'Compiled by Pixel Harbour for navigation and preparation only. All requirements, fees and timings are subject to the latest official announcements.',
  '香港行前备忘录': 'Hong Kong pre-departure memo', '收纳与通关': 'Collect & clear',
  '一切以官方实时信息为准': 'Always follow the latest official information',
  '一切以官方實時信息為准': 'Always follow the latest official information',
  '「帮你搞定香港身份证」——高风险广告': '"We will sort your HK ID" — high-risk advertising',
  '「买课包过」「保录取」——不要为承诺付费': '"Guaranteed pass" / "guaranteed admission" — do not pay for promises',
  '中介费用与退费陷阱': 'Agency fees and refund traps',
  '入境事务处：学生签证／进入许可': 'Immigration Department: student visa / entry permit',
  '香港特别行政区政府 gov.hk': 'Government of the Hong Kong SAR, gov.hk',
  '网上预约申领身份证': 'Online appointment for an HK ID card',
  '管制站地点与开放时间': 'Control points and opening hours',
  '国家移民管理局：往来港澳通行证': 'National Immigration Administration: HK/Macau exit-entry permit',
  '八达通乘客服务': 'Octopus passenger services',
  '香港旅游发展局': 'Hong Kong Tourism Board',
  '办理香港身份证是入境事务处人事登记办事处受理的官方程序，必须由申请人本人（或获授权的受养人）预约并亲自到场办理。任何声称"包办""不用到场""内部渠道代办"的中介广告都不可信，可能涉及伪造文件、非法使用他人资料甚至刑事责任。伪造出入境证件、学历证明或推荐信同属违法，会导致申请被拒并留下不良记录；本站不提供任何代办、代写或材料伪造服务。正规途径只有一条：在入境事务处 24 小时预约系统（www.gov.hk/icbooking）预约后，本人携带所需文件前往指定办事处。': 'Applying for an HK ID card is an official procedure handled by the Immigration Department. The applicant (or an authorised dependent) must book an appointment and attend in person. Agents claiming to "handle it all", "no attendance needed" or "internal channels" are not credible and may involve forged documents, misuse of personal data or criminal liability. Forgery leads to refusal and a bad record. This site offers no agency, ghostwriting or forgery service. The only proper route: book at www.gov.hk/icbooking and attend with your documents.',
  '考试由发证机构独立评核，任何培训机构都无法"包过"。保录取的说法在正规院校的录取流程中不存在——录取取决于学业成绩、面试与审核结果。若课程方承诺保过，保录取却最终无法兑现，维权成本极高。正规做法是：选择官方认可并可查证的课程与机构，保留收据与合同条款，先做试听与退费条款确认。': 'Exams are assessed independently by the awarding body; no provider can guarantee a pass. Legitimate universities do not offer "guaranteed admission" — decisions depend on grades, interviews and review. If a provider promises a pass or a place but fails to deliver, redress is costly. Choose verifiable, officially recognised programmes, keep receipts and contract terms, and check trial-class and refund policies first.',
  '如果一家机构在签约前不提供明确的退费条款、或以"名额有限立即付费"施压，应当暂停。正规的中介服务可以对比、也可以不签。涉及大额支出前，至少确认三件事：收费明细、是否官价、退费条件。': 'If an agency will not show clear refund terms before signing, or pressures you with "limited places, pay now", stop. Legitimate services can be compared and you may walk away. Before any large payment, confirm three things: the fee breakdown, whether it is the official price, and the refund conditions.',
  '签证要求、办事时间、所需材料与费用都可能调整。本站提供的是导航与清单，最终请以入境事务处、相关院校与监管机构的最新公告为准。': 'Visa rules, office hours, documents and fees can change. This site provides navigation and checklists only; always follow the latest announcements from the Immigration Department, institutions and regulators.',
  '🏛 香港官方地图 · 地政总署': 'Official HK map · Lands Department',
  '🧩 OSM 矢量叠加': 'OSM vector overlay', '🔄 按当前视野重取': 'Refresh for current view',
  '🏛 香港政府开放数据': 'HK Government open data',
  '叠加数据经后端代理：OpenStreetMap（ODbL）与香港政府数据一站通（含地政总署测绘处）': 'Overlay via server proxy: OpenStreetMap (ODbL) and DATA.GOV.HK (incl. Lands Department Survey Division)',
  'OSM 叠加': 'OSM overlay', '个要素 · 覆盖': ' features · ', 'km 见方 · ODbL 1.0 — © OpenStreetMap contributors': ' km area · ODbL 1.0 — © OpenStreetMap contributors',
  '腾讯位置服务（底图）': 'Tencent Maps (basemap)',
  '底图渲染 · 腾讯位置服务开发者协议 · 更新': 'Basemap rendering · Tencent Maps developer terms · Updated',
  '境内合规地图服务；密钥仅存在于服务端，前端脚本不带 key。': 'Compliant mainland map service; the key stays server-side and never ships to the browser.',
  'OpenStreetMap（叠加矢量数据）': 'OpenStreetMap (vector overlay)',
  '矢量要素叠加 · ODbL 1.0 — © OpenStreetMap contributors · 更新': 'Vector overlay · ODbL 1.0 — © OpenStreetMap contributors · Updated',
  '仅通过后端读取矢量要素并叠加在合规底图上，不直接使用境外瓦片渲染底图。': 'Vector features are read server-side and overlaid on the compliant basemap; overseas tiles are not used for the basemap.',
  '香港政府数据一站通 · 地政总署测绘处': 'DATA.GOV.HK · Lands Department Survey Division',
  '官方开放数据集 · 香港政府开放数据使用条款 · 更新': 'Official open dataset · HK Government Open Data terms · Updated',
  '官方地图与地理空间数据；所有地点与办理要求以官方最新公告为准。': 'Official maps and geospatial data; all locations and requirements follow the latest official announcements.',
  '地政总署官方地图版权归香港特区政府所有，官方样式自带归因声明； 所有地点与办理要求以香港入境事务处及相关机构最新公告为准。': 'Lands Department map copyright belongs to the HKSAR Government and its attribution is shown by the official style. All locations and requirements follow the latest official announcements.',
  '已选': 'Selected', '个目的：': ' goals: ', '个目的': ' goals', '无': 'None',
  '分支': 'Branch', '项': ' items', '个': ' items',
  '清理后仍可在侧边栏查看目的变更历史，随时可以改回来。': 'After cleanup you can still review goal-change history in the sidebar and switch back any time.',
  '已复制到剪贴板': 'Copied to clipboard',
  '复制失败，请改用导出 Markdown': 'Copy failed. Please export Markdown instead.',
  'Markdown 已下载': 'Markdown downloaded',
  '页内跳转': 'On-page jump',
  '松手放入背包': 'Release to drop into the bag',
  '双击放回': 'double-click to return',
  '官方页面': 'Official page',
  '这一分类还有': 'This category still has ',
  '件放不下，先双击放回几件再收。': ' items that do not fit. Double-click a slot to return some first.',
  '合成台 · 启航徽章': 'Craft bench · Set sail badge',
  '已合成：启航徽章（通关装备）。它只是一枚纪念徽章，不代表任何官方资格。': 'Crafted: Set sail badge (souvenir). It is only a memento and confers no official status.',
  '必办材料已齐全，可以合成了。': 'All required items collected. Ready to craft.',
  '✓ 已通关': 'Cleared', '⚒ 合成': 'Craft',
  '庆祝通关': 'Celebrating completion', '刘看山': 'Kan Shan',
  '关于吉祥物': 'About the mascot', '识别语种': 'Speech language',
  '当前浏览器不支持语音识别，请手动输入': 'Speech recognition is unavailable in this browser. Please type manually.',
  '底图': 'Basemap',
  '按当前地图视野重新读取 OpenStreetMap 开放矢量数据': 'Reload OpenStreetMap vector data for the current view',
  '避坑': 'Pitfalls', '上一步': 'Back', '下一步': 'Next',
  '吉祥物': 'Mascot',
  '原创品牌，独立部署。与任何第三方站点无数据、账号、Cookie、统计或部署关联。': 'An original brand, deployed independently. No data, accounts, cookies, analytics or deployment links to any third-party site.',
  '知乎开放平台': 'Zhihu open platform', '已授权': 'Authorized',
  '未授权（公开来源降级）': 'Not authorized (public-source fallback)',
  '地图服务': 'Map service', '已启用': 'Enabled', '未配置（列表模式）': 'Not configured (list mode)',
  '本地自动保存：始终开启（未登录亦可）': 'Local autosave: always on (no sign-in needed)',
  '本站内容仅为信息整理与导航，不构成法律或专业建议。 所有办理要求、费用与时间以香港入境事务处及相关机构最新公告为准。': 'Content here is for information and navigation only, not legal or professional advice. All requirements, fees and timings are subject to the latest official announcements.',

  // ---- 体验反馈批次 11：新增组件与提示的英译 ----
  '港口广播': 'Harbour radio',
  '港口广播 · 知乎热榜': 'Harbour radio · Zhihu trending',
  '港口广播：知乎实时热点，与香港办理无关，可折叠': 'Harbour radio: live Zhihu trends, unrelated to HK procedures. Collapsible.',
  '▾ 收起': '▾ Collapse',
  '▸ 展开热榜': '▸ Show trends',
  '实时 · 知乎开放平台（非本站内容）': 'Live · Zhihu Open Platform (not our content)',
  '关闭进度面板': 'Close progress panel',
  '关闭（也可按 Esc 或点面板外）': 'Close (or press Esc / click outside)',
  '还有题目未回答': 'Unanswered questions',
  '仍要生成': 'Generate anyway',
  '回去补答': 'Go back and answer',
  '还有必填项未答，结果可能不完整。': 'Some required items are unanswered; the result may be incomplete.',
  '还有题目未答，结果可能不完整。': 'Some questions are unanswered; the result may be incomplete.',
  '未答': 'unanswered',
  '题': 'questions',
  '可返回补填': '— you can go back and fill it in',
  '按本地时间自动切换；点一下可手动切到下一档': 'Follows local time; tap to cycle manually',
  '音量': 'Volume',
  '重看新手引导': 'Replay the guide',
  '开关 8-bit 音效': 'Toggle 8-bit sound',
  '已清空本地数据，积分与徽章已归零': 'Local data cleared; points and badges reset',
  '新手工具箱': 'Newcomer toolkit',
  '香港 101 · 术语词典 · 费用总表 · 情景对比': 'HK 101 · Glossary · Costs · Compare',
  '搜索术语，例如 IANG / 高才通 / 八达通': 'Search a term, e.g. IANG / Top Talent / Octopus',
  '搜索术语': 'Search terms',
  '按目的筛选': 'Filter by goal',
  '导出 CSV': 'Export CSV',
  '目的': 'Goal',
  '项目': 'Item',
  '费用区间': 'Cost range',
  '周期': 'Duration',
  '费用与周期为区间参考，会随政策与市场波动；办理前请以官方最新公告为准。': 'Costs and durations are indicative ranges and may change. Follow the latest official notices before applying.',
  '先选目的，再看常见方案的适配点与取舍。这不是个性化承诺，仅是决策参考。': 'Pick a goal, then compare common options and trade-offs. This is a reference, not a personalised promise.',
  '适合': 'Best for',
  '取舍': 'Trade-off',
  '香港入境事务处、运输署、教育局及政府一站通公开说明；本站整理项仅供量级参考。': 'Based on public information from the Immigration Department, Transport Department, EDB and GovHK. Compiled items are indicative only.',
  '(Some notes remain in Chinese where no official English wording is available.)': '(Some notes remain in Chinese where no official English wording is available.)',
  '本次更新 · 2026-12-06': 'What is new · 2026-12-06',
  '修复追加目的后答案按题序错配，完成状态改为按题目 ID 判定。': 'Fixed answers shifting when goals change; completion is now tracked by question ID.',
  '首次进入回到上次所在阶段；「看完了，开始」现在真的进入填情况。': 'Returning users resume at their last stage; "Done, let us start" now advances correctly.',
  '清空数据同步归零积分、徽章与金币；生成备忘录前提示未答题。': 'Reset now clears points, badges and coins; warns about unanswered questions before generating the memo.',
  '新增新手工具箱：香港 101、术语词典、费用总表（可导出 CSV）、情景对比。': 'Added a newcomer toolkit: HK 101, glossary, cost table (CSV export) and scenario comparison.',
  '补全英文文案与缺失回退；知乎热榜默认折叠为「港口广播」。': 'Filled English gaps and fixed fallbacks; Zhihu trends are now collapsed as "Harbour radio" by default.',
  '通关徽章改名「启航徽章」；按钮四态、焦点框与减少动效支持。': 'Renamed the completion badge; added button states, focus rings and reduced-motion support.',
  '来港学习': 'Study in HK', '来港工作': 'Work in HK', '来港旅游': 'Visit HK',
  '官方公开说明': 'Official public information', '本站据公开资料整理': 'Compiled by this site',

  // ---- 第二轮严格报告批次 12：清单 / 模式 / 摘要 / 搜索 ----
  '必办清单': 'Must-do checklist', '必办清单 · 做一件划一件': 'Must-do checklist · tick one off at a time',
  '只列必须做的事。点方框打勾，整行划掉但保留在原位；完成日期自动记录在本机。': 'Only the essential tasks. Tick the box to cross an item off in place; the completion date is saved on this device.',
  '已完成': 'Done', '打印 A4 打勾表': 'Print A4 checklist', '全部完成 · 已获得启航徽章': 'All done · Set Sail badge earned',
  '撤销': 'Undo', '完成': 'Complete', '完成于': 'Completed on', '官方办理入口': 'Official application link',
  '建议办 / 避坑 / 官方入口': 'Recommended / pitfalls / official links', '本站整理': 'Compiled by this site', '官方': 'Official',
  '还差': 'Still to do:', '件事': 'tasks', '必办清单已全部完成，启航徽章已点亮': 'All must-do tasks complete — Set Sail badge unlocked',
  '我的方案摘要': 'My plan at a glance', '费用区间（参考）': 'Cost range (guide)', '办理周期': 'Processing time',
  '必须项完成': 'Essentials done', '今天做什么': 'Do today', '去打勾': 'Go tick it off', '按需': 'As needed',
  '预算计算器 · 输入预算看可承受方案': 'Budget calculator · see what fits', '例如 200000（人民币 / 港币按项目原币种）': 'e.g. 200000 (original currency per item)',
  '总预算': 'Total budget', '计算': 'Calculate',
  '按你输入的预算，以下院校与情景可能更适合（费用为区间参考，以院校官网为准）：': 'Based on your budget, these options may fit (figures are indicative; check university websites):',
  '当前预算下暂无匹配院校，可查看费用总表了解区间。': 'No matching university at this budget; see the cost table for ranges.',
  '以上为区间参考，不构成费用承诺；办理要求、费用与时间以香港入境事务处及相关机构最新公告为准。': 'Figures are indicative, not a fee guarantee. Requirements, fees and timing follow the latest official announcements.',
  '搜索': 'Search', '全站搜索': 'Search this site', '关闭': 'Close', '搜索签注 / IANG / 租房 / 院校…': 'Search endorsement / IANG / housing / university…',
  '没有匹配内容，可试试更短的关键词。': 'No matches — try a shorter keyword.', '搜索在本机完成，不上传你的输入。': 'Search runs locally; your input is never uploaded.',
  '设置': 'Settings', '设置抽屉': 'Settings panel', '关闭设置': 'Close settings', '阅读模式': 'Reading mode',
  '标准': 'Standard', '长辈': 'Senior', '学生': 'Student', '专注': 'Focus',
  '长辈模式放大字号与按钮并隐藏游戏化内容；学生/专注模式只留清单与工具箱。': 'Senior mode enlarges text and buttons and hides game elements; Student/Focus keep only the checklist and toolkit.',
  '恢复记录': 'Restore record', '切换时段': 'Switch time of day', 'CRT 复古扫描线，默认关闭': 'CRT retro scanlines, off by default',
  '已切换到标准模式': 'Switched to Standard mode', '已切换到长辈模式': 'Switched to Senior mode',
  '已切换到学生模式': 'Switched to Student mode', '已切换到专注模式': 'Switched to Focus mode',
  '先点上方至少一张目的岛卡片，再进入下一步': 'Select at least one island above before continuing',
  '先选至少一个目的岛': 'Select at least one island first', '查看所选目的的条件': 'See requirements for your selection',
  '关于吉祥物与授权说明（点开查看）': 'About the mascot and licensing (tap to expand)',
  '读给我听': 'Read aloud',
  '港口广播 · 今日办事提醒': 'Harbour radio · Today\'s reminders',
  '港口广播：香港办事提醒，与办理相关，可折叠': 'Harbour radio: Hong Kong task reminders, collapsible',
  '▸ 展开提醒': '▸ Show reminders',
  '本地提醒 · 以官方最新公告为准': 'Local reminders · subject to official announcements',
};

const CJK = /[\u3400-\u9fff]/;
/** 英文模式缺少译文时的兜底（简短，避免连续刷屏；新增文案均已补入词典）。 */
const EN_FALLBACK = 'See official sources for details.';

/** 问卷中由变量拼出的短句，按模式翻译，避免英文模式出现中文。 */
function dynamicEn(text: string): string | null {
  let m = /^(\d+)\s*天$/.exec(text);
  if (m) return `${m[1]} ${m[1] === '1' ? 'day' : 'days'}`;
  m = /^(\d+)\s*年$/.exec(text);
  if (m) return `${m[1]} ${m[1] === '1' ? 'year' : 'years'}`;
  m = /^(\d+)\s*元$/.exec(text);
  if (m) return `CNY ${m[1]}`;
  return null;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw === 'zh-Hant' || raw === 'en' || raw === 'zh-Hans') return raw;
    } catch { /* 忽略 */ }
    return 'zh-Hans';
  });

  useEffect(() => {
    try { localStorage.setItem(KEY, lang); } catch { /* 忽略 */ }
    document.documentElement.lang =
      lang === 'en' ? 'en' : lang === 'zh-Hant' ? 'zh-Hant-HK' : 'zh-CN';
    document.body.classList.toggle('lang-hant', lang === 'zh-Hant');
    document.body.classList.toggle('lang-en', lang === 'en');
  }, [lang]);

  const setLang = useCallback((l: Lang) => setLangState(l), []);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      const e = D[key];
      let out = e ? e[lang] : key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) out = out.replaceAll(`{${k}}`, String(v));
      }
      return lang === 'zh-Hans' ? toHans(out) : out;
    },
    [lang],
  );

  const tx = useCallback(
    (text: string) => {
      if (!text) return '';
      if (lang === 'zh-Hant') return toHant(text);
      if (lang === 'zh-Hans') return toHans(text);
      const exact = EN_PHRASES[text] ?? EN_QUESTIONS[text] ?? dynamicEn(text);
      if (exact) return exact;
      // 逐词替换后如仍有中文，改为英文兜底，避免英文界面出现中文残留。
      // 报告曾指出该兜底句子连续出现三次——这里改为去重式短提示，且尽量由下方词条覆盖。
      let out = text;
      for (const [zh, en] of Object.entries({ ...EN_PHRASES, ...EN_QUESTIONS })) {
        if (out.includes(zh)) out = out.split(zh).join(en);
      }
      return CJK.test(out) ? EN_FALLBACK : out;
    },
    [lang],
  );

  const tr = useCallback(
    (value: Triple | string) => {
      if (typeof value === 'string') return tx(value);
      return lang === 'zh-Hans' ? toHans(value[lang]) : value[lang];
    },
    [lang, tx],
  );

  const L = useCallback((text: string) => tx(text), [tx]);

  const value = useMemo<LangCtx>(
    () => ({ lang, setLang, t, tx, tr, L, dir: 'ltr' }),
    [lang, setLang, t, tx, tr, L],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLang(): LangCtx {
  const ctx = useContext(Ctx);
  if (!ctx) {
    return {
      lang: 'zh-Hans',
      setLang: () => {},
      t: (k: string, vars?: Record<string, string | number>) =>
        (D[k]?.['zh-Hans'] ?? k).replaceAll(/\{(\w+)\}/g, (_m, key: string) => String(vars?.[key] ?? '')),
      tx: (s: string) => s,
      tr: (v: Triple | string) => (typeof v === 'string' ? v : v['zh-Hans']),
      L: (s: string) => s,
      dir: 'ltr',
    };
  }
  return ctx;
}

/** 语言切换器：收敛为一个按钮，点开后再选，节省顶栏空间。 */
export function LangSwitch() {
  const { lang, setLang, t } = useLang();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const items: { id: Lang; label: string; full: string }[] = [
    { id: 'zh-Hans', label: '简', full: '简体中文' },
    { id: 'zh-Hant', label: '繁', full: '繁體中文' },
    { id: 'en', label: 'EN', full: 'English' },
  ];
  const current = items.find((it) => it.id === lang) ?? items[0]!;

  return (
    <div className="langswitch langswitch--menu" ref={ref} role="group" aria-label={t('nav.lang')}>
      <button
        type="button"
        className={`langswitch__toggle ${open ? 'is-open' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={t('nav.lang')}
        data-sfx="click"
        onClick={() => setOpen((v) => !v)}
      >
        🌐 {current.label} ▾
      </button>
      {open ? (
        <div className="langswitch__menu" role="listbox">
          {items.map((it) => (
            <button
              key={it.id}
              type="button"
              role="option"
              aria-selected={lang === it.id}
              className={`langswitch__opt ${lang === it.id ? 'is-active' : ''}`}
              data-sfx="click"
              onClick={() => { setLang(it.id); setOpen(false); }}
            >
              {lang === it.id ? '✓ ' : ''}{it.label} · {it.full}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
