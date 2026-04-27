/**
 * YoutubeService.ts
 *
 * Handles:
 *  1. YouTube Data API v3 search (get your free key at console.cloud.google.com)
 *  2. Audio stream URL extraction via react-native-ytdl
 *  3. Local download via RNFS
 *  4. Auto-converts a YouTube result to a Track object (with thumbnail as artwork)
 *
 * Install required packages:
 *   npm install react-native-ytdl react-native-fs --legacy-peer-deps
 *
 * YouTube Data API key:
 *   - Go to https://console.cloud.google.com
 *   - Enable "YouTube Data API v3"
 *   - Create an API key under Credentials
 *   - Paste it below or add to .env as YOUTUBE_API_KEY
 */

import RNFS from 'react-native-fs';
import { Track } from '../store/useStore';
import { fetchLyrics } from './LyricsService';
import { useStore } from '../store/useStore';

// ─── Config ───────────────────────────────────────────────────────────────────
const YT_API_KEY  = process.env.YOUTUBE_API_KEY ?? 'YOUR_YOUTUBE_DATA_API_KEY';
const YT_SEARCH   = 'https://www.googleapis.com/youtube/v3/search';
const YT_VIDEOS   = 'https://www.googleapis.com/youtube/v3/videos';
const DOWNLOAD_DIR = RNFS.ExternalStorageDirectoryPath + '/BeatDrop/Downloads';

// Lazy-load ytdl to avoid build issues if not installed
let ytdl: any = null;
try { ytdl = require('react-native-ytdl'); } catch {
  console.warn('[YoutubeService] react-native-ytdl not found. Install it to enable playback.');
}

// ─── Types ────────────────────────────────────────────────────────────────────
export interface YoutubeSearchResult {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnail: string;         // maxresdefault thumbnail
  thumbnailHq: string;       // hqdefault
  duration: number;          // seconds
  durationText: string;      // "3:45"
  viewCount: string;         // "12M views"
  publishedAt: string;
  isLive: boolean;
}

// ─── Search YouTube ───────────────────────────────────────────────────────────
export async function searchYoutube(
  query: string,
  maxResults = 20,
  type: 'music' | 'any' = 'music',
): Promise<YoutubeSearchResult[]> {
  if (!YT_API_KEY || YT_API_KEY === 'YOUR_YOUTUBE_DATA_API_KEY') {
    throw new Error('YouTube API key not configured. Set YOUTUBE_API_KEY in .env');
  }

  // Step 1: Search for video IDs
  const searchParams = new URLSearchParams({
    part: 'snippet',
    q: type === 'music' ? `${query} official audio` : query,
    type: 'video',
    videoCategoryId: type === 'music' ? '10' : '',   // 10 = Music
    maxResults: String(maxResults),
    key: YT_API_KEY,
  });

  const searchResp = await fetch(`${YT_SEARCH}?${searchParams}`);
  if (!searchResp.ok) {
    const err = await searchResp.json();
    throw new Error(err.error?.message ?? 'YouTube search failed');
  }
  const searchData = await searchResp.json();
  const videoIds: string[] = searchData.items
    ?.filter((i: any) => i.id?.videoId)
    .map((i: any) => i.id.videoId) ?? [];

  if (!videoIds.length) return [];

  // Step 2: Get video details (duration, view count, live status)
  const detailParams = new URLSearchParams({
    part: 'contentDetails,statistics,snippet',
    id: videoIds.join(','),
    key: YT_API_KEY,
  });
  const detailResp = await fetch(`${YT_VIDEOS}?${detailParams}`);
  if (!detailResp.ok) return mapSearchOnly(searchData.items);

  const detailData = await detailResp.json();
  const detailMap: Record<string, any> = {};
  detailData.items?.forEach((item: any) => {
    detailMap[item.id] = item;
  });

  return videoIds
    .map(id => {
      const search  = searchData.items.find((i: any) => i.id?.videoId === id);
      const detail  = detailMap[id];
      if (!search) return null;

      const snippet    = detail?.snippet    ?? search.snippet;
      const content    = detail?.contentDetails;
      const statistics = detail?.statistics;

      const duration = content ? parseDuration(content.duration) : 0;
      const views    = statistics?.viewCount
        ? formatViews(Number(statistics.viewCount))
        : '';

      return {
        videoId: id,
        title: htmlDecode(snippet.title),
        channelTitle: snippet.channelTitle,
        thumbnail: `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`,
        thumbnailHq: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        duration,
        durationText: formatTime(duration),
        viewCount: views,
        publishedAt: snippet.publishedAt?.slice(0,10) ?? '',
        isLive: content?.duration === 'P0D',
      } as YoutubeSearchResult;
    })
    .filter(Boolean) as YoutubeSearchResult[];
}

// ─── Get playable audio stream URL ────────────────────────────────────────────
export async function getStreamUrl(videoId: string): Promise<string> {
  if (!ytdl) throw new Error('react-native-ytdl is not installed');
  const url = `https://www.youtube.com/watch?v=${videoId}`;
  const info = await ytdl.getInfo(url);
  // Prefer audio-only formats, highest quality
  const formats = ytdl.filterFormats(info.formats, 'audioonly');
  const format = formats.sort((a: any, b: any) => (b.audioBitrate ?? 0) - (a.audioBitrate ?? 0))[0];
  if (!format?.url) throw new Error('No audio stream found for ' + videoId);
  return format.url;
}

// ─── Convert YouTube result → Track ──────────────────────────────────────────
export async function youtubeResultToTrack(
  result: YoutubeSearchResult,
): Promise<Track> {
  const streamUrl = await getStreamUrl(result.videoId);

  // Parse "Artist - Title" if channel includes " - " or "VEVO"
  let title  = result.title;
  let artist = result.channelTitle.replace(/VEVO|Official|Music/gi, '').trim();

  // Common format: "Artist - Song Title (Official Audio)"
  const dashMatch = result.title.match(/^(.+?)\s*[-–—]\s*(.+?)(?:\s*[\(\[].*)?$/);
  if (dashMatch) {
    artist = dashMatch[1].trim();
    title  = dashMatch[2].trim();
  }

  // Strip trailing qualifiers
  title = title
    .replace(/\(Official.*?\)/gi, '')
    .replace(/\[Official.*?\]/gi, '')
    .replace(/\(Audio.*?\)/gi, '')
    .replace(/\(Lyric.*?\)/gi, '')
    .replace(/\(Music Video\)/gi, '')
    .trim();

  return {
    id: `yt_${result.videoId}`,
    url: streamUrl,
    title,
    artist,
    album: result.channelTitle,
    artwork: result.thumbnail,
    duration: result.duration,
    bpm: null,
    key: null,
    localLrcPath: null,
    dateAdded: Date.now(),
  };
}

// ─── Download audio locally ───────────────────────────────────────────────────
export interface DownloadProgress {
  bytesWritten: number;
  contentLength: number;
  percent: number;
}

export async function downloadYoutubeTrack(
  result: YoutubeSearchResult,
  onProgress?: (p: DownloadProgress) => void,
): Promise<Track> {
  // Ensure download directory exists
  await RNFS.mkdir(DOWNLOAD_DIR);

  // Get stream URL
  const streamUrl = await getStreamUrl(result.videoId);

  // Build safe filename
  const safeTitle = result.title.replace(/[^a-z0-9 \-_]/gi, '').slice(0, 80);
  const filePath  = `${DOWNLOAD_DIR}/${safeTitle}.m4a`;

  // Download with progress
  const downloadTask = RNFS.downloadFile({
    fromUrl: streamUrl,
    toFile: filePath,
    progressInterval: 250,
    progress: (res) => {
      if (onProgress) {
        onProgress({
          bytesWritten: res.bytesWritten,
          contentLength: res.contentLength,
          percent: res.contentLength > 0
            ? Math.round((res.bytesWritten / res.contentLength) * 100)
            : 0,
        });
      }
    },
  });

  const result2 = await downloadTask.promise;
  if (result2.statusCode !== 200) {
    throw new Error(`Download failed with status ${result2.statusCode}`);
  }

  // Download thumbnail as artwork
  let artworkPath: string | null = null;
  try {
    const artPath = filePath.replace('.m4a', '.jpg');
    const artTask = RNFS.downloadFile({ fromUrl: result.thumbnailHq, toFile: artPath });
    await artTask.promise;
    artworkPath = `file://${artPath}`;
  } catch { /* artwork optional */ }

  // Parse title/artist
  let title  = result.title;
  let artist = result.channelTitle.replace(/VEVO|Official|Music/gi,'').trim();
  const dashMatch = result.title.match(/^(.+?)\s*[-–—]\s*(.+?)(?:\s*[\(\[].*)?$/);
  if (dashMatch) { artist = dashMatch[1].trim(); title = dashMatch[2].trim(); }
  title = title.replace(/\(Official.*?\)/gi,'').replace(/\[Official.*?\]/gi,'')
               .replace(/\(Audio.*?\)/gi,'').replace(/\(Lyric.*?\)/gi,'')
               .replace(/\(Music Video\)/gi,'').trim();

  const track: Track = {
    id: `dl_${result.videoId}`,
    url: `file://${filePath}`,
    title,
    artist,
    album: result.channelTitle,
    artwork: artworkPath,
    duration: result.duration,
    bpm: null,
    key: null,
    localLrcPath: null,
    dateAdded: Date.now(),
  };

  return track;
}

// ─── Delete a downloaded track ────────────────────────────────────────────────
export async function deleteDownload(track: Track): Promise<void> {
  const filePath = track.url.replace('file://', '');
  await RNFS.unlink(filePath).catch(() => {});
  // Also delete artwork
  const artPath = filePath.replace(/\.[^.]+$/, '.jpg');
  await RNFS.unlink(artPath).catch(() => {});
}

// ─── List all downloaded tracks ───────────────────────────────────────────────
export async function listDownloads(): Promise<string[]> {
  try {
    const exists = await RNFS.exists(DOWNLOAD_DIR);
    if (!exists) return [];
    const items = await RNFS.readDir(DOWNLOAD_DIR);
    return items
      .filter(i => /\.(m4a|mp3|ogg|opus)$/i.test(i.name))
      .map(i => i.path);
  } catch {
    return [];
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Parse ISO 8601 duration (PT3M45S) → seconds */
function parseDuration(iso: string): number {
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return 0;
  return (Number(m[1]??0)*3600) + (Number(m[2]??0)*60) + Number(m[3]??0);
}

function formatTime(s: number): string {
  if (!s) return '0:00';
  const m = Math.floor(s/60);
  const sec = s % 60;
  return `${m}:${String(sec).padStart(2,'0')}`;
}

function formatViews(n: number): string {
  if (n >= 1_000_000_000) return (n/1_000_000_000).toFixed(1)+'B views';
  if (n >= 1_000_000)     return (n/1_000_000).toFixed(1)+'M views';
  if (n >= 1_000)         return (n/1_000).toFixed(1)+'K views';
  return n + ' views';
}

function htmlDecode(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g,  '<')
    .replace(/&gt;/g,  '>')
    .replace(/&quot;/g,'"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g,"'");
}

function mapSearchOnly(items: any[]): YoutubeSearchResult[] {
  return items.map((i: any) => ({
    videoId: i.id?.videoId ?? '',
    title: htmlDecode(i.snippet?.title ?? ''),
    channelTitle: i.snippet?.channelTitle ?? '',
    thumbnail: `https://i.ytimg.com/vi/${i.id?.videoId}/maxresdefault.jpg`,
    thumbnailHq: `https://i.ytimg.com/vi/${i.id?.videoId}/hqdefault.jpg`,
    duration: 0,
    durationText: '',
    viewCount: '',
    publishedAt: i.snippet?.publishedAt?.slice(0,10) ?? '',
    isLive: false,
  }));
}
