import type { WatchListItem } from '@/types/watch';

export type WatchSortKey = 'watched' | 'updated' | 'added' | 'title' | 'year';

export const DEFAULT_WATCH_SORT: WatchSortKey = 'watched';

export const WATCH_SORTS: { key: WatchSortKey; label: string; hint: string }[] = [
  { key: 'watched', label: 'Watched', hint: 'Sort by when you last cast it to a TV' },
  { key: 'updated', label: 'Recent', hint: 'Sort by when the title last changed' },
  { key: 'added', label: 'Added', hint: 'Sort by when you added the title' },
  { key: 'title', label: 'Title', hint: 'Sort by title' },
  { key: 'year', label: 'Year', hint: 'Sort by release year' }
];

// The direction each sort opens in: newest-first for the dates, A→Z for titles.
export const naturalAsc = (key: WatchSortKey): boolean => key === 'title';

const titleOf = (item: WatchListItem) => item.media?.title ?? item.id;

const byTitle = (a: WatchListItem, b: WatchListItem) =>
  titleOf(a).localeCompare(titleOf(b), undefined, { sensitivity: 'base' });

export const sortWatchItems = (items: WatchListItem[], key: WatchSortKey, asc: boolean): WatchListItem[] => {
  const dir = asc ? 1 : -1;

  return [...items].sort((a, b) => {
    if (key === 'title') return dir * byTitle(a, b);

    if (key === 'year') {
      const ya = a.media?.year;
      const yb = b.media?.year;
      // Titles with no year sink to the bottom in either direction, rather than leading the list.
      if (ya == null || yb == null) return ya == null ? (yb == null ? byTitle(a, b) : 1) : -1;
      return ya === yb ? byTitle(a, b) : dir * (ya - yb);
    }

    if (key === 'watched') {
      const ca = a.lastCastAt;
      const cb = b.lastCastAt;
      // Never-cast titles form a group below everything you have cast, in either direction. Within that
      // group they fall back to most-recently-updated — the direction toggle only reorders cast history.
      if (ca == null || cb == null) {
        if (ca != null) return -1;
        if (cb != null) return 1;
        return (b.updatedAt ?? 0) - (a.updatedAt ?? 0) || byTitle(a, b);
      }
      return ca === cb ? byTitle(a, b) : dir * (ca - cb);
    }

    const va = (key === 'added' ? a.addedAt : a.updatedAt) ?? 0;
    const vb = (key === 'added' ? b.addedAt : b.updatedAt) ?? 0;
    return va === vb ? byTitle(a, b) : dir * (va - vb);
  });
};
