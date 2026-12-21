import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { deleteDevice as apiDeleteDevice, getDevices as apiGetDevices, saveDevice as apiSaveDevice } from '@/api/watchApi';

export interface SavedDevice {
  id: string;
  name: string;
  ip: string;
  model?: string;
  // Pinned shortcut ids for this device (Roku channelIds or tvinput.* input ids).
  pinnedShortcuts?: string[];
}

interface DeviceState {
  devices: SavedDevice[];
  activeId: string | null;
  // Ids changed on this client that the account hasn't accepted yet; retried on the next sync.
  pendingSaves: string[];
  pendingDeletes: string[];
  addDevice: (name: string, ip: string) => void;
  removeDevice: (id: string) => void;
  setActive: (id: string) => void;
  togglePin: (deviceId: string, shortcutId: string) => void;
  syncFromBackend: () => Promise<void>;
}

// Saved Rokos are cached in localStorage AND synced to the user's account (brainerd-api
// `/watch/devices`) so a device added on one client appears on the others. The active
// device stays per-client (which TV you're controlling right now). The device id is its IP.
// The account's list wins, except for this client's pending changes.

// Bumped on every local change so a sync already in flight doesn't overwrite it.
let localGeneration = 0;

const withId = (ids: string[], id: string): string[] => (ids.includes(id) ? ids : [...ids, id]);
const withoutId = (ids: string[], id: string): string[] => ids.filter(i => i !== id);

const sendPending = async (): Promise<void> => {
  const { pendingSaves, pendingDeletes } = useDeviceStore.getState();

  for (const id of pendingDeletes) {
    if (!useDeviceStore.getState().pendingDeletes.includes(id)) continue;
    try {
      await apiDeleteDevice(id);
      useDeviceStore.setState(state => ({ pendingDeletes: withoutId(state.pendingDeletes, id) }));
    } catch {
      // Stays pending.
    }
  }

  for (const id of pendingSaves) {
    const find = () => useDeviceStore.getState().devices.find(d => d.id === id);
    const device = find();
    if (!device) continue;
    try {
      await apiSaveDevice(device);
      // Changed again while saving: keep it pending so the newer version is sent too.
      if (JSON.stringify(find()) === JSON.stringify(device)) {
        useDeviceStore.setState(state => ({ pendingSaves: withoutId(state.pendingSaves, id) }));
      }
    } catch {
      // Stays pending.
    }
  }
};

// One at a time, so quick changes reach the account in order.
let queue: Promise<void> = Promise.resolve();
const pushPending = (): Promise<void> => {
  queue = queue.then(sendPending);
  return queue;
};

export const useDeviceStore = create<DeviceState>()(
  persist(
    (set, get) => ({
      devices: [],
      activeId: null,
      pendingSaves: [],
      pendingDeletes: [],

      addDevice: (name, ip) => {
        const trimmedIp = ip.trim();
        const trimmedName = name.trim() || trimmedIp;
        const state = get();
        const exists = state.devices.some(d => d.ip === trimmedIp);
        const devices = exists
          ? state.devices.map(d => (d.ip === trimmedIp ? { ...d, name: trimmedName } : d))
          : [...state.devices, { id: trimmedIp, name: trimmedName, ip: trimmedIp, pinnedShortcuts: [] }];
        localGeneration += 1;
        set({
          devices,
          activeId: state.activeId ?? trimmedIp,
          pendingSaves: withId(state.pendingSaves, trimmedIp),
          pendingDeletes: withoutId(state.pendingDeletes, trimmedIp)
        });
        void pushPending();
      },

      removeDevice: id => {
        localGeneration += 1;
        set(state => ({
          devices: state.devices.filter(d => d.id !== id),
          activeId: state.activeId === id ? null : state.activeId,
          pendingSaves: withoutId(state.pendingSaves, id),
          pendingDeletes: withId(state.pendingDeletes, id)
        }));
        void pushPending();
      },

      setActive: id => set({ activeId: id }),

      togglePin: (deviceId, shortcutId) => {
        const devices = get().devices.map(d => {
          if (d.id !== deviceId) return d;
          const pins = d.pinnedShortcuts ?? [];
          const pinnedShortcuts = pins.includes(shortcutId)
            ? pins.filter(s => s !== shortcutId)
            : [...pins, shortcutId];
          return { ...d, pinnedShortcuts };
        });
        localGeneration += 1;
        set({ devices, pendingSaves: withId(get().pendingSaves, deviceId) });
        void pushPending();
      },

      syncFromBackend: async () => {
        await pushPending();
        const generation = localGeneration;
        try {
          const remote = await apiGetDevices();
          if (generation !== localGeneration) return;
          const { devices, pendingSaves, pendingDeletes } = get();
          const merged: SavedDevice[] = remote
            .filter(r => !pendingDeletes.includes(r.id) && !pendingSaves.includes(r.id))
            .map(r => ({
              id: r.id,
              name: r.name,
              ip: r.ip,
              model: r.model,
              pinnedShortcuts: r.pinnedShortcuts ?? []
            }));
          merged.push(...devices.filter(d => pendingSaves.includes(d.id)));
          const currentActive = get().activeId;
          const activeId = currentActive && merged.some(d => d.id === currentActive) ? currentActive : merged[0]?.id ?? null;
          set({ devices: merged, activeId });
        } catch {
          // Offline or not signed in — keep the local cache.
        }
      }
    }),
    { name: 'rimokon-miru-devices' }
  )
);
