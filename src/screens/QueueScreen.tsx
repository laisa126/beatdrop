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
import { removeFromQueue, playTrack } from '../services/PlayerService';
import { colors, typography, radius, spacing } from '../theme/theme';

export default function QueueScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { queue, currentTrack, palette } = useStore();

  const nowPlaying = queue[0] ?? currentTrack;
  const upNext = queue.slice(1);

  const handleRemove = useCallback(async (index: number) => {
    await removeFromQueue(index + 1); // +1 because upNext is queue.slice(1)
  }, []);

  const handlePlayAt = useCallback(async (track: Track, index: number) => {
    try {
      const TrackPlayer = require('react-native-track-player').default;
      await TrackPlayer.skip(index + 1);
      await TrackPlayer.play();
      const { setCurrentTrack, setQueue } = useStore.getState();
      setCurrentTrack(track);
      setQueue(queue.slice(index + 1));
    } catch (e) {
      console.warn('Skip failed:', e);
    }
  }, [queue]);

  const renderUpNext = useCallback(({ item, index }: { item: Track; index: number }) => (
    <TouchableOpacity
      style={styles.row}
      onPress={() => handlePlayAt(item, index)}
      activeOpacity={0.75}
    >
      {/* Artwork */}
      <View style={styles.art}>
        {item.artwork ? (
          <Image source={{ uri: item.artwork }} style={styles.artImage} resizeMode="cover" />
        ) : (
          <LinearGradient colors={[colors.accent + '90', colors.purple + '90']} style={styles.artImage}>
            <Text style={styles.artFallback}>♪</Text>
          </LinearGradient>
        )}
      </View>

      {/* Track info */}
      <View style={styles.meta}>
        <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
        <Text style={styles.artist} numberOfLines={1}>{item.artist ?? 'Unknown Artist'}</Text>
      </View>

      {/* Right side: remove + drag handle */}
      <TouchableOpacity onPress={() => handleRemove(index)} hitSlop={12} style={styles.removeBtn}>
        <Text style={styles.removeIcon}>✕</Text>
      </TouchableOpacity>
      <View style={styles.dragHandle}>
        <View style={styles.dragLine} />
        <View style={styles.dragLine} />
        <View style={styles.dragLine} />
      </View>
    </TouchableOpacity>
  ), [queue, palette, handlePlayAt, handleRemove]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>

      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          {/* Collaborator-style avatar row */}
          <View style={styles.avatarRow}>
            <View style={[styles.avatar, { backgroundColor: palette.primary }]}>
              <Text style={styles.avatarText}>Y</Text>
            </View>
          </View>
        </View>
        {/* Mini action icons matching reference */}
        <View style={styles.headerActions}>
          <TouchableOpacity hitSlop={10} style={styles.headerAction}>
            <Text style={styles.headerActionIcon}>⇄</Text>
          </TouchableOpacity>
          <TouchableOpacity hitSlop={10} style={styles.headerAction}>
            <Text style={styles.headerActionIcon}>∞</Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={upNext}
        keyExtractor={(item, i) => item.id + i}
        renderItem={renderUpNext}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 120 }]}
        ListHeaderComponent={
          <View>
            {/* Now Playing card */}
            {nowPlaying && (
              <View style={[styles.nowPlayingCard, { borderColor: palette.primary + '40' }]}>
                <View style={styles.art}>
                  {nowPlaying.artwork ? (
                    <Image source={{ uri: nowPlaying.artwork }} style={styles.artImage} resizeMode="cover" />
                  ) : (
                    <LinearGradient colors={[palette.primary, palette.secondary]} style={styles.artImage}>
                      <Text style={styles.artFallback}>♪</Text>
                    </LinearGradient>
                  )}
                </View>
                <View style={styles.meta}>
                  <Text style={[styles.title, { color: palette.primary }]} numberOfLines={1}>
                    {nowPlaying.title}
                  </Text>
                  <Text style={styles.artist} numberOfLines={1}>{nowPlaying.artist ?? 'Unknown Artist'}</Text>
                </View>
                {/* Playing animation bars */}
                <View style={styles.playingDot}>
                  <View style={[styles.playingBar, { backgroundColor: palette.primary, height: 10 }]} />
                  <View style={[styles.playingBar, { backgroundColor: palette.primary, height: 18 }]} />
                  <View style={[styles.playingBar, { backgroundColor: palette.primary, height: 12 }]} />
                </View>
              </View>
            )}

            {/* "Playing Next" section header — exactly like the reference */}
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Playing Next</Text>
                <Text style={[styles.sectionSub, { color: palette.primary }]}>
                  From BeatDrop Library
                </Text>
              </View>
              <Text style={styles.trackCount}>{upNext.length} tracks</Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>⏭</Text>
            <Text style={styles.emptyTitle}>Queue is Empty</Text>
            <Text style={styles.emptyBody}>Play something to build the queue.</Text>
          </View>
        }
      />
    </View>
  );
}

function formatTime(s: number) {
  if (!s || isNaN(s)) return '';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg0 },

  // ── Header ──
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingBottom: 12,
  },
  backIcon: { fontSize: 32, color: colors.text, width: 36, lineHeight: 38 },
  headerCenter: { flex: 1, alignItems: 'center' },
  avatarRow: { flexDirection: 'row', gap: 6 },
  avatar: {
    width: 30, height: 30, borderRadius: 15,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  headerActions: { flexDirection: 'row', gap: 4 },
  headerAction: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: colors.surface,
    alignItems: 'center', justifyContent: 'center',
  },
  headerActionIcon: { color: colors.textSecondary, fontSize: 16 },

  list: { paddingHorizontal: spacing.xl },

  // ── Now Playing card ──
  nowPlayingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    marginBottom: 20,
  },

  // ── Section header ──
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    ...typography.headline,
    color: colors.text,
    fontWeight: '700',
  },
  sectionSub: {
    ...typography.caption1,
    marginTop: 2,
  },
  trackCount: {
    ...typography.caption1,
    color: colors.textTertiary,
  },

  // ── Track row ──
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
  },
  art: {
    width: 46, height: 46,
    borderRadius: radius.sm,
    overflow: 'hidden',
    flexShrink: 0,
  },
  artImage: {
    width: '100%', height: '100%',
    alignItems: 'center', justifyContent: 'center',
  },
  artFallback: { color: 'rgba(255,255,255,0.6)', fontSize: 16 },
  meta: { flex: 1 },
  title: { ...typography.body, color: colors.text, fontWeight: '600' },
  artist: { ...typography.caption1, color: colors.textSecondary, marginTop: 2 },
  removeBtn: { padding: 4 },
  removeIcon: { color: colors.textTertiary, fontSize: 14 },

  // Drag handle — 3 lines like the reference
  dragHandle: { gap: 4, paddingLeft: 4 },
  dragLine: {
    width: 18, height: 2,
    borderRadius: 1,
    backgroundColor: colors.textTertiary,
  },

  // Playing animation
  playingDot: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
    height: 22,
    paddingRight: 4,
  },
  playingBar: { width: 3, borderRadius: 1.5 },

  // Empty state
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 10 },
  emptyIcon: { fontSize: 40 },
  emptyTitle: { ...typography.headline, color: colors.text },
  emptyBody: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },
});
