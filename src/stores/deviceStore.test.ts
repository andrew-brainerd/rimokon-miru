import { beforeEach, describe, expect, it, vi } from 'vitest';

import { deleteDevice, getDevices, saveDevice } from '@/api/watchApi';
import { useDeviceStore } from '@/stores/deviceStore';

vi.mock('@/api/watchApi', () => ({ getDevices: vi.fn(), saveDevice: vi.fn(), deleteDevice: vi.fn() }));

const tv = (ip: string, name = ip) => ({ id: ip, ip, name, pinnedShortcuts: [] });
const names = () => useDeviceStore.getState().devices.map(d => d.name);
const sync = () => useDeviceStore.getState().syncFromBackend();

describe('deviceStore sync', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(getDevices).mockResolvedValue([]);
    useDeviceStore.setState({ devices: [], activeId: null, pendingSaves: [], pendingDeletes: [] });
  });

  it('drops a device removed on another client instead of uploading it again', async () => {
    useDeviceStore.setState({ devices: [tv('1.1.1.1'), tv('2.2.2.2')], activeId: '2.2.2.2' });
    vi.mocked(getDevices).mockResolvedValue([tv('1.1.1.1')]);
    await sync();
    expect(names()).toEqual(['1.1.1.1']);
    expect(useDeviceStore.getState().activeId).toBe('1.1.1.1');
    expect(saveDevice).not.toHaveBeenCalled();
  });

  it('picks up a device added on another client', async () => {
    vi.mocked(getDevices).mockResolvedValue([tv('1.1.1.1', 'Den')]);
    await sync();
    expect(names()).toEqual(['Den']);
  });

  it('keeps and retries an add that failed', async () => {
    vi.mocked(saveDevice).mockRejectedValue(new Error('offline'));
    useDeviceStore.getState().addDevice('Den', '1.1.1.1');
    await sync();
    expect(names()).toEqual(['Den']);
    vi.mocked(saveDevice).mockResolvedValue(undefined);
    vi.mocked(getDevices).mockResolvedValue([tv('1.1.1.1', 'Den')]);
    await sync();
    expect(useDeviceStore.getState().pendingSaves).toEqual([]);
    expect(names()).toEqual(['Den']);
  });

  it('keeps and retries a removal that failed', async () => {
    useDeviceStore.setState({ devices: [tv('1.1.1.1')] });
    vi.mocked(getDevices).mockResolvedValue([tv('1.1.1.1')]);
    vi.mocked(deleteDevice).mockRejectedValue(new Error('offline'));
    useDeviceStore.getState().removeDevice('1.1.1.1');
    await sync();
    expect(names()).toEqual([]);
    vi.mocked(deleteDevice).mockResolvedValue(undefined);
    vi.mocked(getDevices).mockResolvedValue([]);
    await sync();
    expect(useDeviceStore.getState().pendingDeletes).toEqual([]);
  });

  it('ignores a list fetched before a local change', async () => {
    let finish: (value: []) => void = () => {};
    vi.mocked(getDevices).mockReturnValue(new Promise(resolve => (finish = resolve)));
    const running = sync();
    await vi.waitFor(() => expect(getDevices).toHaveBeenCalled());
    useDeviceStore.getState().addDevice('Den', '1.1.1.1');
    finish([]);
    await running;
    expect(names()).toEqual(['Den']);
  });
});
