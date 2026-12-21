import { useCallback, useEffect, useRef, useState } from 'react';
import { isTauri } from '@tauri-apps/api/core';
import { useAuthStore } from '@/stores/authStore';
import { useWatchStore } from '@/stores/watchStore';
import { useServicesStore } from '@/stores/servicesStore';
import { useDeviceStore } from '@/stores/deviceStore';
import { useBackgroundStore } from '@/stores/backgroundStore';
import { useNavStore, type TabId } from '@/stores/navStore';
import { useMenuActions } from '@/hooks/useMenuActions';
import { useOrientation } from '@/hooks/useOrientation';
import { useCoverFlow } from '@/hooks/useCoverFlow';
import { useKeyboardRemote } from '@/hooks/useKeyboardRemote';
import { useStoreSync } from '@/hooks/useStoreSync';
import { useWideLayout } from '@/hooks/useWideLayout';
import { setGlobalHotkey } from '@/api/ipc';
import { usePrefsStore } from '@/stores/prefsStore';
import { isMac, isMobile } from '@/utils/platform';
import { BottomTabBar } from '@/components/BottomTabBar';
import { Login } from '@/components/Login';
import { WatchView } from '@/components/WatchView';
import { FavoritesView } from '@/components/FavoritesView';
import { LibraryView } from '@/components/LibraryView';
import { ShortcutsView } from '@/components/ShortcutsView';
import { PowerButton } from '@/components/Remote';
import { RemoteTab } from '@/components/RemoteTab';
import { DeviceSwitcher } from '@/components/DeviceSwitcher';
import { DetailSheet } from '@/components/DetailSheet';
import { TrailerModal } from '@/components/TrailerModal';
import { SettingsModal } from '@/components/SettingsModal';
import { Background } from '@/components/Background';
import { UndoToast } from '@/components/UndoToast';

const TABS: { id: TabId; label: string }[] = [
  { id: 'remote', label: 'Remote' },
  { id: 'watch', label: 'Watch' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'library', label: 'Library' },
  { id: 'shortcuts', label: 'Shortcuts' }
];

export const App = () => {
  const { user, ready } = useAuthStore();
  const load = useWatchStore(s => s.load);
  const loadServices = useServicesStore(s => s.load);
  // Stable selector (returns the stored array ref or undefined) — deriving the count outside avoids the
  // new-array-every-render trap that loops useSyncExternalStore.
  const watchItems = useWatchStore(s => s.data?.items);
  const orientation = useOrientation();
  // Remote is the default view (quickest to reach); the watchlist loads in the background below.
  // A wide desktop window keeps the remote in a side panel, so its tab is dropped there.
  const wide = useWideLayout();
  const navTab = useNavStore(s => s.tab);
  const contentTab = useNavStore(s => s.contentTab);
  const tab = wide ? contentTab : navTab;
  const setTab = useNavStore(s => s.setTab);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const lastFocusSyncRef = useRef(0);
  const openSettings = useCallback(() => setSettingsOpen(true), []);
  useMenuActions(openSettings);
  useStoreSync();

  useEffect(() => {
    if (isMac && isTauri() && usePrefsStore.getState().globalHotkey) setGlobalHotkey(true).catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      load();
      loadServices();
      // Pull the account's saved devices + custom background so they appear on this client too.
      void useDeviceStore.getState().syncFromBackend();
      void useBackgroundStore.getState().syncFromBackend();
    }
  }, [user, load, loadServices]);

  // Re-pull the saved devices + background when the app regains focus (iOS foreground / desktop window
  // focus), so a change made on another client shows up without needing a fresh launch. Throttled so rapid
  // focus toggles (e.g. desktop alt-tabbing) don't spam the endpoint.
  useEffect(() => {
    if (!user) return;
    const maybeSync = () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - lastFocusSyncRef.current < 2000) return;
      lastFocusSyncRef.current = now;
      void useDeviceStore.getState().syncFromBackend();
      void useBackgroundStore.getState().syncFromBackend();
    };
    document.addEventListener('visibilitychange', maybeSync);
    window.addEventListener('focus', maybeSync);
    return () => {
      document.removeEventListener('visibilitychange', maybeSync);
      window.removeEventListener('focus', maybeSync);
    };
  }, [user]);

  // Landscape Cover Flow is a focused, full-screen browse mode: hide the app chrome (rotate back to
  // portrait to switch tabs). Mobile only — on desktop the "landscape" is just a wide window and hiding
  // the nav would be surprising. Only when there are titles to show, else the nav would be trapped.
  const hasWatchCovers = !!watchItems?.some(i => i.status === 'watching' || i.status === 'watchlist');
  const hasFavorites = !!watchItems?.some(i => i.favorite);
  const coverTab = (tab === 'watch' && hasWatchCovers) || (tab === 'favorites' && hasFavorites);
  const coverFlow = useCoverFlow();
  const activeIp = useDeviceStore(s => s.devices.find(d => d.id === s.activeId)?.ip);
  // Only while the on-screen remote is showing, so it's clear where the keys go
  const keyboardRemote = !isMobile && !!user && (wide || tab === 'remote');
  useKeyboardRemote({ ip: keyboardRemote ? activeIp : undefined, dpad: !(coverFlow && coverTab) });
  const immersive = isMobile && orientation === 'landscape' && coverTab;
  const bottomTabs = !wide && !immersive;

  if (!ready) {
    return <div className="flex min-h-full items-center justify-center text-sm text-subtle">Loading…</div>;
  }

  if (!user) {
    return <Login />;
  }

  return (
    <>
      <Background />
      <div
        className={`relative z-10 mx-auto flex h-full flex-col ${isMobile && orientation === 'portrait' ? 'max-w-md' : 'w-full'}`}
        style={{
          paddingTop: 'env(safe-area-inset-top)',
          paddingBottom: bottomTabs ? 0 : 'env(safe-area-inset-bottom)',
          paddingLeft: 'env(safe-area-inset-left)',
          paddingRight: 'env(safe-area-inset-right)'
        }}
      >
        {!immersive && (
          <header className={`flex items-center justify-between px-4 pt-3 ${wide ? 'pb-2' : ''}`}>
            <div className="flex min-w-0 items-center gap-1">
              <DeviceSwitcher onManage={() => setSettingsOpen(true)} />
              {activeIp && (wide || tab === 'remote') && <PowerButton ip={activeIp} />}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Settings"
                onClick={() => setSettingsOpen(true)}
                className="-mr-3 flex h-11 w-11 items-center justify-center text-subtle transition-colors hover:text-muted"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
              </button>
            </div>
          </header>
        )}

        <div className="flex min-h-0 flex-1">
          <div className="flex min-w-0 flex-1 flex-col">
            {wide && (
              <nav
                role="tablist"
                className="no-scrollbar flex shrink-0 gap-1 overflow-x-auto overflow-y-hidden border-b border-line px-4"
              >
                {TABS.filter(t => t.id !== 'remote').map(t => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.id}
                    onClick={() => setTab(t.id)}
                    className={`-mb-px shrink-0 whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
                      tab === t.id
                        ? 'border-accent text-fg'
                        : 'border-transparent text-subtle hover:text-muted'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </nav>
            )}

            <main className={`min-h-0 flex-1 overflow-y-auto overscroll-y-contain ${immersive ? 'p-2' : wide ? 'p-4' : 'px-4 pb-4 pt-2'}`}>
              {tab === 'remote' ? (
                <RemoteTab />
              ) : tab === 'watch' ? (
                <WatchView />
              ) : tab === 'favorites' ? (
                <FavoritesView />
              ) : tab === 'library' ? (
                <LibraryView />
              ) : (
                <ShortcutsView />
              )}
            </main>
          </div>
          {wide && (
            <aside aria-label="Remote" className="w-80 shrink-0 overflow-y-auto overscroll-y-contain border-l border-line p-4">
              <RemoteTab />
            </aside>
          )}
        </div>

        {bottomTabs && <BottomTabBar tabs={TABS} active={tab} onSelect={setTab} />}

        <DetailSheet />
        <UndoToast aboveTabs={bottomTabs} />
        <TrailerModal />
        <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      </div>
    </>
  );
};
