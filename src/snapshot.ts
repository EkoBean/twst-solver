import type { Settings } from './settings';
import type { Card } from './types';

/** 會影響計算結果的條件，以畫面上看得到的分類為單位。 */
export type Condition = 'card' | 'hand' | 'mode' | 'support' | 'element' | 'cardType' | 'rarity' | 'rank' | 'stat' | 'weights';

export const WEIGHT_KEYS = ['wMul', 'wSmall', 'wMid', 'wBig', 'wCritS', 'wCritM', 'wMagic2', 'wMagicOther', 'wMutual'] as const;

/** 一次計算的輸入。結果和它一起保存，之後拿來和目前的輸入比對。 */
export interface Snapshot {
  settings: Settings;
  /** 實際參與計算的持有卡 */
  hand: ReadonlySet<string>;
  /** 新卡效益頁：被評估的那張卡。最優解頁沒有這一項；還沒選卡時也是 undefined */
  card?: Card;
  /** support 限定的朋友卡池；undefined = 不限，或這個模式不用 support */
  friends?: ReadonlySet<string>;
}

/**
 * 只留下會進入計算的持有卡：資料庫沒有的卡不會被求解器使用；
 * 新卡效益會先把被評估的卡從手牌扣掉，所以它有沒有持有都不影響結果。
 */
export function takeSnapshot(
  settings: Settings,
  owned: ReadonlySet<string>,
  cards: Card[],
  card?: Card,
  limit?: ReadonlySet<string>,
): Snapshot {
  const hand = new Set(cards.filter((c) => owned.has(c.name) && c.name !== card?.name).map((c) => c.name));
  const friends = limit && new Set(cards.filter((c) => limit.has(c.name)).map((c) => c.name));
  return { settings, hand, card, friends };
}

const sameSet = (a: ReadonlySet<string>, b: ReadonlySet<string>) => a.size === b.size && [...a].every((x) => b.has(x));

/** undefined = 不限，和「限定但一張都沒有」不同 */
const sameLimit = (a?: ReadonlySet<string>, b?: ReadonlySet<string>) => (a && b ? sameSet(a, b) : a === b);

/**
 * 列出兩次輸入之間不同的條件；空陣列 = 結果仍然有效。
 * 比對的是值而不是「有沒有動過」，所以改了再改回來，結果會恢復有效。
 */
export function changedConditions(used: Snapshot, now: Snapshot): Condition[] {
  const out: Condition[] = [];
  const cardChanged = JSON.stringify(used.card) !== JSON.stringify(now.card);
  if (cardChanged) out.push('card');
  // 被評估的卡不同時，兩邊扣掉的卡也不同；把這兩張都排除再比，才不會誤報手牌變更
  const strip = (s: Snapshot) => new Set([...s.hand].filter((n) => n !== used.card?.name && n !== now.card?.name));
  if (!sameSet(strip(used), strip(now))) out.push('hand');
  const differs = (k: keyof Settings) => used.settings[k] !== now.settings[k];
  if (differs('mode')) out.push('mode');
  // 模式不同時已經回報模式；兩邊都是 4+1 才比 support 的來源
  else if (now.settings.mode === '4+1' && !sameLimit(used.friends, now.friends)) out.push('support');
  for (const k of ['element', 'cardType'] as const) if (differs(k)) out.push(k);
  if (differs('excludeR') || differs('excludeSR')) out.push('rarity');
  for (const k of ['rank', 'stat'] as const) if (differs(k)) out.push(k);
  if (WEIGHT_KEYS.some(differs)) out.push('weights');
  return out;
}
