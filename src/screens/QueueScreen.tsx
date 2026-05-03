import React, { useCallback, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Image, Platform,
} from 'react-native';
import Animated, {
  useAnimatedStyle, useSharedValue,
  withSpring, withTiming, runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useStore, Track } from '../store/useStore';
import { removeFromQueue, reorderQueue, playTrack } from '../services/PlayerService';
import { useAppColors, typography, radius, spacing } from '../theme/theme';

const ROW_HEIGHT = 66;

// ─── Single draggable row ─────────────────────────────────────────────────────
function DraggableRow({
  item, index, C,
  onPlay, onRemove,
  isDragging, dragY, dragIndex, itemCount,
}: {
  item: Track; index: number; C: any;
  onPlay: () => void; onRemove: () => void;
  isDragging: boolean; dragY: Animated.SharedValue<number>;
  dragIndex: number; itemCount: number;
}) {
  // Calculate how much this row should shift to make room for the dragged item
  const animStyle = useAnimatedStyle(() => {
    if (!isDragging || dragIndex === index) return {};
    // Compute target row from drag position
    const rawTarget = dragIndex + dragY.value / ROW_HEIGHT;
    const targetIndex = Math.max(0, Math.min(itemCount - 1, Math.round(rawTarget)));

    let shift = 0;
    if (dragIndex < index && index <= targetIndex) shift = -ROW_HEIGHT;
    if (dragIndex > index && index >= targetIndex) shift = ROW_HEIGHT;

    return {
      transform: [{ translateY: withSpring(shift, { damping: 20, stiffness: 200 }) }],
    };
  });

  return (
    <Animated.View style={[styles.rowWrapper, animStyle, isDragging && dragIndex === index && styles.rowDragging]}>
      <TouchableOpacity
        style={[styles.row, { borderBottomColor: C.separator }]}
        onPress={onPlay}
        activeOpacity={0.8}
      >
        <View style={styles.art}>
          {item.artwork
            ? <Image source={{ uri: item.artwork }} style={styles.artImage} resizeMode="cover" />
            : (
              <LinearGradient colors={[C.accent + '90', C.purple + '90']} style={styles.artImage}>
                <Text style={styles.artFallback}>♪</Text>
              </LinearGradient>
            )
          }
        </View>
        <View style={styles.meta}>
          <Text style={[styles.title, { color: C.text }]} numberOfLines={1}>{item.title}</Text>
          <Text style={[styles.artist, { color: C.textSecondary }]} numberOfLines={1}>{item.artist ?? 'Unknown Artist'}</Text>
        </View>
        <TouchableOpacity onPress={onRemove} hitSlop={12} style={styles.removeBtn}>
          <Text style={[styles.removeIcon, { color: C.textTertiary }]}>✕</Text>
        </TouchableOpacity>
        <View style={styles.dragHandle}>
          <View style={[styles.dragLine, { backgroundColor: C.textTertiary }]} />
          <View style={[styles.dragLine, { backgroundColor: C.textTertiary }]} />
          <View style={[styles.dragLine, { backgroundColor: C.textTertiary }]} />
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ─── The floating drag overlay ────────────────────────────────────────────────
function DragOverlay({ item, y, C }: { item: Track; y: Animated.SharedValue<number>; C: any }) {
  const overlayStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }],
    opacity: withSpring(1),
  }));

  return (
    <Animated.View style={[styles.overlay, overlayStyle, {
      backgroundColor: C.bg3,
      borderColor: C.accentBorder,
      shadowColor: C.accent,
    }]}>
      <View style={styles.art}>
        {item.artwork
          ? <Image source={{ uri: item.artwork }} style={styles.artImage} resizeMode="cover" />
          : <LinearGradient colors={[C.accent + '90', C.purple + '90']} style={styles.artImage}><Text style={styles.artFallback}>♪</Text></LinearGradient>
        }
      </View>
      <View style={styles.meta}>
        <Text style={[styles.title, { color: C.text }]} numberOfLines={1}>{item.title}</Text>
        <Text style={[styles.artist, { color: C.textSecondary }]} numberOfLines={1}>{item.artist}</Text>
      </View>
      <View style={styles.dragHandle}>
        <View style={[styles.dragLine, { backgroundColor: C.accent }]} />
        <View style={[styles.dragLine, { backgroundColor: C.accent }]} />
        <View style={[styles.dragLine, { backgroundColor: C.accent }]} />
      </View>
    </Animated.View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────
export default function QueueScreen() {
  const C = useAppColors();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { queue, currentTrack, palette } = useStore();

  const nowPlaying = queue[0] ?? currentTrack;
  const upNext = queue.slice(1);

  // ── Drag state ────────────────────────────────────────────────────────────
  const [dragging, setDragging] = useState(false);
  const [dragIndex, setDragIndex] = useState(-1);
  const dragStartIndex = useRef(-1);
  const dragY = useSharedValue(0);
  const dragAbsY = useSharedValue(0); // absolute Y of drag start within the list
  const listScrollY = useRef(0);

  const commitReorder = useCallback((fromIdx: number, deltaY: number, count: number) => {
    const rawTarget = fromIdx + deltaY / ROW_HEIGHT;
    const toIdx = Math.max(0, Math.min(count - 1, Math.round(rawTarget)));
    if (fromIdx !== toIdx) {
      reorderQueue(fromIdx, toIdx).catch(console.warn);
    }
    setDragging(false);
    setDragIndex(-1);
    dragStartIndex.current = -1;
    dragY.value = 0;
  }, []);

  const makeDragGesture = useCallback((index: number, startY: number) => {
    return Gesture.Pan()
      .activateAfterLongPress(250)
      .onStart(() => {
        dragStartIndex.current = index;
        dragAbsY.value = startY;
        dragY.value = 0;
        runOnJS(setDragging)(true);
        runOnJS(setDragIndex)(index);
      })
      .onUpdate((e) => {
        dragY.value = e.translationY;
      })
      .onEnd((e) => {
        const finalDelta = e.translationY;
        const count = upNext.length;
        runOnJS(commitReorder)(dragStartIndex.current, finalDelta, count);
      })
      .onFinalize(() => {
        if (dragStartIndex.current >= 0) {
          runOnJS(setDragging)(false);
          runOnJS(setDragIndex)(-1);
          dragStartIndex.current = -1;
          dragY.value = 0;
        }
      });
  }, [upNext.length, commitReorder]);

  const handleRemove = useCallback(async (index: number) => {
    await removeFromQueue(index + 1);
  }, []);

  const handlePlayAt = useCallback(async (track: Track, index: number) => {
    try {
      const TrackPlayer = require('react-native-track-player').default;
      await TrackPlayer.skip(index + 1);
      await TrackPlayer.play();
      const { setCurrentTrack, setQueue } = require('../store/useStore').useStore.getState();
      setCurrentTrack(track);
      setQueue(queue.slice(index + 1));
    } catch (e) {
      console.warn('Skip failed:', e);
    }
  }, [queue]);

  // ── Derived absolute Y of the dragged overlay ─────────────────────────────
  const overlayTopOffset = dragIndex >= 0
    ? dragIndex * ROW_HEIGHT  // approx position in list
    : 0;

  const overlayAnimY = useSharedValue(0);

  return (
    <View style={[styles.screen, { backgroundColor: C.bg0, paddingTop: insets.top }]}>

      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={14}>
          <Text style={[styles.backIcon, { color: C.text }]}>‹</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: C.text }]}>Queue</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 140 }]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!dragging}
        onScroll={(e) => { listScrollY.current = e.nativeEvent.contentOffset.y; }}
        scrollEventThrottle={16}
      >
        {/* ── Now Playing card ── */}
        {nowPlaying && (
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionLabel, { color: C.textTertiary }]}>NOW PLAYING</Text>
            <View style={[styles.nowPlayingCard, { backgroundColor: C.bg2, borderColor: palette.primary + '40' }]}>
              <View style={styles.art}>
                {nowPlaying.artwork
                  ? <Image source={{ uri: nowPlaying.artwork }} style={styles.artImage} resizeMode="cover" />
                  : <LinearGradient colors={[palette.primary, palette.secondary]} style={styles.artImage}><Text style={styles.artFallback}>♪</Text></LinearGradient>
                }
              </View>
              <View style={styles.meta}>
                <Text style={[styles.title, { color: palette.primary }]} numberOfLines={1}>{nowPlaying.title}</Text>
                <Text style={[styles.artist, { color: C.textSecondary }]} numberOfLines={1}>{nowPlaying.artist}</Text>
              </View>
              <View style={styles.playingBars}>
                <View style={[styles.playingBar, { backgroundColor: palette.primary, height: 10 }]} />
                <View style={[styles.playingBar, { backgroundColor: palette.primary, height: 18 }]} />
                <View style={[styles.playingBar, { backgroundColor: palette.primary, height: 12 }]} />
              </View>
            </View>
          </View>
        )}

        {/* ── Up Next ── */}
        {upNext.length > 0 && (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionLabel, { color: C.textTertiary }]}>UP NEXT</Text>
              <Text style={[styles.trackCount, { color: C.textTertiary }]}>{upNext.length} tracks</Text>
            </View>
            <Text style={[styles.dragHint, { color: C.textTertiary }]}>
              Long-press ≡ to reorder
            </Text>

            {/* Rows with drag support */}
            <View style={{ position: 'relative' }}>
              {upNext.map((item, index) => {
                const gesture = makeDragGesture(index, index * ROW_HEIGHT);
                return (
                  <GestureDetector key={item.id + index} gesture={gesture}>
                    <View>
                      <DraggableRow
                        item={item}
                        index={index}
                        C={C}
                        onPlay={() => handlePlayAt(item, index)}
                        onRemove={() => handleRemove(index)}
                        isDragging={dragging}
                        dragY={dragY}
                        dragIndex={dragIndex}
                        itemCount={upNext.length}
                      />
                    </View>
                  </GestureDetector>
                );
              })}

              {/* Floating drag overlay */}
              {dragging && dragIndex >= 0 && dragIndex < upNext.length && (
                <Animated.View
                  style={[
                    styles.overlayWrapper,
                    { top: overlayTopOffset },
                    useAnimatedStyle(() => ({ transform: [{ translateY: dragY.value }] })),
                  ]}
                  pointerEvents="none"
                >
                  <View style={[styles.overlay, {
                    backgroundColor: C.bg3,
                    borderColor: C.accentBorder,
                    shadowColor: C.accent,
                  }]}>
                    {(() => {
                      const item = upNext[dragIndex];
                      return (
                        <>
                          <View style={styles.art}>
                            {item?.artwork
                              ? <Image source={{ uri: item.artwork }} style={styles.artImage} resizeMode="cover" />
                              : <LinearGradient colors={[C.accent + '90', C.purple + '90']} style={styles.artImage}><Text style={styles.artFallback}>♪</Text></LinearGradient>
                            }
                          </View>
                          <View style={styles.meta}>
                            <Text style={[styles.title, { color: C.text }]} numberOfLines={1}>{item?.title}</Text>
                            <Text style={[styles.artist, { color: C.textSecondary }]} numberOfLines={1}>{item?.artist}</Text>
                          </View>
                          <View style={styles.dragHandle}>
                            <View style={[styles.dragLine, { backgroundColor: C.accent }]} />
                            <View style={[styles.dragLine, { backgroundColor: C.accent }]} />
                            <View style={[styles.dragLine, { backgroundColor: C.accent }]} />
                          </View>
                        </>
                      );
                    })()}
                  </View>
                </Animated.View>
              )}
            </View>
          </View>
        )}

        {/* Empty state */}
        {upNext.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>⏭</Text>
            <Text style={[styles.emptyTitle, { color: C.text }]}>Queue is Empty</Text>
            <Text style={[styles.emptyBody, { color: C.textSecondary }]}>
              Play something to build the queue.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.xl, paddingBottom: 12,
  },
  backIcon: { fontSize: 32, lineHeight: 38 },
  headerTitle: { ...typography.headline, fontWeight: '700' },

  listContent: { paddingHorizontal: spacing.xl },
  sectionBlock: { marginBottom: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  sectionLabel: { ...typography.micro, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 8 },
  trackCount: { ...typography.caption1 },
  dragHint: { ...typography.caption2, marginBottom: 8, letterSpacing: 0.2 },

  // Now Playing card
  nowPlayingCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 12, borderRadius: radius.md, borderWidth: 1,
  },
  playingBars: { flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 22, paddingRight: 4 },
  playingBar: { width: 3, borderRadius: 1.5 },

  // Row
  rowWrapper: { zIndex: 1 },
  rowDragging: { opacity: 0 }, // hide original while floating overlay shows
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  art: { width: 46, height: 46, borderRadius: radius.sm, overflow: 'hidden', flexShrink: 0 },
  artImage: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  artFallback: { color: 'rgba(255,255,255,0.6)', fontSize: 16 },
  meta: { flex: 1, minWidth: 0 },
  title: { ...typography.subhead, fontWeight: '600' },
  artist: { ...typography.caption1, marginTop: 2 },
  removeBtn: { padding: 4 },
  removeIcon: { fontSize: 14 },
  dragHandle: { gap: 4, paddingLeft: 4, paddingRight: 2 },
  dragLine: { width: 18, height: 2, borderRadius: 1 },

  // Floating overlay
  overlayWrapper: { position: 'absolute', left: 0, right: 0, zIndex: 100 },
  overlay: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 10, paddingHorizontal: 0,
    borderRadius: radius.md, borderWidth: 1,
    shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 12,
    elevation: 12,
  },

  // Empty
  empty: { alignItems: 'center', paddingTop: 80, gap: 10 },
  emptyIcon: { fontSize: 40 },
  emptyTitle: { ...typography.headline },
  emptyBody: { ...typography.body, textAlign: 'center' },
});
