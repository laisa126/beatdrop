import { create } from 'zustand';
import { MMKV } from 'react-native-mmkv';
import { LyricLine } from '../utils/lrcParser';
import { DynamicPalette, defaultPalette } from '../theme/theme';

// ─── MMKV storage ────────────────────────────────────────────────────────────
const storage = new MMKV({ id: 'beatdrop-store' });

function persist<T>(key: string, value: T): void {
  try {
    storage.set(key, JSON.stringify(value));
  } catch {}
}

function hydrate<T>(key: string, fallback: T): T {
  try {
    const raw = storage.getString(key);
    if (raw !== undefined) return JSON.parse(raw) as T;
  } catch {}
  return fallback;
}

// ─── Types ───────────────────────────────────────────────────────────────────
export interface Track {
  id: string;
  url: string;
  title: string;
  artist: string;
  album: string;
  artwork: string | null;
  duration: number; // seconds
  bpm: number | null;
  key: string | null;
  localLrcPath: string | null;
  dateAdded?: number; // ms timestamp
}

export type RepeatMode = 'off' | 'one' | 'all';
export type SortMode = 'title_asc' | 'title_desc' | 'artist_asc' | 'recent' | 'duration_asc' | 'duration_desc';
export type EnergyArc = 'warmup' | 'peak' | 'chill';

// ─── Playlists ────────────────────────────────────────────────────────────────
export interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: number;
}

// ─── Store Interface ──────────────────────────────────────────────────────────
export interface PlayerState {
  // Library
  tracks: Track[];
  setTracks: (tracks: Track[]) => void;
  sortMode: SortMode;
  setSortMode: (m: SortMode) => void;

  // Playback
  currentTrack: Track | null;
  isPlaying: boolean;
  position: number;
  duration: number;
  volume: number;
  shuffle: boolean;
  repeat: RepeatMode;
  queue: Track[];
  originalQueue: Track[];

  setCurrentTrack: (track: Track | null) => void;
  setIsPlaying: (v: boolean) => void;
  setPosition: (v: number) => void;
  setDuration: (v: number) => void;
  setVolume: (v: number) => void;
  toggleShuffle: () => void;
  setRepeat: (v: RepeatMode) => void;
  setQueue: (tracks: Track[]) => void;
  setOriginalQueue: (tracks: Track[]) => void;

  // Liked tracks
  likedTrackIds: string[];
  toggleLike: (id: string) => void;
  isLiked: (id: string) => boolean;

  // Play history (track ids, newest first)
  playHistory: string[];
  addToHistory: (id: string) => void;
  getRecentTracks: (limit: number) => Track[];

  // Lyrics
  lyrics: LyricLine[];
  lyricsLoading: boolean;
  lyricsError: string | null;
  setLyrics: (lines: LyricLine[]) => void;
  setLyricsLoading: (v: boolean) => void;
  setLyricsError: (v: string | null) => void;

  // Dynamic palette
  palette: DynamicPalette;
  setPalette: (p: DynamicPalette) => void;

  // DJ Mode
  djModeActive: boolean;
  djBpmA: number | null;
  djBpmB: number | null;
  djTrackA: Track | null;
  djTrackB: Track | null;
  djCrossfader: number;
  djCrossfadeDuration: number;
  djEnergyArc: EnergyArc;
  djBeatSync: boolean;
  djAutoMix: boolean;
  djSmartQueue: boolean;

  setDjModeActive: (v: boolean) => void;
  setDjTrackA: (t: Track | null) => void;
  setDjTrackB: (t: Track | null) => void;
  setDjBpmA: (v: number | null) => void;
  setDjBpmB: (v: number | null) => void;
  setDjCrossfader: (v: number) => void;
  setDjCrossfadeDuration: (v: number) => void;
  setDjEnergyArc: (v: EnergyArc) => void;
  toggleDjBeatSync: () => void;
  toggleDjAutoMix: () => void;
  toggleDjSmartQueue: () => void;

  // UI
  nowPlayingVisible: boolean;
  setNowPlayingVisible: (v: boolean) => void;
  libraryLoading: boolean;
  setLibraryLoading: (v: boolean) => void;
  libraryPermission: boolean;
  setLibraryPermission: (v: boolean) => void;

  // Search
  searchQuery: string;
  searchResults: Track[];
  setSearchQuery: (v: string) => void;
  setSearchResults: (v: Track[]) => void;

  // Playlists
  playlists: Playlist[];
  createPlaylist: (name: string) => string;
  deletePlaylist: (id: string) => void;
  renamePlaylist: (id: string, name: string) => void;
  addTrackToPlaylist: (playlistId: string, trackId: string) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  getPlaylistTracks: (playlistId: string) => Track[];

  // Sleep timer
  sleepTimerEnd: number | null;   // ms timestamp when timer fires
  setSleepTimerEnd: (v: number | null) => void;
}

// ─── Persisted initial values ─────────────────────────────────────────────────
const initLiked = hydrate<string[]>('liked_track_ids', []);
const initRepeat = hydrate<RepeatMode>('repeat_mode', 'off');
const initShuffle = hydrate<boolean>('shuffle', false);
const initVolume = hydrate<number>('volume', 1);
const initHistory = hydrate<string[]>('play_history', []);
const initSortMode = hydrate<SortMode>('sort_mode', 'title_asc');
const initPlaylists = hydrate<Playlist[]>('playlists', []);

// ─── Store ────────────────────────────────────────────────────────────────────
export const useStore = create<PlayerState>((set, get) => ({
  // Library
  tracks: [],
  setTracks: (tracks) => set({ tracks }),
  sortMode: initSortMode,
  setSortMode: (m) => {
    persist('sort_mode', m);
    set({ sortMode: m });
  },

  // Playback
  currentTrack: null,
  isPlaying: false,
  position: 0,
  duration: 0,
  volume: initVolume,
  shuffle: initShuffle,
  repeat: initRepeat,
  queue: [],
  originalQueue: [],

  setCurrentTrack: (track) => set({ currentTrack: track }),
  setIsPlaying: (v) => set({ isPlaying: v }),
  setPosition: (v) => set({ position: v }),
  setDuration: (v) => set({ duration: v }),
  setVolume: (v) => {
    persist('volume', v);
    set({ volume: v });
  },
  toggleShuffle: () => set((s) => {
    const newVal = !s.shuffle;
    persist('shuffle', newVal);
    return { shuffle: newVal };
  }),
  setRepeat: (v) => {
    persist('repeat_mode', v);
    set({ repeat: v });
  },
  setQueue: (tracks) => set({ queue: tracks }),
  setOriginalQueue: (tracks) => set({ originalQueue: tracks }),

  // Liked tracks
  likedTrackIds: initLiked,
  toggleLike: (id) => set((s) => {
    const exists = s.likedTrackIds.includes(id);
    const updated = exists
      ? s.likedTrackIds.filter((lid) => lid !== id)
      : [...s.likedTrackIds, id];
    persist('liked_track_ids', updated);
    return { likedTrackIds: updated };
  }),
  isLiked: (id) => get().likedTrackIds.includes(id),

  // Play history
  playHistory: initHistory,
  addToHistory: (id) => set((s) => {
    // Remove if already in history, push to front, cap at 200
    const filtered = s.playHistory.filter((hid) => hid !== id);
    const updated = [id, ...filtered].slice(0, 200);
    persist('play_history', updated);
    return { playHistory: updated };
  }),
  getRecentTracks: (limit) => {
    const { playHistory, tracks } = get();
    const trackMap = new Map(tracks.map((t) => [t.id, t]));
    return playHistory
      .slice(0, limit)
      .map((id) => trackMap.get(id))
      .filter(Boolean) as Track[];
  },

  // Lyrics
  lyrics: [],
  lyricsLoading: false,
  lyricsError: null,
  setLyrics: (lines) => set({ lyrics: lines, lyricsError: null }),
  setLyricsLoading: (v) => set({ lyricsLoading: v }),
  setLyricsError: (v) => set({ lyricsError: v }),

  // Palette
  palette: defaultPalette,
  setPalette: (p) => set({ palette: p }),

  // DJ Mode
  djModeActive: false,
  djBpmA: null,
  djBpmB: null,
  djTrackA: null,
  djTrackB: null,
  djCrossfader: 0,
  djCrossfadeDuration: 4,
  djEnergyArc: 'peak',
  djBeatSync: true,
  djAutoMix: true,
  djSmartQueue: false,

  setDjModeActive: (v) => set({ djModeActive: v }),
  setDjTrackA: (t) => set({ djTrackA: t }),
  setDjTrackB: (t) => set({ djTrackB: t }),
  setDjBpmA: (v) => set({ djBpmA: v }),
  setDjBpmB: (v) => set({ djBpmB: v }),
  setDjCrossfader: (v) => set({ djCrossfader: Math.max(0, Math.min(1, v)) }),
  setDjCrossfadeDuration: (v) => set({ djCrossfadeDuration: v }),
  setDjEnergyArc: (v) => set({ djEnergyArc: v }),
  toggleDjBeatSync: () => set((s) => ({ djBeatSync: !s.djBeatSync })),
  toggleDjAutoMix: () => set((s) => ({ djAutoMix: !s.djAutoMix })),
  toggleDjSmartQueue: () => set((s) => ({ djSmartQueue: !s.djSmartQueue })),

  // UI
  nowPlayingVisible: false,
  setNowPlayingVisible: (v) => set({ nowPlayingVisible: v }),
  libraryLoading: false,
  setLibraryLoading: (v) => set({ libraryLoading: v }),
  libraryPermission: false,
  setLibraryPermission: (v) => set({ libraryPermission: v }),

  // Search
  searchQuery: '',
  searchResults: [],
  setSearchQuery: (v) => set({ searchQuery: v }),
  setSearchResults: (v) => set({ searchResults: v }),

  // ─── Playlists ─────────────────────────────────────────────────────────────
  playlists: initPlaylists,

  createPlaylist: (name) => {
    const id = `pl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    set((s) => {
      const updated = [...s.playlists, { id, name, trackIds: [], createdAt: Date.now() }];
      persist('playlists', updated);
      return { playlists: updated };
    });
    return id;
  },

  deletePlaylist: (id) => set((s) => {
    const updated = s.playlists.filter((p) => p.id !== id);
    persist('playlists', updated);
    return { playlists: updated };
  }),

  renamePlaylist: (id, name) => set((s) => {
    const updated = s.playlists.map((p) => p.id === id ? { ...p, name } : p);
    persist('playlists', updated);
    return { playlists: updated };
  }),

  addTrackToPlaylist: (playlistId, trackId) => set((s) => {
    const updated = s.playlists.map((p) =>
      p.id === playlistId && !p.trackIds.includes(trackId)
        ? { ...p, trackIds: [...p.trackIds, trackId] }
        : p
    );
    persist('playlists', updated);
    return { playlists: updated };
  }),

  removeTrackFromPlaylist: (playlistId, trackId) => set((s) => {
    const updated = s.playlists.map((p) =>
      p.id === playlistId
        ? { ...p, trackIds: p.trackIds.filter((tid) => tid !== trackId) }
        : p
    );
    persist('playlists', updated);
    return { playlists: updated };
  }),

  getPlaylistTracks: (playlistId) => {
    const { playlists, tracks } = get();
    const playlist = playlists.find((p) => p.id === playlistId);
    if (!playlist) return [];
    const trackMap = new Map(tracks.map((t) => [t.id, t]));
    return playlist.trackIds.map((id) => trackMap.get(id)).filter(Boolean) as Track[];
  },

  // ─── Sleep timer ───────────────────────────────────────────────────────────
  sleepTimerEnd: null,
  setSleepTimerEnd: (v) => set({ sleepTimerEnd: v }),
}));

// ─── Selector helpers ─────────────────────────────────────────────────────────
export function getSortedTracks(tracks: Track[], sortMode: SortMode): Track[] {
  const copy = [...tracks];
  switch (sortMode) {
    case 'title_asc':
      return copy.sort((a, b) => a.title.localeCompare(b.title));
    case 'title_desc':
      return copy.sort((a, b) => b.title.localeCompare(a.title));
    case 'artist_asc':
      return copy.sort((a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title));
    case 'recent':
      return copy.sort((a, b) => (b.dateAdded ?? 0) - (a.dateAdded ?? 0));
    case 'duration_asc':
      return copy.sort((a, b) => a.duration - b.duration);
    case 'duration_desc':
      return copy.sort((a, b) => b.duration - a.duration);
    default:
      return copy;
  }
}

export function groupByAlbum(tracks: Track[]): { album: string; artist: string; artwork: string | null; tracks: Track[] }[] {
  const map = new Map<string, { album: string; artist: string; artwork: string | null; tracks: Track[] }>();
  for (const t of tracks) {
    const key = `${t.album}:::${t.artist}`;
    if (!map.has(key)) {
      map.set(key, { album: t.album, artist: t.artist, artwork: t.artwork, tracks: [] });
    }
    map.get(key)!.tracks.push(t);
  }
  return Array.from(map.values()).sort((a, b) => a.album.localeCompare(b.album));
}

export function groupByArtist(tracks: Track[]): { artist: string; artwork: string | null; trackCount: number; tracks: Track[] }[] {
  const map = new Map<string, { artist: string; artwork: string | null; trackCount: number; tracks: Track[] }>();
  for (const t of tracks) {
    if (!map.has(t.artist)) {
      map.set(t.artist, { artist: t.artist, artwork: t.artwork, trackCount: 0, tracks: [] });
    }
    const entry = map.get(t.artist)!;
    entry.tracks.push(t);
    entry.trackCount++;
    if (!entry.artwork && t.artwork) entry.artwork = t.artwork;
  }
  return Array.from(map.values()).sort((a, b) => a.artist.localeCompare(b.artist));
}
