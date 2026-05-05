import axios from 'axios';
import RNFS from 'react-native-fs';
import { parseLRC, LyricLine, buildLyricsFromBeats } from '../utils/lrcParser';
import { Track } from '../store/useStore';

const MUSIXMATCH_API_KEY = process.env.MUSIXMATCH_API_KEY ?? 'YOUR_MUSIXMATCH_API_KEY';
const MUSIXMATCH_BASE    = 'https://api.musixmatch.com/ws/1.1';
const LRCLIB_BASE        = 'https://lrclib.net/api';
const LYRICSOVH_BASE     = 'https://api.lyrics.ovh/v1';

// ─── MAIN ENTRY ───────────────────────────────────────────────────────────────
// Priority chain (highest sync quality first):
//   1. Local .lrc  — user-provided, perfect sync
//   2. LRCLIB      — free, often has synced LRC
//   3. Musixmatch  — synced when key is set, plain otherwise
//   4. lyrics.ovh  — plain only, auto-synced via buildLyricsFromBeats
export async function fetchLyrics(track: Track): Promise<LyricLine[]> {
  // 1. Local .lrc
  if (track.localLrcPath) {
    const local = await readLocalLrc(track.localLrcPath);
    if (local.length) return local;
  }

  // 2. LRCLIB — try synced first, plain fallback
  const lrclib = await fetchLRCLIB(track);
  if (lrclib.length) return lrclib;

  // 3. Musixmatch — only if key is configured
  if (MUSIXMATCH_API_KEY !== 'YOUR_MUSIXMATCH_API_KEY') {
    const mx = await fetchMusixmatch(track);
    if (mx.length) return mx;
  }

  // 4. lyrics.ovh — plain + auto-sync
  const ovh = await fetchLyricsOvh(track);
  if (ovh.length) return ovh;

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

// ─── LRCLIB ───────────────────────────────────────────────────────────────────
async function fetchLRCLIB(track: Track): Promise<LyricLine[]> {
  try {
    // Direct match (artist + title + optional duration for accuracy)
    const resp = await axios.get(`${LRCLIB_BASE}/get`, {
      params: {
        artist_name: track.artist,
        track_name:  track.title,
        album_name:  track.album,
        duration:    track.duration ? Math.round(track.duration) : undefined,
      },
      timeout: 6000,
    });

    if (resp.data?.syncedLyrics) return parseLRC(resp.data.syncedLyrics);
    if (resp.data?.plainLyrics) {
      const lines = resp.data.plainLyrics.split('\n').map((l: string) => l.trim()).filter(Boolean);
      return buildLyricsFromBeats(lines, track.duration || 200);
    }
  } catch {}

  // Search fallback
  try {
    const searchResp = await axios.get(`${LRCLIB_BASE}/search`, {
      params: { q: `${track.title} ${track.artist}` },
      timeout: 6000,
    });
    const first = searchResp.data?.[0];
    if (first?.syncedLyrics) return parseLRC(first.syncedLyrics);
    if (first?.plainLyrics) {
      const lines = first.plainLyrics.split('\n').filter(Boolean);
      return buildLyricsFromBeats(lines, track.duration || 200);
    }
  } catch {}

  return [];
}

// ─── MUSIXMATCH ───────────────────────────────────────────────────────────────
async function fetchMusixmatch(track: Track): Promise<LyricLine[]> {
  try {
    const searchResp = await axios.get(`${MUSIXMATCH_BASE}/track.search`, {
      params: {
        q_track:        track.title,
        q_artist:       track.artist,
        apikey:         MUSIXMATCH_API_KEY,
        s_track_rating: 'desc',
        f_has_lyrics:   1,
      },
      timeout: 6000,
    });

    const trackId = searchResp.data?.message?.body?.track_list?.[0]?.track?.track_id;
    if (!trackId) return [];

    // Try synced subtitle first
    const subtitleResp = await axios.get(`${MUSIXMATCH_BASE}/track.subtitle.get`, {
      params: { track_id: trackId, subtitle_format: 'lrc', apikey: MUSIXMATCH_API_KEY },
      timeout: 6000,
    });
    const subtitleBody = subtitleResp.data?.message?.body?.subtitle?.subtitle_body;
    if (subtitleBody) return parseLRC(subtitleBody);

    // Fallback to plain lyrics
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
  } catch {}

  return [];
}

// ─── LYRICS.OVH ───────────────────────────────────────────────────────────────
// Free, no key required. Returns plain text only — auto-synced via
// buildLyricsFromBeats which weights longer lines more time.
async function fetchLyricsOvh(track: Track): Promise<LyricLine[]> {
  try {
    // API: GET /v1/{artist}/{title}
    const artist = encodeURIComponent(track.artist.trim());
    const title  = encodeURIComponent(track.title.trim());
    const resp   = await axios.get(`${LYRICSOVH_BASE}/${artist}/${title}`, {
      timeout: 6000,
    });

    const raw: string | undefined = resp.data?.lyrics;
    if (!raw?.trim()) return [];

    const lines = raw
      .split('\n')
      .map((l: string) => l.trim())
      .filter(Boolean)
      // Strip section markers that lyrics.ovh sometimes includes
      .filter((l: string) => !/^\[.{0,30}\]$/.test(l));

    if (!lines.length) return [];
    return buildLyricsFromBeats(lines, track.duration || 200);
  } catch {
    return [];
  }
}
