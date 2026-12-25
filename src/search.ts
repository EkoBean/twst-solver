import type { Card } from './types';

// 卡名是日文原文，日文漢字（新字體）和台灣輸入法打出的字形不同，統一折成日文字形再比對。
// 這裡只列卡片服裝名實際用到的字；這是字形對應，不是翻譯。
const KANJI_VARIANTS: Record<string, string> = {
  會: '会', 壓: '圧', 實: '実', 將: '将', 獸: '獣', 著: '着', 龍: '竜', 裝: '装', 驗: '験',
};

/** 全形半形、大小寫、平假名片假名、漢字字形都統一，並去掉中點、連字號等符號。 */
function normalize(s: string): string {
  return s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60))
    .replace(/[^\p{L}\p{N}]/gu, '')
    .replace(/\p{Script=Han}/gu, (c) => KANJI_VARIANTS[c] ?? c);
}

/** 比對角色名、服裝名，以及卡片 ID 開頭的英文角色名。空白分隔的詞必須全部符合。 */
export function matchesQuery(card: Pick<Card, 'name' | 'chara' | 'costume'>, query: string): boolean {
  const terms = query.split(/\s+/).map(normalize).filter(Boolean);
  if (terms.length === 0) return true;
  const fields = [card.chara, card.costume, card.name.split('_')[0] ?? ''].map(normalize);
  return terms.every((term) => fields.some((f) => f.includes(term)));
}
