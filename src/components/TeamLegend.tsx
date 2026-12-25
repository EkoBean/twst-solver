import { useT } from '../i18n';

/** 隊伍詳細的圖例：說明亮暗、旗幟與分數。樣本沿用實際的樣式，改樣式時圖例會跟著變。 */
export function TeamLegend() {
  const { t } = useT();
  return (
    <div class="legend">
      <p>{t('team.legend.intro')}</p>
      <ul>
        <li><span class="tile legend-tile rare-SSR lit" aria-hidden="true" />{t('team.legend.lit')}</li>
        <li><span class="tile legend-tile rare-SSR dim" aria-hidden="true" />{t('team.legend.dim')}</li>
        <li><span class="target-flag" aria-hidden="true">{t('tip.duoFlag')}</span>{t('team.legend.flag')}</li>
        <li><span class="target-sub" aria-hidden="true">+2</span>{t('team.legend.score')}</li>
      </ul>
    </div>
  );
}
