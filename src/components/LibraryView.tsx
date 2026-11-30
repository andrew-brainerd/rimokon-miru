import { useMemo, useState } from 'react';
import { useWatchStore, visibleItems } from '@/stores/watchStore';
import { usePrefsStore } from '@/stores/prefsStore';
import { requiresRental } from '@/utils/roku';
import { WatchSearch } from '@/components/WatchSearch';
import { Library } from '@/components/Library';
import { ServicesModal } from '@/components/ServicesModal';

export const LibraryView = () => {
  const { data, loading, error, load, pendingRemoval } = useWatchStore();
  const showRentalTitles = usePrefsStore(s => s.showRentalTitles);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const allItems = data?.items ?? [];
  const items = visibleItems(data, pendingRemoval).filter(item => showRentalTitles || !requiresRental(item));
  const services = data?.settings.services ?? [];
  // Dedup search against the full list (including hidden rentals) so we don't re-offer an existing title.
  const existingIds = useMemo(() => new Set(allItems.map(item => item.id)), [allItems]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-subtle">
          {services.length > 0 ? `${services.length} service${services.length === 1 ? '' : 's'} configured` : 'No services set'}
        </p>
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="min-h-11 rounded-lg border border-line px-3 text-xs text-muted transition-colors hover:text-fg"
        >
          My services
        </button>
      </div>

      <WatchSearch existingIds={existingIds} onChanged={load} />

      {loading && !data ? (
        <p className="text-sm text-subtle">Loading your library…</p>
      ) : error ? (
        <p className="text-sm text-danger">Couldn&apos;t load library — {error}</p>
      ) : (
        <Library items={items} services={services} />
      )}

      <ServicesModal open={settingsOpen} current={services} onClose={() => setSettingsOpen(false)} onSaved={load} />
    </div>
  );
};
