import type { ComponentChildren } from 'preact';
import { cardLabel } from '../data';
import { cardLinks, targetsOf } from '../explain';
import { useT } from '../i18n';
import { DEFAULT_WEIGHTS, type Card, type Weights } from '../types';
import { wikiUrl } from '../wiki';
import { CardIcon } from './CardIcon';
import { CardStats } from './CardStats';
import { TargetAvatar } from './TargetAvatar';
import { useTip } from './useTip';

interface Props {
  card: Card;
  /** 亮起（持有）或變暗 */
  lit?: boolean;
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  highlight?: boolean;
  /** 滑過時顯示 DUO / buddy 對象的小頭像。預設開啟。 */
  tooltip?: boolean;
  /**
   * 這張卡所在的隊伍。傳入時，tooltip 裡「在隊上的對象」亮起、不在的變暗，
   * 並用隊上同角色的那張卡當頭像。不傳就只顯示對象是誰（全部亮起）。
   */
  team?: Card[];
  /** 這張卡是 team 的第幾張（同一張卡可能同時是手牌與 support） */
  teamIndex?: number;
  /** 計算 buddy 分數用的權重（決定哪些槽算成立）。預設為預設權重 */
  weights?: Weights;
  children?: ComponentChildren;
}

/**
 * 卡面頭像：只有圖，名稱與 DUO / buddy 對象放在滑過／聚焦時的 tooltip。
 * 手牌總覽、隊伍結果、之後的新卡頁都用這一個元件。
 */
export function CardTile({ card, lit = true, size = 'md', onClick, highlight, tooltip = true, team, teamIndex, weights = DEFAULT_WEIGHTS, children }: Props) {
  const { t } = useT();
  const { show, open, close, toggle, hostRef, hoverProps, tipRef, tipClass, tipStyle } = useTip(tooltip);

  const teamCardOf = (chara: string) => team?.find((c) => c.chara === chara);

  let tipNode = null;
  if (show) {
    const targets = targetsOf(cardLinks(card, team ?? null, weights, teamIndex));
    tipNode = (
      <div ref={tipRef} role="tooltip" class={tipClass} style={tipStyle}>
        <div class="tip-title">{cardLabel(card)}</div>
        <CardStats card={card} />
        <div class="tip-group">
          <div class="tip-avatars">
            {targets.length === 0 && <span class="tip-none">{t('tip.none')}</span>}
            {targets.map((x, i) => (
              <TargetAvatar
                key={i}
                size="xs"
                chara={x.chara}
                lit={x.lit}
                card={x.lit ? teamCardOf(x.chara) : undefined}
                flag={x.isDuo ? t('tip.duoFlag') : undefined}
                flagLit={x.duoLit}
              />
            ))}
          </div>
        </div>
        {wikiUrl(card) && <div class="tip-wiki">{t('tip.wiki')}</div>}
      </div>
    );
  }

  return (
    <span
      class={`tile-host host-${size}${show ? ' open' : ''}`}
      ref={hostRef}
      {...hoverProps}
      onFocusIn={(e) => (e.target as HTMLElement).matches(':focus-visible') && open()}
      onFocusOut={close}
      // 可點選的卡，點擊已經用來選取，不再疊上提示框
      onClick={onClick ? undefined : toggle}
    >
      <CardIcon card={card} lit={lit} size={size} onClick={onClick} highlight={highlight}>
        {children}
      </CardIcon>
      {tipNode}
    </span>
  );
}
