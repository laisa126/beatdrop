import { PermissionsAndroid, Platform } from 'react-native';
import RNFS from 'react-native-fs';
import { Track } from '../store/useStore';

// ─── jsmediatags (pure JS, reads ID3/MP4/OGG tags) ───────────────────────────
// Works in React Native via the NodeJS Buffer/Stream polyfills Metro provides.
let jsmediatags: any = null;
try {
  jsmediatags = require('jsmediatags');
} catch {
  console.warn('[MediaLibrary] jsmediatags not available — metadata will use filename fallback.');
}

// ─── Constants ────────────────────────────────────────────────────────────────
const SUPPORTED_EXTS = ['mp3', 'flac', 'aac', 'ogg', 'wav', 'm4a', 'opus', 'wma'];
const SCAN_DIRS = [
  RNFS.ExternalStorageDirectoryPath + '/Music',
  RNFS.ExternalStorageDirectoryPath + '/Download',
  RNFS.ExternalStorageDirectoryPath + '/Downloads',
];

// ─── Permission ───────────────────────────────────────────────────────────────
export async function requestMediaPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    if (Platform.Version >= 33) {
      // Android 13+ — use READ_MEDIA_AUDIO
      const result = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO,
        {
          title: 'Music Access',
          message: 'BeatDrop needs access to your music files.',
          buttonPositive: 'Allow',
          buttonNegative: 'Deny',
        },
      );
      return result === PermissionsAndroid.RESULTS.GRANTED;
    } else {
      // Android 12 and below — use READ_EXTERNAL_STORAGE
      const result = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
        {
          title: 'Storage Access',
          message: 'BeatDrop needs access to your storage to find music.',
          buttonPositive: 'Allow',
          buttonNegative: 'Deny',
        },
      );
      return result === PermissionsAndroid.RESULTS.GRANTED;
    }
  } catch {
    return false;
  }
}

// ─── Scan device for audio files ──────────────────────────────────────────────
export async function scanDeviceLibrary(): Promise<Track[]> {
  const filePaths: { path: string; mtime: Date | null }[] = [];

  for (const dir of SCAN_DIRS) {
    try {
      const exists = await RNFS.exists(dir);
      if (exists) await scanDirectory(dir, filePaths);
    } catch {}
  }

  if (filePaths.length === 0) return [];

  const tracks = await Promise.all(
    filePaths.map(({ path, mtime }) => readTrackMetadata(path, mtime)),
  );

  return tracks.filter(Boolean) as Track[];
}

async function scanDirectory(
  dir: string,
  results: { path: string; mtime: Date | null }[],
): Promise<void> {
  try {
    const items = await RNFS.readDir(dir);
    for (const item of items) {
      if (item.isDirectory()) {
        await scanDirectory(item.path, results);
      } else if (isAudioFile(item.name)) {
        results.push({ path: item.path, mtime: item.mtime ?? null });
      }
    }
  } catch {}
}

function isAudioFile(name: string): boolean {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  return SUPPORTED_EXTS.includes(ext);
}

// ─── Read tags via jsmediatags ─────────────────────────────────────────────────
function readTagsAsync(filePath: string): Promise<any> {
  return new Promise((resolve) => {
    if (!jsmediatags) return resolve(null);
    try {
      jsmediatags.read(filePath, {
        onSuccess: (tag: any) => resolve(tag?.tags ?? null),
        onError: () => resolve(null),
      });
    } catch {
      resolve(null);
    }
  });
}

// ─── Metadata reading ─────────────────────────────────────────────────────────
async function readTrackMetadata(
  filePath: string,
  mtime: Date | null,
): Promise<Track | null> {
  try {
    const fileName = filePath.split('/').pop() ?? '';
    const nameWithoutExt = fileName.replace(/\.[^.]+$/, '');

    let title = nameWithoutExt;
    let artist = 'Unknown Artist';
    let album = 'Unknown Album';
    let artwork: string | null = null;
    let duration = 0;

    // Read ID3/MP4 tags via jsmediatags
    const tags = await readTagsAsync(filePath);
    if (tags) {
      if (tags.title?.trim()) title = tags.title.trim();
      if (tags.artist?.trim()) artist = tags.artist.trim();
      if (tags.album?.trim()) album = tags.album.trim();

      // TLEN tag stores duration in milliseconds (ID3v2)
      const tlen = tags.TLEN ?? tags.tlen;
      if (tlen) {
        const ms = parseInt(String(tlen?.data ?? tlen), 10);
        if (!isNaN(ms) && ms > 0) duration = ms / 1000;
      }

      // Embedded artwork — jsmediatags returns { data: Uint8Array, format: 'image/jpeg' }
      const pic = tags.picture;
      if (pic?.data && pic?.format) {
        try {
          // Convert the number[] array to a base64 string
          const bytes = new Uint8Array(pic.data);
          let binary = '';
          bytes.forEach((b) => { binary += String.fromCharCode(b); });
          const b64 = btoa(binary);
          artwork = `data:${pic.format};base64,${b64}`;
        } catch {}
      }
    }

    const id = simpleHash(filePath);

    // If duration still 0 (no TLEN tag), estimate from file size + bitrate heuristic.
    // MP3 @ 128 kbps ≈ 16 KB/s, @ 320 kbps ≈ 40 KB/s. Use 192 kbps median (~24 KB/s).
    // This is a rough estimate — TrackPlayer will overwrite with the real value on play.
    if (duration === 0) {
      try {
        const stat = await RNFS.stat(filePath);
        const bytes = Number(stat.size);
        if (bytes > 0) {
          const ext = filePath.split('.').pop()?.toLowerCase() ?? '';
          // bytes / (bitrate_kbps * 125) — use conservative 192 kbps for mp3/m4a, 1411 kbps for wav/flac
          const kbps = ['wav', 'flac', 'aif', 'aiff'].includes(ext) ? 1411 : 192;
          duration = Math.round(bytes / (kbps * 125));
        }
      } catch {}
    }

    return {
      id,
      url: `file://${filePath}`,
      title,
      artist,
      album,
      artwork,
      duration,
      bpm: null,
      key: null,
      localLrcPath: null,
      dateAdded: mtime ? mtime.getTime() : Date.now(),
    };
  } catch {
    return null;
  }
}

// ─── Local LRC finder ─────────────────────────────────────────────────────────
export async function findLocalLrc(audioFilePath: string): Promise<string | null> {
  const base = audioFilePath.replace(/\.[^.]+$/, '');
  const candidates = [`${base}.lrc`, `${base}.LRC`];
  for (const candidate of candidates) {
    try {
      const exists = await RNFS.exists(candidate);
      if (exists) return candidate;
    } catch {}
  }
  return null;
}

// ─── Stable hash for file paths ───────────────────────────────────────────────
function simpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (Math.imul(31, hash) + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash).toString(36);
}
