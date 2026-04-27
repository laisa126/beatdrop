const path = require('path');
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

const defaultConfig = getDefaultConfig(__dirname);
const { assetExts, sourceExts } = defaultConfig.resolver;

const config = {
  transformer: {
    babelTransformerPath: require.resolve('react-native-svg-transformer'),
  },
  resolver: {
    assetExts: assetExts.filter((ext) => ext !== 'svg'),
    sourceExts: [...sourceExts, 'svg'],
    // expo-modules-core is required by react-native-image-colors@2.6 but this
    // is a bare RN project. Redirect to a local stub so Metro can bundle it.
    extraNodeModules: {
      'expo-modules-core': path.resolve(__dirname, 'stubs/expo-modules-core.js'),
    },
  },
};

module.exports = mergeConfig(defaultConfig, config);
