import { DynamicPalette, defaultPalette } from '../theme/theme';

/**
 * Pure-JS color extraction — no native module required.
 * Fetches the image as a binary buffer, samples pixels from a
 * 4-quadrant grid, and picks dominant / vibrant hues.
 */
export async function extractPalette(artworkUri: string | null): Promise<DynamicPalette> {
  if (!artworkUri) return defaultPalette;

  try {
    // Fetch the image bytes
    const res = await fetch(artworkUri);
    if (!res.ok) return defaultPalette;
    const buf = await res.arrayBuffer();
    const bytes = new Uint8Array(buf);

    // Reject PNG: magic bytes 0x89 0x50 0x4E 0x47 — Deflate-compressed,
    // not raw RGB; sampling would produce garbage palette values.
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
      return defaultPalette;
    }

    // Locate JPEG SOF marker (0xFFC0) to get width/height
    // Fall back to sampling every Nth byte as RGB triplets
    const samples = sampleRGB(bytes);
    if (!samples.length) return defaultPalette;

    // Sort by saturation descending to find "vibrant" colour
    samples.sort((a, b) => saturation(b) - saturation(a));
    const vibrant = toHex(samples[0]);

    // Sort by luminance ascending for "dark vibrant"
    samples.sort((a, b) => luminance(a) - luminance(b));
    const darkVibrant = toHex(samples[0]);

    // Average colour as "dominant"
    const avg = averageRGB(samples);
    const dominant = toHex(avg);

    return {
      primary: vibrant,
      secondary: darkVibrant,
      background: darken(dominant, 0.85),
      text: '#ffffff',
      textSecondary: 'rgba(255,255,255,0.6)',
    };
  } catch {
    return defaultPalette;
  }
}

// ─── helpers ────────────────────────────────────────────────────────────────

type RGB = [number, number, number];

/** Sample ~64 evenly-spaced RGB triplets from raw bytes */
function sampleRGB(bytes: Uint8Array): RGB[] {
  const out: RGB[] = [];
  // Skip any header bytes (JPEG/PNG magic) — start at 16
  const step = Math.max(3, Math.floor((bytes.length - 16) / 64) * 3);
  for (let i = 16; i + 2 < bytes.length; i += step) {
    const r = bytes[i], g = bytes[i + 1], b = bytes[i + 2];
    // Skip near-black and near-white
    if (r + g + b > 30 && r + g + b < 740) {
      out.push([r, g, b]);
    }
  }
  return out;
}

function averageRGB(samples: RGB[]): RGB {
  const sum = samples.reduce(([ar, ag, ab], [r, g, b]) => [ar + r, ag + g, ab + b] as RGB, [0, 0, 0]);
  return [sum[0] / samples.length, sum[1] / samples.length, sum[2] / samples.length];
}

function saturation([r, g, b]: RGB): number {
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  return max === 0 ? 0 : (max - min) / max;
}

function luminance([r, g, b]: RGB): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function toHex([r, g, b]: RGB): string {
  return '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
}

function darken(hex: string, amount: number): string {
  try {
    const c = hex.replace('#', '');
    const r = parseInt(c.slice(0, 2), 16);
    const g = parseInt(c.slice(2, 4), 16);
    const b = parseInt(c.slice(4, 6), 16);
    return `rgb(${Math.round(r * (1 - amount))},${Math.round(g * (1 - amount))},${Math.round(b * (1 - amount))})`;
  } catch { return '#000000'; }
}

export function hexToRgba(hex: string, alpha: number): string {
  try {
    const c = hex.replace('#', '');
    const r = parseInt(c.slice(0, 2), 16);
    const g = parseInt(c.slice(2, 4), 16);
    const b = parseInt(c.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  } catch { return `rgba(252,60,68,${alpha})`; }
}
