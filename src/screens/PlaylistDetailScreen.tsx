import React, { useState, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList,
  Image, TextInput, Modal, Pressable, Alert, ScrollView,
} from 'react-native';
import Animated, {
  useAnimatedStyle, useSharedValue, withSpring,
} from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useStore, Track, Playlist } from '../store/useStore';
import { playTrack } from '../services/PlayerService';
import { useAppColors, typography, radius, spacing } from '../theme/theme';
import TextInputModal from '../components/TextInputModal';

// ─── Route params ─────────────────────────────────────────────────────────────
type PlaylistDetailRouteParams = {
  PlaylistDetail: { playlistId: string };
};

function formatDuration(s: number): string {
  if (!s || isNaN(s)) return '';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

function totalDuration(tracks: Track[]): string {
  const total = tracks.reduce((a, t) => a + (t.duration ?? 0), 0);
  if (total < 60) return `${Math.floor(total)}s`;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m} min`;
}

// ─── Artwork mosaic (up to 4 tiles) ──────────────────────────────────────────
function PlaylistArtwork({ tracks, size = 110, accent, secondary }: {
  tracks: Track[]; size?: number; accent: string; secondary: string;
}) {
  const artworks = tracks.map((t) => t.artwork).filter(Boolean).slice(0, 4) as string[];

  if (artworks.length === 0) {
    return (
      <LinearGradient
        colors={[accent, secondary]}
        style={[styles.artworkSingle, { width: size, height: size, borderRadius: radius.lg }]}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      >
        <Text style={{ fontSize: size * 0.36, color: 'rgba(255,255,255,0.85)' }}>♪</Text>
      </LinearGradient>
    );
  }
  if (artworks.length < 4) {
    return (
      <Image
        source={{ uri: artworks[0] }}
        style={{ width: size, height: size, borderRadius: radius.lg }}
        resizeMode="cover"
      />
    );
  }
  const half = size / 2;
  return (
    <View style={{ width: size, height: size, borderRadius: radius.lg, overflow: 'hidden', flexDirection: 'row', flexWrap: 'wrap' }}>
      {artworks.map((uri, i) => (
        <Image key={i} source={{ uri }} style={{ width: half, height: half }} resizeMode="cover" />
      ))}
    </View>
  );
}

// ─── "Add Tracks" modal ───────────────────────────────────────────────────────
function AddTracksModal({ visible, onClose, playlistId, playlistTrackIds }: {
  visible: boolean; onClose: () => void;
  playlistId: string; playlistTrackIds: string[];
}) {
  const C = useAppColors();
  const { tracks, addTrackToPlaylist } = useStore();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return tracks.filter((t) =>
      !playlistTrackIds.includes(t.id) &&
      (q === '' || t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q)),
    );
  }, [tracks, query, playlistTrackIds]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={[addStyles.sheet, { backgroundColor: C.bg1 }]}>
        <View style={[addStyles.handle, { backgroundColor: C.bg5 }]} />
        <Text style={[addStyles.title, { color: C.text }]}>Add Tracks</Text>

        {/* Search */}
        <View style={[addStyles.searchBox, { backgroundColor: C.bg3, borderColor: C.border }]}>
          <Text style={{ color: C.textTertiary, fontSize: 15, marginRight: 6 }}>🔍</Text>
          <TextInput
            style={[addStyles.searchInput, { color: C.text }]}
            placeholder="Search songs…"
            placeholderTextColor={C.textTertiary}
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')} hitSlop={8}>
              <Text style={{ color: C.textTertiary, fontSize: 16 }}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        <FlatList
          data={filtered}
          keyExtractor={(t) => t.id}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 40 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[addStyles.trackRow, { borderBottomColor: C.separator }]}
              onPress={() => { addTrackToPlaylist(playlistId, item.id); }}
              activeOpacity={0.75}
            >
              <View style={addStyles.art}>
                {item.artwork
                  ? <Image source={{ uri: item.artwork }} style={addStyles.artImg} resizeMode="cover" />
                  : <LinearGradient colors={[C.accent + '90', C.purple + '80']} style={addStyles.artImg}><Text style={{ color: '#fff', fontSize: 14 }}>♪</Text></LinearGradient>
                }
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[{ ...typography.subhead, fontWeight: '600', color: C.text }]} numberOfLines={1}>{item.title}</Text>
                <Text style={[{ ...typography.caption1, color: C.textSecondary, marginTop: 2 }]} numberOfLines={1}>{item.artist}</Text>
              </View>
              <TouchableOpacity
                style={[addStyles.addBtn, { backgroundColor: C.accentSoft, borderColor: C.accentBorder }]}
                onPress={() => addTrackToPlaylist(playlistId, item.id)}
                hitSlop={8}
              >
                <Text style={{ color: C.accent, fontSize: 18, lineHeight: 20 }}>+</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', paddingTop: 40 }}>
              <Text style={{ color: C.textTertiary, ...typography.body }}>
                {query ? 'No results' : 'All tracks already added'}
              </Text>
            </View>
          }
        />

        <TouchableOpacity
          style={[addStyles.doneBtn, { backgroundColor: C.accent }]}
          onPress={onClose}
        >
          <Text style={[addStyles.doneBtnText, { color: '#fff' }]}>Done</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────
export default function PlaylistDetailScreen() {
  const C = useAppColors();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<PlaylistDetailRouteParams, 'PlaylistDetail'>>();
  const playlistId = route.params?.playlistId;

  const {
    playlists, getPlaylistTracks, removeTrackFromPlaylist,
    addTrackToPlaylist, renamePlaylist, deletePlaylist, toggleShuffle,
  } = useStore();

  const playlist = playlists.find((p) => p.id === playlistId);
  const tracks = useMemo(() => (playlist ? getPlaylistTracks(playlistId) : []), [playlist, playlists]);

  const [showAddTracks, setShowAddTracks] = useState(false);
  const [renameModalVisible, setRenameModalVisible] = useState(false);

  const handlePlayAll = useCallback(async () => {
    if (tracks.length === 0) return;
    await playTrack(tracks[0], tracks);
  }, [tracks]);

  const handleShufflePlay = useCallback(async () => {
    if (tracks.length === 0) return;
    const shuffled = [...tracks].sort(() => Math.random() - 0.5);
    await playTrack(shuffled[0], shuffled);
  }, [tracks]);

  const handleRemoveTrack = useCallback((track: Track) => {
    Alert.alert(
      'Remove from Playlist',
      `Remove "${track.title}" from this playlist?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => removeTrackFromPlaylist(playlistId, track.id) },
      ],
    );
  }, [playlistId]);

  const handleRename = useCallback(() => {
    setRenameModalVisible(true);
  }, []);

  const handleDelete = useCallback(() => {
    Alert.alert(
      'Delete Playlist',
      `Delete "${playlist?.name}"? This can't be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => { deletePlaylist(playlistId); navigation.goBack(); } },
      ],
    );
  }, [playlist, playlistId]);

  if (!playlist) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top, backgroundColor: C.bg0 }]}>
        <Text style={{ color: C.text, textAlign: 'center', marginTop: 60 }}>Playlist not found.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: C.bg0 }]}>
      <FlatList
        data={tracks}
        keyExtractor={(t) => t.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 150 }}
        ListHeaderComponent={
          <View>
            {/* ── Hero header with blurred background ── */}
            <View style={styles.hero}>
              {/* Soft background gradient */}
              <LinearGradient
                colors={[C.accent + '40', C.bg0]}
                style={StyleSheet.absoluteFill}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
              />
              {/* Safe area top + back */}
              <View style={[styles.heroNav, { paddingTop: insets.top + 4 }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={14} style={styles.backBtn}>
                  <Text style={[styles.backIcon, { color: C.text }]}>‹</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.moreBtn}
                  hitSlop={14}
                  onPress={() => Alert.alert(playlist.name, undefined, [
                    { text: 'Rename', onPress: handleRename },
                    { text: 'Delete Playlist', style: 'destructive', onPress: handleDelete },
                    { text: 'Cancel', style: 'cancel' },
                  ])}
                >
                  <Text style={[styles.moreIcon, { color: C.text }]}>···</Text>
                </TouchableOpacity>
              </View>

              {/* Artwork */}
              <View style={styles.artworkWrapper}>
                <PlaylistArtwork tracks={tracks} size={120} accent={C.accent} secondary={C.purple} />
              </View>

              {/* Playlist name + meta */}
              <Text style={[styles.playlistName, { color: C.text }]} numberOfLines={2}>
                {playlist.name}
              </Text>
              <Text style={[styles.playlistMeta, { color: C.textSecondary }]}>
                {tracks.length} song{tracks.length !== 1 ? 's' : ''}
                {tracks.length > 0 ? ` · ${totalDuration(tracks)}` : ''}
              </Text>

              {/* CTA buttons */}
              <View style={styles.ctaRow}>
                <TouchableOpacity
                  style={[styles.ctaPlay, { backgroundColor: C.accent }]}
                  onPress={handlePlayAll}
                  activeOpacity={0.85}
                  disabled={tracks.length === 0}
                >
                  <Text style={styles.ctaPlayIcon}>▶</Text>
                  <Text style={styles.ctaPlayText}>Play</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.ctaShuffle, { borderColor: C.accentBorder, backgroundColor: C.accentSoft }]}
                  onPress={handleShufflePlay}
                  activeOpacity={0.85}
                  disabled={tracks.length === 0}
                >
                  <Text style={[styles.ctaShuffleText, { color: C.accent }]}>⇄  Shuffle</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Section header */}
            <View style={[styles.sectionBar, { borderBottomColor: C.separator }]}>
              <Text style={[styles.sectionLabel, { color: C.textTertiary }]}>
                {tracks.length > 0 ? `${tracks.length} TRACKS` : 'NO TRACKS YET'}
              </Text>
              <TouchableOpacity
                style={[styles.addTracksBtn, { backgroundColor: C.accentSoft, borderColor: C.accentBorder }]}
                onPress={() => setShowAddTracks(true)}
              >
                <Text style={[styles.addTracksBtnText, { color: C.accent }]}>+ Add Tracks</Text>
              </TouchableOpacity>
            </View>
          </View>
        }
        renderItem={({ item, index }) => (
          <TrackRow
            track={item}
            index={index}
            C={C}
            onPress={() => playTrack(item, tracks)}
            onRemove={() => handleRemoveTrack(item)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={{ fontSize: 40 }}>🎵</Text>
            <Text style={[styles.emptyTitle, { color: C.text }]}>No tracks yet</Text>
            <Text style={[styles.emptyBody, { color: C.textSecondary }]}>
              Tap "+ Add Tracks" to fill this playlist.
            </Text>
          </View>
        }
      />

      <AddTracksModal
        visible={showAddTracks}
        onClose={() => setShowAddTracks(false)}
        playlistId={playlistId}
        playlistTrackIds={tracks.map((t) => t.id)}
      />

      {/* Rename modal — Android-safe Alert.prompt replacement */}
      <TextInputModal
        visible={renameModalVisible}
        title="Rename Playlist"
        defaultValue={playlist?.name ?? ''}
        confirmText="Rename"
        onConfirm={(name) => {
          if (name?.trim()) renamePlaylist(playlistId, name.trim());
          setRenameModalVisible(false);
        }}
        onCancel={() => setRenameModalVisible(false)}
      />
    </View>
  );
}

// ─── Track row ────────────────────────────────────────────────────────────────
function TrackRow({ track, index, C, onPress, onRemove }: {
  track: Track; index: number; C: any;
  onPress: () => void; onRemove: () => void;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={animStyle}>
      <TouchableOpacity
        style={[styles.trackRow, { borderBottomColor: C.separator }]}
        onPress={onPress}
        onPressIn={() => { scale.value = withSpring(0.98, { damping: 18 }); }}
        onPressOut={() => { scale.value = withSpring(1, { damping: 18 }); }}
        activeOpacity={1}
      >
        <Text style={[styles.trackIndex, { color: C.textTertiary }]}>{index + 1}</Text>

        <View style={styles.trackArt}>
          {track.artwork
            ? <Image source={{ uri: track.artwork }} style={styles.trackArtImg} resizeMode="cover" />
            : <LinearGradient colors={[C.accent + '80', C.purple + '80']} style={styles.trackArtImg}><Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>♪</Text></LinearGradient>
          }
        </View>

        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[styles.trackTitle, { color: C.text }]} numberOfLines={1}>{track.title}</Text>
          <Text style={[styles.trackArtist, { color: C.textSecondary }]} numberOfLines={1}>{track.artist}</Text>
        </View>

        <Text style={[styles.trackDur, { color: C.textTertiary }]}>{formatDuration(track.duration)}</Text>

        <TouchableOpacity onPress={onRemove} hitSlop={14} style={styles.removeBtn}>
          <Text style={{ color: C.textTertiary, fontSize: 16 }}>✕</Text>
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  screen: { flex: 1 },

  // Hero
  hero: { paddingBottom: 20, overflow: 'hidden' },
  heroNav: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: spacing.xl, paddingBottom: 8,
  },
  backBtn: { width: 36 },
  backIcon: { fontSize: 32, lineHeight: 38 },
  moreBtn: { width: 36, alignItems: 'flex-end' },
  moreIcon: { fontSize: 22, letterSpacing: 1 },

  artworkWrapper: { alignItems: 'center', marginVertical: 16 },
  artworkSingle: { alignItems: 'center', justifyContent: 'center' },

  playlistName: {
    ...typography.title2,
    textAlign: 'center',
    fontWeight: '800',
    paddingHorizontal: spacing.xl,
    marginBottom: 6,
  },
  playlistMeta: {
    ...typography.subhead,
    textAlign: 'center',
    marginBottom: 20,
  },

  // CTA row
  ctaRow: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: spacing.xl,
    justifyContent: 'center',
  },
  ctaPlay: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    height: 46, borderRadius: radius.full, gap: 8,
  },
  ctaPlayIcon: { color: '#fff', fontSize: 14 },
  ctaPlayText: { color: '#fff', ...typography.headline, fontWeight: '700' },
  ctaShuffle: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    height: 46, borderRadius: radius.full, borderWidth: 1,
  },
  ctaShuffleText: { ...typography.headline, fontWeight: '700' },

  // Section bar
  sectionBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.xl, paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionLabel: { ...typography.micro, fontWeight: '700', letterSpacing: 0.8 },
  addTracksBtn: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full, borderWidth: 1,
  },
  addTracksBtnText: { ...typography.footnote, fontWeight: '600' },

  // Track row
  trackRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: spacing.xl, paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  trackIndex: { ...typography.footnote, width: 20, textAlign: 'right', flexShrink: 0 },
  trackArt: { width: 44, height: 44, borderRadius: radius.sm, overflow: 'hidden', flexShrink: 0 },
  trackArtImg: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  trackTitle: { ...typography.subhead, fontWeight: '600' },
  trackArtist: { ...typography.caption1, marginTop: 2 },
  trackDur: { ...typography.caption1, flexShrink: 0 },
  removeBtn: { padding: 4, flexShrink: 0 },

  // Empty
  empty: { alignItems: 'center', paddingTop: 48, gap: 10 },
  emptyTitle: { ...typography.headline },
  emptyBody: { ...typography.body, textAlign: 'center', paddingHorizontal: 40 },
});

const addStyles = StyleSheet.create({
  sheet: {
    flex: 1, marginTop: 60, borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl,
    paddingHorizontal: spacing.xl,
  },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginTop: 12, marginBottom: 12 },
  title: { ...typography.headline, fontWeight: '700', textAlign: 'center', marginBottom: 16 },
  searchBox: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 10,
    borderRadius: radius.lg, borderWidth: 1, marginBottom: 12,
  },
  searchInput: { flex: 1, ...typography.body, padding: 0 },
  trackRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  art: { width: 42, height: 42, borderRadius: radius.sm, overflow: 'hidden', flexShrink: 0 },
  artImg: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  addBtn: {
    width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1,
  },
  doneBtn: {
    margin: 16, height: 50, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center',
  },
  doneBtnText: { ...typography.headline, fontWeight: '700' },
});
