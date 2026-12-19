import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_WATCH_SORT, naturalAsc, type WatchSortKey } from '@/utils/watchSort';

// Local user preferences (device-scoped, persisted).
interface PrefsState {
  // Hide a title's add-on cast option (e.g. Prime → Crunchyroll add-on) when the required add-on is a
  // service the user already subscribes to directly — no point routing through the add-on.
  hideOwnedAddons: boolean;
  setHideOwnedAddons: (value: boolean) => void;
  // Show titles that are only available to rent or buy (not included in any subscription).
  showRentalTitles: boolean;
  setShowRentalTitles: (value: boolean) => void;
  // After confirming a cast, jump to the Remote tab (to see now-playing / control playback).
  switchToRemoteOnCast: boolean;
  setSwitchToRemoteOnCast: (value: boolean) => void;
  // Browse covers as Cover Flow instead of a poster grid (desktop only; phones use rotation).
  desktopCoverFlow: boolean;
  setDesktopCoverFlow: (value: boolean) => void;
  // System-wide shortcut that opens the Mac menu bar remote.
  globalHotkey: boolean;
  setGlobalHotkey: (value: boolean) => void;
  // Ordering of the Watch tab's covers. Picking a sort resets it to that sort's natural direction.
  watchSortKey: WatchSortKey;
  watchSortAsc: boolean;
  setWatchSort: (key: WatchSortKey) => void;
  toggleWatchSortDir: () => void;
}

export const usePrefsStore = create<PrefsState>()(
  persist(
    (set, get) => ({
      hideOwnedAddons: true,
      setHideOwnedAddons: hideOwnedAddons => set({ hideOwnedAddons }),
      showRentalTitles: true,
      setShowRentalTitles: showRentalTitles => set({ showRentalTitles }),
      switchToRemoteOnCast: true,
      setSwitchToRemoteOnCast: switchToRemoteOnCast => set({ switchToRemoteOnCast }),
      desktopCoverFlow: false,
      setDesktopCoverFlow: desktopCoverFlow => set({ desktopCoverFlow }),
      globalHotkey: false,
      setGlobalHotkey: globalHotkey => set({ globalHotkey }),
      watchSortKey: DEFAULT_WATCH_SORT,
      watchSortAsc: naturalAsc(DEFAULT_WATCH_SORT),
      setWatchSort: watchSortKey => set({ watchSortKey, watchSortAsc: naturalAsc(watchSortKey) }),
      toggleWatchSortDir: () => set({ watchSortAsc: !get().watchSortAsc })
    }),
    { name: 'rimokon-miru-prefs' }
  )
);
