import { cardLabel } from '../data';
import { MAX_ROUTE, type Warn } from '../duoTree';
import { cardLinks, targetsOf } from '../explain';
import { useT } from '../i18n';
import { shortSkill, skillParts } from '../skills';
import type { Card, Weights } from '../types';
import { CardIcon } from './CardIcon';
import { CardStats } from './CardStats';
import { TargetAvatar } from './TargetAvatar';

interface Props {
  card: Card;
  owned: boolean;
  /** 這張卡的 DUO 會亮 → 整張黃框 */
  lit: boolean;
  mutual: boolean;
  /** 放進這張之後的隊伍，以及這張在第幾張 */
  team: Card[];
  index: number;
  weights: Weights;
  /** 只有選項才有：整隊多亮幾個 buddy、DUO 不會亮的原因 */
  gain?: number;
  warn?: Warn | null;
  /** 已選的卡：按下展開或收起這一欄的選項 */
  expanded?: boolean;
  selected?: boolean;
  onClick?: () => void;
}

/** 路線上的一張卡。內容和提示框相同，只是直接攤開在卡面下方。 */
export function RouteCard({ card, owned, lit, mutual, team, index, weights, gain, warn, expanded, selected, onClick }: Props) {
  const { t } = useT();
  const links = cardLinks(card, team, weights, index);
  // 會讓別人熄掉的卡不推薦，旗幟也要跟著暗，才不會和黃框矛盾
  const targets = targetsOf(links.duo ? { ...links, duo: { ...links.duo, matched: lit } } : links);
  const body = (
    <>
      <span class={`tile-host tree-portrait${owned ? '' : ' missing'}`}>
        <CardIcon card={card} lit={owned} hideElements />
      </span>
      {mutual && <span class="tree-mutual">{t('tree.mutual')}</span>}
      <strong class="tree-name">{cardLabel(card)}</strong>
      <CardStats card={card} />
      {warn && <span class="tree-warn">{t(`tree.warn.${warn.kind}`, { chara: warn.chara, max: MAX_ROUTE })}</span>}
      {gain !== undefined && <span class="tree-gain">{t('tree.gain', { n: gain })}</span>}
      <span class="tree-buddies" style={{ '--n': targets.length }}>
        {targets.map((x, i) => {
          const label = [x.chara, x.isDuo && t('team.target.duo'), x.skill].filter(Boolean).join('　');
          return (
            <span key={i} class={`tree-buddy${x.lit ? ' on' : ''}`} title={label} role="img" aria-label={label}>
              <TargetAvatar
                chara={x.chara}
                size="xs"
                lit={x.lit}
                nativeTitle={false}
                flag={x.isDuo ? t('tip.duoFlag') : undefined}
                flagLit={x.duoLit}
              />
              {skillParts(x.skill).map((s) => (
                // 名稱與大小各自不斷行，放不下時只在括號前換行
                <span key={s} class="tree-skill">{shortSkill(s).split(/(?=\()/).map((w) => <span key={w}>{w}</span>)}</span>
              ))}
            </span>
          );
        })}
      </span>
    </>
  );
  const cls = `tree-card${selected ? ' selected' : ''}${lit ? ' lit' : ''}${owned ? '' : ' missing'}`;
  if (!onClick) return <div class={cls}>{body}</div>;
  return (
    <button type="button" class={cls} aria-expanded={expanded} onClick={onClick}>
      {body}
    </button>
  );
}
