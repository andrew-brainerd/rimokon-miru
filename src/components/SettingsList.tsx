import type { ReactNode } from 'react';

interface SettingsGroupProps {
  title?: string;
  action?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}

// Grouped rows in the style of the iOS Settings app: title above, rows in one card, help text below
export const SettingsGroup = ({ title, action, footer, children }: SettingsGroupProps) => (
  <section className="mt-6 first:mt-2">
    {(title || action) && (
      <div className="flex items-end justify-between px-4 pb-1.5">
        <h3 className="text-[13px] text-muted">{title}</h3>
        {action}
      </div>
    )}
    <div className="divide-y divide-line overflow-hidden rounded-xl bg-surface-raised">{children}</div>
    {footer && <p className="px-4 pt-1.5 text-[13px] leading-snug text-muted">{footer}</p>}
  </section>
);

interface SettingsRowProps {
  label: ReactNode;
  detail?: ReactNode;
  trailing?: ReactNode;
  leading?: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  tone?: 'default' | 'action' | 'danger';
  selected?: boolean;
}

const TONES = { default: 'text-fg', action: 'text-link', danger: 'text-danger' };

export const SettingsRow = ({
  label,
  detail,
  trailing,
  leading,
  onClick,
  disabled,
  tone = 'default',
  selected
}: SettingsRowProps) => {
  const content = (
    <>
      {leading}
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-base ${TONES[tone]}`}>{label}</span>
        {detail && <span className="block truncate text-[13px] text-muted">{detail}</span>}
      </span>
      {trailing}
    </>
  );
  const className = 'flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left';

  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={`${className} transition-colors active:bg-line disabled:opacity-50`}
    >
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  );
};

interface SettingsToggleProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export const SettingsToggle = ({ label, checked, onChange }: SettingsToggleProps) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className="flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left"
  >
    <span className="min-w-0 flex-1 text-base text-fg">{label}</span>
    <span
      className={`relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors ${checked ? 'bg-accent' : 'bg-line'}`}
    >
      <span
        className={`absolute left-0.5 top-0.5 h-[27px] w-[27px] rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5' : ''
        }`}
      />
    </span>
  </button>
);
