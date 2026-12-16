# Fantasy World

A fantasy life sim built on the Essential Popstar 2 Classic engine. You arrive in Bree with a sword, a room above The
Prancing Pony and nobody who knows your name. Ride somewhere on the map of the Realms and do a deed there: each deed
brings onlookers, bannermen, tribute in gold and the usual Fame / Celebrity / Star quality, and the bards carry it to
the other realms. Bannermen milestones open new deeds and great events; the top is the Tourney of the Hand at King's
Landing every December. The world, cast and rules are in `docs/world.md`; the store listing is in `docs/store/`.

```sh
cd ~/CodeForge/fantasy-world
npm install
npx expo start -c        # Expo Go on your phone
npm run web              # browser preview
```

Where things live (several file and id names are still the template's, kept so saves and tests keep working; the
Realms' internal city id is `vicecity`):
- `strategy/classic-stream.js`: the deed loop, realms (Westeros, Middle-earth, the Continent), milestones, great events and the Hall of Heroes.
- `strategy/classic-data/vice-city.js`: deeds at the shared places, event deeds and every offer.
- `strategy/classic-cities.js` (`VICECITY`): the Realms' own places and their deeds.
- `strategy/classic-data/vice-people.js`: the cast and the made-up locals.
- `strategy/classic-pelicans.js`: the Tourney of the Hand.
- `strategy/classic-stream-big.js`: the Great Quest: pick the quest, a companion and a patron house, spread the rumour, and see it land on the Bards' Board.
- `strategy/classic-stream-deals.js`: how offers turn out.
- `strategy/classic-stream-rivals.js`: rivals who call you out, and scandals.
- `src/classic/vice/StreamHub.tsx` (Deeds tab) and `src/classic/vice/LedgerApp.tsx` (Hall of Heroes).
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
