# Going Live (Streamer Life)

A streamer life sim in the Essential Popstar / Vice City family. There are no releases: you go somewhere on the map of
Miami and do something there, and that action is the stream. Each stream brings viewers, followers (Twitch or
YouTube), clips, tips and the usual Fame / Celebrity / Star quality XP and opportunities. Follower milestones open new
actions and events; the top is the Streamer Awards every December.

```sh
cd ~/CodeForge/streamer-life
npm install
npx expo start -c        # Expo Go on your phone
npm run web              # browser preview
```

Where things live:
- `strategy/classic-stream.js`: the streaming loop, platforms, milestones, events and rankings.
- `strategy/classic-data/vice-city.js`: actions at the shared places, event actions and every opportunity.
- `strategy/classic-cities.js` (`VICECITY`): Miami's own places and their actions. The internal city id is still `vicecity`.
- `strategy/classic-data/vice-people.js`: the made-up streamers, creators and locals.
- `strategy/classic-pelicans.js`: the Streamer Awards.
- `strategy/classic-stream-big.js`: the Big Stream (Streamer Life's release): plan a format, guest and sponsor, build hype, and see the night land on the week's Most-Watched Streams chart.
- `strategy/classic-stream-deals.js`: how opportunities turn out (fight results, tournament placings, brand jobs, platform contracts, collabs that go great or start a beef, clips that blow up).
- `strategy/classic-stream-rivals.js`: rivals who call you out (clap back, make up, or pass them) and dealing with a controversy (address it live or go dark).
- Wild actions can go viral, or get you suspended or in a controversy (`classic-stream.js`), and every event comes back each year in its month, bigger.
- Web preview of the Live tab: `npm run web`, then open `?live=1`, `?live=plan` or `?live=heat`.
- `src/classic/vice/StreamHub.tsx` (Live tab) and `src/classic/vice/LedgerApp.tsx` (Rankings).
- `docs/store/`: store listing draft, privacy policy and the pre-submission checklist.

For iPhone testing, install the current Expo Go from the App Store, connect the phone and Mac to the same Wi-Fi, and run `npm start` (or `npm run start:lan`). Scan the QR code with the iPhone Camera. Allow Expo Go access to the local network when prompted. Node 22.13+ is required. The Rive renderer uses bundled Canvas assets in WebView, which is included in Expo Go; no custom Rive native module is required.

Use `npm run start:dev-client` only with a matching SDK 58 custom development build. The existing SDK 50 simulator app cannot connect to this upgraded server.

`assets/character/episodes.riv` is the supplied export, unchanged. `src/controls.json` maps 49 appearance Data controls. `src/character.mjs` maps storyAction 0 (reset) and 1–28 (animations), followed by the playStoryAction trigger. Native and web adapters bind independent ViewModel instances for each character.

The original home and chapter-selection screens, chapter dialogue, scene backgrounds, icons and source artwork are retained. The practice character, old input/weapon/movement controls, legacy Rive patch and asset plugin were replaced by the Data-based editor and runtime.

Check with `npm run typecheck`, `npm test`, `npm run test:rive`, and `npx expo export --platform web --platform ios --platform android`. Headless Rive tests check Data properties and numeric selections, not visual appearance. Device execution is not yet verified.

[Expo SDK upgrade guide](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/) · [Rive Expo setup](https://rive.app/docs/runtimes/react-native/adding-rive-to-expo)

The current asset comes from `episodes (1).riv`. The editor shows contextual shoulder/arm and thigh/shin type-and-texture selectors, one linked shoe selector (including Canvas), and automatically switches hair sets. `node scripts/check-appearance-render.mjs` checks actual runtime image draw calls for brown legs, footwear, and female tops using placeholder textures.

Installed `episodes (4).riv`: Glasses and Hats are separate controls and can be worn together. This export also includes the latest shin/head edge adjustments and layer-order fixes.

## iOS compatibility

The app targets Expo SDK 58 preview / React Native 0.88 RC for current Expo Go. Xcode 15.2 cannot compile this SDK; native builds require a compatible newer toolchain or EAS Build. It uses a bundled Rive Canvas renderer inside a transparent WebView, preserving the current `.riv` data controls. The runtime JS, WASM and character are copied into a shared local cache; installed builds do not rely on a CDN. Web retains its existing React Canvas integration.

For Expo Go, run `npm install`, then `npm start`; no native build is needed. For a custom native build on a supported toolchain, preserve any native customizations and regenerate the old SDK 50 native folders with `npx expo prebuild --clean` before compiling. CocoaPods needs `LANG=en_US.UTF-8`. Do not run an old native app against a different Expo/React Native major version. Rebuild when native dependencies change.

When updating @rive-app/react-canvas, run `npm run sync:rive-runtime` and verify both platforms. The renderer bridge is covered by `npm test`; simulator rendering still needs a native smoke check. Several simultaneous characters use separate WebViews, so device performance should be checked before increasing cast size.

SDK 58 is currently installed from Expo’s preview release to match the SDK 58 Expo Go on the user’s iPhone. This is intentional; do not downgrade to SDK 57 solely because npm labels it latest.
