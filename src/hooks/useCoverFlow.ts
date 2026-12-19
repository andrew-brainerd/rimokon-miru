import { useOrientation } from '@/hooks/useOrientation';
import { usePrefsStore } from '@/stores/prefsStore';
import { isMobile } from '@/utils/platform';

// Phones switch to Cover Flow by rotating; a desktop window is nearly always "landscape", so there it's a
// saved choice instead.
export const useCoverFlow = (): boolean => {
  const orientation = useOrientation();
  const desktopCoverFlow = usePrefsStore(s => s.desktopCoverFlow);
  return isMobile ? orientation === 'landscape' : desktopCoverFlow;
};
