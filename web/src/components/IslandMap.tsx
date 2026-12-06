/**
 * 首页：岛屿地图。
 *
 * 三大主岛屿支持多选；每条路径使用**不同的景观素材**（晨光校园 / 夜色写字楼 / 白昼港湾），
 * 吉祥物会依据所选分支呈现划船 / 走路 / 跳跃等不同抵达方式。
 */
import { IslandScene } from './IslandScenes';
import { AnimatedScene, SceneActor, StudyProps, WorkProps, TravelProps } from './SceneAnim';
import { MASCOT_LICENSE } from './Mascot';
import type { Branch } from '../machine/flowMachine';
import { useLang, tri, type Triple } from '../lib/i18n';

interface IslandDef {
  id: Branch;
  title: Triple;
  desc: Triple;
  emoji: string;
  /** 抵达方式：划船 / 走路 / 跳跃 */
  travel: 'boat' | 'walk' | 'jump';
  /** 抵达时的吉祥物姿态 */
  pose: 'boat' | 'walk' | 'jump';
  subEntries: Triple[];
}

export const ISLANDS: IslandDef[] = [
  {
    id: 'study',
    title: tri('来港学习', '來港學習', 'Study in HK'),
    desc: tri('升学、留学、学签与 IANG 一次理清。未录取也有替代路线。', '升學、留學、學簽與 IANG 一次理清。未錄取也有替代路線。', 'Admissions, student visas and IANG in one place. Alternative paths if you have no offer.'),
    emoji: '🎓',
    travel: 'boat',
    pose: 'boat',
    subEntries: [tri('办港学签', '辦港學簽', 'Student visa'), tri('港校申请', '港校申請', 'Applications'), tri('学生签续期', '學生簽續期', 'Visa renewal'), tri('IANG 衔接', 'IANG 銜接', 'IANG')],
  },
  {
    id: 'work',
    title: tri('来港工作', '來港工作', 'Work in HK'),
    desc: tri('全职、兼职、考证三条路。含证书要求与风险提示。', '全職、兼職、考證三條路。含證書要求與風險提示。', 'Full-time, part-time and certifications, with requirements and risk notices.'),
    emoji: '💼',
    travel: 'walk',
    pose: 'walk',
    subEntries: [tri('求职与签证', '求職與簽證', 'Jobs & visas'), tri('考证提升', '考證提升', 'Certifications'), tri('语言能力评估', '語言能力評估', 'Language check')],
  },
  {
    id: 'travel',
    title: tri('来港旅游', '來港旅遊', 'Visit HK'),
    desc: tri('按偏好生成路线，含口岸、交通与支付指引。', '按偏好產生路線，含口岸、交通與支付指引。', 'Routes by preference, with border crossings, transport and payment tips.'),
    emoji: '🧭',
    travel: 'jump',
    pose: 'jump',
    subEntries: [tri('港澳通行证与签注', '港澳通行證與簽註', 'Permit & endorsement'), tri('偏好路线', '偏好路線', 'Your route'), tri('口岸与交通', '口岸與交通', 'Crossings & transport')],
  },
];

export function IslandMap({
  selected,
  onToggle,
  onConfirm,
}: {
  selected: Branch[];
  onToggle: (branch: Branch) => void;
  onConfirm: () => void;
}) {
  const { t, tr, L } = useLang();
  return (
    <div>
      <div className="island-map">
        {ISLANDS.map((island) => {
          const isSelected = selected.includes(island.id);
          return (
            <button
              key={island.id}
              type="button"
              className={`island island--${island.id} ${isSelected ? 'island--selected' : ''}`}
              onClick={() => onToggle(island.id)}
              aria-pressed={isSelected}
            >
              <div className="island__scene">
         <AnimatedScene branch={island.id}>
    <IslandScene branch={island.id} active={isSelected} />
           {island.id === 'study' ? <StudyProps /> : null}
    {island.id === 'work' ? <WorkProps /> : null}
           {island.id === 'travel' ? <TravelProps /> : null}
    <SceneActor branch={island.id} />
         </AnimatedScene>
       </div>
       <div className="island__body">
                <div className="island__check">✓</div>
                <h3 className="island__title">
                  <span aria-hidden="true">{island.emoji}</span>
                  {tr(island.title)}
                  {isSelected ? <span className="island__badge">{tr(tri('已选择', '已選擇', 'Selected'))}</span> : null}
                </h3>
                <p className="island__desc">{tr(island.desc)}</p>
                <div className="row" style={{ gap: 4 }}>
                  {island.subEntries.map((sub) => (
                    <span key={sub['zh-Hans']} className="badge badge--community">
                      {tr(sub)}
                    </span>
                  ))}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="panel panel--tight" style={{ marginTop: 14 }}>
        <div className="row">
          <span className="muted">
            {t('home.selected', { n: selected.length })}
          </span>
          {selected.length === 0 ? (
            <span className="next-hint">{L('先点上方至少一张目的岛卡片，再进入下一步')}</span>
          ) : null}
          <div className="spacer" />
          <button
            type="button"
            className="btn btn--primary"
            onClick={onConfirm}
            disabled={selected.length === 0}
            title={selected.length === 0 ? L('先选至少一个目的岛') : L('查看所选目的的条件')}
          >
            {t('home.next')} →
          </button>
        </div>
      </div>

      <details className="notice notice--info mascot-license-fold">
        <summary className="mascot-license-fold__sum">{L('关于吉祥物与授权说明（点开查看）')}</summary>
        <div>
          <span className="notice__title">
            {L('关于吉祥物')}「{L(MASCOT_LICENSE.codename)}」：{L(MASCOT_LICENSE.source)}
          </span>
          {L(MASCOT_LICENSE.notice)}
          {L(MASCOT_LICENSE.replaceHint)}
        </div>
      </details>
    </div>
  );
}
