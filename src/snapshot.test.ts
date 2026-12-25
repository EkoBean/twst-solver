import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, type Settings } from './settings';
import { changedConditions, takeSnapshot } from './snapshot';
import type { Card } from './types';

const mk = (name: string): Card => ({
  name, chara: name, costume: '', rare: 'SSR', attr: '', duo: '',
  buddy1c: '', buddy2c: '', buddy3c: '',
  buddy1s: '', buddy2s: '', buddy3s: '',
  buddy1s_totsu: '', buddy2s_totsu: '', buddy3s_totsu: '',
  magic1atr: '', magic2atr: '', magic3atr: '',
});
const cards = ['a', 'b', 'c', 'd'].map(mk);
const [a, b] = cards as [Card, Card];
const snap = (patch: Partial<Settings> = {}, owned = ['a', 'b', 'c'], card?: Card) =>
  takeSnapshot({ ...DEFAULT_SETTINGS, ...patch }, new Set(owned), cards, card);

describe('changedConditions', () => {
  it('輸入的值相同就不算過期，即使物件不同', () => {
    expect(changedConditions(snap(), snap())).toEqual([]);
  });

  it('逐項指出變更的條件，權重合併成一項', () => {
    expect(changedConditions(snap(), snap({ mode: '5', element: '火', wMul: 3, wBig: 9 }))).toEqual(['mode', 'element', 'weights']);
    expect(changedConditions(snap(), snap({ cardType: 'アタック', rank: 'buddy', stat: 'HP' }))).toEqual(['cardType', 'rank', 'stat']);
  });

  it('排除 R 或 SR 都算同一項條件，改回來就恢復有效', () => {
    expect(changedConditions(snap(), snap({ excludeR: true }))).toEqual(['rarity']);
    expect(changedConditions(snap({ excludeR: true }), snap({ excludeSR: true }))).toEqual(['rarity']);
    expect(changedConditions(snap({ excludeSR: true }), snap({ excludeSR: true }))).toEqual([]);
  });

  it('手牌頁的篩選條件不影響結果', () => {
    expect(changedConditions(snap(), snap({ onlyOwned: false, handElement: '水' }))).toEqual([]);
  });

  it('手牌張數相同但內容不同也要偵測到；資料庫沒有的卡忽略', () => {
    expect(changedConditions(snap(), snap({}, ['a', 'b', 'd']))).toEqual(['hand']);
    expect(changedConditions(snap(), snap({}, ['a', 'b', 'c', 'unknown']))).toEqual([]);
  });

  it('被評估的卡加入手牌不影響結果', () => {
    expect(changedConditions(snap({}, ['b', 'c'], a), snap({}, ['a', 'b', 'c'], a))).toEqual([]);
  });

  it('改選另一張卡或取消選擇，只回報卡片、不誤報手牌', () => {
    expect(changedConditions(snap({}, undefined, a), snap({}, undefined, b))).toEqual(['card']);
    expect(changedConditions(snap({}, undefined, a), snap())).toEqual(['card']);
  });

  it('手動輸入的卡名稱固定，要比內容', () => {
    expect(changedConditions(snap({}, undefined, mk('x')), snap({}, undefined, { ...mk('x'), duo: 'b' }))).toEqual(['card']);
  });

  it('4+1 時，support 來源或朋友卡池內容改變就算過期', () => {
    const f = (limit?: string[], patch: Partial<Settings> = {}) =>
      takeSnapshot({ ...DEFAULT_SETTINGS, ...patch }, new Set(['a']), cards, undefined, limit && new Set(limit));
    expect(changedConditions(f(), f(['a']))).toEqual(['support']);
    expect(changedConditions(f(['a', 'b']), f(['a', 'c']))).toEqual(['support']);
    expect(changedConditions(f(['a', 'b']), f(['b', 'a', 'unknown']))).toEqual([]);
    expect(changedConditions(f(['a']), f(undefined, { mode: '5' }))).toEqual(['mode']);
  });
});
