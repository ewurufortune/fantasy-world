# Dialogue guide — user-approved direction

## Format

A story has three stages:
1. A short hook that makes the player want to open the story.
2. The manager explains the situation, stakes, objective and an edge the player can use.
3. The player goes out and acts. Offer two tactical approaches with distinct outcomes, chosen during the encounter.

Do not turn every mission into a chain of evidence-gathering chores. An edge can be supplied in the briefing so the player can move directly into the interesting action.

## How the dialogue should sound

- Use natural, complete spoken sentences. Spell out what happened and what someone wants.
- Avoid comma-separated dramatic inventories: “Pregnancy, delivery, wedding.” Avoid fragments such as “Private pitch dinner tonight. Champagne, investors.”
- Avoid polished quips that skip past the meaning of the previous line. “Wedding after delivery. He's really planned the ratings” was explicitly rejected.
- Give the player time to understand and react. They can repeat the important implication, ask a reasonable question, connect it to something they already know, or express disbelief.
- Build emotional investment through relevant personal connections and concrete consequences. The player may admire someone, feel angry on their behalf, enjoy the opportunity, or resent being pulled into it.
- Let the manager be outraged when the situation warrants it. Do not default to neutral exchanges of mission information.
- Exposition is welcome when it makes the situation clear. Do not stretch an explanation into many artificial question-and-answer exchanges.
- No forced jokes, clever reversals or punchlines for their own sake. No unnecessary poetic narration.
- The vocabulary and causal chain must be easy for high-school-age players to follow. Avoid legal and industry jargon unless explained plainly.
- Do not use the F-word. The user permits a softened substitute such as “ducking,” but profanity is not required.
- Keep introductions meaningful without making the whole mission long. The user wants the story to progress, not twenty lines circling one point.
- Characters should know only what the story establishes they know. Do not invent permission, prior acquaintance, or offscreen conversations that contradict the premise.
- Messy, selfish and underhanded fictional industry behaviour is part of the desired tone. Do not automatically resolve every conflict with a friendly conversation.

## Approved example and constraints

The briefing in [Bodak's story](bodak-reality-show.md) is the example the user called “far better.” Preserve its explanatory flow when revising it.

In that story, Bodak does not know about the television pitch or the manager's intervention. The player is being sent to wreck the boyfriend's deal, not to gather proof for Bodak or mediate the relationship.

The player has a team. The player's specialty describes what the player does; the team supports them.

## Introductions and closure
- Introduce a mission's subject and the manager's relationship to them before explaining the problem. Do not assume that the player knows a new name.
- Connect the thoughts explicitly with ordinary spoken transitions (but, because, so) when they explain a contrast or consequence. A string of isolated facts is not a conversation.
- Establish every fact used by a choice before offering it: Chinedu's football career must be introduced before suggesting a show about it.
- End a mission with a character reaction to what the player actually did, not just a reward popup. Bodak's deal has a route-specific return to Martin.

## Choices within scenes
- The September 27 career draft was rejected as polite work discussions without enough drama. Every career chapter needs a personal want, an on-screen complication that worsens, a pressured action and a consequence that is not immediately forgiven or smoothed away. Early stakes should be serious at that player's level, not artificially world-ending.
- Give the player several meaningful interventions within a chapter, not one route selection surrounded by passive clicking. Emotional responses must elicit distinct reactions or disclosures. Vary the placement and purpose of choices; do not repeat one four-step formula in every chapter.
- Do not skip the personal conflict to describe scheduling, production or contracts. A technical problem matters because someone may lose money, trust, face, a friendship or an opportunity. Show the moment that changes their relationship.
- Let the player choose a response when the situation arises, rather than selecting the entire approach during a manager's briefing.
- Give opponents plausible objections and incentives. A producer needs a business reason to withdraw, not simply a cue that the player has finished speaking.
- Use hesitation, interrupted speech, facial/body reactions and emotional changes where the situation earns them. Do not replace natural sentences with fragments or decorate every line with ellipses.
- Scene changes may end on an unresolved development. Pay it off in the next scene; the final hook can open the next story while the current mission has a clear outcome.
- Small fictional industry gossip can establish atmosphere, but should not interrupt the mission or depend on outside knowledge.

## Facial delivery
Author `emotion` on dialogue lines when the face needs to differ from the gesture. `kind`, `soft`, `pleading`, `shy`, `hurt`, `sad`, `worried` and `relieved` use docile eyebrows; `angry`, `disgusted`, `resentful` and `accusing` use angry eyebrows. Explicit neutral emotion uses neutral eyebrows. Without a specified emotion, nervous/sad/pleading gestures use docile brows and accusations/dismissive gestures use angry brows. Expressions apply to the speaker while talking and restore the character's normal eyebrows afterward. An explicit numeric `eyebrows` override takes priority. Do not use text keyword matching to determine emotion.

## Tactical routes and career rewards
- Each quest offers two approaches using one or more tactics from the supplied Resistopedia list. Adapt the action to modern power politics: a public post, interview, withheld appearance or live performance can embody an original tactic.
- Show the source tactic in the quest preview, but let characters describe their plan in ordinary language.
- Go directly from the supplied edge to the encounter. No signature collecting, venue-booking errands or artificial waiting chains.
- Some choices may serve the player at someone else's expense. Name the opportunity in the dialogue and show its extra cash or XP only after selection, with the reward animation. Explain the personal consequence without a moral lecture.
- Pay story rewards once. Replays remain available; there are no recruitment mechanics in Story Mode.
- Give each scene enough authored seats for its cast. Seated chairs stay behind their occupants and tables cover their legs; standing characters and props sort by their bottom edge. Do not fall back to standing on furniture.

Current sequence and route rewards: [quest order](quest-order.md).

## Replacement opening
The Unwanted Favorite replaces the previous chapter scripts. Use short connected narration for context, never clipped noir sentences. Characters react to each other rather than explaining production budgets or music terminology. Names and relevant objects use explicit bold emphasis. See [current chapter](unwanted-favorite.md).

## Local attention in the continuing career
- Early attention comes from nearby performers, mutual friends and people who attended the show. Do not jump from one local performance to worldwide celebrity coverage.
- Onlookers change the stakes: a player may correct someone publicly, protect another person's event, or worry about what gets repeated afterward. Show the different consequence of a public versus private response.
- Offer the public/private choice before the confrontation has already happened. A choice to make a call, leave or ask a direct question must show that action or a clear refusal.
- Do not repeat an earlier chapter's central choice with only names changed. The mother/uncle follow-up uses disclosure versus privacy rather than repeating whether Martin stays in the room.

### Romance and adventure
Romance still follows the story’s hook, rising personal stakes, meaningful player responses, and a cliffhanger. Warmth and flirting belong within the adventure; a date must not become an isolated conversation with no story pressure. Show connection gains only after the player chooses, never in dialogue option labels. Let players decline romance without being cruel. Use the selected person consistently in dialogue and scenes.

### Cinematic direction
Use explicit `camera: {shot: 'close', target: 'player'}` (or another cast key) on selected lines for a revealing expression, attraction, an accusation or a reaction. `wide` establishes a place and `two` holds two people together. Do not auto-zoom based on sad/angry wording or put a close-up on every line. The opening narration establishes the setting; ordinary dialogue returns to existing speaker framing. Camera movement respects Reduce Motion and preserves furniture depth.

### Distinct personalities and the pleasure of fame
Read [current character voices](character-voices.md). Do not make apology, confession and reassurance the default resolution for every character. Give the player time to enjoy access, attention, friendship and attraction; let each character defend, repair or exploit a conflict according to their personality.

- Let emotional reactions sound spoken: “What?! I was supposed to sing with her tonight!” and “Hell no, I’m not turning her down to make you happy!” are approved examples. Use punctuation and an appropriate gesture where the surprise or defiance happens.
- References to the player use their chosen gender through dialogue pronoun tokens, never a guess based on their appearance.

### Readable cliffhangers
At a threatening scene transition, make the immediate risk visible before cutting away. Someone merely walking in, going to a stage or checking a phone is not enough by itself. Use their expression, a revealing remark, a visible action and, where useful, the player’s reaction. Preserve the actual next scene’s payoff and let ordinary transitions and happy moments breathe. Do not manufacture a threat at every cut.
