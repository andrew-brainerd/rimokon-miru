import { create } from 'zustand';
import { getWatchList, syncYoutubeWatchlist } from '@/api/watchApi';
import type { WatchListItem, WatchListResponse } from '@/types/watch';

// Shared watch collection — loaded once and refreshed after mutations, so the Watch (poster) and
// Library (management) tabs always agree.
interface WatchStore {
  data: WatchListResponse | null;
  loading: boolean;
  error: string | null;
  // Titles removed locally whose delete waits for the Undo window; reloads keep them hidden
  pendingRemoval: Set<string>;
  load: () => Promise<void>;
  patchItem: (id: string, patch: Partial<WatchListItem>) => void;
  hideItem: (id: string) => void;
  unhideItem: (id: string) => void;
}

const without = (set: Set<string>, id: string) => {
  const next = new Set(set);
  next.delete(id);
  return next;
};

// Bumped by every local change; a reload that started before one doesn't overwrite it
let generation = 0;

export const useWatchStore = create<WatchStore>((set, get) => ({
  data: null,
  loading: false,
  error: null,
  pendingRemoval: new Set(),
  load: async () => {
    // On the first load (app open), pull in newly-added "Watchlist" videos before fetching the list.
    // Best-effort and only on the initial load, so mutation-triggered refreshes stay snappy.
    const isInitial = !get().data;
    const started = generation;
    set({ loading: true });
    try {
      if (isInitial) {
        await syncYoutubeWatchlist().catch(() => {});
      }
      const data = await getWatchList();
      set(started === generation ? { data, error: null, loading: false } : { loading: false });
    } catch (e) {
      set({ error: String(e), loading: false });
    }
  },
  // Optimistic local patch (e.g. saved preferred service) so a re-cast skips the picker immediately.
  patchItem: (id, patch) => {
    generation++;
    set(state =>
      state.data
        ? { data: { ...state.data, items: state.data.items.map(i => (i.id === id ? { ...i, ...patch } : i)) } }
        : {}
    );
  },
  hideItem: id => set(state => ({ pendingRemoval: new Set(state.pendingRemoval).add(id) })),
  unhideItem: id => set(state => ({ pendingRemoval: without(state.pendingRemoval, id) }))
}));

/** The list without titles waiting on a removal; select `data` and `pendingRemoval`, then call this. */
export const visibleItems = (data: WatchListResponse | null, pendingRemoval: Set<string>): WatchListItem[] =>
  (data?.items ?? []).filter(item => !pendingRemoval.has(item.id));
