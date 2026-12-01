# Career atmosphere

The campaign now emits short, optional `atmosphere` encounters, rendered with existing locations and character portraits. This does not add a new currency, relationship meter or success modifier. Story Mode chapters remain unchanged.

Eight families:
- Recognition progresses from being asked for your name to photos and attention.
- Access progresses from waiting outside the lounge to being welcomed in.
- One existing audience character becomes a recurring fan, with three encounters that remember the first meeting.
- Recent shows get backstage aftermath based on actual attendance/capacity and merch choices.
- Released tracks appear in a café encounter with their real title and cover. This is an in-world listening vignette; catalog tracks do not contain playable recordings, so no fabricated song audio is played.
- Private life includes forwarded ticket requests and interruptions during dinner.
- Enjoyable moments include a named dressing room and an evening in a hotel, grounded in earned career progress.
- People remember successful favors, boycotts, harassment or cutting ties from the action log.

Recognition now uses the same milestone-earned public profile as the dialogue star: 20 for emerging recognition, 40 for established recognition and 75 for widespread recognition. Starting profile and NPC chart results cannot make a new player famous. Faces and seen-event keys persist in the save. No simulation random numbers are consumed.

An optional moment occurs at most every seven days. Show aftermath can appear after a two-day gap and expires after seven days. Milestone and rivalry events take priority on their day. Restricted or unavailable player characters do not appear in these encounters. No recurring scene repeats the same key; fan visits are at least 28 days apart. Progression, funds and tactic outcomes are not modified by choosing a dialogue response.

Validation: `node --test scripts/atmosphere.test.mjs scripts/rivalry.test.mjs scripts/update-scenes.test.mjs scripts/strategy-runtime.test.mjs` and `npx tsc --noEmit`.
