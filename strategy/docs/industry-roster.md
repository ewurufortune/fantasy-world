# Entertainment circle reference campaign

The annual campaign has 75 industry groups plus the five existing audiences.
It replaces 26 broad categories with all 41 entries from `Connected groups` and
all five entries from `Rap circles` in Celebrity_Social_Circles_Connected.xlsx.
The other 29 groups remain. Imported circles have parody names and source IDs;
`tests/social-circles-source.json` records their exact spreadsheet membership.
Real names remain temporary references; allegiances, stats and events are fictional.

A person listed in several circles has one character profile, portrait, skills,
availability and allegiance, with multiple group memberships. Group previews,
member lists, training, featured-artist selection and scene casting use those
memberships. Each group has a designated leader. The source's three-member groups
stay at three rather than receiving invented members.

The audiences remain International Audience, Critics, Youth Audience, Alternative
Audience and Stans. They track legitimacy without joining a side or supplying
personnel or income. Annual milestone group references remain valid.

Body presentation and skin palette are explicit per character. The Rive rig has
two skin palettes: 0 is original/light and 1 is brown. Olivia Rodrigo uses 0.
These are visual approximations rather than exact likenesses. All other appearance
choices use the shared seeded character-creator generator and its exclusions,
including face, clothing compatibility and sleeve rules. Skin is supplied before
validation, not overwritten afterward.

`generate-circle-appearances.mjs` writes the appearance registry and
`circle-portraits.html` renders its 307 portraits through Rive. `npm run
build:strategy` includes their native asset references. Shared members never get
separate portraits for different circles.

Roster version 3 requires a new campaign. Existing saves are preserved but cannot
be resumed against the replaced roster; the app directs the player to New Game.
