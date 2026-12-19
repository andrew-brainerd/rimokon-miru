import { useDeviceStore } from '@/stores/deviceStore';
import { useDetailStore } from '@/stores/detailStore';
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

// Shared cover browser: a poster grid or Cover Flow (phones rotate, desktop has a toggle); tapping a title opens its
// detail sheet. Used by the Watch and Favorites tabs.
export const MediaBrowse = ({ items, emptyText }: MediaBrowseProps) => {
  const { devices, activeId } = useDeviceStore();
  const active = devices.find(d => d.id === activeId);
  const coverFlow = useCoverFlow();
  const openDetail = useDetailStore(s => s.open);
  // `?? []` stays outside the selector (a fresh [] per render loops useSyncExternalStore)
  const services = useWatchStore(s => s.data?.settings.services) ?? [];

  const open = (item: WatchListItem) => openDetail(item.id);

  if (items.length === 0) {
    return <p className="text-sm text-subtle">{emptyText}</p>;
  }

  if (coverFlow && isMobile) {
    return <CoverFlow items={items} onSelect={open} />;
  }

  const hint = (
    <p className="text-xs text-subtle">
      {active
        ? `${isMobile ? 'Tap' : 'Click'} a poster to play it on ${active.name}`
        : 'Add or pick a Roku in Settings to play titles'}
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
          <CoverFlow items={items} onSelect={open} />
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
            onSelect={() => open(item)}
            label={item.media?.title ? `Open ${item.media.title}` : undefined}
          />
        ))}
      </div>
    </div>
  );
};
