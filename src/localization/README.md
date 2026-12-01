# Game localization

English is the source language. Brazilian Portuguese (`pt-BR`) and French (`fr`) are offline catalogs. Settings persists the chosen language independently of campaign and story saves. No translation requests run on a player's device.

`CampaignText` translates presentation text; `LocalizedTextInput` translates hints, never typed values. Story lines and social posts are translated before character/pronoun interpolation and bold formatting. Scene, quest, choice, tactic and save IDs remain English. Known artist/circle names and explicitly marked user titles remain unchanged. Unknown new text falls back to English.

The catalogs began as automated Google translation drafts. In November 2026 every Career Mode, stream and city string was translated by hand-directed Claude passes following `docs/localization-style.md`, and the older drafts were reviewed (translated names restored, wrong music terms fixed, stiff or European phrasing rewritten). `overrides.mjs` still holds reviewed vocabulary and opening dialogue. A native-speaker pass is still worthwhile for jokes and character voices; do not describe the catalogs as fully human-reviewed.

Maintenance:
1. `node scripts/localization/extract.cjs` inventories source strings (including legacy UI and diagnostics, so the count is not a count of visible game lines).
2. Translate missing entries into `pt-BR.json` and `fr.json` following `docs/localization-style.md` (natural Brazilian Portuguese and casual French; names, venues, brands and shows stay as written; every `{token}` kept). `scripts/localization/translate.py` (Google Translate) produced the old literal drafts and should not be used for new text.
3. Review wording in `overrides.mjs`, then `node scripts/localization/build.mjs` builds bundled `.mjs` catalogs and preserves proper names.
4. `npm test` runs `scripts/localization-coverage.test.mjs`, which reads the current code and fails if less than 90% of game text has pt-BR and French entries, and `scripts/localization.test.mjs`, which checks tokens, state isolation and switching.

No audio dubbing or text embedded in raster artwork is changed. Translation source JSON and scripts are not imported in the app bundle. Only the generated catalogs and reviewed overrides ship.
