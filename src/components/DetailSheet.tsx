import { useOverlay } from '@/hooks/useOverlay';
import { castTitle, setPreferredService } from '@/stores/castActions';
import { useDetailStore } from '@/stores/detailStore';
import { useDeviceStore } from '@/stores/deviceStore';
import { usePrefsStore } from '@/stores/prefsStore';
import { useServicesStore } from '@/stores/servicesStore';
import { useTrailerStore } from '@/stores/trailerStore';
import { useWatchStore } from '@/stores/watchStore';
import { removeItem, setStatus, toggleFavorite } from '@/stores/watchActions';
import { EpisodeProgress } from '@/components/EpisodeProgress';
import { ServiceLogo } from '@/components/ServiceLogo';
import { accessNote, playOptions, selectedOption } from '@/utils/roku';
import {
  episodeCounts,
  formatLeavingDate,
  myServiceOptions,
  nextEpisode,
  serviceLeavingDates,
  WATCH_STATUS_LABELS,
  WATCH_STATUS_ORDER
} from '@/utils/watch';
import type { WatchListItem } from '@/types/watch';

interface TitleSheetProps {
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
const TitleSheet = ({ item, services, onClose }: TitleSheetProps) => {
  const catalog = useServicesStore(s => s.catalog);
  const hideOwnedAddons = usePrefsStore(s => s.hideOwnedAddons);
  const openTrailer = useTrailerStore(s => s.open);
  const media = item.media;
  const title = media?.title ?? item.id;
  const device = useDeviceStore(s => s.devices.find(d => d.id === s.activeId));
  const options = playOptions(item, services, hideOwnedAddons, catalog);
  const selected = selectedOption(options, item.preferredService);
  // Included on one of the user's services, but with no way to open it on the TV
  const notCastable = myServiceOptions(item, services).filter(
    option => !options.some(o => o.service.id === option.service.id)
  );
  const canPlay = !!device && !!selected?.roku.channelId;
  const next =
    media?.showType === 'series' && item.progress ? nextEpisode(item.progress, episodeCounts(item)) : null;
  const leaving = serviceLeavingDates(item, services);

  useOverlay(true, onClose);

  const play = () => {
    if (!device || !selected) return;
    onClose();
    castTitle(item, selected, device);
  };

  const noteFor = (option: (typeof options)[number]): string | null => {
    const leavingOn = leaving.get(option.service.id);
    const launchOnly = !option.roku.contentId;
    const other = media?.showType !== 'video' && option.type === 'subscription' && !services.includes(option.service.id);
    return (
      [
        leavingOn && `Leaving ${formatLeavingDate(leavingOn)}`,
        accessNote(option) ?? (other ? 'Not one of your services' : null),
        launchOnly && 'Opens the app, not the title'
      ]
        .filter(Boolean)
        .join(' · ') || null
    );
  };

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
        style={{ paddingRight: 'env(safe-area-inset-right)' }}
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
              {next && (
                <p className="mt-1 text-xs font-semibold text-link">
                  Next: S{next.season} · E{next.episode}
                </p>
              )}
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

          <button
            type="button"
            onClick={play}
            disabled={!canPlay}
            className="mt-4 min-h-12 w-full rounded-lg bg-accent px-3 text-sm font-semibold text-on-accent active:bg-accent-hover disabled:opacity-40"
          >
            <span className="block truncate">▶ {device ? `Play on ${device.name}` : 'Play'}</span>
          </button>
          {!canPlay && (
            <p className="mt-2 text-center text-xs text-muted">
              {device ? 'This title can’t be opened on the TV.' : 'Add or pick a Roku in Settings first.'}
            </p>
          )}
          <div className="mt-2 grid grid-cols-2 gap-2">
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

          {options.length + notCastable.length > 0 && (
            <section className="mt-5">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-subtle">Watch on</h3>
              <div role="radiogroup" aria-label="Watch on" className="flex flex-col gap-2">
                {options.map(option => {
                  const checked = option === selected;
                  const note = noteFor(option);
                  return (
                    <button
                      key={option.service.id}
                      type="button"
                      role="radio"
                      aria-checked={checked}
                      onClick={() => setPreferredService(item, option.service.id)}
                      className={`flex min-h-12 items-center gap-3 rounded-lg border px-3 py-2 text-left transition-colors ${
                        checked ? 'border-accent bg-accent-soft' : 'border-line bg-surface-raised hover:border-subtle'
                      }`}
                    >
                      <ServiceLogo service={option.service} size="md" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-fg">{option.service.name}</span>
                        {note && (
                          <span
                            className={`block text-xs ${leaving.has(option.service.id) ? 'text-warning' : 'text-muted'}`}
                          >
                            {note}
                          </span>
                        )}
                      </span>
                      {checked && (
                        <svg
                          viewBox="0 0 24 24"
                          className="h-5 w-5 shrink-0 text-link"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2.5}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden
                        >
                          <path d="m5 12.5 4.5 4.5L19 7.5" />
                        </svg>
                      )}
                    </button>
                  );
                })}
              </div>
              {notCastable.map(option => (
                <div key={option.service.id} className="mt-2 flex min-h-12 items-center gap-3 px-3 py-2">
                  <ServiceLogo service={option.service} size="md" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-muted">{option.service.name}</span>
                    <span className="block text-xs text-subtle">Can’t be opened from here</span>
                  </span>
                </div>
              ))}
            </section>
          )}

          {media?.showType === 'series' && (
            <div className="mt-5">
              <EpisodeProgress item={item} />
            </div>
          )}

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

export const DetailSheet = () => {
  const { openId, close } = useDetailStore();
  const item = useWatchStore(s => (openId ? s.data?.items.find(i => i.id === openId) : undefined));
  const services = useWatchStore(s => s.data?.settings.services) ?? [];

  if (!item) return null;

  return <TitleSheet key={item.id} item={item} services={services} onClose={close} />;
};
