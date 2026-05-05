const path = require('path');
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

const defaultConfig = getDefaultConfig(__dirname);
const { assetExts, sourceExts } = defaultConfig.resolver;

/**
 * react-native-ytdl ships its top-level index.js as ESM (import/export).
 * Metro by default skips transpiling node_modules, so we must whitelist it
 * alongside the packages React Native already whitelists.
 */
const defaultTransformIgnore =
  defaultConfig.transformer?.transformIgnorePatterns?.[0] ??
  'node_modules/(?!(react-native|@react-native|@react-navigation)/).*';

// Extract the existing whitelist from the default pattern and add react-native-ytdl
const whitelistMatch = defaultTransformIgnore.match(/\(\?!\((.+?)\)\)/);
const existingWhitelist = whitelistMatch ? whitelistMatch[1] : 'react-native|@react-native|@react-navigation';
const newWhitelist = existingWhitelist + '|react-native-ytdl';

const config = {
  transformer: {
    babelTransformerPath: require.resolve('react-native-svg-transformer'),
    transformIgnorePatterns: [
      `node_modules/(?!(${newWhitelist})/).*`,
    ],
  },
  resolver: {
    assetExts: assetExts.filter((ext) => ext !== 'svg'),
    sourceExts: [...sourceExts, 'svg'],
    // expo-modules-core is required by react-native-image-colors but this
    // is a bare RN project. Redirect to a local stub so Metro can bundle it.
    extraNodeModules: {
      'expo-modules-core': path.resolve(__dirname, 'stubs/expo-modules-core.js'),
    },
  },
};

module.exports = mergeConfig(defaultConfig, config);
