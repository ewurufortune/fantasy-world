# Fantasy World: the world list

Fantasy World is the app factory's fantasy life sim, seeded from Going Live (streamer-life main @ 439eaab). You arrive
in Bree with a sword, a room above The Prancing Pony and nobody who knows your name, and you climb until the bards in
every realm sing about you and you are crowned champion at the Tourney of the Hand.

The world is an amalgamation of the big fantasy franchises on one continent map: Westeros, Middle-earth, the Wizarding
World, the Witcher's Continent and Narnia. It is a life simulator, so it uses those worlds' real places and characters
as NPCs (built from the game's own rig, never drawn to look like an actor, and never offered as dates). Romance options,
innkeepers, smiths, guards and other locals are made up.

- On-device name **Fantasy World**. Store name **Fantasy World: Life Sim** (App Store search on 2026-12-01 found no app
  with that name). Store name, subtitle, keywords and screenshots stay free of franchise names and logos (guideline
  5.2.1, see below).
- Bundle id / package `com.fortuneewuru.fantasyworld`, scheme `fantasyworld`, repo `ewurufortune/fantasy-world`.
- Products (RevenueCat entitlements `premium` and `god_mode`): `fw_cash_30k`, `fw_cash_100k`, `fw_cash_250k`,
  `fw_cash_600k` (consumable), `fw_premium_monthly` $2.99, `fw_premium_yearly` $12, `fw_godmode_monthly` $8.99,
  `fw_godmode_yearly` $30.

## IP note (guideline 5.2.1)

Franchise character and place names belong to HBO / George R. R. Martin, the Tolkien Estate / Middle-earth
Enterprises, Warner Bros. / J.K. Rowling, CD Projekt / Andrzej Sapkowski and the C.S. Lewis Company. Apple can reject an
app that uses them without permission. Mitigation built in:
- No franchise names, logos, fonts or key art in the icon, store name, subtitle, keywords or screenshots.
- No actor likenesses: every character is our own rig with the outfit generator.
- Every franchise name a player sees comes from `strategy/classic-data/fantasy-names.js`, so a store build can swap to
  "inspired by" names (Winterfell becomes the Wolf's Keep) in one place.

## Mapping from Going Live

| Going Live | Fantasy World |
|---|---|
| Every action at a place is a stream | Every action at a place is a **deed**, and the bards carry it |
| Twitch / YouTube / Kick (your main platform) | **Westeros / Middle-earth / The Continent**: the realm whose banner you ride under. Westeros has the biggest crowd but the crown takes half your tithes; the Continent is small but you keep almost all of it; Middle-earth sits between |
| Followers | **Bannermen** |
| Viewers | **Onlookers** |
| Clips onto the other platform | **Tales** (bards carry your deed to the other realms) |
| Tips | **Tribute** (coin the crowd throws) |
| Subs (weekly) | **Tithes** (weekly, from your bannermen, cut by the crown) |
| Exclusive platform contract | **Sworn oath** to one realm's crown |
| Follower milestones open actions and events | Bannermen milestones open deeds and **great events** |
| Twitch / YouTube / Kick Top 50 | **The Hall of Heroes**: a top 50 per realm |
| The Streamer Awards | **The Tourney of the Hand** (one night, King's Landing) |
| Suspension / controversy | **Banished** from a realm for a reckless deed, or a **scandal** |
| Big Stream | **The Great Quest**: pick the quest, a companion and a patron house, spread the rumour, see it land on the Bards' Board |

Stats stay Fame, Celebrity and Star quality plus Momentum. Tiers stay Unknown to S-list.

## The map: The Realms (`vicecity`)

One continent map, rendered day and night. Internal city id stays `vicecity` so saves, map art and tests keep working.
North is Westeros's cold country, the middle is Middle-earth, the east is the Continent, the south-west coast is
Narnia, and the Wizarding World sits in the Highland glens in the north-west.

| id | Place | Franchise | Map `at` (2000 x 1200) | What it is |
|---|---|---|---|---|
| `winterfell` | Winterfell | Westeros | [950,280] | The Starks' grey castle: the Great Hall, the training yard, the godswood heart tree, the crypts and the hot springs |
| `castleblack` | Castle Black | Westeros | [900,90] | The Night's Watch fortress at the foot of the Wall: the lift cage, the mess hall, ravens, Tormund's wildlings beyond |
| `kingslanding` | King's Landing | Westeros | [1300,560] | The capital on Blackwater Bay: the Red Keep, the Great Sept of Baelor, Flea Bottom and the Street of Steel |
| `minastirith` | Minas Tirith | Middle-earth | [960,860] | The White City of Gondor: seven walled tiers, the Citadel, the White Tree and the beacon on Amon Dîn |
| `rivendell` | Rivendell | Middle-earth | [730,520] | Elrond's house in the hidden valley: waterfalls, the Hall of Fire, the library and the Council terrace |
| `hobbiton` | Hobbiton | Middle-earth | [250,640] | The Shire village: Bag End under the Hill, the Party Tree, the Green Dragon in Bywater and Sam's garden |
| `bree` | Bree | Middle-earth | [470,620] | The crossroads town where you start: The Prancing Pony, Barliman Butterbur's taproom, the West Gate |
| `hogwarts` | Hogwarts | Wizarding World | [300,170] | The castle on the loch: the Great Hall, the Quidditch pitch, the Defence Against the Dark Arts classroom |
| `hogsmeade` | Hogsmeade | Wizarding World | [470,250] | The all-wizard village: The Three Broomsticks, Honeydukes, Ollivanders' branch shop, the Shrieking Shack |
| `novigrad` | Novigrad | The Continent | [1720,420] | The free city on the Pontar delta: Hierarch Square, the harbour, the Temple Isle and the Rosemary and Thyme |
| `kaermorhen` | Kaer Morhen | The Continent | [1780,180] | The witchers' ruined keep in the Blue Mountains: the Gauntlet, the training courtyard, Vesemir's kitchen |
| `cairparavel` | Cair Paravel | Narnia | [420,1040] | The four-throne castle on the Eastern Sea, at the mouth of the Great River |
| `lanternwaste` | The Lantern Waste | Narnia | [200,900] | The snowy wood around the lamp-post, Mr. Tumnus's cave and the way to the Stone Table |
| `mountdoom` | Mount Doom | Middle-earth | [1260,1000] | The volcano in Mordor. Opens at 1M bannermen; the Sammath Naur and the long climb |
| shared `club` | The Chameleon | The Continent | [1820,520] | Dandelion's cabaret in Novigrad: Priscilla on stage, Gwent tables (no stakes), wine and song |
| shared `events` | The Tourney Grounds | Westeros | [1420,480] | The lists outside the Mud Gate of King's Landing: stands, pavilions and the Tourney of the Hand |
| shared `home` | Your room at The Prancing Pony | Middle-earth | [520,700] | A low room over the yard in Bree |
| shared `court` | The Small Council Chamber | Westeros | [1240,470] | In the Red Keep, where charges are heard |
| shared `police` | The Gold Cloaks' Barracks | Westeros | [1360,650] | The City Watch of King's Landing |
| shared `yacht` | Your ship at the Grey Havens | Middle-earth | [80,560] | A swan-prowed ship at Círdan's harbour |

The other Going Live cities (London, Los Angeles, Lagos, Tokyo, Sydney, São Paulo) are hidden. Premium unlocks premium
backstories, all save slots, God Mode and no ads.

## Great events (bannermen milestones, every year in their month)

| Bannermen | Event | Where | Month |
|---|---|---|---|
| 1K | Bilbo's Birthday Party | The Party Field, Hobbiton | September |
| 10K | The Quidditch Final | Hogwarts | May |
| 50K | The Council of Elrond | Rivendell | October |
| 100K | Priscilla sings at The Chameleon | The Chameleon, Novigrad | July |
| 250K | The Lighting of the Beacons | Minas Tirith | March |
| 500K | The Coronation at Cair Paravel | Cair Paravel | June |
| 1M | The Tourney of the Hand | The Tourney Grounds, King's Landing | December |

## Cast (franchise characters as NPCs, all adults)

- **Westeros:** Jon Snow, Arya Stark, Sansa Stark, Bran Stark, Tyrion Lannister, Cersei Lannister, Jaime Lannister,
  Daenerys Targaryen, Brienne of Tarth, Samwell Tarly, Davos Seaworth, Sandor Clegane, Bronn, Varys, Petyr Baelish,
  Tormund Giantsbane, Podrick Payne, Hot Pie.
- **Middle-earth:** Gandalf, Aragorn, Legolas, Gimli, Frodo Baggins, Samwise Gamgee, Bilbo Baggins, Merry Brandybuck,
  Pippin Took, Elrond, Arwen, Galadriel, Boromir, Faramir, Éowyn, Barliman Butterbur.
- **Wizarding World** (after the war, so everyone is grown): Harry Potter (Auror), Hermione Granger (Ministry of Magic),
  Ron Weasley (Weasleys' Wizard Wheezes), Neville Longbottom (Herbology professor), Luna Lovegood (The Quibbler), Minerva
  McGonagall (headmistress), Rubeus Hagrid, Madam Rosmerta, George Weasley, Ginny Potter (Holyhead Harpies).
- **The Continent:** Geralt of Rivia, Yennefer of Vengerberg, Ciri, Dandelion, Priscilla, Triss Merigold, Vesemir,
  Zoltan Chivay, Lambert, Eskel.
- **Narnia:** Peter, Susan, Edmund and Lucy Pevensie, Caspian, Mr. Tumnus, Trumpkin. Aslan is spoken of, never drawn.

Made-up locals (romance and street roles): first name plus title, for example Wren (barmaid at The Prancing Pony),
Hal (smith on the Street of Steel), Maera (Novigrad flower seller), Corin (Gondor gate guard).

## Backstories

Sellsword from Bree (start), Night's Watch deserter turned honest, Hobbit who left the Shire, Hogwarts dropout, Witcher
school washout, Narnian foundling, Highborn second son or daughter (premium, the "nepo baby" slot).

## Rules carried in

- Specific names everywhere: named characters, real franchise places and events, named inns, ships and houses. No
  generic "a tavern" or "a lord".
- No gambling, betting, casino, lottery, crypto or trading references. Gwent is played for fun, never for coin. Dice
  games do not appear. No health or medical claims: healing is a story beat (Elrond, a potion), never advice.
- Violence is fantasy-level and bloodless: sword fights, monsters, duels. Age rating: infrequent/mild fantasy violence,
  infrequent/mild alcohol references (taverns), no simulated gambling, no mature themes.

## Art direction

- **Map:** a painterly 3D continent rendered in Blender from a high three-quarter angle, like a model table: snow and
  grey stone in the north, green hills and white towers in the middle, a dark volcano in the south-east, a warm sea
  coast for Narnia. Each place is a recognisable built landmark (Winterfell's towers, the Wall, Minas Tirith's tiers,
  Hogwarts on the loch) with its name painted on a banner, not floating text. Night: torches, window light, moonlit
  water, the Wall glowing pale.
- **Places:** golden-hour or torch-lit interiors and courtyards, dressed with props (banners, barrels, books, horses,
  candles), one to three silhouettes in the background.
- **UI:** parchment and dark leather with gold trim, high-contrast titles in one serif family (Cinzel for display,
  Spectral for UI), 3D raised cards. Avoid: franchise logos and fonts, actor likenesses, blood.
