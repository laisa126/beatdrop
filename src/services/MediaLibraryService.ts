import { PermissionsAndroid, Platform } from 'react-native';
import RNFS from 'react-native-fs';
import { Track } from '../store/useStore';

// react-native-get-music-info uses Android MediaMetadataRetriever
// to extract embedded ID3 tags including artwork
let MusicInfo: any = null;
try {
  MusicInfo = require('react-native-get-music-info').default;
} catch {
  console.warn('[MediaLibrary] react-native-get-music-info not found – install it for full metadata support.');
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
      if (exists) {
        await scanDirectory(dir, filePaths);
      }
    } catch {}
  }

  if (filePaths.length === 0) return [];

  // Read metadata for each file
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

// ─── Metadata reading ──────────────────────────────────────────────────────────
async function readTrackMetadata(
  filePath: string,
  mtime: Date | null,
): Promise<Track | null> {
  try {
    const fileUrl = `file://${filePath}`;
    const fileName = filePath.split('/').pop() ?? '';
    const nameWithoutExt = fileName.replace(/\.[^.]+$/, '');

    let title = nameWithoutExt;
    let artist = 'Unknown Artist';
    let album = 'Unknown Album';
    let artwork: string | null = null;
    let duration = 0;

    // Try to get metadata via react-native-get-music-info
    if (MusicInfo) {
      try {
        const info = await MusicInfo.getMusicInfoAsync({ url: fileUrl });
        if (info) {
          if (info.title && info.title.trim()) title = info.title.trim();
          if (info.author && info.author.trim()) artist = info.author.trim();
          if (info.album && info.album.trim()) album = info.album.trim();
          if (info.duration) duration = Number(info.duration) / 1000; // ms → s
          // cover can be a base64 string or a URI
          if (info.cover) {
            artwork = info.cover.startsWith('http') || info.cover.startsWith('file')
              ? info.cover
              : `data:image/jpeg;base64,${info.cover}`;
          }
        }
      } catch {}
    }

    // Generate stable ID from file path hash
    const id = simpleHash(filePath);

    return {
      id,
      url: fileUrl,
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

// ─── Local LRC finder ──────────────────────────────────────────────────────────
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

// ─── Stable hash for file paths ────────────────────────────────────────────────
function simpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (Math.imul(31, hash) + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash).toString(36);
}
