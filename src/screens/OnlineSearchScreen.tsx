import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  Modal,
  Pressable,
  Alert,
  Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useStore, Track } from '../store/useStore';
import {
  searchYoutube, youtubeResultToTrack, downloadYoutubeTrack,
  deleteDownload, YoutubeSearchResult, DownloadProgress,
} from '../services/YoutubeService';
import { fetchLyrics } from '../services/LyricsService';
import { playTrack, addToQueue } from '../services/PlayerService';
import { useAppColors, typography, radius, spacing } from '../theme/theme';

type TabType = 'search' | 'downloads';

// Active downloads keyed by videoId
const activeDownloads: Record<string, { progress: number; track?: Track }> = {};

export default function OnlineSearchScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const C = useAppColors();
  const styles = React.useMemo(() => makeStyles(C), [C]);
  const { tracks, setTracks, setCurrentTrack, setQueue } = useStore();

  const [tab, setTab] = useState<TabType>('search');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<YoutubeSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<YoutubeSearchResult | null>(null);
  const [streamLoading, setStreamLoading] = useState(false);
  const [downloads, setDownloads] = useState<Track[]>([]);
  const [downloadProgress, setDownloadProgress] = useState<Record<string, number>>({});
  const inputRef = useRef<TextInput>(null);

  // ─── Search ───────────────────────────────────────────────────────────────
  const handleSearch = useCallback(async () => {
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await searchYoutube(query.trim(), 20, 'music');
      setResults(res);
      if (!res.length) setError('No results found');
    } catch (e: any) {
      setError(e.message ?? 'Search failed');
    } finally {
      setLoading(false);
    }
  }, [query]);

  // ─── Play a YouTube result (stream) ───────────────────────────────────────
  const handlePlay = useCallback(async (result: YoutubeSearchResult) => {
    setSelected(result);
    setStreamLoading(true);
    try {
      const track = await youtubeResultToTrack(result);
      setCurrentTrack(track);
      await playTrack(track, [track]);
      navigation.navigate('NowPlaying');
    } catch (e: any) {
      Alert.alert('Playback Error', e.message ?? 'Could not stream this track.');
    } finally {
      setStreamLoading(false);
      setSelected(null);
    }
  }, [navigation]);

  // ─── Download a track ────────────────────────────────────────────────────
  const handleDownload = useCallback(async (result: YoutubeSearchResult) => {
    if (downloadProgress[result.videoId] !== undefined) return; // already downloading
    setDownloadProgress(prev => ({ ...prev, [result.videoId]: 0 }));
    try {
      const track = await downloadYoutubeTrack(result, (p: DownloadProgress) => {
        setDownloadProgress(prev => ({ ...prev, [result.videoId]: p.percent }));
      });
      // Add to local library
      const { tracks: currentTracks, setTracks } = useStore.getState();
      const updated = [track, ...currentTracks];
      setTracks(updated);
      setDownloads(prev => [track, ...prev]);
      setDownloadProgress(prev => {
        const next = { ...prev };
        delete next[result.videoId];
        return next;
      });
    } catch (e: any) {
      Alert.alert('Download Failed', e.message ?? 'Could not download this track.');
      setDownloadProgress(prev => {
        const next = { ...prev };
        delete next[result.videoId];
        return next;
      });
    }
  }, [downloadProgress]);

  // ─── Add to queue ─────────────────────────────────────────────────────────
  const handleAddToQueue = useCallback(async (result: YoutubeSearchResult) => {
    try {
      const track = await youtubeResultToTrack(result);
      await addToQueue(track, false);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  }, []);

  // ─── Delete download ─────────────────────────────────────────────────────
  const handleDelete = useCallback((track: Track) => {
    Alert.alert('Delete Download', `Remove "${track.title}" from downloads?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteDownload(track);
          setDownloads(prev => prev.filter(t => t.id !== track.id));
          const { tracks: cur, setTracks: st } = useStore.getState();
          st(cur.filter(t => t.id !== track.id));
        },
      },
    ]);
  }, []);

  // ─── Quick category searches ──────────────────────────────────────────────
  const QUICK_SEARCHES = [
    { label: '🔥 Trending', q: 'trending music 2024' },
    { label: '🎵 Afrobeats', q: 'afrobeats hits 2024' },
    { label: '💜 R&B', q: 'rnb music 2024' },
    { label: '⚡ Hip-Hop', q: 'hip hop hits 2024' },
    { label: '🎸 Pop', q: 'pop music hits 2024' },
    { label: '🌙 Chill', q: 'chill music playlist' },
  ];

  return (
    <View style={[styles.screen, { paddingTop: insets.top, backgroundColor: C.bg0 }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Online</Text>
        <View style={styles.segments}>
          <TouchableOpacity
            style={[styles.seg, tab === 'search' && styles.segOn]}
            onPress={() => setTab('search')}
          >
            <Text style={[styles.segTxt, tab === 'search' && styles.segTxtOn]}>Search</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.seg, tab === 'downloads' && styles.segOn]}
            onPress={() => setTab('downloads')}
          >
            <Text style={[styles.segTxt, tab === 'downloads' && styles.segTxtOn]}>
              Downloads {downloads.length > 0 ? `(${downloads.length})` : ''}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {tab === 'search' ? (
        <>
          {/* Search bar */}
          <View style={styles.searchRow}>
            <View style={styles.searchBar}>
              <Text style={styles.ytIcon}>▶</Text>
              <TextInput
                ref={inputRef}
                style={styles.searchInput}
                placeholder="Search YouTube music…"
                placeholderTextColor={C.textTertiary}
                value={query}
                onChangeText={setQuery}
                onSubmitEditing={handleSearch}
                returnKeyType="search"
                autoCorrect={false}
                autoCapitalize="none"
              />
              {query.length > 0 && (
                <TouchableOpacity onPress={() => setQuery('')} hitSlop={12}>
                  <Text style={styles.clearBtn}>✕</Text>
                </TouchableOpacity>
              )}
            </View>
            <TouchableOpacity style={styles.searchBtn} onPress={handleSearch} activeOpacity={0.8}>
              <Text style={styles.searchBtnTxt}>Go</Text>
            </TouchableOpacity>
          </View>

          {/* Quick searches */}
          {!results.length && !loading && (
            <View>
              <Text style={styles.quickLabel}>Browse</Text>
              <FlatList
                data={QUICK_SEARCHES}
                horizontal
                showsHorizontalScrollIndicator={false}
                keyExtractor={i => i.q}
                contentContainerStyle={styles.quickList}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.quickChip}
                    onPress={() => { setQuery(item.q); setTimeout(handleSearch, 50); }}
                    activeOpacity={0.75}
                  >
                    <Text style={styles.quickChipTxt}>{item.label}</Text>
                  </TouchableOpacity>
                )}
              />
            </View>
          )}

          {/* Error */}
          {error && (
            <View style={styles.errBox}>
              {error.includes('API key') || error.includes('not configured') ? (
                <>
                  <Text style={styles.errTitle}>🔑 YouTube API Key Required</Text>
                  <Text style={styles.errTxt}>
                    Online search needs a free YouTube Data API v3 key.{'\n\n'}
                    1. Go to console.cloud.google.com{'\n'}
                    2. Enable "YouTube Data API v3"{'\n'}
                    3. Create an API key under Credentials{'\n'}
                    4. Add to your .env file:{'\n'}
                    {'   '}YOUTUBE_API_KEY=your_key_here
                  </Text>
                </>
              ) : (
                <Text style={styles.errTxt}>{error}</Text>
              )}
            </View>
          )}

          {/* Loading */}
          {loading && (
            <View style={styles.centered}>
              <ActivityIndicator color={C.accent} size="large" />
              <Text style={styles.loadingTxt}>Searching YouTube…</Text>
            </View>
          )}

          {/* Results */}
          {!loading && results.length > 0 && (
            <FlatList
              data={results}
              keyExtractor={i => i.videoId}
              contentContainerStyle={[styles.resultsList, { paddingBottom: insets.bottom + 150 }]}
              showsVerticalScrollIndicator={false}
              ListHeaderComponent={
                <Text style={styles.resultsCount}>{results.length} results</Text>
              }
              renderItem={({ item }) => (
                <YoutubeResultRow
                  item={item}
                  isStreaming={selected?.videoId === item.videoId && streamLoading}
                  downloadPct={downloadProgress[item.videoId]}
                  onPlay={() => handlePlay(item)}
                  onDownload={() => handleDownload(item)}
                  onAddToQueue={() => handleAddToQueue(item)}
                />
              )}
            />
          )}
        </>
      ) : (
        /* Downloads tab */
        <DownloadsTab
          downloads={downloads}
          onPlay={(track) => {
            setCurrentTrack(track);
            playTrack(track, downloads);
            navigation.navigate('NowPlaying');
          }}
          onDelete={handleDelete}
          insets={insets}
        />
      )}
    </View>
  );
}

// ─── Result Row ───────────────────────────────────────────────────────────────
function YoutubeResultRow({
  item, isStreaming, downloadPct, onPlay, onDownload, onAddToQueue,
}: {
  item: YoutubeSearchResult;
  isStreaming: boolean;
  downloadPct?: number;
  onPlay: () => void;
  onDownload: () => void;
  onAddToQueue: () => void;
}) {
  const C = useAppColors();
  const styles = React.useMemo(() => makeStyles(C), [C]);
  const isDownloading = downloadPct !== undefined;
  const [imgError, setImgError] = useState(false);

  return (
    <TouchableOpacity style={styles.resultRow} onPress={onPlay} activeOpacity={0.8}>
      {/* Thumbnail */}
      <View style={styles.thumb}>
        {!imgError ? (
          <Image
            source={{ uri: item.thumbnailHq }}
            style={styles.thumbImg}
            resizeMode="cover"
            onError={() => setImgError(true)}
          />
        ) : (
          <LinearGradient colors={['#1a0030', C.purple ?? '#BF5AF2']} style={styles.thumbImg}>
            <Text style={{ fontSize: 20 }}>▶</Text>
          </LinearGradient>
        )}
        {/* Duration badge */}
        {item.durationText ? (
          <View style={styles.durBadge}>
            <Text style={styles.durBadgeTxt}>{item.durationText}</Text>
          </View>
        ) : null}
        {/* Streaming spinner */}
        {isStreaming && (
          <View style={styles.streamOverlay}>
            <ActivityIndicator color="#fff" size="small" />
          </View>
        )}
      </View>

      {/* Info */}
      <View style={styles.resultMeta}>
        <Text style={styles.resultTitle} numberOfLines={2}>{item.title}</Text>
        <Text style={styles.resultChannel}>{item.channelTitle}</Text>
        {item.viewCount ? (
          <Text style={styles.resultViews}>{item.viewCount}</Text>
        ) : null}
      </View>

      {/* Actions */}
      <View style={styles.resultActions}>
        {/* Download button */}
        {isDownloading ? (
          <View style={styles.downloadProgress}>
            <Text style={styles.downloadPct}>{downloadPct}%</Text>
            <View style={styles.downloadBarTrack}>
              <View style={[styles.downloadBarFill, { width: `${downloadPct}%` }]} />
            </View>
          </View>
        ) : (
          <TouchableOpacity style={styles.dlBtn} onPress={onDownload} hitSlop={8}>
            <Text style={styles.dlBtnIcon}>⬇</Text>
          </TouchableOpacity>
        )}
        {/* Add to queue */}
        <TouchableOpacity style={styles.queueBtn} onPress={onAddToQueue} hitSlop={8}>
          <Text style={styles.queueBtnIcon}>+</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

// ─── Downloads Tab ────────────────────────────────────────────────────────────
function DownloadsTab({ downloads, onPlay, onDelete, insets }: any) {
  const C = useAppColors();
  const styles = React.useMemo(() => makeStyles(C), [C]);
  if (!downloads.length) {
    return (
      <View style={styles.centered}>
        <Text style={{ fontSize: 48 }}>⬇</Text>
        <Text style={styles.emptyTitle}>No Downloads Yet</Text>
        <Text style={styles.emptyBody}>
          Search YouTube and tap ⬇ to save tracks for offline playback.
        </Text>
      </View>
    );
  }
  return (
    <FlatList
      data={downloads}
      keyExtractor={t => t.id}
      contentContainerStyle={[styles.resultsList, { paddingBottom: insets.bottom + 150 }]}
      showsVerticalScrollIndicator={false}
      renderItem={({ item }) => (
        <TouchableOpacity style={styles.resultRow} onPress={() => onPlay(item)} activeOpacity={0.8}>
          {item.artwork ? (
            <Image source={{ uri: item.artwork }} style={[styles.thumbImg, { width: 72, height: 54, borderRadius: radius.sm }]} resizeMode="cover" />
          ) : (
            <LinearGradient colors={['#1a0030', C.purple ?? '#BF5AF2']} style={[styles.thumbImg,{width:72,height:54,borderRadius:radius.sm,alignItems:'center',justifyContent:'center'}]}>
              <Text style={{fontSize:20}}>🎵</Text>
            </LinearGradient>
          )}
          <View style={styles.resultMeta}>
            <Text style={styles.resultTitle} numberOfLines={1}>{item.title}</Text>
            <Text style={styles.resultChannel}>{item.artist}</Text>
            <Text style={styles.resultViews}>Saved offline · {formatTime(item.duration)}</Text>
          </View>
          <TouchableOpacity style={styles.deleteBtn} onPress={() => onDelete(item)} hitSlop={8}>
            <Text style={styles.deleteBtnTxt}>🗑</Text>
          </TouchableOpacity>
        </TouchableOpacity>
      )}
    />
  );
}

function formatTime(s: number): string {
  if (!s) return '';
  return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
}

// ─── Styles ───────────────────────────────────────────────────────────────────
type AppColors = ReturnType<typeof useAppColors>;

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: C.bg0 },
    header: { paddingHorizontal: spacing.xl, paddingBottom: 10 },
    title: { fontFamily: 'System', fontSize: 32, fontWeight: '900', color: C.text, marginBottom: 14 },

    segments: { flexDirection: 'row', backgroundColor: C.bg3, borderRadius: radius.full, padding: 3 },
    seg: { flex: 1, paddingVertical: 7, borderRadius: radius.full, alignItems: 'center' },
    segOn: { backgroundColor: C.bg5 },
    segTxt: { ...typography.footnote, fontWeight: '600', color: C.textSecondary },
    segTxtOn: { color: C.text },

    searchRow: { flexDirection: 'row', paddingHorizontal: spacing.xl, gap: 10, marginTop: 14, marginBottom: 16 },
    searchBar: {
      flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10,
      backgroundColor: C.bg3, borderRadius: radius.full, paddingHorizontal: 16, paddingVertical: 11,
    },
    ytIcon: { fontSize: 14, color: '#FF0000' },
    searchInput: { flex: 1, ...typography.body, color: C.text, padding: 0 },
    clearBtn: { color: C.textSecondary, fontSize: 13 },
    searchBtn: {
      backgroundColor: C.accent, borderRadius: radius.full,
      paddingHorizontal: 18, paddingVertical: 11, alignItems: 'center', justifyContent: 'center',
    },
    searchBtnTxt: { color: '#fff', fontWeight: '800', fontSize: 14 },

    quickLabel: { ...typography.footnote, color: C.textTertiary, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8, paddingHorizontal: spacing.xl, marginBottom: 10 },
    quickList: { paddingHorizontal: spacing.xl, gap: 8 },
    quickChip: {
      backgroundColor: C.bg3, borderRadius: radius.full, paddingHorizontal: 14, paddingVertical: 8,
      borderWidth: 1, borderColor: C.border,
    },
    quickChipTxt: { ...typography.footnote, fontWeight: '600', color: C.text },

    errBox: { margin: spacing.xl, padding: 14, backgroundColor: 'rgba(255,60,60,0.12)', borderRadius: radius.lg, borderWidth: 1, borderColor: 'rgba(255,60,60,0.3)' },
    errTitle: { ...typography.subhead, fontWeight: '700', color: '#ff6b6b', marginBottom: 8 },
    errTxt: { ...typography.footnote, color: '#ff6b6b', lineHeight: 20 },

    centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 40 },
    loadingTxt: { ...typography.subhead, color: C.textSecondary, marginTop: 12 },

    resultsCount: { ...typography.caption2, color: C.textTertiary, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 10 },
    resultsList: { paddingHorizontal: spacing.xl },
    resultRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.separator },

    thumb: { width: 120, height: 68, borderRadius: radius.sm, overflow: 'hidden', flexShrink: 0, position: 'relative' },
    thumbImg: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
    durBadge: { position: 'absolute', bottom: 4, right: 4, backgroundColor: 'rgba(0,0,0,0.78)', borderRadius: 4, paddingHorizontal: 5, paddingVertical: 2 },
    durBadgeTxt: { fontSize: 10, color: '#fff', fontWeight: '700' },
    streamOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },

    resultMeta: { flex: 1, minWidth: 0 },
    resultTitle: { ...typography.footnote, fontWeight: '700', color: C.text, lineHeight: 17 },
    resultChannel: { ...typography.caption1, color: C.textSecondary, marginTop: 3 },
    resultViews: { ...typography.caption2, color: C.textTertiary, marginTop: 2 },

    resultActions: { alignItems: 'center', gap: 8, flexShrink: 0 },
    dlBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: C.accentSoft, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.accentBorder },
    dlBtnIcon: { color: C.accent, fontSize: 12, fontWeight: '800' },
    queueBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: C.bg3, alignItems: 'center', justifyContent: 'center' },
    queueBtnIcon: { color: C.textSecondary, fontSize: 16, fontWeight: '700' },

    downloadProgress: { width: 44, alignItems: 'center', gap: 3 },
    downloadPct: { ...typography.micro, color: C.accent, fontWeight: '800' },
    downloadBarTrack: { width: 36, height: 3, backgroundColor: C.bg5, borderRadius: 2 },
    downloadBarFill: { height: '100%', backgroundColor: C.accent, borderRadius: 2 },

    deleteBtn: { padding: 8 },
    deleteBtnTxt: { fontSize: 18 },
    emptyTitle: { ...typography.title3, color: C.text, marginTop: 16 },
    emptyBody: { ...typography.subhead, color: C.textTertiary, textAlign: 'center', lineHeight: 22 },
  });
}
