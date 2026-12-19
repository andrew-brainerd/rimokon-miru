import { usePrefsStore } from '@/stores/prefsStore';

// Desktop switch between the poster grid and Cover Flow
export const ViewToggle = () => {
  const coverFlow = usePrefsStore(s => s.desktopCoverFlow);
  const setCoverFlow = usePrefsStore(s => s.setDesktopCoverFlow);

  const option = (label: string, value: boolean) => (
    <button
      type="button"
      aria-pressed={coverFlow === value}
      onClick={() => setCoverFlow(value)}
      className={`rounded-md px-2.5 py-1 text-xs transition-colors ${
        coverFlow === value ? 'bg-accent-soft text-fg' : 'text-subtle hover:text-muted'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div role="group" aria-label="View" className="flex shrink-0 gap-0.5 rounded-lg border border-line p-0.5">
      {option('Grid', false)}
      {option('Cover Flow', true)}
    </div>
  );
};
