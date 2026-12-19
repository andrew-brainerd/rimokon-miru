import { describe, expect, it } from 'vitest';
import { remoteKeyFor } from '@/utils/remoteKeys';

const press = (key: string, modifiers = {}) =>
  remoteKeyFor({ key, metaKey: false, ctrlKey: false, altKey: false, ...modifiers })?.key;

describe('remoteKeyFor', () => {
  it('maps navigation, playback and volume keys', () => {
    expect(['ArrowUp', 'Enter', 'Escape', 'Backspace', ' ', '-', '=', '+', 'M'].map(k => press(k))).toEqual([
      'Up',
      'Select',
      'Back',
      'Back',
      'Play',
      'VolumeDown',
      'VolumeUp',
      'VolumeUp',
      'VolumeMute'
    ]);
  });

  it('ignores other keys and modified presses', () => {
    expect(press('x')).toBeUndefined();
    expect(press('constructor')).toBeUndefined();
    expect(press('m', { metaKey: true })).toBeUndefined();
    expect(press('ArrowLeft', { altKey: true })).toBeUndefined();
  });
});
