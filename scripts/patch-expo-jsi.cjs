// Work around ExpoModulesJSI/Xcode 27 nested xcodebuild false failure.
// https://github.com/expo/expo/issues/50311
const fs = require('node:fs');
const path = require('node:path');
const root = path.dirname(require.resolve('expo-modules-jsi/package.json'));
const file = path.join(root, 'apple/scripts/build-xcframework.sh');
const original = fs.readFileSync(file, 'utf8');
const patched = original.replace(/^\s*-quiet \\\r?\n/gm, '');
if (patched !== original) {
  fs.writeFileSync(file, patched);
  console.log('Applied ExpoModulesJSI Xcode build logging workaround.');
} else {
  console.log('ExpoModulesJSI build script already has no standalone -quiet flag.');
}
