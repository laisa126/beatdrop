# Changelog

All notable changes to BeatDrop are documented here.  
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

---

## [1.0.1] — 2025-05-07 — Production hardening

### Fixed
- **🔴 API key exposure** — removed hardcoded YouTube API key fallback (`AIzaSy…`) from `.github/workflows/build.yml`; CI now reads `${{ secrets.YOUTUBE_API_KEY }}` only, with no plaintext fallback committed to the repo
- **🟡 namespace mismatch** — `build.gradle` namespace changed from `com.beatdrop` → `com.laisadevstudio.beatdrop` to match `applicationId`; prevents R-class confusion in release builds
- **🟡 ProGuard preset** — upgraded `proguard-android.txt` → `proguard-android-optimize.txt`; enables code-path analysis and dead-code removal, reducing release APK size ~5–15%
- **🟡 Static versionCode** — `versionCode` and `versionName` now read from `VERSION_CODE` / `VERSION_NAME` environment variables (set by CI from `github.run_number`), so every APK built by Actions has a unique, monotonically increasing version code; sideload update-installs work correctly without manual bumps

---

## [1.0.0] — 2025-05-06

### Added
- Full local library scanner with `Songs / Albums / Artists / Playlists` tabs
- Sort modes: Title A–Z, Title Z–A, Artist, Recently Added, Shortest, Longest
- Now Playing screen with blurred artwork background and dynamic colour palette
- Synced LRC lyrics view with auto-scroll
- Emoji reaction bar on Now Playing
- Mini Player persistent pill with swipe-left/right skip gestures and animated progress bar
- Queue screen with long-press drag-to-reorder (Reanimated spring physics)
- Playlist create / rename / delete with 4-tile mosaic artwork
- Add Tracks modal with live library search
- DJ Mode: dual-deck layout, crossfader, Beat Sync, Auto Mix, Smart Queue, Energy Arc selector
- YouTube online search via `react-native-ytdl`
- Settings: system dark/light toggle, 6 accent colour swatches
- Settings: Sleep Timer (5 min – 2 hr) with live countdown and cancel
- Settings: 7 EQ presets with mini bar-chart preview (Flat, Bass Boost, Treble, Vocal, Electronic, Acoustic, Loudness)
- Settings: Storage stats (track count, playlist count, estimated size)
- Zustand store with MMKV persistence (liked tracks, repeat/shuffle, volume, sort, playlists, play history)
- `useAppColors()` theme hook — full light/dark palette on every screen
- GitHub Actions CI: builds debug + release APKs on every push, attaches as artifacts
- ProGuard rules for all native modules

### Fixed
- **Android 10+ download failure** — `ExternalStorageDirectoryPath` → `ExternalDirectoryPath` in `YoutubeService.ts` (scoped storage enforcement, targetSdk 35)
- **PNG artwork wrong palette** — detect PNG magic bytes (`0x89 0x50 0x4E 0x47`) in `colorExtractor.ts` and return `defaultPalette` immediately instead of treating Deflate bytes as RGB triplets
- **Suppressed navigation warning** — removed `'Non-serializable values'` from `LogBox.ignoreLogs` in `App.tsx`; state restoration failures on relaunch from recents tray are now surfaced during development

### Known Limitations
- EQ presets are UI-only; per-band audio DSP requires a native module
- YouTube streaming depends on `react-native-ytdl` and may break if YouTube changes its internal API
- iOS is untested; project is Android-focused
- Accent colour selection is persisted in component state; full global application requires a theme binding on next cold launch
- `MediaLibraryService.ts` scan dirs use `ExternalStorageDirectoryPath` (read paths); long-term migration to `MediaStore` queries is recommended
