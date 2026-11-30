import { removeFromWatch, updateWatchItem } from '@/api/watchApi';
import { useToastStore } from '@/stores/toastStore';
import { useWatchStore } from '@/stores/watchStore';
import { errorFeedback, successFeedback } from '@/utils/haptics';
import { WATCH_STATUS_LABELS } from '@/utils/watch';
import type { SeriesProgress, WatchListItem, WatchStatus } from '@/types/watch';

// Title mutations shared by the detail sheet and the cast modal: optimistic, rolled back on failure,
// and status changes and removals offer Undo (watch spec W-E4).

const titleOf = (item: WatchListItem) => item.media?.title ?? item.id;
const reason = (e: unknown) => (e instanceof Error ? e.message : String(e));
const store = () => useWatchStore.getState();
const toast = (message: string, undo?: () => void, commit?: () => void) =>
  useToastStore.getState().show({ message, undo, commit });

type Change = { status?: WatchStatus; progress?: Pick<SeriesProgress, 'season' | 'episode'>; favorite?: boolean };

const save = async (item: WatchListItem, change: Change): Promise<boolean> => {
  const previous = { status: item.status, progress: item.progress, favorite: item.favorite };
  store().patchItem(item.id, change);
  try {
    await updateWatchItem(item.id, change);
    void store().load();
    return true;
  } catch (e) {
    store().patchItem(item.id, previous);
    errorFeedback();
    toast(`Couldn’t update “${titleOf(item)}”: ${reason(e)}`);
    return false;
  }
};

const offerStatusUndo = (item: WatchListItem, previous: WatchStatus, next: WatchStatus) =>
  toast(`Moved “${titleOf(item)}” to ${WATCH_STATUS_LABELS[next]}`, () => {
    void save({ ...item, status: next }, { status: previous });
  });

export const setStatus = async (item: WatchListItem, status: WatchStatus) => {
  if (status === item.status) return;
  if (await save(item, { status })) {
    if (status === 'completed') successFeedback();
    offerStatusUndo(item, item.status, status);
  }
};

// Logging an episode starts a Watchlist title
export const setProgress = async (item: WatchListItem, progress: Pick<SeriesProgress, 'season' | 'episode'>) => {
  const starts = item.status === 'watchlist';
  if ((await save(item, starts ? { progress, status: 'watching' } : { progress })) && starts) {
    offerStatusUndo(item, 'watchlist', 'watching');
  }
};

export const toggleFavorite = (item: WatchListItem) => void save(item, { favorite: !item.favorite });

// Hidden at once; the delete runs when the Undo window closes
export const removeItem = (item: WatchListItem) => {
  store().hideItem(item.id);
  toast(
    `Removed “${titleOf(item)}”`,
    () => store().unhideItem(item.id),
    async () => {
      try {
        await removeFromWatch(item.id);
        await store().load();
      } catch (e) {
        toast(`Couldn’t remove “${titleOf(item)}”: ${reason(e)}`);
      }
      store().unhideItem(item.id);
    }
  );
};
