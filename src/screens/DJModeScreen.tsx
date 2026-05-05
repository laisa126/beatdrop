import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  PanResponder, Dimensions,
} from 'react-native';
import Animated, {
  useAnimatedStyle, useSharedValue, withRepeat,
  withTiming, withSpring,
} from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import { BlurView } from '@react-native-community/blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore, EnergyArc } from '../store/useStore';
import {
  usePlaybackState, useProgress, State,
  startCrossfade, isCrossfading,
} from '../services/PlayerService';
import { detectBPM } from '../services/BPMService';
import Waveform from '../components/Waveform';
import { SyncIcon } from '../components/icons/Icons';
import { useAppColors, AppColors, typography, radius, spacing } from '../theme/theme';

const { width: W } = Dimensions.get('window');
const CROSSFADER_WIDTH = W - spacing.xl * 2;

export default function DJModeScreen() {
  const insets = useSafeAreaInsets();
  const C = useAppColors();
  const S = makeStyles(C);

  const {
    djTrackA, djCrossfader, setDjCrossfader,
    djBpmA, djBpmB, setDjBpmA,
    djBeatSync, toggleDjBeatSync,
    djAutoMix, toggleDjAutoMix,
    djSmartQueue, toggleDjSmartQueue,
    djCrossfadeDuration, setDjCrossfadeDuration,
    djEnergyArc, setDjEnergyArc,
    currentTrack, palette,
  } = useStore();

  const { position, duration } = useProgress(200);
  const playbackState = usePlaybackState();
  const isPlaying = playbackState.state === State.Playing;

  const [syncPulse, setSyncPulse] = useState(false);
  const crossfaderPx = useSharedValue(0);
  const deckARotation = useSharedValue(0);

  // Spinning deck animation
  useEffect(() => {
    if (isPlaying) {
      deckARotation.value = withRepeat(withTiming(360, { duration: 2000 }), -1, false);
    } else {
      deckARotation.value = withSpring(deckARotation.value);
    }
  }, [isPlaying]);

  // Detect BPM for current track
  useEffect(() => {
    if (!currentTrack) return;
    detectBPM(currentTrack).then((result) => setDjBpmA(result.bpm));
  }, [currentTrack?.id]);

  // Auto Mix trigger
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
    }),
  ).current;

  const deckAStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${deckARotation.value}deg` }],
  }));

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: crossfaderPx.value }],
  }));

  const energyOptions: { label: string; value: EnergyArc; desc: string }[] = [
    { label: 'Warm Up', value: 'warmup', desc: '80→128 BPM' },
    { label: 'Peak',    value: 'peak',   desc: '±15 BPM lock' },
    { label: 'Chill',   value: 'chill',  desc: '128→80 BPM' },
  ];

  return (
    <View style={[S.screen, { paddingTop: insets.top }]}>
      <LinearGradient
        colors={[palette.primary + '30', 'transparent', palette.secondary + '20']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
      />

      <ScrollView
        style={S.scroll}
        contentContainerStyle={[S.content, { paddingBottom: insets.bottom + 140 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={S.header}>
          <Text style={S.headerTitle}>DJ Mode</Text>
          <View style={S.liveBadge}>
            <View style={[S.liveDot, { backgroundColor: isPlaying ? C.green : C.textTertiary }]} />
            <Text style={S.liveText}>{isPlaying ? 'LIVE' : 'PAUSED'}</Text>
          </View>
        </View>

        {/* Decks */}
        <View style={S.decks}>
          {/* Deck A */}
          <View style={S.deck}>
            <View style={S.deckHeader}>
              <Text style={S.deckLabel}>A</Text>
              {djBeatSync && (
                <View style={[S.syncDot, {
                  backgroundColor: syncPulse ? C.green : 'transparent',
                  borderColor: C.green,
                }]} />
              )}
            </View>
            <Animated.View style={[S.deckRecord, deckAStyle]}>
              <LinearGradient
                colors={[palette.primary + 'cc', palette.secondary + '99', '#111']}
                style={S.recordFace}
              >
                <View style={S.recordGrooves}>
                  {[28, 20, 13, 7].map((r) => (
                    <View key={r} style={[S.groove, { width: r * 2, height: r * 2, borderRadius: r }]} />
                  ))}
                </View>
                <View style={S.recordCenter} />
              </LinearGradient>
            </Animated.View>
            <Text style={S.deckTitle} numberOfLines={1}>{currentTrack?.title ?? '—'}</Text>
            <Text style={S.deckArtist} numberOfLines={1}>{currentTrack?.artist ?? 'Load a track'}</Text>
            <View style={S.deckBadges}>
              {djBpmA && (
                <View style={S.bpmBadge}>
                  <Text style={S.bpmText}>{djBpmA} BPM</Text>
                </View>
              )}
            </View>
          </View>

          {/* Center */}
          <View style={S.deckDivider}>
            <SyncIcon size={20} color={djBeatSync ? C.green : C.textTertiary} />
            {djBpmA && djBpmB && (
              <Text style={S.bpmDiff}>{Math.abs(djBpmA - djBpmB)}Δ</Text>
            )}
          </View>

          {/* Deck B */}
          <View style={[S.deck, S.deckB]}>
            <View style={S.deckHeader}>
              <Text style={S.deckLabel}>B</Text>
            </View>
            <View style={S.deckRecord}>
              <LinearGradient
                colors={[C.blue + 'cc', C.purple + '99', '#111']}
                style={S.recordFace}
              >
                <View style={S.recordGrooves}>
                  {[28, 20, 13, 7].map((r) => (
                    <View key={r} style={[S.groove, { width: r * 2, height: r * 2, borderRadius: r }]} />
                  ))}
                </View>
                <View style={S.recordCenter} />
              </LinearGradient>
            </View>
            <Text style={S.deckTitle} numberOfLines={1}>Next Up</Text>
            <Text style={S.deckArtist} numberOfLines={1}>Auto-queued</Text>
            <View style={S.deckBadges}>
              {djBpmB && (
                <View style={[S.bpmBadge, { backgroundColor: C.blueSoft, borderColor: C.blue + '60' }]}>
                  <Text style={[S.bpmText, { color: C.blue }]}>{djBpmB} BPM</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Crossfader */}
        <View style={S.crossfaderSection}>
          <View style={S.crossfaderLabels}>
            <Text style={S.crossfaderLabel}>A</Text>
            <Text style={[S.crossfaderLabel, S.crossfaderCenter]}>CROSSFADER</Text>
            <Text style={S.crossfaderLabel}>B</Text>
          </View>
          <View style={S.crossfaderTrack} {...crossfaderPanRef.panHandlers}>
            <LinearGradient
              colors={[palette.primary, 'transparent']}
              style={[S.crossfaderFadeL, { width: `${(1 - djCrossfader) * 50}%` }]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            />
            <LinearGradient
              colors={['transparent', C.blue]}
              style={[S.crossfaderFadeR, { width: `${djCrossfader * 50}%` }]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            />
            <Animated.View style={[S.crossfaderThumb, thumbStyle]} />
          </View>
        </View>

        {/* Waveform */}
        <View style={S.waveformSection}>
          <Text style={S.sectionLabel}>WAVEFORM</Text>
          <View style={S.waveformBox}>
            <Waveform
              isPlaying={isPlaying}
              primaryColor={palette.primary}
              secondaryColor={palette.secondary}
              height={56}
              barCount={60}
            />
          </View>
        </View>

        {/* Controls */}
        <View style={S.controls}>
          <DJControl label="Auto Mix"   active={djAutoMix}     onPress={toggleDjAutoMix}     activeColor={palette.primary} C={C} S={S} />
          <DJControl label="Beat Sync"  active={djBeatSync}    onPress={toggleDjBeatSync}    activeColor={C.green}         C={C} S={S} />
          <DJControl label="Smart Q"    active={djSmartQueue}  onPress={toggleDjSmartQueue}  activeColor={C.blue}          C={C} S={S} />
          <DJControl
            label={`${djCrossfadeDuration}s Fade`}
            active={true}
            onPress={() => setDjCrossfadeDuration(djCrossfadeDuration === 8 ? 2 : djCrossfadeDuration + 2)}
            activeColor={C.orange}
            C={C} S={S}
          />
        </View>

        {/* Energy Arc */}
        <View style={S.energySection}>
          <Text style={S.sectionLabel}>ENERGY ARC</Text>
          <View style={S.energyOptions}>
            {energyOptions.map((opt) => (
              <TouchableOpacity
                key={opt.value}
                style={[
                  S.energyOpt,
                  djEnergyArc === opt.value && {
                    backgroundColor: palette.primary + '22',
                    borderColor: palette.primary + '80',
                  },
                ]}
                onPress={() => setDjEnergyArc(opt.value)}
              >
                <Text style={[S.energyLabel, djEnergyArc === opt.value && { color: palette.primary }]}>
                  {opt.label}
                </Text>
                <Text style={S.energyDesc}>{opt.desc}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* BPM Monitor */}
        <View style={S.bpmSection}>
          <Text style={S.sectionLabel}>BPM MONITOR</Text>
          <View style={S.bpmTrack}>
            <BPMBar bpm={djBpmA ?? 120} label="A" color={palette.primary} S={S} C={C} />
            <BPMBar bpm={djBpmB ?? 103} label="B" color={C.blue}          S={S} C={C} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function DJControl({ label, active, onPress, activeColor, C, S }: {
  label: string; active: boolean; onPress: () => void;
  activeColor: string; C: AppColors; S: ReturnType<typeof makeStyles>;
}) {
  return (
    <TouchableOpacity
      style={[S.djCtrl, active && { backgroundColor: activeColor + '18', borderColor: activeColor + '60' }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={[S.djCtrlText, active && { color: activeColor }]}>{label}</Text>
    </TouchableOpacity>
  );
}

function BPMBar({ bpm, label, color, S, C }: {
  bpm: number; label: string; color: string;
  S: ReturnType<typeof makeStyles>; C: AppColors;
}) {
  const normalized = Math.min(100, Math.max(10, ((bpm - 60) / (200 - 60)) * 100));
  return (
    <View style={S.bpmBarRow}>
      <Text style={[S.bpmBarLabel, { color }]}>{label}</Text>
      <View style={S.bpmBarTrack}>
        <View style={[S.bpmBarFill, { width: `${normalized}%`, backgroundColor: color }]} />
      </View>
      <Text style={S.bpmBarValue}>{bpm}</Text>
    </View>
  );
}

// ─── Dynamic styles ───────────────────────────────────────────────────────────

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    screen:             { flex: 1, backgroundColor: C.bg0 },
    scroll:             { flex: 1 },
    content:            { paddingHorizontal: spacing.xl },
    header:             { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 16 },
    headerTitle:        { ...typography.title1, color: C.text },
    liveBadge:          { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.bg3, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full },
    liveDot:            { width: 7, height: 7, borderRadius: 4 },
    liveText:           { ...typography.micro, color: C.textSecondary },
    decks:              { flexDirection: 'row', gap: 10, marginBottom: 16, alignItems: 'center' },
    deck:               { flex: 1, backgroundColor: C.bg2, borderRadius: radius.lg, padding: 12, borderWidth: 1, borderColor: C.border },
    deckB:              { opacity: 0.7 },
    deckHeader:         { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
    deckLabel:          { ...typography.micro, color: C.textTertiary, letterSpacing: 1 },
    syncDot:            { width: 8, height: 8, borderRadius: 4, borderWidth: 1 },
    deckRecord:         { width: '100%', aspectRatio: 1, borderRadius: 9999, overflow: 'hidden', marginBottom: 10 },
    recordFace:         { flex: 1, alignItems: 'center', justifyContent: 'center' },
    recordGrooves:      { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
    groove:             { position: 'absolute', borderWidth: 1, borderColor: 'rgba(0,0,0,0.2)' },
    recordCenter:       { width: 12, height: 12, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.9)' },
    deckTitle:          { ...typography.caption1, fontWeight: '700', color: C.text },
    deckArtist:         { ...typography.caption2, color: C.textSecondary, marginTop: 2 },
    deckBadges:         { flexDirection: 'row', marginTop: 8, gap: 6 },
    bpmBadge:           { backgroundColor: C.accentSoft, borderWidth: 1, borderColor: C.accentBorder, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm },
    bpmText:            { ...typography.caption2, fontWeight: '700', color: C.accent },
    deckDivider:        { alignItems: 'center', gap: 6 },
    bpmDiff:            { ...typography.caption2, color: C.textTertiary },
    crossfaderSection:  { marginBottom: 16 },
    crossfaderLabels:   { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    crossfaderLabel:    { ...typography.footnote, fontWeight: '700', color: C.textSecondary },
    crossfaderCenter:   { color: C.textTertiary, fontSize: 10, letterSpacing: 0.5 },
    crossfaderTrack:    { height: 8, backgroundColor: C.bg4, borderRadius: 4, position: 'relative', overflow: 'visible' },
    crossfaderFadeL:    { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 4 },
    crossfaderFadeR:    { position: 'absolute', right: 0, top: 0, bottom: 0, borderRadius: 4 },
    crossfaderThumb:    { position: 'absolute', top: -10, width: 28, height: 28, borderRadius: 14, backgroundColor: C.text, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.4, shadowRadius: 6, elevation: 4 },
    waveformSection:    { marginBottom: 16 },
    sectionLabel:       { ...typography.micro, color: C.textTertiary, letterSpacing: 1, marginBottom: 10 },
    waveformBox:        { backgroundColor: C.bg2, borderRadius: radius.md, padding: 10, borderWidth: 1, borderColor: C.border },
    controls:           { flexDirection: 'row', gap: 8, marginBottom: 16 },
    djCtrl:             { flex: 1, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.border, borderRadius: radius.md, paddingVertical: 11, alignItems: 'center' },
    djCtrlText:         { ...typography.micro, color: C.textSecondary },
    energySection:      { marginBottom: 16 },
    energyOptions:      { flexDirection: 'row', gap: 10 },
    energyOpt:          { flex: 1, backgroundColor: C.bg2, borderWidth: 1, borderColor: C.border, borderRadius: radius.md, padding: 12, alignItems: 'center', gap: 4 },
    energyLabel:        { ...typography.caption1, fontWeight: '700', color: C.textSecondary },
    energyDesc:         { ...typography.caption2, color: C.textTertiary },
    bpmSection:         { marginBottom: 16 },
    bpmTrack:           { backgroundColor: C.bg2, borderRadius: radius.md, padding: 14, gap: 12, borderWidth: 1, borderColor: C.border },
    bpmBarRow:          { flexDirection: 'row', alignItems: 'center', gap: 10 },
    bpmBarLabel:        { ...typography.caption1, fontWeight: '700', width: 14 },
    bpmBarTrack:        { flex: 1, height: 6, backgroundColor: C.bg4, borderRadius: 3, overflow: 'hidden' },
    bpmBarFill:         { height: '100%', borderRadius: 3 },
    bpmBarValue:        { ...typography.caption2, color: C.textSecondary, width: 28, textAlign: 'right' },
  });
}
