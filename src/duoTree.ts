import { bindDuo } from './duo';
import { skillParts } from './skills';
import type { Card } from './types';

/** 路線最多幾張 */
export const MAX_ROUTE = 5;

/** 選卡時的背景條件。has 把「假設抽到」的卡也算成持有。 */
export interface Tree {
  /** 只含 SSR；SR 與 R 沒有 DUO */
  byChara: Map<string, Card[]>;
  has: (card: Card) => boolean;
  allowDup: boolean;
  /** 相互 DUO 的加分，和求解器用同一個值，兩邊的 DUO 數才會一致 */
  mutual: number;
}

/** DUO 不會亮的原因：full = 對象在隊上但已滿、none = 手上沒有對象、last = 已經是最後一張 */
export interface Warn {
  kind: 'full' | 'none' | 'last';
  chara: string;
}

export interface Option {
  card: Card;
  owned: boolean;
  /** 放進去後這張的 DUO 會亮，而且不會讓路線上原本亮著的熄掉 */
  lit: boolean;
  /** 綁到的那張，DUO 對象也是這張的角色 */
  mutual: boolean;
  /** 和隊上有 DUO：自己會亮，或讓隊上某張亮起來 */
  linked: boolean;
  /** 整隊因此多亮幾個 buddy，包含隊友的 */
  gain: number;
  warn: Warn | null;
}

export type Source = { kind: 'duo'; chara: string } | { kind: 'free' };

export function groupSsr(cards: Card[]): Map<string, Card[]> {
  const out = new Map<string, Card[]>();
  for (const c of cards) {
    if (c.rare !== 'SSR') continue;
    const list = out.get(c.chara);
    if (list) list.push(c);
    else out.set(c.chara, [c]);
  }
  return out;
}

/** 假設清單裡還沒真的持有的卡。之後加入手牌的就不再算假設。 */
export function hypothetical(picked: ReadonlySet<string>, owned: ReadonlySet<string>): Set<string> {
  return new Set([...picked].filter((n) => !owned.has(n)));
}

/** 把 card 放到第 lv 格。角色與 DUO 對象都沒變時右邊接得上，可以保留；否則清掉右邊。 */
export function place(route: Card[], lv: number, card: Card): Card[] {
  const old = route[lv];
  const keep = old && old.chara === card.chara && old.duo === card.duo;
  return [...route.slice(0, lv), card, ...(keep ? route.slice(lv + 1).filter((c) => c !== card) : [])];
}

/** 從第一張重複的角色起清掉。 */
export function cutDuplicates(route: Card[]): Card[] {
  const at = route.findIndex((c, i) => route.slice(0, i).some((x) => x.chara === c.chara));
  return at < 0 ? route : route.slice(0, at);
}

const buddies = (c: Card): [string, string][] => [
  [c.buddy1c, c.buddy1s_totsu],
  [c.buddy2c, c.buddy2s_totsu],
  [c.buddy3c, c.buddy3s_totsu],
];

/** 隊上成立的 buddy 技能原文。和 explain.ts 一樣，對象在隊上且有技能才算。 */
function litSkills(team: Card[]): string[] {
  const chars = new Set(team.map((c) => c.chara));
  return team.flatMap((c) => buddies(c).filter(([chara, skill]) => skill && chars.has(chara)).map(([, skill]) => skill));
}

export function evaluate(tree: Tree, route: Card[], lv: number, card: Card): Option {
  const team = place(route, lv, card);
  const others = team.filter((_, i) => i !== lv);
  const before = bindDuo(others, tree.mutual).to;
  before.splice(lv, 0, -1); // 讓位置和 team 對齊
  const { to } = bindDuo(team, tree.mutual);
  const own = to[lv] ?? -1;
  const keepsOthers = before.every((j, i) => j < 0 || (to[i] ?? -1) >= 0);
  const lit = own >= 0 && keepsOthers;
  const owned = tree.has(card);

  let warn: Warn | null = null;
  if (!lit && card.duo) {
    const partners = tree.byChara.get(card.duo) ?? [];
    if (others.some((c) => c.chara === card.duo)) warn = { kind: 'full', chara: card.duo };
    else if (!partners.some(tree.has)) warn = { kind: 'none', chara: card.duo };
    else if (lv === MAX_ROUTE - 1) warn = { kind: 'last', chara: card.duo };
  }

  return {
    card,
    owned,
    lit,
    mutual: lit && team[own]?.duo === card.chara,
    linked: lit || (keepsOthers && to.some((j, i) => j === lv && (before[i] ?? -1) < 0)),
    gain: litSkills(team).length - litSkills(others).length,
    warn,
  };
}

/** 第 lv 格要從哪裡挑，只看它左邊的卡。 */
export function sourceOf(tree: Tree, route: Card[], lv: number): Source {
  const left = route.slice(0, lv);
  const prev = left[lv - 1];
  if (!prev?.duo || (bindDuo(left, tree.mutual).to[lv - 1] ?? -1) >= 0) return { kind: 'free' };
  // 對象在隊上但已滿，又不能放重複角色，就沒有卡可以補
  if (!tree.allowDup && left.some((c) => c.chara === prev.duo)) return { kind: 'free' };
  return { kind: 'duo', chara: prev.duo };
}

const fresh = (tree: Tree, left: Card[], c: Card) =>
  tree.allowDup ? !left.includes(c) : !left.some((x) => x.chara === c.chara);

/** 可以放進第 lv 格的卡；目前選著的那張不列。 */
const candidates = (tree: Tree, route: Card[], lv: number, cards: Card[]) =>
  cards.filter((c) => c !== route[lv] && fresh(tree, route.slice(0, lv), c)).map((c) => evaluate(tree, route, lv, c));

/** 相互 DUO → 持有 → （litFirst）DUO 會亮 → 整隊多亮的 buddy 數 → DUO 會亮。同分維持卡片原本的順序。 */
function rank(list: Option[], litFirst = false): Option[] {
  const d = (a: boolean, b: boolean) => Number(b) - Number(a);
  return [...list].sort(
    (a, b) =>
      d(a.mutual, b.mutual) || d(a.owned, b.owned) || (litFirst ? d(a.lit, b.lit) : 0) || b.gain - a.gain || d(a.lit, b.lit),
  );
}

/** 相互 DUO 的卡不論有沒有都放主清單 */
const isMain = (o: Option) => o.owned || o.mutual;

/** 從上一張的 DUO 對象挑。must = 沒有的卡裡 DUO 會亮的，值得直接顯示。 */
export function duoOptions(tree: Tree, route: Card[], lv: number): { main: Option[]; must: Option[]; rest: Option[] } {
  const all = candidates(tree, route, lv, tree.byChara.get(route[lv - 1]?.duo ?? '') ?? []);
  const missing = rank(all.filter((o) => !isMain(o)));
  return { main: rank(all.filter(isMain)), must: missing.filter((o) => o.lit), rest: missing.filter((o) => !o.lit) };
}

/**
 * 自由挑。chara 空字串 = 列出和隊上有 DUO 的卡；有值 = 只列該角色。
 * linked = 手上有幾張能和隊上 DUO；一張都沒有時，fallback 是會點亮 buddy 的手牌。
 */
export function freeOptions(
  tree: Tree,
  route: Card[],
  lv: number,
  chara: string,
): { linked: number; main: Option[]; fallback: Option[]; rest: Option[] } {
  const all = candidates(tree, route, lv, [...tree.byChara.values()].flat());
  const linked = all.filter((o) => o.owned && o.linked).length;
  const shown = all.filter((o) => (chara ? o.card.chara === chara : o.linked));
  return {
    linked,
    main: rank(shown.filter(isMain), true),
    fallback: chara || linked > 0 ? [] : rank(all.filter((o) => o.owned && o.gain > 0)),
    rest: rank(shown.filter((o) => !isMain(o))),
  };
}

/** 自由挑時的角色頭像：能點亮隊上越多 buddy 的越前面。 */
export function freeCharas(tree: Tree, route: Card[], lv: number): { chara: string; lights: number; owned: boolean }[] {
  const left = route.slice(0, lv);
  const inTeam = new Set(left.map((c) => c.chara));
  const wanted = left.flatMap((c) => buddies(c).filter(([, skill]) => skill).map(([chara]) => chara));
  return [...tree.byChara]
    .filter(([chara]) => tree.allowDup || !inTeam.has(chara))
    .map(([chara, cards]) => ({
      chara,
      lights: inTeam.has(chara) ? 0 : wanted.filter((w) => w === chara).length,
      owned: cards.some(tree.has),
    }))
    .sort((a, b) => b.lights - a.lights);
}

/** 路線上方的統計。effects 依出現次數排序，保留技能原文。 */
export function summary(route: Card[], mutual: number): { duo: number; buddy: number; slots: number; effects: [string, number][] } {
  const lit = litSkills(route);
  const count = new Map<string, number>();
  for (const part of lit.flatMap(skillParts)) count.set(part, (count.get(part) ?? 0) + 1);
  return {
    duo: bindDuo(route, mutual).duo,
    buddy: lit.length,
    slots: route.reduce((n, c) => n + buddies(c).filter(([chara]) => chara).length, 0),
    effects: [...count].sort((a, b) => b[1] - a[1]),
  };
}

/**
 * 還沒有的卡裡，補這一張就能從中心卡接出一條 DUO 全亮的路線的有哪些。
 * size = 最短的那條幾張，routes = 共幾條；短的在前，同樣長度時條數多的在前。
 */
export function recommend(tree: Tree, root: Card): { card: Card; size: number; routes: number }[] {
  const found = new Map<Card, { size: number; routes: number }>();
  const walk = (route: Card[], missing: Card | null) => {
    const last = route[route.length - 1] as Card;
    const { to, duo } = bindDuo(route, tree.mutual);
    if ((to[route.length - 1] ?? -1) >= 0) {
      if (missing && duo === route.length) {
        const r = found.get(missing);
        found.set(missing, { size: Math.min(r?.size ?? MAX_ROUTE, route.length), routes: (r?.routes ?? 0) + 1 });
      }
      return;
    }
    if (route.length >= MAX_ROUTE) return;
    for (const c of tree.byChara.get(last.duo) ?? []) {
      if (!fresh(tree, route, c)) continue;
      if (tree.has(c)) walk([...route, c], missing);
      else if (!missing) walk([...route, c], c);
    }
  };
  walk([root], null);
  return [...found].map(([card, r]) => ({ card, ...r })).sort((a, b) => a.size - b.size || b.routes - a.routes);
}
