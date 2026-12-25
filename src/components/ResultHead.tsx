import type { ComponentChildren } from 'preact';
import { cardLabel } from '../data';
import { useT, type MsgKey } from '../i18n';
import { DEFAULT_SETTINGS, excludedRarities } from '../settings';
import { WEIGHT_KEYS, type Condition, type Snapshot } from '../snapshot';
import type { CardTypePref } from '../types';
import { CardTile } from './CardTile';

const CONDITION_LABEL: Record<Condition, MsgKey> = {
  card: 'new.pick.card',
  hand: 'result.hand',
  mode: 'solver.mode',
  support: 'support.from',
  element: 'solver.element',
  cardType: 'solver.cardType',
  rarity: 'solver.rarity',
  rank: 'solver.rank',
  stat: 'solver.stat',
  weights: 'solver.weights',
};
const TYPE_LABEL: Record<CardTypePref, MsgKey> = {
  アタック: 'solver.cardType.attack',
  ディフェンス: 'solver.cardType.defense',
  バランス: 'solver.cardType.balance',
};
const WEIGHT_LABEL: Record<(typeof WEIGHT_KEYS)[number], MsgKey> = {
  wMul: 'solver.weights.mul',
  wSmall: 'solver.weights.small',
  wMid: 'solver.weights.mid',
  wBig: 'solver.weights.big',
  wCritS: 'solver.weights.critS',
  wCritM: 'solver.weights.critM',
  wMagic2: 'solver.weights.magic2',
  wMagicOther: 'solver.weights.magicOther',
  wMutual: 'solver.weights.mutual',
};

interface Props {
  /** 算出這份結果的輸入（不是目前的設定） */
  used: Snapshot;
  /** 和目前輸入不同的條件；空 = 結果有效 */
  changed: Condition[];
  canRun: boolean;
  busy: boolean;
  onRun: () => void;
  children?: ComponentChildren;
}

/** 結果區的開頭：列出這份結果的計算條件；過期時說明哪些條件變了，並可直接重新計算。 */
export function ResultHead({ used, changed, canRun, busy, onRun, children }: Props) {
  const { t } = useT();
  const s = used.settings;
  const weights = WEIGHT_KEYS.filter((k) => s[k] !== DEFAULT_SETTINGS[k]).map((k) => `${t(WEIGHT_LABEL[k])} ${s[k]}`);
  const support = used.friends
    ? `${t('support.from.friends')} ${t('friend.count', { count: used.friends.size })}`
    : t('support.from.all');
  const rows: [Condition, string][] = [
    ['mode', t(`solver.mode.${s.mode}`)],
    ...(s.mode === '4+1' ? [['support', support] as [Condition, string]] : []),
    ['element', s.element ?? t('solver.element.any')],
    ['cardType', t(TYPE_LABEL[s.cardType])],
    ['rarity', excludedRarities(s).join('、') || t('solver.rarity.none')],
    ['rank', t(`solver.rank.${s.rank}`)],
    ['stat', s.stat === 'BAL' ? 'Balance' : s.stat],
    ['weights', weights.length > 0 ? weights.join('、') : t('result.weights.default')],
  ];

  return (
    <div class="card result-head">
      {changed.length > 0 && (
        <div class="stale">
          <div class="stale-text">
            <strong>{t('result.stale')}</strong>
            <span>{t('result.stale.changed', { list: changed.map((c) => t(CONDITION_LABEL[c])).join('、') })}</span>
          </div>
          <button type="button" class="btn" disabled={busy || !canRun} onClick={onRun}>
            {busy ? t('solver.running') : t('result.rerun')}
          </button>
        </div>
      )}
      <h3>{t('result.conditions')}</h3>
      {used.card && (
        <div class="pick-sum">
          <CardTile card={used.card} size="sm" tooltip={false} />
          <span class="pick-cap-inline">{cardLabel(used.card)}</span>
        </div>
      )}
      <dl class="conds">
        {rows.map(([k, v]) => (
          <div key={k} class={changed.includes(k) ? 'changed' : undefined}>
            <dt>{t(CONDITION_LABEL[k])}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {children}
    </div>
  );
}
