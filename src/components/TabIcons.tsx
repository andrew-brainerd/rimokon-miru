import type { ReactNode } from 'react';

import type { TabId } from '@/stores/navStore';

// Bottom tab bar glyphs, drawn to match RemoteIcons (24×24, 2px stroke, inherit `currentColor`).
const TAB_GLYPHS: Record<TabId, ReactNode> = {
  remote: (
    <>
      <rect x="7" y="2.5" width="10" height="19" rx="3" />
      <circle cx="12" cy="8.5" r="2" />
      <path d="M10.5 14h.01M13.5 14h.01M10.5 17.5h.01M13.5 17.5h.01" />
    </>
  ),
  watch: (
    <>
      <rect x="3" y="4.5" width="18" height="12.5" rx="2" />
      <path d="M8 21h8" />
      <path d="M10.5 8.2v5l4-2.5z" fill="currentColor" strokeWidth={1} />
    </>
  ),
  favorites: <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" />,
  library: <path d="M4 6h.01M4 12h.01M4 18h.01M9 6h11M9 12h11M9 18h11" />,
  shortcuts: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
    </>
  )
};

interface TabIconProps {
  id: TabId;
}

export const TabIcon = ({ id }: TabIconProps) => (
  <svg
    viewBox="0 0 24 24"
    className="h-6 w-6"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    {TAB_GLYPHS[id]}
  </svg>
);
