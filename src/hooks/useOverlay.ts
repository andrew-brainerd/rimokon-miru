import { useEffect, useRef } from 'react';

// Open dialogs, topmost last. Escape closes only the topmost, and the keyboard remote pauses while any is open.
const overlays: { close: () => void }[] = [];

export const hasOverlay = (): boolean => overlays.length > 0;

const onKeyDown = (e: KeyboardEvent) => {
  if (e.key !== 'Escape' || e.defaultPrevented) return;
  const top = overlays[overlays.length - 1];
  if (!top) return;
  e.preventDefault();
  top.close();
};

export const useOverlay = (open: boolean, onClose: () => void): void => {
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const entry = { close: () => closeRef.current() };
    if (overlays.length === 0) window.addEventListener('keydown', onKeyDown);
    overlays.push(entry);
    return () => {
      overlays.splice(overlays.indexOf(entry), 1);
      if (overlays.length === 0) window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);
};
