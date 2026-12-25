import { describe, expect, it } from 'vitest';
import { bindDuo, DUO_CAPACITY } from './duo';
import {
  cutDuplicates, duoOptions, evaluate, freeCharas, freeOptions, groupSsr, hypothetical, place, recommend, sourceOf, summary, type Tree,
} from './duoTree';
import type { Card } from './types';

/** name 的第一個字母是角色；buddies 是對象角色，例如 'BC' */
const mk = (name: string, duo: string, buddies = '', rare = 'SSR'): Card => {
  const b = [0, 1, 2].map((i) => buddies[i] ?? '');
  return {
    name, chara: name[0] as string, costume: name, rare, attr: '', duo,
    buddy1c: b[0] as string, buddy2c: b[1] as string, buddy3c: b[2] as string,
    buddy1s: '', buddy2s: '', buddy3s: '',
    buddy1s_totsu: b[0] ? 'ATKUP(小)' : '', buddy2s_totsu: b[1] ? 'HPUP(小)' : '', buddy3s_totsu: b[2] ? 'HPUP(中)&暗闇無効' : '',
    magic1atr: '火', magic2atr: '水', magic3atr: '木',
  };
};
const tree = (cards: Card[], missing: Card[] = [], allowDup = false): Tree => ({
  byChara: groupSsr([...cards, ...missing]),
  has: (c) => cards.includes(c),
  allowDup,
  mutual: 0,
});
const names = (l: { card: Card }[]) => l.map((o) => o.card.name);

describe('路線的增減', () => {
  const a = mk('A1', 'B');
  const b1 = mk('B1', 'C');
  const b2 = mk('B2', 'C');
  const b3 = mk('B3', 'D');
  const c = mk('C1', 'A');

  it('換成同角色、同 DUO 對象的卡時保留右邊，否則清掉右邊', () => {
    expect(place([a, b1, c], 1, b2)).toEqual([a, b2, c]);
    expect(place([a, b1, c], 1, b3)).toEqual([a, b3]);
    expect(place([a], 1, b1)).toEqual([a, b1]);
  });

  it('關閉重複角色時，從重複的那張起清掉', () => {
    expect(cutDuplicates([a, b1, b2, c])).toEqual([a, b1]);
    expect(cutDuplicates([a, b1, c])).toEqual([a, b1, c]);
  });

  it('假設抽到的卡已經在手牌裡就不再列入', () => {
    expect([...hypothetical(new Set(['A1', 'B1']), new Set(['B1']))]).toEqual(['A1']);
  });

  it('只收 SSR', () => {
    expect([...groupSsr([a, mk('Z1', '', '', 'SR')]).keys()]).toEqual(['A']);
  });
});

describe('黃框與名額', () => {
  const x = mk('X1', 'Q');
  const a = mk('A1', 'X');
  const b = mk('B1', 'X');
  const c = mk('C1', 'X');

  it('對象在隊上且有名額就亮；不在隊上不亮', () => {
    const t = tree([x, a]);
    expect(evaluate(t, [x], 1, a)).toMatchObject({ lit: true, linked: true, warn: null });
    expect(evaluate(t, [], 0, a).lit).toBe(false);
  });

  it('對象已經綁滿兩張，第三張不亮並提示已滿', () => {
    expect(evaluate(tree([x, a, b, c]), [x, a, b], 3, c)).toMatchObject({ lit: false, linked: false, warn: { kind: 'full', chara: 'X' } });
  });

  it('總數會變多，但會讓原本亮著的熄掉，仍然不推薦', () => {
    const toQ = mk('Q1', 'X'); // X 指向 Q，兩張會形成相互 DUO
    expect(bindDuo([x, a, b, toQ]).duo).toBe(3);
    expect(evaluate(tree([x, a, b, toQ]), [x, a, b], 3, toQ)).toMatchObject({ lit: false, mutual: false, linked: false });
  });

  it('補上隊上某張在等的對象，自己不亮也算和隊上有 DUO', () => {
    expect(evaluate(tree([a, mk('X2', 'Z')]), [a], 1, mk('X2', 'Z'))).toMatchObject({ lit: false, linked: true });
  });

  it('提示手上沒有對象，或已經是最後一張', () => {
    const lone = mk('E1', 'F');
    expect(evaluate(tree([lone]), [x], 1, lone).warn).toEqual({ kind: 'none', chara: 'F' });
    const t = tree([lone, mk('F1', 'A')]);
    expect(evaluate(t, [x, a, b, c], 4, lone).warn).toEqual({ kind: 'last', chara: 'F' });
  });
});

describe('下一張從哪裡挑', () => {
  const a = mk('A1', 'B');
  const b = mk('B1', 'A');
  const c = mk('C1', 'A');
  const d = mk('D1', 'A');

  it('DUO 還沒亮：從它的對象挑；亮了：自由挑', () => {
    expect(sourceOf(tree([]), [a], 1)).toEqual({ kind: 'duo', chara: 'B' });
    expect(sourceOf(tree([]), [a, b], 2)).toEqual({ kind: 'free' });
  });

  it('對象在隊上但已滿：允許重複角色才從對象挑', () => {
    const route = [a, b, c, d];
    expect(bindDuo(route).to[3]).toBe(-1);
    expect(sourceOf(tree([]), route, 4)).toEqual({ kind: 'free' });
    expect(sourceOf(tree([], [], true), route, 4)).toEqual({ kind: 'duo', chara: 'A' });
  });
});

describe('選項', () => {
  const a = mk('A1', 'B', 'BC');

  it('相互 DUO 置頂（沒有的也列入），再依整隊多亮的 buddy 數，沒有的卡在後', () => {
    const low = mk('B1', 'Z');
    const high = mk('B2', 'Z', 'A');
    const mutual = mk('B3', 'A');
    const mutualMissing = mk('B4', 'A');
    const missing = mk('B5', 'Z');
    const o = duoOptions(tree([a, low, high, mutual], [mutualMissing, missing]), [a], 1);
    expect(names(o.main)).toEqual(['B3', 'B4', 'B2', 'B1']);
    expect(names(o.rest)).toEqual(['B5']);
    expect(o.main.map((x) => x.gain)).toEqual([1, 1, 2, 1]); // A 的 buddy 亮起也算
  });

  it('已選的那張不列；關閉重複角色時不列隊上的角色', () => {
    const b = mk('B1', 'A');
    const b2 = mk('B2', 'A');
    expect(names(duoOptions(tree([a, b, b2]), [a, b], 1).main)).toEqual(['B2']);
    const a2 = mk('A2', 'B');
    const all = (dup: boolean) => names(freeOptions(tree([a, a2, b], [], dup), [a, b], 2, '').main);
    expect(all(false)).toEqual([]);
    expect(all(true)).toEqual(['A2']);
    expect(freeCharas(tree([a, a2, b]), [a, b], 2).map((x) => x.chara)).toEqual([]);
  });

  it('自由挑：先列和隊上有 DUO 的；都沒有時改列 buddy 會亮的手牌', () => {
    const b = mk('B1', 'A');
    const duo = mk('C1', 'B');
    const buddy = mk('D1', 'Z', 'AB');
    const nothing = mk('E1', 'Z');
    const o = freeOptions(tree([a, b, duo, buddy, nothing]), [a, b], 2, '');
    expect(o.linked).toBe(1);
    expect(names(o.main)).toEqual(['C1']);
    expect(o.fallback).toEqual([]);
    expect(names(freeOptions(tree([a, b, buddy, nothing]), [a, b], 2, '').fallback)).toEqual(['D1']);
    expect(names(freeOptions(tree([a, b, duo, nothing]), [a, b], 2, 'E').main)).toEqual(['E1']);
  });

  it('頭像依能點亮隊上幾個 buddy 排序，並標示手上有沒有', () => {
    const b = mk('B1', 'A', 'C');
    const list = freeCharas(tree([a, b, mk('D1', 'A')], [mk('C1', 'A')]), [a, b], 2);
    expect(list).toEqual([{ chara: 'C', lights: 2, owned: false }, { chara: 'D', lights: 0, owned: true }]);
  });
});

describe('摘要與推薦', () => {
  it('DUO、buddy 與效果的數量', () => {
    const s = summary([mk('A1', 'B', 'BCD'), mk('B1', 'A', 'A'), mk('D1', 'Z')], 0);
    expect(s).toEqual({ duo: 2, buddy: 3, slots: 4, effects: [['ATKUP(小)', 2], ['HPUP(中)', 1], ['暗闇無効', 1]] });
  });

  it('只列補一張就能讓整條路線 DUO 全亮的卡，短的在前', () => {
    const a = mk('A1', 'B');
    const b = mk('B1', 'C');
    const direct = mk('B2', 'A');
    const viaC = mk('C1', 'A');
    const dead = mk('B3', 'Z');
    const r = recommend(tree([a, b], [direct, viaC, dead]), a);
    expect(r.map((x) => [x.card.name, x.size, x.routes])).toEqual([['B2', 2, 1], ['C1', 3, 1]]);
  });
});

it('隨機走路線：沒有卡超過名額，黃框的卡放進去一定亮，也不會熄掉別人', () => {
  let seed = 11;
  const rnd = (n: number) => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) >> 8) % n;
  const letters = 'ABCDEFG';
  const cards = Array.from({ length: 28 }, (_, i) => {
    const me = i % 7;
    return mk(`${letters[me]}${i}`, letters[(me + 1 + rnd(6)) % 7] as string, `${letters[(me + 1) % 7]}${letters[(me + 3) % 7]}`);
  });
  for (let n = 0; n < 60; n++) {
    const t = tree(cards, [], n % 2 === 1);
    let route = [cards[rnd(28)] as Card];
    for (let lv = 1; lv < 5; lv++) {
      const src = sourceOf(t, route, lv);
      const list = src.kind === 'duo' ? duoOptions(t, route, lv).main : freeOptions(t, route, lv, '').main;
      if (list.length === 0) break;
      const pick = list[rnd(list.length)] as (typeof list)[number];
      const before = bindDuo(route).to;
      route = place(route, lv, pick.card);
      const { to } = bindDuo(route);
      if (pick.lit) {
        expect(to[lv]).toBeGreaterThanOrEqual(0);
        before.forEach((j, i) => j >= 0 && expect(to[i]).toBeGreaterThanOrEqual(0));
      }
      route.forEach((_, i) => {
        const mates = new Set(to.flatMap((j, k) => (k === i && j >= 0 ? [j] : j === i ? [k] : [])));
        expect(mates.size).toBeLessThanOrEqual(DUO_CAPACITY);
      });
      if (!t.allowDup) expect(new Set(route.map((c) => c.chara)).size).toBe(route.length);
    }
  }
});
