import { useEffect } from 'react';

function findVerticallyScrollableAncestor(startEl: EventTarget | null): HTMLElement | null {
  let node = startEl instanceof HTMLElement ? startEl : null;
  while (node && node !== document.body && node !== document.documentElement) {
    const style = window.getComputedStyle(node);
    const oy = style.overflowY;
    if ((oy === 'auto' || oy === 'scroll') && node.scrollHeight > node.clientHeight + 2) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

function isInteractiveScrollSkipTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[data-no-rotated-scroll]'));
}

/**
 * Non-interfering touch-scroll fallback for CSS-rotated portrait-to-landscape mode
 * (`.landscape-stage.force-landscape` with `transform: rotate(90deg) translateY(-100%)`).
 *
 * When native browser scrolling works inside the rotated layer, this hook detects it on the
 * first move and yields completely. If a mobile browser's compositor ignores rotated touch drags,
 * this hook seamlessly maps physical X drags into visual vertical `scrollTop` on the active
 * scrollable container (main workspace, sidebar, or any open modal body).
 */
export function useRotatedTouchScrollAssist(enabled: boolean): void {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    const mq = window.matchMedia('(orientation: portrait) and (max-width: 900px)');
    let scroller: HTMLElement | null = null;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let startScrollTop = 0;
    let lastSetScrollTop = 0;
    let mode: 'idle' | 'detecting' | 'native' | 'assist' = 'idle';

    const onTouchStart = (e: TouchEvent) => {
      if (!mq.matches || e.touches.length !== 1) {
        mode = 'idle';
        scroller = null;
        return;
      }
      if (isInteractiveScrollSkipTarget(e.target)) {
        mode = 'idle';
        scroller = null;
        return;
      }
      const target = findVerticallyScrollableAncestor(e.target);
      if (!target) {
        mode = 'idle';
        scroller = null;
        return;
      }
      scroller = target;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      lastX = startX;
      startScrollTop = target.scrollTop;
      lastSetScrollTop = startScrollTop;
      mode = 'detecting';
    };

    const onTouchMove = (e: TouchEvent) => {
      if (mode === 'idle' || mode === 'native' || !scroller || e.touches.length !== 1) return;

      const curX = e.touches[0].clientX;
      const curY = e.touches[0].clientY;
      const totalDx = curX - startX;
      const totalDy = curY - startY;

      if (mode === 'detecting') {
        if (Math.abs(totalDx) < 14 && Math.abs(totalDy) < 14) return;

        // If native scrolling already moved scrollTop, yield completely to native compositor
        if (Math.abs(scroller.scrollTop - startScrollTop) > 1) {
          mode = 'native';
          return;
        }

        // Physical X drag corresponds to visual vertical scroll under rotate(90deg)
        if (Math.abs(totalDx) > Math.abs(totalDy)) {
          mode = 'assist';
          lastSetScrollTop = scroller.scrollTop;
        } else {
          mode = 'native';
          return;
        }
      }

      if (mode === 'assist') {
        // If native compositor started scrolling on its own after touch slop, yield immediately
        if (Math.abs(scroller.scrollTop - lastSetScrollTop) > 1.5) {
          mode = 'native';
          return;
        }
        // Under rotate(90deg) translateY(-100%), dragging toward the right edge of the portrait screen
        // (+X) moves visually upward, scrolling content downward (+scrollTop).
        const stepDx = curX - lastX;
        lastX = curX;
        if (stepDx !== 0) {
          scroller.scrollTop += stepDx;
          lastSetScrollTop = scroller.scrollTop;
        }
      }
    };

    const onTouchEnd = () => {
      mode = 'idle';
      scroller = null;
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [enabled]);
}
