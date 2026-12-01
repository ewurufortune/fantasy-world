// Marks hardware features Android infers from the app as optional, so Google Play
// does not hide the game from devices without them. The game still runs portrait:
// a portrait-locked activity makes Play assume android.hardware.screen.portrait is
// required, and the ad SDKs' wifi permissions make it assume android.hardware.wifi.
const {withAndroidManifest} = require('@expo/config-plugins');

const FEATURES = ['android.hardware.screen.portrait', 'android.hardware.wifi'];

module.exports = function withOptionalHardwareFeatures(config) {
  return withAndroidManifest(config, config => {
    const manifest = config.modResults.manifest;
    const features = (manifest['uses-feature'] || []).filter(f => !FEATURES.includes(f.$['android:name']));
    for (const name of FEATURES) {
      features.push({$: {'android:name': name, 'android:required': 'false'}});
    }
    manifest['uses-feature'] = features;
    return config;
  });
};
