# Classic mode

The top option on the title screen. It is a port of Essential Popstar 1 (the `popstarsim` repo): the same screens, systems and formulas, drawn with Popstar 2's components (GameButton, GlossyIcon, MusicCover, the Billboard `Hot100` chart and the player's Rive character). There is no political power or support gathering.

## What is ported (phase 1)

| EP1 source | Classic |
|---|---|
| `app/(tabs)/index.tsx` home | Home tab: character with name and age, date, energy, fans, reach, money, an Apps row (Billboard) and a Workspaces row (Create Song, Releases, Recruit). |
| `app/(tabs)/ChartMenu.tsx` | Career tab (Workspace Hub) with the same workspace list and taglines. |
| `components/packageManager.tsx` | **Next Week**: energy refill, promotion cooldowns, job pay, NPC production/release/sales, player weekly sales and tour dates, chart progression, contract countdown, date and birthday, reach, then the financial report. |
| `createTrack`, `trackActions/[id]` | Create Song (25 energy), collaborators, Add to Album, marketing, release (+50 hype, Metacritic), rename, genre, delete. |
| `CollaboratorSelectionScreen` | Collaborator prices (fan-ratio and relationship modifiers and royalty discount as in EP1, but about a cent a fan instead of fans × 0.18, capped at $2M; see `classic-economy.js`), 1–50% royalties defaulting to 5%, genre unlocks after 3 collaborations. |
| `MarketingForPackage`, `marketingCampaignsArray`, `radioCampaignsArray` | Retired in November 2026: releases are promoted by place actions instead (Scheduled releases and promo, below). The project page's **Promote** tile lists them. The campaign data and `runCampaign` stay in the engine for old tests only. |
| `createAlbum`, `albumActions` | Albums from 2+ unreleased tracks (25 energy); release averages song scores plus a 0–24 bonus and releases the songs. |
| `VideoCreation`, `videoActions` | Music videos (15 energy), collaborators (10 energy each), release +30 hype. |
| `createTour`, `venueSelectionModal`, `tourActions`, `data/venues.json` | Venues by region, 1–3 shows a week, ticket pricing, rent up front, 30 energy per show, attendance and price formulas, setlists (+40 hype). |
| `promoteProject`, `promoCard`, `showsArray`, `promotionSlice` | Promotions (TV and radio shows) was removed in November 2026. Its "Perform a release" word of mouth lives on in the late-night talk show at the Backlot: after release it gives a single a Live TV Performance's worth of buzz. |
| `hireNPCs`, `ContractModal`, `contractUtils` | Recruit was removed in November 2026: with Reach retired its contracts did nothing. The rules (`contractTerms`, `signContract`) stay for older saves, whose contracts run out. |
| `packageList` | Releases grouped by album, singles, videos and tours, sorted by date or sales. |
| `npcSlice`, `NPCPackageInitializer`, `app/index.tsx` | The 231-artist roster plus 100 industry NPCs; 230 starting releases; weekly production (41%, cap 12) and release (31%, cap 12). |
| `packageSlice.progressAllPackages`, `topArtistsChart` | Charts ranked by last week's sales per type: Hot 100, Billboard 200 and Artist 100. |

Two EP1 behaviours are kept as they are: album income is paid through its songs (the album itself only counts chart units), and deleting a tour does not refund rent. EP1's track random events are disabled in its source, so they are not ported.

## Phase 2

| EP1 source | Classic |
|---|---|
| `RecordLabels.tsx`, `labelSlice`, `albumActions` | Labels built from Label Execs, demo submission (20 energy, 95% or 5%), offers, three negotiation attempts, signing advance, a label exec on every new track, advance recoupment from song and tour income, 8+ song albums due every 52 weeks, buyouts. |
| `festivals.tsx`, `festivalSlice` | The 8 festivals, used for Spotlight's festival poster. Festival bookings now arrive as festival-slot opportunities, so the Career-tab Festivals screen, invitations, setlists, standing records and your own festival were removed. |
| `achievements.tsx`, `recordsSection.tsx` | World records to beat, the awards board and certifications (Gold, Platinum, Diamond). |
| `DeluxeAlbum.tsx` | Deluxe and 1, 5 and 10 year anniversary editions with new tracks. |
| `GrammyAwards.tsx`, `grammySlice` | Nominations in the second week of January (male and female genre categories plus the four overall ones) and a ceremony from February 15 that hands out the trophies. |
| `MailComponent`, `mailSlice` | Mail for invitations, sponsors, label news and nominations. |

Where EP1 applied the same money twice (the venue and artist fees at festival time, the setlist payout, the label's royalty written as 0.13 instead of 13%), Classic applies it once.


## Phase 3: Social tab (removed)

The Social tab was removed in November 2026. Its screens are gone and the council is switched off; the rules below are kept. See [removed-social-tab.md](removed-social-tab.md).

| EP1 source | Classic |
|---|---|
| `app/(tabs)/Social.tsx`, `utils/clubNamesArray.tsx` | Social tab: Council & Crisis, Parties, Personal Relationships and the three clubs. The Neon Club ($1,000, tier E–F), Club Rosetta ($5,000, C–D) and the elite venue ($100,000, A–B), which is a seasonal lounge or that month's celebrity event from the 7th to the 14th. From 10M reach the club pays you instead. |
| `npcInteraction/[id].tsx` | Compliment, insult, attack (50% they die), perform and rob (70% at a party, 40% elsewhere) with EP1's energy costs, luxury checks and news tweets. |
| `partiesComponent.tsx` | Parties from $50,000 (30 energy) with guests picked by budget, and weekly parties hosted by friends. |
| `FriendsAndDates.tsx` | Media feed, connections and business partners; asking out, planning dates (ride, meal, activity, after) and breaking up. |
| `councilSlice`, `components/Council` | Manager, Publicist and Agent: hire (four months of salary in the bank), level up, fire, nine tasks, payroll every four weeks, booked events, annual shows (40% at level 5), and monthly crises with EP1's decision options. |
| `app/events`, `nominationsSlice`, `AnnualAwardShow.tsx` | Event flow: red carpet look, interview answer (adds a brand trait), rewards scaled by reach; award shows with genre and overall categories. |

EP1 showed some council results without applying them. Classic applies them: task effects on fans, relationships and rival fans, and crisis consequences. Beefs and Schemes were switched off in EP1 and are not ported. My Label was a God Mode purchase in EP1 and is left for later. Luxury items for compliments and the red carpet come from the Lifestyle tab (phase 5).

## Phase 4: phone apps

| EP1 source | Classic |
|---|---|
| `TwitterComponent.tsx`, `twitterSlice`, `relationshipUpdater.ts` | X: posting (followers +0.03% of reach, EP1's engagement formula, hype for your latest release), likes, reposts, quotes, replies, follows, DMs that warm up with the relationship, and accounts you follow reacting to the tone of your posts. |
| `useNPCBeefSystem.tsx`, `utils/beefTweets.ts` | Artist beefs: a 12% weekly chance to start one and 15% to end it, with EP1's beef and stan tweets. |
| `TikTok.tsx`, `tiktokSlice` | TikTok posts for a song: 10 energy, nine campaigns plus a feature with any artist on the song (2% of their fans), views, followers, viral chance and reach-capped hype. |
| `contentCreation.tsx`, `profilePage`, `postPage`, `npcSlice` | Instagram: posts (5 energy) released as Content Creation that earn likes each week, artists posting each week, top creators and comment threads. |
| `spotify.tsx`, `artistPage`, `spotifyCountryChart`, `spotifyPlaylistChart`, `spotifyArtistRadio` | Spotify: monthly listeners, world rank, top artists, artist radio, country charts with home-country spillover, genre mixes (you need a label to appear) and artist pages. |
| `amazon.tsx`, `countryChart` | A Music: featured releases, country charts with its own spillover, music videos. |
| `productionFees.tsx` | YouTube: trending videos and top creators. |
| `promotionalTours.tsx` | Ticket King: tours sorted by this week or all-time gross. |
| `metacritic/*` | Metacritic (`src/classic/ep1/Metacritic.tsx`, `strategy/classic-metacritic.js`): top new album, new releases, best albums of the year, Must-Hear, your albums and track reviews; album pages with the Metascore, user score, review split, critic reviews and tracklist. Scores follow real Metacritic (weighted critic panel of 4 to 40, most albums 60 to 85); a release's `craft` drives sales, not the published score. Album reviews go public later (`strategy/classic-review-dates.js`): Pitchfork 1 to 2 weeks after release, the Metascore 1 to 3 weeks (sooner with a bigger panel); until then both sites show the album as awaiting reviews. The week each lands it plays as a full-screen reveal in the Next Week spotlight queue (`src/classic/spotlight/ScoreReveal.tsx`), after release day and before radio, once per album. Singles keep their track reviews on release day; a deluxe keeps the album's Metascore and gets a Pitchfork reissue review. |
| `browserPages/BrowserScreen.tsx` | Browser: Metacritic and Pitchfork shortcuts. The My Website merch store and its weekly sales were removed; old saves drop their listed items. Merch now comes only from your brands (Lifestyle Site) and tour merch. |

EP1 wrote some X content on its server with AI (NPC tweets, comments and reactions to your posts) and kept follows on its server. Classic plays offline, so follows are kept in the save and comments come from EP1's own templates. EP1 also hyped your release twice per tweet, and Classic does it once. The Spotify genre mix was sorted weakest first in EP1; Classic leads with the biggest songs. Calendar (server-generated events), Referrals and the talent and PR agency pages (no effect in EP1) are not ported. IMDb arrived with cinema in phase 5.

## Phase 5: Lifestyle tab

| EP1 source | Classic |
|---|---|
| `LuxuryStore.tsx`, `utils/luxuryItems.tsx` | Luxury Store: 300 items in 12 categories. Selling takes 40 energy; the asking price sets the chance of a buyer (always at 20% or less of the price). |
| `utils/propertyMaintainanceUtil.tsx`, `packageManager.tsx` | Weekly upkeep on everything you own: 1–6% of its value by tier with a minimum fee, plus 10% for each year owned. |
| `brand-setup/*`, `brand-website.tsx`, `lifestyleBrandSlice`, `brandSales/calculateSales.ts`, `productPromotionsArray.tsx` | Lifestyle Site: a brand in one of five categories, products at three quality costs, six promotions (four at once), and weekly sales from your reach with EP1's price and saturation rules. Valuation is 156 weeks of revenue. |
| `package/imdb.tsx`, `movieData.ts` | IMDb, drawn like imdb.com (`strategy/classic-imdb.js`, `src/classic/ep1/ImdbApp.tsx`): a featured carousel of what's in theaters, Top 10 this week, Fan favorites, Most popular celebrities and search; title pages with rating, popularity, director, cast and box office; name pages with STARmeter, Known for and credits for you and every roster actor. Casts are roster actors rolled from each title's id; your documentaries credit you as Self. STARmeter ranks your audience (Fame × Momentum) against the roster. |
| `tourActions/[id].tsx`, `utils/sponsorMatching.tsx`, `brandTraitsUtil.tsx` | Tour sponsors in four tiers, matched on reach and brand, paid at launch; launching adds 100 hype; setlists hold 12 songs. |
| `tourActions/[id].tsx`, `utils/documentaryConsequences.tsx`, `packageManager.tsx` | Documentaries: 25 energy, seven choices whose cost is charged at launch; when the tour ends you get the fans, money, setlist hype, brands and relationships of your choices, and three live videos from the setlist. |
| `AnnualAwardShow.tsx`, `designerSlice` | Award-show outfit fitting: a quality tier, 3–5 designer offers (exclusive, custom, partnership, friendship or ready-to-wear) priced by your relationship, or a custom creation. Competing designers lose relationship and the look adds X followers. |
| `packageManager.tsx` | Each crisis still waiting on your decision costs 3% of your fans a week. |

EP1 bugs fixed rather than copied: brand product quality, promotions and the outfit purchase were shown with a cost but never charged (the outfit even added the price to your money), so Classic charges them and partnerships pay you. Movie activity effort was added twice and the brand paid part of its revenue twice; Classic applies each once. A confirmed pending sponsor was paid on confirmation and again at launch; Classic pays at launch. EP1 checked for 1 energy before taking 40 to sell; Classic asks for 40. Upkeep aged items by the real-world year; Classic uses the game year. Documentary relationships were a TODO in EP1; Classic gives them to random people. Only the designers EP1 unlocked from the start can dress you, because fashion weeks and stylists had no screens. EP1's award-show performances never included the player, so they are not ported. God Mode, the Game Store and the Editor are not ported.

## Code

| File | Purpose |
|------|---------|
| `strategy/classic.js` | The EP1 rules and the Next Week loop. Each section names the EP1 file it follows. |
| `strategy/classic-career.js` | Phase 2: labels, the festival list, achievements, deluxe albums, the Grammys and mail. |
| `strategy/classic-social.js` | Phase 3: clubs, interactions, parties, relationships, the council, events, crises and award shows. |
| `strategy/classic-apps.js` | Phase 4: X, TikTok, Instagram, Spotify, A Music, YouTube, Ticket King, Metacritic and the merch store. |
| `strategy/classic-lifestyle.js` | Phase 5: luxury store and upkeep, lifestyle brand, cinema and IMDb, tour sponsors and documentaries, award-show outfits. |
| `src/classic/ui.tsx`, `src/classic/CareerScreens.tsx`, `src/classic/AppScreens.tsx`, `src/classic/LifestyleScreens.tsx` | Shared Classic pieces and the phase 2 to 5 screens. |
| `strategy/classic-data/*.js` | EP1 data copied without images: artists and names, shows, campaigns, venues, the song/tour name generators, luxury items, sponsors, documentary choices and movies. |
| `src/ClassicMode.tsx` | Screens, in EP1's layout. |
| `src/classic/classic-store*.ts` | Its own save (`classic-career-v2`). Saves from the earlier Classic prototype are not loaded. |
| `strategy/tests/classic*.test.mjs` | Rules tests (run by `npm run test:strategy`). |

Randomness is seeded and stored in the save (`s.rng`) so tests and reloaded saves replay the same way. Money is in dollars, as in EP1.

## Star system and the city map

Classic's home screen is now a map of Poppywood, the home city from Essential Popstar 2.5. The header shows the player's name and age, money, star tier and energy. The tabs are Home, Career, Apps and Lifestyle, with Next Week as the round button in the middle.

| 2.5 source | Classic |
|---|---|
| `stats.json` stats, `tier.js` | Fame, Celebrity and Star quality, levels 1–10 from XP (n × 200 XP per level, twice 2.5's). Level 1 shows as — (Unknown), level 2 as E-list, 3 as D, 4–5 C, 6–7 B, 8–9 A and 10 S. E-list is Classic's own rung before D and counts as D tier for offers and celebrities. Your tier is the average of the three levels. Saves from before the E-list are moved onto the new curve so every stat keeps its grade (`migrateXp`), and career actions that opened at 2.5's levels 1, 3, 5, 7 and 9 open at 1, 4, 6, 8 and 10. |
| `world.json` places, `Map/city-map.json` | The ten Poppywood places plus your home, as pins on the map at 2.5's pin positions. |
| `stats.json` moves | 106 actions at those places (Premium and staff-only moves left out). Each gives the place's XP at your tier, and costs and pays at your tier. Game minutes become energy (15–40 min is 5, an hour 10, 2½ hours 25); rest hours become weeks (under a week is ready again next week). Home actions that need a mansion, beach estate or island unlock from the real estate you own in Lifestyle. |
| `stats.json` actions | 31 career moves (no longer shown on the Star screen; the Career moves section was removed). |
| `stats.json` opportunities | 46 opportunities in five tiers (D–S), with 2.5's follow-ups one tier higher, callers and contact lines. Storyline, Premium and abroad ones are left out. |
| `PoppyPhone.cs` CallLines, `celebrity-tiers.js` | What the caller says when they make an offer in person, word for word from 2.5 (hello, why they came over, then when and where; weeks stand in for 2.5's hours), with the deal box above the speech card. Their name strip uses their 2.5 grade (S to D); people who aren't on the celebrity list use 2.5's `peopleGrades`, else D. The removed Social tab showed its people on the same S–D scale (`npcGrade`): a real celebrity their 2.5 grade, anyone else ranked by fans into five bands. The clubs still use Essential Popstar 1's seven bands internally. |
| `celebrities.json`, `bots.js` recast | 271 celebrities with their 2.5 looks; three at each place, recast every week. Talk and photos build a bond (three make friends); friends unlock "with a friend" actions; you can ask a friend out. |
| `life.json` happenings | What's on at each place this week, at your tier. |

Every action rolls for an opportunity (with Celebrity luck, and a sure one when nothing is lined up). If a celebrity in the room fits it, they make it on the spot (30%); someone who watched may also walk over (30%). Everything else is a call that arrives when you press Next Week. Opportunities happen at their place on the map and last until the end of the following week.

Actions, showing up and social moments play in the close-up scenes (`LocationScene`, `ConcertScene`): `src/classic/star-scenes.ts` maps each place and action kind to a location, a player action and a performance mode.

## Love life, cliques and house parties

From 2.5's `PoppyLove.cs`, `PoppyCliques.cs` and `PoppyParty.cs`. Rules: `strategy/classic-love.js`; data: `strategy/classic-data/love.js` (regenerate with `node scripts/export-love-data.mjs ../essential-popstar-2-5`); screens: `src/classic/LoveScreens.tsx` (on the Star screen, plus the guest list at home); tests: `strategy/tests/classic-love.test.mjs`. A 2.5 game day is a Classic week.

| 2.5 source | Classic |
|---|---|
| `PoppyLove.Act` social actions | From your circle (Star screen) or with someone in the room: ask a friend for an introduction (a call to meet someone up to two grades above you who shares their circles), spoil them (gift by their grade: $150 to $50,000), drift apart, propose (ring $2,000 to $1M; they say no before two weeks together or below 60 heart), plan the wedding (booked at the events hall, paid when you show up; not showing up ends it), start a family (due in three weeks, hospital bill by tier), start or end a secret fling. |
| `SettleLife`, `AnswerBlackmail` | A fling only runs while you're taken: each week 12% you're caught, else 20% someone wants hush money (10–25% of your cash, with a floor by tier) by Next Week. Ending a fling, 40% they blackmail you themselves. Refuse or let it run out and it's a scandal: Celebrity XP lost (1.5× your tier's place XP), a cheating headline, −40 heart and a "Caught" scene. |
| `SettleDrama`, `AnswerDrama`, `life.json` drama | Your partner keeps a heart (0–100, starting at 70). Scenes (caught, jealous, fight, rumour, meeting the family, anniversary) wait for your answer until Next Week; ignored ones cost heart. Every two weeks 60% something comes up; an anniversary every seven weeks; 20% they get jealous when you're seen talking to or photographed with someone else. At 0 they leave. |
| Breakups with a spouse or your kids' other parent | Settled in court for 10–30% of your cash (with a floor by tier), straight away (Classic has no court cases yet). |
| `SettleCircle` romance plans | Every three weeks your partner calls with a date (dinner on the yacht, dancing, a screening): show up for +40 heart, let it ring out for −8. The heart also cools a little each week (4 dating, 3 engaged, 2 married). |
| `PoppyCliques` | The twelve cliques with their leaders and rivals. Friends with half and you know the leader: they ask you in (Star screen → Waiting on you). Joining introduces you to everyone; the rival's members cool on you and snub you a third of the time. A clique night every three weeks; miss two in a row and you're out for three weeks. Two cliques at most. |
| `PoppyParty` | Hosting a house party at home opens a guest list of up to eight celebrities with 2.5's odds (how well you know them, the grade gap, Celebrity level, your home, clique or rival). Whoever says yes comes over: +10 Celebrity XP each (double for someone above you) and it counts as a good moment with them. |

2.5's friend plans, close friends calling with favours and bonds draining for friends are not ported (Classic's circle counts good moments rather than a bond).

## Feuds, trouble and court, storylines and random events (from 2.5)

From 2.5's `PoppyFeuds`, `PoppyTrouble`, `PoppyEvents` and `PoppyStories` (Poppywood's `life.json`, `stats.json` and `screens.json`). Rules: `strategy/classic-drama.js` (feuds, trouble, court, police, contacts, events) and `strategy/classic-stories.js` (storylines); card text: `strategy/classic-drama-cards.js`; data: `strategy/classic-data/drama.js` (regenerate with `node scripts/export-drama-data.mjs ../essential-popstar-2-5`); screens: `src/classic/DramaScreens.tsx` (a card on the map for each notice, 🔥 pins and the courthouse and police station in the place sheets, Trouble & feuds on the Star screen); tests: `strategy/tests/classic-drama.test.mjs`. Drama rolls its own dice, so it never changes what the charts would have done.

| 2.5 | Classic |
|---|---|
| Feuds | Start one with anyone you know (or a storyline starts one). The rival hits back with 2.5's 19 moves (diss tracks, roasts, blind items, a ban, blackballing you): next week when it's hot, in two or three as it cools (−15 heat a week). Answer by the end of the week at one of the 18 🔥 pins (a diss track needs a song out; a publicist or lawyer pin costs a lawyer's fee, since Classic has no team), call friends from home to back you, or offer a truce face to face. First to 100 wins. |
| Trouble | 2.5's eight triggers (messy moves, partying, cheating, reckless driving in a $250k+ car, missing a booking, standing someone up, debt, skipping court) lead by weight to fines, fame loss, scandals, fights (they cost energy), bans (a week), blacklists and restraining orders (two weeks), lawsuits, charges and arrests. Saying yes to an offer now books it; not showing up has consequences. |
| Court and police | Court is next week at the courthouse: face the judge (15 energy), hire a lawyer, or settle a lawsuit for less. Skip a lawsuit and the judge rules against you; skip a criminal case and a warrant goes out, and you're picked up the next time you go out. A cell lasts until the week ends: post bail at the police station or serve your time (the rest of the week's energy). Community service is done in 4-hour shifts there within two weeks. |
| Contacts | 2.5's ten contacts soften a notice (a judge, a fixer, an editor and so on), once every four weeks each. The fixer unlocks after hiring a lawyer or winning two cases. |
| Random events | 25 of 2.5's 26 (the missed-booking one is the trouble above): when you make a move, show up, arrive somewhere, and once a week if you were out that week. At most one a week. |
| Storylines | All 19: fake PR romance, someone from your past, a regime's party, a campaign rally, your masters sold (re-record or buy them back), a crypto promo, a cancelled feature, old posts, an ex's tell-all, a death hoax, a paternity claim, a tax audit, a benefit concert, a biopic, plus a Grammy snub, the key to the city, rehab, a leak and something thrown on stage. Each asks on a card, books its dates on your list, and settles if you ignore it. Palace parties play from the jet and relief concerts at the arena, since Classic has no places abroad. |

## No old mechanics on screen

Classic only talks in its own terms: Fame, Celebrity, Star quality, Momentum, energy and money, plus the sales engine's
streams, sales, chart points and buzz. EP1's hype is still the launch push a release builds before it comes out
(`p.hype`), but it is never shown as a number: screens say what it does, through `launchLift` and `pushEffect` in
`classic-market.js` (for example "+15% release-week sales", "+8% ticket demand" or, for a song already out, "+12% chance
to catch on"). The percent is what push adds to the whole release week, counted from the push every single (+50) and
video (+30) gets on release day, so a small push can read "+0.9%".
Performing a release on a promo show gives the song buzz (`addBuzz`), and promoting yourself lifts Momentum and Fame.

## Scheduled releases and promo

`strategy/classic-promo.js`. A finished single, album or video can come out now or be scheduled 1 to 6 weeks ahead
(`scheduleRelease`). It comes out by itself at Next Week into that week (`releaseScheduled`), songs before albums, so
the whole week is its release week. Scheduling 3+ weeks ahead counts as an announcement: +20 push, once. An album with
a singles-first rollout needs a single out or scheduled before it.

What you're promoting (`promoFocus`) is a project in its release week, else the soonest scheduled one, else the newest
one out in the last two weeks; the project page can pin another. Twenty place actions are promo (`PROMO_MOVES`): small
+15, medium +30, big +60 push before release and in the release week; after it, a single gets buzz streams instead
(big = a Live TV Performance's worth, medium half, small a quarter). Each counts once per project at full size, a repeat
at half, then nothing. Album promo gives its unreleased songs half; promoting a single in a scheduled album gives the
album a quarter. Place tiles preview it ("+3% release-week sales · “Midnight”") and the scene says what it did. Tweets
push what you're promoting, and TikTok lists that song first.

Classic's own promo actions (`classic-promo-moves.js`, `only`) show only while they can help a release: a radio promo
run at the label and a Times Square billboard in New York (both big, costs rise with your tier), lyric fragments, an
early listen in the studio, testing the song at the club, a trailer at the Grand Hall, a TikTok dance on the backlot,
a feed wipe at home (2+ weeks out), and two release-week stages: Seoul's comeback stage and a London breakfast-show
premiere. City places that already fit are tagged too. EP1's Marketing screen is gone; a project's **Promote** tile
lists every promo action in the city you're in for it (`promoGuide`).

## Sales and charts

Reach and the hidden fans number are retired. Sales, radio, charts, certifications, tours and festivals run on the sales engine: see [classic-sales.md](classic-sales.md). Fame is a floor that rises (it only falls when you go quiet, below), Momentum is how hot you are now, and every old Reach check reads your audience (Fame floor × Momentum). Old saves turn their fans into Fame XP.

`scripts/export-star-data.mjs` regenerates `strategy/classic-data/star.js` from a 2.5 checkout. Rules: `strategy/classic-star.js`; screens: `src/classic/CityScreens.tsx`, `src/classic/StarScreens.tsx`; tests: `strategy/tests/classic-star.test.mjs`.

### Places, offer scenes and rewards

- **Places open straight away.** Tapping a place on the map (or arriving by flight) opens its screen directly,
  with no arrival scene in between. The top of each place's screen is a still of its entrance as you arrive
  (`src/classic/places/entrance-plan.ts` picks the shot, `entrance.tsx` draws it): the street front from
  `assets/arrivals`, you in your own look, and a set-up that changes every visit and suits the place and your tier
  (stepping out of your car, pulled up at the kerb, walking up, posing for the press on the carpet, with bodyguards,
  or in the club queue), with fans, photographers and a doorman. Nobody stands in front of the building's name, and
  the place's name, energy and cash sit just under the picture.
- **Offer scenes.** An offer made on the spot cuts to its own scene: you and whoever is making it (the celebrity, or
  their manager, A&R or booker with a look of their own) talk it through, and you answer "I'm in" or "Not this time".
- **Pitch scenes.** The calls that come in at Next Week play after the weekly report ("Hear them out"): each one is
  someone at the place asking you in person, in 2.5's call words with a face-to-face hello, the deal box on the
  second line, and "Yes, I'm in" / "No thanks". Calls are grouped by the room they play in
  (`strategy/classic-pitch.js` `pitchOrder`), and pitches in the same room keep the scene loaded so only the person
  talking changes (`ScriptedScene.keepScene`). "Later" leaves the rest on the Opportunities list.
- **Showing up.** The scene after you show up opens with what you did ("You and Kylie Jenner take over the club for
  the night."), never the offer's title read out.
- **Rewards.** After an action, animated bars fill for each stat that grew; a new level brings up a badge with confetti.

## Travel costs, fading and the Forbes list (from 2.5)

| 2.5 source | Classic |
|---|---|
| `cities.js` routes and `flightClasses`, `PoppyCities.cs` | Flying to another city (from the jet, or ✈️ on an away offer) picks a class. Economy is about $110 an hour and costs energy like any other time (`energyFor`, up to 40 for a long flight); first class is about seven times that and lands you rested; a chartered jet is priced by the hour, takes half the time and lands you rested. Owning a jet from Lifestyle → Aircrafts (not the helicopter or the small props) makes the jet free. Economy home is never blocked by money: broke and stranded, you fly home on credit. |
| `hotel.js`, `PoppyHotel.cs` | Every city has a hotel (2.5's London, Paris and Tokyo hotels, plus new ones for the other cities, Poppywood included) with 2.5's five rooms; you get the room your star tier gets you. The first week is paid when you check in and each Next Week adds another (seven of 2.5's nights), paid like upkeep whether or not you have the money. Moving out, or flying on, checks you out. |
| (new) | **Where you live.** Flying to another city asks where you'll stay, and that becomes your residence: rent a studio flat, apartment or penthouse (priced by city), take the hotel, or live rent-free in a home you own there. Homes are bought in a city you pick in the store (older saves' homes are in Poppywood). Rent is a week up front, then every Next Week; missed rent gets a warning, then costs 30 energy a week until the back rent is paid. The home pin lets you move without flying. Your residence is the home your moves and scenes use. A new career starts in a rented studio flat in Poppywood. |
| `fade.js`, `PoppyFade.cs` | A big move is anything that earns Fame or Celebrity XP, a release, or a show. After one quiet week your manager mails a warning; from the second quiet week in a row, each quiet week takes seven of 2.5's daily losses off (4, 12, 25, 45, 70 XP by tier; Fame at full rate, Celebrity 60%, Star quality 15%). A stat never drops below the start of the tier under the best tier it reached. A level lost brings another mail. The weekly report and the star screen show it. 2.5's publicist slowdown is left out with the rest of hiring a team. |
| `forbes.js`, `PoppyAwards.Forbes` | A Forbes app on the Apps tab: 2.5's 271 richest celebrities with you slotted in by net worth (cash, everything you own at what you paid, and your brand's valuation), the top 100 and, until you make it, the rows around your rank. |

Rules: `strategy/classic-travel.js`, `strategy/classic-fade.js`, `strategy/classic-forbes.js` (`classic-data/rich-list.js`); screens: the flight sheet in `src/classic/CityScreens.tsx`, `src/classic/ep1/ForbesApp.tsx`; tests: `strategy/tests/classic-travel.test.mjs`.

## Faces in the phone apps

Every Popstar 2 celebrity (all 271 on the Forbes list, and every roster NPC through its `celebId` or name) has a face baked from the same look the city scenes draw them with: `assets/celebrity-faces/<celebrity id>.png`, mapped in `src/classic/celebrity-faces.ts`. `Avatar` in `src/classic/ep1/kit.tsx` shows a photo if there is one, else the celebrity's face, else your own character (a cached snapshot, only rendered when a screen first shows you without a photo), and only falls back to initials for people who aren't on the roster. After adding or changing celebrity looks, run `node scripts/build-celebrity-faces.mjs` (needs Python with Pillow); `strategy/tests/celebrity-faces.test.mjs` fails if a celebrity has no face.

## Dates the player sees

Every game week is shown as a week of a month: "1st week of January", "2nd week of January" ... "4th week of January", then "1st week of February". The month comes from the save's own date (`s.date`, seven days on each Next Week), so it agrees with release dates, chart dates and birthdays. A month's 29th to 31st is its "last week". A night reads "Sat, 2nd week of March". Build these labels with `strategy/classic-dates.js` (`weekLabel`, `WeekLabel`, `nightLabel`, `dateWeekLabel`); never write "Week N" in player-facing copy.

## Messages

A texting app on the phone (Apps tab, `src/classic/ep1/MessagesApp.tsx`, rules in `strategy/classic-messages.js`). It has a conversation list with unread dots, blue and grey bubbles, day and time stamps, a red badge on the app and on the Apps tab, and a drop-down notification when texts come in with Next Week.

Texts arrive on days through the week just gone. When something big happens (a song charts or goes #1, an award, a plaque, a big payday, a new car, home, jet or yacht, a Fame level up, a sold-out show), someone may text asking for a piece of it: the 32 handout scenes in `strategy/classic-data/handouts.js` (written up in [ideas/handouts.md](ideas/handouts.md)). A money ask is a Cash request bubble with **Pay** and **Decline**; paying opens a confirm card and moves real money. A favour has two quick replies. Leave a request for 3 weeks and it counts as a no (a nudge comes after 2): the sender reacts and the refusal's consequence happens. What each answer did shows as a grey note in the thread.

Consequences use only the game's own pieces: money, Fame, Celebrity and Star Quality XP, Momentum (how much your fans like you right now), posts and gossip on X, your bond with celebrities in your circle (friends at 3), feuds, energy and hype on your latest song. Strangers text once; celebrities you know and five regular contacts (fan account, label A&R, brand, reporter, crew lead) can ask again after 12 weeks. At most one new ask every 2 weeks and two waiting at once. The "someone from your past wants hush money" storyline arrives here as a Cash request instead of a card.

## Career Paths, backstory and starting age

Seventeen career stories with chapters of goals that tick by themselves (full contract: `docs/career-paths.md`).
- A new game asks, right after the character customizer, where the player came from (eight backstories, each with a
  head start and the paths it suits) and how old they are (18 to 35, default 20). `App.tsx` screen `classicOrigin` →
  `OriginPicker` (`src/classic/ClassicOrigin.tsx`) → `Paths.applyOrigin` when ClassicMode creates the save. Saves made
  before this pick a backstory once from the Career Paths screen, without the age. A famous parent is a fictional
  legend, never one of the city's celebrities.
- Each backstory also lists the offers its world sends your way (`offers` in `ORIGINS`). `Star.leanOf` turns them
  into chance multipliers (`ORIGIN_LEAN`, 1.5x) that every opportunity roll passes to `rollOpportunity`: moves, actions,
  follow-ups, city invites and social calls. Its perk line names them ("Opening slots, gigs and festivals call more often").
- The picker is one screen with no long scroll: the player's own character stands in the chosen backstory's scene
  (Blender renders in `assets/scene/origins/`, built by `scripts/blender-origins/origins.py`), name and age stepper
  sit in the top bar, and a filmstrip of scene thumbnails picks the backstory above its line, head start and paths.
- `act` runs `Paths.observePaths` after every change, as it does the tier check. Ticked goals join the toast
  ("✓ Pop diva: Land a top 10 single"). Chapter and path moments queue in `s.paths.queue` and show after any tier
  moment, gated the same way. An old save's first load catches up quietly: goals tick and pay without chapter moments.
- Career tab → Career Paths (list and each path's page), the focus card and worn title on the Star screen, and a Paths
  tab of trophies in Achievements. Path text names Poppywood's places and is read through `cityText` in other cities.
