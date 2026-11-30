import { useWatchStore, visibleItems } from '@/stores/watchStore';
import { MediaBrowse } from '@/components/MediaBrowse';

// Titles the user starred (any status). Favorites are intentional, so the rental filter isn't applied.
export const FavoritesView = () => {
  const { data, loading, error, pendingRemoval } = useWatchStore();
  const items = visibleItems(data, pendingRemoval).filter(item => item.favorite);

  if (loading && !data) return <p className="text-sm text-subtle">Loading your favorites…</p>;
  if (error) return <p className="text-sm text-danger">Couldn&apos;t load favorites — {error}</p>;

  return <MediaBrowse items={items} emptyText="No favorites yet — tap the star on a title in the Library tab." />;
};
