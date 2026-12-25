import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { bindDuo } from '../duo';
import { cardLabel } from '../data';
import { duoOptions, freeCharas, freeOptions, MAX_ROUTE, place, sourceOf, type Option, type Tree } from '../duoTree';
import { useT } from '../i18n';
import type { Card, Weights } from '../types';
import { RouteCard } from './RouteCard';
import { TargetAvatar } from './TargetAvatar';

interface Props {
  tree: Tree;
  route: Card[];
  weights: Weights;
  onRoute: (route: Card[]) => void;
}

interface Line {
  d: string;
  on: boolean;
  missing: boolean;
}

const FALLBACK_SHOWN = 6;
/** 連線接在頭貼的高度：卡片上緣到頭貼中心 */
const LINE_Y = 40;

/** 橫向的路線：一欄一張卡，選好的欄位收起選項，再按一次卡片展開。 */
export function DuoRoute({ tree, route, weights, onRoute }: Props) {
  const { t } = useT();
  /** 已選好、但又展開選項的欄 */
  const [open, setOpen] = useState<ReadonlySet<number>>(new Set());
  /** 自由挑的欄目前篩選的角色 */
  const [charas, setCharas] = useState<Record<number, string>>({});
  /** 展開「再看幾張」的清單 */
  const [more, setMore] = useState<ReadonlySet<string>>(new Set());
  const scroller = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  /** 選卡或取消之後，要把焦點與捲動移到哪一欄 */
  const moved = useRef<{ lv: number; picked: boolean } | null>(null);
  const [lines, setLines] = useState<Line[]>([]);

  const trim = (keep: (lv: number) => boolean) => {
    setOpen((s) => new Set([...s].filter(keep)));
    setCharas((m) => Object.fromEntries(Object.entries(m).filter(([lv]) => keep(Number(lv)))));
  };
  const pick = (lv: number, card: Card) => {
    const next = place(route, lv, card);
    moved.current = { lv, picked: true };
    setOpen((s) => new Set([...s].filter((x) => x < lv)));
    if (next.length <= lv + 1) setCharas((m) => Object.fromEntries(Object.entries(m).filter(([x]) => Number(x) <= lv)));
    onRoute(next);
  };
  const remove = (lv: number) => {
    moved.current = { lv, picked: false };
    trim((x) => x < lv);
    onRoute(route.slice(0, lv));
  };
  const toggle = <T,>(set: ReadonlySet<T>, v: T) => new Set(set.has(v) ? [...set].filter((x) => x !== v) : [...set, v]);

  const measure = () => {
    const el = board.current;
    if (!el) return;
    const base = el.getBoundingClientRect();
    const cols = [...el.querySelectorAll('.tree-col')];
    const next: Line[] = [];
    cols.forEach((col, i) => {
      const from = col.querySelector('.tree-card.selected')?.getBoundingClientRect();
      const to = cols[i + 1];
      if (!from || !to || to.classList.contains('free')) return;
      const [x, y] = [from.right - base.left, from.top - base.top + LINE_Y];
      to.querySelectorAll('.tree-card').forEach((card) => {
        const r = card.getBoundingClientRect();
        const [x2, y2] = [r.left - base.left, r.top - base.top + LINE_Y];
        next.push({
          d: `M${x} ${y}C${x + 12} ${y} ${x2 - 12} ${y2} ${x2} ${y2}`,
          on: card.classList.contains('selected'),
          missing: card.classList.contains('missing'),
        });
      });
    });
    setLines((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
  };
  useLayoutEffect(measure);
  // 分頁隱藏時量到的都是 0；重新顯示、改變寬度或字型載入時高度會變，這裡再量一次
  useEffect(() => {
    if (!board.current) return;
    const ob = new ResizeObserver(measure);
    ob.observe(board.current);
    return () => ob.disconnect();
  }, []);

  useLayoutEffect(() => {
    const m = moved.current;
    const view = scroller.current;
    moved.current = null;
    if (!m || !view) return;
    const cols = view.querySelectorAll<HTMLElement>('.tree-col');
    cols[m.lv]?.querySelector<HTMLElement>(m.picked ? '.tree-card.selected' : 'button')?.focus({ preventScroll: true });
    const next = m.picked ? cols[m.lv + 1] : undefined;
    if (next) view.scrollLeft = Math.max(view.scrollLeft, next.offsetLeft + next.offsetWidth - view.clientWidth);
  }, [route]);

  const option = (lv: number) => (o: Option) => (
    <RouteCard
      key={o.card.name}
      {...o}
      team={place(route, lv, o.card)}
      index={lv}
      weights={weights}
      onClick={() => pick(lv, o.card)}
    />
  );
  const moreButton = (key: string, label: string) => (
    <button type="button" class="tree-more" aria-expanded={more.has(key)} onClick={() => setMore((s) => toggle(s, key))}>
      {label}
    </button>
  );
  const missingList = (lv: number, key: string, always: Option[], rest: Option[]) => {
    const shown = more.has(key) ? [...always, ...rest] : always;
    return (
      <>
        {shown.length > 0 && <p class="note">{t('tree.missing')}</p>}
        {shown.map(option(lv))}
        {rest.length > 0 && moreButton(key, more.has(key) ? t('tree.less') : t('tree.more', { n: rest.length }))}
      </>
    );
  };

  function fromDuo(lv: number, chara: string): ComponentChildren {
    const { main, must, rest } = duoOptions(tree, route, lv);
    return (
      <>
        {main.length === 0 && <p class="note">{t(route[lv] ? 'tree.noOther' : 'tree.noOwned', { chara })}</p>}
        {main.map(option(lv))}
        {missingList(lv, `${lv}:${route[lv - 1]?.name}`, must, rest)}
      </>
    );
  }

  function fromAnyone(lv: number): ComponentChildren {
    const list = freeCharas(tree, route, lv);
    // 篩選的角色可能因為關閉重複角色而不能選了
    const chara = list.some((x) => x.chara === charas[lv]) ? (charas[lv] as string) : '';
    const o = freeOptions(tree, route, lv, chara);
    const key = `${lv}:free:${chara}`;
    const fallback = more.has(`${key}:own`) ? o.fallback : o.fallback.slice(0, FALLBACK_SHOWN);
    const hidden = o.fallback.length - fallback.length;
    // 指定了角色而手上沒有時，直接列出沒有的卡
    const showMissing = chara !== '' && o.main.length === 0;
    const empty = o.main.length === 0 && o.fallback.length === 0;
    return (
      <>
        <div class="tree-charas" role="group" aria-label={t('tree.free')}>
          <button type="button" class="tree-linked" aria-pressed={chara === ''} onClick={() => setCharas((m) => ({ ...m, [lv]: '' }))}>
            {t('tree.linked', { n: o.linked })}
          </button>
          {list.map((x) => {
            const label = [x.chara, !x.owned && t('tree.notOwned'), x.lights > 0 && t('tree.lights', { n: x.lights })].filter(Boolean).join('、');
            return (
              <button
                key={x.chara}
                type="button"
                class={`tree-chara${x.owned ? '' : ' missing'}`}
                title={label}
                aria-label={label}
                aria-pressed={chara === x.chara}
                onClick={() => setCharas((m) => ({ ...m, [lv]: x.chara }))}
              >
                <TargetAvatar chara={x.chara} size="xs" lit={x.owned} nativeTitle={false} />
                {x.lights > 0 && <sup>{x.lights}</sup>}
              </button>
            );
          })}
        </div>
        {!showMissing && (
          <p class="note">
            {chara ? t('tree.free.of', { chara }) : t(o.linked > 0 || o.fallback.length === 0 ? 'tree.free.linked' : 'tree.free.fallback')}
          </p>
        )}
        {empty && <p class="note">{chara ? t('tree.noOwned', { chara }) : t('tree.free.none')}</p>}
        {o.main.map(option(lv))}
        {fallback.map(option(lv))}
        {hidden > 0 && moreButton(`${key}:own`, t('tree.moreOwned', { n: hidden }))}
        {missingList(lv, key, showMissing ? o.rest : [], showMissing ? [] : o.rest)}
      </>
    );
  }

  const { to } = bindDuo(route, tree.mutual);
  const cols = Array.from({ length: Math.min(route.length + 1, MAX_ROUTE) }, (_, lv) => {
    const card = route[lv];
    const source = lv === 0 ? null : sourceOf(tree, route, lv);
    const partner = route[to[lv] ?? -1];
    const showOptions = lv > 0 && (!card || open.has(lv));
    return (
      <div key={lv} class={`tree-col${source?.kind === 'free' ? ' free' : ''}`}>
        <div class="tree-col-head">
          <span>{t('tree.nth', { n: lv + 1 })}</span>
          <strong>{card ? card.chara : source?.kind === 'duo' ? source.chara : t('tree.free')}</strong>
          {card && lv > 0 && (
            <button type="button" class="x-btn" aria-label={t('tree.cancel', { card: cardLabel(card) })} onClick={() => remove(lv)} />
          )}
        </div>
        {card && (
          <RouteCard
            card={card}
            owned={tree.has(card)}
            lit={!!partner}
            mutual={partner?.duo === card.chara}
            team={route}
            index={lv}
            weights={weights}
            selected
            expanded={lv > 0 ? open.has(lv) : undefined}
            onClick={lv > 0 ? () => setOpen((s) => toggle(s, lv)) : undefined}
          />
        )}
        {showOptions && (source?.kind === 'duo' ? fromDuo(lv, source.chara) : fromAnyone(lv))}
      </div>
    );
  });

  return (
    <div class="tree-scroll" ref={scroller}>
      <div class="tree-board" ref={board}>
        <svg class="tree-lines" aria-hidden="true">
          {lines.map((l, i) => <path key={i} d={l.d} class={`${l.on ? 'on' : ''}${l.missing ? ' missing' : ''}`} />)}
        </svg>
        {cols}
      </div>
    </div>
  );
}
