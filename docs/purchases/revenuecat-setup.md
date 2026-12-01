# Essential Popstar 2 purchases — setup in progress

RevenueCat project: https://app.revenuecat.com/projects/b50f095e/overview
Apple app: appd4551fcdcb
Bundle ID: com.fortuneewuru.afactionmorepowerful
Entitlement identifier: essential_popstar_2_premium

| Product ID | Type | In-game funds (K) | USD base price |
| --- | --- | ---: | ---: |
| ep2_cash_30k | Consumable | 30 | 0.99 |
| ep2_cash_100k | Consumable | 100 | 2.99 |
| ep2_cash_250k | Consumable | 250 | 5.99 |
| ep2_cash_600k | Consumable | 600 | 11.99 |
| ep2_premium_monthly | Monthly subscription | 40 each subscription month | 3.99 |
| ep2_premium_yearly | Annual subscription | 40 each subscription month | 29.99 |

## Confirmed account work
- Separate project created; first game's project unchanged.
- Existing Apple purchase and App Store Connect keys reused with explicit user approval. Dashboard confirmed both valid.
- All four consumables verified in App Store Connect. Apple IDs: 30K 6818995000; 100K 6818995530; 250K 6818995608; 600K 6818995709.
- Monthly subscription created in RevenueCat and App Store (one-month duration, group Essential Popstar 2 Premium), verified Missing Metadata.
- Both live monthly and yearly subscriptions are attached to essential_popstar_2_premium, verified on the entitlement page.
- Annual subscription created in the same Apple subscription group with one-year duration; verified Missing Metadata.
- Default offering now maps the Apple monthly and annual products to $rc_monthly and $rc_annual, verified after saving.
- RevenueCat onboarding also created a Test Store with monthly/yearly placeholder products and a default offering. These are NOT the live products.

## Still required before sales
- Prices, English localizations, availability and English subscription-group localization are saved for all six products. Review screenshots and notes remain. Additional languages remain.
- Apple production and sandbox server notification URLs now point to RevenueCat, verified in App Store Connect.
- Automated checks: 9 grant/delivery tests pass, including pending deliveries and restart after receipt commit; TypeScript passed after delivery extraction. Native store testing is still required.
- Configure Android app credentials and equivalent Google Play products/base plans, if supported at launch.
- All six real Apple products now have packages in the default offering, verified after save.
- iOS public SDK key is configured as the default in revenuecat.ts, with an EXPO_PUBLIC_REVENUECAT_IOS_KEY override. Android public key is still needed. Never embed secret keys.
- User signed into App Store Connect. Correct app confirmed by bundle ID (Apple still lists it under A Faction More Powerful). Both subscriptions set to level 1. English subscription group localization uses Essential Popstar 2. Both subscription plans have availability, English descriptions and price schedules saved ($3.99 monthly / $29.99 annual upfront; annual installment plan not enabled). Initial monthly price save failed but retry succeeded. Cash pack price schedules saved at approved USD base prices; English descriptions saved for all four packs.
- Add privacy policy / terms links and update store disclosures for RevenueCat.
- Exclusive clothing/hairstyles/brand designs are NOT implemented. Do not advertise them as available yet. Extra campaign save slots are implemented; ad-free should be enforced if advertising is introduced.
- Test new native builds in sandbox: success, cancellation, pending/deferred approval, failure, restart after payment, restore, expiry, annual monthly grants, offline recovery, simultaneous taps and saved careers.
- Only then enable SALES_ENABLED in src/purchases/catalog.ts. It is false now deliberately.

## User's storage decision
User explicitly declined a separate backend. Use RevenueCat for purchase verification and local files for campaign/cash delivery. Premium can restore through the store; no cross-device campaign sync or recovery of deleted local progress. Local grant records are not server-authoritative, cannot prevent tampering or grant repetition after deleting all local app data, and must not be represented as doing so. Do not automatically replay historic consumable purchases on a fresh install.

Delivery writes a pending journal, then saves funds plus receipt IDs together in the active campaign, then marks them delivered outside campaign saves. Retry is safe on the same installation. Starting a new game must not reset this purchase journal. Do not call delivery while a campaign component is active with an older in-memory save. Store is entered from the landing screen.

The recurring allowance uses RevenueCat requestDate and subscription latestPurchaseDate (calendar months with month-end clamping). No device-clock based grants. Current-period accrued annual grants are delivered when the Store is opened. No historical expired subscription backfill. These details need device sandbox testing before release.

## October 4 — review preparation
- Removed unimplemented cosmetics and future ad-free promises from the Premium offer. Current offer: $40K per subscription month; two extra local save slots (three careers total including active); NPC appearance editing; 25% more crew capacity; +10 percentage points tactic success (96% cap); recruitment preparation/execution phases 25% shorter, rounded up. Travel and requested waits stay unchanged. Existing saved careers stay loadable after expiry.
- Published purchase terms and updated only Essential Popstar 2's privacy section in ewurufortune/fortuneneon.github.io; original game's policy preserved. Corrected Pages source from missing /docs to root and verified successful deployment and HTTP 200 for both pages.
- Privacy: https://ewurufortune.github.io/fortuneneon.github.io/#privacy-policy-for-essential-popstar-2
- Terms: https://ewurufortune.github.io/fortuneneon.github.io/terms.html
- Both links added to Star Store. Web preview no longer presents native-only loading as an error.
- Phone-sized actual web UI previews saved at outputs/purchases/premium-preview.png and cash-preview.png. These are NOT native App Review screenshots and have NOT been uploaded to Apple. Capture final screenshots in a native build with StoreKit prices loaded after sandbox testing.
- TypeScript and all nine purchase tests passed. Sales remain disabled. No new app build, submission or app-repository push performed in this step.

## TestFlight preparation
- Added purchase-test EAS profile (store distribution), enabling EXPO_PUBLIC_PURCHASE_TESTING only for this build. Production SALES_ENABLED remains false; do not release a testing build publicly without verifying purchases.
- Build 10: 73622111-75f4-4a82-8b8f-5d249f5a2d64. Auto-submission: d4dca3d8-6620-45a1-9fe6-0cc4c04ab74e. Build 8/9 uploads were canceled before build creation to remove unnecessary archive contents.
- Added .npmrc legacy-peer-deps for required Expo 58/RN 0.88 RC; npm ci dry-run and TypeScript pass.
- .easignore excludes outputs and editable artwork. EAS CLI Git mode still injects Git history; EAS_NO_VCS=1 reduced the local upload to 350 MB (previously 897 MB). No repository history was deleted.
- User explicitly approved publishing Apple privacy responses at action time. Published Purchase History for App Functionality and Analytics, not linked to identity, no tracking, following RevenueCat's anonymous-user guidance. Privacy URL saved in App Store Connect.
- Build 10 finished successfully. EAS submission d4dca3d8-6620-45a1-9fe6-0cc4c04ab74e shows Succeeded (Apple upload complete).
- Apple review screenshots use the real shared browser shop UI, explicitly identified as such in reviewer notes (not proof of native checkout testing). Apple accepted 1290x2796 JPEG; earlier files were JPEG bytes under .png names and rejected until given the proper extension. Source: outputs/purchases/shop-review-reference.jpg.
- App Store Connect now lists build 10 under Version 1.0.0 with internal group Team (Expo), one invite, and no processing blocker. No public App Review submission was made.
- Screenshots accepted for all six products; notes explain the browser-preview source. Final native purchase/restore testing remains the user's TestFlight step.

### October 4 product artwork

Created six opaque 1024×1024 product PNGs in `assets/purchases/` and connected them to the in-game store cards. Prompt manifest lives in that folder. App Store Connect signed out before upload; the promotional-image upload remains pending sign-in. Review screenshots from the prior setup remain separate and unchanged.

## October 16 — platform-specific Premium
- iOS keeps monthly/yearly subscriptions; Android queries and displays only `ep2_premium_lifetime` (USD 4.99) as non-subscription Premium. Cash packs remain unchanged.
- Android shows Lifetime / one-time / Owned, with no subscription-management button. Purchase dispatch rejects products outside the platform catalog.
- Active non-expiring RevenueCat entitlements now persist through the local membership cache; expired/revoked entitlements still clear access.
- Play Console lifetime product was activated previously. RevenueCat login is required to attach the Google Play product to `essential_popstar_2_premium` and configure the Android public SDK key (`EXPO_PUBLIC_REVENUECAT_ANDROID_KEY`). Do not assume this dashboard setup is complete.
- Existing SALES_ENABLED gate remains unchanged. Native purchase/restore verification and a new build are still required.

## October 28 — Android store connected
- Play Console: `ep2_cash_30k` ($0.99), `ep2_cash_100k` ($2.99), `ep2_cash_250k` ($5.99) and `ep2_cash_600k` ($11.99) created and activated (purchase option `buy`, backwards compatible, 174 countries). `ep2_premium_lifetime` was already active.
- RevenueCat: Play Store app `app0eb0b74357` added for `com.fortuneewuru.afactionmorepowerful`. All five Android products created there; `ep2_premium_lifetime` attached to `essential_popstar_2_premium`.
- Android public SDK key is the default in revenuecat.ts, with the `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` override.
- SALES_ENABLED is now true.
- Still required: upload the Google service account credentials JSON to the RevenueCat Play Store app so RevenueCat can validate Android purchases.
