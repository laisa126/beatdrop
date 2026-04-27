import React, { useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Pressable, Image } from 'react-native';
import Animated, { useAnimatedStyle, withSpring, useSharedValue } from 'react-native-reanimated';
import { BlurView } from '@react-native-community/blur';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useStore } from '../store/useStore';
import { useProgress, usePlaybackState, State } from '../services/PlayerService';
import { togglePlay, skipNext, skipPrev } from '../services/PlayerService';
import { PlayIcon, PauseIcon, SkipNextIcon, SkipPrevIcon } from './icons/Icons';
import { colors, radius, typography } from '../theme/theme';

export default function MiniPlayer() {
  const { currentTrack, palette } = useStore();
  const navigation = useNavigation<any>();
  const { position, duration } = useProgress(500);
  const playbackState = usePlaybackState();
  const isPlaying = playbackState.state === State.Playing;
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: withSpring(scale.value, { damping: 15 }) }],
  }));

  if (!currentTrack) return null;

  const progress = duration > 0 ? Math.min(1, position / duration) : 0;

  return (
    <Animated.View style={[styles.wrapper, animStyle]}>
      <Pressable
        onPress={() => navigation.navigate('NowPlaying')}
        onPressIn={() => { scale.value = 0.97; }}
        onPressOut={() => { scale.value = 1; }}
        style={styles.container}
      >
        <BlurView style={StyleSheet.absoluteFill} blurType="dark" blurAmount={40} reducedTransparencyFallbackColor={colors.bg3} />
        <View style={[styles.glassOverlay, { borderColor: colors.liquidGlassBorder }]} />

        <View style={styles.artContainer}>
          {currentTrack.artwork
            ? <Image source={{ uri: currentTrack.artwork }} style={styles.artwork} resizeMode="cover" />
            : <LinearGradient colors={[palette.primary, palette.secondary]} style={styles.artwork} />
          }
        </View>

        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={1}>{currentTrack.title}</Text>
          <Text style={styles.artist} numberOfLines={1}>{currentTrack.artist}</Text>
        </View>

        <View style={styles.controls}>
          <TouchableOpacity onPress={(e) => { e.stopPropagation(); skipPrev(); }} style={styles.ctrlBtn} hitSlop={8}>
            <SkipPrevIcon size={20} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity onPress={(e) => { e.stopPropagation(); togglePlay(); }} style={styles.playBtn} hitSlop={8}>
            {isPlaying ? <PauseIcon size={20} color={colors.text} /> : <PlayIcon size={20} color={colors.text} />}
          </TouchableOpacity>
          <TouchableOpacity onPress={(e) => { e.stopPropagation(); skipNext(); }} style={styles.ctrlBtn} hitSlop={8}>
            <SkipNextIcon size={20} color={colors.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress * 100}%`, backgroundColor: palette.primary }]} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginHorizontal: 10, marginBottom: 10, borderRadius: radius.xl, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.5, shadowRadius: 20, elevation: 12 },
  container: { flexDirection: 'row', alignItems: 'center', height: 68, paddingHorizontal: 12, gap: 12 },
  glassOverlay: { ...StyleSheet.absoluteFillObject, borderRadius: radius.xl, borderWidth: 1, backgroundColor: colors.liquidGlass },
  artContainer: { width: 46, height: 46, borderRadius: radius.md, overflow: 'hidden', flexShrink: 0 },
  artwork: { width: '100%', height: '100%' },
  info: { flex: 1, minWidth: 0 },
  title: { ...typography.subhead, fontWeight: '600', color: colors.text },
  artist: { ...typography.caption1, color: colors.textSecondary, marginTop: 2 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  ctrlBtn: { padding: 4 },
  playBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.liquidGlassHighlight, alignItems: 'center', justifyContent: 'center' },
  progressTrack: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 2, backgroundColor: colors.bg5, borderRadius: 1 },
  progressFill: { height: '100%', borderRadius: 1 },
});
