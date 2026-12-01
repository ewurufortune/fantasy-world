# Classic sales and charts

Classic used to infer everything from one number (fans, and Reach built from it). The sales engine replaces that with
the separate kinds of consumption the industry actually counts, and builds the charts from them the way Billboard does.

- Constants and pure helpers: `strategy/classic-sales.js`
- Weekly simulation: `strategy/classic-market.js`
- Types for visuals: `src/classic/sales-types.ts`
- Tests: `strategy/tests/classic-sales.test.mjs`, `strategy/tests/classic-market.test.mjs`

## The artist: Fame, Momentum, Star quality, Celebrity

| Idea | What it is | How it moves |
|---|---|---|
| **Fame floor** (`s.sales.fameFloor`) | People who check out anything you put out. | Comes from Fame XP, so it rises slowly. Hits pour Fame XP in: each week a release beats what your Fame alone would predict, you gain Fame XP. It only falls when you go quiet (see Fading in classic-mode.md), and never below the tier under your best. |
| **Momentum** (`s.sales.momentum`) | How hot you are right now, from 0.25 to 3. Shown as a trend (Ice cold … On fire), never a big number. | Hits and viral moments push it up; flops, and long gaps without a release, cool it. |
| **Audience** (`s.sales.audience`) | Fame floor × Momentum. Replaces Reach everywhere: venues, festival slots, labels, clubs, X, TikTok, brands. | Recomputed every week. |
| **Buzz** (`p.sales.buzz`, per song) | Word of mouth for one song, separate from you. | A viral trigger (TikTok trend, a celebrity using it, a TV placement, a meme, a playlist add, a festival moment) starts it; while trending it snowballs week to week, then fades. Celebrity raises the odds. |
| **Star quality** | The song itself. | Adds to the song's quality (`craft`, which critics then review) at release; quality sets how well a song holds after week 1 and how far radio takes it. |
| **Celebrity** | Attention. | Raises the odds of viral triggers. |
| **Core fans** (`s.sales.coreFans`) | The buyers: physical copies, first-week rush, tour sellouts. | A share of the Fame floor that grows with Star quality and Momentum. |

Weekly streams for a song, roughly:

```
streams = fameFloor × momentum × quality × freshness(week)  +  release-week rush  +  buzz
```

which gives the cases the game is built around:

- **Famous, bad song:** a big first week from the release rush, then a cliff because low quality decays fast. Momentum dips.
- **Unknown, viral song:** a tiny start, then buzz snowballs; the outperformance pours Fame XP in, so the unknown becomes known. If the follow-up flops, Momentum falls back: a one-hit wonder.
- **Famous but cold:** after flops or time away Momentum is low, so even a big name does weak numbers until a hit lands.

The old `player.fans` and `player.reach` fields are gone from saves. Old saves are migrated: their fans become Fame XP
(so the Fame floor lands near the old number) and Momentum starts at Steady.

## Where the data lives

Every released package (yours and the AI artists') carries `p.sales`, typed as `PackageSales`. Your career carries `s.sales`, typed as `PlayerSales`.

| Path | Type | Notes |
|---|---|---|
| `p.sales.kind` | `'song' \| 'album' \| 'video' \| 'tour'` | |
| `p.sales.weeks[]` | `SongWeek` / `AlbumWeek` / `VideoWeek` / `TourWeek` | One row per tracking week. Player releases keep every week with `days` (Fri–Thu) and `tracking`; AI releases keep only their latest row, without those two, to keep saves small. Each row has the chart `position` (null off chart). |
| `p.sales.chart` | `ChartRun` | Current, peak, weeks on chart, weeks at peak and the position `history` (whole life for yours, last 8 weeks for AI releases). |
| `p.sales.firstWeek` | `FirstWeek` | Release-week projection made on release day, cumulative by day, plus `final` once the week closes. |
| `p.sales.certification` | `Certification` | Current RIAA-style level. |
| `p.sales.totals` | per kind | Lifetime totals. |
| `p.sales.buzz`, `p.sales.radio` | song only | Buzz value, trend and triggers; radio formats, impact week and status. |
| `p.sales.shows[]` | tour only | Each date with capacity, price, status, sold, gross and a weekly `history` of cumulative tickets sold. |
| `s.sales.trackingWeek` | `TrackingWeek` | The week just charted. |
| `s.sales.listeners` | | Monthly listeners, by platform, by city (`byCity`, biggest first) and a weekly history. |
| `s.sales.certifications[]` | `CertificationEvent` | Appended once per new plaque: fire a ceremony per entry. |
| `s.sales.weekly[]` | `PlayerWeek` | Your whole catalogue per week (streams, downloads, radio, pure sales, income, momentum, Fame floor). |
| `s.music.chart`, `s.music.albumChart` | chart rows | Hot 100 and Billboard 200 rows, as before (rank, last, peak, weeks, movement), now with real `streams`, `radio`, `downloads`, `points` / `units`, `pure`, `streamUnits`, `trackUnits`. |

The older `p.weeklySales` / `p.totalSales` fields stay for the screens that already read them. They now hold the chart
metric: points for songs, units for albums, views for videos and gross for tours.

## How each kind of consumption works

### Streams (by platform)

The phone apps each show their own number. A song's streams split about 55% Spotify, 25% A Music and 20% YouTube; a
released music video moves more of it to YouTube. About 62% of Spotify streams are from paid accounts; A Music is all
paid; YouTube plays count as free (ad-supported video). Payouts per stream: Spotify paid $0.0045, Spotify free
$0.0012, A Music $0.0068, YouTube $0.0008, before your royalty share.

### Downloads (iTunes)

Small but steady: a little over 1 per 1,000 streams, plus a release-week rush from core fans. $0.90 per song to the rights holders.

### Radio

Not sales: audience impressions (spins × listeners), split by format (Pop, Rhythmic, R&B/Hip-Hop, Country, Latin, Adult
Contemporary). A genre is worked to its formats (Pop goes to Pop, Adult Contemporary and Rhythmic). A single impacts radio
the week after release, then climbs slowly over weeks towards a ceiling set by quality, Fame and how much it is
streaming; it peaks, then goes recurrent and fades. That slow climb is how songs peak months after release.

### Physical and digital album sales

Almost all physical sales happen in release week, from core fans; variants (signed copies, alternate covers, deluxe)
each add more. Digital album downloads follow the same curve, smaller.

## The charts

- **Hot 100 (songs):** points = premium streams + free/video streams × 0.5 + radio audience × 0.35 + downloads × 150.
  Recurrent rule: a song drops off after 20 weeks once below #50 (or 52 weeks below #25).
- **Billboard 200 (albums):** units = pure sales + track downloads ÷ 10 + premium streams ÷ 1,000 + free streams ÷ 2,500.
- **Videos:** weekly views.
- **Tracking week:** Friday to Thursday; the chart is revealed the Tuesday after.
- **Chart floors (`CHART_FLOOR`):** the game only simulates the top of the market, so a release also needs a minimum
  week to chart, however thin the field: 1.5M points for the Hot 100, 900K for Bubbling Under Hot 100 (#101 to #125,
  `p.sales.chart.bubbling`), and 2,000 units for the Billboard 200. Below that a release ranks past the chart.
  Roughly: an unknown (Fame 1, about 500 people) streams a few hundred a week; Bubbling Under takes an audience near
  1M (Fame 7), the Hot 100 about 2M (Fame 7.5), the top 10 about 20M (Fame 9.5), unless buzz carries the song.

## Certifications (RIAA style)

Gold 500,000 units, Platinum 1,000,000 (2× Platinum at 2M and so on), Diamond 10,000,000.
Songs: 1 unit = 1 download or 150 streams. Albums: 1 unit = 1 sale, 10 track downloads or 1,500 streams.

## Music videos, tours and festivals

- **Videos:** views come from your audience, the song's buzz and quality; `views24h` is premiere day; views count as
  YouTube streams of the song.
- **Tours:** tickets go on sale when the tour launches and sell week by week until each show; demand comes from core
  fans and audience in that region, against the venue size and ticket price. Each show records sold, capacity, gross and
  its weekly sell-through; the tour records boxscore totals (tickets, gross, sellout %, average price, merch).
  Songs on the setlist get a stream lift while the tour runs.
- **Festivals:** a flat fee by billing slot (opening, side stage, main stage, headliner) chosen from your audience; the
  set can produce a viral moment (Celebrity raises the odds) and gives the setlist a stream bump the week after.

## Your apps

Every number the phone apps show about you comes from this engine:

- **Spotify** and **Spotify for Artists**: your Spotify streams, monthly listeners (`s.sales.listeners.byPlatform.spotify`), cities and core fans.
- **A Music**: its charts and your artist page read the A Music share of the streams and `byPlatform.aMusic`, not Spotify's.
- **YouTube**: a music video's views are `p.sales.totals.views`. Your channel adds them to your songs' YouTube plays (the song's YouTube streams minus the video views it already counts) and lists those songs. Chart points and tour money are never counted as views.
- **Instagram**: a post's weekly likes are `postLikes` in `classic-market.js`: your audience engages at 2% plus 0.6% per Celebrity level above 1, tagged artists add 1% of theirs, and a post keeps 35% of its likes each week after the first. Followers are 25% of your audience plus 5% per Celebrity level above 1.
