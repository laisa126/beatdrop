import React, { useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  ImageBackground,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { BlurView } from '@react-native-community/blur';
import { useStore } from '../store/useStore';
import { getCurrentLyricIndex, LyricLine as LrcLine } from '../utils/lrcParser';
import { seekTo } from '../services/PlayerService';
import { colors, typography } from '../theme/theme';

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get('window');

// Each line gets variable height — we use a fixed slot for scroll math
const LINE_SLOT = 64;
const ACTIVE_FONT = 28;
const INACTIVE_FONT = 18;

interface LyricsViewProps {
  position: number;
}

export default function LyricsView({ position }: LyricsViewProps) {
  const { lyrics, lyricsLoading, lyricsError, palette, currentTrack } = useStore();
  const scrollRef = useRef<ScrollView>(null);
  const currentIndex = getCurrentLyricIndex(lyrics, position);

  // Keep active line centred in the scroll view
  useEffect(() => {
    if (currentIndex < 0 || !scrollRef.current) return;
    const scrollY = Math.max(0, currentIndex * LINE_SLOT - SCREEN_HEIGHT * 0.3);
    scrollRef.current.scrollTo({ y: scrollY, animated: true });
  }, [currentIndex]);

  const handleLineTap = useCallback((time: number) => {
    seekTo(time);
  }, []);

  const artworkUri = currentTrack?.artwork as string | undefined;

  return (
    <View style={styles.root}>
      {/* Blurred album art background — matches Apple reference */}
      {artworkUri ? (
        <ImageBackground source={{ uri: artworkUri }} style={StyleSheet.absoluteFill} resizeMode="cover">
          <BlurView style={StyleSheet.absoluteFill} blurType="dark" blurAmount={40} reducedTransparencyFallbackColor="#111" />
        </ImageBackground>
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#0d0d0d' }]} />
      )}

      {/* Dark overlay so text always pops */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.35)' }]} />

      {lyricsLoading && (
        <View style={styles.centered}>
          <ActivityIndicator color="#fff" size="large" />
          <Text style={styles.loadingText}>Finding lyrics…</Text>
        </View>
      )}

      {!lyricsLoading && !lyrics.length && (
        <View style={styles.centered}>
          <Text style={styles.emptyTitle}>No Lyrics Found</Text>
          <Text style={styles.emptyBody}>{lyricsError ?? 'Lyrics unavailable for this track'}</Text>
        </View>
      )}

      {!lyricsLoading && lyrics.length > 0 && (
        <View style={styles.scrollWrapper}>
          {/* Top fade-out */}
          <LinearGradient
            colors={['rgba(0,0,0,0.9)', 'transparent']}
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
                onPress={handleLineTap}
              />
            ))}
            <View style={{ height: SCREEN_HEIGHT * 0.45 }} />
          </ScrollView>

          {/* Bottom fade-out */}
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.9)']}
            style={styles.fadeBottom}
            pointerEvents="none"
          />
        </View>
      )}
    </View>
  );
}

interface LyricRowProps {
  line: LrcLine;
  index: number;
  currentIndex: number;
  onPress: (time: number) => void;
}

function LyricRow({ line, index, currentIndex, onPress }: LyricRowProps) {
  const isActive = index === currentIndex;
  const isPast   = index < currentIndex;
  const distance = Math.abs(index - currentIndex);

  // Apple-style: past lines dim to ~30%, future lines dim by distance
  const opacity = isActive
    ? 1
    : isPast
    ? Math.max(0.25, 0.45 - distance * 0.06)
    : Math.max(0.25, 0.6 - distance * 0.1);

  const fontSize   = isActive ? ACTIVE_FONT : INACTIVE_FONT;
  const fontWeight = isActive ? '800' : '600';
  const lineHeight = isActive ? 36 : 26;

  return (
    <TouchableOpacity
      onPress={() => onPress(line.time)}
      activeOpacity={0.6}
      style={styles.lineContainer}
    >
      <Text
        style={[
          styles.lyricText,
          {
            opacity,
            fontSize,
            fontWeight,
            lineHeight,
            // Active line: pure white and slightly scaled; inactive: softer white
            color: isActive ? '#ffffff' : 'rgba(255,255,255,0.85)',
            transform: [{ scale: isActive ? 1.0 : 0.96 }],
          },
        ]}
      >
        {line.text}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollWrapper: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: SCREEN_HEIGHT * 0.28,
    paddingHorizontal: 28,
  },
  lineContainer: {
    minHeight: LINE_SLOT,
    justifyContent: 'center',
    paddingVertical: 8,
  },
  lyricText: {
    fontFamily: 'System',
    letterSpacing: -0.5,
    textAlign: 'left',
  },
  fadeTop: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    height: SCREEN_HEIGHT * 0.2,
    zIndex: 2,
  },
  fadeBottom: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    height: SCREEN_HEIGHT * 0.22,
    zIndex: 2,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    gap: 12,
  },
  loadingText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 15,
    marginTop: 12,
  },
  emptyTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyBody: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
  },
});
