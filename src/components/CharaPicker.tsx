import { useState } from 'preact/hooks';
import { CharaStrip } from './CharaStrip';
import { Collapse } from './Collapse';
import { TargetAvatar } from './TargetAvatar';

interface Props {
  title: string;
  charas: string[];
  value: string;
  onChange: (chara: string) => void;
  /** 提供「無」選項（DUO 對象、buddy 對象可以留空） */
  noneLabel?: string;
}

/** 以頭像選角色。選完不自動收合，頭像才不會移動；標題旁顯示目前的選擇，由使用者自己收起。 */
export function CharaPicker({ title, charas, value, onChange, noneLabel }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <Collapse
      open={open}
      onToggle={setOpen}
      title={title}
      summary={
        value ? (
          <span class="pick-sum"><TargetAvatar chara={value} size="xs" /></span>
        ) : noneLabel ? (
          <span class="pick-cap-inline">{noneLabel}</span>
        ) : undefined
      }
    >
      {noneLabel && (
        <button type="button" class={`chip none-chip${value === '' ? ' on' : ''}`} onClick={() => onChange('')}>
          {noneLabel}
        </button>
      )}
      <CharaStrip label={title} charas={charas} value={value} onPick={onChange} />
    </Collapse>
  );
}
