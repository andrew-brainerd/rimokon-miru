import { useCallback, useState } from 'react';
import { DetailSheet } from '@/components/DetailSheet';
import { formatLeavingDate, leavingDate, progressLabel, WATCH_STATUS_LABELS, WATCH_STATUS_ORDER } from '@/utils/watch';
import type { WatchListItem } from '@/types/watch';

interface LibraryProps {
  items: WatchListItem[];
  services: string[];
}

const subtitle = (item: WatchListItem) =>
  item.media?.showType === 'video'
    ? item.media?.youtube?.channelTitle
      ? `YouTube · ${item.media.youtube.channelTitle}`
      : 'YouTube'
    : `${item.media?.showType === 'series' ? 'Series' : 'Movie'}${item.media?.year ? ` · ${item.media.year}` : ''}`;

// Grouped by status; tapping a row opens its detail sheet (rimokon-miru spec UI-3)
export const Library = ({ items, services }: LibraryProps) => {
  const [openId, setOpenId] = useState<string | null>(null);
  const close = useCallback(() => setOpenId(null), []);
  const openItem = openId ? items.find(item => item.id === openId) : undefined;

  if (items.length === 0) {
    return <p className="text-sm text-subtle">Your watchlist is empty — search above to add something.</p>;
  }

  const groups = WATCH_STATUS_ORDER.map(status => ({
    status,
    items: items.filter(i => i.status === status)
  })).filter(g => g.items.length > 0);

  return (
    <div className="flex flex-col gap-4">
      {groups.map(group => (
        <section key={group.status}>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-subtle">
            {WATCH_STATUS_LABELS[group.status]} ({group.items.length})
          </h2>
          <div className="flex flex-col gap-2">
            {group.items.map(item => {
              const leaving = leavingDate(item, services);
              const progress = progressLabel(item);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setOpenId(item.id)}
                  className="flex items-center gap-3 rounded-lg border border-line bg-surface p-2 text-left active:bg-surface-raised"
                >
                  {item.media?.poster ? (
                    <img src={item.media.poster} alt="" className="h-16 w-11 shrink-0 rounded object-cover" />
                  ) : (
                    <div className="h-16 w-11 shrink-0 rounded bg-surface-raised" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-fg">
                      {item.favorite && <span className="mr-1 text-warning">★</span>}
                      {item.media?.title ?? item.id}
                    </span>
                    <span className="block truncate text-xs text-subtle">{subtitle(item)}</span>
                    {(leaving !== null || progress) && (
                      <span className="mt-1 flex gap-1">
                        {leaving !== null && (
                          <span className="rounded-full bg-warning px-1.5 py-0.5 text-[10px] font-semibold text-black">
                            Leaving {formatLeavingDate(leaving)}
                          </span>
                        )}
                        {progress && (
                          <span className="rounded-full bg-surface-raised px-1.5 py-0.5 text-[10px] font-semibold text-fg">
                            {progress}
                          </span>
                        )}
                      </span>
                    )}
                  </span>
                  <span aria-hidden="true" className="shrink-0 pr-1 text-lg text-subtle">
                    ›
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}

      {openItem && <DetailSheet item={openItem} services={services} onClose={close} />}
    </div>
  );
};
