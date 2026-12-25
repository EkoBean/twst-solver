import { handStore, ownedNames } from './handFile';
import { createStore, type Store } from './store';
import type { CardTypePref, Element, RankPriority, StatPriority } from './types';

export type SolverMode = '5' | '4+1';
/** support 的來源：全卡池，或使用者勾選的朋友卡池 */
export type SupportFrom = 'all' | 'friends';

export interface Settings {
  // 手牌設定頁
  onlyOwned: boolean;
  handElement: Element | null;
  // 最優解頁
  mode: SolverMode;
  supportFrom: SupportFrom;
  element: Element | null;
  rank: RankPriority;
  stat: StatPriority;
  cardType: CardTypePref;
  /** 計算時不使用這個稀有度的卡；不影響手牌本身 */
  excludeR: boolean;
  excludeSR: boolean;
  wMul: number;
  wSmall: number;
  wMid: number;
  wBig: number;
  wCritS: number;
  wCritM: number;
  wMutual: number;
  wMagic2: number;
  wMagicOther: number;
}

export const DEFAULT_SETTINGS: Settings = {
  onlyOwned: false,
  handElement: null,
  mode: '4+1',
  supportFrom: 'all',
  element: null,
  rank: 'duo',
  stat: 'ATK',
  cardType: 'バランス',
  excludeR: false,
  excludeSR: false,
  wMul: 2,
  wSmall: 1,
  wMid: 2,
  wBig: 3,
  wCritS: 0.5,
  wCritM: 1,
  wMutual: 0.5,
  wMagic2: 2,
  wMagicOther: 1,
};

const SETTINGS_KEY = 'twst-solver/settings/v1';

export const settingsStore = createStore<Settings>(SETTINGS_KEY, DEFAULT_SETTINGS, (v) =>
  v && typeof v === 'object' ? migrate({ ...DEFAULT_SETTINGS, ...(v as Partial<Settings>) }) : null,
);

// 「只看持有」以前預設開啟，新使用者會看到空清單，所以改成預設關閉。
// 沒存過設定、但已經有手牌的人是舊版的匯入使用者，維持開啟。
// 結果立刻存起來：新使用者點選卡片後也會有手牌，下次造訪不能被誤認成舊使用者。
if (!hasSavedSettings()) patchSettings({ onlyOwned: ownedNames(handStore.get()).size > 0 });

function hasSavedSettings(): boolean {
  try {
    return localStorage.getItem(SETTINGS_KEY) !== null;
  } catch {
    return false;
  }
}

/** 舊版有「4 張」模式，已移除；存過的設定改成 5 張。 */
function migrate(s: Settings): Settings {
  return (s.mode as string) === '4' ? { ...s, mode: '5' } : s;
}

/** 計算時要排除的稀有度（Card.rare 的值）。 */
export function excludedRarities(s: Settings): string[] {
  return [...(s.excludeR ? ['R'] : []), ...(s.excludeSR ? ['SR'] : [])];
}

export function patchSettings(patch: Partial<Settings>): void {
  settingsStore.set((s) => ({ ...s, ...patch }));
}

/** 新卡效益頁自己的一份參數：和「現有隊伍最優解」互不影響。 */
export const newCardSettingsStore = createStore<Settings>('twst-solver/newcard-settings/v1', DEFAULT_SETTINGS, (v) =>
  v && typeof v === 'object' ? migrate({ ...DEFAULT_SETTINGS, ...(v as Partial<Settings>) }) : null,
);


export function patchStore(store: Store<Settings>, patch: Partial<Settings>): void {
  store.set((s) => ({ ...s, ...patch }));
}
