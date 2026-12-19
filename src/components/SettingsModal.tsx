import { useEffect, useState } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { useConfigStore } from '@/stores/configStore';
import { usePrefsStore } from '@/stores/prefsStore';
import { MAX_BLUR, useBackgroundStore } from '@/stores/backgroundStore';
import { getYoutubeConnection, syncYoutubeWatchlist } from '@/api/watchApi';
import { fileToDownscaledDataUrl } from '@/utils/image';
import { setGlobalHotkey as registerHotkey } from '@/api/ipc';
import { isMac } from '@/utils/platform';
import { useOverlay } from '@/hooks/useOverlay';
import { DeviceBar } from '@/components/DeviceBar';
import { SettingsGroup, SettingsRow, SettingsToggle } from '@/components/SettingsList';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

// Settings (behind the header cog): device management, the Watch-server config, viewing
// preferences, and sign out — everything that used to live inline in the header / remote tab.
export const SettingsModal = ({ open, onClose }: SettingsModalProps) => {
  const user = useAuthStore(s => s.user);
  const signOut = useAuthStore(s => s.signOut);
  const showRentalTitles = usePrefsStore(s => s.showRentalTitles);
  const setShowRentalTitles = usePrefsStore(s => s.setShowRentalTitles);
  const switchToRemoteOnCast = usePrefsStore(s => s.switchToRemoteOnCast);
  const setSwitchToRemoteOnCast = usePrefsStore(s => s.setSwitchToRemoteOnCast);
  const globalHotkey = usePrefsStore(s => s.globalHotkey);
  const setGlobalHotkey = usePrefsStore(s => s.setGlobalHotkey);
  const [hotkeyFailed, setHotkeyFailed] = useState(false);
  const toggleHotkey = async (enabled: boolean) => {
    try {
      await registerHotkey(enabled);
      setGlobalHotkey(enabled);
      setHotkeyFailed(false);
    } catch {
      setHotkeyFailed(true);
    }
  };
  const apiBase = useConfigStore(s => s.apiBase);
  const setApiBase = useConfigStore(s => s.setApiBase);
  const [serverDraft, setServerDraft] = useState(apiBase);

  const saveServer = () => {
    setApiBase(serverDraft);
    // Saving an empty address restores the default, so show what was stored
    setServerDraft(useConfigStore.getState().apiBase);
  };

  const bgImage = useBackgroundStore(s => s.image);
  const blur = useBackgroundStore(s => s.blur);
  const setBgImage = useBackgroundStore(s => s.setImage);
  const setBlur = useBackgroundStore(s => s.setBlur);
  const clearBg = useBackgroundStore(s => s.clear);
  const [bgBusy, setBgBusy] = useState(false);

  const handleBgFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBgBusy(true);
    try {
      setBgImage(await fileToDownscaledDataUrl(file));
    } catch {
      // ignore — a bad/unsupported image just leaves the current background
    } finally {
      setBgBusy(false);
    }
  };

  const [ytConnected, setYtConnected] = useState<boolean | null>(null);
  const [ytSyncing, setYtSyncing] = useState(false);
  const [ytMsg, setYtMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setYtMsg(null);
    let cancelled = false;
    getYoutubeConnection()
      .then(r => !cancelled && setYtConnected(r.connected))
      .catch(() => !cancelled && setYtConnected(false));
    return () => {
      cancelled = true;
    };
  }, [open]);

  const syncYoutube = async () => {
    setYtSyncing(true);
    setYtMsg(null);
    try {
      const result = await syncYoutubeWatchlist();
      if (result.connected === false) {
        setYtConnected(false);
      } else if (result.playlistFound === false) {
        setYtMsg('No YouTube playlist named “Watchlist” found.');
      } else {
        setYtMsg(
          result.imported > 0
            ? `Imported ${result.imported} new video${result.imported === 1 ? '' : 's'}.`
            : 'Up to date.'
        );
      }
    } catch {
      setYtMsg('Sync failed. Please try again.');
    } finally {
      setYtSyncing(false);
    }
  };

  useOverlay(open, onClose);

  if (!open) return null;

  const serverChanged = serverDraft.trim() !== apiBase;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
        className="flex h-[min(94dvh,calc(100dvh-env(safe-area-inset-top)-0.5rem))] w-full flex-col overflow-hidden rounded-t-2xl bg-surface sm:h-auto sm:max-h-[92vh] sm:max-w-md sm:rounded-2xl sm:border sm:border-line"
        onClick={e => e.stopPropagation()}
      >
        <header className="relative flex h-14 shrink-0 items-center justify-center">
          <h2 className="text-[17px] font-semibold text-fg">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            className="absolute right-2 min-h-11 px-3 text-[17px] font-semibold text-link"
          >
            Done
          </button>
        </header>

        <div
          className="min-h-0 flex-1 overflow-y-auto px-4"
          style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 1.5rem)' }}
        >
          <DeviceBar />

          <SettingsGroup title="Preferences" footer="Titles only available to rent or buy, not on any subscription.">
            <SettingsToggle
              label="Show titles that require rental"
              checked={showRentalTitles}
              onChange={setShowRentalTitles}
            />
          </SettingsGroup>
          <SettingsGroup footer="Jumps to the Remote tab when you cast, to see now-playing and controls.">
            <SettingsToggle
              label="Switch to Remote after casting"
              checked={switchToRemoteOnCast}
              onChange={setSwitchToRemoteOnCast}
            />
          </SettingsGroup>
          {isMac && (
            <SettingsGroup
              footer={
                hotkeyFailed ? (
                  <span className="text-danger">Couldn&apos;t set the shortcut. Another app may be using it.</span>
                ) : (
                  'Works from any app.'
                )
              }
            >
              <SettingsToggle
                label="Open the menu bar remote with ⌃⌥R"
                checked={globalHotkey}
                onChange={enabled => void toggleHotkey(enabled)}
              />
            </SettingsGroup>
          )}

          <SettingsGroup title="Background">
            <label className="flex min-h-12 cursor-pointer items-center gap-3 px-4 py-2 active:bg-line">
              <span className="flex-1 text-base text-link">
                {bgBusy ? 'Processing…' : bgImage ? 'Change Image' : 'Choose Image'}
              </span>
              {bgImage && (
                <span
                  className="h-9 w-9 shrink-0 rounded-md bg-cover bg-center"
                  style={{ backgroundImage: `url(${bgImage})` }}
                />
              )}
              <input type="file" accept="image/*" onChange={handleBgFile} className="hidden" />
            </label>
            {bgImage && (
              <label className="flex min-h-12 items-center gap-4 px-4 py-2 text-base text-fg">
                Blur
                <input
                  type="range"
                  min={0}
                  max={MAX_BLUR}
                  value={blur}
                  onChange={e => setBlur(Number(e.target.value))}
                  className="min-w-0 flex-1 accent-accent"
                />
                <span className="w-10 text-right text-muted">{blur}px</span>
              </label>
            )}
            {bgImage && <SettingsRow label="Remove Image" tone="danger" onClick={clearBg} />}
          </SettingsGroup>

          <SettingsGroup
            title="YouTube"
            footer={
              ytConnected === null
                ? null
                : ytConnected
                  ? (ytMsg ?? 'Your Watchlist playlist syncs into your library automatically on open.')
                  : 'Connect your YouTube account on the web at brainerd.dev/watch to import your Watchlist playlist.'
            }
          >
            <SettingsRow
              label="Account"
              trailing={
                <span className="text-base text-muted">
                  {ytConnected === null ? 'Checking…' : ytConnected ? 'Connected' : 'Not connected'}
                </span>
              }
            />
            {ytConnected && (
              <SettingsRow
                label={ytSyncing ? 'Syncing…' : 'Sync Now'}
                tone="action"
                onClick={() => void syncYoutube()}
                disabled={ytSyncing}
              />
            )}
          </SettingsGroup>

          <SettingsGroup title="Watch server" footer="On a phone, set this to your Mac's LAN IP or the production API.">
            <form
              className="flex items-center gap-3 px-4"
              onSubmit={e => {
                e.preventDefault();
                saveServer();
              }}
            >
              <input
                value={serverDraft}
                onChange={e => setServerDraft(e.target.value)}
                aria-label="Watch server"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className="min-h-12 min-w-0 flex-1 bg-transparent text-base text-fg"
              />
              {serverChanged && (
                <button type="submit" className="min-h-11 text-base text-link">
                  Save
                </button>
              )}
            </form>
          </SettingsGroup>

          <SettingsGroup title="Account">
            {user?.email && <SettingsRow label={user.email} />}
            <SettingsRow
              label="Sign Out"
              tone="danger"
              onClick={() => {
                void signOut();
                onClose();
              }}
            />
          </SettingsGroup>
        </div>
      </div>
    </div>
  );
};
