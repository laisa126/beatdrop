import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  PanResponder, Dimensions, Animated as RNAnimated,
} from 'react-native';
import Animated, {
  useAnimatedStyle, useSharedValue, withSpring, withRepeat,
  withSequence, withTiming,
} from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import { BlurView } from '@react-native-community/blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore, EnergyArc } from '../store/useStore';
import { usePlaybackState, useProgress, State, startCrossfade, cancelCrossfade, isCrossfading } from '../services/PlayerService';
import { detectBPM, buildDJQueue } from '../services/BPMService';
import Waveform from '../components/Waveform';
import { SyncIcon, DJIcon, ShuffleIcon, RepeatIcon } from '../components/icons/Icons';
import { colors, typography, radius, spacing } from '../theme/theme';

const { width: W } = Dimensions.get('window');
const CROSSFADER_WIDTH = W - 32;

export default function DJModeScreen() {
  const insets = useSafeAreaInsets();
  const {
    djTrackA, djTrackB, djCrossfader, setDjCrossfader,
    djBpmA, djBpmB, setDjBpmA, setDjBpmB,
    djBeatSync, toggleDjBeatSync,
    djAutoMix, toggleDjAutoMix,
    djSmartQueue, toggleDjSmartQueue,
    djCrossfadeDuration, setDjCrossfadeDuration,
    djEnergyArc, setDjEnergyArc,
    tracks, currentTrack, palette,
  } = useStore();

  const { position, duration } = useProgress(200);
  const playbackState = usePlaybackState();
  const isPlaying = playbackState.state === State.Playing;

  const [syncPulse, setSyncPulse] = useState(false);
  const crossfaderPos = useSharedValue(0);
  const crossfaderPx = useSharedValue(0);

  const deckARotation = useSharedValue(0);
  const deckBRotation = useSharedValue(0);

  // Spinning deck animation
  useEffect(() => {
    if (isPlaying) {
      deckARotation.value = withRepeat(
        withTiming(360, { duration: 2000 }),
        -1,
        false
      );
    } else {
      deckARotation.value = withSpring(deckARotation.value);
    }
  }, [isPlaying]);

  // Detect BPM for current track
  useEffect(() => {
    if (!currentTrack) return;
    detectBPM(currentTrack).then((result) => {
      setDjBpmA(result.bpm);
    });
  }, [currentTrack?.id]);

  // ─── Auto Mix: start crossfade when djCrossfadeDuration seconds remain ──────
  useEffect(() => {
    if (!djAutoMix || !isPlaying || !duration || duration < 1) return;
    const remaining = duration - position;
    if (remaining > 0 && remaining <= djCrossfadeDuration && !isCrossfading()) {
      startCrossfade(djCrossfadeDuration);
    }
  }, [djAutoMix, isPlaying, position, duration, djCrossfadeDuration]);

  // BPM sync pulse
  useEffect(() => {
    if (!djBpmA || !isPlaying) return;
    const interval = (60 / djBpmA) * 1000;
    const timer = setInterval(() => setSyncPulse((p) => !p), interval / 2);
    return () => clearInterval(timer);
  }, [djBpmA, isPlaying]);

  // Crossfader pan responder
  const crossfaderPanRef = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gs) => {
        const newX = Math.max(0, Math.min(CROSSFADER_WIDTH - 28, gs.moveX - 16 - 14));
        crossfaderPx.value = newX;
        setDjCrossfader(newX / (CROSSFADER_WIDTH - 28));
      },
    })
  ).current;

  const deckAStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${deckARotation.value}deg` }],
  }));

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: crossfaderPx.value }],
  }));

  const energyOptions: { label: string; value: EnergyArc; desc: string }[] = [
    { label: 'Warm Up', value: 'warmup', desc: '80→128 BPM' },
    { label: 'Peak', value: 'peak', desc: '±15 BPM lock' },
    { label: 'Chill', value: 'chill', desc: '128→80 BPM' },
  ];

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Ambient background */}
      <LinearGradient
        colors={[palette.primary + '30', 'transparent', palette.secondary + '20']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 140 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>DJ Mode</Text>
          <View style={styles.liveBadge}>
            <View style={[styles.liveDot, { backgroundColor: isPlaying ? colors.green : colors.textTertiary }]} />
            <Text style={styles.liveText}>{isPlaying ? 'LIVE' : 'PAUSED'}</Text>
          </View>
        </View>

        {/* Decks */}
        <View style={styles.decks}>
          {/* Deck A */}
          <View style={styles.deck}>
            <View style={styles.deckHeader}>
              <Text style={styles.deckLabel}>A</Text>
              {djBeatSync && (
                <View style={[styles.syncDot, { backgroundColor: syncPulse ? colors.green : 'transparent', borderColor: colors.green }]} />
              )}
            </View>
            <Animated.View style={[styles.deckRecord, deckAStyle]}>
              <LinearGradient
                colors={[palette.primary + 'cc', palette.secondary + '99', '#111']}
                style={styles.recordFace}
              >
                <View style={styles.recordGrooves}>
                  {[28, 20, 13, 7].map((r) => (
                    <View key={r} style={[styles.groove, { width: r * 2, height: r * 2, borderRadius: r }]} />
                  ))}
                </View>
                <View style={styles.recordCenter} />
              </LinearGradient>
            </Animated.View>
            <Text style={styles.deckTitle} numberOfLines={1}>
              {currentTrack?.title ?? '—'}
            </Text>
            <Text style={styles.deckArtist} numberOfLines={1}>
              {currentTrack?.artist ?? 'Load a track'}
            </Text>
            <View style={styles.deckBadges}>
              {djBpmA && (
                <View style={styles.bpmBadge}>
                  <Text style={styles.bpmText}>{djBpmA} BPM</Text>
                </View>
              )}
            </View>
          </View>

          {/* Center indicator */}
          <View style={styles.deckDivider}>
            <SyncIcon size={20} color={djBeatSync ? colors.green : colors.textTertiary} />
            {djBpmA && djBpmB && (
              <Text style={styles.bpmDiff}>
                {Math.abs(djBpmA - djBpmB)}Δ
              </Text>
            )}
          </View>

          {/* Deck B */}
          <View style={[styles.deck, styles.deckB]}>
            <View style={styles.deckHeader}>
              <Text style={styles.deckLabel}>B</Text>
            </View>
            <View style={[styles.deckRecord, styles.deckRecordIdle]}>
              <LinearGradient
                colors={[colors.blue + 'cc', colors.purple + '99', '#111']}
                style={styles.recordFace}
              >
                <View style={styles.recordGrooves}>
                  {[28, 20, 13, 7].map((r) => (
                    <View key={r} style={[styles.groove, { width: r * 2, height: r * 2, borderRadius: r }]} />
                  ))}
                </View>
                <View style={styles.recordCenter} />
              </LinearGradient>
            </View>
            <Text style={styles.deckTitle} numberOfLines={1}>Next Up</Text>
            <Text style={styles.deckArtist} numberOfLines={1}>Auto-queued</Text>
            <View style={styles.deckBadges}>
              {djBpmB && (
                <View style={[styles.bpmBadge, { backgroundColor: colors.blueSoft, borderColor: colors.blue + '60' }]}>
                  <Text style={[styles.bpmText, { color: colors.blue }]}>{djBpmB} BPM</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Crossfader */}
        <View style={styles.crossfaderSection}>
          <View style={styles.crossfaderLabels}>
            <Text style={styles.crossfaderLabel}>A</Text>
            <Text style={[styles.crossfaderLabel, styles.crossfaderCenter]}>CROSSFADER</Text>
            <Text style={styles.crossfaderLabel}>B</Text>
          </View>
          <View style={styles.crossfaderTrack} {...crossfaderPanRef.panHandlers}>
            <LinearGradient
              colors={[palette.primary, 'transparent']}
              style={[styles.crossfaderFadeL, { width: `${(1 - djCrossfader) * 50}%` }]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            />
            <LinearGradient
              colors={['transparent', colors.blue]}
              style={[styles.crossfaderFadeR, { width: `${djCrossfader * 50}%` }]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            />
            <Animated.View style={[styles.crossfaderThumb, thumbStyle]} />
          </View>
        </View>

        {/* Live Waveform */}
        <View style={styles.waveformSection}>
          <Text style={styles.sectionLabel}>WAVEFORM</Text>
          <View style={styles.waveformBox}>
            <Waveform
              isPlaying={isPlaying}
              primaryColor={palette.primary}
              secondaryColor={palette.secondary}
              height={56}
              barCount={60}
            />
          </View>
        </View>

        {/* DJ Toggle Controls */}
        <View style={styles.controls}>
          <DJControl
            label="Auto Mix"
            active={djAutoMix}
            onPress={toggleDjAutoMix}
            activeColor={palette.primary}
          />
          <DJControl
            label="Beat Sync"
            active={djBeatSync}
            onPress={toggleDjBeatSync}
            activeColor={colors.green}
          />
          <DJControl
            label="Smart Q"
            active={djSmartQueue}
            onPress={toggleDjSmartQueue}
            activeColor={colors.blue}
          />
          <DJControl
            label={`${djCrossfadeDuration}s Fade`}
            active={true}
            onPress={() => setDjCrossfadeDuration(djCrossfadeDuration === 8 ? 2 : djCrossfadeDuration + 2)}
            activeColor={colors.orange}
          />
        </View>

        {/* Energy Arc */}
        <View style={styles.energySection}>
          <Text style={styles.sectionLabel}>ENERGY ARC</Text>
          <View style={styles.energyOptions}>
            {energyOptions.map((opt) => (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.energyOpt,
                  djEnergyArc === opt.value && {
                    backgroundColor: palette.primary + '22',
                    borderColor: palette.primary + '80',
                  },
                ]}
                onPress={() => setDjEnergyArc(opt.value)}
              >
                <Text style={[styles.energyLabel, djEnergyArc === opt.value && { color: palette.primary }]}>
                  {opt.label}
                </Text>
                <Text style={styles.energyDesc}>{opt.desc}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* BPM Graph */}
        <View style={styles.bpmSection}>
          <Text style={styles.sectionLabel}>BPM MONITOR</Text>
          <View style={styles.bpmTrack}>
            <BPMBar bpm={djBpmA ?? 120} label="A" color={palette.primary} />
            <BPMBar bpm={djBpmB ?? 103} label="B" color={colors.blue} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function DJControl({ label, active, onPress, activeColor }: {
  label: string; active: boolean; onPress: () => void; activeColor: string;
}) {
  return (
    <TouchableOpacity
      style={[
        styles.djCtrl,
        active && {
          backgroundColor: activeColor + '18',
          borderColor: activeColor + '60',
        },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={[styles.djCtrlText, active && { color: activeColor }]}>{label}</Text>
    </TouchableOpacity>
  );
}

function BPMBar({ bpm, label, color }: { bpm: number; label: string; color: string }) {
  const normalized = Math.min(100, Math.max(10, ((bpm - 60) / (200 - 60)) * 100));
  return (
    <View style={styles.bpmBarRow}>
      <Text style={[styles.bpmBarLabel, { color }]}>{label}</Text>
      <View style={styles.bpmBarTrack}>
        <View style={[styles.bpmBarFill, { width: `${normalized}%`, backgroundColor: color }]} />
      </View>
      <Text style={styles.bpmBarValue}>{bpm}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg0 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: spacing.xl },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 16 },
  headerTitle: { ...typography.title1, color: colors.text },
  liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.bg3, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full },
  liveDot: { width: 7, height: 7, borderRadius: 4 },
  liveText: { ...typography.micro, color: colors.textSecondary },
  decks: { flexDirection: 'row', gap: 10, marginBottom: 16, alignItems: 'center' },
  deck: { flex: 1, backgroundColor: colors.bg2, borderRadius: radius.lg, padding: 12, borderWidth: 1, borderColor: colors.border },
  deckB: { opacity: 0.7 },
  deckHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  deckLabel: { ...typography.micro, color: colors.textTertiary, letterSpacing: 1 },
  syncDot: { width: 8, height: 8, borderRadius: 4, borderWidth: 1 },
  deckRecord: { width: '100%', aspectRatio: 1, borderRadius: 9999, overflow: 'hidden', marginBottom: 10 },
  deckRecordIdle: {},
  recordFace: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  recordGrooves: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  groove: { position: 'absolute', borderWidth: 1, borderColor: 'rgba(0,0,0,0.2)' },
  recordCenter: { width: 12, height: 12, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.9)' },
  deckTitle: { ...typography.caption1, fontWeight: '700', color: colors.text },
  deckArtist: { ...typography.caption2, color: colors.textSecondary, marginTop: 2 },
  deckBadges: { flexDirection: 'row', marginTop: 8, gap: 6 },
  bpmBadge: { backgroundColor: colors.accentSoft, borderWidth: 1, borderColor: colors.accentBorder, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm },
  bpmText: { ...typography.caption2, fontWeight: '700', color: colors.accent },
  deckDivider: { alignItems: 'center', gap: 6 },
  bpmDiff: { ...typography.caption2, color: colors.textTertiary },
  crossfaderSection: { marginBottom: 16 },
  crossfaderLabels: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  crossfaderLabel: { ...typography.footnote, fontWeight: '700', color: colors.textSecondary },
  crossfaderCenter: { color: colors.textTertiary, fontSize: 10, letterSpacing: 0.5 },
  crossfaderTrack: { height: 8, backgroundColor: colors.bg4, borderRadius: 4, position: 'relative', overflow: 'visible' },
  crossfaderFadeL: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 4 },
  crossfaderFadeR: { position: 'absolute', right: 0, top: 0, bottom: 0, borderRadius: 4 },
  crossfaderThumb: { position: 'absolute', top: -10, width: 28, height: 28, borderRadius: 14, backgroundColor: '#fff', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.4, shadowRadius: 6, elevation: 4 },
  waveformSection: { marginBottom: 16 },
  sectionLabel: { ...typography.micro, color: colors.textTertiary, letterSpacing: 1, marginBottom: 10 },
  waveformBox: { backgroundColor: colors.bg2, borderRadius: radius.md, padding: 10, borderWidth: 1, borderColor: colors.border },
  controls: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  djCtrl: { flex: 1, backgroundColor: colors.bg2, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingVertical: 11, alignItems: 'center' },
  djCtrlText: { ...typography.micro, color: colors.textSecondary },
  energySection: { marginBottom: 16 },
  energyOptions: { flexDirection: 'row', gap: 10 },
  energyOpt: { flex: 1, backgroundColor: colors.bg2, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, alignItems: 'center', gap: 4 },
  energyLabel: { ...typography.caption1, fontWeight: '700', color: colors.textSecondary },
  energyDesc: { ...typography.caption2, color: colors.textTertiary },
  bpmSection: { marginBottom: 16 },
  bpmTrack: { backgroundColor: colors.bg2, borderRadius: radius.md, padding: 14, gap: 12, borderWidth: 1, borderColor: colors.border },
  bpmBarRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bpmBarLabel: { ...typography.caption1, fontWeight: '700', width: 14 },
  bpmBarTrack: { flex: 1, height: 6, backgroundColor: colors.bg4, borderRadius: 3, overflow: 'hidden' },
  bpmBarFill: { height: '100%', borderRadius: 3 },
  bpmBarValue: { ...typography.caption2, color: colors.textSecondary, width: 28, textAlign: 'right' },
});
