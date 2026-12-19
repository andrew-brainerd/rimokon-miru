import { rokuKeypress, rokuLaunch } from '@/api/ipc';
import { markWatchItemCast, updateWatchItem } from '@/api/watchApi';
import { useCastTitleStore } from '@/stores/castTitleStore';
import type { SavedDevice } from '@/stores/deviceStore';
import { useNavStore } from '@/stores/navStore';
import { usePrefsStore } from '@/stores/prefsStore';
import { useWatchStore } from '@/stores/watchStore';
import { PROFILE_GATE_APPS, type CastOption } from '@/utils/roku';
import { statusAfterCast } from '@/utils/watch';
import type { WatchListItem } from '@/types/watch';

// Prime/Disney show a profile picker on launch; after casting we wait this long, then press Select to
// pick the highlighted default profile so the deep link continues. Tuned on-device.
const PROFILE_SELECT_DELAY_MS = 6000;

// Remembered on the account, so later casts of this title use the same service
export const setPreferredService = (item: WatchListItem, serviceId: string) => {
  useWatchStore.getState().patchItem(item.id, { preferredService: serviceId });
  updateWatchItem(item.id, { preferredService: serviceId }).catch(() => {});
};

export const castTitle = (item: WatchListItem, { roku }: CastOption, { ip }: SavedDevice) => {
  if (!roku.channelId) return;
  // Remember what we cast so now-playing can show the real title (the Roku doesn't report it).
  useCastTitleStore.getState().setCastTitle(ip, item.media?.title ?? item.id, roku.channelId);
  // Stamp the cast for the "Last watched" sort: locally first so the order updates immediately, then on
  // the account so the other clients agree. The server also starts a Watchlist title (watch spec W-E1).
  useWatchStore.getState().patchItem(item.id, { lastCastAt: Date.now(), status: statusAfterCast(item.status) });
  markWatchItemCast(item.id).catch(() => {});
  if (roku.contentId) {
    rokuLaunch(ip, roku.channelId, roku.contentId, roku.mediaType).catch(() => {});
  } else {
    // Launch-only: open the app to its home screen (no contentId → the app doesn't try to play).
    rokuLaunch(ip, roku.channelId).catch(() => {});
  }
  if (PROFILE_GATE_APPS.has(roku.app)) {
    setTimeout(() => rokuKeypress(ip, 'Select').catch(() => {}), PROFILE_SELECT_DELAY_MS);
  }
  if (usePrefsStore.getState().switchToRemoteOnCast) useNavStore.getState().setTab('remote');
};
