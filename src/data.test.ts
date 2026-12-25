import { describe, expect, it } from 'vitest';
import { buildPools } from './data';
import { DEFAULT_SETTINGS, excludedRarities } from './settings';
import { DEFAULT_WEIGHTS, type Card } from './types';

const mk = (name: string, rare: string, magic = '火'): Card => ({
  name, chara: name, costume: '', rare, attr: '', duo: '',
  buddy1c: '', buddy2c: '', buddy3c: '',
  buddy1s: '', buddy2s: '', buddy3s: '',
  buddy1s_totsu: '', buddy2s_totsu: '', buddy3s_totsu: '',
  magic1atr: magic, magic2atr: '', magic3atr: '',
});
const cards = [mk('ssr', 'SSR'), mk('sr', 'SR'), mk('r', 'R'), mk('ssrWater', 'SSR', '水'), mk('friendR', 'R')];
const owned = new Set(['ssr', 'sr', 'r', 'ssrWater']);
const names = (patch: { excludeR?: boolean; excludeSR?: boolean }, element: '火' | null = null) => {
  const p = buildPools(cards, owned, DEFAULT_WEIGHTS, element, excludedRarities({ ...DEFAULT_SETTINGS, ...patch }));
  return { owned: p.owned.map((x) => x.card.name), supports: p.supports.map((x) => x.card.name) };
};

describe('buildPools：排除稀有度', () => {
  it('預設不排除任何卡', () => {
    expect(names({})).toEqual({ owned: ['ssr', 'sr', 'r', 'ssrWater'], supports: ['ssr', 'sr', 'r', 'ssrWater', 'friendR'] });
  });

  it('R 與 SR 各自獨立，手牌與 support 都套用', () => {
    expect(names({ excludeR: true })).toEqual({ owned: ['ssr', 'sr', 'ssrWater'], supports: ['ssr', 'sr', 'ssrWater'] });
    expect(names({ excludeSR: true })).toEqual({ owned: ['ssr', 'r', 'ssrWater'], supports: ['ssr', 'r', 'ssrWater', 'friendR'] });
    expect(names({ excludeR: true, excludeSR: true })).toEqual({ owned: ['ssr', 'ssrWater'], supports: ['ssr', 'ssrWater'] });
  });

  it('和魔法屬性同時套用；手牌本身不變', () => {
    expect(names({ excludeR: true, excludeSR: true }, '火').owned).toEqual(['ssr']);
    expect([...owned]).toEqual(['ssr', 'sr', 'r', 'ssrWater']);
  });
});
