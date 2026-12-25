import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';

const PAD = 8;

/**
 * 提示框的開關與位置，CardTile 與 TargetButton 共用。
 * 觸控沒有「滑過」，瀏覽器補發的滑鼠事件也不可靠，所以分開處理：
 * 滑鼠用 pointerenter / pointerleave，觸控由元件在點擊時呼叫 toggle，點外面或按 Esc 關閉。
 */
export function useTip(enabled = true) {
  const [show, setShow] = useState(false);
  const [pos, setPos] = useState({ dx: 0, below: false });
  const hostRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);

  // 顯示後量一次位置：左右超出畫面就平移，上方放不下就改放下方
  useLayoutEffect(() => {
    if (!show || !tipRef.current) {
      setPos({ dx: 0, below: false });
      return;
    }
    const r = tipRef.current.getBoundingClientRect();
    // 不用 window.innerWidth：手機瀏覽器在內容超出右緣時會把它一起撐大，算出來的位移就不夠
    const width = document.documentElement.clientWidth;
    let dx = 0;
    if (r.left < PAD) dx = PAD - r.left;
    else if (r.right > width - PAD) dx = width - PAD - r.right;
    setPos({ dx, below: r.top < PAD });
  }, [show]);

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

  const open = () => enabled && setShow(true);
  const close = () => setShow(false);

  return {
    show,
    open,
    close,
    /** 滑鼠點擊時提示框已經因滑過而顯示，不該反而關掉；觸控與鍵盤則是切換 */
    toggle: (e: Event) => ((e as PointerEvent).pointerType === 'mouse' || !show ? open() : close()),
    hostRef,
    hoverProps: {
      onPointerEnter: (e: PointerEvent) => e.pointerType === 'mouse' && open(),
      onPointerLeave: (e: PointerEvent) => e.pointerType === 'mouse' && close(),
    },
    tipRef,
    tipClass: `tip${pos.below ? ' below' : ''}`,
    tipStyle: { '--dx': `${pos.dx}px` },
  };
}
