import { cardLabel } from '../data';
import type { TargetInfo } from '../explain';
import { useT } from '../i18n';
import type { Card } from '../types';
import { wikiUrl } from '../wiki';
import { CardStats, useCardStats } from './CardStats';
import { TargetAvatar } from './TargetAvatar';
import { useTip } from './useTip';

interface Props {
  target: TargetInfo;
  /** 隊上同角色的卡；undefined = 這個角色不在隊上 */
  teamCard?: Card;
}

/**
 * 隊伍明細裡的對象頭像，可看技能與是否成立。
 * iOS Safari 點按鈕不會給它焦點，所以觸控靠點擊切換，不靠 focus。
 */
export function TargetButton({ target, teamCard }: Props) {
  const { t } = useT();
  const statsOf = useCardStats();
  const { show, open, close, toggle, hostRef, hoverProps, tipRef, tipClass, tipStyle } = useTip();

  // 對象是「角色」。在隊上才對應到某一張卡，才有三圍可列
  const title = teamCard ? cardLabel(teamCard) : target.chara;
  // 技能屬於上方那張卡，不是這個對象的，所以加上標示
  const skill = target.skill ? t('team.target.skill', { skill: target.skill }) : t('team.target.noSkill');
  const status = [
    target.isDuo && t('team.target.duo'),
    t(teamCard ? 'team.target.in' : 'team.target.out'),
    target.score > 0 && t('team.target.score', { n: target.score }),
    // 在隊上、有技能，卻沒有分數：無効、ダメージUP 等不計分的效果
    teamCard && target.skill && target.score === 0 && t('team.target.noScore'),
  ]
    .filter(Boolean)
    .join('・');

  return (
    <span
      ref={hostRef}
      class={`target-host${show ? ' open' : ''}`}
      {...hoverProps}
    >
      <button
        type="button"
        class="target-btn"
        // 鍵盤的選單鍵作用在按鈕上，不會經過裡面的圖示
        data-wiki={wikiUrl(teamCard)}
        aria-label={[title, ...(teamCard ? statsOf(teamCard) : []), skill, status].join('、')}
        onFocus={(e) => e.currentTarget.matches(':focus-visible') && open()}
        onBlur={close}
        onClick={toggle}
      >
        <TargetAvatar
          chara={target.chara}
          lit={target.lit}
          card={target.lit ? teamCard : undefined}
          flag={target.isDuo ? t('tip.duoFlag') : undefined}
          sub={target.score > 0 ? `+${target.score}` : undefined}
          nativeTitle={false}
        />
      </button>
      {show && (
        // 內容已經在按鈕的 aria-label 裡，不讓讀屏重複唸
        <div ref={tipRef} class={tipClass} style={tipStyle} aria-hidden="true">
          <div class="tip-title">{title}</div>
          {teamCard && <CardStats card={teamCard} />}
          <div class="tip-skill">{skill}</div>
          <div class="tip-status">{status}</div>
          {wikiUrl(teamCard) && <div class="tip-wiki">{t('tip.wiki')}</div>}
        </div>
      )}
    </span>
  );
}
