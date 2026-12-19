import { useEffect, useState } from 'react';
import { isMobile } from '@/utils/platform';

const WIDE = '(min-width: 820px)';

// True when a desktop window has room for the remote beside the content. Always false on mobile, where a
// landscape phone can be just as wide.
export const useWideLayout = (): boolean => {
  const [wide, setWide] = useState(() => !isMobile && window.matchMedia(WIDE).matches);

  useEffect(() => {
    if (isMobile) return;
    const mq = window.matchMedia(WIDE);
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return wide;
};
