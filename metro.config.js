const { getDefaultConfig } = require('expo/metro-config');
const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('riv', 'wasm', 'txt');
// Keep the older Intel development machine responsive while bundling.
config.maxWorkers = 2;
module.exports = config;
