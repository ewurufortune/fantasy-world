# Essential Popstar annual campaign

The story app was checkpointed on main at 19d2a87. The working branch is `feature/annual-strategy-campaign`.

## Separate presentation, shared simulation

Essential Popstar uses a React Native campaign interface built with its original GameButton, HomeButton, glossy icons, purple/gold gradients and character renderer. It does not embed Civic's webpage, navigation, styling, or DOM. Civic remains a separate project; the `strategy/` snapshot supplies the simulation.

`npm run build:strategy` produces `src/strategy/engine-runtime.js` and native portrait asset references. Only engine/data modules are included. The annual Lovelace scenario is selected at build time, without browser globals or runtime eval. Metro packages portraits and the map image as normal local assets.

## Mobile navigation

- City: compact resource strip, fixed map, selected place and two actions. No page scroll.
- People: one allegiance filter and compact group cards; roster and character details open in sheets.
- Tactics: searchable list, category chips, and a compact assignment sheet. Extra preparation and scheduling are collapsed by default.
- Milestones: concise annual cards; full requirements open on tap.
- Turn controls remain above the bottom tabs. Advancing time opens a short outcome list; each result has an info button for detail.
- Round info/help buttons hold biographies, support components, rules and forecast factors. The campaign menu holds policies, recent events, history-related controls, export, import and reset.

The city layout and institution positions follow the strategy map, with Popstar-styled pins and chrome. Source map art is reproducible with `node scripts/draw-strategy-map.cjs`.

## Annual rules

Six independent checkpoints are evaluated on days 90, 150, 210, 270, 330 and 365. These are provisional objectives. Requirements are checked after that day's actions resolve. Reaching them early does not lock in an award; missing one does not block another. Day 366 reopens the calendar. Groups, relationships, resources, competencies and ongoing assignments persist. All prior results remain in history.

Audience support is legitimacy only. Institutional and individual support retain the three components. No additional music-specific penalties were added.

## Persistence

The previous annual save format and storage locations are retained. Native uses Expo's document directory; web uses localStorage. Updates are serialized. Export uses the native share sheet or browser download; import accepts pasted annual JSON. Profile/appearance are stored separately. The player's profile detail uses the customized Rive character; other portraits remain the existing character assets.

## Validation

`npm run typecheck`, `npm test`, and `npm run test:strategy` cover existing tests and the annual engine. Runtime equivalence tests compare the native bundle with the source through dispatch, advancement and save restore. Browser checks cover phone-size map layout, info sheets, planning, dispatch, turn outcomes, and save restoration. Expo exports validate bundling for web/iOS/Android; physical iPhone execution still needs device testing.
