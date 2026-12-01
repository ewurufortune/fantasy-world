# AFMP implementation audit

This browser game implements documented AFMP concepts using new code. It does not contain the original executable or recovered numerical formulas. Scenario values, costs, durations, probabilities and AI priorities remain reconstructed. The entertainment campaign uses fictional parody characters and scenario-specific institutions.

## Implemented in this revision

| System | Playable behavior | Source (Resistopedia PDF pages) |
|---|---|---|
| Character competencies | Binary skills and personal qualities affect relevant tactics. Every target-group member independently has a 10% chance to learn a competency from the documented training pool (Players’ Guide printed p. 74 / PDF p. 76). | 45–47 |
| Character attributes | Will, Ambition, Civic Duty, domestic/foreign opinion sensitivity, violence unwillingness/intolerance, wealth, demographic tags and cultural reception. Effects include persuasion, leadership contests, morale, recruitment, intimidation and violence consequences. | 14–17, 37–51 |
| Personal support | Individual ideology, legitimacy and financial support are separate from their institution. Recruitment builds support and respects fear; policy changes can later change personal allegiance. | 36, 52–61 |
| Policies | Ten selected policies with 0–10 preferences, key policies, movement manifesto and regime status quo. Ideology derives from policy distance. Manifesto edits lock when play starts. Petitions request policy changes which the opponent must plan and fund. | 24–35, 99 |
| Leadership | Five decision-making styles affect persuasion and enthusiasm. Change Alliance Leader and Reorganize Alliance are playable. Eligible groups can replace a weak, opposing leader. Imports preserve leadership changes. | 9, 18–23, 37, 41, 133, 144 |
| Training and communications | Three movement group training areas; leader-coordinated actions use relevant group training. Regime training improves repression operations. Communications security and efficiency are separate 0–10 attributes. | 12–13, 81, 120, 145–146 |
| Planning | Scheduling, persuasion overlapping the waiting period, extra preparation with cost, larger people/fund commitments, inflation-sensitive costs, checkpoints and disrupted facilities affecting travel. | 90–94, 119 |
| Movement tactics | Expanded from the original small subset to include Fraternize, infiltration, polls, canvassing, social events, charity, publishing, symbols, letter-writing, pickets, occupations, blockades, overloads, lockouts, hiding, travel, exile, hunger strikes and memorials. Documented targeting/status restrictions are enforced where represented by this scenario. | 124–170 |
| Opponent | Assigns named eligible coordinators, spends treasury funds, reserves personnel and waits for completion. Loses operations if an assigned character defects. Plans propaganda, intimidation, confinement, concessions, repair/protection, checkpoints, elections, infiltration, raids and training. | 95–121, 139 |
| Intelligence | Infiltration reveals real scheduled assignments inside the target institution. Enemy infiltration improves its operations and enables targeted raids; Accuse Infiltrator can end that access. | 139, 160 |
| Elections | Polls and canvassing measure district vote share/turnout. Opponent-called elections record district estimates, apply policy-dependent fraud and alter institutional legitimacy. | 74, 132, 142 |
| Repression and discipline | Due process, expression and strike rights affect restrictions; confinement interrupts work, while certain remote tactics remain possible under house arrest or exile. Failed mass actions can lose nonviolent discipline, damaging facilities and public/overseas support. Training and relevant competencies lower that risk. | 57, 75–76, 91–92, 96–107, 151, 161–163 |
| Economy and facilities | Disruption affects income and livelihoods; facility damage affects health, wealth and coordination. Regime-funded repairs allow recovery. Literacy/health affect relevant tactic forecasts; inflation affects costs and regime legitimacy. | 38, 59, 64–74, 118, 129–130 |
| Foreign support | Overseas support responds to publication and repression/violence; supportive organizations provide aid and may impose financial sanctions. Exiled coordinators retain remote roles. | 15, 76, 156, 162 |

## Scenario choices and remaining fidelity limits

- There are still two active alliances in these scenarios. The full original engine’s arbitrary third-party alliances and a national map are not reproduced.
- Ten relevant policies are active; the source permits scenario-specific policy sets. The full 27-policy default catalog and full scenario editor are not implemented.
- The city map represents one facility per institution, not the original 3D city or all original facility/group relationships. Lockouts use a simplified employer-category restriction.
- Elections currently change legitimacy and council/court backing; full post-election transfer of government and long-term governing are not modeled. Referendums and every possible national crisis are absent.
- The opponent now has resources and assignments, but its priorities and tactic subset are reconstructed. The full regime-only roster, including extreme atrocity tactics, is not enabled in these campaigns.
- Violence models failed movement actions and limited repression/backlash, not every original confrontation outcome, casualty class or ripple calculation. Personality and cultural assignments are fictional, deterministic scenario choices.
- Numerical scales differ where the original uses ordinal labels. Numeric forecasts are estimates from the reconstruction, not the original AFMP success formula.
- Custom Recover & Regroup remains explicitly marked custom. The Lovelace campaign’s milestones and 42-day succession requirement remain custom scenario rules.
- Grbac still uses simplified automatic objective concessions; policy demands are now separately playable. The campaign does not claim original save compatibility.

## Save migration

Existing campaigns retain days, funds, completed milestones, action records and personal allegiance. New attributes, facilities and opponent state receive deterministic defaults. Old queued group-targeted Meet With actions migrate to Fraternize; the original label is corrected in action logs. Existing specialized training remains intact. Earlier generic training follows the previously documented reset. In-flight actions retain their dispatched chance and resource cost rather than being charged twice.

The sources are the local `Resistopedia.pdf` and `Players-Guide.pdf`, linked from Field manual → Sources & limits. Refer to the tactic cards for individual source pages.
