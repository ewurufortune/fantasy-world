# October 4: purchase artwork and campaign immersion

- Six generated purchase illustrations are saved in assets/purchases, with their prompts. The store uses these images and was checked at 390×844. App Store Connect upload is pending renewed sign-in; no uploaded image has been claimed complete.
- Threat coordinators rotate across eligible establishment members; the active milestone rival is preferred for the corresponding operation. Existing budgets and assignment caps remain. Twenty saved threat variants keep warning/result consistent. The actual actor appears in a confrontation; narration reports real intimidation outcomes rather than claiming threatened bookings were actually canceled.
- Income categories now use the extra gigs formerly misplaced in group-ID lists. Seeded shuffled weekly cycles prevent consecutive repeats without changing payouts or consuming simulation RNG.
- New-release café encounters cycle through six scenes and different present members of the same audience circle. The separate recurring-fan arc retains its continuity.
- 72 social captions are rewritten with specific event context and stronger emotion. Favor captions use the same deterministic situation as the favor scene. Social-media layouts await the user's references.
- Chart methodology uses plain in-world language; award badges are symbols with explanations retained on expansion.
- Harass Celebrity replaces Harass Official, with updated request/result dialogue. Leadership influence explains whose friends are being persuaded and on whose behalf.
- Stage 2's additional dancer retreat changes from 80 to 64 design units; accompanying musicians move forward by 20% of their special retreat. Other stages and the lead's placement are unchanged.

Validation: TypeScript, strategy bundle generation, diff checks, and 66 focused tests passed. The broader strategy-runtime suite has 14 passes and 2 existing failures: expected starting income 28 vs actual 18, and obsolete agency/rock manager-advice targets. Both failures were reproduced with the pre-change HEAD simulation. No iPhone/native rendering or new cloud build was performed in this task.

## Premium benefits revision
- Removed product art from purchase cards; retained generated source assets for later use.
- Three careers total: active autosave plus two Premium snapshots. Previously created third snapshot is retained read-only for recovery. Loading remains available after membership expires.
- Shared crew capacity calculation applies +25% across tactics, music, brands and live projects without modifying group base values.
- Tactics gain 10 percentage points, retaining the 96% cap. Recruitment work phases take 75% of normal duration, rounded up; travel and requested waiting periods remain intact.
- RevenueCat entitlement cached with expiration, refreshed on campaign entry and app resume; saved careers cannot restore old membership. Existing $40K monthly allowance retained.
- Switching a saved career restores character identity at the landing screen.
- Validation: 26 focused benefits, slots, purchase delivery/grants and resource-balance tests passed; TypeScript passed.
- Requires a new app build and on-device purchase/restore verification. App Store listing changes remain with the owner; local purchase terms updated to reflect these benefits.

## NPC editing and Story Mode navigation
- Premium-only appearance editing in NPC panels and Story Mode group cards, rechecked when saving. Player customization remains free. Edits preserve identity, role, relationships and stats and remain saved after subscription expiry.
- Custom appearances feed cached portrait images, campaign report actors, production hosts and Story Mode actors; Story Mode no longer clears the manager's edited appearance during migration.
- Story Mode defaults to music and hides specialty selection while retaining specialty logic and picker source.
- Chapter-list card is development-only; its explicit jump can bypass prerequisites without marking them completed. Release navigation uses the city map, with all 16 current stories mapped, including romance with its partner picker.
- Completed stories leave Available and enter Replay; existing prerequisites control new story markers.

## Campaign antagonist introduction
- Added a once-per-career encounter immediately after opening manager guidance, before normal campaign navigation/tutorial.
- Lucian cancels a small Glasshouse Club audition in front of the player and offers it back in exchange for control. Two response points produce six paths, with angry, hurt and restrained reactions and distinct replies.
- Back at the office, the manager learns Lucian is requesting the team's names. The scene establishes the later industry-pressure encounters without removing any actual performance booking or milestone.
- Each beat and choice persists in campaign saves. Leaving resumes the unfinished encounter; completion prevents repeats. Scenes contain the player and one NPC, using saved NPC appearance overrides.
- TypeScript and all six route/reload checks passed; native visual playback remains to be checked on-device.

## Luxury Life store
- Added a Tactics entry opening a full-screen catalogue with Cars, Boats, Aircraft and Homes, ordered by ascending price, plus owned-item filtering.
- First collection: four cars, three boats, a helicopter, two private jets and three homes, priced from $12K to $18M. Bastion V8 is the Brabus-inspired SUV.
- Purchases use game funds, confirm before charging, reject duplicate/invalid/unaffordable purchases, and persist ownership in campaign saves. These items do not yet provide transport or stat bonuses.
- Thirteen transparent PNG assets have layered OpenRaster originals in outputs/luxury-store-layered, with separate paint and neutral-detail layers and a hidden selection mask. All thirteen layer composites match their source pixels exactly.
- Validation: four focused purchase/catalogue tests, TypeScript and diff whitespace checks passed. Native storefront layout still needs on-device review.
