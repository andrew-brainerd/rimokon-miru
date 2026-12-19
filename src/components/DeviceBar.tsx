import { useEffect, useState } from 'react';
import { useDeviceStore, type SavedDevice } from '@/stores/deviceStore';
import { rokuDeviceInfo, rokuDiscover, type FoundRoku } from '@/api/ipc';

export const DeviceBar = () => {
  const { devices, activeId, addDevice, removeDevice, setActive } = useDeviceStore();
  const [name, setName] = useState('');
  const [ip, setIp] = useState('');
  const [status, setStatus] = useState<string | null>(null);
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
    setStatus('checking…');
    rokuDeviceInfo(activeIp)
      .then(info => {
        if (!cancelled) setStatus(`${info.name} · ${info.model} · ${info.power_on ? 'on' : 'standby'}`);
      })
      .catch(() => {
        if (!cancelled) setStatus('unreachable');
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
  };

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-3">
      <div className="flex items-center gap-2">
        <select
          value={activeId ?? ''}
          onChange={e => setActive(e.target.value)}
          className="min-w-0 flex-1 rounded-lg border border-line bg-surface-raised px-2 py-2 text-sm text-fg"
        >
          {devices.length === 0 && <option value="">No devices — add one below</option>}
          {devices.map(d => (
            <option key={d.id} value={d.id}>
              {d.name} ({d.ip})
            </option>
          ))}
        </select>
        {active && (
          <button
            type="button"
            onClick={() => removeDevice(active.id)}
            className="rounded-lg border border-line px-2 py-2 text-sm text-muted hover:text-danger"
            aria-label="Remove device"
          >
            ✕
          </button>
        )}
      </div>

      {active && <p className="px-1 text-xs text-subtle">{status ?? 'checking…'}</p>}

      <button
        type="button"
        onClick={find}
        disabled={searching}
        className="min-h-11 rounded-lg border border-line bg-surface-raised px-3 text-sm font-semibold text-fg active:bg-line disabled:opacity-60"
      >
        {searching ? 'Looking for Roku devices…' : 'Find Roku Devices'}
      </button>

      {found?.length === 0 && (
        <p className="px-1 text-xs text-muted">No Roku devices found. Check that you’re on the same Wi-Fi as the TV.</p>
      )}

      {found && found.length > 0 && (
        <ul aria-label="Roku devices found" className="divide-y divide-line rounded-lg border border-line">
          {found.map(roku => (
            <li key={roku.ip} className="flex min-h-12 items-center gap-3 px-3 py-1.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-fg">{roku.name}</p>
                <p className="truncate text-xs text-subtle">
                  {roku.model} · {roku.ip}
                </p>
              </div>
              {devices.some(d => d.ip === roku.ip) ? (
                <span className="px-3 text-xs text-muted">Added</span>
              ) : (
                <button
                  type="button"
                  onClick={() => addDevice(roku.name, roku.ip)}
                  aria-label={`Add ${roku.name}`}
                  className="min-h-11 px-3 text-sm font-semibold text-link"
                >
                  Add
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {stale.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="px-1 text-xs text-muted">
            Saved, but not found on this network. Remove any you no longer use; one that’s unplugged won’t show up either.
          </p>
          <ul aria-label="Saved devices not found" className="divide-y divide-line rounded-lg border border-line">
            {stale.map(d => (
              <li key={d.id} className="flex min-h-12 items-center gap-3 px-3 py-1.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-fg">{d.name}</p>
                  <p className="truncate text-xs text-subtle">{d.ip}</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeDevice(d.id)}
                  aria-label={`Remove ${d.name}`}
                  className="min-h-11 px-3 text-sm font-semibold text-danger"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex items-center gap-2">
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Name"
          className="w-24 rounded-lg border border-line bg-surface-raised px-2 py-2 text-sm text-fg placeholder:text-subtle"
        />
        <input
          value={ip}
          onChange={e => setIp(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && onAdd()}
          placeholder="192.168.4.61"
          inputMode="decimal"
          className="min-w-0 flex-1 rounded-lg border border-line bg-surface-raised px-2 py-2 text-sm text-fg placeholder:text-subtle"
        />
        <button
          type="button"
          onClick={onAdd}
          className="rounded-lg bg-accent px-3 py-2 text-sm font-medium text-on-accent hover:bg-accent-hover"
        >
          Add
        </button>
      </div>
    </div>
  );
};
