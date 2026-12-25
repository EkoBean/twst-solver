import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { ELEMENTS, type Catalog } from '../data';
import { clearHand, downloadJson, exportHand, handStore, importHand, ownedNames, toggleOwned } from '../handFile';
import { useT } from '../i18n';
import { matchesQuery } from '../search';
import { patchSettings, settingsStore } from '../settings';
import { useStore } from '../store';
import { hasElement } from '../solver';
import { CardOverview } from './CardOverview';

const HAND_SITE = 'https://sz7m8ci7.github.io/twst/hand-collection';

interface Msg {
  kind: 'ok' | 'warn' | 'err';
  text: string;
}

export function HandTab({ catalog }: { catalog: Catalog }) {
  const { t } = useT();
  const doc = useStore(handStore);
  const s = useStore(settingsStore);
  const [msg, setMsg] = useState<Msg[]>([]);
  const [dragging, setDragging] = useState(false);
  // 搜尋字不存檔：下次造訪時不該停在篩選過的清單
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  const owned = useMemo(() => ownedNames(doc), [doc]);
  const ownedKnown = useMemo(() => catalog.cards.filter((c) => owned.has(c.name)).length, [catalog, owned]);

  const visible = useMemo(
    () =>
      catalog.cards.filter(
        (c) =>
          (!s.onlyOwned || owned.has(c.name)) &&
          (s.handElement === null || hasElement(c, s.handElement)) &&
          matchesQuery(c, query),
      ),
    [catalog, owned, s.onlyOwned, s.handElement, query],
  );

  async function readFile(file: File | undefined | null) {
    if (!file) return;
    try {
      const json: unknown = JSON.parse(await file.text());
      const r = importHand(json, new Set(catalog.byName.keys()));
      const out: Msg[] = [{ kind: 'ok', text: t('hand.import.ok', { count: r.ownedCount }) }];
      if (r.multiSet) out.push({ kind: 'warn', text: t('hand.import.multiSet') });
      if (r.unknown.length > 0) out.push({ kind: 'warn', text: t('hand.import.unknown', { count: r.unknown.length }) });
      setMsg(out);
    } catch (e) {
      setMsg([{ kind: 'err', text: t('hand.import.fail', { reason: (e as Error).message }) }]);
    }
  }

  function onReset() {
    if (window.confirm(t('hand.reset.confirm'))) {
      clearHand();
      setMsg([]);
    }
  }

  // Preact 會把 onCompositionEnd 註冊成大小寫不符的 "CompositionEnd"，事件永遠不會觸發，所以自己掛
  useEffect(() => {
    const input = searchRef.current;
    if (!input) return;
    const commit = () => setQuery(input.value);
    input.addEventListener('compositionend', commit);
    return () => input.removeEventListener('compositionend', commit);
  }, []);

  function clearSearch() {
    if (searchRef.current) {
      searchRef.current.value = '';
      searchRef.current.focus();
    }
    setQuery('');
  }

  const hasHand = owned.size > 0;
  const searching = query.trim() !== '';

  return (
    <div class="stack">
      <section class="card guide">
        <h2>{t('hand.guide.title')}</h2>
        <ol class="steps">
          <li>{t('hand.guide.step1')}</li>
          <li>{t('hand.guide.step2')}</li>
          <li>{t('hand.guide.step3')}</li>
        </ol>
        <a class="btn btn-ghost" href={HAND_SITE} target="_blank" rel="noopener noreferrer">
          {t('hand.guide.link')}
        </a>
        <p class="note">{t('hand.guide.alt')}</p>
        <p class="note">{t('hand.guide.note')}</p>
      </section>

      <section class="card">
        <label
          class={`drop${dragging ? ' drag' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void readFile(e.dataTransfer?.files[0]);
          }}
        >
          <span class="drop-icon" aria-hidden="true">⇪</span>
          <span>{t('hand.import.drop')}</span>
          <input
            type="file"
            accept="application/json,.json"
            class="visually-hidden"
            onChange={(e) => {
              void readFile((e.target as HTMLInputElement).files?.[0]);
              (e.target as HTMLInputElement).value = '';
            }}
          />
        </label>
        {msg.map((m, i) => (
          <p key={i} class={`msg msg-${m.kind}`} role={m.kind === 'err' ? 'alert' : 'status'}>
            {m.text}
          </p>
        ))}
      </section>

      <section class="card">
        <div class="toolbar">
          <div class="stat">
            <strong>{t('hand.stats', { owned: ownedKnown, total: catalog.cards.length })}</strong>
          </div>
          <label class="check">
            <input
              type="checkbox"
              checked={s.onlyOwned}
              onChange={(e) => patchSettings({ onlyOwned: (e.target as HTMLInputElement).checked })}
            />
            <span>{t('hand.filter.onlyOwned')}</span>
          </label>
          <div class="spacer" />
          <button class="btn" disabled={!hasHand} onClick={() => downloadJson(exportHand(doc), `twst-hand-${new Date().toISOString().slice(0, 10)}.json`)}>
            {t('hand.export')}
          </button>
          <button class="btn btn-danger" disabled={!hasHand} onClick={onReset}>
            {t('hand.reset')}
          </button>
        </div>

        <div class="filters">
          <div class="search" role="search">
            {/* 不受控輸入框：輸入法組字期間重繪會打斷組字，所以只在組字結束後才更新查詢 */}
            <input
              ref={searchRef}
              type="text"
              class="search-input"
              aria-label={t('hand.search')}
              placeholder={`${t('hand.search')}（${t('hand.search.hint')}）`}
              autocomplete="off"
              onInput={(e) => {
                if (!(e as InputEvent).isComposing) setQuery((e.target as HTMLInputElement).value);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && !e.isComposing) clearSearch();
              }}
            />
            {searching && (
              <button type="button" class="search-clear" aria-label={t('hand.search.clear')} onClick={clearSearch}>
                <span aria-hidden="true">×</span>
              </button>
            )}
          </div>
          <div class="chips" role="group" aria-label={t('hand.filter.element')}>
            <button class={`chip${s.handElement === null ? ' on' : ''}`} onClick={() => patchSettings({ handElement: null })}>
              {t('hand.filter.all')}
            </button>
            {ELEMENTS.map((el) => (
              <button
                key={el}
                class={`chip el-chip-${el}${s.handElement === el ? ' on' : ''}`}
                onClick={() => patchSettings({ handElement: el })}
              >
                {el}
              </button>
            ))}
          </div>
        </div>

        <p class="note" role="status">{searching ? t('hand.search.count', { count: visible.length }) : ''}</p>
        <p class="note">{s.onlyOwned ? t('hand.hint.readonly') : t('hand.hint.edit')}</p>

        {visible.length === 0 ? (
          <div class="empty-state">
            <p>{t(s.onlyOwned && !hasHand ? 'hand.empty' : 'hand.noMatch')}</p>
            {s.onlyOwned && (
              <button class="btn" onClick={() => patchSettings({ onlyOwned: false })}>{t('hand.showAll')}</button>
            )}
            {searching && (
              <button class="btn" onClick={clearSearch}>{t('hand.search.clear')}</button>
            )}
          </div>
        ) : (
          <CardOverview
            cards={visible}
            isLit={(c) => owned.has(c.name)}
            onSelect={s.onlyOwned ? undefined : toggleOwned}
          />
        )}
        <p class="note">{t('hand.exportNote')}</p>
      </section>
    </div>
  );
}
