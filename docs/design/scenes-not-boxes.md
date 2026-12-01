# Moments are scenes, never small boxes

Fortune's standing rule (2026-11-30): everything that happens to the player should be tasteful, epic and cinematic.
A moment that matters plays as a scene, with the character on screen, lighting, named people and weight. It is never
a small strip of text with a button the player can press without thinking.

## What this means in practice

- **Something happens to you, it plays as a scene.** Controversies, call-outs, raids, milestones, events opening,
  suspensions ending: each one is a full-screen moment (the stream frame, an X post, a news report, a story) before
  any numbers. The existing pieces to reuse are the awkward-moment scene (`strategy/stream-moments.js`,
  `src/classic/StreamMoment.tsx`) and the weekly showcase (`strategy/classic-stream-showcase.js`,
  `src/classic/WeeklyShowcase.tsx`, `src/classic/frames/showcase-plans.ts`).
- **A decision is two opposite choices, inside the scene.** Exactly two answers that pull hard in opposite directions,
  no safe middle option, each with its own reaction (what happened, chat's take, what it did to your numbers). Never a
  row of buttons on a tab page, and never a one-line toast as the result.
- **No alert strips or info boxes on the Live tab.** The Live tab is a picture and a handful of numbers. Something only
  shows there when it is real (the rival card only appears when someone has actually called you out). Reference
  information (rankings, top streams, deals, events) lives in the platform apps (`src/classic/vice/PlatformApp.tsx`).
- **Specific names.** Every scene names real outlets, shows, brands, places and people (Dexerto, DramaAlert, Miami New
  Times, Secretlab, G FUEL), or a named NPC. Never "a streamer", "a brand" or "a news site".

## History

The Live tab's first version (Nov 29, PR 6) had a red Controversy strip with Address and Go dark buttons and a toast
for the result. It was built before the scene system existed and was never converted, and Fortune rejected it. It was
replaced by the controversy scenes in `stream-moments.js` (`CONTROVERSIES`), and the rival buttons by the two-choice
call-out scene.
