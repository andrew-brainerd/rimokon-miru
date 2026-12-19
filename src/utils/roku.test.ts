import { describe, expect, it } from 'vitest';

import type { StreamingOption, WatchListItem } from '../types/watch';
import { accessNote, castableServices, ownsAddon, pickRokuDeepLink, playOptions, requiresRental, selectedOption } from './roku';

const withOptions = (options: StreamingOption[]): WatchListItem => ({
  id: 'x',
  showType: 'series',
  status: 'watching',
  media: { id: 'x', showType: 'series', title: 'T', streamingOptions: options }
});

const option = (
  serviceId: string,
  roku?: StreamingOption['roku'],
  type = 'subscription',
  addon?: { id: string; name: string }
): StreamingOption => ({
  service: { id: serviceId, name: serviceId },
  type,
  addon,
  link: `https://${serviceId}.com`,
  roku
});

describe('pickRokuDeepLink', () => {
  it('prefers an option on a subscribed service', () => {
    const result = pickRokuDeepLink(
      withOptions([
        option('max', { app: 'max', channelId: '61322', contentId: 'a', mediaType: 'series' }),
        option('hulu', { app: 'hulu', channelId: '2285', contentId: 'b', mediaType: 'series' })
      ]),
      ['hulu']
    );
    expect(result?.app).toBe('hulu');
  });

  it('falls back to any deep link when none match the services', () => {
    const result = pickRokuDeepLink(
      withOptions([option('max', { app: 'max', channelId: '61322', contentId: 'a', mediaType: 'series' })]),
      ['netflix']
    );
    expect(result?.app).toBe('max');
  });

  it('returns undefined when no option has a deep link', () => {
    expect(pickRokuDeepLink(withOptions([option('starz')]), [])).toBeUndefined();
  });

  it('prefers the saved preferred service over a subscribed one', () => {
    const result = pickRokuDeepLink(
      withOptions([
        option('max', { app: 'max', channelId: '61322', contentId: 'a', mediaType: 'series' }),
        option('hulu', { app: 'hulu', channelId: '2285', contentId: 'b', mediaType: 'series' })
      ]),
      ['hulu'],
      'max'
    );
    expect(result?.app).toBe('max');
  });
});

describe('castableServices', () => {
  it('lists one entry per service that has a deep link', () => {
    const result = castableServices(
      withOptions([
        option('max', { app: 'max', channelId: '61322', contentId: 'a', mediaType: 'series' }),
        option('max', { app: 'max', channelId: '61322', contentId: 'a', mediaType: 'series' }),
        option('hulu', { app: 'hulu', channelId: '2285', contentId: 'b', mediaType: 'series' }),
        option('starz')
      ])
    );
    expect(result.map(r => r.service.id)).toEqual(['max', 'hulu']);
  });

  it('keeps the most accessible castable option per service', () => {
    const result = castableServices(
      withOptions([
        option('prime', { app: 'prime', channelId: '13', contentId: 'a', mediaType: 'movie' }, 'buy'),
        option('prime', { app: 'prime', channelId: '13', contentId: 'b', mediaType: 'movie' }, 'addon', {
          id: 'crunchyrollus',
          name: 'Crunchyroll'
        })
      ])
    );
    const [entry] = result;
    expect(result).toHaveLength(1);
    expect(entry?.type).toBe('addon'); // add-on is more accessible than buy
    expect(entry?.addon?.name).toBe('Crunchyroll');
  });
});

describe('accessNote', () => {
  it('flags a required add-on', () => {
    expect(accessNote({ type: 'addon', addon: { name: 'Crunchyroll' } })).toBe('Requires the Crunchyroll add-on');
  });

  it('flags a purchase', () => {
    expect(accessNote({ type: 'buy' })).toBe('Purchase required');
  });

  it('returns null when included in the base subscription', () => {
    expect(accessNote({ type: 'subscription' })).toBeNull();
  });
});

describe('ownsAddon', () => {
  const catalog = [
    { id: 'crunchyroll', name: 'Crunchyroll' },
    { id: 'hulu', name: 'Hulu' }
  ];

  it('matches a country-suffixed add-on id to a subscribed service by name', () => {
    expect(ownsAddon({ id: 'crunchyrollus', name: 'Crunchyroll' }, ['crunchyroll'], catalog)).toBe(true);
  });

  it('matches when the add-on id itself is subscribed', () => {
    expect(ownsAddon({ id: 'hulu', name: 'Hulu' }, ['hulu'], catalog)).toBe(true);
  });

  it('is false when the add-on service is not subscribed', () => {
    expect(ownsAddon({ id: 'crunchyrollus', name: 'Crunchyroll' }, ['hulu'], catalog)).toBe(false);
  });

  it('is false when there is no add-on', () => {
    expect(ownsAddon(undefined, ['crunchyroll'], catalog)).toBe(false);
  });
});

describe('requiresRental', () => {
  it('is true when every option is rent or buy', () => {
    expect(requiresRental(withOptions([option('apple', undefined, 'rent'), option('amazon', undefined, 'buy')]))).toBe(
      true
    );
  });

  it('is false when a subscription option exists', () => {
    expect(
      requiresRental(withOptions([option('apple', undefined, 'rent'), option('netflix', undefined, 'subscription')]))
    ).toBe(false);
  });

  it('is false when availability is unknown (no options)', () => {
    expect(requiresRental(withOptions([]))).toBe(false);
  });

  it('is false for a free YouTube video', () => {
    expect(
      requiresRental(
        withOptions([option('youtube', { app: 'YouTube', channelId: '837', contentId: 'dQw4w9WgXcQ', mediaType: 'video' }, 'free')])
      )
    ).toBe(false);
  });
});

describe('imported YouTube videos', () => {
  const youtubeItem = withOptions([
    option('youtube', { app: 'YouTube', channelId: '837', contentId: 'dQw4w9WgXcQ', mediaType: 'video' }, 'free')
  ]);

  it('exposes the YouTube channel as a castable option', () => {
    const options = castableServices(youtubeItem);
    expect(options).toHaveLength(1);
    expect(options[0]?.roku).toEqual({
      app: 'YouTube',
      channelId: '837',
      contentId: 'dQw4w9WgXcQ',
      mediaType: 'video'
    });
  });

  it('picks the YouTube deep link even when the user has no services', () => {
    const roku = pickRokuDeepLink(youtubeItem, []);
    expect(roku?.channelId).toBe('837');
    expect(roku?.mediaType).toBe('video');
  });
});

describe('playOptions', () => {
  const option = (id: string, type = 'subscription', addon?: { id: string; name: string }) => ({
    service: { id, name: id },
    type,
    addon,
    link: '',
    roku: { app: id, channelId: '1', contentId: '1', mediaType: 'series' }
  });
  const title = (options: ReturnType<typeof option>[]): WatchListItem => ({
    id: 't',
    showType: 'series',
    status: 'watching',
    media: { id: 't', showType: 'series', title: 'T', streamingOptions: options }
  });
  const ids = (options: { service: { id: string } }[]) => options.map(o => o.service.id);
  const catalog = [{ id: 'starz', name: 'Starz' }];
  const addon = option('prime', 'addon', { id: 'starzus', name: 'Starz' });

  it("lists the user's services first", () => {
    expect(ids(playOptions(title([option('netflix'), option('hulu')]), ['hulu'], true, catalog))).toEqual([
      'hulu',
      'netflix'
    ]);
  });

  it('lists an included service before a purchase on another of theirs', () => {
    const item = title([option('apple', 'buy'), option('hulu')]);
    const options = playOptions(item, ['apple', 'hulu'], true, catalog);
    expect(ids(options)).toEqual(['hulu', 'apple']);
    expect(selectedOption(options)?.service.id).toBe('hulu');
  });

  it('hides an add-on the user already subscribes to, only when asked', () => {
    const item = title([addon, option('starz')]);
    expect(ids(playOptions(item, ['starz'], true, catalog))).toEqual(['starz']);
    expect(ids(playOptions(item, ['starz'], false, catalog))).toEqual(['starz', 'prime']);
  });

  it('keeps the add-on when it is the only way to play', () => {
    expect(ids(playOptions(title([addon]), ['starz'], true, catalog))).toEqual(['prime']);
  });

  it('selects the saved service, else the first', () => {
    const options = playOptions(title([option('netflix'), option('hulu')]), ['hulu'], true, catalog);
    expect(selectedOption(options, 'netflix')?.service.id).toBe('netflix');
    expect(selectedOption(options, 'gone')?.service.id).toBe('hulu');
    expect(selectedOption([], 'hulu')).toBeUndefined();
  });
});
