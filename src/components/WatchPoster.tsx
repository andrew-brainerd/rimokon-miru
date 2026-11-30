import { ServiceLogo } from '@/components/ServiceLogo';
import { formatLeavingDate, leavingDate, myServiceOptions, progressLabel } from '@/utils/watch';
import type { WatchListItem } from '@/types/watch';

interface WatchPosterProps {
  item: WatchListItem;
  services: string[];
  onSelect: () => void;
  label?: string;
}

const MAX_LOGOS = 3;

// The web /watch poster tile (rimokon-miru spec UI-2): title over a bottom gradient, service logos, and
// leaving / progress / favorite badges
export const WatchPoster = ({ item, services, onSelect, label }: WatchPosterProps) => {
  const media = item.media;
  const title = media?.title ?? item.id;
  const logos = myServiceOptions(item, services);
  const leaving = leavingDate(item, services);
  const progress = progressLabel(item);

  return (
    <button
      type="button"
      onClick={onSelect}
      title={label}
      className="relative block aspect-[2/3] w-full overflow-hidden rounded-lg bg-surface-raised text-left shadow-lg shadow-black/30 ring-1 ring-line active:opacity-80"
    >
      {media?.poster ? (
        <img src={media.poster} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-accent to-accent-soft text-4xl font-semibold text-on-accent">
          {title.charAt(0)}
        </span>
      )}

      <span className="absolute inset-x-1.5 top-1.5 flex items-start justify-between gap-1">
        <span className="flex flex-col items-start gap-1">
          {leaving !== null && (
            <span className="whitespace-nowrap rounded-full bg-warning px-1.5 py-0.5 text-[10px] font-semibold text-black shadow">
              Leaving {formatLeavingDate(leaving)}
            </span>
          )}
          {progress && (
            <span className="rounded-full bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-fg shadow">
              {progress}
            </span>
          )}
        </span>
        {item.favorite && (
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-black/60 text-xs text-warning shadow">
            ★<span className="sr-only">Favorite</span>
          </span>
        )}
      </span>

      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-2 pb-2 pt-10 text-fg">
        <span className="line-clamp-2 text-[13px] font-semibold leading-tight">{title}</span>
        {logos.length > 0 && (
          <span className="mt-1.5 flex items-center gap-1">
            {logos.slice(0, MAX_LOGOS).map(option => (
              <ServiceLogo key={option.service.id} service={option.service} />
            ))}
            {logos.length > MAX_LOGOS && <span className="text-[10px] text-muted">+{logos.length - MAX_LOGOS}</span>}
          </span>
        )}
      </span>
    </button>
  );
};
