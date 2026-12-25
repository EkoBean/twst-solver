import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';

interface Props {
  open: boolean;
  /** 展開狀態下換內容時給不同的值，高度會從舊內容平滑過渡到新內容 */
  contentKey?: string;
  children: ComponentChildren;
}

const DURATION = 180;

/** 展開／收合的高度動畫。動畫期間才 overflow:hidden，平常不裁切，tooltip 才不會被切掉。 */
export function Expand({ open, contentKey, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  // 收合動畫期間外面可能已經不提供內容，沿用最後一次的內容
  const last = useRef(children);
  if (open) last.current = children;
  // 上一個狀態結束時的高度，作為下一段動畫的起點
  const height = useRef(0);
  const first = useRef(true);

  useLayoutEffect(() => {
    const el = ref.current;
    const initial = first.current;
    first.current = false;
    if (!el) return;
    const from = height.current;
    const to = open ? el.offsetHeight : 0;
    height.current = to;
    if (initial || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (!open) setMounted(false);
      return;
    }
    el.style.overflow = 'hidden';
    const anim = el.animate([{ height: `${from}px` }, { height: `${to}px` }], {
      duration: DURATION,
      easing: 'ease-out',
      fill: open ? 'none' : 'forwards', // 收合後到卸載之前維持高度 0，避免閃一下
    });
    anim.onfinish = () => {
      el.style.overflow = '';
      if (!open) setMounted(false);
    };
    return () => {
      // 動畫途中又切換：從當下的高度接續
      if (anim.playState === 'running') height.current = el.offsetHeight;
      anim.cancel();
      el.style.overflow = '';
    };
  }, [open, contentKey]);

  return mounted ? <div ref={ref} class="expand">{last.current}</div> : null;
}
