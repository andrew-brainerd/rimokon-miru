import { useMemo } from 'react';
import { useWatchStore, visibleItems } from '@/stores/watchStore';
import { usePrefsStore } from '@/stores/prefsStore';
import { useCoverFlow } from '@/hooks/useCoverFlow';
import { requiresRental } from '@/utils/roku';
import { isMobile } from '@/utils/platform';
import { sortWatchItems, WATCH_SORTS } from '@/utils/watchSort';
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
  const coverFlow = useCoverFlow();

  const items = useMemo(() => {
    const shown = visibleItems(data, pendingRemoval)
      .filter(item => SHOWN_STATUSES.includes(item.status))
      .filter(item => showRentalTitles || !requiresRental(item));
    return sortWatchItems(shown, sortKey, sortAsc);
  }, [data, pendingRemoval, showRentalTitles, sortKey, sortAsc]);

  if (loading && !data) return <p className="text-sm text-subtle">Loading your watchlist…</p>;
  if (error) return <p className="text-sm text-danger">Couldn&apos;t load watchlist — {error}</p>;

  const browse = (
    <MediaBrowse items={items} emptyText="Nothing on your watchlist yet — add shows in the Library tab." />
  );

  // On a phone Cover Flow is a full-bleed browse mode with no room for chrome, so the sort row is dropped
  // (the chosen order still applies to the covers).
  if (coverFlow && isMobile) return browse;

  return (
    <div className={`flex flex-col gap-3 ${coverFlow ? 'h-full' : ''}`}>
      <div className="no-scrollbar flex shrink-0 items-center gap-1.5 overflow-x-auto">
        {WATCH_SORTS.map(sort => {
          const active = sort.key === sortKey;
          return (
            <button
              key={sort.key}
              type="button"
              aria-pressed={active}
              onClick={() => (active ? toggleWatchSortDir() : setWatchSort(sort.key))}
              title={active ? `Reverse the ${sort.label.toLowerCase()} order` : sort.hint}
              className={`flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 text-xs transition-colors ${
                active ? 'border-accent bg-accent-soft text-fg' : 'border-line text-subtle hover:text-muted'
              }`}
            >
              {sort.label}
              {active && <span className="ml-1 text-[10px]">{sortAsc ? '▲' : '▼'}</span>}
            </button>
          );
        })}
      </div>
      {browse}
    </div>
  );
};
