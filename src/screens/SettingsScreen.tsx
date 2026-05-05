import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Alert, Switch, Modal, Pressable, Appearance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useStore } from '../store/useStore';
import { setSleepTimer, clearSleepTimer } from '../services/PlayerService';
import {useAppColors, typography, radius, spacing, AppColors } from '../theme/theme';

// ─── Accent color options ─────────────────────────────────────────────────────
const ACCENT_COLORS = [
  { id: 'purple',  label: 'Purple',   color: '#BF5AF2' },
  { id: 'blue',    label: 'Blue',     color: '#0A84FF' },
  { id: 'pink',    label: 'Pink',     color: '#FF375F' },
  { id: 'green',   label: 'Green',    color: '#30D158' },
  { id: 'orange',  label: 'Orange',   color: '#FF9F0A' },
  { id: 'indigo',  label: 'Indigo',   color: '#5E5CE6' },
];

// ─── EQ Presets ───────────────────────────────────────────────────────────────
// Note: react-native-track-player does not expose native EQ bands on Android,
// so these presets are stored in state and displayed for reference.
// A full EQ implementation would require a native module.
const EQ_PRESETS = [
  { id: 'flat',       name: 'Flat',       bands: [0,  0,  0,  0,  0,  0,  0,  0,  0,  0] },
  { id: 'bass',       name: 'Bass Boost', bands: [6,  5,  4,  2,  0,  0,  0,  0,  0,  0] },
  { id: 'treble',     name: 'Treble',     bands: [0,  0,  0,  0,  0,  1,  2,  4,  5,  6] },
  { id: 'vocal',      name: 'Vocal',      bands: [-2, -2, 0,  2,  4,  4,  2,  0, -2, -2] },
  { id: 'electronic', name: 'Electronic', bands: [4,  3,  0, -2,  0,  2,  0,  0,  3,  4] },
  { id: 'acoustic',   name: 'Acoustic',   bands: [3,  2,  1,  0, -1, -1,  0,  1,  2,  3] },
  { id: 'loudness',   name: 'Loudness',   bands: [5,  4,  0,  0,  0,  0,  0,  0,  4,  5] },
];

const SLEEP_OPTIONS = [
  { label: '5 min',  value: 5 },
  { label: '15 min', value: 15 },
  { label: '30 min', value: 30 },
  { label: '45 min', value: 45 },
  { label: '1 hour', value: 60 },
  { label: '2 hours', value: 120 },
];

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const C = useAppColors();
  const S = makeStyles(C);
  const { sleepTimerEnd, setSleepTimerEnd, tracks, playlists } = useStore();

  const [selectedEQ, setSelectedEQ] = useState('flat');
  const [showSleepPicker, setShowSleepPicker] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [selectedAccent, setSelectedAccent] = useState('purple');

  // System color scheme toggle
  const currentScheme = Appearance.getColorScheme();
  const [colorScheme, setColorScheme] = useState<'light' | 'dark'>(currentScheme === 'light' ? 'light' : 'dark');

  const toggleColorScheme = useCallback(() => {
    const next = colorScheme === 'dark' ? 'light' : 'dark';
    setColorScheme(next);
    Appearance.setColorScheme(next);
  }, [colorScheme]);

  // Count-down display
  useEffect(() => {
    if (!sleepTimerEnd) { setTimeLeft(null); return; }
    const tick = () => {
      const remaining = Math.max(0, sleepTimerEnd - Date.now());
      setTimeLeft(remaining);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [sleepTimerEnd]);

  const formatTimeLeft = (ms: number) => {
    const totalSec = Math.ceil(ms / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handleSleepSelect = useCallback((minutes: number) => {
    setSleepTimer(minutes);
    setShowSleepPicker(false);
  }, []);

  const handleClearSleep = useCallback(() => {
    clearSleepTimer();
    setSleepTimerEnd(null);
  }, []);

  // Storage estimate
  const storageStats = React.useMemo(() => {
    const totalTracks = tracks.length;
    const estimatedMB = Math.round(tracks.reduce((acc, t) => acc + (t.duration ?? 0) * 128 / 8 / 1024, 0));
    return { totalTracks, estimatedMB };
  }, [tracks]);

  return (
    <View style={[S.screen, { paddingTop: insets.top, backgroundColor: C.bg0 }]}>
      {/* Header */}
      <View style={S.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={16} style={S.backBtn}>
          <Text style={[S.backIcon, { color: C.text }]}>‹</Text>
        </TouchableOpacity>
        <Text style={[S.headerTitle, { color: C.text }]}>Settings</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={[S.content, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Appearance ────────────────────────────────────────────────────── */}
        <SectionHeader title="APPEARANCE" C={C} />
        <SettingsCard C={C}>
          {/* Dark / Light toggle */}
          <View style={S.settingRow}>
            <Text style={[S.settingLabel, { color: C.text }]}>
              {colorScheme === 'dark' ? '🌙  Dark Mode' : '☀️  Light Mode'}
            </Text>
            <Switch
              value={colorScheme === 'dark'}
              onValueChange={toggleColorScheme}
              trackColor={{ false: C.bg5, true: C.accentBorder }}
              thumbColor={colorScheme === 'dark' ? C.accent : C.textTertiary}
            />
          </View>

          {/* Accent color picker */}
          <View style={[S.settingRow, S.rowSeparator, { borderTopColor: C.separator, flexDirection: 'column', alignItems: 'flex-start', gap: 12 }]}>
            <Text style={[S.settingLabel, { color: C.text }]}>Accent Colour</Text>
            <View style={S.accentRow}>
              {ACCENT_COLORS.map((ac) => (
                <TouchableOpacity
                  key={ac.id}
                  style={[
                    S.accentSwatch,
                    { backgroundColor: ac.color },
                    selectedAccent === ac.id && S.accentSwatchActive,
                  ]}
                  onPress={() => setSelectedAccent(ac.id)}
                  hitSlop={6}
                >
                  {selectedAccent === ac.id && (
                    <Text style={S.accentCheck}>✓</Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>
            <Text style={[S.accentNote, { color: C.textTertiary }]}>
              Accent colours apply on next launch (requires native theme binding).
            </Text>
          </View>
        </SettingsCard>

        {/* ── Sleep Timer ───────────────────────────────────────────────────── */}
        <SectionHeader title="SLEEP TIMER" C={C} />
        <SettingsCard C={C}>
          {sleepTimerEnd && timeLeft !== null && timeLeft > 0 ? (
            <View style={S.sleepActiveRow}>
              <View>
                <Text style={[S.settingLabel, { color: C.text }]}>Sleep in</Text>
                <Text style={[S.sleepCountdown, { color: C.accent }]}>{formatTimeLeft(timeLeft)}</Text>
              </View>
              <TouchableOpacity style={[S.cancelBtn, { backgroundColor: C.redSoft, borderColor: C.red + '50' }]} onPress={handleClearSleep}>
                <Text style={[S.cancelBtnText, { color: C.red }]}>Cancel</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={S.settingRow}
              onPress={() => setShowSleepPicker(true)}
              activeOpacity={0.8}
            >
              <Text style={[S.settingLabel, { color: C.text }]}>Set sleep timer</Text>
              <Text style={[S.settingChevron, { color: C.textTertiary }]}>Off ›</Text>
            </TouchableOpacity>
          )}
        </SettingsCard>

        {/* ── EQ Presets ────────────────────────────────────────────────────── */}
        <SectionHeader title="EQUALISER PRESET" C={C} />
        <SettingsCard C={C}>
          <Text style={[S.eqNote, { color: C.textTertiary }]}>
            Select a preset. Full per-band EQ requires a native audio module.
          </Text>
          <View style={S.eqGrid}>
            {EQ_PRESETS.map((preset) => (
              <TouchableOpacity
                key={preset.id}
                style={[S.eqChip, { backgroundColor: C.bg4, borderColor: C.border },
                  selectedEQ === preset.id && { backgroundColor: C.accentSoft, borderColor: C.accentBorder }]}
                onPress={() => setSelectedEQ(preset.id)}
                activeOpacity={0.8}
              >
                <Text style={[S.eqChipText, { color: C.textSecondary },
                  selectedEQ === preset.id && { color: C.accent }]}>
                  {preset.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={S.eqBars}>
            {EQ_PRESETS.find((p) => p.id === selectedEQ)?.bands.map((v, i) => {
              const height = Math.max(4, ((v + 6) / 12) * 48);
              return (
                <View key={i} style={S.eqBarCol}>
                  <LinearGradient
                    colors={[C.accent, C.purple]}
                    style={[S.eqBar, { height }]}
                  />
                </View>
              );
            })}
          </View>
        </SettingsCard>

        {/* ── Storage ───────────────────────────────────────────────────────── */}
        <SectionHeader title="STORAGE" C={C} />
        <SettingsCard C={C}>
          <View style={S.storageRow}>
            <StorageStat value={storageStats.totalTracks.toString()} label="Tracks" C={C} />
            <View style={[S.statDivider, { backgroundColor: C.separator }]} />
            <StorageStat value={playlists.length.toString()} label="Playlists" C={C} />
            <View style={[S.statDivider, { backgroundColor: C.separator }]} />
            <StorageStat
              value={storageStats.estimatedMB > 1024
                ? `~${(storageStats.estimatedMB / 1024).toFixed(1)} GB`
                : `~${storageStats.estimatedMB} MB`}
              label="Est. Size"
              C={C}
            />
          </View>
        </SettingsCard>

        {/* ── About ─────────────────────────────────────────────────────────── */}
        <SectionHeader title="ABOUT" C={C} />
        <SettingsCard C={C}>
          <View style={S.settingRow}>
            <Text style={[S.settingLabel, { color: C.text }]}>Version</Text>
            <Text style={[S.settingValue, { color: C.textSecondary }]}>1.0.0</Text>
          </View>
          <View style={[S.settingRow, S.rowSeparator, { borderTopColor: C.separator }]}>
            <Text style={[S.settingLabel, { color: C.text }]}>Framework</Text>
            <Text style={[S.settingValue, { color: C.textSecondary }]}>React Native 0.73.6</Text>
          </View>
          <View style={[S.settingRow, S.rowSeparator, { borderTopColor: C.separator }]}>
            <Text style={[S.settingLabel, { color: C.text }]}>Audio</Text>
            <Text style={[S.settingValue, { color: C.textSecondary }]}>react-native-track-player</Text>
          </View>
          <TouchableOpacity
            style={[S.settingRow, S.rowSeparator, { borderTopColor: C.separator }]}
            onPress={() => Alert.alert('BeatDrop', 'Built with ❤️ using React Native.\nAll streams via SomaFM.')}
            activeOpacity={0.8}
          >
            <Text style={[S.settingLabel, { color: C.text }]}>Acknowledgements</Text>
            <Text style={[S.settingChevron, { color: C.textTertiary }]}>›</Text>
          </TouchableOpacity>
        </SettingsCard>
      </ScrollView>

      {/* Sleep timer picker */}
      <Modal visible={showSleepPicker} transparent animationType="slide" onRequestClose={() => setShowSleepPicker(false)}>
        <Pressable style={S.modalOverlay} onPress={() => setShowSleepPicker(false)}>
          <View style={[S.pickerSheet, { backgroundColor: C.bg2 }]}>
            <View style={[S.sheetHandle, { backgroundColor: C.bg5 }]} />
            <Text style={[S.sheetTitle, { color: C.text }]}>Sleep Timer</Text>
            {SLEEP_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt.value}
                style={[S.pickerRow, { borderTopColor: C.separator }]}
                onPress={() => handleSleepSelect(opt.value)}
              >
                <Text style={[S.pickerRowText, { color: C.text }]}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

function SectionHeader({ title, C }: { title: string; C: any }) {
  return <Text style={[S.sectionHeader, { color: C.textTertiary }]}>{title}</Text>;
}

function SettingsCard({ children, C }: { children: React.ReactNode; C: any }) {
  return <View style={[S.card, { backgroundColor: C.bg2, borderColor: C.border }]}>{children}</View>;
}

function StorageStat({ value, label, C }: { value: string; label: string; C: any }) {
  return (
    <View style={S.statCol}>
      <Text style={[S.statValue, { color: C.text }]}>{value}</Text>
      <Text style={[S.statLabel, { color: C.textTertiary }]}>{label}</Text>
    </View>
  );
}

function makeStyles(C: AppColors) {
  return StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg0 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingBottom: 12,
  },
  backBtn: { width: 36, alignItems: 'flex-start' },
  backIcon: { fontSize: 30, color: C.text, lineHeight: 36 },
  headerTitle: { ...typography.headline, color: C.text, fontWeight: '700' },
  content: { paddingHorizontal: spacing.xl, paddingTop: 8 },
  sectionHeader: {
    ...typography.micro,
    color: C.textTertiary,
    letterSpacing: 0.8,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginTop: 24,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  card: {
    backgroundColor: C.bg2,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowSeparator: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: C.separator,
  },
  settingLabel: { ...typography.subhead, color: C.text },
  settingValue: { ...typography.subhead, color: C.textSecondary },
  settingChevron: { ...typography.subhead, color: C.textTertiary },
  // Sleep timer
  sleepActiveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  sleepCountdown: {
    ...typography.title2,
    color: C.accent,
    fontWeight: '700',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: C.redSoft,
    borderWidth: 1,
    borderColor: C.red + '50',
  },
  cancelBtnText: { ...typography.footnote, color: C.red, fontWeight: '600' },
  // EQ
  eqNote: { ...typography.caption1, color: C.textTertiary, padding: 16, paddingBottom: 12 },
  eqGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 14, paddingBottom: 14 },
  eqChip: {
    paddingHorizontal: 14, paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: C.bg4,
    borderWidth: 1, borderColor: C.border,
  },
  eqChipActive: { backgroundColor: C.accentSoft, borderColor: C.accentBorder },
  eqChipText: { ...typography.footnote, color: C.textSecondary, fontWeight: '600' },
  eqBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    height: 56,
    paddingHorizontal: 16,
    paddingBottom: 14,
    gap: 4,
  },
  eqBarCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  eqBar: { width: '100%', borderRadius: 3, minHeight: 4 },
  // Accent swatches
  accentRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  accentSwatch: {
    width: 34, height: 34, borderRadius: 17,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: 'transparent',
  },
  accentSwatchActive: { borderColor: 'rgba(255,255,255,0.8)' },
  accentCheck: { color: '#fff', fontSize: 14, fontWeight: '700' },
  accentNote: { ...typography.caption2 },
  // Storage
  storageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  statCol: { flex: 1, alignItems: 'center', gap: 4 },
  statValue: { ...typography.title3, color: C.text, fontWeight: '700' },
  statLabel: { ...typography.caption2, color: C.textTertiary },
  statDivider: { width: 1, height: 36, backgroundColor: C.separator },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  pickerSheet: {
    backgroundColor: C.bg2,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    paddingBottom: 40,
  },
  sheetHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: C.bg5, alignSelf: 'center', marginTop: 12, marginBottom: 12 },
  sheetTitle: { ...typography.headline, color: C.text, textAlign: 'center', paddingVertical: 8, paddingBottom: 12 },
  pickerRow: {
    paddingVertical: 16, paddingHorizontal: 28,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.separator,
  },
  pickerRowText: { ...typography.body, color: C.text },
  });
}