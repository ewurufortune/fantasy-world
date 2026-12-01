# Career revision: conflict and player involvement

The user rejected the first career draft after chapter two: polite production meetings, no escalating personal crisis, too much clicking through, and only one decision. This supersedes the earlier six-block/one-choice writing formula. Do not treat the previous high review scores as acceptance.

Rewrite the actual scenes, not just the hooks. Each chapter needs an initial personal want, a specific complication that happens on screen, a worsening turn, a pressured decision, and a reaction with a cost that is not immediately soothed away. Stakes scale with career stage: first savings and a friend's trust matter before an arena contract does. Do not make every chapter a blackmail plot, malfunction, deadline, or credit dispute. Characters can be jealous, ashamed, selfish, frightened or angry; give them credible wants. Nobody should sound like an endlessly patient career coach. Retain clear introductions, causal explanations, no invented player family/identity, and earned progression.

Give each playthrough at least THREE player decisions, usually FOUR: emotional responses as well as the main tactical action. Replies must change what someone says/does immediately; at least one should force a concession, reveal information or change the personal cost. Do not add choices that merely repeat the next fixed line. Keep enough existing route IDs and musical/timeline facts for later callbacks. No hidden XP quantities in labels. Preserve scene furniture/cast limits and existing stage inserts. Target compact scenes rather than padding the existing text with extra exchanges.

## Inline reply format (parent integrates compilation)

Attach `reply` to the spoken line where the player must answer:

```js
{...l('nia','You sent it without asking me?', 'angry',11), reply:{id:'career-02-confrontation',options:[
 {id:'career-02-admit',label:'“I panicked. I thought you would say no.”',lines:[p('I panicked. I thought you would say no.','shy'),l('nia','Then you knew I had a reason to say no. Tell Eli what you changed.','angry',11)]},
 {id:'career-02-push-back',label:'“You said we needed to stop waiting.”',lines:[p('You said we needed to stop waiting.','angry'),l('nia','For the release. I never said you could speak for me.','hurt',12)]}
]}}
```

Use unique stable option IDs per chapter. Each options array has two choices. Reply response lines use the SAME scene cast; no new speaker magically appears. Do not place a reply on the last line of the meeting where the existing main tactical choice appears. Responses must reconnect coherently to the next shared line. No nested replies within option response lines. `careerDelta` on an option is supported but usually unnecessary; the interaction itself matters. Parent compiles these to ordinary choice blocks with save/replay support. Do not edit the engine/compiler.

Writers own only their act file and a corresponding `career-reviews/act-N-drama-changes.md` with each chapter's crisis/escalation/player interventions. Independently review another act after authoring; reject superficial additions or implausible melodrama. Parent assigns review rotation. Bump revision via parent integration, not per chapter.
