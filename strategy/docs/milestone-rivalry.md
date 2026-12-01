# Milestone rivalry

Campaign only. The establishment figure uses the current alliance leader, with an active establishment member as fallback. The People screen shows their portrait. No new characters are created.

Current and starred milestones become contests at 50% of their actual requirement checks. An existing establishment artist (preferably from a relevant group) becomes that contest’s rival. At 75%, a second confrontation can occur. Confrontations have a 14-day global cooldown; each stage occurs once per milestone/year. Completed one-time honors do not reopen.

After seven days, the AI may target an allied group required by the contested milestone with its existing intimidation tactic. It pays the usual cost, reserves personnel, uses an available coordinator, and rolls its usual chance. One targeted attack per contest every 21 days, within 60 days of introduction. No extra assignments or automatic loss of an achievement. A real scheduled action produces a warning; its resolution reports the actual result. Successful intimidation changes fear and enthusiasm, not milestone eligibility directly.

At the actual milestone deadline, a win gets a confrontation payoff; a missed deadline gets a manager response. The game never invents a rival win. Existing award scenes and requirement checks remain authoritative. Player conversation responses change dialogue, not stats. The selected response receives a distinct NPC answer.

Validation: scripts/rivalry.test.mjs, scripts/strategy-runtime.test.mjs, scripts/update-scenes.test.mjs and TypeScript.

## October 4 immersion revision

Available rivals are preferred as coordinators of their own contest's intimidation. Remaining eligible establishment characters rotate by least-recent assignment, with seeded tie-breaking, retaining the existing personnel/funds/assignment limits. No unavailable or defected character can be forced into a job.

Each intimidation stores one of 20 concrete threatened losses at scheduling time. Its warning and result share that variant. The actor now appears in the confrontation rather than every result being read by the same publicist. Narration distinguishes threats from actual outcomes: intimidation still changes fear/enthusiasm only; it never silently cancels the bookings, brand work or collaborations mentioned in a threat.
