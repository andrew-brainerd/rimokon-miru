import { useDeviceStore } from '@/stores/deviceStore';
import { useCastStore } from '@/stores/castStore';
import { useCoverFlow } from '@/hooks/useCoverFlow';
import { useWatchStore } from '@/stores/watchStore';
import { CoverFlow } from '@/components/CoverFlow';
import { ViewToggle } from '@/components/ViewToggle';
import { WatchPoster } from '@/components/WatchPoster';
import { isMobile } from '@/utils/platform';
import type { WatchListItem } from '@/types/watch';

interface MediaBrowseProps {
  items: WatchListItem[];
  emptyText: string;
}

// Shared cover browser: a poster grid or Cover Flow (phones rotate, desktop has a toggle); tapping a title opens the
// cast-confirm modal. Used by the Watch and Favorites tabs.
export const MediaBrowse = ({ items, emptyText }: MediaBrowseProps) => {
  const { devices, activeId } = useDeviceStore();
  const active = devices.find(d => d.id === activeId);
  const coverFlow = useCoverFlow();
  const requestCast = useCastStore(s => s.request);
  // `?? []` stays outside the selector (a fresh [] per render loops useSyncExternalStore)
  const services = useWatchStore(s => s.data?.settings.services) ?? [];

  // Selecting a title always opens the confirm modal; it validates device + deep link and explains when
  // a cast isn't possible, rather than silently doing nothing here.
  const cast = (item: WatchListItem) => requestCast(item);

  if (items.length === 0) {
    return <p className="text-sm text-subtle">{emptyText}</p>;
  }

  if (coverFlow && isMobile) {
    return <CoverFlow items={items} onCast={cast} />;
  }

  const hint = (
    <p className="text-xs text-subtle">
      {active
        ? `${isMobile ? 'Tap' : 'Click'} a poster to cast to ${active.name}`
        : 'Select a device in the Remote tab to cast'}
    </p>
  );

  if (coverFlow) {
    return (
      <div className="flex h-full min-h-0 flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          {hint}
          <ViewToggle />
        </div>
        <div className="min-h-0 flex-1">
          <CoverFlow items={items} onCast={cast} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {isMobile ? (
        hint
      ) : (
        <div className="flex items-center justify-between gap-3">
          {hint}
          <ViewToggle />
        </div>
      )}
      <div
        className={`grid gap-2 ${
          isMobile
            ? 'grid-cols-3'
            : 'grid-cols-[repeat(auto-fill,minmax(120px,1fr))] min-[820px]:grid-cols-[repeat(auto-fill,minmax(150px,1fr))] min-[820px]:gap-3'
        }`}
      >
        {items.map(item => (
          <WatchPoster
            key={item.id}
            item={item}
            services={services}
            onSelect={() => cast(item)}
            label={item.media?.title ? `Cast ${item.media.title}` : undefined}
          />
        ))}
      </div>
    </div>
  );
};
