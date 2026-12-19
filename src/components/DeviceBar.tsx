import { useEffect, useState } from 'react';
import { useDeviceStore, type SavedDevice } from '@/stores/deviceStore';
import { rokuDeviceInfo, rokuDiscover, type FoundRoku } from '@/api/ipc';
import { SettingsGroup, SettingsRow } from '@/components/SettingsList';

const CheckIcon = () => (
  <svg
    viewBox="0 0 24 24"
    className="h-5 w-5 shrink-0 text-link"
    fill="none"
    stroke="currentColor"
    strokeWidth={2.5}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);

interface RemoveButtonProps {
  name: string;
  onClick: () => void;
}

const RemoveButton = ({ name, onClick }: RemoveButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={`Remove ${name}`}
    className="-mr-2 min-h-11 shrink-0 px-2 text-base text-danger"
  >
    Remove
  </button>
);

export const DeviceBar = () => {
  const { devices, activeId, addDevice, removeDevice, setActive } = useDeviceStore();
  const [name, setName] = useState('');
  const [ip, setIp] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [manual, setManual] = useState(false);
  const [searching, setSearching] = useState(false);
  const [found, setFound] = useState<FoundRoku[] | null>(null);
  const [missing, setMissing] = useState<SavedDevice[]>([]);

  const active = devices.find(d => d.id === activeId);
  const activeIp = active?.ip;
  const stale = missing.filter(d => devices.some(saved => saved.id === d.id));

  useEffect(() => {
    if (!activeIp) {
      setStatus(null);
      return;
    }
    let cancelled = false;
    setStatus('Checking…');
    rokuDeviceInfo(activeIp)
      .then(info => {
        if (!cancelled) setStatus(`${info.model} · ${info.power_on ? 'On' : 'Standby'}`);
      })
      .catch(() => {
        if (!cancelled) setStatus('Unreachable');
      });
    return () => {
      cancelled = true;
    };
  }, [activeIp]);

  const find = async () => {
    setSearching(true);
    setFound(null);
    setMissing([]);
    // A failed search (no network) reads the same as an empty one: nothing found, check the Wi-Fi
    const rokus = await rokuDiscover().catch(() => []);
    setFound(rokus);
    // Finding nothing usually means the wrong network, so saved devices are only questioned when
    // others answered, and only after a second, slower try.
    if (rokus.length > 0) {
      const unseen = devices.filter(d => !rokus.some(roku => roku.ip === d.ip));
      const answered = await Promise.all(
        unseen.map(d =>
          rokuDeviceInfo(d.ip).then(
            () => true,
            () => false
          )
        )
      );
      setMissing(unseen.filter((_, i) => !answered[i]));
    }
    setSearching(false);
  };

  const onAdd = () => {
    const trimmedIp = ip.trim();
    if (!trimmedIp) return;
    addDevice(name.trim() || trimmedIp, trimmedIp);
    setName('');
    setIp('');
    setManual(false);
  };

  const unsaved = found?.filter(roku => !devices.some(d => d.ip === roku.ip)) ?? [];

  return (
    <>
      <SettingsGroup
        title="Devices"
        action={
          devices.length > 0 && (
            <button
              type="button"
              onClick={() => setEditing(e => !e)}
              className="-my-3 -mr-2 min-h-11 px-2 text-[15px] text-link"
            >
              {editing ? 'Done' : 'Edit'}
            </button>
          )
        }
        footer={
          searching
            ? null
            : found?.length === 0
              ? 'No Roku devices found. Check that you’re on the same Wi-Fi as the TV.'
              : found && unsaved.length === 0
                ? 'Every Roku on this network is already added.'
                : null
        }
      >
        {devices.map(d => (
          <SettingsRow
            key={d.id}
            label={d.name}
            detail={d.id === activeId ? (status ?? 'Checking…') : d.ip}
            selected={d.id === activeId}
            onClick={editing ? undefined : () => setActive(d.id)}
            trailing={
              editing ? (
                <RemoveButton name={d.name} onClick={() => removeDevice(d.id)} />
              ) : (
                d.id === activeId && <CheckIcon />
              )
            }
          />
        ))}
        <SettingsRow
          label={searching ? 'Looking for Roku devices…' : 'Find Roku Devices'}
          tone="action"
          onClick={find}
          disabled={searching}
        />
        <SettingsRow label="Add by IP Address" tone="action" onClick={() => setManual(m => !m)} />
        {manual && (
          <form
            className="flex items-center gap-3 px-4"
            onSubmit={e => {
              e.preventDefault();
              onAdd();
            }}
          >
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Name"
              aria-label="Name"
              className="min-h-12 w-24 bg-transparent text-base text-fg placeholder:text-subtle"
            />
            <input
              value={ip}
              onChange={e => setIp(e.target.value)}
              placeholder="192.168.4.61"
              aria-label="IP address"
              inputMode="decimal"
              className="min-h-12 min-w-0 flex-1 bg-transparent text-base text-fg placeholder:text-subtle"
            />
            <button type="submit" disabled={!ip.trim()} className="min-h-11 text-base text-link disabled:opacity-40">
              Add
            </button>
          </form>
        )}
      </SettingsGroup>

      {unsaved.length > 0 && (
        <SettingsGroup title="Found on this network">
          {unsaved.map(roku => (
            <SettingsRow
              key={roku.ip}
              label={roku.name}
              detail={`${roku.model} · ${roku.ip}`}
              trailing={
                <button
                  type="button"
                  onClick={() => addDevice(roku.name, roku.ip)}
                  aria-label={`Add ${roku.name}`}
                  className="-mr-2 min-h-11 px-2 text-base text-link"
                >
                  Add
                </button>
              }
            />
          ))}
        </SettingsGroup>
      )}

      {stale.length > 0 && (
        <SettingsGroup
          title="Saved, but not found"
          footer="Remove any you no longer use. One that’s unplugged won’t show up either."
        >
          {stale.map(d => (
            <SettingsRow
              key={d.id}
              label={d.name}
              detail={d.ip}
              trailing={<RemoveButton name={d.name} onClick={() => removeDevice(d.id)} />}
            />
          ))}
        </SettingsGroup>
      )}
    </>
  );
};
