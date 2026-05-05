import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  StatusBar,
  Image,
  PanResponder,
  Modal,
  Pressable,
  useColorScheme,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  interpolate,
  runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useStore } from '../store/useStore';
import { useProgress, usePlaybackState, State } from '../services/PlayerService';
import {
  togglePlay, skipNext, skipPrev, seekTo, setRepeat,
  applyShuffle, setVolume,
} from '../services/PlayerService';
import { fetchLyrics } from '../services/LyricsService';
import { extractPalette } from '../utils/colorExtractor';
import LyricsView from '../components/LyricsView';
import Waveform from '../components/Waveform';
import {
  PlayIcon, PauseIcon, SkipNextIcon, SkipPrevIcon,
  ShuffleIcon, RepeatIcon, HeartIcon, ChevronDownIcon,
  EllipsisIcon, QueueIcon, LyricsIcon, VolumeIcon,
} from '../components/icons/Icons';
import { colors, useAppColors, AppColors, typography, radius, spacing } from '../theme/theme';

const { width: W, height: H } = Dimensions.get('window');

export default function NowPlayingScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() !== 'light';
  const C = useAppColors();

  const {
    currentTrack, palette, setPalette,
    setLyrics, setLyricsLoading,
    shuffle, repeat, setRepeat: storeSetRepeat,
    toggleLike, isLiked,
    volume, setVolume: storeSetVolume,
  } = useStore();

  const { position, duration } = useProgress(100);
  const playbackState = usePlaybackState();
  const isPlaying = playbackState.state === State.Playing;

  const [showLyrics, setShowLyrics] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const liked = currentTrack ? isLiked(currentTrack.id) : false;

  // ─── Artwork scale animation ──────────────────────────────────────────────
  const artScale = useSharedValue(isPlaying ? 1 : 0.88);
  useEffect(() => {
    artScale.value = withSpring(isPlaying ? 1 : 0.88, { damping: 14, stiffness: 120 });
  }, [isPlaying]);

  // ─── Swipe-down to dismiss ────────────────────────────────────────────────
  const translateY = useSharedValue(0);
  const panGesture = Gesture.Pan()
    .onUpdate((e) => {
      if (e.translationY > 0) translateY.value = e.translationY;
    })
    .onEnd((e) => {
      if (e.translationY > H * 0.25 || e.velocityY > 1000) {
        translateY.value = withTiming(H, { duration: 280 });
        runOnJS(navigation.goBack)();
      } else {
        translateY.value = withSpring(0, { damping: 20 });
      }
    });

  const screenStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: interpolate(translateY.value, [0, H * 0.5], [1, 0.3]),
  }));

  const artStyle = useAnimatedStyle(() => ({
    transform: [{ scale: artScale.value }],
  }));

  // ─── Load lyrics ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!currentTrack) return;
    (async () => {
      setLyricsLoading(true);
      try {
        const lines = await fetchLyrics(currentTrack);
        setLyrics(lines);
      } finally {
        setLyricsLoading(false);
      }
    })();
  }, [currentTrack?.id]);

  // ─── Extract palette ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!currentTrack?.artwork) return;
    extractPalette(currentTrack.artwork).then(setPalette);
  }, [currentTrack?.artwork]);

  // ─── SEEK BAR (PanResponder) ──────────────────────────────────────────────
  const seekTrackWidth = useRef(0);
  const isSeeking = useRef(false);
  const [seekOverride, setSeekOverride] = useState<number | null>(null);

  const seekPan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        isSeeking.current = true;
        const x = Math.max(0, evt.nativeEvent.locationX);
        const ratio = Math.min(1, x / Math.max(1, seekTrackWidth.current));
        setSeekOverride(ratio);
      },
      onPanResponderMove: (evt) => {
        const x = Math.max(0, evt.nativeEvent.locationX);
        const ratio = Math.min(1, x / Math.max(1, seekTrackWidth.current));
        setSeekOverride(ratio);
      },
      onPanResponderRelease: (evt) => {
        const x = Math.max(0, evt.nativeEvent.locationX);
        const ratio = Math.min(1, x / Math.max(1, seekTrackWidth.current));
        const newPos = ratio * duration;
        seekTo(newPos);
        setSeekOverride(null);
        setTimeout(() => { isSeeking.current = false; }, 200);
      },
      onPanResponderTerminate: () => {
        setSeekOverride(null);
        isSeeking.current = false;
      },
    }),
  ).current;

  const progress = seekOverride !== null
    ? seekOverride
    : duration > 0 ? position / duration : 0;

  // ─── VOLUME SLIDER (PanResponder) ─────────────────────────────────────────
  const volTrackWidth = useRef(0);
  const [volOverride, setVolOverride] = useState<number | null>(null);

  const volPan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        const x = Math.max(0, evt.nativeEvent.locationX);
        const ratio = Math.min(1, x / Math.max(1, volTrackWidth.current));
        setVolOverride(ratio);
      },
      onPanResponderMove: (evt) => {
        const x = Math.max(0, evt.nativeEvent.locationX);
        const ratio = Math.min(1, x / Math.max(1, volTrackWidth.current));
        setVolOverride(ratio);
        storeSetVolume(ratio);
        setVolume(ratio);
      },
      onPanResponderRelease: (evt) => {
        const x = Math.max(0, evt.nativeEvent.locationX);
        const ratio = Math.min(1, x / Math.max(1, volTrackWidth.current));
        setVolume(ratio);
        setVolOverride(null);
      },
    }),
  ).current;

  const displayVol = volOverride !== null ? volOverride : volume;

  // ─── Repeat cycle ─────────────────────────────────────────────────────────
  const cycleRepeat = useCallback(() => {
    const next = repeat === 'off' ? 'all' : repeat === 'all' ? 'one' : 'off';
    storeSetRepeat(next);
    setRepeat(next);
  }, [repeat]);

  // ─── Shuffle toggle ────────────────────────────────────────────────────────
  const handleShuffleToggle = useCallback(() => {
    applyShuffle(!shuffle);
  }, [shuffle]);

  if (!currentTrack) return null;

  const displayPos = seekOverride !== null ? seekOverride * duration : position;

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View style={[styles.screen, screenStyle]}>
        <StatusBar barStyle="light-content" />{/* NowPlaying always has dark bg */}

        {/* Dynamic blurred background */}
        <View style={StyleSheet.absoluteFill}>
          {currentTrack.artwork ? (
            <Image
              source={{ uri: currentTrack.artwork }}
              style={StyleSheet.absoluteFill}
              blurRadius={70}
            />
          ) : (
            <LinearGradient
              colors={[palette.primary + '90', palette.secondary + '70', '#000']}
              style={StyleSheet.absoluteFill}
              start={{ x: 0.2, y: 0 }}
              end={{ x: 0.8, y: 1 }}
            />
          )}
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.6)' }]} />
        </View>

        {/* Handle */}
        <View style={[styles.handleBar, { marginTop: insets.top + 6 }]}>
          <View style={styles.handle} />
        </View>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={14}>
            <ChevronDownIcon size={28} color={C.text} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerLabel}>Now Playing</Text>
            <Text style={styles.headerAlbum} numberOfLines={1}>{currentTrack.album}</Text>
          </View>
          <TouchableOpacity onPress={() => setShowMenu(true)} hitSlop={14}>
            <EllipsisIcon size={22} color={C.text} />
          </TouchableOpacity>
        </View>

        {showLyrics ? (
          <View style={styles.lyricsContainer}>
            <LyricsView position={position} />
          </View>
        ) : (
          <Animated.View style={[styles.artworkContainer, artStyle]}>
            {currentTrack.artwork ? (
              <Image
                source={{ uri: currentTrack.artwork }}
                style={styles.artwork}
                resizeMode="cover"
              />
            ) : (
              <LinearGradient
                colors={[palette.primary, palette.secondary]}
                style={styles.artwork}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              />
            )}
          </Animated.View>
        )}

        {/* Track info + like */}
        <View style={styles.trackInfo}>
          <View style={styles.trackText}>
            <Text style={styles.trackTitle} numberOfLines={1}>{currentTrack.title}</Text>
            <Text style={[styles.trackArtist, { color: palette.primary }]} numberOfLines={1}>
              {currentTrack.artist}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => toggleLike(currentTrack.id)}
            hitSlop={12}
            style={styles.heartBtn}
          >
            <HeartIcon
              size={26}
              color={liked ? palette.primary : C.textSecondary}
              filled={liked}
            />
          </TouchableOpacity>
        </View>

        {/* ─── EMOJI REACTIONS ──────────────────────────────────── */}
        <ReactionBar palette={palette} />

        {/* ─── SEEK BAR ─────────────────────────────────────────── */}
        <View style={styles.progressSection}>
          <View
            style={styles.progressTrack}
            onLayout={(e) => { seekTrackWidth.current = e.nativeEvent.layout.width; }}
            {...seekPan.panHandlers}
            hitSlop={{ top: 18, bottom: 18 }}
          >
            <View
              style={[
                styles.progressFill,
                { width: `${progress * 100}%`, backgroundColor: palette.primary },
              ]}
            />
            <View
              style={[
                styles.progressThumb,
                {
                  left: `${progress * 100}%` as any,
                  backgroundColor: '#ffffff',
                  transform: [{ scale: isSeeking.current ? 1.4 : 1 }],
                },
              ]}
            />
          </View>
          <View style={styles.progressTimes}>
            <Text style={styles.timeText}>{formatTime(displayPos)}</Text>
            <Text style={styles.timeText}>-{formatTime(duration - displayPos)}</Text>
          </View>
        </View>

        {/* Controls */}
        <View style={styles.controls}>
          <TouchableOpacity onPress={handleShuffleToggle} hitSlop={12}>
            <ShuffleIcon size={22} color={shuffle ? palette.primary : C.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => skipPrev()} hitSlop={10}>
            <SkipPrevIcon size={34} color={C.text} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => togglePlay()}
            style={[styles.playButton, { shadowColor: palette.primary }]}
            activeOpacity={0.85}
          >
            {isPlaying
              ? <PauseIcon size={30} color="#000" />
              : <PlayIcon size={30} color="#000" />
            }
          </TouchableOpacity>
          <TouchableOpacity onPress={() => skipNext()} hitSlop={10}>
            <SkipNextIcon size={34} color={C.text} />
          </TouchableOpacity>
          <TouchableOpacity onPress={cycleRepeat} hitSlop={12}>
            {repeat === 'one' ? (
              <View style={styles.repeatOneBadge}>
                <RepeatIcon size={22} color={palette.primary} />
                <Text style={[styles.repeatOneLabel, { color: palette.primary }]}>1</Text>
              </View>
            ) : (
              <RepeatIcon
                size={22}
                color={repeat !== 'off' ? palette.primary : C.textSecondary}
              />
            )}
          </TouchableOpacity>
        </View>

        {/* Bottom row: Lyrics | Waveform | Queue */}
        <View style={styles.extras}>
          <TouchableOpacity
            style={styles.extraBtn}
            onPress={() => setShowLyrics(!showLyrics)}
            hitSlop={8}
          >
            <LyricsIcon size={20} color={showLyrics ? palette.primary : C.textSecondary} />
            <Text style={[styles.extraLabel, showLyrics && { color: palette.primary }]}>Lyrics</Text>
          </TouchableOpacity>

          <View style={styles.waveformBox}>
            <Waveform
              isPlaying={isPlaying}
              primaryColor={palette.primary}
              secondaryColor={palette.secondary}
              height={36}
            />
          </View>

          <TouchableOpacity
            style={styles.extraBtn}
            onPress={() => navigation.navigate('Queue')}
            hitSlop={8}
          >
            <QueueIcon size={20} color={C.textSecondary} />
            <Text style={styles.extraLabel}>Queue</Text>
          </TouchableOpacity>
        </View>

        {/* ─── VOLUME SLIDER ─────────────────────────────────────── */}
        <View style={[styles.volumeRow, { marginBottom: insets.bottom + 16 }]}>
          <VolumeIcon size={16} color={C.textSecondary} level="low" />
          <View
            style={styles.volumeTrack}
            onLayout={(e) => { volTrackWidth.current = e.nativeEvent.layout.width; }}
            {...volPan.panHandlers}
            hitSlop={{ top: 18, bottom: 18 }}
          >
            <View
              style={[
                styles.volumeFill,
                { width: `${displayVol * 100}%`, backgroundColor: C.textSecondary },
              ]}
            />
            <View
              style={[
                styles.volumeThumb,
                { left: `${displayVol * 100}%` as any, backgroundColor: '#ffffff' },
              ]}
            />
          </View>
          <VolumeIcon size={18} color={C.textSecondary} level="high" />
        </View>

        {/* Track options modal */}
        <TrackMenu
          visible={showMenu}
          onClose={() => setShowMenu(false)}
          track={currentTrack}
          palette={palette}
          C={C}
        />
      </Animated.View>
    </GestureDetector>
  );
}

// ─── Track options bottom-sheet ────────────────────────────────────────────────
function TrackMenu({ visible, onClose, track, palette, C }: any) {
  const navigation = useNavigation<any>();
  const { toggleLike, isLiked } = useStore();
  const liked = track ? isLiked(track.id) : false;

  const options = [
    {
      label: liked ? '♥ Remove from Liked' : '♡ Add to Liked',
      onPress: () => { toggleLike(track.id); onClose(); },
    },
    {
      label: '+ Add to Queue',
      onPress: () => {
        // addToQueue(track, false) — already playing so no-op if same track
        onClose();
      },
    },
    {
      label: '↑ Play Next',
      onPress: () => {
        const { addToQueue: _a } = require('../services/PlayerService');
        _a(track, true);
        onClose();
      },
    },
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.menuOverlay} onPress={onClose}>
        <View style={[styles.menuSheet, { backgroundColor: C?.bg2 ?? colors.bg2 }]}>
          <View style={[styles.menuHandle, { backgroundColor: C?.bg5 ?? colors.bg5 }]} />

          {track && (
            <View style={styles.menuTrackInfo}>
              {track.artwork
                ? <Image source={{ uri: track.artwork }} style={styles.menuArt} />
                : <LinearGradient colors={[palette.primary, palette.secondary]} style={styles.menuArt} />
              }
              <View style={{ flex: 1 }}>
                <Text style={styles.menuTrackTitle} numberOfLines={1}>{track.title}</Text>
                <Text style={styles.menuTrackArtist} numberOfLines={1}>{track.artist}</Text>
              </View>
            </View>
          )}

          <View style={styles.menuDivider} />

          {options.map((opt, i) => (
            <TouchableOpacity key={i} style={styles.menuItem} onPress={opt.onPress} activeOpacity={0.7}>
              <Text style={styles.menuItemText}>{opt.label}</Text>
            </TouchableOpacity>
          ))}

          <TouchableOpacity style={[styles.menuItem, styles.menuCancel]} onPress={onClose}>
            <Text style={[styles.menuItemText, { color: C.textSecondary }]}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </Pressable>
    </Modal>
  );
}

// ─── Helpers ───────────────────────────────────────────────────────────────────
function formatTime(seconds: number): string {
  if (!seconds || isNaN(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

// ─── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#000',
  },
  handleBar: {
    alignItems: 'center',
    paddingBottom: 6,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
    gap: 12,
  },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerLabel: {
    ...typography.caption2,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    fontWeight: '600',
  },
  headerAlbum: {
    ...typography.footnote,
    fontWeight: '700',
    color: colors.text,
    marginTop: 2,
  },
  artworkContainer: {
    marginHorizontal: 32,
    borderRadius: radius.xl,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.7,
    shadowRadius: 36,
    elevation: 20,
    aspectRatio: 1,
  },
  artwork: {
    width: '100%',
    height: '100%',
    borderRadius: radius.xl,
  },
  lyricsContainer: {
    flex: 1,
    marginBottom: 8,
  },
  trackInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl + 8,
    paddingTop: 22,
    paddingBottom: 6,
    gap: 12,
  },
  trackText: { flex: 1 },
  trackTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.3,
  },
  trackArtist: {
    ...typography.body,
    marginTop: 4,
    fontWeight: '500',
  },
  heartBtn: { padding: 4 },
  // Seek bar
  progressSection: {
    paddingHorizontal: spacing.xl + 8,
    paddingBottom: 6,
    paddingTop: 4,
  },
  progressTrack: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 2,
    position: 'relative',
    overflow: 'visible',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  progressThumb: {
    position: 'absolute',
    top: -5.5,
    width: 15,
    height: 15,
    borderRadius: 7.5,
    marginLeft: -7.5,
    shadowColor: '#fff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 6,
    elevation: 4,
  },
  progressTimes: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  timeText: {
    ...typography.caption1,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  // Playback controls
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: 10,
  },
  playButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
  repeatOneBadge: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  repeatOneLabel: {
    position: 'absolute',
    fontSize: 8,
    fontWeight: '800',
    bottom: -4,
  },
  // Bottom extras row
  extras: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    gap: 8,
    paddingVertical: 2,
  },
  extraBtn: {
    alignItems: 'center',
    gap: 4,
    width: 52,
  },
  extraLabel: {
    ...typography.micro,
    color: colors.textTertiary,
  },
  waveformBox: { flex: 1 },
  // Volume
  volumeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl + 4,
    gap: 10,
    paddingTop: 10,
  },
  volumeTrack: {
    flex: 1,
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 2,
    position: 'relative',
    overflow: 'visible',
  },
  volumeFill: {
    height: '100%',
    borderRadius: 2,
  },
  volumeThumb: {
    position: 'absolute',
    top: -5,
    width: 14,
    height: 14,
    borderRadius: 7,
    marginLeft: -7,
    elevation: 3,
  },
  // Track menu
  menuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  menuSheet: {
    backgroundColor: colors.bg2,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    paddingBottom: 36,
    overflow: 'hidden',
  },
  menuHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.bg5,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 16,
  },
  menuTrackInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    gap: 14,
    paddingBottom: 14,
  },
  menuArt: {
    width: 50,
    height: 50,
    borderRadius: radius.md,
  },
  menuTrackTitle: {
    ...typography.subhead,
    fontWeight: '700',
    color: colors.text,
  },
  menuTrackArtist: {
    ...typography.footnote,
    color: colors.textSecondary,
    marginTop: 2,
  },
  menuDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.separator,
    marginBottom: 8,
  },
  menuItem: {
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  menuCancel: {
    marginTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.separator,
  },
  menuItemText: {
    ...typography.body,
    color: colors.text,
    fontWeight: '500',
  },
});

// ─── Emoji Reaction Bar ────────────────────────────────────────────────────────
const REACTIONS = ['👍', '🔥', '🎵', '💀', '❤️', '🤩'];

function ReactionBar({ palette }: { palette: any }) {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [tapped, setTapped] = useState<string | null>(null);
  const scaleAnims = useRef<Record<string, Animated.Value>>(
    Object.fromEntries(REACTIONS.map(e => [e, new Animated.Value(1)]))
  ).current;

  const handleReact = (emoji: string) => {
    setCounts(prev => ({ ...prev, [emoji]: (prev[emoji] ?? 0) + 1 }));
    setTapped(emoji);
    const anim = scaleAnims[emoji];
    Animated.sequence([
      Animated.spring(anim, { toValue: 1.6, useNativeDriver: true, speed: 40, bounciness: 12 }),
      Animated.spring(anim, { toValue: 1,   useNativeDriver: true, speed: 20 }),
    ]).start(() => setTapped(null));
  };

  return (
    <View style={rxStyles.row}>
      {REACTIONS.map(emoji => {
        const count = counts[emoji] ?? 0;
        return (
          <TouchableOpacity
            key={emoji}
            onPress={() => handleReact(emoji)}
            style={[rxStyles.pill, count > 0 && { borderColor: palette.primary + '80' }]}
            activeOpacity={0.7}
          >
            <Animated.Text style={[rxStyles.emojiText, { transform: [{ scale: scaleAnims[emoji] }] }]}>
              {emoji}
            </Animated.Text>
            {count > 0 && (
              <Text style={[rxStyles.countText, { color: palette.primary }]}>{count}</Text>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const rxStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginVertical: 12,
    paddingHorizontal: 8,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  emojiText: {
    fontSize: 18,
  },
  countText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
