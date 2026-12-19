import { useEffect } from 'react';
import { isTauri } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { useNavStore, type TabId } from '@/stores/navStore';

// Mac menu bar commands (src-tauri/src/mac.rs): a tab id or "settings"
export const useMenuActions = (onSettings: () => void): void => {
  useEffect(() => {
    if (!isTauri()) return;
    const unlisten = listen<TabId | 'settings'>('menu-action', ({ payload }) => {
      if (payload === 'settings') onSettings();
      else useNavStore.getState().setTab(payload);
    });
    return () => {
      void unlisten.then(stop => stop());
    };
  }, [onSettings]);
};
