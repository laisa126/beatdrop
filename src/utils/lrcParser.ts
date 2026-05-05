export interface LyricLine {
  time: number; // seconds
  text: string;
}

/**
 * Parse .lrc format into timestamped lines.
 * Supports: [mm:ss.xx], [mm:ss:xx], [mm:ss]
 */
export function parseLRC(lrcContent: string): LyricLine[] {
  const lines = lrcContent.split('\n');
  const result: LyricLine[] = [];

  for (const line of lines) {
    const text = line.replace(/\[.*?\]/g, '').trim();
    if (!text) continue;

    const lineRegex = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
    let match;
    while ((match = lineRegex.exec(line)) !== null) {
      const minutes      = parseInt(match[1], 10);
      const seconds      = parseInt(match[2], 10);
      const centiseconds = match[3] ? parseInt(match[3].padEnd(3, '0'), 10) : 0;
      const time         = minutes * 60 + seconds + centiseconds / 1000;
      result.push({ time, text });
    }
  }

  return result.sort((a, b) => a.time - b.time);
}

/**
 * Find the current lyric line index for a given playback time.
 */
export function getCurrentLyricIndex(lyrics: LyricLine[], currentTime: number): number {
  if (!lyrics.length) return -1;
  let idx = 0;
  for (let i = 0; i < lyrics.length; i++) {
    if (lyrics[i].time <= currentTime) idx = i;
    else break;
  }
  return idx;
}

/**
 * Auto-sync plain lyrics to a track duration.
 *
 * Algorithm:
 *  1. Strip blank lines, section headers ([Chorus], [Verse]), and credit lines.
 *  2. Detect structural sections (chorus repetitions) and group them.
 *  3. Reserve an intro gap (≈5 % of duration, capped at 8 s).
 *  4. Reserve an outro gap (≈4 % of duration, capped at 6 s).
 *  5. Distribute the remaining time proportionally by line length —
 *     longer lines get slightly more time so fast short lines don't scroll
 *     past before the user reads them.
 *  6. Apply a minimum line hold of 1.2 s so very short lines are readable.
 */
export function buildLyricsFromBeats(
  plainLines: string[],
  totalDuration: number,
): LyricLine[] {
  if (!plainLines.length || totalDuration <= 0) return [];

  // ── 1. Clean lines ────────────────────────────────────────────────────────
  const cleaned = plainLines
    .map(l => l.trim())
    .filter(l => l.length > 0)
    // Remove section headers like [Chorus], [Verse 1], [Bridge]
    .filter(l => !/^\[.{0,30}\]$/.test(l))
    // Remove trailing credit noise from Musixmatch plain-text
    .filter(l => !/^\*{3,}/.test(l));

  if (!cleaned.length) return [];

  // ── 2. Clamp duration extremes ────────────────────────────────────────────
  const duration = Math.max(totalDuration, cleaned.length * 1.5);

  // ── 3. Gaps ───────────────────────────────────────────────────────────────
  const introGap  = Math.min(duration * 0.05, 8);
  const outroGap  = Math.min(duration * 0.04, 6);
  const available = duration - introGap - outroGap;

  // ── 4. Weight each line by character count (clamped to [0.5, 2.5]) ────────
  const MIN_HOLD = 1.2; // seconds
  const weights  = cleaned.map(l => Math.max(0.5, Math.min(2.5, l.length / 30)));
  const totalWeight = weights.reduce((s, w) => s + w, 0);

  // ── 5. Assign timestamps ──────────────────────────────────────────────────
  const result: LyricLine[] = [];
  let cursor = introGap;

  for (let i = 0; i < cleaned.length; i++) {
    const hold = Math.max(MIN_HOLD, (weights[i] / totalWeight) * available);
    result.push({ time: parseFloat(cursor.toFixed(3)), text: cleaned[i] });
    cursor += hold;
  }

  return result;
}
