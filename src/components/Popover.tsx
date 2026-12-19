import { useEffect, useRef } from 'react';
import { popoverDismiss, popoverOpenMain, popoverResize } from '@/api/ipc';
import { DeviceSwitcher } from '@/components/DeviceSwitcher';
import { NowPlaying } from '@/components/NowPlaying';
import { PinnedShortcuts } from '@/components/PinnedShortcuts';
import { PowerButton, Remote } from '@/components/Remote';
import { useKeyboardRemote } from '@/hooks/useKeyboardRemote';
import { useStoreSync } from '@/hooks/useStoreSync';
import { useDeviceStore } from '@/stores/deviceStore';

// The Mac menu bar remote (src-tauri/src/popover.rs), shown in its own small window
export const Popover = () => {
  const active = useDeviceStore(s => s.devices.find(d => d.id === s.activeId));
  const contentRef = useRef<HTMLDivElement>(null);

  useStoreSync();
  useKeyboardRemote({ ip: active?.ip, dpad: true, escape: false });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      popoverDismiss().catch(() => {});
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    let last = 0;
    const observer = new ResizeObserver(() => {
      const height = Math.ceil(el.offsetHeight);
      if (height === last) return;
      last = height;
      popoverResize(height).catch(() => {});
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="no-scrollbar h-full overflow-y-auto">
      <div ref={contentRef} className="flex flex-col gap-3 p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1">
            <DeviceSwitcher onManage={() => popoverOpenMain(true).catch(() => {})} />
            {active && <PowerButton ip={active.ip} />}
          </div>
          <button
            type="button"
            onClick={() => popoverOpenMain(false).catch(() => {})}
            className="rounded-md px-2 py-1 text-xs text-subtle transition-colors hover:text-fg"
          >
            Open app
          </button>
        </div>
        {active ? (
          <>
            <NowPlaying ip={active.ip} />
            <Remote ip={active.ip} />
            <PinnedShortcuts ip={active.ip} pinnedIds={active.pinnedShortcuts ?? []} />
          </>
        ) : (
          <p className="py-4 text-center text-sm text-subtle">Add or pick a Roku in the app.</p>
        )}
      </div>
    </div>
  );
};
