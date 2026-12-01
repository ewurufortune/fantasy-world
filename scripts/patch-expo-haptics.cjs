// SDK 58's expo-haptics package can omit the Android publication version.
// Expo's settings plugin requires it before Gradle can register projects.
const fs = require('node:fs');
const path = require('node:path');
const packageFile = require.resolve('expo-haptics/package.json');
const root = path.dirname(packageFile);
const { version } = JSON.parse(fs.readFileSync(packageFile, 'utf8'));
const configFile = path.join(root, 'expo-module.config.json');
const config = JSON.parse(fs.readFileSync(configFile, 'utf8'));
const publication = config.android?.publication;

if (publication && !publication.version) {
  const artifact = path.join(root, publication.repository,
    ...publication.groupId.split('.'), publication.artifactId, version,
    `${publication.artifactId}-${version}.pom`);
  if (!fs.existsSync(artifact)) {
    throw new Error(`Cannot repair expo-haptics publication: missing ${artifact}`);
  }
  publication.version = version;
  fs.writeFileSync(configFile, `${JSON.stringify(config, null, 2)}\n`);
  console.log(`Repaired expo-haptics Android publication version (${version}).`);
}
