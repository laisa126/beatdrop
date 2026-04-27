import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useStore, Track } from '../store/useStore';
import { removeFromQueue, skipNext, playTrack } from '../services/PlayerService';
import { colors, typography, radius, spacing } from '../theme/theme';

export default function QueueScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { queue, currentTrack, palette } = useStore();

  const handleRemove = useCallback(async (index: number) => {
    await removeFromQueue(index);
  }, []);

  const handlePlayAt = useCallback(async (track: Track, index: number) => {
    if (index === 0) return; // already playing
    // Skip to track by removing everything before it
    try {
      const TrackPlayer = require('react-native-track-player').default;
      await TrackPlayer.skip(index);
      await TrackPlayer.play();
      // Update store
      const { setCurrentTrack, setQueue } = useStore.getState();
      setCurrentTrack(track);
      setQueue(queue.slice(index));
    } catch (e) {
      console.warn('Skip to track failed:', e);
    }
  }, [queue]);

  const renderItem = useCallback(({ item, index }: { item: Track; index: number }) => {
    const isPlaying = index === 0;

    return (
      <TouchableOpacity
        style={[styles.row, isPlaying && styles.rowPlaying]}
        onPress={() => handlePlayAt(item, index)}
        activeOpacity={0.75}
      >
        {/* Index / Playing indicator */}
        <View style={styles.indexBox}>
          {isPlaying ? (
            <View style={styles.playingDot}>
              <View style={[styles.playingBar, { backgroundColor: palette.primary, height: 10 }]} />
              <View style={[styles.playingBar, { backgroundColor: palette.primary, height: 16 }]} />
              <View style={[styles.playingBar, { backgroundColor: palette.primary, height: 8 }]} />
            </View>
          ) : (
            <Text style={styles.indexText}>{index + 1}</Text>
          )}
        </View>

        {/* Artwork */}
        <View style={styles.art}>
          {item.artwork ? (
            <Image source={{ uri: item.artwork }} style={styles.artImage} resizeMode="cover" />
          ) : (
            <LinearGradient colors={[colors.accent + '90', colors.purple + '90']} style={styles.artImage}>
              <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 16 }}>♪</Text>
            </LinearGradient>
          )}
        </View>

        {/* Track info */}
        <View style={styles.meta}>
          <Text
            style={[styles.title, isPlaying && { color: palette.primary }]}
            numberOfLines={1}
          >
            {item.title}
          </Text>
          <Text style={styles.artist} numberOfLines={1}>{item.artist}</Text>
        </View>

        {/* Duration */}
        <Text style={styles.duration}>{formatTime(item.duration)}</Text>

        {/* Remove button (not for currently playing) */}
        {!isPlaying && (
          <TouchableOpacity
            onPress={() => handleRemove(index)}
            hitSlop={12}
            style={styles.removeBtn}
          >
            <Text style={styles.removeIcon}>✕</Text>
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  }, [queue, palette, handlePlayAt, handleRemove]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Up Next</Text>
          <Text style={styles.headerSub}>{queue.length} tracks</Text>
        </View>
        <View style={{ width: 36 }} />
      </View>

      {queue.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>⏭</Text>
          <Text style={styles.emptyTitle}>Queue is Empty</Text>
          <Text style={styles.emptyBody}>Play something from your library to build the queue.</Text>
        </View>
      ) : (
        <FlatList
          data={queue}
          keyExtractor={(item, i) => item.id + i}
          renderItem={renderItem}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 120 }]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <Text style={styles.nowPlayingLabel}>Now Playing</Text>
          }
        />
      )}
    </View>
  );
}

function formatTime(seconds: number): string {
  if (!seconds || isNaN(seconds)) return '';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingBottom: 14,
    gap: 8,
  },
  backIcon: {
    fontSize: 32,
    color: colors.text,
    width: 36,
    lineHeight: 38,
  },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { ...typography.headline, color: colors.text },
  headerSub: { ...typography.caption1, color: colors.textSecondary, marginTop: 2 },
  list: { paddingHorizontal: spacing.xl },
  nowPlayingLabel: {
    ...typography.footnote,
    color: colors.textTertiary,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
  },
  rowPlaying: {
    backgroundColor: colors.accentSoft,
    borderRadius: radius.sm,
    paddingHorizontal: 6,
    borderBottomColor: 'transparent',
    marginBottom: 8,
  },
  indexBox: {
    width: 24,
    alignItems: 'center',
  },
  indexText: {
    ...typography.caption1,
    color: colors.textTertiary,
  },
  playingDot: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
    height: 20,
  },
  playingBar: {
    width: 3,
    borderRadius: 1.5,
  },
  art: {
    width: 46,
    height: 46,
    borderRadius: radius.sm,
    overflow: 'hidden',
    flexShrink: 0,
  },
  artImage: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: { flex: 1, minWidth: 0 },
  title: {
    ...typography.subhead,
    fontWeight: '600',
    color: colors.text,
  },
  artist: {
    ...typography.caption1,
    color: colors.textSecondary,
    marginTop: 2,
  },
  duration: {
    ...typography.caption2,
    color: colors.textTertiary,
    width: 36,
    textAlign: 'right',
  },
  removeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.bg4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeIcon: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 40,
  },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { ...typography.title3, color: colors.text },
  emptyBody: {
    ...typography.subhead,
    color: colors.textTertiary,
    textAlign: 'center',
    lineHeight: 22,
  },
});
