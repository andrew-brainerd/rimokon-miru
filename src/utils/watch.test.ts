import { describe, expect, it } from 'vitest';
import type { StreamingOption, WatchListItem } from '@/types/watch';
import {
  episodeCounts,
  formatLeavingDate,
  leavingDate,
  myServiceOptions,
  nextEpisode,
  progressLabel,
  serviceLeavingDates,
  statusAfterCast
} from '@/utils/watch';

const option = (id: string, type: string, extra: Partial<StreamingOption> = {}): StreamingOption => ({
  service: { id, name: id },
  type,
  link: `https://${id}.example`,
  ...extra
});

const item = (options: StreamingOption[], extra: Partial<WatchListItem> = {}): WatchListItem => ({
  id: 'x',
  showType: 'series',
  status: 'watching',
  media: { id: 'x', showType: 'series', title: 'X', streamingOptions: options },
  ...extra
});

describe('myServiceOptions', () => {
  it('keeps one included option per service the user has', () => {
    const result = myServiceOptions(
      item([
        option('netflix', 'subscription'),
        option('netflix', 'subscription'),
        option('hulu', 'rent'),
        option('max', 'subscription')
      ]),
      ['netflix', 'hulu']
    );
    expect(result.map(o => o.service.id)).toEqual(['netflix']);
  });

  it('always counts YouTube', () => {
    expect(myServiceOptions(item([option('youtube', 'free')]), [])).toHaveLength(1);
  });
});

describe('leaving dates', () => {
  const soon = (id: string, expiresOn: number, type = 'subscription') =>
    option(id, type, { expiresSoon: true, expiresOn });

  it('takes the earliest included listing per service', () => {
    const dates = serviceLeavingDates(item([soon('netflix', 300), soon('netflix', 200), soon('hulu', 100, 'rent')]), [
      'netflix',
      'hulu'
    ]);
    expect([...dates]).toEqual([['netflix', 200]]);
  });

  it('ignores services the user lacks and reports the soonest overall', () => {
    const it2 = item([soon('netflix', 500), soon('max', 400), soon('peacock', 50)]);
    expect(leavingDate(it2, ['netflix', 'max'])).toBe(400);
    expect(leavingDate(item([option('netflix', 'subscription')]), ['netflix'])).toBeNull();
  });

  it('formats as a short UTC date', () => {
    expect(formatLeavingDate(Date.UTC(2026, 11, 2) / 1000)).toBe('Dec 2');
  });
});

describe('episode progress', () => {
  const counts = [10, 8];

  it('labels progress', () => {
    expect(progressLabel(item([], { progress: { season: 2, episode: 5 } }))).toBe('S2 · E5');
    expect(progressLabel(item([]))).toBeNull();
  });

  it('steps, rolls over and ends', () => {
    expect(nextEpisode(undefined, counts)).toEqual({ season: 1, episode: 1 });
    expect(nextEpisode({ season: 1, episode: 4 }, counts)).toEqual({ season: 1, episode: 5 });
    expect(nextEpisode({ season: 1, episode: 10 }, counts)).toEqual({ season: 2, episode: 1 });
    expect(nextEpisode({ season: 2, episode: 8 }, counts)).toBeNull();
    expect(nextEpisode({ season: 1, episode: 12 }, [])).toEqual({ season: 1, episode: 13 });
  });

  it('reads season sizes from the media', () => {
    const withSeasons = item([]);
    withSeasons.media!.seasons = [{ episodes: [{}, {}] }, { episodes: [{}] }];
    expect(episodeCounts(withSeasons)).toEqual([2, 1]);
  });
});

describe('statusAfterCast', () => {
  it('starts only Watchlist titles', () => {
    expect(statusAfterCast('watchlist')).toBe('watching');
    expect(statusAfterCast('completed')).toBe('completed');
    expect(statusAfterCast('dropped')).toBe('dropped');
  });
});
