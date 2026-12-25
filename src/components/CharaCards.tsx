import type { ComponentChildren } from 'preact';
import { useMemo, useState } from 'preact/hooks';
import type { Catalog } from '../data';
import type { Card } from '../types';
import { CharaStrip } from './CharaStrip';
import { Expand } from './Expand';

interface Props {
  title: string;
  catalog: Catalog;
  chara: string;
  onChara: (chara: string) => void;
  /** 畫一張卡（通常是 CardTile）；服裝名由這裡加在下方 */
  renderCard: (card: Card) => ComponentChildren;
}

/**
 * 先選角色、再選卡：頭像列固定不動，只有下方同一個區塊換成該角色的卡片。
 * 再按一次同一個角色會收合。
 */
export function CharaCards({ title, catalog, chara, onChara, renderCard }: Props) {
  const charas = useMemo(() => [...new Set(catalog.cards.map((c) => c.chara))], [catalog]);
  const [open, setOpen] = useState(chara !== '');
  return (
    <div>
      <span class="field-label">{title}</span>
      <CharaStrip
        label={title}
        charas={charas}
        value={chara}
        expanded={open}
        onPick={(c) => {
          setOpen(c !== chara || !open);
          if (c !== chara) onChara(c);
        }}
      />
      <Expand open={open} contentKey={chara}>
        <div class="chara-cards" role="group" aria-label={chara}>
          <strong>{chara}</strong>
          <div class="pick-grid pick-cards">
            {catalog.cards.filter((c) => c.chara === chara).map((c) => (
              <div key={c.name} class="pick-card">
                {renderCard(c)}
                <span class="pick-cap">{c.costume}</span>
              </div>
            ))}
          </div>
        </div>
      </Expand>
    </div>
  );
}
