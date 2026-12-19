import { useEffect } from 'react';
import { rokuKeypress } from '@/api/ipc';
import { hasOverlay } from '@/hooks/useOverlay';
import { isActivatable, isTypingTarget, remoteKeyFor } from '@/utils/remoteKeys';

// macOS repeats held keys faster than a Roku handles them
const REPEAT_MS = 150;

interface KeyboardRemoteOptions {
  // Active device; undefined turns the shortcuts off
  ip: string | undefined;
  // False while Cover Flow is using the arrows and Return
  dpad: boolean;
  // False where Escape closes the window instead of going Back
  escape?: boolean;
}

// Drives the active Roku from the keyboard
export const useKeyboardRemote = ({ ip, dpad, escape = true }: KeyboardRemoteOptions): void => {
  useEffect(() => {
    if (!ip) return;
    let lastSent = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      const remote = remoteKeyFor(e);
      if (!remote || (remote.dpad && !dpad) || hasOverlay()) return;
      if (e.key === 'Escape' && !escape) return;
      const focused = document.activeElement;
      if (isTypingTarget(focused)) return;
      if ((e.key === 'Enter' || e.key === ' ') && isActivatable(focused)) return;

      e.preventDefault();
      if (e.repeat && (!remote.repeats || e.timeStamp - lastSent < REPEAT_MS)) return;
      lastSent = e.timeStamp;
      rokuKeypress(ip, remote.key).catch(() => {});
    };

    // Capture phase: decide before an Escape handler closes the dialog this press belongs to.
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [ip, dpad, escape]);
};
