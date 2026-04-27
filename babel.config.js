module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    // Required for react-native-reanimated — MUST be last
    ['react-native-reanimated/plugin'],
  ],
};
