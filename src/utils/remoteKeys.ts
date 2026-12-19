export interface RemoteKey {
  // ECP key name
  key: string;
  // Held keys repeat only where a real remote's would
  repeats: boolean;
  // Cover Flow uses these itself while it's on screen
  dpad: boolean;
}

const DPAD = (key: string): RemoteKey => ({ key, repeats: true, dpad: true });
const VOLUME = (key: string): RemoteKey => ({ key, repeats: true, dpad: false });
const ONCE = (key: string): RemoteKey => ({ key, repeats: false, dpad: false });

const KEYS: Record<string, RemoteKey> = {
  ArrowUp: DPAD('Up'),
  ArrowDown: DPAD('Down'),
  ArrowLeft: DPAD('Left'),
  ArrowRight: DPAD('Right'),
  Enter: { key: 'Select', repeats: false, dpad: true },
  Escape: ONCE('Back'),
  Backspace: ONCE('Back'),
  ' ': ONCE('Play'),
  '-': VOLUME('VolumeDown'),
  '=': VOLUME('VolumeUp'),
  '+': VOLUME('VolumeUp'),
  m: ONCE('VolumeMute')
};

type KeyInput = Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'altKey'>;

// The Roku key for a keyboard press, or undefined when it isn't a remote shortcut
export const remoteKeyFor = (e: KeyInput): RemoteKey | undefined => {
  if (e.metaKey || e.ctrlKey || e.altKey) return undefined;
  const name = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  return Object.hasOwn(KEYS, name) ? KEYS[name] : undefined;
};

// Tooltip hints for the on-screen buttons, by ECP key
export const REMOTE_KEY_HINTS: Record<string, string> = {
  Up: '↑',
  Down: '↓',
  Left: '←',
  Right: '→',
  Select: 'Return',
  Back: 'Delete',
  Play: 'Space',
  VolumeDown: '−',
  VolumeUp: '+',
  VolumeMute: 'M'
};

// Fields and sliders keep every key
export const isTypingTarget = (el: Element | null): boolean =>
  !!el?.closest('input, textarea, select, [contenteditable="true"]');

// A focused button or link keeps Return and Space, which activate it
export const isActivatable = (el: Element | null): boolean => !!el?.closest('button, a[href], [role="button"]');
