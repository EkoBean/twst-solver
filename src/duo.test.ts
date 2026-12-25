import { describe, expect, it } from 'vitest';
import { bindDuo } from './duo';

const t = (...cards: [string, string][]) => cards.map(([chara, duo]) => ({ chara, duo }));

describe('bindDuo：一張卡最多和兩張隊友綁 DUO', () => {
  it('對象在隊上、還沒滿：成立', () => {
    expect(bindDuo(t(['A', 'B'], ['B', 'Z'])).to).toEqual([1, -1]);
  });

  it('三張卡都指向同一張：只有兩張成立', () => {
    const r = bindDuo(t(['A', 'X'], ['B', 'X'], ['C', 'X'], ['X', 'Z']));
    expect(r.duo).toBe(2);
  });

  it('相互 DUO 只佔一個名額，還能再綁一張', () => {
    const r = bindDuo(t(['A', 'B'], ['B', 'A'], ['C', 'A'], ['D', 'A']));
    expect(r.duo).toBe(3); // A⇄B 加上 C 或 D 其中一張
    expect(r.pairs).toEqual([['A', 'B']]);
  });

  it('自己指向的對象也佔名額', () => {
    // X 指向 Y，A、B 指向 X：X 最多綁兩張，三個 DUO 只成立兩個
    expect(bindDuo(t(['X', 'Y'], ['Y', 'Z'], ['A', 'X'], ['B', 'X'])).duo).toBe(2);
  });

  it('三張接成一圈：全部成立', () => {
    expect(bindDuo(t(['A', 'B'], ['B', 'C'], ['C', 'A'])).duo).toBe(3);
  });

  it('同角色有兩張卡時，名額分開算', () => {
    expect(bindDuo(t(['A', 'X'], ['B', 'X'], ['C', 'X'], ['X', 'Z'], ['X', 'W'])).duo).toBe(3);
  });

  it('結果與卡片順序無關', () => {
    const team = t(['X', 'Y'], ['Y', 'X'], ['A', 'X'], ['B', 'X'], ['C', 'Y']);
    const want = bindDuo(team);
    const back = bindDuo([...team].reverse());
    expect([back.duo, back.pairs]).toEqual([want.duo, want.pairs]);
    expect(want.duo).toBe(4);
  });

  it('沒有 DUO、對象不在隊上、指向自己的角色：不成立', () => {
    expect(bindDuo(t(['A', ''], ['B', 'Z'], ['C', 'C'])).to).toEqual([-1, -1, -1]);
  });
});
