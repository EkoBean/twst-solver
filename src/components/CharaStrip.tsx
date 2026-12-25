import { groupByDorm } from '../data';
import { TargetAvatar } from './TargetAvatar';

interface Props {
  charas: string[];
  value: string;
  onPick: (chara: string) => void;
  label: string;
  /** 有給代表「按下會展開該角色的內容」：值是目前是否展開 */
  expanded?: boolean;
}

/**
 * 一整排角色頭像，選了之後留在原位。
 * 依寮的順序排列但不加寮名標題：排得夠矮，手機上才看得到下方展開的內容。
 */
export function CharaStrip({ charas, value, onPick, label, expanded }: Props) {
  return (
    <div class="chara-strip" role="group" aria-label={label}>
      {groupByDorm(charas).flatMap((g) => g.charas).map((c) => {
        const on = c === value;
        return (
          <button
            key={c}
            type="button"
            class={`pick-btn${on ? ' on' : ''}`}
            {...(expanded === undefined ? { 'aria-pressed': on } : { 'aria-expanded': on && expanded })}
            onClick={() => onPick(c)}
          >
            <TargetAvatar chara={c} size="xs" />
          </button>
        );
      })}
    </div>
  );
}
