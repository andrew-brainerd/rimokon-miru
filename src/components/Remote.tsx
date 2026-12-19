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
  SelectIcon,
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
}

// Shared by the remote keys and the pinned-shortcut launchers so they're the same size/shape.
export const remoteButtonClass =
  'flex items-center justify-center rounded-lg border border-line py-2.5 text-fg transition-colors hover:border-subtle active:bg-accent active:text-fg';

export const remoteIconClass = 'h-6 w-6';

const RemoteButton = ({ label, icon, onClick, ecpKey }: RemoteButtonProps) => (
  <button
    type="button"
    onClick={() => {
      tapFeedback();
      onClick();
    }}
    aria-label={label}
    title={!isMobile && REMOTE_KEY_HINTS[ecpKey] ? `${label} (${REMOTE_KEY_HINTS[ecpKey]})` : label}
    className={remoteButtonClass}
  >
    {icon}
  </button>
);

const iconClass = remoteIconClass;

export const Remote = ({ ip }: RemoteProps) => {
  const key = (ecpKey: string) => ({
    ecpKey,
    onClick: () => {
      rokuKeypress(ip, ecpKey).catch(() => {});
    }
  });

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-3 gap-2">
        <RemoteButton label="Power" icon={<PowerIcon className={iconClass} />} {...key('PowerOff')} />
        <RemoteButton label="Home" icon={<HomeIcon className={iconClass} />} {...key('Home')} />
        <RemoteButton label="Back" icon={<BackIcon className={iconClass} />} {...key('Back')} />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <span />
        <RemoteButton label="Up" icon={<UpIcon className={iconClass} />} {...key('Up')} />
        <span />
        <RemoteButton label="Left" icon={<LeftIcon className={iconClass} />} {...key('Left')} />
        <RemoteButton label="OK" icon={<SelectIcon className={iconClass} />} {...key('Select')} />
        <RemoteButton label="Right" icon={<RightIcon className={iconClass} />} {...key('Right')} />
        <span />
        <RemoteButton label="Down" icon={<DownIcon className={iconClass} />} {...key('Down')} />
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
        <RemoteButton label="Volume down" icon={<VolumeDownIcon className={iconClass} />} {...key('VolumeDown')} />
        <RemoteButton label="Mute" icon={<VolumeMuteIcon className={iconClass} />} {...key('VolumeMute')} />
        <RemoteButton label="Volume up" icon={<VolumeUpIcon className={iconClass} />} {...key('VolumeUp')} />
      </div>
    </div>
  );
};
