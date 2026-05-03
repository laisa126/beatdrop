import React, { useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  runOnJS,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { BlurView } from '@react-native-community/blur';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useStore } from '../store/useStore';
import { useProgress, usePlaybackState, State } from '../services/PlayerService';
import { togglePlay, skipNext, skipPrev } from '../services/PlayerService';
import { PlayIcon, PauseIcon, SkipNextIcon, SkipPrevIcon } from './icons/Icons';
import { useAppColors, radius, typography } from '../theme/theme';

const SWIPE_THRESHOLD = 60;

export default function MiniPlayer() {
  const C = useAppColors();
  const { currentTrack, palette } = useStore();
  const navigation = useNavigation<any>();
  const { position, duration } = useProgress(500);
  const playbackState = usePlaybackState();
  const isPlaying = playbackState.state === State.Playing;

  const scale = useSharedValue(1);
  const translateX = useSharedValue(0);

  const doSkipNext = useCallback(() => { skipNext(); }, []);
  const doSkipPrev = useCallback(() => { skipPrev(); }, []);

  const swipeGesture = Gesture.Pan()
    .activeOffsetX([-12, 12])
    .failOffsetY([-10, 10])
    .onUpdate((e) => { translateX.value = e.translationX * 0.4; })
    .onEnd((e) => {
      if (e.translationX < -SWIPE_THRESHOLD) {
        translateX.value = withTiming(-80, { duration: 120 }, () => {
          translateX.value = withSpring(0, { damping: 18 });
        });
        runOnJS(doSkipNext)();
      } else if (e.translationX > SWIPE_THRESHOLD) {
        translateX.value = withTiming(80, { duration: 120 }, () => {
          translateX.value = withSpring(0, { damping: 18 });
        });
        runOnJS(doSkipPrev)();
      } else {
        translateX.value = withSpring(0, { damping: 18 });
      }
    });

  const tapGesture = Gesture.Tap()
    .onBegin(() => { scale.value = withSpring(0.97, { damping: 15 }); })
    .onFinalize(() => { scale.value = withSpring(1, { damping: 15 }); })
    .onEnd(() => { runOnJS(navigation.navigate)('NowPlaying'); });

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateX: translateX.value }],
    opacity: interpolate(Math.abs(translateX.value), [0, 60], [1, 0.85], Extrapolation.CLAMP),
  }));

  if (!currentTrack) return null;
  const progress = duration > 0 ? Math.min(1, position / duration) : 0;

  return (
    <GestureDetector gesture={Gesture.Simultaneous(tapGesture, swipeGesture)}>
      <Animated.View style={[styles.wrapper, containerStyle, { shadowColor: palette.primary }]}>
        <BlurView
          style={StyleSheet.absoluteFill}
          blurType={C.isDark ? 'dark' : 'light'}
          blurAmount={40}
          reducedTransparencyFallbackColor={C.bg2}
        />
        <View style={[styles.glassOverlay, {
          backgroundColor: C.isDark ? C.liquidGlass : 'rgba(255,255,255,0.80)',
          borderColor: C.liquidGlassBorder,
        }]} />

        <View style={styles.row}>
          <View style={styles.artContainer}>
            {currentTrack.artwork
              ? <Image source={{ uri: currentTrack.artwork }} style={styles.artwork} resizeMode="cover" />
              : <LinearGradient colors={[palette.primary, palette.secondary]} style={styles.artwork} />
            }
          </View>

          <View style={styles.info}>
            <Text style={[styles.title, { color: C.text }]} numberOfLines={1}>{currentTrack.title}</Text>
            <Text style={[styles.artist, { color: C.textSecondary }]} numberOfLines={1}>{currentTrack.artist}</Text>
          </View>

          <View style={styles.controls}>
            <TouchableOpacity onPress={() => skipPrev()} style={styles.ctrlBtn} hitSlop={10}>
              <SkipPrevIcon size={19} color={C.text} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => togglePlay()}
              style={[styles.playBtn, { backgroundColor: C.isDark ? C.liquidGlassHighlight : C.accentSoft }]}
              hitSlop={8}
            >
              {isPlaying ? <PauseIcon size={19} color={C.text} /> : <PlayIcon size={19} color={C.text} />}
            </TouchableOpacity>
            <TouchableOpacity onPress={() => skipNext()} style={styles.ctrlBtn} hitSlop={10}>
              <SkipNextIcon size={19} color={C.text} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={[styles.progressTrack, { backgroundColor: C.bg5 }]}>
          <View style={[styles.progressFill, { width: `${progress * 100}%`, backgroundColor: palette.primary }]} />
          {progress > 0.01 && progress < 0.99 && (
            <View style={[styles.progressDot, { left: `${progress * 100}%`, backgroundColor: palette.primary }]} />
          )}
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginHorizontal: 10, marginBottom: 8,
    borderRadius: radius.xl, overflow: 'hidden',
    shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.35, shadowRadius: 16, elevation: 10,
  },
  glassOverlay: { ...StyleSheet.absoluteFillObject, borderRadius: radius.xl, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', height: 68, paddingHorizontal: 12, gap: 12 },
  artContainer: { width: 44, height: 44, borderRadius: radius.md, overflow: 'hidden', flexShrink: 0 },
  artwork: { width: '100%', height: '100%' },
  info: { flex: 1, minWidth: 0 },
  title: { ...typography.subhead, fontWeight: '600' },
  artist: { ...typography.caption1, marginTop: 2 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ctrlBtn: { padding: 4 },
  playBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  progressTrack: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 2.5 },
  progressFill: { height: '100%', borderRadius: 2 },
  progressDot: { position: 'absolute', top: '50%', width: 8, height: 8, borderRadius: 4, marginTop: -4, marginLeft: -4 },
});
