import { describe, expect, it } from 'vitest';

import type { WatchListItem } from '../types/watch';
import { DEFAULT_WATCH_SORT, naturalAsc, sortWatchItems } from './watchSort';

const item = (
  id: string,
  fields: { title?: string; year?: number; addedAt?: number; updatedAt?: number; lastCastAt?: number } = {}
): WatchListItem => ({
  id,
  showType: 'series',
  status: 'watchlist',
  addedAt: fields.addedAt,
  updatedAt: fields.updatedAt,
  lastCastAt: fields.lastCastAt,
  media: { id, showType: 'series', title: fields.title ?? id, year: fields.year, streamingOptions: [] }
});

const ids = (items: WatchListItem[]) => items.map(i => i.id);

describe('sortWatchItems — watched (default)', () => {
  it('sorts cast titles by last cast, most recent first', () => {
    const items = [item('a', { lastCastAt: 10 }), item('b', { lastCastAt: 30 }), item('c', { lastCastAt: 20 })];
    expect(ids(sortWatchItems(items, 'watched', false))).toEqual(['b', 'c', 'a']);
    expect(ids(sortWatchItems(items, 'watched', true))).toEqual(['a', 'c', 'b']);
  });

  it('puts never-cast titles below cast ones, ordered by last update', () => {
    const items = [
      item('newIdle', { updatedAt: 90 }),
      item('cast', { lastCastAt: 5, updatedAt: 1 }),
      item('oldIdle', { updatedAt: 40 })
    ];
    expect(ids(sortWatchItems(items, 'watched', false))).toEqual(['cast', 'newIdle', 'oldIdle']);
  });

  it('keeps never-cast titles at the bottom when the direction is reversed', () => {
    const items = [item('idle', { updatedAt: 90 }), item('cast', { lastCastAt: 5 })];
    expect(ids(sortWatchItems(items, 'watched', true))).toEqual(['cast', 'idle']);
  });

  it('defaults to the watched sort, newest first', () => {
    expect(DEFAULT_WATCH_SORT).toBe('watched');
    expect(naturalAsc(DEFAULT_WATCH_SORT)).toBe(false);
  });
});

describe('sortWatchItems', () => {
  it('sorts by last update, newest first', () => {
    const items = [item('a', { updatedAt: 10 }), item('b', { updatedAt: 30 }), item('c', { updatedAt: 20 })];
    expect(ids(sortWatchItems(items, 'updated', false))).toEqual(['b', 'c', 'a']);
    expect(ids(sortWatchItems(items, 'updated', true))).toEqual(['a', 'c', 'b']);
  });

  it('sorts by when the title was added', () => {
    const items = [item('a', { addedAt: 3, updatedAt: 9 }), item('b', { addedAt: 1, updatedAt: 8 })];
    expect(ids(sortWatchItems(items, 'added', false))).toEqual(['a', 'b']);
  });

  it('sorts by title case-insensitively', () => {
    const items = [item('a', { title: 'zebra' }), item('b', { title: 'Apple' })];
    expect(ids(sortWatchItems(items, 'title', true))).toEqual(['b', 'a']);
    expect(ids(sortWatchItems(items, 'title', false))).toEqual(['a', 'b']);
  });

  it('keeps titles with no year at the bottom in either direction', () => {
    const items = [item('none'), item('old', { year: 1999 }), item('new', { year: 2024 })];
    expect(ids(sortWatchItems(items, 'year', false))).toEqual(['new', 'old', 'none']);
    expect(ids(sortWatchItems(items, 'year', true))).toEqual(['old', 'new', 'none']);
  });

  it('breaks ties on title without flipping with the direction', () => {
    const items = [item('b', { title: 'Beta', updatedAt: 5 }), item('a', { title: 'Alpha', updatedAt: 5 })];
    expect(ids(sortWatchItems(items, 'updated', false))).toEqual(['a', 'b']);
    expect(ids(sortWatchItems(items, 'updated', true))).toEqual(['a', 'b']);
  });

  it('treats missing timestamps as oldest', () => {
    const items = [item('a'), item('b', { updatedAt: 5 })];
    expect(ids(sortWatchItems(items, 'updated', false))).toEqual(['b', 'a']);
  });

  it('does not mutate the input', () => {
    const items = [item('b', { updatedAt: 1 }), item('a', { updatedAt: 2 })];
    sortWatchItems(items, 'updated', false);
    expect(ids(items)).toEqual(['b', 'a']);
  });
});

describe('naturalAsc', () => {
  it('opens titles A→Z and everything else newest-first', () => {
    expect(naturalAsc('title')).toBe(true);
    expect(naturalAsc('updated')).toBe(false);
    expect(naturalAsc('added')).toBe(false);
    expect(naturalAsc('year')).toBe(false);
  });
});
