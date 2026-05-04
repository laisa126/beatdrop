import React, { useEffect, useCallback, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  useColorScheme,
  Modal,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import {
  useStore, Track, SortMode, Playlist,
  getSortedTracks, groupByAlbum, groupByArtist,
} from '../store/useStore';
import { scanDeviceLibrary, requestMediaPermission, findLocalLrc } from '../services/MediaLibraryService';
import { playTrack } from '../services/PlayerService';
import { colors, useAppColors, typography, radius, spacing } from '../theme/theme';
import TextInputModal from '../components/TextInputModal';

type TabType = 'songs' | 'albums' | 'artists' | 'playlists';

const SORT_OPTIONS: { label: string; value: SortMode }[] = [
  { label: 'Title A–Z', value: 'title_asc' },
  { label: 'Title Z–A', value: 'title_desc' },
  { label: 'Artist', value: 'artist_asc' },
  { label: 'Recently Added', value: 'recent' },
  { label: 'Shortest First', value: 'duration_asc' },
  { label: 'Longest First', value: 'duration_desc' },
];

export default function LibraryScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const C = useAppColors();
  const isDark = useColorScheme() !== 'light';
  const {
    tracks, setTracks,
    setLibraryLoading, libraryLoading,
    setLibraryPermission,
    setCurrentTrack, setQueue,
    sortMode, setSortMode,
    getRecentTracks,
    playlists, createPlaylist, deletePlaylist, renamePlaylist,
    getPlaylistTracks,
  } = useStore();

  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('songs');
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [textModal, setTextModal] = useState<{
    title: string; defaultValue?: string; onConfirm: (v: string) => void;
  } | null>(null);

  // ─── Load library ─────────────────────────────────────────────────────────
  const loadLibrary = useCallback(async () => {
    setLibraryLoading(true);
    const granted = await requestMediaPermission();
    setLibraryPermission(granted);
    if (granted) {
      const found = await scanDeviceLibrary();
      const withLrc = await Promise.all(
        found.map(async (t) => ({
          ...t,
          localLrcPath: await findLocalLrc(t.url.replace('file://', '')),
        })),
      );
      setTracks(withLrc);
    }
    setLibraryLoading(false);
  }, []);

  useEffect(() => { loadLibrary(); }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadLibrary();
    setRefreshing(false);
  }, [loadLibrary]);

  // ─── Track press ──────────────────────────────────────────────────────────
  const handleTrackPress = useCallback(async (track: Track, playlist?: Track[]) => {
    const source = playlist ?? sortedTracks;
    setCurrentTrack(track);
    setQueue(source);
    await playTrack(track, source);
    navigation.navigate('NowPlaying');
  }, [tracks, navigation, sortMode]);

  // ─── Sorted & grouped data ────────────────────────────────────────────────
  const sortedTracks = useMemo(() => getSortedTracks(tracks, sortMode), [tracks, sortMode]);
  const albums = useMemo(() => groupByAlbum(tracks), [tracks]);
  const artists = useMemo(() => groupByArtist(tracks), [tracks]);

  // Recently played (from history) or fallback to newest added
  const recentTracks = useMemo(() => {
    const hist = getRecentTracks(6);
    if (hist.length > 0) return hist;
    return getSortedTracks(tracks, 'recent').slice(0, 6);
  }, [tracks]);

  const currentSortLabel = SORT_OPTIONS.find((o) => o.value === sortMode)?.label ?? 'Sort';

  return (
    <View style={[styles.screen, { paddingTop: insets.top, backgroundColor: C.bg0 }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Library</Text>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TouchableOpacity
            style={styles.sortBtn}
            onPress={() => setShowSortMenu(true)}
            hitSlop={8}
          >
            <Text style={styles.sortBtnText}>⇅ {currentSortLabel}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.sortBtn}
            onPress={() => navigation.navigate('Settings')}
            hitSlop={8}
          >
            <Text style={styles.sortBtnText}>⚙</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Segment tabs */}
      <View style={styles.segmentContainer}>
        {(['songs', 'albums', 'artists', 'playlists'] as TabType[]).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.segment, activeTab === tab && styles.segmentActive]}
            onPress={() => setActiveTab(tab)}
            activeOpacity={0.8}
          >
            <Text style={[styles.segmentText, activeTab === tab && styles.segmentTextActive]}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {libraryLoading ? (
        <LoadingView />
      ) : tracks.length === 0 ? (
        <EmptyLibraryView />
      ) : activeTab === 'songs' ? (
        <SongsTab
          tracks={sortedTracks}
          recentTracks={recentTracks}
          refreshing={refreshing}
          onRefresh={onRefresh}
          onTrackPress={handleTrackPress}
          insets={insets}
        />
      ) : activeTab === 'albums' ? (
        <AlbumsTab
          albums={albums}
          onAlbumPress={(albumTracks) => handleTrackPress(albumTracks[0], albumTracks)}
          insets={insets}
          refreshing={refreshing}
          onRefresh={onRefresh}
        />
      ) : activeTab === 'playlists' ? (
        <PlaylistsTab
          playlists={playlists}
          onPlaylistPress={(pl) => {
            navigation.navigate('PlaylistDetail', { playlistId: pl.id });
          }}
          onCreatePlaylist={() => {
            setTextModal({
              title: 'New Playlist',
              defaultValue: '',
              onConfirm: (name) => { if (name?.trim()) createPlaylist(name.trim()); },
            });
          }}
          onDeletePlaylist={deletePlaylist}
          onRenamePlaylist={(id: string) => {
            const current = playlists.find((p) => p.id === id)?.name ?? '';
            setTextModal({
              title: 'Rename Playlist',
              defaultValue: current,
              onConfirm: (name) => { if (name?.trim()) renamePlaylist(id, name.trim()); },
            });
          }}
          getPlaylistTracks={getPlaylistTracks}
          insets={insets}
        />
      ) : (
        <ArtistsTab
          artists={artists}
          onArtistPress={(artistTracks) => handleTrackPress(artistTracks[0], artistTracks)}
          insets={insets}
          refreshing={refreshing}
          onRefresh={onRefresh}
        />
      )}

      {/* Sort menu modal */}
      <SortMenu
        visible={showSortMenu}
        current={sortMode}
        onClose={() => setShowSortMenu(false)}
        onSelect={(m) => { setSortMode(m); setShowSortMenu(false); }}
      />

      {/* Text input modal (Android-safe Alert.prompt replacement) */}
      <TextInputModal
        visible={!!textModal}
        title={textModal?.title ?? ''}
        defaultValue={textModal?.defaultValue ?? ''}
        confirmText="Save"
        onConfirm={(v) => { textModal?.onConfirm(v); setTextModal(null); }}
        onCancel={() => setTextModal(null)}
      />
    </View>
  );
}

// ─── Songs tab ────────────────────────────────────────────────────────────────
function SongsTab({ tracks, recentTracks, refreshing, onRefresh, onTrackPress, insets }: any) {
  const navigation = useNavigation<any>();

  return (
    <FlatList
      data={tracks}
      keyExtractor={(item) => item.id}
      contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 150 }]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />
      }
      ListHeaderComponent={
        recentTracks.length > 0 ? (
          <RecentlyPlayedRow tracks={recentTracks} onTrackPress={onTrackPress} />
        ) : null
      }
      renderItem={({ item, index }) => (
        <TrackRow
          track={item}
          index={index}
          onPress={onTrackPress}
          onQueueNav={() => navigation.navigate('Queue')}
        />
      )}
      showsVerticalScrollIndicator={false}
      initialNumToRender={20}
      maxToRenderPerBatch={30}
      windowSize={12}
    />
  );
}

// ─── Albums tab ────────────────────────────────────────────────────────────────
function AlbumsTab({ albums, onAlbumPress, insets, refreshing, onRefresh }: any) {
  return (
    <FlatList
      data={albums}
      numColumns={2}
      keyExtractor={(item, i) => item.album + i}
      contentContainerStyle={[
        styles.albumGrid,
        { paddingBottom: insets.bottom + 150 },
      ]}
      columnWrapperStyle={styles.albumGridRow}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />
      }
      renderItem={({ item }) => (
        <TouchableOpacity
          style={styles.albumGridCard}
          onPress={() => onAlbumPress(item.tracks)}
          activeOpacity={0.8}
        >
          {item.artwork ? (
            <Image source={{ uri: item.artwork }} style={styles.albumGridArt} resizeMode="cover" />
          ) : (
            <LinearGradient
              colors={[colors.accent + 'aa', colors.purple + 'aa']}
              style={styles.albumGridArt}
            />
          )}
          <Text style={styles.albumGridName} numberOfLines={2}>{item.album}</Text>
          <Text style={styles.albumGridArtist} numberOfLines={1}>{item.artist}</Text>
          <Text style={styles.albumGridCount}>{item.tracks.length} songs</Text>
        </TouchableOpacity>
      )}
      showsVerticalScrollIndicator={false}
    />
  );
}

// ─── Artists tab ───────────────────────────────────────────────────────────────
function ArtistsTab({ artists, onArtistPress, insets, refreshing, onRefresh }: any) {
  return (
    <FlatList
      data={artists}
      keyExtractor={(item, i) => item.artist + i}
      contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 150 }]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />
      }
      renderItem={({ item }) => (
        <TouchableOpacity
          style={styles.artistRow}
          onPress={() => onArtistPress(item.tracks)}
          activeOpacity={0.8}
        >
          {item.artwork ? (
            <Image source={{ uri: item.artwork }} style={styles.artistAvatar} />
          ) : (
            <View style={styles.artistAvatarPlaceholder}>
              <Text style={styles.artistInitial}>
                {item.artist.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <View style={styles.artistInfo}>
            <Text style={styles.artistName} numberOfLines={1}>{item.artist}</Text>
            <Text style={styles.artistMeta}>{item.trackCount} songs</Text>
          </View>
        </TouchableOpacity>
      )}
      showsVerticalScrollIndicator={false}
    />
  );
}

// ─── Recently Played row ───────────────────────────────────────────────────────
function RecentlyPlayedRow({ tracks, onTrackPress }: { tracks: Track[]; onTrackPress: (t: Track) => void }) {
  return (
    <View style={styles.recentSection}>
      <Text style={styles.sectionTitle}>Recently Played</Text>
      <FlatList
        data={tracks}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => 'r' + item.id}
        contentContainerStyle={{ paddingLeft: 20, paddingRight: 8, gap: 14 }}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.recentCard} onPress={() => onTrackPress(item)} activeOpacity={0.8}>
            {item.artwork ? (
              <Image source={{ uri: item.artwork }} style={styles.recentArt} resizeMode="cover" />
            ) : (
              <LinearGradient colors={[colors.accent + 'cc', colors.purple + 'cc']} style={styles.recentArt} />
            )}
            <Text style={styles.recentTitle} numberOfLines={1}>{item.title}</Text>
            <Text style={styles.recentArtist} numberOfLines={1}>{item.artist}</Text>
          </TouchableOpacity>
        )}
      />
      <Text style={[styles.sectionTitle, { paddingTop: 20 }]}>All Songs</Text>
    </View>
  );
}

// ─── Track row ─────────────────────────────────────────────────────────────────
function TrackRow({ track, index, onPress, onQueueNav }: {
  track: Track; index: number;
  onPress: (t: Track) => void;
  onQueueNav?: () => void;
}) {
  const { currentTrack, toggleLike, isLiked } = useStore();
  const isActive = currentTrack?.id === track.id;
  const [menuOpen, setMenuOpen] = useState(false);
  const [addPLModal, setAddPLModal] = useState<{ onConfirm: (v: string) => void } | null>(null);

  return (
    <>
      <TouchableOpacity
        style={[styles.trackRow, isActive && styles.trackRowActive]}
        onPress={() => onPress(track)}
        activeOpacity={0.7}
      >
        <View style={styles.trackThumb}>
          {track.artwork ? (
            <Image source={{ uri: track.artwork }} style={styles.thumbImage} resizeMode="cover" />
          ) : (
            <LinearGradient colors={[colors.accent + '80', colors.purple + '80']} style={styles.thumbImage}>
              <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 18 }}>♪</Text>
            </LinearGradient>
          )}
          {isActive && (
            <View style={styles.activeOverlay}>
              <Text style={{ color: colors.accent, fontSize: 12 }}>▶</Text>
            </View>
          )}
        </View>
        <View style={styles.trackMeta}>
          <Text
            style={[styles.trackTitle, isActive && { color: colors.accent }]}
            numberOfLines={1}
          >
            {track.title}
          </Text>
          <Text style={styles.trackArtist} numberOfLines={1}>
            {track.artist}
            {track.album !== 'Unknown Album' ? ` • ${track.album}` : ''}
          </Text>
        </View>
        <Text style={styles.trackDuration}>{formatTime(track.duration)}</Text>
        <TouchableOpacity
          onPress={() => setMenuOpen(true)}
          hitSlop={12}
          style={styles.ellipsisBtn}
        >
          <Text style={styles.ellipsisIcon}>···</Text>
        </TouchableOpacity>
      </TouchableOpacity>

      {/* Mini context menu */}
      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
        <Pressable style={styles.miniMenuOverlay} onPress={() => setMenuOpen(false)}>
          <View style={styles.miniMenuSheet}>
            <View style={styles.menuTrackHeader}>
              {track.artwork
                ? <Image source={{ uri: track.artwork }} style={styles.menuSmallArt} />
                : <LinearGradient colors={[colors.accent, colors.purple]} style={styles.menuSmallArt} />
              }
              <View style={{ flex: 1 }}>
                <Text style={styles.menuSmallTitle} numberOfLines={1}>{track.title}</Text>
                <Text style={styles.menuSmallArtist} numberOfLines={1}>{track.artist}</Text>
              </View>
            </View>
            <View style={styles.menuDivider} />
            {[
              {
                label: isLiked(track.id) ? '♥ Unlike' : '♡ Like',
                onPress: () => { toggleLike(track.id); setMenuOpen(false); },
              },
              {
                label: '↓ Add to Queue',
                onPress: async () => {
                  const { addToQueue } = require('../services/PlayerService');
                  await addToQueue(track, false);
                  setMenuOpen(false);
                },
              },
              {
                label: '↑ Play Next',
                onPress: async () => {
                  const { addToQueue } = require('../services/PlayerService');
                  await addToQueue(track, true);
                  setMenuOpen(false);
                },
              },
              {
                label: '+ Add to Playlist',
                onPress: () => {
                  const { Alert } = require('react-native');
                  const s = require('../store/useStore').useStore.getState();
                  const pls = s.playlists as Playlist[];
                  const addFn = s.addTrackToPlaylist as (pid: string, tid: string) => void;
                  const createFn = s.createPlaylist as (name: string) => string;
                  const promptNew = () => {
                    setAddPLModal({
                      onConfirm: (name: string) => {
                        if (name?.trim()) { const id = createFn(name.trim()); addFn(id, track.id); }
                      },
                    });
                  };
                  if (pls.length === 0) {
                    promptNew();
                  } else {
                    Alert.alert('Add to Playlist', 'Choose a playlist', [
                      ...pls.map((p) => ({ text: p.name, onPress: () => addFn(p.id, track.id) })),
                      { text: '+ New Playlist', onPress: promptNew },
                      { text: 'Cancel', style: 'cancel' as const },
                    ]);
                  }
                  setMenuOpen(false);
                },
              },
            ].map((opt, i) => (
              <TouchableOpacity key={i} style={styles.miniMenuItem} onPress={opt.onPress}>
                <Text style={styles.miniMenuText}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Pressable>
      </Modal>

      {/* New-playlist prompt modal (Android-safe) */}
      <TextInputModal
        visible={!!addPLModal}
        title="New Playlist"
        placeholder="Playlist name"
        defaultValue=""
        confirmText="Create"
        onConfirm={(v) => { addPLModal?.onConfirm(v); setAddPLModal(null); }}
        onCancel={() => setAddPLModal(null)}
      />
    </>
  );
}

// ─── Playlists tab ─────────────────────────────────────────────────────────────
function PlaylistsTab({ playlists, onPlaylistPress, onCreatePlaylist, onDeletePlaylist, onRenamePlaylist, getPlaylistTracks, insets }: {
  playlists: Playlist[];
  onPlaylistPress: (pl: Playlist) => void;
  onCreatePlaylist: () => void;
  onDeletePlaylist: (id: string) => void;
  onRenamePlaylist: (id: string) => void;
  getPlaylistTracks: (id: string) => Track[];
  insets: any;
}) {
  return (
    <FlatList
      data={playlists}
      keyExtractor={(item) => item.id}
      contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 150 }]}
      ListHeaderComponent={
        <TouchableOpacity style={styles.createPlaylistBtn} onPress={onCreatePlaylist} activeOpacity={0.8}>
          <Text style={styles.createPlaylistIcon}>+</Text>
          <Text style={styles.createPlaylistText}>New Playlist</Text>
        </TouchableOpacity>
      }
      ListEmptyComponent={
        <View style={{ alignItems: 'center', paddingTop: 40 }}>
          <Text style={{ fontSize: 36 }}>🎵</Text>
          <Text style={[styles.emptyTitle, { marginTop: 12 }]}>No Playlists</Text>
          <Text style={styles.emptyBody}>Tap + New Playlist to get started</Text>
        </View>
      }
      renderItem={({ item }) => {
        const tracks = getPlaylistTracks(item.id);
        const artwork = tracks.find((t) => t.artwork)?.artwork;
        return (
          <TouchableOpacity style={styles.playlistRow} onPress={() => onPlaylistPress(item)} onLongPress={() => {
            const { Alert } = require('react-native');
            Alert.alert(item.name, undefined, [
              { text: 'Rename', onPress: () => onRenamePlaylist(item.id) },
              { text: 'Delete', style: 'destructive', onPress: () => onDeletePlaylist(item.id) },
              { text: 'Cancel', style: 'cancel' },
            ]);
          }} activeOpacity={0.8}>
            {artwork
              ? <Image source={{ uri: artwork }} style={styles.playlistArt} />
              : <LinearGradient colors={[colors.accent + '80', colors.purple + '80']} style={styles.playlistArt}><Text style={{ color: '#fff', fontSize: 22 }}>♪</Text></LinearGradient>
            }
            <View style={styles.playlistMeta}>
              <Text style={styles.playlistName} numberOfLines={1}>{item.name}</Text>
              <Text style={styles.playlistCount}>{tracks.length} song{tracks.length !== 1 ? 's' : ''}</Text>
            </View>
            <Text style={styles.ellipsisIcon}>›</Text>
          </TouchableOpacity>
        );
      }}
      showsVerticalScrollIndicator={false}
    />
  );
}

// ─── Sort menu ─────────────────────────────────────────────────────────────────
function SortMenu({ visible, current, onClose, onSelect }: any) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.menuOverlay} onPress={onClose}>
        <View style={styles.sortSheet}>
          <View style={styles.menuHandle} />
          <Text style={styles.sortTitle}>Sort By</Text>
          {SORT_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.value}
              style={[styles.sortItem, current === opt.value && styles.sortItemActive]}
              onPress={() => onSelect(opt.value)}
            >
              <Text style={[styles.sortItemText, current === opt.value && { color: colors.accent }]}>
                {opt.label}
              </Text>
              {current === opt.value && <Text style={{ color: colors.accent }}>✓</Text>}
            </TouchableOpacity>
          ))}
        </View>
      </Pressable>
    </Modal>
  );
}

function LoadingView() {
  return (
    <View style={styles.centered}>
      <ActivityIndicator color={colors.accent} size="large" />
      <Text style={styles.loadingText}>Scanning your library...</Text>
    </View>
  );
}

function EmptyLibraryView() {
  return (
    <View style={styles.centered}>
      <Text style={{ fontSize: 48 }}>🎵</Text>
      <Text style={styles.emptyTitle}>No Music Found</Text>
      <Text style={styles.emptyBody}>
        Grant media access and add audio files to your device to see your library here.
      </Text>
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
  screen: { flex: 1, backgroundColor: colors.bg0 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingBottom: 10,
  },
  headerTitle: { ...typography.largeTitle, color: colors.text },
  sortBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.bg3,
  },
  sortBtnText: {
    ...typography.footnote,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  segmentContainer: {
    flexDirection: 'row',
    marginHorizontal: spacing.xl,
    marginBottom: 16,
    backgroundColor: colors.bg3,
    borderRadius: radius.full,
    padding: 3,
  },
  segment: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: radius.full,
    alignItems: 'center',
  },
  segmentActive: { backgroundColor: colors.bg5 },
  segmentText: { ...typography.footnote, color: colors.textSecondary, fontWeight: '600' },
  segmentTextActive: { color: colors.text },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 40 },
  loadingText: { ...typography.subhead, color: colors.textSecondary, marginTop: 12 },
  listContent: { paddingHorizontal: spacing.xl },
  // Recently played
  recentSection: { marginBottom: 8, marginLeft: -spacing.xl },
  sectionTitle: { ...typography.title2, color: colors.text, paddingHorizontal: spacing.xl, marginBottom: 14 },
  recentCard: { width: 136 },
  recentArt: { width: 136, height: 136, borderRadius: radius.md, marginBottom: 8 },
  recentTitle: { ...typography.footnote, fontWeight: '700', color: colors.text },
  recentArtist: { ...typography.caption1, color: colors.textSecondary, marginTop: 2 },
  // Track row
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
  },
  trackRowActive: {
    backgroundColor: colors.accentSoft,
    borderRadius: radius.sm,
    paddingHorizontal: 4,
  },
  trackThumb: {
    width: 50,
    height: 50,
    borderRadius: radius.sm,
    overflow: 'hidden',
    flexShrink: 0,
    position: 'relative',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackMeta: { flex: 1, minWidth: 0 },
  trackTitle: { ...typography.subhead, fontWeight: '600', color: colors.text },
  trackArtist: { ...typography.caption1, color: colors.textSecondary, marginTop: 2 },
  trackDuration: { ...typography.caption2, color: colors.textTertiary, width: 36, textAlign: 'right' },
  ellipsisBtn: { padding: 4 },
  ellipsisIcon: { color: colors.textTertiary, fontSize: 18, letterSpacing: -1 },
  // Albums grid
  albumGrid: { paddingHorizontal: 12 },
  albumGridRow: { gap: 12, marginBottom: 12 },
  albumGridCard: { flex: 1 },
  albumGridArt: { width: '100%', aspectRatio: 1, borderRadius: radius.md, marginBottom: 8 },
  albumGridName: { ...typography.subhead, fontWeight: '700', color: colors.text },
  albumGridArtist: { ...typography.caption1, color: colors.textSecondary, marginTop: 2 },
  albumGridCount: { ...typography.caption2, color: colors.textTertiary, marginTop: 1 },
  // Artists list
  artistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
    paddingHorizontal: spacing.xl,
  },
  artistAvatar: { width: 52, height: 52, borderRadius: 26 },
  artistAvatarPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.bg4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  artistInitial: { ...typography.title3, color: colors.text, fontWeight: '700' },
  artistInfo: { flex: 1 },
  artistName: { ...typography.subhead, fontWeight: '600', color: colors.text },
  artistMeta: { ...typography.caption1, color: colors.textSecondary, marginTop: 2 },
  // Menu modals
  menuOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  menuHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.bg5, alignSelf: 'center', marginTop: 12, marginBottom: 12 },
  menuDivider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.separator, marginVertical: 4 },
  // Sort menu
  sortSheet: { backgroundColor: colors.bg2, borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl, paddingBottom: 40 },
  sortTitle: { ...typography.headline, color: colors.text, textAlign: 'center', paddingHorizontal: 20, paddingVertical: 12 },
  sortItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, paddingHorizontal: 24 },
  sortItemActive: { backgroundColor: colors.accentSoft },
  sortItemText: { ...typography.body, color: colors.text },
  // Mini context menu
  miniMenuOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  miniMenuSheet: { backgroundColor: colors.bg2, borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl, paddingBottom: 36 },
  menuTrackHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 14 },
  menuSmallArt: { width: 44, height: 44, borderRadius: radius.sm },
  menuSmallTitle: { ...typography.subhead, fontWeight: '700', color: colors.text },
  menuSmallArtist: { ...typography.caption1, color: colors.textSecondary, marginTop: 2 },
  miniMenuItem: { paddingVertical: 15, paddingHorizontal: 24 },
  miniMenuText: { ...typography.body, color: colors.text, fontWeight: '500' },
  // Empty
  emptyTitle: { ...typography.title3, color: colors.text, marginTop: 16 },
  emptyBody: { ...typography.subhead, color: colors.textTertiary, textAlign: 'center', lineHeight: 22 },
  // Playlists
  createPlaylistBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 14, marginBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.separator,
  },
  createPlaylistIcon: { width: 50, height: 50, borderRadius: radius.sm, backgroundColor: colors.bg3, textAlign: 'center', lineHeight: 50, fontSize: 24, color: colors.accent, overflow: 'hidden' },
  createPlaylistText: { ...typography.subhead, color: colors.accent, fontWeight: '600' },
  playlistRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.separator,
  },
  playlistArt: { width: 52, height: 52, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  playlistMeta: { flex: 1 },
  playlistName: { ...typography.subhead, fontWeight: '600', color: colors.text },
  playlistCount: { ...typography.caption1, color: colors.textSecondary, marginTop: 2 },
});
