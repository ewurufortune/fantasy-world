# Story Mode

Separate quest mode, entered from the main menu. The campaign save, alliances, money, and simulation clock are never loaded or modified. A fresh snapshot of the existing group/member catalog supplies names, portraits, and membership; it does not import campaign affiliations.

- State: `story-mode-v2.json` on native, `story-mode-v2` in web local storage.
- Player starts with their own team and 500 story coins.
- The groups directory is read-only, with member postcards and roles. There is no recruitment, ownership purchase, or recruitment timer.
- Authored scene roles select participants automatically from the existing world groups; there is no backing-group selection step.
- Members represent their group automatically in scenes; the player does not cast individual actors or choose character classes. Overlapping groups use distinct representatives where possible.
- Starting another quest resets the unfinished attempt. Completed records and earned rewards remain intact. Save on each line, quest start and reward.
- Timers use wall-clock deadlines and continue while away. No AI generation or external quest service.
- Four chapters are arranged in Fame, Celebrity and Star Quality tabs. These are narrative threads, not player-facing point systems. Fame starts with The Unwanted Favorite and Your first night. Celebrity starts with Don’t tag me (requires the introduction). Star Quality starts with Don’t laugh (requires Your first night and Don’t tag me). All are replayable.
- Availability requires every listed prerequisite, and a replay of a completed prerequisite does not relock its follow-ups. Locked chapter previews name exactly what is missing; map bubbles only show available chapters.
- Existing LocationScene/ConcertScene, load gates, speaker camera, speech bubbles, character rules, portraits and sound are reused.

Run `npm run test:story-mode` for automatic casting, retired recruitment-state cleanup, persistence, scene-speaker coverage and full-chain progression tests.
