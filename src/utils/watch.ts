import type { SeriesProgress, StreamingOption, WatchListItem, WatchStatus } from '@/types/watch';

// Ported from next-portfolio `utils/watch.ts` so both clients badge and step titles the same way.

// Options included with a plain subscription (or free) count as "watch now"; rent/buy/addon cost extra.
const INCLUDED_TYPES = new Set(['subscription', 'free']);

export const WATCH_STATUS_ORDER: WatchStatus[] = ['watching', 'watchlist', 'completed', 'dropped'];

export const WATCH_STATUS_LABELS: Record<WatchStatus, string> = {
  watching: 'Watching',
  watchlist: 'Watchlist',
  completed: 'Completed',
  dropped: 'Dropped'
};

/** One included option per service the user has (YouTube always counts). */
export const myServiceOptions = (item: WatchListItem, myServices: string[]): StreamingOption[] => {
  const mine = new Set(myServices);
  const byService = new Map<string, StreamingOption>();
  for (const option of item.media?.streamingOptions ?? []) {
    const included =
      option.service.id === 'youtube' || (mine.has(option.service.id) && INCLUDED_TYPES.has(option.type));
    if (included && !byService.has(option.service.id)) byService.set(option.service.id, option);
  }
  return [...byService.values()];
};

/** Earliest leaving date per service, across every included listing on the user's services. */
export const serviceLeavingDates = (item: WatchListItem, myServices: string[]): Map<string, number> => {
  const mine = new Set(myServices);
  const dates = new Map<string, number>();
  for (const option of item.media?.streamingOptions ?? []) {
    if (!mine.has(option.service.id) || !INCLUDED_TYPES.has(option.type) || !option.expiresSoon || !option.expiresOn)
      continue;
    const current = dates.get(option.service.id);
    if (current === undefined || option.expiresOn < current) dates.set(option.service.id, option.expiresOn);
  }
  return dates;
};

/** Earliest expiry among the options the user can watch now, if any is leaving soon. */
export const leavingDate = (item: WatchListItem, myServices: string[]): number | null => {
  const dates = [...serviceLeavingDates(item, myServices).values()];
  return dates.length ? Math.min(...dates) : null;
};

/** Unix seconds → "Jan 5". */
export const formatLeavingDate = (unixSeconds: number): string =>
  new Date(unixSeconds * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

export const progressLabel = (item: WatchListItem): string | null =>
  item.progress ? `S${item.progress.season} · E${item.progress.episode}` : null;

/** Episodes per season, from the streaming data; empty when unknown. */
export const episodeCounts = (item: WatchListItem): number[] =>
  (item.media?.seasons ?? []).map(season => season.episodes.length);

type Episode = Pick<SeriesProgress, 'season' | 'episode'>;

/** The episode after the last one watched, or null once the final known episode is done. */
export const nextEpisode = (progress: Episode | undefined, counts: number[]): Episode | null => {
  if (!progress) return { season: 1, episode: 1 };
  const inSeason = counts[progress.season - 1];
  if (inSeason && progress.episode >= inSeason) {
    return progress.season < counts.length ? { season: progress.season + 1, episode: 1 } : null;
  }
  return { season: progress.season, episode: progress.episode + 1 };
};

/** Mirrors brainerd-api: a cast starts a Watchlist title; other statuses keep theirs. */
export const statusAfterCast = (status: WatchStatus): WatchStatus => (status === 'watchlist' ? 'watching' : status);
