# Career Paths

Seventeen career stories a Classic player can live, taken from `musician-career-timelines.xlsx` (Fortune's sheet:
17 archetypes, 423 steps). Each path has chapters (the sheet's stages) and goals that tick by themselves from what the
player does. Bad moves from the sheet are **Scars**: optional, they tick when they happen and never block a path.
Approved plan: [Career path achievements: recommendations](https://claude.ai/artifact/HQzYHpzF3UDse71k3kCuCH).

| File | Purpose |
|------|---------|
| `strategy/classic-path-log.js` | `logPath` / `pathCount` for moments the save doesn't otherwise keep, and the feature switches (`featureOn`). |
| `strategy/classic-paths.js` | The engine: checks goals, ticks them, chapter and path rewards, focus path, titles. |
| `strategy/classic-data/career-paths.js` | The 17 paths: names, chapters, goals, scars and their checks. |
| `src/classic/CareerPaths.tsx` | The Career Paths screen (Career tab) and the chapter/path moments. |
| `src/classic/ClassicOrigin.tsx` | The backstory and starting-age step after the character customizer. |

## How goals are checked

A goal's check reads the save: `s.packages.released`, chart peaks, certifications, `s.player.awards`, owned items,
`s.star.love`, `s.recordLabel`, `s.star.done` (every place move is counted as `loc:<move id>`, every offer shown up for
as `<offer id>:<tier>`, every career action as `do:<action id>:<tier>`, every offer turned down as `pass:<offer id>`), and
`s.pathLog` (below). Ticked goals stay ticked.

## Backstories and age

Eight backstories (`ORIGINS` in the data file), each with a head start and the paths it suits. Famous parent adds
$250,000 and opens Nepo baby; saving goals count only money the player earned (`q.headStart` is subtracted). Starting
age is 18 to 35 so no dating, club or arrest storyline involves a minor.

### Famous parent is Premium

The Famous parent backstory (the Nepo baby path) needs Premium (`PREMIUM_ORIGINS` in `strategy/classic-premium.js`). It stays on the backstory shelf for everyone, only lightly dimmed with a crown, and its button reads "Unlock with Premium" and opens the Premium store. A save that already has it keeps it.

### The people from your backstory

Each backstory gives you five or six people from before the fame (`strategy/classic-data/hometown.js`): a small-town mama, grandpa and pastor; a stage mom and an old agent; a famous parent who texts like a manager, their manager and the nanny who raised you; old friends from the block and one doing time; bandmates who think that riff was theirs; an online best friend and a reformed hater. They text you in the Messages app every couple of weeks: about whatever big thing just happened (a chart entry, a number one, an award, a new house or car, a sold-out show) or just checking in. About a third of their texts are asks that use the handout request system (money requests or favours with two replies), with real consequences. Their first text arrives the first week of the career. Names come from large pools (`hometown-names.js`); no name repeats within a save, and none overlaps the handout strangers.

## Feature switches

A goal that needs a mechanic carries `needs:'<feature>'`. It is hidden, and not required, until that mechanic's module
calls `featureOn('<feature>')` from `strategy/classic-path-log.js` when it loads. Each mechanic's thread adds that one
line when the mechanic is playable.

## What each mechanic must provide

Names below are the contract between the mechanics and the path goals. Keep them exactly.

### `wellness`: Wellness Centre and burnout
- A new Poppywood place, id `wellness`, "The Linden Wellness Centre" (or a name in the same register), on the map.
- Place moves (ids exact): `wellness.therapy` (a session with your therapist), `wellness.vocal-rest` (a week of vocal
  rest with the voice doctor), `wellness.trainer` (train with a personal trainer), `wellness.chef` (a meal plan with a
  private chef), `wellness.sleep` (a sleep routine with the sleep coach), `wellness.rehab` (check into the residential
  programme; the existing rehab storyline's check-in should happen here).
- Hidden burnout level. Log `burnout.collapse` when burnout causes the exhaustion collapse, `burnout.voice-out` when your
  voice gives out and a show is cancelled, `burnout.week-off` when the player takes a full week off.
- Log `rehab.complete` when a rehab stay finishes.

### `lantern`: The Lantern
- A small Poppywood venue, id `lantern` (its name already appears in offer text: "The Lantern, Poppywood's indie club").
- Place moves: `lantern.open-mic`, `lantern.tips` (play for tips), `lantern.demos` (sell burned demos by hand at the
  door), `lantern.acoustic` (the Sunday acoustic night).

### `talent-show`: a TV talent show
- A multi-week run at the Backlot with a finale at the Concert Arena.
- Log `talent.audition`, `talent.round` (each live round survived), `talent.final`, `talent.win`, `talent.out`.
- Built as **The Golden Mic** (`strategy/classic-talent.js`, `src/classic/TalentShow.tsx`): open auditions and three live
  shows in Studio 4 at the Backlot, the final at the Concert Arena. `talent.out` carries `{stage}`: `audition`, `r1`,
  `r2`, `r3`, `final` (missed it), `second` or `third`. The winner also gets a label term sheet (`label-offer`, tier 2).

### `placements`: song placements and soundtracks
- New offers (ids exact): `sync-placement` (a TV drama, film, ad or game wants one of your songs; streams spike),
  `soundtrack-offer` (write and record a song for a film's soundtrack).
- Log `sync.placed` with `{song}` each time a song is placed.

### `hall-of-fame`: Hall of Fame, museum exhibit, catalogue sale
- Log `legacy.hall-of-fame` (inducted at the Grand Hall), `legacy.exhibit` (a museum exhibit of your career opens),
  `legacy.catalog-sold` (you sell your catalogue).

### `investments`
- New offer `investment-offer`. Log `investment.made` when you buy in and `investment.won` when it pays off.

### `mystique`
- A low-profile choice. Log `mystique.on` when the player chooses it.

### `producing`: producing and writing for others
- Log `producer.beat` each time you make a beat or write for a roster artist, `producer.credit-chart` with `{peak}`
  when a song you produced or wrote for someone charts.
- Built in `strategy/classic-producing.js` and `src/classic/Producing.tsx` (the studio's "Produce for someone else").
  Artists ask by grade (D first; C, B, A and S as your credits chart or your own fame grows), but never more than one
  grade above your own fame. A new artist calls on about 35% of weeks, and you can take one paid session a week. A
  session costs 10, 25 or 45 energy and pays 50%, 100% or 120% of the artist's fee on delivery; the artist releases the song 1 to 3 weeks later as their own AI single,
  and you keep 3% (beat) or 8% (writing) of what it earns. `producer.credit-chart` is logged once per song with
  `{packageId, peak, song, artist, kind}`; `peak` is kept at the song's best Hot 100 position.

### `own-label`: your own imprint
- Log `label.started` when you found it, `label.signed` for each artist you sign, `label.artist-chart` with `{peak}`
  when one of your artists charts.
- Built in `strategy/classic-imprint.js` and `src/classic/Imprint.tsx` (Record Label page and Universal Records on
  the map). Founding needs Fame level 4 and $100,000. Unsigned D-list artists (C-list once a release charts or you
  are B-list) ask an advance; you offer a 50%, 65% or 80% split and they say yes or no on the spot. Signed artists
  cost $300 a week; you fund singles ($3k, $8k, $15k, optionally producing them yourself) and take your split of
  everything they release after signing. `label.artist-chart` is logged once per release with
  `{packageId, peak, artist, song, chart}` (Hot 100 for singles, Billboard 200 for albums).

### `restyle`: change your look
- Log `look.changed` whenever the player saves a new look.
- Built: the Glam room on every home's screen (`strategy/classic-restyle.js`, `src/classic/places/screens.tsx`). It reopens
  the character creator with build, skin tone and nose locked, and `s.restyle.history` keeps what each new look changed.

### `rock-genres`
- Add Rock and Alternative to the genre lists. Goals read release genres; nothing to log.
- Built: genre `Rock` and `Alternative` (exact strings, in `GENRES`). Rock artists: Dave Grohl, Hayley Williams, Joan Jett,
  Lenny Kravitz, Willow Smith. Alternative: Phoebe Bridgers, Hozier, Julien Baker, Lucy Dacus, Katie Gavin. Three songs with
  artists of a genre unlock it. Grammys: Best Rock Song / Album, Best Alternative Music Performance / Album.
