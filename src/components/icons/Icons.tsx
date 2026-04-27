import React from 'react';
import Svg, { Path, Circle, Line, Rect, Polyline, Polygon } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
}

const defaults = { size: 24, color: '#ffffff', strokeWidth: 1.8 };

export const PlayIcon = ({ size = defaults.size, color = defaults.color }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Polygon points="5,3 19,12 5,21" fill={color} />
  </Svg>
);

export const PauseIcon = ({ size = defaults.size, color = defaults.color, strokeWidth = defaults.strokeWidth }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Rect x="6" y="4" width="4" height="16" rx="1" fill={color} />
    <Rect x="14" y="4" width="4" height="16" rx="1" fill={color} />
  </Svg>
);

export const SkipNextIcon = ({ size = defaults.size, color = defaults.color }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Polygon points="5,4 15,12 5,20" fill={color} />
    <Rect x="17" y="4" width="2.5" height="16" rx="1" fill={color} />
  </Svg>
);

export const SkipPrevIcon = ({ size = defaults.size, color = defaults.color }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Polygon points="19,4 9,12 19,20" fill={color} />
    <Rect x="4.5" y="4" width="2.5" height="16" rx="1" fill={color} />
  </Svg>
);

export const ShuffleIcon = ({ size = defaults.size, color = defaults.color, strokeWidth = defaults.strokeWidth }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M16 3h5v5" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M4 20L21 3" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Path d="M21 16v5h-5" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M15 15l6 6" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Path d="M4 4l5 5" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const RepeatIcon = ({ size = defaults.size, color = defaults.color, strokeWidth = defaults.strokeWidth }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M17 1l4 4-4 4" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M3 11V9a4 4 0 014-4h14" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Path d="M7 23l-4-4 4-4" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M21 13v2a4 4 0 01-4 4H3" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const HeartIcon = ({ size = defaults.size, color = defaults.color, strokeWidth = defaults.strokeWidth, filled = false }: IconProps & { filled?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? color : 'none'}>
    <Path
      d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill={filled ? color : 'none'}
    />
  </Svg>
);

export const MusicNoteIcon = ({ size = defaults.size, color = defaults.color, strokeWidth = defaults.strokeWidth }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9 18V5l12-2v13" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx="6" cy="18" r="3" stroke={color} strokeWidth={strokeWidth} />
    <Circle cx="18" cy="16" r="3" stroke={color} strokeWidth={strokeWidth} />
  </Svg>
);

export const SearchIcon = ({ size = defaults.size, color = defaults.color, strokeWidth = defaults.strokeWidth }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="11" cy="11" r="8" stroke={color} strokeWidth={strokeWidth} />
    <Line x1="21" y1="21" x2="16.65" y2="16.65" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const RadioIcon = ({ size = defaults.size, color = defaults.color, strokeWidth = defaults.strokeWidth }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Path d="M19 10v2a7 7 0 01-14 0v-2" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Line x1="12" y1="19" x2="12" y2="23" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Line x1="8" y1="23" x2="16" y2="23" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const DJIcon = ({ size = defaults.size, color = defaults.color, strokeWidth = defaults.strokeWidth }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth={strokeWidth} />
    <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M12 2v4M12 18v4M2 12h4M18 12h4" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const LibraryIcon = ({ size = defaults.size, color = defaults.color, strokeWidth = defaults.strokeWidth }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3 3h18M3 9h18M3 15h18M3 21h18" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const ChevronDownIcon = ({ size = defaults.size, color = defaults.color, strokeWidth = defaults.strokeWidth }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6 9l6 6 6-6" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const ChevronRightIcon = ({ size = defaults.size, color = defaults.color, strokeWidth = defaults.strokeWidth }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9 18l6-6-6-6" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const EllipsisIcon = ({ size = defaults.size, color = defaults.color }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Circle cx="5" cy="12" r="2" fill={color} />
    <Circle cx="12" cy="12" r="2" fill={color} />
    <Circle cx="19" cy="12" r="2" fill={color} />
  </Svg>
);

export const QueueIcon = ({ size = defaults.size, color = defaults.color, strokeWidth = defaults.strokeWidth }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Line x1="8" y1="6" x2="21" y2="6" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Line x1="8" y1="12" x2="21" y2="12" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Line x1="8" y1="18" x2="21" y2="18" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Circle cx="3" cy="6" r="1.5" fill={color} />
    <Circle cx="3" cy="12" r="1.5" fill={color} />
    <Circle cx="3" cy="18" r="1.5" fill={color} />
  </Svg>
);

export const VolumeIcon = ({ size = defaults.size, color = defaults.color, strokeWidth = defaults.strokeWidth, level = 'high' }: IconProps & { level?: 'low' | 'high' | 'mute' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Polygon points="11,5 6,9 2,9 2,15 6,15 11,19" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    {level !== 'mute' && <Path d="M15.54 8.46a5 5 0 010 7.07" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />}
    {level === 'high' && <Path d="M19.07 4.93a10 10 0 010 14.14" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />}
  </Svg>
);

export const LyricsIcon = ({ size = defaults.size, color = defaults.color, strokeWidth = defaults.strokeWidth }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="3" width="18" height="18" rx="3" stroke={color} strokeWidth={strokeWidth} />
    <Line x1="7" y1="8" x2="17" y2="8" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Line x1="7" y1="12" x2="17" y2="12" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Line x1="7" y1="16" x2="13" y2="16" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const SyncIcon = ({ size = defaults.size, color = defaults.color, strokeWidth = defaults.strokeWidth }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M23 4v6h-6" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M1 20v-6h6" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M3.51 9a9 9 0 0114.85-3.36L23 10" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Path d="M1 14l4.64 4.36A9 9 0 0020.49 15" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);
