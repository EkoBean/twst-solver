/** 一張卡最多和幾張隊友綁 DUO。自己指向的、指向自己的都算；相互 DUO 是同一張隊友，只算一次。 */
export const DUO_CAPACITY = 2;

export interface DuoBinding {
  /** 第 i 張卡的 DUO 綁到第幾張隊友；-1 = 不成立（沒有 DUO、對象不在隊上，或對象已滿） */
  to: number[];
  /** 成立的 DUO 數 */
  duo: number;
  /** 互相綁定的角色對，每對角色只列一次 */
  pairs: [string, string][];
}

type DuoCard = { chara: string; duo: string };

interface Solved {
  to: number[];
  duo: number;
  pairs: [number, number][];
}

/**
 * 決定隊上哪些 DUO 成立。
 * 名額有限時不一定全部排得進去，所以取總值最高的排法：成立的 DUO 數 + mutual × 相互 DUO 對數，
 * 同值時相互 DUO 多的優先。隊伍沒有先後順序，結果的數量也就和卡片順序無關。
 */
export function bindDuo(team: DuoCard[], mutual = 0): DuoBinding {
  const ids = new Map<string, number>();
  for (const c of team) if (!ids.has(c.chara)) ids.set(c.chara, ids.size);
  const names = [...ids.keys()];
  const r = bindIds(team.map((c) => ids.get(c.chara) as number), team.map((c) => (c.duo ? (ids.get(c.duo) ?? -1) : -1)), mutual);
  const pairs = r.pairs.map(([a, b]) => [names[a], names[b]].sort() as [string, string]);
  return { to: r.to, duo: r.duo, pairs: pairs.sort((x, y) => (x.join() < y.join() ? -1 : 1)) };
}

/** 同上，但角色用整數表示：chara[i] 是第 i 張的角色，duo[i] 是它的 DUO 對象（-1 = 不在隊上）。 */
export function bindIds(chara: number[], duo: number[], mutual = 0): Solved {
  const n = chara.length;
  const partners: Set<number>[] = chara.map(() => new Set());
  const to = chara.map(() => -1);
  let best: Solved = { to: [...to], duo: 0, pairs: [] };
  let bestValue = 0;

  const rec = (i: number, lit: number) => {
    if (i === n) {
      const pairs = pairsOf(chara, to);
      const value = lit + mutual * pairs.length;
      if (value > bestValue || (value === bestValue && pairs.length > best.pairs.length)) {
        best = { to: [...to], duo: lit, pairs };
        bestValue = value;
      }
      return;
    }
    for (let j = 0; j < n; j++) {
      if (j === i || chara[j] !== duo[i]) continue;
      const a = partners[i] as Set<number>;
      const b = partners[j] as Set<number>;
      const known = a.has(j);
      if (!known && (a.size >= DUO_CAPACITY || b.size >= DUO_CAPACITY)) continue;
      a.add(j);
      b.add(i);
      to[i] = j;
      rec(i + 1, lit + 1);
      to[i] = -1;
      if (!known) {
        a.delete(j);
        b.delete(i);
      }
    }
    rec(i + 1, lit);
  };
  rec(0, 0);
  return best;
}

function pairsOf(chara: number[], to: number[]): [number, number][] {
  const out: [number, number][] = [];
  to.forEach((j, i) => {
    if (j <= i || to[j] !== i) return;
    const a = Math.min(chara[i] as number, chara[j] as number);
    const b = Math.max(chara[i] as number, chara[j] as number);
    if (a !== b && !out.some(([x, y]) => x === a && y === b)) out.push([a, b]);
  });
  return out;
}
