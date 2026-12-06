/**
 * 备忘录生成器：把问卷答案转换为「必办 / 建议办 / 选办」分组的行动清单。
 */
import type { Answers, Branch } from '../machine/flowMachine';
import { STUDY_VISA_CHECKLIST, STUDY_TIMELINE, STUDY_TEMPLATES, STUDY_CASES } from '../data/study';
import {
  WORK_MODES,
  JOB_ROLES,
  RISK_NOTICES,
  CERT_TRACKS,
  LANGUAGE_PLAN,
  CANTONESE_LEVELS,
  ENGLISH_LEVELS,
} from '../data/work';
import { buildItinerary } from '../data/itinerary';
import { guidesForField, guidesForRole } from '../data/certGuides';
import { allFixes } from '../data/fixes';
import {
  TRAVEL_PREFERENCES,
  CONTROL_POINTS,
  PERMIT_GUIDE,
  TRANSPORT_OPTIONS,
  PAYMENT_TIPS,
  TRAVEL_RISKS,
  MAINLAND_PERMIT_MAX_DAYS,
  STAY_DURATION_OPTIONS,
} from '../data/travel';
import { ID_CARD_OFFICES, ID_CARD_BOOKING_URL, ID_CARD_PHONE, ID_CARD_STEPS } from '../data/idcard';
import { UNIVERSITIES } from '../data/universities';
import type { MemoDoc, MemoLine, MemoSection } from '../lib/memo';
import { dedupeRisks } from './risk';

/** 港校官方链接附录。 */
export function universityAppendix() {
  return UNIVERSITIES.map((u) => ({
    label: `${u.shortName} · ${u.name}`,
    url: u.admissionsUrl,
    source: u.source,
    updatedAt: u.updatedAt,
  }));
}

function labelOf(level: string, options: { id: string; label: string }[]): string {
  return options.find((o) => o.id === level)?.label ?? level;
}

function asArray(v: unknown): string[] {
  return Array.isArray(v) ? (v as string[]) : typeof v === 'string' ? [v] : [];
}

/** 学习分支的备忘录区块。 */
function studySections(answers: Answers): MemoSection[] {
  const sections: MemoSection[] = [];
  const stage = answers.study_stage as string | undefined;
  const target = answers.study_target as string | undefined;
  const needVisa = answers.study_visa_needed as string | undefined;

  // —— 必办 ——
  const required: MemoLine[] = [];

  if (stage === 'offered' || stage === 'studying' || needVisa === 'first' || needVisa === 'renew') {
    required.push(...STUDY_VISA_CHECKLIST.filter((c) => c.tier === 'required').map(toLine));
  } else {
    required.push({
      label: '取得正式录取（Offer）',
      detail:
        '学生签申请的前置条件是学校发出的正式录取通知。没有录取无法递交学生签申请，下面会给出替代路线。',
      timing: '按各校申请周期',
      officialLinks: [{ label: '港校官方招生入口合集', url: 'https://admissions.hku.hk/' }],
    });
  }

  if (stage === 'studying') {
    required.push({
      label: '学生签延长逗留期限',
      detail:
        '在读期间须在逗留期限届满前办理延长逗留期限，材料以入境事务处官方清单为准。',
      timing: '逗留期限届满前约 3 个月',
      officialLinks: [
        {
          label: '入境事务处：延长逗留期限（学生）',
          url: 'https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/students.htm',
        },
      ],
    });
  }

  sections.push({ title: '核心手续与材料', tier: 'required', lines: required });

  // —— 建议办 ——
  const recommended: MemoLine[] = [];

  if (stage === 'offered' || stage === 'studying') {
    recommended.push({
      label: '预约办理香港身份证',
      detail:
        '获准在港逗留的 newcomers 须在抵港后 30 天内办理身份证登记。各办事处实行配额制，必须先在官方系统预约。',
      timing: '抵港后 30 天内',
      officialLinks: [
        { label: '网上预约申领身份证（官方）', url: ID_CARD_BOOKING_URL },
        { label: '电话预约热线', url: `tel:${ID_CARD_PHONE.replace(/[^\d+]/g, '')}` },
      ],
      note: '没有任何"代办包过"服务，正规途径只有官方预约 + 本人到场。',
    });
  }

  recommended.push({
    label: '开立香港银行账户',
    detail: '部分学费缴纳、奖学金发放与日常支付需要本地账户。开户通常需要面见，建议提前预约。',
    timing: '抵港后 1-2 周',
    officialLinks: [{ label: '香港金融管理局：持牌银行与兑换商名单', url: 'https://www.hkma.gov.hk/' }],
  });

  recommended.push({
    label: '住宿安排',
    detail: '校内宿舍按学校通知申请；校外租房可从学校平台或持牌地产代理了解房源。签约前确认佣金与退租条款。',
    timing: '获录取后即开始留意',
  });

  if (stage === 'offered' || stage === 'studying' || target === 'taught_master') {
    recommended.push({
      label: '了解并衔接 IANG',
      detail:
        '若为在港毕业的非本地学生，毕业后可依 IANG 留港求职。IANG 有特定申请时限与条件，以官方说明为准。',
      timing: '毕业前后关注',
      officialLinks: [
        {
          label: '入境事务处：IANG 官方说明',
          url: 'https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/IANGentrants.htm',
        },
      ],
    });
  }

  sections.push({ title: '落地后要办的事', tier: 'recommended', lines: recommended });

  // —— 选办 ——
  const optional: MemoLine[] = [
    {
      label: '行前准备',
      detail:
        '港澳通行证与签注、换汇、八达通、手机卡、离线地图。提前准备好能显著减少落地当天的慌乱。',
      timing: '出发前一周',
      officialLinks: [
        { label: '国家移民管理局', url: 'https://www.nia.gov.cn/' },
        { label: '八达通乘客服务', url: 'https://www.octopus.com.hk/' },
      ],
    },
  ];
  sections.push({ title: '加分项', tier: 'optional', lines: optional });

  // —— 未录取替代路线 ——
  if (stage === 'not_offered' || stage === 'applying') {
    const reason = answers.study_not_offered_reason as string | undefined;
    const prefs = asArray(answers.study_preference);
    const reasonText: Record<string, string> = {
      not_applied: '还没开始申请',
      applying: '申请中，还没出结果',
      rejected: '被拒了',
      score_low: '成绩或语言不达标',
    };
    const altLines: MemoLine[] = [
      {
        label: '未录取不等于走不通',
        detail: `你的当前状态：${reason ? reasonText[reason] ?? reason : '尚未拿到录取'}。这不是终点，下面列出多条同样能到达目标的路径。`,
        timing: '现在就可以启动',
      },
    ];
    if (prefs.length > 0) {
      altLines.push({
        label: '你倾向的替代方向',
        detail: prefs
          .map((p) => {
            const map: Record<string, string> = {
              subdegree: '副学士 / 高级文凭（自资）',
              taught_master: '换申授课型硕士',
              short: '先读短期课程过渡',
              workfirst: '先工作，攒经验后再进修',
              otherregion: '先去其他地区积累背景',
              visit: '先旅游考察再决定',
              boost: '先做背景提升（语言 / 实习 / 作品集）',
            };
            return map[p] ?? p;
          })
          .join('、'),
        note: '详细说明见下方「备选路径详解」区块。',
      });
    }
    sections.push({ title: '未录取时的替代路线', tier: 'info', lines: altLines });
  }

  return sections;
}

/** 工作分支的备忘录区块。 */
function workSections(answers: Answers): MemoSection[] {
  const sections: MemoSection[] = [];
  const mode = answers.wk_mode as string | undefined;
  const modeInfo = WORK_MODES.find((m) => m.id === mode);
  const role = answers.wk_role as string | undefined;
  const roleInfo = JOB_ROLES.find((r) => r.id === role);

  const required: MemoLine[] = [];
  const recommended: MemoLine[] = [];
  const optional: MemoLine[] = [];

  // 入境路径
  if (modeInfo) {
    required.push({
      label: `入境身份路径：${modeInfo.title}`,
      detail: modeInfo.subtitle,
      items: modeInfo.identityPaths.map(
        (p) => `${p.title} —— ${p.detail}${p.link ? `（${p.link.label}）` : ''}`,
      ),
      officialLinks: dedupeLinks(
        modeInfo.identityPaths.filter((p) => p.link).map((p) => p.link!),
      ),
      note: '具体申请资格以入境事务处最新公告为准。旅游身份不可直接转为工作。',
    });
  }

  // 岗位证书：给出报考条件、窗口、材料、费用、常见驳回原因
  if (roleInfo) {
    const guides = guidesForRole(roleInfo.id);
    required.push({
      label: `岗位证书要求：${roleInfo.title}`,
      detail: '以下证书是该岗位常见要求，是否强制以雇主与官方最新要求为准。',
      items: roleInfo.certs.map((c) => `${c.name}：${c.note}`),
      officialLinks: dedupeLinks(roleInfo.certs.filter((c) => c.link).map((c) => c.link!)),
      note: `以雇主和官方最新要求为准。${roleInfo.disclaimer}`,
    });

    // 对应证书的报考须知：一条一段，避免塞进 items 变成一坨
    for (const g of guides) {
      required.push({
        label: `报考须知：${g.title}`,
        detail: `发证 / 监管：${g.authority}。${g.window}`,
        items: [
          ...g.requirements.map((r) => `条件：${r}`),
          ...g.materials.map((m) => `材料：${m}`),
          `费用：${g.fee}`,
          `周期：${g.duration}`,
          ...g.pitfalls.map((p) => `常见驳回：${p}`),
        ],
        officialLinks: dedupeLinks(g.links),
        timing: g.duration,
      });
    }
    recommended.push({
      label: '该岗位的核心能力',
      detail: '证书之外，雇主更看重实际能力：',
      items: roleInfo.skills,
    });
  }

  // 考证分支
  if (mode === 'cert') {
    const certId = answers.wk_cert_field as string | undefined;
    const track = CERT_TRACKS.find((c) => c.id === certId);
    if (track) {
      required.push({
        label: `考证路径：${track.title}`,
        detail: `适合人群：${track.who}`,
        items: track.exams.map((e) => `· ${e}`),
        officialLinks: dedupeLinks(track.officialLinks),
        note: '所有考证要求以发证机构最新公告为准。',
      });
    }

    // 考证分支也补报考须知
    const fieldGuides = guidesForField(answers.wk_cert_field as string);
    for (const g of fieldGuides) {
      required.push({
        label: `报考须知：${g.title}`,
        detail: `发证 / 监管：${g.authority}。${g.window}`,
        items: [
          ...g.requirements.map((r) => `条件：${r}`),
          ...g.materials.map((m) => `材料：${m}`),
          `费用：${g.fee}`,
          `周期：${g.duration}`,
          ...g.pitfalls.map((p) => `常见驳回：${p}`),
        ],
        officialLinks: dedupeLinks(g.links),
        timing: g.duration,
      });
    }
    recommended.push({
      label: '备考时间安排',
      detail:
        answers.wk_cert_time === '3m'
          ? '3 个月内出证属于高强度目标，建议选择官方认可机构的最新考季，并预留至少一次重考时间。'
          : '按 3-6 个月准备可覆盖多数资格考试的合理周期；用官方考季日历倒推。',
      timing: answers.wk_cert_time === '3m' ? '3 个月' : '3-6 个月',
    });
  }

  // 语言能力
  const canto = answers.wk_lang_canto as string | undefined;
  const eng = answers.wk_lang_eng as string | undefined;
  const cantoLabel = canto ? labelOf(canto, CANTONESE_LEVELS) : undefined;
  const engLabel = eng ? labelOf(eng, ENGLISH_LEVELS) : undefined;

  if (cantoLabel || engLabel) {
    const needsCantonese = roleInfo?.needsCantonese ?? false;
    const gaps: string[] = [];
    if (needsCantonese && canto && ['none', 'basic'].includes(canto)) {
      gaps.push('粤语是主要工作语言，当前水平差距较大，建议优先补足');
    }
    if (eng && ['none', 'basic'].includes(eng)) {
      gaps.push('英语基础偏弱，简历与面试环节会明显吃力');
    }

    recommended.push({
      label: '语言能力评估与提升计划',
      detail: `当前自评 —— 粤语：${cantoLabel ?? '未填'}；英语：${engLabel ?? '未填'}。${
        gaps.length ? `识别到的差距：${gaps.join('；')}。` : '整体可满足多数岗位的语言要求。'
      }`,
      items: LANGUAGE_PLAN.map(
        (s) => `${s.title}（${s.duration}）：${s.actions.join(' ')}`,
      ),
      note: '本站提供「评估—计划—练习—复评」闭环，可配合语音识别做跟读练习。',
    });
  }

  // 雇主担保
  if (mode === 'fulltime') {
    const employer = answers.wk_employer as string | undefined;
    if (employer === 'no') {
      required.push({
        label: '需要雇主担保时的可行路径',
        detail:
          '目前没有香港雇主。全职工作通常需要担保，但也有不依赖雇主的路径（高才、优才等），以及完成港校学业后通过 IANG 留港求职。',
        items: [
          '高才计划：按收入或名校背景申请，与雇主担保无关',
          '优才计划：综合计分制',
          '在港完成符合资格的课程，毕业后走 IANG',
          '输入内地人才计划（技术专才类别）：需已获香港雇主聘用',
        ],
        officialLinks: [
          {
            label: '高才计划',
            url: 'https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/TTPSentrants.htm',
          },
          {
            label: '优才计划',
            url: 'https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/QMASentrants.htm',
          },
        ],
      });
    }
  }

  if (required.length === 0) {
    required.push({
      label: '补充你的工作需求',
      detail: '选择工作类型（全职 / 兼职 / 考证）后，这里会列出对应的入境路径与证书要求。',
    });
  }
  if (recommended.length === 0) {
    recommended.push({
      label: '语言能力评估',
      detail: '完成语言自评后，这里会给出针对性的提升计划。',
    });
  }

  sections.push({ title: '核心手续与资格', tier: 'required', lines: required });
  sections.push({ title: '建议提前准备', tier: 'recommended', lines: recommended });
  sections.push({ title: '可选加分项', tier: 'optional', lines: optional });

  return sections;
}

/** 旅游分支的备忘录区块。 */
function travelSections(answers: Answers): MemoSection[] {
  const sections: MemoSection[] = [];
  const doc = answers.tr_doc as string | undefined;
  const daysRaw = answers.tr_days as string | undefined;
  const days = daysRaw ? Number(daysRaw) : 7;
  const prefs = asArray(answers.tr_prefs);
  const selectedPrefs = TRAVEL_PREFERENCES.filter((p) => prefs.includes(p.id));

  const required: MemoLine[] = [];

  if (doc === 'mainland_permit') {
    const permitStatus = answers.tr_permit_status as string | undefined;
    required.push({
      label: '港澳通行证与有效旅游签注',
      detail:
        `使用港澳通行证旅游签注（G 签 / L 签）赴港，每次逗留不超过 ${MAINLAND_PERMIT_MAX_DAYS} 天。签注有效期与可停留天数是两回事：有效期是"多久内可以入境"，停留天数是"每次入境能待几天"。`,
      items: PERMIT_GUIDE.map((g) => `${g.title}：${g.detail}`),
      officialLinks: dedupeLinks(PERMIT_GUIDE.flatMap((g) => g.officialLinks)),
      timing: permitStatus === 'need' ? '出发前必须办妥' : '出发前核对签注有效期',
      note: `签注状态：${
        permitStatus === 'yes'
          ? '已办好且有有效签注'
          : permitStatus === 'need'
            ? '尚未办理或需续签'
            : '不确定签注类型'
      }。每次停留上限 ${MAINLAND_PERMIT_MAX_DAYS} 天。`,
    });
  } else if (doc === 'passport') {
    required.push({
      label: '护照与有效签注 / 免签安排',
      detail:
        '请确认护照有效期覆盖整个行程，并核对目的地的最新入境要求。免签政策与停留天数会调整，以官方公布为准。',
      officialLinks: [{ label: '香港入境事务处：管制站与入境安排', url: 'https://www.immd.gov.hk/hkt/contactus/control_points.html' }],
    });
  }

  const effectiveDays = doc === 'mainland_permit' ? Math.min(days, MAINLAND_PERMIT_MAX_DAYS) : days;

  required.push({
    label: `行程时长：${effectiveDays} 天`,
    detail:
      doc === 'mainland_permit' && days > MAINLAND_PERMIT_MAX_DAYS
        ? `你原本填了 ${days} 天，但港澳通行证旅游签注每次最多停留 ${MAINLAND_PERMIT_MAX_DAYS} 天，已按上限调整为 ${effectiveDays} 天。`
        : `按 ${effectiveDays} 天安排。`,
    timing: `住宿按 ${effectiveDays} 晚预订`,
  });

  const recommended: MemoLine[] = [
    {
      label: '交通与口岸方案',
      detail: '从你的出发地选择合适的交通方式与口岸。',
      items: TRANSPORT_OPTIONS.map(
        (t) =>
          `${t.mode}（${t.from} → ${t.to}）：约 ${t.duration}，${t.cost}。${t.detail}`,
      ),
      officialLinks: dedupeLinks(TRANSPORT_OPTIONS.flatMap((t) => t.officialLinks)),
    },
    {
      label: '口岸开放时间',
      detail: '出发前确认所选口岸的开放时间，24 小时开放的口岸不等于全天有接驳交通。',
      items: CONTROL_POINTS.map((c) => `${c.name}：${c.hours}（${c.serves}）`),
      officialLinks: [
        {
          label: '入境事务处：管制站地点与开放时间',
          url: 'https://www.immd.gov.hk/hkt/contactus/control_points.html',
        },
      ],
    },
    {
      label: '支付与交通卡',
      detail: '八达通是最通用的支付工具；建议同时备少量港币现金。',
      items: PAYMENT_TIPS.map((p) => `${p.title}：${p.detail}`),
      officialLinks: dedupeLinks(PAYMENT_TIPS.flatMap((p) => p.officialLinks ?? [])),
    },
  ];

  const optional: MemoLine[] = selectedPrefs.length
    ? selectedPrefs.map((p) => ({
        label: `偏好：${p.label}`,
        detail: p.recommendations.join('；'),
        timing: p.timeShare,
      }))
    : [
        {
          label: '选择你的旅行偏好',
          detail: '在问卷中选择偏好后，这里会给出对应的景点推荐与时间分配建议。',
        },
      ];

  sections.push({ title: '必办事项', tier: 'required', lines: required });
  sections.push({ title: '建议提前安排', tier: 'recommended', lines: recommended });
  sections.push({ title: '按你的偏好推荐', tier: 'optional', lines: optional });

  // 逐日行程（新版生成器：每天不重复、含时段/预算/雨天备选）
  {
    const plans = buildItinerary(prefs, effectiveDays);
    sections.push({
      title: '逐日行程',
      tier: 'info',
      lines: plans.map((p) => {
        const parts: string[] = [];
        if (p.morning) parts.push(`上午 ${p.morning.name}`);
        if (p.afternoon) parts.push(`下午 ${p.afternoon.name}`);
        if (p.evening) parts.push(`晚上 ${p.evening.name}`);
        const spots = [p.morning, p.afternoon, p.evening].filter(Boolean) as {
          highlight?: string;
          tip?: string;
        }[];
        return {
          label: `第 ${p.day} 天 · ${p.theme}`,
          detail: parts.join('　→　') || '自由安排',
          items: [
            ...spots.slice(0, 1).map((sp) => `亮点：${sp.highlight ?? ''}`),
            `交通：${p.transit}`,
            `预算：${p.budget}`,
            p.rainPlan ? `雨天备选：${p.rainPlan}` : '',
            `提醒：${p.note}`,
          ].filter(Boolean),
        };
      }),
    });
  }

  return sections;
}

/** 去重官方链接（同一 URL 只保留一次，避免重复展示与重复 key）。 */
function dedupeLinks(
  links: { label: string; url: string }[] | undefined,
): { label: string; url: string }[] | undefined {
  if (!links || links.length === 0) return undefined;
  const seen = new Set<string>();
  const out: { label: string; url: string }[] = [];
  for (const link of links) {
    if (seen.has(link.url)) continue;
    seen.add(link.url);
    out.push(link);
  }
  return out.length ? out : undefined;
}

/** 把 ChecklistItem 转换为 MemoLine。 */
function toLine(item: (typeof STUDY_VISA_CHECKLIST)[number]): MemoLine {
  return {
    label: item.title,
    detail: item.detail,
    timing: item.timing,
    items: item.notes,
    officialLinks: dedupeLinks(item.officialLinks),
  };
}

/** 生成完整备忘录。 */
export function buildMemo(
  answers: Answers,
  branches: Branch[],
  nickname?: string,
): MemoDoc {
  const sections: MemoSection[] = [];
  const branchLabels: Record<Branch, string> = {
    study: '来港学习',
    work: '来港工作',
    travel: '来港旅游',
  };

  if (branches.includes('study')) sections.push(...studySections(answers));
  if (branches.includes('work')) sections.push(...workSections(answers));
  if (branches.includes('travel')) sections.push(...travelSections(answers));

  // 通用区块：身份证办理（若选了学习/工作，或已填身份证需求）
  const idCardRelevant =
    branches.includes('study') ||
    branches.includes('work') ||
    answers.study_visa_needed !== undefined;

  const infoSections: MemoSection[] = [];

  if (idCardRelevant) {
    infoSections.push({
      title: '香港身份证办理指南',
      tier: 'info',
      lines: ID_CARD_STEPS.map((s) => ({
        label: s.title,
        detail: s.detail,
        officialLinks: dedupeLinks(s.link ? [s.link] : undefined),
      })),
    });
  }

  if (branches.includes('study')) {
    infoSections.push({
      title: '学生签办理时间线',
      tier: 'info',
      lines: STUDY_TIMELINE.map((t) => ({
        label: `${t.order}. ${t.phase}：${t.title}`,
        detail: t.detail,
        timing: t.duration,
      })),
    });
  }

  if (branches.includes('study')) {
    infoSections.push({
      title: '填写模板',
      tier: 'info',
      lines: STUDY_TEMPLATES.map((t) => ({
        label: t.title,
        detail: `${t.purpose}\n\n${t.body}`,
        items: t.tips,
      })),
    });
  }

  if (branches.includes('study')) {
    infoSections.push({
      title: '案例参考',
      tier: 'info',
      lines: STUDY_CASES.map((c) => ({
        label: c.title,
        detail: `背景：${c.background}`,
        items: [...c.steps.map((s) => `· ${s}`), `结果：${c.outcome}`],
        note: `经验：${c.lesson}`,
      })),
    });
  }

  if (branches.includes('study')) {
    infoSections.push({
      title: '备选路径详解（未获录取时）',
      tier: 'info',
      lines: buildAlternativeLines(answers),
    });
  }

  const risks = dedupeRisks([
    ...RISK_NOTICES.map((r) => ({ title: r.title, detail: r.detail })),
    ...(branches.includes('travel') ? TRAVEL_RISKS : []),
  ]);

  // 「卡住了怎么办」：只取与本分支相关的解决办法，避免无关条目堆积
  const relevantFixIds = [
    ...(branches.includes('study') ? ['id-card-slot', 'visa-delay', 'deposit-proof', 'permit-endorsement'] : []),
    ...(branches.includes('work') ? ['job-no-offer', 'cert-rejected', 'visa-delay', 'id-card-slot'] : []),
    ...(branches.includes('travel') ? ['trip-rain', 'travel-budget', 'permit-endorsement'] : []),
  ];
  const fixLines: MemoLine[] = allFixes()
    .filter((f) => relevantFixIds.includes(f.id))
    .map((f) => ({
      label: `卡在「${f.problem}」`,
      detail: `预计处理时间：${f.time}`,
      items: f.steps.map((st, i) => `${i + 1}. ${st}`),
      officialLinks: f.links,
    }));
  if (fixLines.length) {
    sections.push({ title: '卡住了怎么办', tier: 'recommended', lines: fixLines });
  }

  const faq = buildFaq(answers, branches);

  return {
    title: nickname ? `${nickname} 的香港行前备忘录` : '香港行前备忘录',
    subtitle: `涵盖：${branches.map((b) => branchLabels[b]).join(' / ')}`,
    generatedAt: new Date().toLocaleString('zh-CN'),
    sections: [...sections, ...infoSections],
    appendix: {
      title: '官方链接总表（来源与更新时间）',
      links: [
        // 院校招生链接只在「学习」分支出现；旅游/工作不应看到港校列表
        ...(branches.includes('study') ? universityAppendix() : []),
        {
          label: '入境事务处：学生签证／进入许可',
          url: 'https://www.gov.hk/sc/nonresidents/visarequire/visasentrypermits/applystudy.htm',
          source: '香港特别行政区政府 gov.hk',
          updatedAt: '2026-12-04',
        },
        ...(branches.includes('study') || branches.includes('work')
          ? [
              {
                label: '入境事务处：IANG',
                url: 'https://www.gov.hk/sc/residents/immigration/nonpermanent/applyextensionstay/IANGentrants.htm',
                source: '香港特别行政区政府 gov.hk',
                updatedAt: '2026-12-04',
              },
            ]
          : []),
        {
          label: '网上预约申领身份证',
          url: ID_CARD_BOOKING_URL,
          source: '香港入境事务处',
          updatedAt: '2026-12-04',
        },
        {
          label: '管制站地点与开放时间',
          url: 'https://www.immd.gov.hk/hkt/contactus/control_points.html',
          source: '香港入境事务处',
          updatedAt: '2026-12-04',
        },
        {
          label: '国家移民管理局：往来港澳通行证',
          url: 'https://www.nia.gov.cn/',
          source: '国家移民管理局',
          updatedAt: '2026-12-04',
        },
        {
          label: '八达通乘客服务',
          url: 'https://www.octopus.com.hk/',
          source: '香港八达通',
          updatedAt: '2026-12-04',
        },
        {
          label: '香港旅游发展局',
          url: 'https://www.discoverhongkong.com/',
          source: '香港旅游发展局',
          updatedAt: '2026-12-04',
        },
      ],
    },
    risks,
    faq,
  };
}

function buildAlternativeLines(answers: Answers): MemoLine[] {
  // 动态引入避免循环
  const paths = ALTERNATIVE_PATHS_DATA;
  const prefs = asArray(answers.study_preference);
  const picked = prefs.length ? paths.filter((p) => prefs.includes(p.id)) : paths;
  return picked.map((p) => ({
    label: p.title,
    detail: p.detail,
    items: [`适合：${p.fit}`, `周期：${p.duration}`],
    officialLinks: dedupeLinks(p.links),
  }));
}

// 延迟引入避免循环依赖
import { ALTERNATIVE_PATHS as ALTERNATIVE_PATHS_DATA } from '../data/universities';

function buildFaq(answers: Answers, branches: Branch[]): { q: string; a: string }[] {
  const faq: { q: string; a: string }[] = [];

  if (branches.includes('travel')) {
    const days = Number((answers.tr_days as string) ?? 7);
    faq.push({
      q: '持港澳通行证旅游签注可以在香港待多久？',
      a: `每次逗留不超过 ${MAINLAND_PERMIT_MAX_DAYS} 天。签注的"有效期"（如 1 年两次）指的是一年之内可以入境两次，与每次能待几天是两回事。你填的是 ${days} 天${
        days > MAINLAND_PERMIT_MAX_DAYS ? '，已超出上限，备忘录中按 7 天安排' : ''
      }。`,
    });
    faq.push({
      q: '哪些口岸 24 小时开放？',
      a: '香港国际机场（一号客运大楼）、皇岗、港澳客轮码头、港珠澳大桥为全日 24 小时；但 24 小时开放不等于全天都有接驳交通，跨境巴士与渡轮班次需另行确认。',
    });
  }

  if (branches.includes('study')) {
    faq.push({
      q: '没有录取还能去香港读书吗？',
      a: '能。未获录取不等于走不通，可选副学士 / 高级文凭、授课型硕士、短期课程、先工作后进修、其他地区跳板、旅游考察或背景提升等方向。详见备忘录中的「备选路径详解」。',
    });
    faq.push({
      q: '旅游签注能转成学生签吗？',
      a: '不能。签证身份之间的转换必须走正式的签证路径。旅游身份下不可受雇工作，也不可直接转为学习身份。',
    });
    faq.push({
      q: '学生签批下来后要办身份证吗？',
      a: '要。首次抵港的新来港人士通常需在获准逗留后 30 天内办理香港身份证登记，必须先在官方系统预约后本人到场办理。',
    });
  }

  if (branches.includes('work')) {
    faq.push({
      q: '「帮我搞定香港身份证」的广告可信吗？',
      a: '不可信。办理身份证必须由本人预约并亲自到场，没有任何代办渠道。这类广告可能涉及伪造文件与刑事责任。正规途径只有一条：官方预约系统 + 本人到场。',
    });
    faq.push({
      q: '课程说「包过」可信吗？',
      a: '不可信。考试由发证机构独立评核，任何机构都无法保证通过；正规院校也不存在「保录取」。建议选择官方认可且可查证的机构，保留收据与退费条款。',
    });
    faq.push({
      q: '没有香港雇主还能去工作吗？',
      a: '可以。高才、优才等路径不依赖雇主担保；另外在港完成符合资格的课程后，可凭 IANG 留港求职。',
    });
  }

  return faq;
}

/** 停留天数选项（供 UI 复用）。 */
export { STAY_DURATION_OPTIONS, ID_CARD_OFFICES };
