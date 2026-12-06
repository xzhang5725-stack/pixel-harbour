/** 香港求职补充：简历偏好与常见工作类型，信息导航不代办。 */
import { useLang, tri, type Triple } from '../lib/i18n';
import { WORK_MODES, JOB_ROLES } from '../data/work';

const RESUME_TIPS: { title: Triple; detail: Triple }[] = [
  {
    title: tri('一页精简、按岗位定制', '一頁精簡、按崗位訂製', 'One page, tailored per role'),
    detail: tri(
      '香港雇主偏好简洁简历：通常 1-2 页，突出与岗位相关的经验与技能。投递前按职位关键词调整重点，避免一份简历投所有岗位。',
      '香港僱主偏好簡簡歷：通常 1-2 頁，突出與崗位相關的經驗與技能。投遞前按職位關鍵詞調整重點，避免一份簡歷投所有崗位。',
      'Hong Kong employers prefer concise CVs of 1-2 pages tailored to each role, highlighting relevant experience and skills.',
    ),
  },
  {
    title: tri('英文简历为主，粤语加分', '英文簡歷為主，粵語加分', 'English CV, Cantonese a plus'),
    detail: tri(
      '多数中资以外的企业以英文 CV 为主；金融、专业服务与本地企业常要求良好粤语。可在语言能力一栏如实标注粤语、普通话与英语水平。',
      '多數中資以外的企業以英文 CV 為主；金融、專業服務與本地企業常要求良好粵語。可在語言能力一欄如實標註粵語、普通話與英語水平。',
      'Most non-mainland firms expect an English CV; finance and professional services often value Cantonese. State your language levels honestly.',
    ),
  },
  {
    title: tri('写清签证身份', '寫簽證身份', 'State your visa status'),
    detail: tri(
      '在简历或求职信中写明你的在港身份（学生签、IANG、高才、受养人等）与可开始工作日期，雇主会更愿意推进。不要夸大或伪造资格。',
      '在簡歷或求職信中寫明你的在港身份（學生簽、IANG、高才、受養人等）與可開始工作日期，僱主會更願意推進。不要誇大或偽造資格。',
      'State your Hong Kong immigration status and availability date in your CV or cover letter. Never exaggerate or forge credentials.',
    ),
  },
  {
    title: tri('常见求职渠道', '常見求職渠道', 'Common job channels'),
    detail: tri(
      'JobsDB、CTgoodjobs、LinkedIn 是香港常用平台；大学的职业中心、劳工处「互动招聘」与行业招聘会也值得关注。警惕要求先付费的「保就业」中介。',
      'JobsDB、CTgoodjobs、LinkedIn 是香港常用平台；大學的職業中心、勞工處「互動招聘」與行業招聘會也值得關注。警惕要求先付費的「保就業」中介。',
      'JobsDB, CTgoodjobs and LinkedIn are widely used, along with university career centres and Labour Department job fairs. Avoid agencies asking for upfront fees.',
    ),
  },
];

export function WorkGuide() {
  const { tr, L } = useLang();
  return (
    <div className="work-guide">
      <h4>{L('香港喜欢的简历写法')}</h4>
      <div className="work-guide__grid">
        {RESUME_TIPS.map((t, i) => (
          <article key={i} className="work-guide__card">
            <strong>{tr(t.title)}</strong>
            <p>{tr(t.detail)}</p>
          </article>
        ))}
      </div>
      <h4>{L('香港常见工作类型')}</h4>
      <div className="work-guide__modes">
        {WORK_MODES.map((m) => (
          <div key={m.id} className="work-guide__mode">
            <strong>{m.title}</strong><span className="muted">{m.subtitle}</span>
          </div>
        ))}
      </div>
      <ul className="work-guide__roles">
        {JOB_ROLES.map((r) => (
          <li key={r.id}>
            <strong>{r.title}</strong>
            {r.certs.length ? `：${r.certs.map((c) => c.name).join('、')}` : `：${L('无强制证书要求')}`}
          </li>
        ))}
      </ul>
      <p className="muted">{L('以上为信息整理，岗位与证书要求以雇主及官方机构最新公告为准。')}</p>
    </div>
  );
}
