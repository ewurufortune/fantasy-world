# Fantasy World store setup (December 1, 2026)

| Thing | Value |
| --- | --- |
| Store name | Fantasy World: Life Sim (on-device name Fantasy World) |
| Bundle ID | com.fortuneewuru.fantasyworld (registered 2026-12-01, explicit App ID "Fantasy World Life Sim", In-App Purchase on) |
| App Store Connect app | 6841395206 (SKU fantasyworld), iOS, primary language English (U.S.), Games > Simulation + Role Playing, free |
| Expo project | @fortuneewuru/fantasy-world, e41434a8-c924-48c2-b188-612a2e689fb4 |
| RevenueCat project | Fantasy World, 5f15b093 (App Store app app0d5ef09b9b, reuses in-app purchase key 4CBJ9ANTQ2 and ASC API key RGBA3KR4TA) |
| RevenueCat iOS key | appl_MZduXcpzItZHEohBKVjYIoplmLU (public SDK key, default in src/purchases/revenuecat.ts) |
| Entitlements | `premium` (all 4 subscriptions), `god_mode` (God Mode monthly/yearly) |
| Offering | `default` (current): $rc_monthly Premium monthly, $rc_annual Premium yearly, god_mode_monthly, god_mode_yearly |
| Subscription group | Fantasy World Membership, 22648869 |
| Privacy / terms / support | https://ewurufortune.github.io/fortuneneon.github.io/fantasy-world-{privacy,terms,support}.html |

## Products (App Store)
| Product ID | ASC id | Type | Price | In game |
| --- | --- | --- | --- | --- |
| fw_cash_30k | 6841396396 | Consumable | $0.99 | 30K gold (Purse of silver) |
| fw_cash_100k | 6841396593 | Consumable | $2.99 | 100K gold (Chest of gold) |
| fw_cash_250k | 6841396777 | Consumable | $5.99 | 250K gold (Dragon's hoard) |
| fw_cash_600k | 6841396541 | Consumable | $9.99 | 600K gold (Royal treasury) |
| fw_godmode_monthly | 6841396754 | Auto-renew, level 1 | $8.99 / month | Premium + 300 weekly energy + double followers (bannermen) |
| fw_godmode_yearly | 6841397071 | Auto-renew, level 2 | $30.00 / year | same |
| fw_premium_monthly | 6841397048 | Auto-renew, level 3 | $2.99 / month | Save slots 2-5; Highborn backstory; +50 energy |
| fw_premium_yearly | 6841396640 | Auto-renew, level 4 | $12.00 / year | same |

All 8 have an en-US name and description, a review note, availability in all 175 territories (new territories on) and
prices (subscriptions equalised from the US price in every territory). They sit in "Missing Metadata" until a review
screenshot is added to each and they are attached to the first version. The app reads products by ID
(src/purchases/catalog.ts); the RevenueCat offering is there for paywalls only.

## Ads
None: no AdMob, no ATT prompt, no advertising ID.

## Not done yet
- App Store version page: metadata, screenshots, age rating, App Privacy, review screenshots for the 8 products,
  attaching the products and the subscription group to version 1.0. App availability (Pricing and Availability) is not
  set. Nothing has been submitted.
- Store text in the app (src/purchases/StoreScreen.tsx) still lists Going Live perks (Tokyo, São Paulo, Sydney, London,
  Lagos; "followers from every stream"); it should read the Fantasy World perks above. The review notes say the Store
  opens from the gold money pill at the top of the map; check that once the UI reskin lands.
- Google Play: no app or products yet.
