// Subset of the brainerd-api /watch response shapes the app needs (mirrors src/types/watch.ts there).
export type WatchStatus = 'watchlist' | 'watching' | 'completed' | 'dropped';
export type ShowType = 'movie' | 'series' | 'video';

export interface RokuDeepLink {
  app: string;
  channelId?: string;
  contentId: string;
  mediaType: string;
}

export interface StreamingServiceRef {
  id: string;
  name: string;
  imageUrl?: string;
}

export interface StreamingOption {
  service: StreamingServiceRef;
  // 'free' | 'subscription' | 'buy' | 'rent' | 'addon' — how the title is accessible on this service.
  type: string;
  // Present when type === 'addon': the extra channel/subscription required (e.g. Crunchyroll on Prime).
  addon?: { id: string; name: string };
  link: string;
  price?: { formatted: string };
  roku?: RokuDeepLink;
  // Set by the streaming API when the listing leaves the service soon; expiresOn is unix seconds.
  expiresSoon?: boolean;
  expiresOn?: number;
}

export interface Trailer {
  site: string;
  key: string;
  name?: string;
}

export interface WatchSeason {
  title?: string;
  episodes: unknown[];
}

// The last episode watched
export interface SeriesProgress {
  season: number;
  episode: number;
  updatedAt?: number;
}

export interface WatchMedia {
  id: string;
  // Absent = 'motn' (streaming API); 'youtube' = an imported video (cast via the YouTube channel).
  source?: 'motn' | 'youtube';
  youtube?: { videoId: string; channelTitle?: string; duration?: number };
  showType: ShowType;
  title: string;
  year?: number;
  overview?: string;
  genres?: { id: string; name: string }[];
  runtime?: number;
  seasonCount?: number;
  poster?: string;
  seasons?: WatchSeason[];
  streamingOptions: StreamingOption[];
  trailer?: Trailer;
}

export interface WatchListItem {
  id: string;
  showType: ShowType;
  status: WatchStatus;
  addedAt?: number;
  updatedAt?: number;
  // Last time this title was cast to a TV (stamped server-side on a confirmed cast).
  lastCastAt?: number;
  progress?: SeriesProgress;
  media?: WatchMedia;
  // Streaming service id the user picked to cast this title (persisted via the API).
  preferredService?: string;
  // Whether the user starred this title (shown in the Favorites tab); persisted via the API.
  favorite?: boolean;
}

export interface WatchSettings {
  country: string;
  services: string[];
}

export interface WatchListResponse {
  items: WatchListItem[];
  settings: WatchSettings;
}

export interface WatchSearchResult {
  id: string;
  title: string;
  showType: ShowType;
  year?: number;
  overview?: string;
  genres?: { id: string; name: string }[];
  runtime?: number;
  seasonCount?: number;
  poster?: string;
  seasons?: WatchSeason[];
}
