<div align="center">

![BeatDrop Banner](assets/banner.svg)

<br/>

[![Build](https://github.com/laisa126/beatdrop/actions/workflows/build.yml/badge.svg)](https://github.com/laisa126/beatdrop/actions/workflows/build.yml)
[![React Native](https://img.shields.io/badge/React%20Native-0.73.6-61dafb?logo=react&logoColor=white)](https://reactnative.dev)
[![Platform](https://img.shields.io/badge/Platform-Android%207%2B-3ddc84?logo=android&logoColor=white)](https://developer.android.com)
[![License](https://img.shields.io/badge/License-MIT-BF5AF2)](LICENSE)
[![Made by laisadevstudios](https://img.shields.io/badge/Made%20by-laisadevstudios-BF5AF2?logo=vercel&logoColor=white)](https://laisadevstudio.vercel.app)

**A full-featured, dark-first Android music player built with React Native.**  
Local library · YouTube search · DJ crossfade · Synced lyrics · Dynamic artwork theming.

[Download APK](#-download) · [Features](#-features) · [Getting Started](#-getting-started) · [Architecture](#-architecture) · [Built by laisadevstudios](https://laisadevstudio.vercel.app)

</div>

---

## 📸 Screenshots

<div align="center">
<table>
  <tr>
    <td align="center"><img src="assets/screenshots/01_library.svg" width="195" alt="Library"/><br/><sub><b>Library</b></sub></td>
    <td align="center"><img src="assets/screenshots/02_nowplaying.svg" width="195" alt="Now Playing"/><br/><sub><b>Now Playing</b></sub></td>
    <td align="center"><img src="assets/screenshots/03_queue.svg" width="195" alt="Queue"/><br/><sub><b>Queue</b></sub></td>
    <td align="center"><img src="assets/screenshots/04_djmode.svg" width="195" alt="DJ Mode"/><br/><sub><b>DJ Mode</b></sub></td>
    <td align="center"><img src="assets/screenshots/05_settings.svg" width="195" alt="Settings"/><br/><sub><b>Settings</b></sub></td>
  </tr>
</table>
</div>

---

## ✨ Features

### 🎵 Library
- **Scans device storage** for `mp3`, `flac`, `aac`, `ogg`, `wav`, `m4a`, `opus`, `wma` files via `react-native-fs`
- Browse by **Songs**, **Albums**, **Artists**, **Playlists** tabs
- Sort by Title A–Z / Z–A, Artist, Recently Added, Shortest, Longest
- Liked tracks ❤️, play history (last 200), and persistent settings via MMKV
- Pull-to-refresh rescan with permission handling for Android 10–13+

### ▶️ Playback
- Full audio engine via `react-native-track-player` with background playback
- Shuffle, Repeat Off / One / All, volume control
- Seek bar and volume slider with `PanResponder`
- Artwork scale animation on play/pause
- Swipe-down to dismiss Now Playing screen
- Sleep timer — 5 min to 2 hr, live countdown, cancel any time

### 🎨 Now Playing
- **Blurred artwork background** with dynamic colour palette extracted from cover art
- Dynamic tint applied to seek bar, background gradient, and accent elements
- **Synced lyrics** — LRC format, local file or fetched remotely, auto-scroll
- Emoji reaction bar 🔥💜🎶✨💫❤️🎧
- Heart / like toggle, queue shortcut, lyrics toggle
- Context menu: add to playlist, share, view album

### 🎛 Mini Player
- Persistent pill above the tab bar — always accessible
- **Swipe left → skip next, swipe right → skip prev** (60 px threshold, dampened spring)
- Animated progress bar with glowing playhead dot
- Adaptive blur for light/dark mode

### 📋 Queue
- "Now Playing" card + "Up Next" list
- **Long-press drag to reorder** — Reanimated spring physics shift neighbours live, floating overlay follows finger, commits via `reorderQueue()` on release
- Tap any track to jump, ✕ to remove

### 📁 Playlists
- Create, rename, delete playlists (persisted in MMKV)
- **PlaylistDetailScreen** — 4-tile artwork mosaic, Play All + Shuffle CTAs
- **Add Tracks modal** — live-search the library, add in bulk
- Remove individual tracks with confirmation

### 🎚 DJ Mode
- Dual-deck layout (Track A / Track B) with vinyl platter UI
- **Crossfader** with configurable transition duration (1 s – 30 s)
- Beat Sync, Auto Mix, Smart Queue toggles
- Energy Arc selector: Warmup / Peak / Chill
- Real-time BPM display on each deck

### 🔍 Online Search
- YouTube search via `react-native-ytdl`
- Stream or queue results directly — no download required
- Setup instructions shown when API credentials are missing

### ⚙️ Settings
- **Appearance** — system dark/light toggle, 6 accent colour swatches (Purple, Blue, Green, Orange, Red, Pink)
- **Sleep Timer** — countdown with live display, cancel button
- **EQ Presets** — 7 presets with mini bar-chart preview: Flat, Bass Boost, Treble, Vocal, Electronic, Acoustic, Loudness
- **Storage stats** — track count, playlist count, estimated library size

---

## 📥 Download

> APKs are built automatically on every push to `main` by GitHub Actions.

| Build | Link |
|-------|------|
| **Debug APK** | [Actions → Latest run → `BeatDrop-Debug-APK`](https://github.com/laisa126/beatdrop/actions/workflows/build.yml) |
| **Release APK** | [Actions → Latest run → `BeatDrop-Release-APK`](https://github.com/laisa126/beatdrop/actions/workflows/build.yml) |

To sideload: enable **Install unknown apps** for your file manager in Android Settings → Apps.

---

## 🚀 Getting Started

### Prerequisites

| Tool | Version |
|------|---------|
| Node.js | 18+ |
| JDK | 17 |
| Android SDK | API 33+ (targetSdk 35) |
| Android device / emulator | API 24+ (Android 7.0+) |
| npm | 9+ |

### 1. Clone & install

```bash
git clone https://github.com/laisa126/beatdrop.git
cd beatdrop
npm install
```

### 2. Configure YouTube API (optional)

Online search requires a YouTube Data API v3 key:

```bash
cp .env.example .env
# Edit .env and set YOUTUBE_API_KEY=your_key_here
```

Get a free key at [console.cloud.google.com](https://console.cloud.google.com) → Enable **YouTube Data API v3** → Create credentials → API key.

Without a key the app works fully for local library playback; the Online Search tab shows setup instructions.

### 3. Run in development

```bash
# Terminal 1 — start Metro bundler
npm start

# Terminal 2 — build and install on connected device/emulator
npm run android
```

### 4. Build a release APK

```bash
cd android
./gradlew assembleRelease
# Output: android/app/build/outputs/apk/release/app-release.apk
```

For a signed release build, set these in `~/.gradle/gradle.properties`:

```properties
MYAPP_UPLOAD_STORE_FILE=beatdrop-release.keystore
MYAPP_UPLOAD_STORE_PASSWORD=your_store_password
MYAPP_UPLOAD_KEY_ALIAS=beatdrop
MYAPP_UPLOAD_KEY_PASSWORD=your_key_password
```

---

## 🗂 Architecture

```
beatdrop/
├── App.tsx                          # Root: splash gate, GestureHandler, SafeArea, player setup
├── index.js                         # Entry point
├── android/                         # Native Android project
│   └── app/
│       ├── build.gradle             # applicationId com.laisadevstudio.beatdrop, minSdk 24, targetSdk 35
│       ├── proguard-rules.pro       # Keep rules for all native modules
│       └── src/main/AndroidManifest.xml
├── src/
│   ├── components/
│   │   ├── MiniPlayer.tsx           # Persistent pill — swipe gestures, animated progress bar
│   │   ├── LyricsView.tsx           # Synced LRC renderer with auto-scroll
│   │   ├── Waveform.tsx             # Animated waveform visualiser
│   │   ├── TextInputModal.tsx       # Reusable rename/create modal
│   │   └── icons/Icons.tsx          # Full SVG icon set
│   ├── navigation/
│   │   └── AppNavigator.tsx         # Stack + Tab navigator, BlurView tab bar, spring transitions
│   ├── screens/
│   │   ├── LibraryScreen.tsx        # Songs / Albums / Artists / Playlists, sort, create playlist
│   │   ├── NowPlayingScreen.tsx     # Full-screen player, lyrics, emoji bar, context menu
│   │   ├── QueueScreen.tsx          # Drag-to-reorder queue (Reanimated)
│   │   ├── PlaylistDetailScreen.tsx # Mosaic artwork, Play All, Add Tracks modal
│   │   ├── DJModeScreen.tsx         # Dual-deck, crossfader, Beat Sync, Energy Arc
│   │   ├── OnlineSearchScreen.tsx   # YouTube search + stream
│   │   ├── SettingsScreen.tsx       # Appearance, sleep timer, EQ presets, storage stats
│   │   ├── OtherScreens.tsx         # Search + Radio placeholder screens
│   │   └── SplashScreen.tsx         # Animated splash with logo
│   ├── services/
│   │   ├── PlayerService.ts         # TrackPlayer wrapper, sleep timer, crossfade engine
│   │   ├── MediaLibraryService.ts   # Storage scan, permission handling, jsmediatags metadata
│   │   ├── YoutubeService.ts        # YouTube search + YTDL stream URL resolver
│   │   ├── LyricsService.ts         # Local LRC loader + remote lyrics fetch
│   │   └── BPMService.ts            # music-tempo BPM detection
│   ├── store/
│   │   └── useStore.ts              # Zustand store with MMKV persistence
│   ├── theme/
│   │   └── theme.ts                 # Dark + light palettes, useAppColors() hook, typography, spacing
│   └── utils/
│       ├── colorExtractor.ts        # Dynamic palette from JPEG artwork (PNG guard included)
│       └── lrcParser.ts             # LRC timestamp parser
├── assets/
│   ├── banner.svg                   # README hero banner
│   └── screenshots/                 # SVG screen mockups (01–05)
├── .github/workflows/build.yml      # CI: debug + release APK on every push
├── .env.example                     # YouTube API key template
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE                          # MIT
└── SECURITY.md
```

### State management

**Zustand** with **MMKV** persistence. The store (`useStore.ts`) owns:

| Key | Type | Persisted |
|-----|------|-----------|
| `tracks` | `Track[]` | No (rescanned on launch) |
| `currentTrack` | `Track \| null` | No |
| `queue` | `Track[]` | No |
| `playlists` | `Playlist[]` | ✅ Yes |
| `likedIds` | `Set<string>` | ✅ Yes |
| `playHistory` | `string[]` (last 200) | ✅ Yes |
| `sortMode` | `SortMode` | ✅ Yes |
| `repeat` | `'off' \| 'one' \| 'all'` | ✅ Yes |
| `shuffle` | `boolean` | ✅ Yes |
| `volume` | `number` | ✅ Yes |
| `palette` | `DynamicPalette` | No |

### Theming

`useAppColors()` returns `darkColors` or `lightColors` based on `useColorScheme()`. All screens, components, and the navigator are light/dark aware. Default accent is `#BF5AF2` (dark) / `#9B3DD6` (light), overridable in Settings.

---

## 📦 Tech Stack

| Package | Version | Purpose |
|---------|---------|---------|
| `react-native` | 0.73.6 | Framework |
| `react-native-track-player` | 4.1.2 | Audio engine + background playback |
| `zustand` | ^5.0.12 | State management |
| `react-native-mmkv` | 2.12.2 | Persistent key-value storage |
| `react-native-reanimated` | 3.6.3 | Spring animations (queue drag, mini player) |
| `react-native-gesture-handler` | 2.12.1 | Swipe + long-press gestures |
| `@react-navigation/native` | ^6.1.18 | Navigation |
| `@react-navigation/bottom-tabs` | ^6.6.1 | Tab bar |
| `@react-navigation/stack` | ^6.4.1 | Stack navigator (slide-up transitions) |
| `@shopify/flash-list` | 1.6.3 | Performant virtualised lists |
| `react-native-fast-image` | 8.6.3 | Cached artwork images |
| `react-native-linear-gradient` | 2.8.3 | Gradients |
| `react-native-fs` | 2.20.0 | File system access + downloads |
| `react-native-ytdl` | ^4.8.3 | YouTube stream URL resolution |
| `react-native-svg` | 14.1.0 | Icon set |
| `@react-native-community/blur` | 4.4.1 | Tab bar + mini player blur |
| `react-native-haptic-feedback` | 3.0.0 | Touch feedback |
| `react-native-safe-area-context` | 4.10.9 | Safe area insets |
| `react-native-screens` | 3.28.0 | Native screen containers |
| `music-tempo` | ^1.0.3 | BPM detection |
| `jsmediatags` | * | Audio file metadata |
| `axios` | ^1.15.2 | HTTP requests |

**Build toolchain:** Gradle 8.6 · AGP via `@react-native/gradle-plugin 0.73.5` · Hermes JS engine · JDK 17 · Kotlin · minSdk 24 · targetSdk 35

---

## 🔐 Permissions

| Permission | Why |
|-----------|-----|
| `READ_EXTERNAL_STORAGE` (maxSdk 32) | Read audio files on Android 7–12 |
| `READ_MEDIA_AUDIO` | Read audio files on Android 13+ |
| `INTERNET` | YouTube search, remote lyrics fetch |
| `FOREGROUND_SERVICE` + `FOREGROUND_SERVICE_MEDIA_PLAYBACK` | Background audio playback |
| `WAKE_LOCK` | Keep CPU awake during playback |
| `RECEIVE_BOOT_COMPLETED` | Restore playback state after reboot |
| `POST_NOTIFICATIONS` | Media notification on Android 13+ |

---

## ⚠️ Known Limitations

| Area | Detail |
|------|--------|
| **EQ** | Presets are UI-only; full per-band DSP requires a native audio module |
| **YouTube streaming** | Depends on `react-native-ytdl`; may break if YouTube changes its internal API |
| **Accent colour** | Selection persisted in component state; applying globally requires a native theme binding on next cold launch |
| **iOS** | Untested; project is Android-focused |
| **Music scan dirs** | `MediaLibraryService.ts` uses `ExternalStorageDirectoryPath` for read-only scan paths — valid on current Android versions but long-term migration to `MediaStore` queries is recommended |

---

## 🤝 Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Bug reports and focused PRs are welcome.

---

## 🔒 Security

See [SECURITY.md](SECURITY.md) for the vulnerability reporting policy.

---

## 📋 Changelog

See [CHANGELOG.md](CHANGELOG.md) for a full version history.

---

## 📄 License

[MIT](LICENSE) © 2025 [laisadevstudios](https://laisadevstudio.vercel.app)

---

<div align="center">

Built with ♪ by **[laisadevstudios](https://laisadevstudio.vercel.app)**

</div>
