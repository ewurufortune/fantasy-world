# Going Live store setup (November 30, 2026)

| Thing | Value |
| --- | --- |
| Store name | Going Live: Streamer Story |
| Bundle ID | com.fortuneewuru.streamerlife (registered 2026-11-30) |
| App Store Connect app | 6840828466 (SKU streamerlife2026), iPhone only |
| Expo project | @fortuneewuru/streamer-life, 32f8ad07-8dee-4f86-982f-72fc91e28f63 |
| RevenueCat project | Going Live, 82b78f55 (App Store app appe061d7a158, reuses in-app purchase key 4CBJ9ANTQ2 and ASC API key RGBA3KR4TA) |
| Entitlements | `premium` (all 4 subscriptions), `god_mode` (God Mode monthly/yearly) |
| Subscription group | Going Live Membership, 22642799 |
| Privacy / terms / support | https://ewurufortune.github.io/fortuneneon.github.io/going-live-{privacy,terms,support}.html |

## Products (App Store)
| Product ID | Type | Price | In game |
| --- | --- | --- | --- |
| sl_cash_30k | Consumable | $0.99 | $30K (Ring light money) |
| sl_cash_100k | Consumable | $2.99 | $100K (New mic money) |
| sl_cash_250k | Consumable | $5.99 | $250K (Studio upgrade) |
| sl_cash_600k | Consumable | $9.99 | $600K (Brand deal bundle) |
| sl_godmode_monthly | Auto-renew, level 1 | $8.99 / month | Premium + 300 weekly energy + double followers per stream |
| sl_godmode_yearly | Auto-renew, level 2 | $30.00 / year | same |
| sl_premium_monthly | Auto-renew, level 3 | $2.99 / month | Tokyo, Sao Paulo, Sydney, London, Lagos; save slots 2-5; Famous parent; +50 energy |
| sl_premium_yearly | Auto-renew, level 4 | $12.00 / year | same |

The app reads products by ID (src/purchases/catalog.ts), not RevenueCat offerings.

## Ads
None: no AdMob, no ATT prompt, no advertising ID. App Privacy declares no tracking.

## Not done yet
- Google Play: no app or products yet.
