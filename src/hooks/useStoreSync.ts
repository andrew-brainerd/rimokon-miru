import { useEffect } from 'react';
import { useCastTitleStore } from '@/stores/castTitleStore';
import { useDeviceStore } from '@/stores/deviceStore';

// The main window and the menu bar remote each hold their own copy of these stores; re-read the saved
// state whenever the other window may have changed it.
export const useStoreSync = (): void => {
  useEffect(() => {
    const sync = () => {
      void useDeviceStore.persist.rehydrate();
      void useCastTitleStore.persist.rehydrate();
    };
    window.addEventListener('storage', sync);
    window.addEventListener('focus', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('focus', sync);
    };
  }, []);
};
