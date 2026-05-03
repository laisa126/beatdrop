# BeatDrop 🎵

A full-featured music player for Android built with React Native 0.73.6. Local library playback, YouTube search, DJ crossfade mode, lyrics sync, and more — all in a Material 3-inspired dark/light UI.

---

## Features

### Library
- Scans device storage for audio files via `react-native-fs`
- Sort by title, artist, recently added, or duration
- Browse by **Songs**, **Albums**, **Artists**, **Playlists** tabs
- Liked tracks, play history (last 200), and persistent settings via MMKV

### Playback
- Full audio engine via `react-native-track-player`
- Shuffle, repeat (off / one / all), volume control
- Seek bar and volume slider with PanResponder
- Artwork-scale animation on play/pause
- Swipe-down to dismiss NowPlaying screen

### Now Playing
- Blurred artwork background, dynamic colour palette extracted from cover art
- Synced lyrics view (LRC format, local or fetched)
- Emoji reaction bar
- Heart / like toggle, queue shortcut, lyrics toggle
- Context menu (add to playlist, share, etc.)

### Mini Player
- Persistent pill above the tab bar
- **Swipe left → skip next, swipe right → skip prev** (60 px threshold, dampened spring)
- Animated progress bar with glowing playhead dot
- Adaptive blur for light/dark mode

### Queue
- "Now Playing" card + "Up Next" list
- **Long-press drag to reorder** — Reanimated spring physics shift neighbours live, floating overlay follows finger, commits via `reorderQueue()` on release
- Tap to jump to any track, ✕ to remove

### Playlists
- Create, rename, delete playlists (persisted in MMKV)
- **PlaylistDetailScreen** — 4-tile artwork mosaic, Play All + Shuffle CTAs, indexed track list
- **Add Tracks modal** — live-search your library and add in bulk
- Remove individual tracks with confirmation

### DJ Mode
- Dual-deck layout (Track A / Track B)
- Crossfader with configurable duration
- Beat sync, Auto Mix, Smart Queue toggles
- Energy arc selection (Warmup / Peak / Chill)

### Online Search
- YouTube search via `react-native-ytdl`
- Setup instructions shown when credentials are missing
- Stream or queue results directly

### Settings
- **Appearance** — system dark/light toggle (`Appearance.setColorScheme`), 6 accent colour swatches
- **Sleep Timer** — set 5 min–2 hr countdown with live display; cancel any time
- **EQ Presets** — 7 presets (Flat, Bass Boost, Treble, Vocal, Electronic, Acoustic, Loudness) with mini bar-chart preview
- **Storage stats** — track count, playlist count, estimated library size

---

## Architecture

```
src/
├── components/
│   ├── MiniPlayer.tsx        # Persistent playback bar w/ swipe gestures
│   ├── LyricsView.tsx        # Synced LRC renderer
│   ├── Waveform.tsx          # Animated waveform visualiser
│   └── icons/Icons.tsx       # SVG icon set
├── navigation/
│   └── AppNavigator.tsx      # Stack + Tab navigator, custom tab bar
├── screens/
│   ├── LibraryScreen.tsx     # Songs / Albums / Artists / Playlists tabs
│   ├── NowPlayingScreen.tsx  # Full-screen player
│   ├── QueueScreen.tsx       # Drag-to-reorder queue
│   ├── PlaylistDetailScreen.tsx
│   ├── DJModeScreen.tsx
│   ├── OnlineSearchScreen.tsx
│   ├── SettingsScreen.tsx
│   └── SplashScreen.tsx
├── services/
│   ├── PlayerService.ts      # TrackPlayer wrapper + sleep timer + crossfade
│   ├── MediaLibraryService.ts
│   ├── YoutubeService.ts
│   ├── LyricsService.ts
│   └── BPMService.ts
├── store/
│   └── useStore.ts           # Zustand store, MMKV persistence
├── theme/
│   └── theme.ts              # Dark + light palettes, useAppColors() hook
└── utils/
    ├── colorExtractor.ts     # Dynamic palette from artwork
    └── lrcParser.ts
```

**State management:** Zustand with MMKV persistence (liked tracks, repeat/shuffle, volume, sort mode, playlists, play history).

**Theming:** `useAppColors()` hook returns the correct palette for the system colour scheme. All screens are light/dark aware.

---

## Tech Stack

| Package | Version | Purpose |
|---|---|---|
| react-native | 0.73.6 | Framework |
| react-native-track-player | 4.1.2 | Audio engine |
| zustand | ^5.0.12 | State management |
| react-native-mmkv | 2.12.2 | Persistent storage |
| react-native-reanimated | 3.6.3 | Animations |
| react-native-gesture-handler | 2.12.1 | Gestures |
| @react-navigation/native | ^6.1.18 | Navigation |
| @shopify/flash-list | 1.6.3 | Performant lists |
| react-native-fast-image | 8.6.3 | Image caching |
| react-native-linear-gradient | 2.8.3 | Gradients |
| react-native-fs | 2.20.0 | File system |
| react-native-ytdl | ^4.8.3 | YouTube streaming |
| react-native-svg | 14.1.0 | Icons |
| @react-native-community/blur | 4.4.1 | Blur effects |
| music-tempo | ^1.0.3 | BPM detection |
| axios | ^1.15.2 | HTTP |

---

## Getting Started

### Prerequisites
- Node 18+
- JDK 17
- Android SDK (API 33+)
- A physical Android device or emulator

### Install

```bash
git clone https://github.com/laisa126/beatdrop.git
cd beatdrop
npm install
```

### Run

```bash
# Start Metro
npm start

# In a separate terminal
npm run android
```

### Build release APK

```bash
cd android && ./gradlew assembleRelease
# Output: android/app/build/outputs/apk/release/app-release.apk
```

---

## Gradle

- Gradle wrapper: **8.6**
- Android Gradle Plugin: via `@react-native/gradle-plugin 0.73.5`
- Target SDK: 33 · Min SDK: 24

---

## Known Limitations

- **EQ** — presets are UI-only; full per-band EQ requires a native audio module not included
- **YouTube streaming** — depends on `react-native-ytdl`; may break if YouTube changes its API
- **Accent colour picker** — selection is persisted in component state; applying it globally requires a native theme binding on next launch
- **iOS** — untested; the project is Android-focused

---

## Session History

| Session | Changes |
|---|---|
| 1 | Gradle 8.1.1 → 8.6, react-native-ytdl ^2.1.4 → ^4.8.3 |
| 2 | `useAppColors()` hook, dark/light palettes in `theme.ts` |
| 3 | Tab bar redesign — labels + pill active state |
| 4 | YouTube search error UX + setup instructions |
| 5 | MiniPlayer swipe-to-skip, PlaylistDetailScreen, QueueScreen drag-to-reorder, Settings appearance section |
