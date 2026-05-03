import { useColorScheme } from 'react-native';

// ─── Dark palette (default) ───────────────────────────────────────────────────
export const darkColors = {
  bg0: '#000000', bg1: '#080808', bg2: '#111111', bg3: '#1a1a1a', bg4: '#242424', bg5: '#2e2e2e',
  accent: '#BF5AF2', accentDark: '#9B3DD6', purple: '#6E40C9',
  accentSoft: 'rgba(191,90,242,0.12)', accentBorder: 'rgba(191,90,242,0.45)',
  text: '#FFFFFF', textSecondary: 'rgba(255,255,255,0.60)', textTertiary: 'rgba(255,255,255,0.40)',
  border: 'rgba(255,255,255,0.08)', separator: 'rgba(255,255,255,0.07)',
  liquidGlass: 'rgba(255,255,255,0.06)', liquidGlassBorder: 'rgba(255,255,255,0.12)', liquidGlassHighlight: 'rgba(255,255,255,0.14)',
  green: '#30D158', greenSoft: 'rgba(48,209,88,0.12)',
  blue: '#0A84FF',  blueSoft:  'rgba(10,132,255,0.12)',
  orange: '#FF9F0A', orangeSoft: 'rgba(255,159,10,0.12)',
  red: '#FF453A',   redSoft:   'rgba(255,69,58,0.12)',
  isDark: true,
};

// ─── Light palette ────────────────────────────────────────────────────────────
export const lightColors = {
  bg0: '#F2F2F7', bg1: '#FFFFFF', bg2: '#F2F2F7', bg3: '#E5E5EA', bg4: '#D1D1D6', bg5: '#C7C7CC',
  accent: '#9B3DD6', accentDark: '#7B2AB0', purple: '#6E40C9',
  accentSoft: 'rgba(155,61,214,0.10)', accentBorder: 'rgba(155,61,214,0.35)',
  text: '#000000', textSecondary: 'rgba(0,0,0,0.55)', textTertiary: 'rgba(0,0,0,0.35)',
  border: 'rgba(0,0,0,0.08)', separator: 'rgba(0,0,0,0.07)',
  liquidGlass: 'rgba(255,255,255,0.70)', liquidGlassBorder: 'rgba(0,0,0,0.10)', liquidGlassHighlight: 'rgba(255,255,255,0.90)',
  green: '#28A745', greenSoft: 'rgba(40,167,69,0.12)',
  blue: '#007AFF',  blueSoft:  'rgba(0,122,255,0.12)',
  orange: '#FF9500', orangeSoft: 'rgba(255,149,0,0.12)',
  red: '#FF3B30',   redSoft:   'rgba(255,59,48,0.12)',
  isDark: false,
};

// Default export kept as dark for files that import `colors` directly
export const colors = darkColors;

export type AppColors = typeof darkColors;

/** Hook: returns the correct palette for the current system color scheme */
export function useAppColors(): AppColors {
  const scheme = useColorScheme();
  return scheme === 'light' ? lightColors : darkColors;
}
export const radius = { xs: 4, sm: 8, md: 12, lg: 16, xl: 22, xxl: 28, full: 999 };
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 };
export const typography = {
  largeTitle: { fontSize: 34, fontWeight: '800' as const, letterSpacing: 0.37 },
  title1:     { fontSize: 28, fontWeight: '700' as const, letterSpacing: 0.35 },
  title2:     { fontSize: 22, fontWeight: '700' as const, letterSpacing: 0.35 },
  title3:     { fontSize: 20, fontWeight: '600' as const, letterSpacing: 0.38 },
  headline:   { fontSize: 17, fontWeight: '600' as const, letterSpacing: -0.4 },
  body:       { fontSize: 17, fontWeight: '400' as const, letterSpacing: -0.4 },
  callout:    { fontSize: 16, fontWeight: '400' as const, letterSpacing: -0.3 },
  subhead:    { fontSize: 15, fontWeight: '400' as const, letterSpacing: -0.2 },
  footnote:   { fontSize: 13, fontWeight: '400' as const, letterSpacing: -0.1 },
  caption1:   { fontSize: 12, fontWeight: '400' as const, letterSpacing: 0 },
  caption2:   { fontSize: 11, fontWeight: '400' as const, letterSpacing: 0.07 },
  micro:      { fontSize: 10, fontWeight: '400' as const, letterSpacing: 0.1 },
};
export interface DynamicPalette { primary: string; secondary: string; background: string; text: string; textSecondary?: string; }
export const defaultPalette: DynamicPalette = { primary: colors.accent, secondary: colors.purple, background: colors.bg0, text: colors.text };
export const dimensions = { miniPlayerHeight: 68, tabBarHeight: 54 };
