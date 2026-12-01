# Civic — A Force More Powerful browser reconstruction

A playable, independently implemented web strategy game based on the documented **Corruption is Stealing** scenario. The source-based Grbac scenario and a parallel fictional entertainment-industry campaign, each with a 365-day horizon and four victory conditions. This does not run or reproduce the original proprietary executable. It does not implement all original scenarios or all original rules.

## Play

Run `npm start` from this folder, then open **http://localhost:4174**. No package installation or build step is required. Node 20+ is recommended. The server also listens on the local network, so another device on the same Wi-Fi can use `http://YOUR-MAC-IP:4174` while it is running.

Choose **Plan an action**, select a coordinator, tactic, target and demand, then dispatch. Several coordinators can work at once. Advance a day or week to move the simulation. The Field manual explains the rules. The Field journal contains your live log and a separate recorded reference campaign.

The browser automatically saves your campaign. Export/import JSON to transfer it. Download a Markdown report from the Field journal. Starting a fresh campaign asks before replacing the current browser save.

## Included

- Interactive city map, 9 institutions, 4 districts and 28 characters.
- 14 movement tactics with skill matching, cost, personnel reservations, travel/preparation/execution, chances and failure outcomes.
- Government propaganda, intimidation, detention, contracts and rallies.
- Separate ideology, legitimacy and financial support; fear, enthusiasm, changing alliances, weekly income and political base.
- Disruption, recovery, population-weighted unemployment and visible economic indicators.
- Sourced wiki with the two project-provided reference PDFs.
- Rive-rendered portraits from the existing project character rig. The game loads the PNGs, not the 50 MB rig.
- A reproducible 89-day reference campaign with four objectives achieved; the report includes every logged action and result.

## Verification

`npm test` runs the deterministic simulation tests.

`npm run report` reruns seed 418 with an adaptive strategy and regenerates `docs/reference-campaign.json` and `docs/played-report.md`. The policy uses the same public queue/advance functions as the website. It does not insert victory or alter campaign state directly.

The report is a playthrough of this reconstruction, **not of the original AFMP executable**. All numerical calibration, supporting characters, geography and opponent logic are new implementation choices. See the Field manual → Sources & limits for the exact distinction.

## Files

- `engine.js` — deterministic simulation, validation, saves and report generation.
- `data.js` — scenario configuration, roster, tactics and objectives.
- `app.js`, `style.css`, `index.html` — responsive browser UI.
- `wiki.js` — source notes and rules reference.
- `portraits.html` — local Rive render studio; writes PNGs through the development server.
- `server.mjs` — small local static server and portrait-save endpoint.

The main website can be served by any static web host. Only the optional portrait studio requires the provided Node server. Reference PDFs and Rive assets came from the user's existing project; review their redistribution rights before public distribution.

## Parallel entertainment campaign and institution view

Open `http://localhost:4174/?scenario=lovelace&view=people` for **Break the empire**, or `?scenario=grbac&view=people` for Grbac. Both use the same engine. The sidebar switches scenarios; each has its own browser save, and cross-scenario save imports are rejected.

People & institutions now nests character cards within each group. The group header displays its allegiance, while green/red/amber portrait backgrounds display the individual's allegiance. Leaders carry a star; disagreement is explicitly labeled. Each organization has at least three named members (28 people total, including three public perspectives). The named roster is distinct from the group's People resource.

Sixteen added Grbac characters and the entertainment supporting cast are fictional scenario design, not recovered original AFMP characters. Existing Grbac saves migrate the added roster and leader labels while preserving campaign progress and personal allegiances.

Once every 28 days, an influential leader (60+) whose allegiance differs from their group adds 6 legitimacy to that alliance. This is a simplified reconstruction of Resistopedia's leader influence concept (PDF p. 6); automatic leader replacement is not modeled.

`CIVIC_SCENARIO=lovelace npm run report` regenerates the parallel campaign report. The reference entertainment run reaches all four milestones in 108 days: independent show, broadcast access, artist-owned releases, and loss of Lovelace's institutional control. Reports come from actual seeded simulation runs.

Portrait wardrobes now use Popstar's actual `generateRandomCharacter` logic,
with repeatable outfit choices and preserved face/hair identities. Refresh via
`node scripts/refresh-wardrobe.mjs`, then render through `/portraits.html`.
The former one-style sleeve override is removed. Source provenance is recorded
in `scripts/popstar-outfits/README.md`.
