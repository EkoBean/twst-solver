import { describe, expect, it } from 'vitest';
import { matchesQuery } from './search';

const riddle = { name: 'riddle_dorm', chara: 'リドル', costume: '寮服', rare: 'SSR' };
const azul = { name: 'azul_lab', chara: 'アズール', costume: '実験着', rare: 'R' };
const boar = { name: 'epel_apple', chara: 'エペル', costume: 'アップル・ボア', rare: 'SSR' };

describe('matchesQuery', () => {
  it('空白查詢視為沒有搜尋，全部符合', () => {
    expect(matchesQuery(riddle, '')).toBe(true);
    expect(matchesQuery(riddle, ' 　')).toBe(true);
  });

  it('以日文角色名與服裝名的一部分比對', () => {
    expect(matchesQuery(riddle, 'リド')).toBe(true);
    expect(matchesQuery(riddle, '寮服')).toBe(true);
    expect(matchesQuery(azul, 'リドル')).toBe(false);
  });

  it('平假名與半形片假名等同片假名', () => {
    expect(matchesQuery(riddle, 'りどる')).toBe(true);
    expect(matchesQuery(riddle, 'ﾘﾄﾞﾙ')).toBe(true);
  });

  it('英文名不分大小寫與全形半形', () => {
    expect(matchesQuery(riddle, 'Riddle')).toBe(true);
    expect(matchesQuery(riddle, 'ＲＩＤＤＬＥ')).toBe(true);
  });

  it('用繁體字形輸入，找得到日文新字體的服裝名', () => {
    expect(matchesQuery(azul, '實驗著')).toBe(true);
    expect(matchesQuery(azul, '実験着')).toBe(true);
  });

  it('忽略中點與連字號', () => {
    expect(matchesQuery(boar, 'アップルボア')).toBe(true);
  });

  it('以空白分隔的多個詞必須全部符合', () => {
    expect(matchesQuery(riddle, 'リドル　寮服')).toBe(true);
    expect(matchesQuery(riddle, 'リドル 実験着')).toBe(false);
  });
});
