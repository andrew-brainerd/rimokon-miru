import { TabIcon } from '@/components/TabIcons';
import type { TabId } from '@/stores/navStore';

interface BottomTabBarProps {
  tabs: { id: TabId; label: string }[];
  active: TabId;
  onSelect: (id: TabId) => void;
}

// Phone and narrow-window navigation. Fills the bottom safe area itself so its background reaches the edge.
export const BottomTabBar = ({ tabs, active, onSelect }: BottomTabBarProps) => (
  <nav
    role="tablist"
    className="grid shrink-0 auto-cols-fr grid-flow-col border-t border-line bg-surface"
    style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 0.375rem)' }}
  >
    {tabs.map(t => (
      <button
        key={t.id}
        type="button"
        role="tab"
        aria-selected={active === t.id}
        onClick={() => onSelect(t.id)}
        className={`flex min-h-12 flex-col items-center justify-center gap-0.5 pt-1.5 text-[11px] font-medium transition-colors ${
          active === t.id ? 'text-link' : 'text-muted hover:text-fg'
        }`}
      >
        <TabIcon id={t.id} />
        {t.label}
      </button>
    ))}
  </nav>
);
