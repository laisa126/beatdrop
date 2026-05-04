/**
 * Local stub for react-native-get-music-info.
 * The real npm package no longer exists; MediaLibraryService.ts already
 * wraps this in try/catch and falls back to filename-based metadata.
 * This stub lets the build resolve without crashing at import time.
 */
const MusicInfo = {
  getMusicInfoAsync: async (_options) => null,
};

module.exports = MusicInfo;
module.exports.default = MusicInfo;
