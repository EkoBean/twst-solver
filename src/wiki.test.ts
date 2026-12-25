import { describe, expect, it } from 'vitest';
import type { Card } from './types';
import { wikiUrl } from './wiki';

const card = (wikiURL?: string) => ({ wikiURL }) as Card;

describe('wikiUrl', () => {
  it('把日文頁名轉成百分號編碼，全形＆不會被當成參數分隔', () => {
    const url = wikiUrl(card('https://twst.wikiru.jp/?SSR/ケイト【C＆Dダイナー】'));
    expect(url).toMatch(/^https:\/\/twst\.wikiru\.jp\/\?SSR\/[%\w]+$/);
    expect(decodeURIComponent(url ?? '')).toBe('https://twst.wikiru.jp/?SSR/ケイト【C＆Dダイナー】');
  });

  it('沒有網址的卡回傳 undefined', () => {
    expect(wikiUrl(card())).toBeUndefined();
    expect(wikiUrl(undefined)).toBeUndefined();
  });

  it('不接受 wiki 以外的網址', () => {
    expect(wikiUrl(card('javascript:alert(1)'))).toBeUndefined();
    expect(wikiUrl(card('https://twst.wikiru.jp.example.com/'))).toBeUndefined();
  });
});
