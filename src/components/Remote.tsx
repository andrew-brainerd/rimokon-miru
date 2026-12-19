import type { ReactNode } from 'react';

import { rokuKeypress } from '@/api/ipc';
import { tapFeedback } from '@/utils/haptics';
import { isMobile } from '@/utils/platform';
import { REMOTE_KEY_HINTS } from '@/utils/remoteKeys';
import {
  BackIcon,
  DownIcon,
  ForwardIcon,
  HomeIcon,
  InfoIcon,
  LeftIcon,
  PlayPauseIcon,
  PowerIcon,
  ReplayIcon,
  RightIcon,
  RewindIcon,
  SearchIcon,
  UpIcon,
  VolumeDownIcon,
  VolumeMuteIcon,
  VolumeUpIcon
} from '@/components/RemoteIcons';

interface RemoteProps {
  ip: string;
}

interface RemoteButtonProps {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  // ECP key, for the tooltip's keyboard shortcut
  ecpKey: string;
  className?: string;
}

// Shared by the remote keys and the pinned-shortcut launchers so they're the same size/shape.
export const remoteButtonClass =
  'flex items-center justify-center rounded-lg border border-line bg-surface-raised py-2.5 text-fg transition-colors hover:border-subtle active:bg-accent active:text-fg';

export const remoteIconClass = 'h-6 w-6';

const RemoteButton = ({ label, icon, onClick, ecpKey, className = remoteButtonClass }: RemoteButtonProps) => (
  <button
    type="button"
    onClick={() => {
      tapFeedback();
      onClick();
    }}
    aria-label={label}
    title={!isMobile && REMOTE_KEY_HINTS[ecpKey] ? `${label} (${REMOTE_KEY_HINTS[ecpKey]})` : label}
    className={className}
  >
    {icon}
  </button>
);

const iconClass = remoteIconClass;
const arrowClass = 'h-8 w-8';
// One arm of the d-pad cross; each arm adds its own outer corners and borders.
const armClass =
  'flex items-center justify-center border-line bg-surface-raised text-fg transition-colors hover:bg-line active:bg-accent';
const volumeClass = 'flex items-center justify-center py-2.5 text-fg transition-colors hover:bg-line active:bg-accent';

const keyProps = (ip: string, ecpKey: string) => ({
  ecpKey,
  onClick: () => {
    rokuKeypress(ip, ecpKey).catch(() => {});
  }
});

// Sits beside the device name, away from the keys used while watching.
export const PowerButton = ({ ip }: RemoteProps) => (
  <RemoteButton
    label="Power"
    icon={<PowerIcon className="h-5 w-5" />}
    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-fg transition-colors hover:text-muted active:bg-accent"
    {...keyProps(ip, 'PowerOff')}
  />
);

export const Remote = ({ ip }: RemoteProps) => {
  const key = (ecpKey: string) => keyProps(ip, ecpKey);

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2">
        <RemoteButton label="Back" icon={<BackIcon className={iconClass} />} {...key('Back')} />
        <RemoteButton label="Home" icon={<HomeIcon className={iconClass} />} {...key('Home')} />
      </div>

      <div className="mx-auto my-1 grid aspect-square w-52 grid-cols-3 grid-rows-3">
        <span />
        <RemoteButton
          label="Up"
          icon={<UpIcon className={arrowClass} />}
          className={`${armClass} rounded-t-xl border-x border-t`}
          {...key('Up')}
        />
        <span />
        <RemoteButton
          label="Left"
          icon={<LeftIcon className={arrowClass} />}
          className={`${armClass} rounded-l-xl border-y border-l`}
          {...key('Left')}
        />
        <div className="flex items-center justify-center bg-surface-raised">
          <RemoteButton
            label="OK"
            icon="OK"
            className="h-16 w-16 rounded-full bg-accent text-lg font-semibold text-on-accent transition hover:bg-accent-hover active:opacity-80"
            {...key('Select')}
          />
        </div>
        <RemoteButton
          label="Right"
          icon={<RightIcon className={arrowClass} />}
          className={`${armClass} rounded-r-xl border-y border-r`}
          {...key('Right')}
        />
        <span />
        <RemoteButton
          label="Down"
          icon={<DownIcon className={arrowClass} />}
          className={`${armClass} rounded-b-xl border-x border-b`}
          {...key('Down')}
        />
        <span />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <RemoteButton label="Rewind" icon={<RewindIcon className={iconClass} />} {...key('Rev')} />
        <RemoteButton label="Play / pause" icon={<PlayPauseIcon className={iconClass} />} {...key('Play')} />
        <RemoteButton label="Fast forward" icon={<ForwardIcon className={iconClass} />} {...key('Fwd')} />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <RemoteButton label="Instant replay" icon={<ReplayIcon className={iconClass} />} {...key('InstantReplay')} />
        <RemoteButton label="Info" icon={<InfoIcon className={iconClass} />} {...key('Info')} />
        <RemoteButton label="Search" icon={<SearchIcon className={iconClass} />} {...key('Search')} />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <RemoteButton label="Mute" icon={<VolumeMuteIcon className={iconClass} />} {...key('VolumeMute')} />
        <div className="col-span-2 grid grid-cols-2 overflow-hidden rounded-lg border border-line bg-surface-raised">
          <RemoteButton
            label="Volume down"
            icon={<VolumeDownIcon className={iconClass} />}
            className={`${volumeClass} border-r border-line`}
            {...key('VolumeDown')}
          />
          <RemoteButton
            label="Volume up"
            icon={<VolumeUpIcon className={iconClass} />}
            className={volumeClass}
            {...key('VolumeUp')}
          />
        </div>
      </div>
    </div>
  );
};
