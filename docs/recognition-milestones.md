# Recognition milestones

The catalog includes all 109 names from **Top Prestige** and all 108 names from **Selected Honors** in `Artist_Recognition_Milestones_by_Prestige.xlsx`. No rows from the other sheets are included. Names are preserved in `strategy/recognition-names.js`.

The five game tiers are Breakthrough, Established, Acclaimed, Icon and Legacy. The original sheet tiers are retained as source metadata. Game tiers, deadlines, group requirements and links are authored game rules, not real eligibility criteria. The browser shows five entries per page, supports search across tiers, and is shared by the Milestones tab and the manager's goal picker. Inside the Milestones tab, My Achievements replaces Past years and opens a career collection containing only earned milestones, grouped by honor with repeat-win counts, dates and qualifying projects.

`strategy/recognition.js` defines backing, audience thresholds and prerequisite wins. Linked goals count recorded successful annual results across years, deduplicated by milestone and year. Missed results do not count. The career year and years-with-wins requirements make legacy honors multi-year goals. Once-per-career honors stop being evaluated after they are earned. Repeatable milestones reopen each year; past wins remain available for prerequisites.

Detail panels link to requirements and subsequent honors. Manager recommendations follow unmet prerequisites. All results remain in annual history; only missed milestones matching the current focus trigger a scene. Unrelated missed milestones do not interrupt play.

Examples: Best Rock Album twice plus Glastonbury twice builds toward Rock & Roll Hall of Fame Performer Induction; Song of the Year twice builds toward Songwriters Hall of Fame induction; induction leads to the Johnny Mercer Award. Legacy honors also require career year five and milestone wins in three different years.

Validation covers catalog counts, references, acyclic/reachable prerequisites, repeatable dependencies, missed and repeated awards, year rollover, permanent honors, save roundtrips, and manager recommendations through prerequisite chains.

## Project requirements

Seventeen selected honors now also require actual music or live work. Six album awards and four song/record awards require a release in the current game year rated at least 8/10. Tiny Desk needs two released tracks and a completed show rated 7/10. Coachella and Glastonbury need five tracks and a completed tour of at least three shows, averaging 7.5/10 with 70% capacity-weighted attendance. The Super Bowl headline honor needs three tracks with one million streams each and three 10,000-capacity shows rated 8/10 with 80% attendance. Three legacy honors require three albums rated 8/10 across the career. Existing backing and prerequisite wins still apply.

Critics' scores are simulated, stable scores out of ten derived from production quality with a small deterministic variation. Albums weight their tracks at 70% and album production at 30%. New release scores are saved at release; older releases use the same deterministic fallback. Completed show scores use production, setlist quality, coordinator skills and small show variation; attendance is checked separately. This adds no new group benefit types.

Annual results and dialogue events retain snapshots of qualifying project IDs, names and scores. Year-specific music expires from eligibility next year, while legacy catalog and completed live-work checks span the career. Unreleased/future records and incomplete/cancelled tours do not qualify; completed individual shows still count even if later tour dates were cancelled.

## Career trophy room

My Achievements now opens a dedicated full-screen collection from the Milestones tab. It displays the player’s actual avatar and name, unique honors, total wins, and years with wins. Earned honors appear in a gold-and-plum collection filtered by tier. Tapping an honor opens its winning years and project credits; Make this your showcase honor persists `achievementSpotlight` in the campaign. The default highlight is the highest-tier earned honor. Showcase mode presents the identity, totals, featured honor and up to three additional earned honors for screenshots. Empty careers display zero totals and an empty-state invitation, never placeholder wins. Android back returns from honor details, then showcase, then the collection.

## Earned-honor scenes

Earned objective updates now open an achievement presentation before the next update:
- Formal awards use the existing awards location and a player-selected short acceptance speech.
- Performance honors use the concert stage with the player's performing avatar.
- Covers, appointments, commissions, and other recognition use a SPOTLIGHT editorial spread featuring the player's avatar, exact honor name, year, and credited project when available.

These presentations use the recorded result and project credits; they do not award additional money, performances, or wins. Missed objectives remain ordinary updates. Scene assets finish loading before controls appear. Saved objective reports can also resolve their presentation from the original log event.
