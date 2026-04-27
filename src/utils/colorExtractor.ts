import ImageColors from 'react-native-image-colors';
import { DynamicPalette, defaultPalette } from '../theme/theme';

/**
 * Extract a dynamic color palette from album artwork URI
 */
export async function extractPalette(artworkUri: string | null): Promise<DynamicPalette> {
  if (!artworkUri) return defaultPalette;

  try {
    const result = await ImageColors.getColors(artworkUri, {
      fallback: '#fc3c44',
      cache: true,
      key: artworkUri,
    });

    if (result.platform === 'android') {
      return {
        primary: result.vibrant ?? result.dominant ?? '#fc3c44',
        secondary: result.darkVibrant ?? result.muted ?? '#bf5af2',
        background: darken(result.dominant ?? '#000', 0.85),
        text: '#ffffff',
        textSecondary: 'rgba(255,255,255,0.6)',
      };
    }

    if (result.platform === 'ios') {
      return {
        primary: result.primary ?? '#fc3c44',
        secondary: result.secondary ?? '#bf5af2',
        background: darken(result.background ?? '#000', 0.9),
        text: result.detail ?? '#ffffff',
        textSecondary: 'rgba(255,255,255,0.6)',
      };
    }

    return defaultPalette;
  } catch {
    return defaultPalette;
  }
}

function darken(hex: string, amount: number): string {
  try {
    const color = hex.replace('#', '');
    const r = parseInt(color.substring(0, 2), 16);
    const g = parseInt(color.substring(2, 4), 16);
    const b = parseInt(color.substring(4, 6), 16);
    return `rgb(${Math.round(r * (1 - amount))},${Math.round(g * (1 - amount))},${Math.round(b * (1 - amount))})`;
  } catch {
    return '#000000';
  }
}

export function hexToRgba(hex: string, alpha: number): string {
  try {
    const color = hex.replace('#', '');
    const r = parseInt(color.substring(0, 2), 16);
    const g = parseInt(color.substring(2, 4), 16);
    const b = parseInt(color.substring(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  } catch {
    return `rgba(252,60,68,${alpha})`;
  }
}
