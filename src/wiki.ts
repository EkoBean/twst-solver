import type { Card } from './types';

const WIKI_ORIGIN = 'https://twst.wikiru.jp/';
const LONG_PRESS_MS = 500;
/** 手指移動超過這個距離就算捲動，不算長按 */
const MOVE_TOLERANCE = 10;

/**
 * 卡片的 wiki 頁網址。沒有頁面的卡（手動輸入的新卡）回傳 undefined。
 * 網址來自外部資料，所以只接受 wiki 網域。
 */
export function wikiUrl(card: Card | undefined): string | undefined {
  if (!card?.wikiURL?.startsWith(WIKI_ORIGIN)) return undefined;
  return new URL(card.wikiURL).href; // 把日文與【】轉成百分號編碼
}

const urlAt = (target: EventTarget | null): string | undefined =>
  target instanceof Element ? target.closest<HTMLElement>('[data-wiki]')?.dataset['wiki'] : undefined;

const openWiki = (url: string) => window.open(url, '_blank', 'noopener');

/**
 * 在帶有 data-wiki 的圖示上按右鍵，就在新分頁開啟該網址；鍵盤的選單鍵與 Shift+F10 也會觸發 contextmenu。
 * iOS Safari 沒有 contextmenu，Android 則在長按途中就觸發，所以觸控統一自己計時，放開手指時才開啟。
 */
export function installWikiLinks(): void {
  let press: { url: string; at: number; x: number; y: number } | null = null;

  document.addEventListener('contextmenu', (e) => {
    const url = urlAt(e.target);
    if (!url) return;
    e.preventDefault();
    if (!press) openWiki(url);
  });

  document.addEventListener(
    'touchstart',
    (e) => {
      const url = urlAt(e.target);
      const p = e.touches[0];
      press = url && p && e.touches.length === 1 ? { url, at: e.timeStamp, x: p.clientX, y: p.clientY } : null;
    },
    { passive: true },
  );
  document.addEventListener(
    'touchmove',
    (e) => {
      const p = e.touches[0];
      if (press && p && Math.hypot(p.clientX - press.x, p.clientY - press.y) > MOVE_TOLERANCE) press = null;
    },
    { passive: true },
  );
  document.addEventListener('touchcancel', () => {
    press = null;
  });
  document.addEventListener(
    'touchend',
    (e) => {
      const p = press;
      press = null;
      if (!p || e.timeStamp - p.at < LONG_PRESS_MS) return;
      e.preventDefault(); // 不再補發 click，否則長按會順便切換持有
      openWiki(p.url);
    },
    { passive: false },
  );
}
