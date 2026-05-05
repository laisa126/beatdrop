module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    // Injects process.env.* values from .env at bundle time
    ['transform-inline-environment-variables', {
      include: [
        'YOUTUBE_API_KEY',
        'MUSIXMATCH_API_KEY',
      ],
    }],
    // Required for react-native-reanimated — MUST be last
    ['react-native-reanimated/plugin'],
  ],
};
