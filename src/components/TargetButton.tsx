import { useEffect, useRef, useState } from 'preact/hooks';
import type { TargetInfo } from '../explain';
import { useT } from '../i18n';
import type { Card } from '../types';
import { TargetAvatar } from './TargetAvatar';
import { useTipPosition } from './useTipPosition';

interface Props {
  target: TargetInfo;
  /** 隊上同角色的卡；undefined = 這個角色不在隊上 */
  teamCard?: Card;
}

/**
 * 隊伍明細裡的對象頭像，可看技能與是否成立。
 * 觸控沒有「滑過」，而 iOS Safari 點按鈕也不會給它焦點，所以不能只靠 hover / focus：
 * 滑鼠滑過、鍵盤聚焦、點擊三條路各自處理，點外面或按 Esc 關閉。
 */
export function TargetButton({ target, teamCard }: Props) {
  const { t } = useT();
  const [show, setShow] = useState(false);
  const hostRef = useRef<HTMLSpanElement>(null);
  const { tipRef, tipClass, tipStyle } = useTipPosition(show);

  useEffect(() => {
    if (!show) return;
    const onDown = (e: PointerEvent) => {
      if (!hostRef.current?.contains(e.target as Node)) setShow(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShow(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [show]);

  const skill = target.skill || t('team.target.noSkill');
  const status = [
    target.isDuo && t('team.target.duo'),
    t(teamCard ? 'team.target.in' : 'team.target.out'),
    target.score > 0 && t('team.target.score', { n: target.score }),
    // 在隊上、有技能，卻沒有分數：無効、ダメージUP 等不計分的效果
    teamCard && target.skill && target.score === 0 && t('team.target.noScore'),
  ]
    .filter(Boolean)
    .join('・');

  return (
    <span
      ref={hostRef}
      class={`target-host${show ? ' open' : ''}`}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setShow(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setShow(false)}
    >
      <button
        type="button"
        class="target-btn"
        aria-label={`${target.chara}、${skill}、${status}`}
        onFocus={(e) => e.currentTarget.matches(':focus-visible') && setShow(true)}
        onBlur={() => setShow(false)}
        onClick={(e) => {
          // 滑鼠滑過時已經顯示，點下去不該反而關掉；觸控與鍵盤則是切換
          const mouse = (e as unknown as PointerEvent).pointerType === 'mouse';
          setShow(mouse || !show);
        }}
      >
        <TargetAvatar
          chara={target.chara}
          lit={target.lit}
          card={target.lit ? teamCard : undefined}
          flag={target.isDuo ? t('tip.duoFlag') : undefined}
          sub={target.score > 0 ? `+${target.score}` : undefined}
          nativeTitle={false}
        />
      </button>
      {show && (
        // 內容已經在按鈕的 aria-label 裡，不讓讀屏重複唸
        <div ref={tipRef} class={tipClass} style={tipStyle} aria-hidden="true">
          <div class="tip-title">{target.chara}</div>
          <div class="tip-skill">{skill}</div>
          <div class="tip-status">{status}</div>
        </div>
      )}
    </span>
  );
}
