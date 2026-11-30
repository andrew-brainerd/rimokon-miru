import { useEffect } from 'react';
import { useCastStore } from '@/stores/castStore';
import { useTrailerStore } from '@/stores/trailerStore';
import { removeItem, setStatus, toggleFavorite } from '@/stores/watchActions';
import { EpisodeProgress } from '@/components/EpisodeProgress';
import { ServiceLogo } from '@/components/ServiceLogo';
import { accessNote } from '@/utils/roku';
import {
  formatLeavingDate,
  myServiceOptions,
  serviceLeavingDates,
  WATCH_STATUS_LABELS,
  WATCH_STATUS_ORDER
} from '@/utils/watch';
import type { WatchListItem } from '@/types/watch';

interface DetailSheetProps {
  item: WatchListItem;
  services: string[];
  onClose: () => void;
}

const facts = (item: WatchListItem) => {
  const media = item.media;
  if (media?.showType === 'video')
    return [media.youtube?.channelTitle ? `YouTube · ${media.youtube.channelTitle}` : 'YouTube'];
  return [
    media?.showType === 'series' ? 'Series' : 'Movie',
    media?.year,
    media?.seasonCount ? `${media.seasonCount} season${media.seasonCount === 1 ? '' : 's'}` : null,
    media?.runtime ? `${media.runtime} min` : null
  ].filter(Boolean);
};

// Everything about one title (rimokon-miru spec UI-3): a bottom sheet on phones, a side panel on wide windows
export const DetailSheet = ({ item, services, onClose }: DetailSheetProps) => {
  const requestCast = useCastStore(s => s.request);
  const openTrailer = useTrailerStore(s => s.open);
  const media = item.media;
  const title = media?.title ?? item.id;
  const options = myServiceOptions(item, services);
  const leaving = serviceLeavingDates(item, services);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const remove = () => {
    onClose();
    removeItem(item);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 sm:items-stretch sm:justify-end"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={e => e.stopPropagation()}
        className="flex max-h-[88dvh] w-full max-w-md flex-col rounded-t-2xl border border-line bg-surface shadow-2xl sm:max-h-none sm:w-96 sm:rounded-none sm:border-y-0 sm:border-r-0"
      >
        <div className="flex items-center justify-between gap-2 px-4 pt-2">
          <span className="mx-auto h-1 w-10 rounded-full bg-line sm:hidden" />
        </div>
        <div
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 1rem)' }}
        >
          <div className="flex items-start gap-3 pt-2">
            {media?.poster ? (
              <img src={media.poster} alt="" className="w-24 shrink-0 rounded-lg shadow-lg ring-1 ring-line" />
            ) : (
              <div className="aspect-[2/3] w-24 shrink-0 rounded-lg bg-surface-raised" />
            )}
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold leading-tight text-fg">{title}</h2>
              <p className="mt-1 text-xs text-muted">{facts(item).join(' · ')}</p>
              {media?.genres?.length ? (
                <p className="mt-2 flex flex-wrap gap-1">
                  {media.genres.slice(0, 3).map(genre => (
                    <span key={genre.id} className="rounded-full bg-surface-raised px-2 py-0.5 text-[11px] text-muted">
                      {genre.name}
                    </span>
                  ))}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center text-xl text-muted active:opacity-70"
            >
              ×
            </button>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => requestCast(item)}
              className="min-h-11 rounded-lg bg-accent text-sm font-semibold text-on-accent active:bg-accent-hover"
            >
              ▶ Cast
            </button>
            <button
              type="button"
              onClick={() => toggleFavorite(item)}
              aria-pressed={!!item.favorite}
              className={`min-h-11 rounded-lg border text-sm ${
                item.favorite ? 'border-warning/50 bg-warning/10 text-warning' : 'border-line text-fg'
              }`}
            >
              {item.favorite ? '★ Favorite' : '☆ Favorite'}
            </button>
            <button
              type="button"
              disabled={!media?.trailer}
              onClick={() => media?.trailer && openTrailer(title, media.trailer.key)}
              className="min-h-11 rounded-lg border border-line text-sm text-fg disabled:opacity-40"
            >
              Trailer
            </button>
          </div>

          {media?.overview && <p className="mt-4 text-sm leading-relaxed text-muted">{media.overview}</p>}

          <section className="mt-5">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-subtle">Status</h3>
            <div
              role="radiogroup"
              aria-label="Status"
              className="grid grid-cols-4 gap-1 rounded-xl border border-line bg-canvas/60 p-1"
            >
              {WATCH_STATUS_ORDER.map(status => (
                <button
                  key={status}
                  type="button"
                  role="radio"
                  aria-checked={item.status === status}
                  onClick={() => setStatus(item, status)}
                  className={`min-h-11 rounded-lg text-xs transition-colors ${
                    item.status === status ? 'bg-accent-soft font-semibold text-link' : 'text-muted'
                  }`}
                >
                  {WATCH_STATUS_LABELS[status]}
                </button>
              ))}
            </div>
          </section>

          {media?.showType === 'series' && (
            <div className="mt-5">
              <EpisodeProgress item={item} />
            </div>
          )}

          <section className="mt-5">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-subtle">On your services</h3>
            {options.length === 0 ? (
              <p className="text-sm text-muted">
                {services.length ? 'Not on your services.' : 'Set your services in the Library tab.'}
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {options.map(option => {
                  const leavingOn = leaving.get(option.service.id);
                  const note = leavingOn ? `Leaving ${formatLeavingDate(leavingOn)}` : accessNote(option);
                  return (
                    <li
                      key={option.service.id}
                      className="flex items-center gap-3 rounded-lg border border-line bg-surface-raised px-3 py-2"
                    >
                      <ServiceLogo service={option.service} size="md" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-fg">{option.service.name}</span>
                        {note && (
                          <span className={`block text-xs ${leavingOn ? 'text-warning' : 'text-muted'}`}>{note}</span>
                        )}
                      </span>
                      {item.preferredService === option.service.id && (
                        <span className="text-[11px] text-subtle">Preferred</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <div className="mt-6 border-t border-line pt-3">
            <button type="button" onClick={remove} className="min-h-11 text-sm text-danger active:opacity-70">
              Remove from library
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
