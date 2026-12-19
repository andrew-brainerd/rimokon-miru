import { useMemo } from 'react';
import { useWatchStore, visibleItems } from '@/stores/watchStore';
import { usePrefsStore } from '@/stores/prefsStore';
import { requiresRental } from '@/utils/roku';
import { sortWatchItems, WATCH_SORTS, type WatchSortKey } from '@/utils/watchSort';
import { MediaBrowse } from '@/components/MediaBrowse';
import type { WatchStatus } from '@/types/watch';

// The "want to watch / watching now" set — the active watchlist, minus the completed/dropped archive.
const SHOWN_STATUSES: WatchStatus[] = ['watching', 'watchlist'];

export const WatchView = () => {
  const { data, loading, error, pendingRemoval } = useWatchStore();
  const showRentalTitles = usePrefsStore(s => s.showRentalTitles);
  const sortKey = usePrefsStore(s => s.watchSortKey);
  const sortAsc = usePrefsStore(s => s.watchSortAsc);
  const setWatchSort = usePrefsStore(s => s.setWatchSort);
  const toggleWatchSortDir = usePrefsStore(s => s.toggleWatchSortDir);

  const items = useMemo(() => {
    const shown = visibleItems(data, pendingRemoval)
      .filter(item => SHOWN_STATUSES.includes(item.status))
      .filter(item => showRentalTitles || !requiresRental(item));
    return sortWatchItems(shown, sortKey, sortAsc);
  }, [data, pendingRemoval, showRentalTitles, sortKey, sortAsc]);

  if (loading && !data) return <p className="text-sm text-subtle">Loading your watchlist…</p>;
  if (error) return <p className="text-sm text-danger">Couldn&apos;t load watchlist — {error}</p>;

  // The menu picks the sort and the arrow beside it reverses the order
  const sortControls = (
    <div className="flex items-center gap-1.5">
      <div className="relative">
        <select
          value={sortKey}
          onChange={e => setWatchSort(e.target.value as WatchSortKey)}
          aria-label="Sort"
          className="min-h-11 appearance-none rounded-full border border-line bg-surface-raised pl-4 pr-9 text-sm font-semibold text-fg"
        >
          {WATCH_SORTS.map(sort => (
            <option key={sort.key} value={sort.key}>
              Sort: {sort.label}
            </option>
          ))}
        </select>
        <svg
          viewBox="0 0 24 24"
          className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </div>
      <button
        type="button"
        onClick={toggleWatchSortDir}
        aria-label="Reverse the order"
        title="Reverse the order"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface-raised text-fg active:bg-line"
      >
        <svg
          viewBox="0 0 24 24"
          className={`h-4 w-4 ${sortAsc ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M12 5v14M6 13l6 6 6-6" />
        </svg>
      </button>
    </div>
  );

  return (
    <MediaBrowse
      items={items}
      emptyText="Nothing on your watchlist yet — add shows in the Library tab."
      controls={sortControls}
    />
  );
};
