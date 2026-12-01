# Removed: the Classic Social tab

Fortune removed the Social tab from Classic mode in November 2026 because it didn't fit what the game is becoming. This page records what it was, so it can be recalled or brought back.

- **Last version with the tab:** commit `b56d248` on `main` (the merge of PR #54). The removal is the commit "Classic: remove the Social tab" that follows it.
- **To look at the old screens:** `git show b56d248:src/classic/SocialScreens.tsx`
- **To bring the screens back:** `git checkout b56d248 -- src/classic/SocialScreens.tsx`, then redo the `ClassicMode.tsx` wiring listed under "How it was wired" and set `SCENE.council=true` in `strategy/classic-social.js`.

## What the player saw

The bottom bar had five tabs: Home, Career, Apps, **Social** (people icon) and Lifestyle, with Next Week as the round button between Apps and Social. Now it has four: Home and Career on the left, Apps and Lifestyle on the right.

The Social tab opened a screen titled **Social Scene** with the caption "Connect, network and build your empire" and six cards:

| Card | Opens | What it did |
|---|---|---|
| Council & Crisis | `council` | Your team of three staff, the events they booked, and crises. The card showed "N crises need a decision · N events to attend". |
| Parties | `parties` | Throw a party, see who came, and join friends' parties. |
| Personal Relationships | `relationships` | Press feed about you and others, your connections and dates, and business partners. |
| The Neon Club | `venue` | $1,000 entry. Meets 4 up-and-coming artists (EP1 tiers E–F). |
| Club Rosetta | `venue` | $5,000 entry. Meets 3 established players (tiers C–D). |
| Elite venue | `venue` | $100,000 entry. Meets 4 elites (tiers A–B). Its name is a seasonal lounge, or that month's celebrity event from the 7th to the 14th. |

From 10M audience the clubs paid you their entry price to show up instead.

### Screens behind the tab (all in `src/classic/SocialScreens.tsx`)

| Route | Header title | Component | What it showed |
|---|---|---|---|
| `social` | Social Scene | `SocialHub` | The six cards above. |
| `venue` | Club | `Venue` | Who's at the club tonight. Tap a person to talk. Everyone leaves at the end of the week. |
| `npc` | Interaction | `NpcInteraction` | One person: role, company, S–D grade, fans, age, country, relationship score, Friend and Dating badges. Buttons: Compliment, Insult, Perform, Rob, Attack (with energy costs), "Ask on a date" once you're friends, and their last 10 history lines. Route id is `npcId|context` where context is `club` or `party`. |
| `parties` | Parties | `Parties` | Budget field (minimum $50,000, 30 energy), "Throw party", your guests, and friends' parties with their guest lists. |
| `relationships` | Personal Relationships | `Relationships` | Three chips: Media Feed (a stable headline per person: romance, business, drama, friends), Connections (Plan a date, Break up, Ask on a date) and Business (people under contract, weeks left). A date planner sheet: ride, meal, activity, after the date, with a running total. |
| `council` | Council & Crisis | `Council` | Three chips: Events (happening now, coming up), Staff (hire, level up, fire, assign one of three tasks each) and Crisis (pending decisions with energy costs, playing-out crises, resolved history). Opened on Crisis when one was waiting. |
| `socialEvent` | Event | `SocialEvent` | An event: date, type, notable attendees, your nominations, a designer outfit fitting for award shows (`OutfitFitting` from `LifestyleScreens.tsx`), a red carpet look (outfit, jewelry, car from what you own), an interview answer that adds a brand trait, then results: impression stars, fans, money, the press label and award winners. |

A shared `NpcCard` showed name, role, S–D grade, fans and relationship score.

## The rules behind it (`strategy/classic-social.js`, still in the repo)

The rules file stays, because other parts of Classic use it: X posts (`tweet`), relationship scores (`score`), luxury tiers (`TIERS`) and the weekly hook (`ensureSocial`, `socialWeek`). Everything else below was used only by the tab, including `npcGrade` (the S–D grade on people cards) and the yearly celebrity event names. It is all still exported and tested.

- **Clubs:** `clubs`, `enterClub`, `eliteVenueName`, `leaveVenue`. Picks people by EP1's seven tiers (S–F); shows them on 2.5's S–D scale.
- **Interactions:** `interact(s,npcId,action,context)` with `INTERACTION_ENERGY` = compliment 5, insult 5, attack 5, perform 40, rob 25. Compliments land if you own the luxury type they want at their tier or better. Rob succeeds 70% at a party, 40% elsewhere. Attack kills 50% of the time and removes the person from the game. Every action posts a news tweet.
- **Parties:** `throwParty` (`MINIMUM_PARTY_BUDGET` 50,000, `PARTY_ENERGY` 30; guests by budget band), friends with score 50+ host weekly parties (`friendParties`, still runs each week).
- **Relationships and dates:** `relationshipLists`, `mediaCard`, `askOnDate`, `goOnDate` (`DATE_OPTIONS`), `breakUp`, `isFriend` (score 60+).
- **Council:** `STAFF_ROLES` Manager, Publicist, Agent. `hireStaff` (one salary up front, four in the bank), `levelUpStaff` ($10,000 × level, up to 5), `fireStaff`, `assignTask` (three tasks per role: fan campaigns, connections, rival gossip, booking events). Payroll every four weeks. Level 5 staff could book annual shows (`ANNUAL_EVENTS`: BBMAs, VMAs, AMAs, MET Gala, Coachella, Super Bowl, BET, Soul Train, iHeartRadio, BRITs).
- **Events:** `dueEvents`, `upcomingEvents`, `attendEvent`, `interviewQuestion`, `INTERVIEW_ANSWERS`, `BRAND_TRAITS`, `awardNominations`. Events lapse a week after their date.
- **Crises:** monthly in the first week, 35% per role, with decision options (pay, lose fans, fire staff, blame people) via `resolveCrisis` and `decisionEnergy`. Each crisis left waiting cost 3% of your audience a week.

### What changed in the rules

With no screen, nobody could hire staff, attend events or answer a crisis, so the weekly hook `socialWeek` now skips the council when `SCENE.council` is `false` (the default): no payroll, staff tasks, new crises or crisis fan losses. Saved staff, events and crises stay in the save untouched, so setting `SCENE.council=true` resumes them. Club and party guests still clear each week, friends' parties still form, and old events still lapse. The financial report's "Staff payroll" and crisis lines in `ClassicMode.tsx` are left in place; they simply never appear while the council is off.

The tests in `strategy/tests/classic-social.test.mjs` and the crisis test in `classic-lifestyle.test.mjs` turn the council on so its rules stay checked, and a new test confirms that with it off, a week brings no crises, salaries or fan losses.

## Save data it used

- `s.social`: `tweets` (still used by X), `celebrityEvents`, `venue`, `partyGuests`, `friendParties`.
- `s.council`: `employees`, `events`, `lastPayday`, `crises`, `history`, `generatedAnnual`, `lastCrisis`.
- On each person: `relationship` history, `isLoveInterest`, `awards`. On the player: `properties`, `brand`, `nominations`, `awards`.

## How it was wired (in `src/ClassicMode.tsx`)

- Import: `import {SocialHub,Venue,NpcInteraction,Parties,Relationships,Council,SocialEvent} from './classic/SocialScreens';`
- Router cases: `social`, `venue`, `npc` (with `id`), `parties`, `relationships`, `council`, `socialEvent` (with `id`).
- `TABS` entry: `{id:'social',label:'Social',icon:'people'}` between Apps and Lifestyle. The bar split was `TABS.slice(0,3)` left of Next Week and `TABS.slice(3)` right of it; it is now `slice(0,2)` and `slice(2)`.
- `TITLES` entries: `social:'Social Scene'`, `venue:'Club'`, `npc:'Interaction'`, `parties:'Parties'`, `relationships:'Personal Relationships'`, `council:'Council & Crisis'`, `socialEvent:'Event'`.

Nothing else in the app routed to these screens. The city's own people scenes (chat, photo, date, break up in `CityScreens.tsx`) don't use them and are unaffected.

## Where it came from

A port of Essential Popstar 1's `app/(tabs)/Social.tsx`, `utils/clubNamesArray.tsx`, `npcInteraction/[id].tsx`, `partiesComponent.tsx`, `FriendsAndDates.tsx`, `councilSlice` and `components/Council`, and `app/events` with `nominationsSlice` and `AnnualAwardShow.tsx`. See "Phase 3" in `docs/classic-mode.md`.
