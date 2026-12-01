# Story direction

Confirmed by the user on 2026-09-20.

## Mission formula

Direct briefing → playable task → result. Dialogue should establish who is involved, what the player must do, why it matters, and the concrete result. Introduce unfamiliar characters naturally. Avoid novel-like narration, vague speeches, and prose that delays the objective.

## Tactics drive the story

Adapt A Force More Powerful's conflict between movements and a regime into the music industry. The conflict remains political: organizations control access, money, reputation, contracts, and cooperation. Both sides use tactics and respond to the other's actions.

Each mission needs an edge: a specific advantage or pressure point that makes its tactic effective and reveals how the industry operates. The player may use it immediately or complete a preparation task to acquire it. Preparation must change what becomes possible or how the action succeeds. Show the consequence and any opponent response. The user's racing-film example illustrates preparation creating an advantage; it is not a request to insert vehicle sabotage into this story.

The atlas describes the player as a participant carrying out tactics alongside movements; their leaders coordinate campaigns. Do not silently turn the player into the omniscient strategist.

## Existing overall story

Source: src/story-network.json and src/StoryNetwork.tsx.

The player's older sister, Zaréa Vale, is a rising singer whose early songs the player helped write. Before hospitalization after an online breakdown, she reported being blackmailed. Dante Bellamy, her former manager, sees the player's music career as a way back into industry circles. Three connected campaigns lead toward Desmond “Papa” Lovelace's network:

- The Booking Cartel: Dante and independent artists challenge compulsory management deals and control of live bookings.
- Behind After Hours: Gabe and allies fight management control of band members' identities, relationships, and public statements.
- The Reputation Machine: Camille and allies challenge coordinated smear campaigns involving publicity firms and entertainment media.

The 20-mission campaign now names the sister Zaréa consistently. Audrey witnessed Lovelace order Nadine to threaten her. Zaréa decides to report the threat privately; her private recording is not published. The finale removes Lovelace from company leadership through coordinated withdrawal of artists, venues, and clients. An investigation is separate from the economic victory.

## Stored references

- /Users/mac/Documents/Miami Nights/references/Resistopedia.pdf
- /Users/mac/Documents/Miami Nights/references/Resistopedia.txt (searchable extraction)
- /Users/mac/Documents/Miami Nights/references/AFMP-Players-Guide.pdf
- /Users/mac/Documents/Miami Nights/references/story-design-notes.md
- /Users/mac/Documents/Miami Nights/outputs/Story/Opening Chapter - The Price of a Door.md

The older reference notes say the political setting is not imported. The user's clarification above supersedes any interpretation that removes political power struggles from the music-industry adaptation.

## Audience and pacing clarification

Write for high-school-age and younger players: familiar words, short concrete lines, clear demands and tasks. Extra length means covering more story events, not stretching one conversation. Give newcomers a brief introduction, then move to the briefing and playable action. Avoid publicity jargon and long exchanges explaining paperwork.

## Current playable campaign

The user requested 20 separate short missions through a complete ending. `src/opening-chapter.json` version 3 is authoritative; `docs/our-own-stage-20-missions.md` is its readable script. Old drafts are archived in `docs/archive/`.

One introduction unlocks six missions each for Dante (office), Gabe (backstage), and Camille (café). Each chain has its own prerequisites. After completing a mission, the player chooses the next contact instead of being pushed into a linear next scene. Every mission moves from a brief introduction/task briefing to a different destination for one timed tactic, then back to the contact for the result. The finale requires all three movement victories in normal play. Explicit chapter browsing remains available for testing/replay and grants no skipped rewards.

Cut the paperwork and proof-report tasks. Ravyn moves venues and plays the show in one short mission. Camille plainly explains her publicity job, acknowledges what happened to Zaréa, and initially helps by arranging a fair interview. Dialogue stays short and concrete; longer scope means more events, not more lines about one errand. NPCs explain the regime's counter-move at the next briefing. Rewards, completion, and location access are driven by actual mission completion.
