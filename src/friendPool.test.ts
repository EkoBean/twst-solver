import { beforeEach, describe, expect, it } from 'vitest';
import { buildPools } from './data';
import { clearFriendPool, friendPoolStore, importFriendPool, supportLimit, toggleFriendCard } from './friendPool';
import { clearHand, handStore } from './handFile';
import { DEFAULT_SETTINGS } from './settings';
import { solveWithSupport } from './solver';
import { DEFAULT_WEIGHTS, type Card } from './types';

const mk = (name: string, chara: string, patch: Partial<Card> = {}): Card => ({
  name, chara, costume: '', rare: 'SSR', attr: '', duo: '',
  buddy1c: '', buddy2c: '', buddy3c: '',
  buddy1s: '', buddy2s: '', buddy3s: '',
  buddy1s_totsu: '', buddy2s_totsu: '', buddy3s_totsu: '',
  magic1atr: '火', magic2atr: '火', magic3atr: '火', ...patch,
});
const file = (...names: string[]) => Object.fromEntries(names.map((n) => [n, { cardName: n, isOwned: true }]));

beforeEach(() => {
  clearFriendPool();
  clearHand();
});

describe('朋友卡池', () => {
  it('勾選與取消勾選', () => {
    toggleFriendCard('a');
    toggleFriendCard('b');
    toggleFriendCard('a');
    expect(friendPoolStore.get()).toEqual(['b']);
  });

  it('匯入是併入、不重複，而且不動使用者自己的手牌', () => {
    toggleFriendCard('a');
    const r = importFriendPool({ ...file('a', 'b', 'new'), c: { cardName: 'c', isOwned: false } }, new Set(['a', 'b', 'c']));
    expect(r).toEqual({ found: 3, added: 2, multiSet: false, unknown: 1 });
    expect(friendPoolStore.get()).toEqual(['a', 'b', 'new']);
    expect(handStore.get().entries).toEqual({});
  });

  it('格式錯誤時丟例外，卡池不變', () => {
    toggleFriendCard('a');
    expect(() => importFriendPool({}, new Set())).toThrow();
    expect(friendPoolStore.get()).toEqual(['a']);
  });

  it('只有 4+1 且選用朋友卡池時才限定', () => {
    expect(supportLimit(DEFAULT_SETTINGS, ['a'])).toBeUndefined();
    expect(supportLimit({ ...DEFAULT_SETTINGS, mode: '5', supportFrom: 'friends' }, ['a'])).toBeUndefined();
    expect(supportLimit({ ...DEFAULT_SETTINGS, supportFrom: 'friends' }, ['a'])).toEqual(new Set(['a']));
  });
});

describe('support 限定在朋友卡池', () => {
  const hand = ['A', 'B', 'C', 'D'].map((c) => mk(c.toLowerCase(), c));
  const best = mk('best', 'E', { duo: 'A' });
  const f1 = mk('f1', 'F');
  const f2 = mk('f2', 'G', { magic1atr: '水', magic2atr: '水', magic3atr: '水', buddy1c: 'A', buddy1s_totsu: 'ATKUP(中)' });
  const cards = [...hand, best, f1, f2];
  const owned = new Set(hand.map((c) => c.name));
  const names = (limit?: ReadonlySet<string>) => {
    const p = buildPools(cards, owned, DEFAULT_WEIGHTS, null, [], limit);
    return solveWithSupport(p.owned, p.supports, 'duo').map((r) => r.support.name);
  };

  it('不限時推薦全卡池最高分；限定時只從朋友卡池挑，高分在前', () => {
    expect(names()[0]).toBe('best');
    expect(names(new Set(['f1', 'f2']))).toEqual(['f2', 'f1']);
    expect(names(new Set())).toEqual([]);
  });

  it('魔法屬性條件同樣套用在朋友卡池', () => {
    const p = buildPools(cards, owned, DEFAULT_WEIGHTS, '水', [], new Set(['f1', 'f2']));
    expect(p.supports.map((x) => x.card.name)).toEqual(['f2']);
  });

  it('排除稀有度也套用在朋友卡池', () => {
    const r = mk('r', 'H', { rare: 'R' });
    const p = buildPools([...cards, r], owned, DEFAULT_WEIGHTS, null, ['R'], new Set(['f1', 'r']));
    expect(p.supports.map((x) => x.card.name)).toEqual(['f1']);
  });
});
