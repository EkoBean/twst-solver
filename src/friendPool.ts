import { ownedNames, parseHand } from './handFile';
import type { Settings } from './settings';
import { createStore } from './store';

/**
 * 朋友卡池：朋友借得到的卡（只記卡片 name，不分是哪位朋友）。
 * 兩個計算頁共用同一份；要不要用它，由各頁自己的 supportFrom 設定決定。
 */
export const friendPoolStore = createStore<string[]>('twst-solver/friend-pool/v1', [], (v) =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : null,
);

export function toggleFriendCard(name: string): void {
  friendPoolStore.set((all) => (all.includes(name) ? all.filter((n) => n !== name) : [...all, name]));
}

export function clearFriendPool(): void {
  friendPoolStore.set([]);
}

export interface FriendImportResult {
  /** 檔案裡的持有卡數 */
  found: number;
  /** 其中原本不在卡池、這次新加入的 */
  added: number;
  multiSet: boolean;
  /** 資料庫找不到的張數 */
  unknown: number;
}

/** 把朋友匯出的手牌檔併入卡池。用併入而不是取代：support 可能來自好幾位朋友。 */
export function importFriendPool(json: unknown, knownCards: ReadonlySet<string>): FriendImportResult {
  const { doc, multiSet } = parseHand(json);
  const names = [...ownedNames(doc)];
  const before = friendPoolStore.get();
  const next = [...new Set([...before, ...names])];
  friendPoolStore.set(next);
  return {
    found: names.length,
    added: next.length - before.length,
    multiSet,
    unknown: names.filter((n) => !knownCards.has(n)).length,
  };
}

/** 這次計算的 support 限定在哪些卡；undefined = 不限（全卡池），或這個模式不用 support。 */
export function supportLimit(s: Settings, pool: readonly string[]): ReadonlySet<string> | undefined {
  return s.mode === '4+1' && s.supportFrom === 'friends' ? new Set(pool) : undefined;
}
