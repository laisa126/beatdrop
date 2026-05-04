import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useStore, Track } from '../store/useStore';
import { playTrack } from '../services/PlayerService';
import { useAppColors, typography, radius, spacing } from '../theme/theme';

// ─── Search Screen ─────────────────────────────────────────────────────────────
const GENRE_CATEGORIES = [
  { label: 'Hip-Hop', emoji: '🎤', keywords: ['hip hop', 'rap', 'trap', 'hiphop'] },
  { label: 'Electronic', emoji: '🎛️', keywords: ['edm', 'house', 'techno', 'electronic', 'dance', 'trance'] },
  { label: 'R&B / Soul', emoji: '🎸', keywords: ['rnb', 'r&b', 'soul', 'funk', 'motown'] },
  { label: 'Pop', emoji: '🎵', keywords: ['pop'] },
  { label: 'Rock', emoji: '🤘', keywords: ['rock', 'metal', 'punk', 'indie', 'alternative'] },
  { label: 'Jazz', emoji: '🎷', keywords: ['jazz', 'blues', 'swing'] },
  { label: 'Classical', emoji: '🎻', keywords: ['classical', 'orchestra', 'symphony', 'opera'] },
  { label: 'Afrobeats', emoji: '🥁', keywords: ['afro', 'afrobeat', 'afrobeats', 'amapiano', 'afropop'] },
  { label: 'Reggae', emoji: '🏝️', keywords: ['reggae', 'dancehall', 'ska'] },
  { label: 'Podcast', emoji: '🎙️', keywords: ['podcast', 'audio', 'talk'] },
  { label: 'Liked', emoji: '❤️', keywords: ['__liked__'] },
  { label: 'Recently Added', emoji: '🆕', keywords: ['__recent__'] },
];

export function SearchScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const C = useAppColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  const { tracks, likedTrackIds, setCurrentTrack, setQueue } = useStore();

  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  // Derive results based on text query OR category filter
  const results = useMemo((): Track[] => {
    if (!query.trim() && !activeCategory) return [];

    let pool = tracks;

    // Category filter
    if (activeCategory) {
      const cat = GENRE_CATEGORIES.find((c) => c.label === activeCategory);
      if (cat) {
        if (cat.keywords.includes('__liked__')) {
          pool = tracks.filter((t) => likedTrackIds.includes(t.id));
        } else if (cat.keywords.includes('__recent__')) {
          pool = [...tracks].sort((a, b) => (b.dateAdded ?? 0) - (a.dateAdded ?? 0)).slice(0, 30);
        } else {
          pool = tracks.filter((t) => {
            const hay = `${t.title} ${t.artist} ${t.album}`.toLowerCase();
            return cat.keywords.some((kw) => hay.includes(kw));
          });
        }
      }
    }

    // Text search on top of pool
    if (query.trim()) {
      const q = query.toLowerCase();
      pool = pool.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.album.toLowerCase().includes(q),
      );
    }

    return pool;
  }, [query, activeCategory, tracks, likedTrackIds]);

  const handlePlay = useCallback(async (track: Track) => {
    const source = results.length > 0 ? results : tracks;
    setCurrentTrack(track);
    setQueue(source);
    await playTrack(track, source);
    navigation.navigate('NowPlaying');
  }, [results, tracks, navigation]);

  const handleCategoryPress = useCallback((label: string) => {
    setActiveCategory((prev) => (prev === label ? null : label));
    setQuery('');
  }, []);

  return (
    <View style={[styles.screen, { paddingTop: insets.top, backgroundColor: C.bg0 }]}>
      {/* Header */}
      <View style={[styles.header, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
        <Text style={[styles.headerTitle, { color: C.text }]}>Search</Text>
        <TouchableOpacity
          style={styles.ytBtn}
          onPress={() => navigation.navigate('OnlineSearch')}
          activeOpacity={0.8}
        >
          <Text style={styles.ytBtnText}>▶ YouTube</Text>
        </TouchableOpacity>
      </View>

      {/* Search bar */}
      <View style={styles.searchBar}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Songs, artists, albums…"
          placeholderTextColor={C.textTertiary}
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
        />
        {(query.length > 0 || activeCategory) && (
          <TouchableOpacity
            onPress={() => { setQuery(''); setActiveCategory(null); }}
            hitSlop={12}
          >
            <Text style={styles.clearIcon}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Genre categories */}
      {!query.trim() && (
        <View style={styles.categoriesSection}>
          <Text style={styles.catSectionTitle}>Browse by Genre</Text>
          <FlatList
            data={GENRE_CATEGORIES}
            numColumns={2}
            keyExtractor={(item) => item.label}
            contentContainerStyle={styles.catGrid}
            columnWrapperStyle={styles.catRow}
            scrollEnabled={false}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.catCard,
                  activeCategory === item.label && styles.catCardActive,
                ]}
                onPress={() => handleCategoryPress(item.label)}
                activeOpacity={0.8}
              >
                <Text style={styles.catEmoji}>{item.emoji}</Text>
                <Text style={[
                  styles.catLabel,
                  activeCategory === item.label && { color: C.accent },
                ]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            )}
          />
        </View>
      )}

      {/* Results */}
      {(query.trim() || activeCategory) && (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.resultsList,
            { paddingBottom: insets.bottom + 150 },
          ]}
          ListEmptyComponent={
            <View style={styles.noResults}>
              <Text style={styles.noResultsText}>No results found</Text>
            </View>
          }
          ListHeaderComponent={
            results.length > 0 ? (
              <Text style={styles.resultsCount}>{results.length} result{results.length !== 1 ? 's' : ''}</Text>
            ) : null
          }
          renderItem={({ item }) => (
            <SearchResultRow track={item} onPress={handlePlay} />
          )}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Empty state */}
      {!query.trim() && !activeCategory && (
        <View style={styles.emptySearch}>
          <Text style={styles.emptySearchText}>
            Search your music library or browse by genre above
          </Text>
        </View>
      )}
    </View>
  );
}

function SearchResultRow({ track, onPress }: { track: Track; onPress: (t: Track) => void }) {
  const C = useAppColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  return (
    <TouchableOpacity style={styles.resultRow} onPress={() => onPress(track)} activeOpacity={0.7}>
      {track.artwork ? (
        <Image source={{ uri: track.artwork }} style={styles.resultArt} resizeMode="cover" />
      ) : (
        <LinearGradient colors={[C.accent + '80', C.purple + '80']} style={styles.resultArt}>
          <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 16 }}>♪</Text>
        </LinearGradient>
      )}
      <View style={styles.resultMeta}>
        <Text style={styles.resultTitle} numberOfLines={1}>{track.title}</Text>
        <Text style={styles.resultArtist} numberOfLines={1}>{track.artist}</Text>
      </View>
      <TouchableOpacity hitSlop={12} style={styles.playBtn} onPress={() => onPress(track)}>
        <Text style={{ color: C.accent, fontSize: 20 }}>▶</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

// ─── Radio Screen ──────────────────────────────────────────────────────────────
import TrackPlayer, { State, usePlaybackState } from 'react-native-track-player';

const STATIONS = [
  {
    id: 'r1', name: 'Drone Zone', genre: 'Ambient / Space', emoji: '🌙', color: '#4a90d9',
    url: 'https://ice1.somafm.com/dronezone-256-mp3',
    description: 'Served best chilled, safe with headphones',
  },
  {
    id: 'r2', name: 'Groove Salad', genre: 'Downtempo / Electronic', emoji: '🥗', color: '#7b52ab',
    url: 'https://ice1.somafm.com/groovesalad-256-mp3',
    description: 'A nicely chilled plate of ambient/downtempo',
  },
  {
    id: 'r3', name: 'Lush', genre: 'Lush Atmospheric Electronica', emoji: '🌊', color: '#26a69a',
    url: 'https://ice1.somafm.com/lush-128-mp3',
    description: 'Sensuous and gorgeous chillout',
  },
  {
    id: 'r4', name: 'Underground 80s', genre: '80s / Post-Punk / New Wave', emoji: '📼', color: '#e84393',
    url: 'https://ice1.somafm.com/u80s-256-mp3',
    description: 'Early 80s UK Punk, Goth and New Wave',
  },
  {
    id: 'r5', name: 'Cliqhop', genre: 'IDM / Glitchop', emoji: '⚡', color: '#ff9800',
    url: 'https://ice1.somafm.com/cliqhop-256-mp3',
    description: 'IDM-Clicks and Cuts meets Head-Nod beats',
  },
  {
    id: 'r6', name: 'Metal Detector', genre: 'Metal / Hard Rock', emoji: '🤘', color: '#ef5350',
    url: 'https://ice1.somafm.com/metal-128-mp3',
    description: 'From the Classics to the Underground',
  },
  {
    id: 'r7', name: 'Jazz and Blues', genre: 'Jazz / Blues', emoji: '🎷', color: '#26c6da',
    url: 'https://ice1.somafm.com/jazzandblues-128-mp3',
    description: 'Eclectic Jazz and Blues',
  },
  {
    id: 'r8', name: 'Indie Pop Rocks', genre: 'Indie / Pop / Rock', emoji: '🎸', color: '#66bb6a',
    url: 'https://ice1.somafm.com/indiepop-128-mp3',
    description: 'New and classic Indie Pop and Rock',
  },
];

export function RadioScreen() {
  const insets = useSafeAreaInsets();
  const C = useAppColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  const [currentStation, setCurrentStation] = useState<string | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const playbackState = usePlaybackState();
  const isPlaying = playbackState.state === State.Playing;

  const handleStation = async (station: typeof STATIONS[0]) => {
    // Tap the active station to toggle pause/play
    if (currentStation === station.id) {
      if (isPlaying) {
        await TrackPlayer.pause();
      } else {
        await TrackPlayer.play();
      }
      return;
    }

    setLoading(station.id);
    try {
      await TrackPlayer.reset();
      await TrackPlayer.add({
        id: station.id,
        url: station.url,
        title: station.name,
        artist: 'SomaFM',
        album: station.genre,
        isLiveStream: true,
      } as any);
      await TrackPlayer.play();
      setCurrentStation(station.id);
    } catch (e) {
      console.warn('Radio play error', e);
    } finally {
      setLoading(null);
    }
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top, backgroundColor: C.bg0 }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: C.text }]}>Radio</Text>
      </View>

      <Text style={styles.radioSubtitle}>Live · SomaFM</Text>

      <FlatList
        data={STATIONS}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.stationList, { paddingBottom: insets.bottom + 150 }]}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const active = currentStation === item.id;
          const spinning = loading === item.id;
          return (
            <TouchableOpacity
              style={[styles.stationCard, active && styles.stationCardActive]}
              onPress={() => handleStation(item)}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={[item.color + 'dd', item.color + '44']}
                style={styles.stationGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              />
              <Text style={styles.stationEmoji}>{item.emoji}</Text>
              <View style={styles.stationInfo}>
                <Text style={styles.stationName}>{item.name}</Text>
                <Text style={styles.stationGenre}>{item.genre}</Text>
                <Text style={styles.stationDesc} numberOfLines={1}>{item.description}</Text>
              </View>
              <View style={[styles.stationPlayBtn, active && { backgroundColor: item.color + '55' }]}>
                {spinning ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={{ color: '#fff', fontSize: 18 }}>
                    {active && isPlaying ? '⏸' : '▶'}
                  </Text>
                )}
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────
type AppColors = ReturnType<typeof useAppColors>;

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: C.bg0 },
    header: { paddingHorizontal: spacing.xl, paddingBottom: 10 },
    headerTitle: { ...typography.largeTitle, color: C.text },
    // YouTube button
    ytBtn: {
      paddingHorizontal: 12, paddingVertical: 6,
      borderRadius: radius.full,
      backgroundColor: '#FF0000' + '22',
      borderWidth: 1, borderColor: '#FF0000' + '55',
    },
    ytBtnText: { ...typography.footnote, color: '#FF453A', fontWeight: '700' },
    // Search
    searchBar: {
      flexDirection: 'row',
      alignItems: 'center',
      marginHorizontal: spacing.xl,
      marginBottom: 20,
      backgroundColor: C.bg3,
      borderRadius: radius.full,
      paddingHorizontal: 14,
      paddingVertical: 10,
      gap: 10,
    },
    searchIcon: { fontSize: 16 },
    searchInput: { flex: 1, ...typography.body, color: C.text, padding: 0, margin: 0 },
    clearIcon: { color: C.textSecondary, fontSize: 14 },
    categoriesSection: { paddingHorizontal: spacing.xl },
    catSectionTitle: { ...typography.title3, color: C.text, marginBottom: 14 },
    catGrid: { gap: 10 },
    catRow: { gap: 10, marginBottom: 10 },
    catCard: {
      flex: 1, backgroundColor: C.bg3, borderRadius: radius.lg,
      padding: 16, flexDirection: 'row', alignItems: 'center',
      gap: 10, borderWidth: 1, borderColor: 'transparent',
    },
    catCardActive: { borderColor: C.accentBorder, backgroundColor: C.accentSoft },
    catEmoji: { fontSize: 22 },
    catLabel: { ...typography.subhead, color: C.text, fontWeight: '600', flex: 1 },
    // Results
    resultsList: { paddingHorizontal: spacing.xl },
    resultsCount: {
      ...typography.footnote, color: C.textTertiary, marginBottom: 10,
      fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.6,
    },
    resultRow: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: C.separator,
    },
    resultArt: { width: 48, height: 48, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
    resultMeta: { flex: 1 },
    resultTitle: { ...typography.subhead, fontWeight: '600', color: C.text },
    resultArtist: { ...typography.caption1, color: C.textSecondary, marginTop: 2 },
    playBtn: { padding: 8 },
    noResults: { paddingTop: 40, alignItems: 'center' },
    noResultsText: { ...typography.subhead, color: C.textTertiary },
    emptySearch: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40, paddingBottom: 80 },
    emptySearchText: { ...typography.subhead, color: C.textTertiary, textAlign: 'center', lineHeight: 22 },
    // Radio
    radioSubtitle: {
      ...typography.footnote, color: C.textTertiary, paddingHorizontal: spacing.xl,
      marginBottom: 18, textTransform: 'uppercase', letterSpacing: 0.8, fontWeight: '600',
    },
    stationList: { paddingHorizontal: spacing.xl, gap: 12 },
    stationCard: {
      flexDirection: 'row', alignItems: 'center', borderRadius: radius.xl,
      overflow: 'hidden', padding: 18, gap: 14, marginBottom: 4,
      borderWidth: 1, borderColor: C.border,
    },
    stationCardActive: { borderColor: C.accent },
    stationGradient: { ...StyleSheet.absoluteFillObject, opacity: 0.25 },
    stationEmoji: { fontSize: 28 },
    stationInfo: { flex: 1 },
    stationName: { ...typography.headline, color: C.text },
    stationGenre: { ...typography.footnote, color: C.textSecondary, marginTop: 3 },
    stationDesc: { ...typography.caption2, color: 'rgba(255,255,255,0.5)', marginTop: 2 },
    stationPlayBtn: {
      width: 40, height: 40, borderRadius: 20,
      backgroundColor: 'rgba(255,255,255,0.15)',
      alignItems: 'center', justifyContent: 'center',
    },
  });
}

