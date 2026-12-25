import { afterEach, describe, expect, it, vi } from 'vitest';

const KEY = 'twst-solver/settings/v1';

const HAND_KEY = 'twst-solver/hand/v1';
const hand = { id: '', name: '', entries: { x: { cardName: 'x', isOwned: true } } };

async function loadWith(saved: Record<string, unknown> | null, savedHand: unknown = null, data = new Map<string, string>()) {
  if (savedHand) data.set(HAND_KEY, JSON.stringify(savedHand));
  if (saved) data.set(KEY, JSON.stringify(saved));
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  });
  vi.resetModules();
  return (await import('./settings')).settingsStore.get();
}

afterEach(() => vi.unstubAllGlobals());

describe('onlyOwned 的預設值', () => {
  it('沒有存過設定的新使用者，直接看到全部卡片', async () => {
    expect((await loadWith(null)).onlyOwned).toBe(false);
  });

  it('既有使用者存過的選擇保持不變', async () => {
    expect((await loadWith({ onlyOwned: true })).onlyOwned).toBe(true);
    expect((await loadWith({ onlyOwned: false })).onlyOwned).toBe(false);
  });

  it('匯入過手牌、但從沒動過設定的既有使用者，仍只看持有', async () => {
    expect((await loadWith(null, hand)).onlyOwned).toBe(true);
  });

  it('清空過手牌的人視同新使用者', async () => {
    expect((await loadWith(null, { id: '', name: '', entries: {} })).onlyOwned).toBe(false);
  });

  it('新使用者點選卡片後再次造訪，不會變回只看持有', async () => {
    const data = new Map<string, string>();
    await loadWith(null, null, data);
    expect((await loadWith(null, hand, data)).onlyOwned).toBe(false);
  });
});
