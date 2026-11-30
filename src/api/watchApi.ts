import { invoke } from '@tauri-apps/api/core';
import { firebaseAuth } from '@/firebase';
import { useConfigStore } from '@/stores/configStore';
import { reportAppError } from '@/api/errorReporter';
import type {
  ShowType,
  StreamingServiceRef,
  WatchListResponse,
  WatchSearchResult,
  WatchStatus
} from '@/types/watch';

// Every call carries a fresh Firebase ID token; the Rust `watch_api` command adds the auth +
// X-Client headers and does the HTTP so we never hit CORS.
const idToken = async (): Promise<string> => {
  const user = firebaseAuth.currentUser;
  if (!user) throw new Error('Not signed in');
  return user.getIdToken();
};

const call = async <T>(method: string, path: string, body?: unknown): Promise<T> => {
  const token = await idToken();
  const base = useConfigStore.getState().apiBase;
  return invoke<T>('watch_api', { method, path, token, body: body ?? null, base }).catch((error: unknown) => {
    void reportAppError(`watch_api:${method} ${path.split('?')[0]}`, String(error));
    throw error;
  });
};

export const getWatchList = (): Promise<WatchListResponse> => call('GET', '/watch/list?client=roku');

// Import net-new videos from the connected account's YouTube "Watchlist" playlist. No-op if the user
// hasn't connected YouTube or has no such playlist. Fired on app open before loading the list.
export interface YoutubeSyncResult {
  imported: number;
  skipped: number;
  connected?: boolean;
  playlistFound?: boolean;
}

export const getYoutubeConnection = (): Promise<{ connected: boolean }> => call('GET', '/watch/youtube/connection');

export const syncYoutubeWatchlist = (): Promise<YoutubeSyncResult> => call('POST', '/watch/youtube/sync');

export const searchWatch = (q: string): Promise<WatchSearchResult[]> =>
  call('GET', `/watch/search?q=${encodeURIComponent(q)}`);

export const addToWatch = (id: string, showType: ShowType, status?: WatchStatus): Promise<unknown> =>
  call('POST', '/watch/list', { id, showType, status });

export const updateWatchItem = (
  id: string,
  patch: {
    status?: WatchStatus;
    progress?: { season: number; episode: number };
    preferredService?: string;
    favorite?: boolean;
  }
): Promise<unknown> => call('PATCH', `/watch/list/${id}`, patch);

// Records the cast against the account (the server stamps the time), so "Last watched" ordering is the
// same on every client. The server also moves a Watchlist title to Watching. Fire-and-forget from the
// cast confirm.
export const markWatchItemCast = (id: string): Promise<unknown> => call('POST', `/watch/list/${id}/cast`);

export const removeFromWatch = (id: string): Promise<unknown> => call('DELETE', `/watch/list/${id}`);

export const getWatchServices = (): Promise<StreamingServiceRef[]> => call('GET', '/watch/services');

export const updateWatchSettings = (services: string[]): Promise<unknown> =>
  call('PUT', '/watch/settings', { services });

// --- Saved Roku devices (synced per user across the app's clients) ---

export interface RemoteDevice {
  id: string;
  name: string;
  ip: string;
  model?: string;
  pinnedShortcuts?: string[];
  updatedAt?: number;
}

export const getDevices = (): Promise<RemoteDevice[]> => call('GET', '/watch/devices');

export const saveDevice = (device: {
  id: string;
  name: string;
  ip: string;
  model?: string;
  pinnedShortcuts?: string[];
}): Promise<unknown> =>
  call('PUT', `/watch/devices/${encodeURIComponent(device.id)}`, {
    name: device.name,
    ip: device.ip,
    model: device.model,
    pinnedShortcuts: device.pinnedShortcuts ?? []
  });

export const deleteDevice = (id: string): Promise<unknown> =>
  call('DELETE', `/watch/devices/${encodeURIComponent(id)}`);

// --- Custom background (synced per user across clients) ---

export interface AccountBackground {
  image: string | null;
  blur: number;
}

export const getBackground = (): Promise<AccountBackground> => call('GET', '/watch/background');

export const saveBackground = (background: AccountBackground): Promise<unknown> =>
  call('PUT', '/watch/background', background);
