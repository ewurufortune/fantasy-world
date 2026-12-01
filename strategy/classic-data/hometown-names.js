// Classic mode: names for the people from your backstory (classic-data/hometown.js). Each save draws its own cast from
// these lists, and no first name, last name or nickname is used twice in one save, so a mom, a cousin and an old friend
// never share a name. None of these overlap the handout strangers' names (handouts.js), so a stranger asking for money
// can't be mistaken for someone from home. Tests check both rules.

// [0] men, [1] women. Made-up names that fit the realms; no franchise character's name.
export const HOME_FIRST=[
 [
  'Abelard','Adalbert','Aelfric','Agilbert','Alaric','Aldric','Alwin','Ambrus','Anselm','Anwick','Archibald','Ardal','Arlen','Arnolf','Arvel',
  'Aubrey','Audric','Aurel','Baldric','Barnaby','Bartram','Bastian','Bede','Benedek','Berengar','Bertolf','Bertram','Blaise','Bramwell','Brannoc',
  'Brennick','Brice','Baldwin','Cadoc','Caedmon','Calder','Caradoc','Cassian','Castor','Cedran','Cenric','Cerdic','Clement','Colm','Conrad',
  'Corwin','Crispin','Cuthbert','Cyprian','Dacian','Dagobert','Darrow','Dashiel','Davin','Denholm','Dermot','Destan','Drustan','Dunstan','Eadric',
  'Eamon','Egbert','Elias','Emeric','Emrys','Endric','Ennis','Erland','Esmond','Evander','Ewan','Faramond','Fergus','Finnian','Fintan',
  'Florian','Fulke','Gareth','Garrick','Gavran','Gerolt','Gervase','Gilchrist','Giles','Godwin','Gorlan','Griffin','Gunnar','Gwyn','Hadrian',
  'Halden','Hamish','Hamlin','Harbin','Harlow','Hartwell','Herrick','Hewald','Hollis','Hugo','Idris','Ingram','Isidore','Ivo','Jago',
  'Jarvis','Jolyon','Joscelin','Kael','Kendric','Kenelm','Kester','Kilian','Lachlan','Laurent','Leander','Lennox','Leofric','Linus','Lorcan',
  'Lucan','Lucian','Madoc','Magnus','Malachy','Malvern','Marek','Matthias','Merrick','Morcant','Mordecai','Morrow','Niall','Nolan','Norris',
  'Odran','Oisin','Ormond','Orrin','Osgood','Osric','Oswin','Padraig','Piers','Quillon','Radulf','Rafe','Ragnall','Ranulf','Raoul',
  'Reinhold','Rennick','Rhodri','Roderick','Rolf','Rory','Rowan','Rupert','Sander','Sedric','Seward','Sigurd','Simeon','Soren','Stellan',
  'Talfryn','Tancred','Tarquin','Teague','Theobald','Tiernan','Tobin','Torvald','Tristan','Tybalt','Ulric','Valen','Varick','Vaughan','Wace',
  'Waldo','Warrick','Wendel','Wilfred','Winfrith','Wolcott','Wolfram','Wulfric','Wystan','Yorick','Ywain','Zebedee',
 ],
 [
  'Adela','Aelith','Agatha','Albreda','Aldith','Alienor','Alys','Amabel','Amice','Annora','Anstice','Ardith','Ariadne','Aveline','Avice',
  'Basilia','Beatrix','Benedicta','Berengaria','Bethan','Blanchefleur','Branwen','Briallen','Brisen','Cailin','Catrin','Cecily','Ceridwen','Christabel','Clemence',
  'Clotilde','Columba','Coralie','Cressida','Dagny','Delwyn','Demelza','Dervla','Dulcie','Edda','Edeline','Eira','Elfrida','Ellyn','Elowen',
  'Elspeth','Emmeline','Emony','Enid','Ermengarde','Esclarmonde','Estrild','Esyllt','Ethelind','Eudora','Eulalie','Evadne','Eveleen','Fenella','Ffion',
  'Flora','Freya','Gillian','Gisela','Gráinne','Grisel','Gunhild','Gwenllian','Gwendolen','Hawise','Heledd','Helewise','Hilda','Honora','Idonea',
  'Ilse','Imelda','Isaura','Isemay','Isolde','Jehanne','Jessamy','Jocosa','Juliana','Katell','Leofwyn','Lettice','Liesel','Linnea','Linnet',
  'Lowri','Mabyn','Maelis','Mahault','Malkin','Margery','Maud','Meredith','Mirabel','Nerys','Nesta','Niamh','Odette','Orla','Osyth',
  'Petronella','Rhiannon','Rohesia','Rosamund','Sabine','Saoirse','Seren','Sidonie','Sybilla','Tegan','Thomasina','Tiphaine','Ursula','Wenna','Ysmay',
  'Ysolde','Yseult','Zinnia','Aldreda','Amphelisia','Brangwen','Cerys','Dameta','Ebba','Eluned','Ermentrude','Euphemia','Gwladys','Hildegard','Ingeborg',
  'Iseult','Jacquetta','Juetta','Kenwyn','Lisabet','Mabilia','Melangell','Morgause','Nonna','Oriel','Pernel','Ragna','Richenda','Roswitha','Sanchia',
  'Solveig','Swanhild','Tangwystl','Theda','Wilmett','Wynflaed','Yolande','Aenor','Clarimond','Dorcas','Eglantine','Gwenith','Brigantia','Melisa',
 ],
];

// Family names: made-up houses, villages and trades.
export const HOME_LAST=[
 'Ambergrave','Ashcombe','Ashdown','Barrowmere','Bellamy','Blackthorn','Brackenridge','Bramblecote','Burrowes','Candlewick','Caskwell','Cinderford','Coldbrook','Crowther','Dalesworth',
  'Deepwell','Dimmock','Dunmore','Eastgate','Elderberry','Elmsworth','Emberly','Fairbairn','Faircloth','Fallowfield','Fennimore','Fernsby','Foxhollow','Galewood','Gildersleeve',
  'Goldcrest','Greenhalgh','Greymantle','Hallowmere','Harrowgate','Hartley','Hawkridge','Hearthstone','Heathersage','Hobday','Hollins','Inglethorpe','Ironside','Jessop','Kestrel',
  'Kettleby','Kingsmere','Lanyon','Larkspur','Lindley','Lockwood','Loxley','Marchbank','Marlowe','Meadowcroft','Merrow','Millbrook','Mossgrove','Netherby','Nettlefold',
  'Northwold','Norwood','Oldcastle','Ormsby','Pelham','Pennywhistle','Penrose','Quarrington','Quickfoot','Ratcliffe','Redfern','Rowntree','Rushford','Saltmarsh','Sandford',
  'Scarrow','Sedgwick','Shepherdson','Silverbrook','Sorrell','Stagg','Stonebridge','Strongbow','Swiftwater','Talgarth','Tallowby','Thackeray','Thistlewood','Thornfield','Tillingham',
  'Treharne','Tunstall','Upcott','Vane','Wainscott','Wakefield','Warbeck','Wetherby','Whitethorn','Whitlock','Wickham','Willowby','Windermere','Winterbourne','Woodhouse',
  'Wrenfield','Yardley','Yarrow','Yewdale','Ashgrove','Brightmoor','Copperkettle','Dunwold','Fallowmere','Hazeldene','Highcombe','Ivybridge','Kettlewell','Mapleton','Oakhurst',
  'Rainford','Stillwater','Tamworth',
];

// Village nicknames for the friends who stayed in the Shire (the Hobbit who left the Shire backstory).
export const BLOCK_NICKS=[
 'Tater','Nibs','Tuck','Button','Muffin','Sprout','Toadstool','Mossy','Puddle','Badger','Dumpling','Copper','Hazelnut','Bumble','Nutmeg',
  'Sorrel','Thatch','Pickle','Clover','Teasel','Crumpet','Thimble','Burdock','Wick','Acorn','Bramble','Pudding','Fennel','Gooseberry','Turnip',
  'Mushroom','Haystack','Conker','Bluebell','Tinker','Pebble','Beetle','Sparrow','Ladle','Parsnip',
];
// Road names: what people call each other on the Wall, on the road and in the witchers' keep.
export const ONLINE_HANDLES=[
 'Crowfoot','Ashwhistle','Greywing','Old Lantern','Saltbeard','Thornhand','Nightjar','Frostmane','Emberjack','Ironquill','Rook','Halfpenny',
  'Ten Toes','Mudlark','Lampwick','Coldsnap','Owlet','Driftwood','Tinderbox','Moth','Sootface','Hollowbones','Whitecap','Kettle',
  'Quickknife','Bitterleaf','Snowshoe','Grimsby','Longshanks','Cinder','Hookjaw','Blackwell','Wyrmscale','Patches','Tallowcandle','Lanky Wat',
];
