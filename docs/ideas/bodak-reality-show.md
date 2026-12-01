# Idea 01 — Bodak W.A.P. and the television deal

Status: playable first draft in Story Mode; dialogue and outcomes remain open for refinement. The user approved the briefing style below. Tactics and outcomes remain to be fleshed out.

## Characters

- **Bodak W.A.P.**: fictional Black rapper with a brash public persona, formerly a major star, preparing a comeback after time spent raising children. Preserve this exact spelling.
- **Martin Vale**: proposed manager name. He has had his glory days and now manages the player and Bodak. The player has already met him in an opening scene. He should be an automatic member of the player's own team; now implemented in Story Mode.
- **Chinedu Okeke**: proposed replacement for “Darius.” Fictional Nigerian footballer at **CD Valdemar**, a fictional smaller Spanish club. Working interpretation: a less prominent club in Spain's top division, rather than an elite club. The user's wording mixed “lower league,” “League One,” and Spain's first division; the precise division is provisional. Do not attach these fictional allegations to an actual footballer or club.
- A television producer who owes Martin a favour.

## Premise

Bodak believes her boyfriend supports her return to music. He is privately pitching a reality show in which she becomes pregnant with his child and cameras follow their relationship. Bodak has recently had a baby and wants to focus on her comeback. She has not agreed to the show and does not know about the pitch.

The boyfriend has told the producer Bodak will put the album aside. Martin believes that could cost her the record deal he has worked to secure. He sends the player to sabotage the television deal without Bodak learning he is interfering.

The conflict is the boyfriend selling plans for her life without her agreement, and the manager's own covert intervention. Pregnancy itself is not an automatic game penalty: the concrete threat is the conflicting show commitments and the label withdrawing support.

## Stage 1 — hook direction

Bodak thinks her boyfriend is supporting her comeback. He is trying to sell a television show about getting her pregnant, and she has no idea.

Previous working show title: “Bodak's Baby Daddy.” Hook wording can be refined later.

## Stage 2 — approved briefing, updated boyfriend name

**Martin:** “You know Bodak W.A.P., don't you?”

**Player:** “Of course. I was listening to her before anybody in my school knew who she was. You manage her?”

**Martin:** “For years. She's finally ready to record again, and now her boyfriend Chinedu is trying to get her pregnant.”

**Player:** “Again? Didn't she just have a baby a few months ago?”

**Martin:** “Yes, and she's told me she wants to spend this year getting her career back. But he's been pitching a reality show where she has his baby and the cameras follow them through it.”

**Player:** “Hold on. Does she even know he's trying to sell a show about getting her pregnant?”

**Martin:** “No. A producer I know sent me the pitch because he assumed I was involved. Chinedu put her name on it without even asking her!”

**Player:** “That's embarrassing. I've seen her posting him like he's the best thing that ever happened to her.”

**Martin:** “That's why I'm so angry. She thinks he's supporting her comeback, and he's telling television people she'll put the album aside to film with him. I've spent months getting her label to pay for this record. If she drops it now, they could cancel the whole thing.”

**Player:** “So she could lose her comeback, and he still gets to be famous because he's her boyfriend?”

**Martin:** “Exactly. He's going to dinner with the producer tonight to try to close the deal. She owes me a favour, so I can get you invited. I need you to make her regret ever taking his call.”

**Player:** “You want me to ruin the deal? Because after hearing that, I'd be happy to.”

**Martin:** “Yes, but Bodak can't know I sent you. She's still in love with him. If she finds out I'm interfering, she could fire me before we've stopped anything.”

**Player:** “All right. Tell me what I've got to work with.”

The new football background still needs to be worked naturally into this briefing. He has a football career already; adjust “gets to be famous” to distinguish his existing sporting profile from the mainstream celebrity he seeks.

## Stage 3 — unresolved approaches

Objective: ruin Chinedu's television deal. The player receives an edge from Martin and proceeds to an active confrontation or sabotage scene.

Previously floated, not approved:
- Bring another woman he has made conflicting promises to into the pitch dinner.
- Turn the producer's interest into a humiliating proposition for him instead.

The earlier suggestion that Bodak arrives and publicly breaks up with him is superseded: she must not know Martin is acting behind her back. Do not resurrect it as an approved route.

Avoid an extended investigation, an amicable discussion, or a sequence of minor fetch tasks. Decide the three playable approaches together with the user later.

## Playable revision
The briefing now introduces Bodak as Martin's longstanding star and establishes Chinedu's football career before the choice. The rooftop meeting uses a three-person seated sofa arrangement, followed by a route-specific reaction with Martin in his office. The completed quest stays on the map with a Replay quest button; replaying does not grant additional rewards.

## Conversational rewrite
The current implementation lives in `src/story-mode/bodak-quest.mjs` and supersedes the earlier route drafts. Choices happen at the rooftop meeting, including a reaction to Chinedu's offer of a guest appearance and a second choice about how much to promise on Bodak's behalf. Inez is considering an advance, which explains the immediate stakes. Martin has already warned her, but Chinedu has cast his objection as a fight over control and money. Inez supplies the player's cover invitation without exposing Martin. The football route challenges access promised in the actual proposal. Each outcome leads to a different conversation with Martin, followed by an unresolved request from Bodak to meet the player. The television deal is stopped; the relationship is not resolved. Only the first completion pays rewards.
