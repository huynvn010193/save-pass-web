'use client';

import { useEffect } from 'react';

export default function ScrollbarAutohide() {
  useEffect(() => {
    const timers = new Map<Element, ReturnType<typeof setTimeout>>();
    function onScroll(event: Event) {
      const target = event.target === document ? document.documentElement : event.target;
      if (!(target instanceof Element)) return;
      clearTimeout(timers.get(target));
      target.classList.add('is-scrolling');
      timers.set(
        target,
        setTimeout(() => {
          target.classList.remove('is-scrolling');
          timers.delete(target);
        }, 700),
      );
    }
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => {
      document.removeEventListener('scroll', onScroll, true);
      timers.forEach((timer, element) => {
        clearTimeout(timer);
        element.classList.remove('is-scrolling');
      });
    };
  }, []);

  return null;
}
