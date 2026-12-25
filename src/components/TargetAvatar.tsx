import { repCard } from '../data';
import type { Card } from '../types';
import { CardIcon, type IconSize } from './CardIcon';

interface Props {
  /** DUO / buddy 對象的角色名 */
  chara: string;
  /** 亮起 = 這個對象成立（在隊上）；變暗 = 不成立 */
  lit?: boolean;
  /** 已知的卡（例如隊上同角色的那張）。沒給就用該角色的代表卡 */
  card?: Card;
  size?: Exclude<IconSize, 'md' | 'lg'>;
  /** 外層已經有自己的提示框時設為 false，避免瀏覽器的 title 提示疊在上面 */
  nativeTitle?: boolean;
  /** 右上角的小旗幟文字（DUO 對象才會有） */
  flag?: string;
  /** 旗幟是否亮起。DUO 名額已滿時，頭像可以因為 buddy 亮著而旗幟是暗的。預設跟著 lit */
  flagLit?: boolean;
}

/** 「對象」的小頭像：上面頭像，下面角色名（caption）。tooltip 與隊伍明細共用。 */
export function TargetAvatar({ chara, lit = true, card, size = 'sm', nativeTitle = true, flag, flagLit = lit }: Props) {
  const c = card ?? repCard(chara);
  return (
    <span class={`target target-${size}${lit ? '' : ' off'}`} title={nativeTitle ? chara : undefined}>
      <span class={`tile-host host-${size}`}>
        {c ? (
          <CardIcon card={c} lit={lit} size={size} hideElements wiki={!!card} />
        ) : (
          // 資料庫裡沒有這個角色的任何卡
          <span class={`tile tile-${size} ${lit ? 'lit' : 'dim'}`}>
            <span class="noimg" aria-hidden="true">{chara.slice(0, 2)}</span>
          </span>
        )}
        {flag && <span class={`target-flag${flagLit ? '' : ' off'}`}>{flag}</span>}
      </span>
      <span class="target-name">{chara}</span>
    </span>
  );
}
