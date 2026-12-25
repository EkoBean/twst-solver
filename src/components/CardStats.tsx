import { useT, type MsgKey } from '../i18n';
import type { Card } from '../types';

const TYPE_KEY: Record<string, MsgKey> = {
  アタック: 'solver.cardType.attack',
  ディフェンス: 'solver.cardType.defense',
  バランス: 'solver.cardType.balance',
};

/** 卡片類型的顯示文字：資料裡固定是日文，畫面上跟著介面語言走。 */
export function useCardStats() {
  const { t } = useT();
  return (card: Card): string[] => {
    const key = TYPE_KEY[card.attr];
    // 手動輸入的新卡沒有 HP / ATK，就只列類型
    return [key && t(key), card.hp && `HP ${card.hp}`, card.atk && `ATK ${card.atk}`].filter((x): x is string => !!x);
  };
}

/** 提示框裡的一行：類型、HP、ATK。 */
export function CardStats({ card }: { card: Card }) {
  const stats = useCardStats()(card);
  if (stats.length === 0) return null;
  return (
    <div class="tip-stats">
      {stats.map((s) => <span key={s}>{s}</span>)}
    </div>
  );
}
