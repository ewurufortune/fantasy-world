# Expo compatibility

The user explicitly requested an upgrade for the current Expo Go on their physical iPhone.
Use stable Expo SDK 58 (currently 58.0.21) / React Native 0.88.1 to match the user’s installed Expo Go. Follow the Node engine range in package.json. `npm start` launches Expo Go.
Do not restore the old SDK 50 pin for Xcode 15.2. That toolchain cannot build this upgraded native app; use a compatible newer toolchain or EAS for custom development builds. The existing ignored ios/ directory is from the old SDK and must be regenerated before a new native build.

The native character uses react-native-webview and bundled Rive canvas runtime assets; the web character uses @rive-app/react-canvas. Preserve data binding and seated/standing animation behavior in both.

Existing filesystem operations use `expo-file-system/legacy`. Keep that import until those operations are migrated to the new API.

# Story writing
Before drafting or revising Story Mode dialogue, read `docs/ideas/dialogue-guide.md` and the relevant idea in `docs/ideas/README.md`. These record the user-approved dialogue style and story constraints. The ideas index records which drafts have playable Story Mode quests.

# Scenes, not boxes
Anything that happens to the player plays as a cinematic scene, and a decision is exactly two opposite choices inside that scene. Never add alert strips, small info boxes or offhand buttons to the Live tab. Read `docs/design/scenes-not-boxes.md` before building any new mechanic, event or outcome.
