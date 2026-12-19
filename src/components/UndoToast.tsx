import { useToastStore } from '@/stores/toastStore';

interface UndoToastProps {
  // Clears the bottom tab bar when it's showing
  aboveTabs: boolean;
}

// Floats above the content near the bottom safe area
export const UndoToast = ({ aboveTabs }: UndoToastProps) => {
  const { notice, settle, undo } = useToastStore();
  if (!notice) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-[60] flex justify-center px-4"
      style={{ bottom: `calc(env(safe-area-inset-bottom) + ${aboveTabs ? '4.25rem' : '1rem'})` }}
    >
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-auto flex w-full max-w-sm items-center gap-2 rounded-xl border border-line bg-surface-raised py-1 pl-4 pr-1 text-sm text-fg shadow-xl shadow-black/50"
      >
        <span className="min-w-0 flex-1 truncate">{notice.message}</span>
        {notice.undo && (
          <button
            type="button"
            onClick={undo}
            className="min-h-11 rounded-lg px-3 font-semibold text-link active:opacity-70"
          >
            Undo
          </button>
        )}
        <button
          type="button"
          onClick={settle}
          aria-label="Dismiss"
          className="flex h-11 w-11 items-center justify-center rounded-lg text-lg text-muted active:opacity-70"
        >
          ×
        </button>
      </div>
    </div>
  );
};
