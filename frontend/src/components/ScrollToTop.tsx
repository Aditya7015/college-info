'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

/**
 * Resets scroll position to top on forward route transitions while
 * preserving browser scroll restoration on back/forward (popstate).
 */
export function ScrollToTop() {
  const pathname = usePathname();
  const isPopState = useRef(false);
  const prevPathname = useRef(pathname);

  useEffect(() => {
    const onPopState = () => {
      isPopState.current = true;
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (prevPathname.current !== pathname) {
      if (!isPopState.current) {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      }
      isPopState.current = false;
      prevPathname.current = pathname;
    }
  }, [pathname]);

  return null;
}
