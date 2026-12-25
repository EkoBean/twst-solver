import { useLayoutEffect, useRef, useState } from 'preact/hooks';

const PAD = 8;

/** 提示框顯示後量一次位置：左右超出畫面就平移，上方放不下就改放下方。CardTile 與 TargetButton 共用。 */
export function useTipPosition(show: boolean) {
  const tipRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ dx: 0, below: false });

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

  return { tipRef, tipClass: `tip${pos.below ? ' below' : ''}`, tipStyle: { '--dx': `${pos.dx}px` } };
}
