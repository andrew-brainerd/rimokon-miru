import { beforeEach, describe, expect, it, vi } from 'vitest';

import { rokuKeypress, rokuLaunch } from '@/api/ipc';
import { markWatchItemCast } from '@/api/watchApi';
import { castTitle } from '@/stores/castActions';
import { useWatchStore } from '@/stores/watchStore';
import type { WatchListItem } from '@/types/watch';

vi.mock('@/api/ipc', () => ({ rokuLaunch: vi.fn(async () => {}), rokuKeypress: vi.fn(async () => {}) }));
vi.mock('@/api/watchApi', () => ({
  getDevices: vi.fn(),
  saveDevice: vi.fn(),
  deleteDevice: vi.fn(),
  markWatchItemCast: vi.fn(async () => {}),
  updateWatchItem: vi.fn(async () => {})
}));

const item: WatchListItem = { id: 't', showType: 'series', status: 'watchlist' };
const device = { id: '1.2.3.4', ip: '1.2.3.4', name: 'TV' };
const option = (roku: { app: string; channelId?: string; contentId: string }) => ({
  service: { id: roku.app, name: roku.app },
  type: 'subscription',
  roku: { mediaType: 'series', ...roku }
});

describe('castTitle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    useWatchStore.setState({ data: { items: [item], settings: { country: 'us', services: [] } } });
  });

  it('opens the title and starts a Watchlist title', () => {
    castTitle(item, option({ app: 'hulu', channelId: '2285', contentId: 'abc' }), device);
    expect(rokuLaunch).toHaveBeenCalledWith('1.2.3.4', '2285', 'abc', 'series');
    expect(markWatchItemCast).toHaveBeenCalledWith('t');
    expect(useWatchStore.getState().data?.items[0]?.status).toBe('watching');
    vi.runAllTimers();
    expect(rokuKeypress).not.toHaveBeenCalled();
  });

  it('opens only the app when there is no title link', () => {
    castTitle(item, option({ app: 'max', channelId: '61322', contentId: '' }), device);
    expect(rokuLaunch).toHaveBeenCalledWith('1.2.3.4', '61322');
  });

  it('passes the profile picker on apps that show one', () => {
    castTitle(item, option({ app: 'prime', channelId: '13', contentId: 'abc' }), device);
    expect(rokuKeypress).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(rokuKeypress).toHaveBeenCalledWith('1.2.3.4', 'Select');
  });

  it('does nothing without a channel', () => {
    castTitle(item, option({ app: 'x', contentId: 'abc' }), device);
    expect(rokuLaunch).not.toHaveBeenCalled();
  });
});
