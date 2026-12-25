import { useId, useMemo, useRef, useState } from 'preact/hooks';
import { groupByDorm, type Catalog } from '../data';
import { clearFriendPool, friendPoolStore, importFriendPool, toggleFriendCard } from '../friendPool';
import { useT } from '../i18n';
import { useStore } from '../store';
import { CardOverview } from './CardOverview';
import { CardTile } from './CardTile';
import { Collapse } from './Collapse';
import { TargetAvatar } from './TargetAvatar';

/** 編輯朋友卡池：先選角色再勾卡，或匯入朋友的手牌檔。兩個計算頁共用同一份卡池。 */
export function FriendPool({ catalog }: { catalog: Catalog }) {
  const { t } = useT();
  const pool = useStore(friendPoolStore);
  const names = useMemo(() => new Set(pool), [pool]);
  const selected = useMemo(() => catalog.cards.filter((c) => names.has(c.name)), [catalog, names]);
  // 依寮排序但不分組：不加寮名標題，整排頭像才夠矮，手機上看得到下方展開的卡片
  const charas = useMemo(() => groupByDorm([...new Set(catalog.cards.map((c) => c.chara))]).flatMap((g) => g.charas), [catalog]);
  const id = useId();
  const [chara, setChara] = useState('');
  const [listOpen, setListOpen] = useState(false);
  const [msgs, setMsgs] = useState<{ kind: 'ok' | 'warn' | 'err'; text: string }[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  async function readFile(file: File | undefined) {
    if (!file) return;
    try {
      const r = importFriendPool(JSON.parse(await file.text()), new Set(catalog.byName.keys()));
      const out: typeof msgs = [{ kind: 'ok', text: t('friend.import.ok', { found: r.found, added: r.added }) }];
      if (r.multiSet) out.push({ kind: 'warn', text: t('hand.import.multiSet') });
      if (r.unknown > 0) out.push({ kind: 'warn', text: t('hand.import.unknown', { count: r.unknown }) });
      setMsgs(out);
    } catch (e) {
      setMsgs([{ kind: 'err', text: t('hand.import.fail', { reason: (e as Error).message }) }]);
    }
  }

  function onClear() {
    if (window.confirm(t('friend.clear.confirm'))) {
      clearFriendPool();
      setMsgs([]);
    }
  }

  return (
    <div class="friend-pool">
      <div class="friend-bar">
        <strong>{t('friend.count', { count: selected.length })}</strong>
        <span class="spacer" />
        <button type="button" class="btn btn-small" onClick={() => fileRef.current?.click()}>{t('friend.import')}</button>
        <button type="button" class="btn btn-small btn-danger" disabled={pool.length === 0} onClick={onClear}>{t('friend.clear')}</button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const input = e.target as HTMLInputElement;
            void readFile(input.files?.[0]);
            input.value = '';
          }}
        />
      </div>
      {msgs.map((m, i) => (
        <p key={i} class={`msg msg-${m.kind}`} role={m.kind === 'err' ? 'alert' : 'status'}>{m.text}</p>
      ))}
      <p class="note">{t('friend.hint')}</p>

      <div>
        <span class="field-label" id={`${id}-label`}>{t('friend.pick')}</span>
        {/* 頭像列永遠留在原位，只有下方同一個區塊換內容，切換角色時頭像不會移動 */}
        <div class="chara-strip" role="group" aria-labelledby={`${id}-label`}>
          {charas.map((c) => (
            <button
              key={c}
              type="button"
              class={`pick-btn${c === chara ? ' on' : ''}`}
              aria-expanded={c === chara}
              aria-controls={c === chara ? `${id}-cards` : undefined}
              onClick={() => setChara(c === chara ? '' : c)}
            >
              <TargetAvatar chara={c} size="xs" />
            </button>
          ))}
        </div>
      </div>
      {chara && (
        <div class="chara-cards" id={`${id}-cards`} role="group" aria-label={chara}>
          <strong>{chara}</strong>
          <div class="pick-grid pick-cards">
            {catalog.cards.filter((c) => c.chara === chara).map((c) => (
              <div key={c.name} class="pick-card">
                <CardTile card={c} size="md" lit={names.has(c.name)} onClick={() => toggleFriendCard(c.name)}>
                  {names.has(c.name) && <span class="own-mark" aria-hidden="true">✓</span>}
                </CardTile>
                <span class="pick-cap">{c.costume}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {selected.length > 0 && (
        <Collapse
          open={listOpen}
          onToggle={setListOpen}
          title={t('friend.list')}
          summary={<span class="pick-cap-inline">{t('friend.count', { count: selected.length })}</span>}
        >
          <p class="note">{t('friend.list.hint')}</p>
          <CardOverview cards={selected} isLit={() => true} onSelect={(c) => toggleFriendCard(c.name)} />
        </Collapse>
      )}
    </div>
  );
}
