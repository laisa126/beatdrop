import axios from 'axios';
import RNFS from 'react-native-fs';
import { parseLRC, LyricLine, buildLyricsFromBeats } from '../utils/lrcParser';
import { Track } from '../store/useStore';

// ─── CONFIG ───────────────────────────────────────────────────────────────────
// Get your free Musixmatch API key at: https://developer.musixmatch.com/
// Paste it in your .env or replace the string below
const MUSIXMATCH_API_KEY = process.env.MUSIXMATCH_API_KEY ?? 'YOUR_MUSIXMATCH_API_KEY';
const MUSIXMATCH_BASE = 'https://api.musixmatch.com/ws/1.1';
const LRCLIB_BASE = 'https://lrclib.net/api';

// ─── MAIN ENTRY ───────────────────────────────────────────────────────────────
export async function fetchLyrics(track: Track): Promise<LyricLine[]> {
  // 1. Try local .lrc file first
  if (track.localLrcPath) {
    const local = await readLocalLrc(track.localLrcPath);
    if (local.length) return local;
  }

  // 2. Try Musixmatch (synced)
  if (MUSIXMATCH_API_KEY !== 'YOUR_MUSIXMATCH_API_KEY') {
    const mx = await fetchMusixmatch(track);
    if (mx.length) return mx;
  }

  // 3. Fallback: LRCLIB (free, no key)
  const lrclib = await fetchLRCLIB(track);
  if (lrclib.length) return lrclib;

  return [];
}

// ─── LOCAL LRC ────────────────────────────────────────────────────────────────
async function readLocalLrc(path: string): Promise<LyricLine[]> {
  try {
    const content = await RNFS.readFile(path, 'utf8');
    return parseLRC(content);
  } catch {
    return [];
  }
}

// ─── MUSIXMATCH ───────────────────────────────────────────────────────────────
async function fetchMusixmatch(track: Track): Promise<LyricLine[]> {
  try {
    // Step 1: search for track to get track_id
    const searchResp = await axios.get(`${MUSIXMATCH_BASE}/track.search`, {
      params: {
        q_track: track.title,
        q_artist: track.artist,
        apikey: MUSIXMATCH_API_KEY,
        s_track_rating: 'desc',
        f_has_lyrics: 1,
      },
      timeout: 6000,
    });

    const trackList =
      searchResp.data?.message?.body?.track_list;
    if (!trackList?.length) return [];

    const trackId = trackList[0]?.track?.track_id;
    if (!trackId) return [];

    // Step 2: fetch synced subtitle (LRC format)
    const subtitleResp = await axios.get(`${MUSIXMATCH_BASE}/track.subtitle.get`, {
      params: {
        track_id: trackId,
        subtitle_format: 'lrc',
        apikey: MUSIXMATCH_API_KEY,
      },
      timeout: 6000,
    });

    const subtitleBody = subtitleResp.data?.message?.body?.subtitle;
    if (subtitleBody?.subtitle_body) {
      return parseLRC(subtitleBody.subtitle_body);
    }

    // Step 3: fallback to unsynced lyrics and build timed lines
    const lyricsResp = await axios.get(`${MUSIXMATCH_BASE}/track.lyrics.get`, {
      params: { track_id: trackId, apikey: MUSIXMATCH_API_KEY },
      timeout: 6000,
    });

    const lyricsBody = lyricsResp.data?.message?.body?.lyrics?.lyrics_body;
    if (lyricsBody) {
      const lines = lyricsBody
        .split('\n')
        .map((l: string) => l.trim())
        .filter(Boolean)
        .filter((l: string) => !l.startsWith('****'));
      return buildLyricsFromBeats(lines, track.duration || 200);
    }

    return [];
  } catch (e) {
    console.warn('Musixmatch fetch failed:', e);
    return [];
  }
}

// ─── LRCLIB (FREE FALLBACK) ───────────────────────────────────────────────────
async function fetchLRCLIB(track: Track): Promise<LyricLine[]> {
  try {
    // Try direct match first
    const resp = await axios.get(`${LRCLIB_BASE}/get`, {
      params: {
        artist_name: track.artist,
        track_name: track.title,
        album_name: track.album,
        duration: track.duration ? Math.round(track.duration) : undefined,
      },
      timeout: 6000,
    });

    if (resp.data?.syncedLyrics) {
      return parseLRC(resp.data.syncedLyrics);
    }

    if (resp.data?.plainLyrics) {
      const lines = resp.data.plainLyrics
        .split('\n')
        .map((l: string) => l.trim())
        .filter(Boolean);
      return buildLyricsFromBeats(lines, track.duration || 200);
    }

    // Search fallback
    const searchResp = await axios.get(`${LRCLIB_BASE}/search`, {
      params: { q: `${track.title} ${track.artist}` },
      timeout: 6000,
    });

    const first = searchResp.data?.[0];
    if (first?.syncedLyrics) {
      return parseLRC(first.syncedLyrics);
    }
    if (first?.plainLyrics) {
      const lines = first.plainLyrics.split('\n').filter(Boolean);
      return buildLyricsFromBeats(lines, track.duration || 200);
    }

    return [];
  } catch (e) {
    console.warn('LRCLIB fetch failed:', e);
    return [];
  }
}
