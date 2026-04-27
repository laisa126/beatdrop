export interface LyricLine {
  time: number; // seconds
  text: string;
}

/**
 * Parse .lrc format into timestamped lines
 * Supports: [mm:ss.xx], [mm:ss:xx], [mm:ss]
 */
export function parseLRC(lrcContent: string): LyricLine[] {
  const lines = lrcContent.split('\n');
  const result: LyricLine[] = [];
  const timeRegex = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;

  for (const line of lines) {
    const text = line.replace(/\[.*?\]/g, '').trim();
    if (!text) continue;

    let match;
    timeRegex.lastIndex = 0;
    const lineRegex = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;

    while ((match = lineRegex.exec(line)) !== null) {
      const minutes = parseInt(match[1], 10);
      const seconds = parseInt(match[2], 10);
      const centiseconds = match[3] ? parseInt(match[3].padEnd(3, '0'), 10) : 0;
      const time = minutes * 60 + seconds + centiseconds / 1000;

      result.push({ time, text });
    }
  }

  return result.sort((a, b) => a.time - b.time);
}

/**
 * Find the current lyric line index for a given playback time
 */
export function getCurrentLyricIndex(lyrics: LyricLine[], currentTime: number): number {
  if (!lyrics.length) return -1;

  let idx = 0;
  for (let i = 0; i < lyrics.length; i++) {
    if (lyrics[i].time <= currentTime) {
      idx = i;
    } else {
      break;
    }
  }
  return idx;
}

/**
 * Convert plain lyrics + beats array to timed lyrics (approximation)
 */
export function buildLyricsFromBeats(
  plainLines: string[],
  totalDuration: number
): LyricLine[] {
  if (!plainLines.length) return [];
  const interval = totalDuration / plainLines.length;
  return plainLines.map((text, i) => ({
    time: i * interval,
    text,
  }));
}
