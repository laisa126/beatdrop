import React, { useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useStore } from '../store/useStore';
// Renamed import to LrcLine to avoid clash with the LyricRow component below
import { getCurrentLyricIndex, LyricLine as LrcLine } from '../utils/lrcParser';
import { seekTo } from '../services/PlayerService';
import { colors, typography } from '../theme/theme';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const LINE_HEIGHT = 52;

interface LyricsViewProps {
  position: number;
}

export default function LyricsView({ position }: LyricsViewProps) {
  const { lyrics, lyricsLoading, lyricsError, palette } = useStore();
  const scrollRef = useRef<ScrollView>(null);
  const currentIndex = getCurrentLyricIndex(lyrics, position);

  // Auto-scroll to active line
  useEffect(() => {
    if (currentIndex < 0 || !scrollRef.current) return;
    const scrollY = Math.max(0, currentIndex * LINE_HEIGHT - SCREEN_HEIGHT * 0.25);
    scrollRef.current.scrollTo({ y: scrollY, animated: true });
  }, [currentIndex]);

  const handleLineTap = useCallback((time: number) => {
    seekTo(time);
  }, []);

  if (lyricsLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={palette.primary} size="large" />
        <Text style={styles.loadingText}>Finding lyrics...</Text>
      </View>
    );
  }

  if (!lyrics.length) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyTitle}>No Lyrics Found</Text>
        <Text style={styles.emptyBody}>
          {lyricsError ?? 'Lyrics unavailable for this track'}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Top fade */}
      <LinearGradient
        colors={['rgba(0,0,0,1)', 'rgba(0,0,0,0)']}
        style={styles.fadeTop}
        pointerEvents="none"
      />

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
      >
        {lyrics.map((line, index) => (
          <LyricRow
            key={index}
            line={line}
            index={index}
            currentIndex={currentIndex}
            activeColor={palette.primary}
            onPress={handleLineTap}
          />
        ))}
        <View style={{ height: SCREEN_HEIGHT * 0.4 }} />
      </ScrollView>

      {/* Bottom fade */}
      <LinearGradient
        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,1)']}
        style={styles.fadeBottom}
        pointerEvents="none"
      />
    </View>
  );
}

// Renamed from LyricLine → LyricRow to avoid duplicate declaration with the
// LyricLine type imported from lrcParser.ts
interface LyricRowProps {
  line: LrcLine;
  index: number;
  currentIndex: number;
  activeColor: string;
  onPress: (time: number) => void;
}

function LyricRow({ line, index, currentIndex, activeColor, onPress }: LyricRowProps) {
  const isActive = index === currentIndex;
  const isPast = index < currentIndex;
  const distance = Math.abs(index - currentIndex);

  const opacity = isActive ? 1 : isPast ? 0.35 : Math.max(0.2, 1 - distance * 0.18);
  const scale = isActive ? 1 : 0.92;
  const fontSize = isActive ? 22 : 18;

  return (
    <TouchableOpacity
      onPress={() => onPress(line.time)}
      activeOpacity={0.7}
      style={styles.lineContainer}
    >
      <Text
        style={[
          styles.lyricText,
          {
            opacity,
            color: isActive ? activeColor : colors.text,
            fontSize,
            fontWeight: isActive ? '800' : '500',
            transform: [{ scale }],
          },
        ]}
      >
        {line.text}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: SCREEN_HEIGHT * 0.1,
    paddingHorizontal: 28,
  },
  lineContainer: {
    minHeight: LINE_HEIGHT,
    justifyContent: 'center',
    paddingVertical: 6,
  },
  lyricText: {
    fontFamily: 'System',
    letterSpacing: -0.3,
    lineHeight: 28,
    textAlign: 'left',
  },
  fadeTop: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    height: 80,
    zIndex: 1,
  },
  fadeBottom: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    height: 120,
    zIndex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    gap: 12,
  },
  loadingText: {
    ...typography.subhead,
    color: colors.textSecondary,
    marginTop: 12,
  },
  emptyTitle: {
    ...typography.title3,
    color: colors.text,
    textAlign: 'center',
  },
  emptyBody: {
    ...typography.subhead,
    color: colors.textTertiary,
    textAlign: 'center',
    lineHeight: 22,
  },
});
