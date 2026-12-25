import { useMemo, useRef, useState } from 'preact/hooks';
import { cardLabel, type Catalog } from '../data';
import { cutDuplicates, groupSsr, hypothetical, MAX_ROUTE, recommend, summary, type Tree } from '../duoTree';
import { handStore, ownedNames } from '../handFile';
import { useT } from '../i18n';
import { settingsStore } from '../settings';
import { shortSkill } from '../skills';
import { useStore } from '../store';
import type { Card } from '../types';
import { CardIcon } from './CardIcon';
import { CardTile } from './CardTile';
import { CharaCards } from './CharaCards';
import { DuoRoute } from './DuoRoute';
import { weightsOf } from './SolverControls';

const RECS_SHOWN = 9;

/**
 * DUO 樹狀圖：從一張中心卡沿著 DUO 對象往下接，用來找隊伍的配法，以及還缺哪張卡。
 * 路線與假設清單只留在記憶體，不影響手牌。
 */
export function DuoTreeTab({ catalog, goHand }: { catalog: Catalog; goHand: () => void }) {
  const { t } = useT();
  const doc = useStore(handStore);
  const weights = weightsOf(useStore(settingsStore));
  const owned = useMemo(() => ownedNames(doc), [doc]);
  const [route, setRoute] = useState<Card[]>([]);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [allowDup, setAllowDup] = useState(false);
  const [rootOpen, setRootOpen] = useState(true);
  const [rootChara, setRootChara] = useState('');
  const [whatOpen, setWhatOpen] = useState(false);
  const [whatChara, setWhatChara] = useState('');

  // 按下的按鈕會跟著消失時，把焦點交給留在畫面上的按鈕，鍵盤操作才不會斷掉
  const rootButton = useRef<HTMLButtonElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const focusLater = (ref: { current: HTMLButtonElement | null }) =>
    requestAnimationFrame(() => ref.current?.focus({ preventScroll: true }));

  const byChara = useMemo(() => groupSsr(catalog.cards), [catalog]);
  const ssr = useMemo(() => ({ ...catalog, cards: [...byChara.values()].flat() }), [catalog, byChara]);
  const lacking = useMemo(() => ({ ...ssr, cards: ssr.cards.filter((c) => !owned.has(c.name)) }), [ssr, owned]);
  const what = useMemo(() => hypothetical(picked, owned), [picked, owned]);
  const tree = useMemo<Tree>(
    () => ({ byChara, has: (c) => owned.has(c.name) || what.has(c.name), allowDup, mutual: weights.mutualDuo }),
    [byChara, owned, what, allowDup, weights.mutualDuo],
  );
  const root = route[0];
  const recs = useMemo(() => (root ? recommend(tree, root).slice(0, RECS_SHOWN) : []), [tree, root]);

  if (owned.size === 0) {
    return (
      <section class="card empty-state">
        <p>{t('solver.noHand')}</p>
        <button class="btn btn-primary" onClick={goHand}>{t('solver.goHand')}</button>
      </section>
    );
  }

  const flip = (name: string) => {
    const next = new Set(what);
    if (!next.delete(name)) next.add(name);
    setPicked(next);
  };
  const whatCards = [...what].flatMap((n) => catalog.byName.get(n) ?? []);
  const sum = summary(route, tree.mutual);

  return (
    <div class="stack tree">
      <section class="card">
        <div class="tree-head">
          {root ? (
            <div class="tree-root">
              <span class="tile-host host-lg"><CardIcon card={root} lit={tree.has(root)} hideElements /></span>
              <h2>{cardLabel(root)}</h2>
            </div>
          ) : (
            <h2>{t('tree.root')}</h2>
          )}
          {root && (
            <button ref={rootButton} class="btn" aria-expanded={rootOpen} onClick={() => setRootOpen(!rootOpen)}>
              {t(rootOpen ? 'tree.fold' : 'tree.root.change')}
            </button>
          )}
        </div>
        {(rootOpen || !root) && (
          <CharaCards
            title={t('tree.root.pick')}
            catalog={ssr}
            chara={rootChara}
            onChara={setRootChara}
            renderCard={(c) => (
              <CardTile
                card={c}
                lit={tree.has(c)}
                highlight={c === root}
                onClick={() => {
                  setRoute([c]);
                  setRootOpen(false);
                  focusLater(rootButton);
                }}
              />
            )}
          />
        )}
      </section>

      <section class="card">
        <div class="tree-head">
          <h2>{t('tree.what')}{whatCards.length > 0 && <span class="tree-count">{whatCards.length}</span>}</h2>
          {whatCards.length > 0 && <button class="btn" onClick={() => { setPicked(new Set()); focusLater(addButton); }}>{t('tree.what.clear')}</button>}
          <button ref={addButton} class="btn" aria-expanded={whatOpen} onClick={() => setWhatOpen(!whatOpen)}>
            {t(whatOpen ? 'tree.fold' : 'tree.what.add')}
          </button>
        </div>
        {whatCards.length > 0 && (
          <ul class="tree-what">
            {whatCards.map((c) => (
              <li key={c.name}>
                <span class="tile-host host-xs"><CardIcon card={c} hideElements /></span>
                <span><strong>{c.chara}</strong>{c.costume}</span>
                <button type="button" class="x-btn" aria-label={t('tree.what.remove', { card: cardLabel(c) })} onClick={() => { flip(c.name); focusLater(addButton); }} />
              </li>
            ))}
          </ul>
        )}
        {whatOpen && (
          <CharaCards
            title={t('tree.what.pick')}
            catalog={lacking}
            chara={whatChara}
            onChara={setWhatChara}
            renderCard={(c) => <CardTile card={c} lit={what.has(c.name)} highlight={what.has(c.name)} onClick={() => flip(c.name)} />}
          />
        )}
      </section>

      {root && (
        <>
          <section class="card">
            <div class="tree-head">
              <h2>{t('tree.route')}</h2>
              <label class="switch">
                <input
                  type="checkbox"
                  role="switch"
                  checked={allowDup}
                  onChange={(e) => {
                    const on = e.currentTarget.checked;
                    setAllowDup(on);
                    if (!on) setRoute(cutDuplicates(route));
                  }}
                />
                {t('tree.dup')}
              </label>
            </div>
            <div class="tree-sum" aria-live="polite">
              <span class="pill pill-duo">DUO <b>{sum.duo}</b>/{route.length}</span>
              <span class="pill pill-buddy">buddy <b>{sum.buddy}</b>/{sum.slots}</span>
              {sum.effects.map(([part, n]) => (
                <span key={part} class="pill" title={part}>{shortSkill(part)}{n > 1 && ` ×${n}`}</span>
              ))}
            </div>
            <p class="note">{t('tree.lit')}</p>
            {/* 換中心卡就重新開始，展開與篩選的狀態也一起清掉 */}
            <DuoRoute key={root.name} tree={tree} route={route} weights={weights} onRoute={setRoute} />
          </section>

          <section class="card">
            <h2>{t('tree.recs')}</h2>
            <p class="note">{t('tree.recs.note', { max: MAX_ROUTE })}</p>
            {recs.length === 0 && <p class="note">{t('tree.recs.none')}</p>}
            <div class="tree-recs">
              {recs.map((r) => (
                <div key={r.card.name} class="tree-rec">
                  <CardTile card={r.card} size="sm" />
                  <div>
                    <strong>{r.card.chara}</strong>
                    <span>{r.card.costume}</span>
                    <span class="note">{t('tree.recs.item', { size: r.size, n: r.routes })}</span>
                  </div>
                  <button class="btn btn-small" onClick={() => flip(r.card.name)}>{t('tree.what')}</button>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
