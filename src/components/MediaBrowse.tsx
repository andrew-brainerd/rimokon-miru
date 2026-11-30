import { useDeviceStore } from '@/stores/deviceStore';
import { useCastStore } from '@/stores/castStore';
import { useOrientation } from '@/hooks/useOrientation';
import { useWatchStore } from '@/stores/watchStore';
import { CoverFlow } from '@/components/CoverFlow';
import { WatchPoster } from '@/components/WatchPoster';
import type { WatchListItem } from '@/types/watch';

interface MediaBrowseProps {
  items: WatchListItem[];
  emptyText: string;
}

// Shared cover browser: a poster grid in portrait, Cover Flow in landscape; tapping a title opens the
// cast-confirm modal. Used by the Watch and Favorites tabs.
export const MediaBrowse = ({ items, emptyText }: MediaBrowseProps) => {
  const { devices, activeId } = useDeviceStore();
  const active = devices.find(d => d.id === activeId);
  const orientation = useOrientation();
  const requestCast = useCastStore(s => s.request);
  // `?? []` stays outside the selector (a fresh [] per render loops useSyncExternalStore)
  const services = useWatchStore(s => s.data?.settings.services) ?? [];

  // Selecting a title always opens the confirm modal; it validates device + deep link and explains when
  // a cast isn't possible, rather than silently doing nothing here.
  const cast = (item: WatchListItem) => requestCast(item);

  if (items.length === 0) {
    return <p className="text-sm text-subtle">{emptyText}</p>;
  }

  if (orientation === 'landscape') {
    return <CoverFlow items={items} onCast={cast} />;
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-subtle">
        {active ? `Tap a poster to cast to ${active.name}` : 'Select a device in the Remote tab to cast'}
      </p>
      <div className="grid grid-cols-3 gap-2">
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
