// The Realms' people: the heroes, wizards, witchers, lords and kings of the big fantasy worlds, plus the innkeepers,
// smiths and guards who fill Fantasy World's map (docs/world.md). The famous names are the franchises' own characters
// (Fortune's call, 2026-12-01). They are built from the game's own rig with the outfit generator, never drawn to look
// like an actor, and they never come up as dates: the romance opportunities (vc-date) only go to the made-up locals.
// Every franchise character is a grown adult here (the Wizarding World is set after the war).
// Each person can be in the room at the places their crowd gathers (VICE_VENUES), walks up with the opportunities in
// `offers`, and is one of the people who call with those opportunities (classic-data/vice-city.js reads `offers`).
// Heroes also have a realm, which puts them on that realm's Hall of Heroes (classic-stream.js). Internal realm ids:
// 'twitch' = Westeros, 'youtube' = Middle-earth, 'kick' = The Continent ('' = on no board).
//
// Row: [key, name, grade, sex (m/f), skin (0 light, 1 dark), realm, who they are, offers]
const CROWDS={
 westeros:{name:'Westeros',rows:[
  ['daenerys','Daenerys Targaryen','S','f',0,'twitch','Mother of Dragons, Breaker of Chains. Drogon sleeps on the cliffs above Dragonstone and she still wants the Iron Throne',['sl-car','sl-contract','sl-celeb-guest']],
  ['jon-snow','Jon Snow','A','m',0,'twitch','Once Lord Commander of the Night’s Watch, now back at Winterfell. Knows nothing, says less, fights better than anyone in the North',['sl-collab','sl-fight','sl-creator-group']],
  ['tyrion','Tyrion Lannister','A','m',0,'twitch','Hand of the King. Drinks, knows things, and books every feast in King’s Landing worth going to',['sl-talkshow','sl-guest','vc-intro']],
  ['cersei','Cersei Lannister','A','f',0,'twitch','Queen in the Red Keep. Remembers every slight and pays every debt',['sl-contract','sl-frontpage']],
  ['jaime','Jaime Lannister','B','m',0,'twitch','Kingslayer with a golden hand. Still the best tourney rider in the capital',['sl-showmatch','sl-fight']],
  ['arya','Arya Stark','B','f',0,'twitch','No one. Trained in Braavos, back in the North, and faster with Needle than you are with anything',['sl-challenge','sl-speedrun','sl-fight']],
  ['sansa','Sansa Stark','B','f',0,'twitch','Lady of Winterfell. Runs the North’s feasts, its ledgers and its people',['sl-guest','sl-charity','sl-merch']],
  ['brienne','Brienne of Tarth','B','f',0,'twitch','The first woman knighted in the Seven Kingdoms. Trains anyone willing to get knocked down',['sl-fight','sl-showmatch']],
  ['bronn','Bronn of the Blackwater','B','m',0,'twitch','Sellsword turned lord. Will teach you a dirty trick for a fair price',['sl-fight','sl-adread','vc-hang-out']],
  ['tormund','Tormund Giantsbane','B','m',0,'twitch','Wildling chief beyond the Wall. Loud, kind, and always at the Castle Black mess table',['sl-house-party','sl-challenge','vc-hang-out']],
  ['davos','Davos Seaworth','C','m',0,'twitch','The Onion Knight. Smuggler turned Hand, carves little wooden stags for children',['sl-trip','sl-charity']],
  ['samwell','Samwell Tarly','C','m',0,'twitch','Maester of the Citadel in Oldtown. Writes everything down',['sl-book','sl-documentary']],
  ['varys','Varys','C','m',0,'','The Spider. Has a little bird in every hall from Winterfell to Dorne',['sl-frontpage','vc-intro']],
  ['missandei','Missandei of Naath','C','f',1,'twitch','Daenerys’s adviser. Speaks nineteen languages and translates for the Unsullied',['sl-guest','sl-talkshow']],
  ['grey-worm','Grey Worm','C','m',1,'twitch','Commander of the Unsullied. Drills his spearmen at dawn on the King’s Landing walls',['sl-fight','sl-showmatch']],
  ['podrick','Podrick Payne','D','m',0,'twitch','Brienne’s squire. Sings surprisingly well at feasts',['sl-collab','vc-hang-out']],
  ['hot-pie','Hot Pie','D','m',0,'','Baker at the Inn at the Crossroads. Makes a direwolf loaf for anyone who asks',['sl-adread','sl-meetup']],
 ]},
 middleearth:{name:'Middle-earth',rows:[
  ['gandalf','Gandalf','S','m',0,'youtube','Gandalf the White. Turns up exactly when he means to, with fireworks for Bilbo’s party in his cart',['sl-celeb-guest','sl-early-access','sl-trip']],
  ['aragorn','Aragorn','S','m',0,'youtube','King Elessar of Gondor and Arnor. Still sits in the corner of The Prancing Pony with his hood up when he can',['sl-contract','sl-collab','sl-creator-group']],
  ['legolas','Legolas','A','m',0,'youtube','Prince of the Woodland Realm. Counts his kills against Gimli and wins',['sl-showmatch','sl-challenge']],
  ['gimli','Gimli','A','m',0,'youtube','Son of Glóin, Lord of the Glittering Caves. Will out-drink and out-talk anyone at the Green Dragon',['sl-challenge','sl-house-party']],
  ['galadriel','Galadriel','A','f',0,'','Lady of Lothlórien. Gives gifts that turn out to matter',['sl-celeb-guest','sl-early-access']],
  ['frodo','Frodo Baggins','B','m',0,'youtube','The Ring-bearer. Writes the Red Book at Bag End and doesn’t talk about the Mountain',['sl-book','sl-guest']],
  ['samwise','Samwise Gamgee','B','m',0,'youtube','Mayor of the Shire and the best gardener in it. Cooks for everybody',['sl-charity','sl-meetup','vc-hang-out']],
  ['elrond','Elrond','B','m',0,'','Lord of Rivendell. Healer, host, and chair of every council worth sitting on',['sl-talkshow','sl-documentary']],
  ['arwen','Arwen Undómiel','B','f',0,'youtube','Queen of Gondor, Elrond’s daughter, the best rider in Rivendell',['sl-car','sl-guest']],
  ['eowyn','Éowyn','B','f',0,'youtube','Shieldmaiden of Rohan, Lady of Ithilien. Slew the Witch-king on the Pelennor Fields',['sl-fight','sl-car']],
  ['faramir','Faramir','C','m',0,'youtube','Prince of Ithilien. Captain of Gondor’s rangers, reader of old books',['sl-book','sl-collab']],
  ['boromir','Boromir','B','m',0,'youtube','Captain of the White Tower. Blows the Horn of Gondor at every tourney',['sl-fight','sl-showmatch']],
  ['merry','Merry Brandybuck','C','m',0,'youtube','Master of Buckland. Knight of the Riddermark and a good friend at the bar',['sl-house-party','sl-collab']],
  ['pippin','Pippin Took','C','m',0,'youtube','Thain of the Shire, Guard of the Citadel. Can’t keep quiet about anything',['sl-challenge','vc-hang-out']],
  ['bilbo','Bilbo Baggins','C','m',0,'','There and back again. Throws the biggest birthday party the Shire has ever seen',['sl-book','sl-house-party']],
  ['butterbur','Barliman Butterbur','D','m',0,'','Landlord of The Prancing Pony in Bree. Forgets everything except your tab',['sl-meetup','vc-intro']],
 ]},
 wizarding:{name:'The Wizarding World',rows:[
  ['harry','Harry Potter','S','m',0,'','Head of the Auror Office. The Boy Who Lived, grown up and tired of being stared at in Hogsmeade',['sl-celeb-guest','sl-fight','sl-collab']],
  ['hermione','Hermione Granger','A','f',0,'','Minister for Magic. Has read every book in the Hogwarts library and wants you to read one too',['sl-book','sl-talkshow','sl-charity']],
  ['ron','Ron Weasley','B','m',0,'','Runs Weasleys’ Wizard Wheezes in Hogsmeade with George. Chess genius, Chudley Cannons fan',['sl-adread','sl-showmatch','vc-hang-out']],
  ['ginny','Ginny Potter','B','f',0,'','Former Holyhead Harpies Chaser, now the Daily Prophet’s Quidditch writer',['sl-football','sl-frontpage']],
  ['neville','Neville Longbottom','B','m',0,'','Herbology professor at Hogwarts. Pulled the Sword of Gryffindor from the Sorting Hat',['sl-charity','sl-guest']],
  ['luna','Luna Lovegood','B','f',0,'','Edits The Quibbler. Believes in Crumple-Horned Snorkacks and in you',['sl-podcast','sl-documentary','vc-intro']],
  ['mcgonagall','Minerva McGonagall','A','f',0,'','Headmistress of Hogwarts. Fair, strict, secretly loves Quidditch',['sl-talkshow','sl-football']],
  ['hagrid','Rubeus Hagrid','B','m',0,'','Keeper of Keys and Grounds at Hogwarts. Will introduce you to a creature he probably shouldn’t have',['sl-car','sl-challenge']],
  ['george','George Weasley','C','m',0,'','The other half of Weasleys’ Wizard Wheezes. Every new product gets tested on somebody',['sl-early-access','sl-merch']],
  ['rosmerta','Madam Rosmerta','C','f',0,'','Landlady of The Three Broomsticks in Hogsmeade. Hears everything first',['sl-meetup','vc-intro']],
  ['kingsley','Kingsley Shacklebolt','B','m',1,'','Former Minister for Magic. Deep voice, calm hands, still duels like an Auror',['sl-fight','sl-contract']],
  ['angelina','Angelina Johnson','C','f',1,'','Captain of the Wimbourne Wasps’ reserve side. Fastest Chaser in the league',['sl-football','sl-challenge']],
  ['lee-jordan','Lee Jordan','C','m',1,'','The voice of Quidditch commentary on the wireless',['sl-podcast','sl-frontpage']],
 ]},
 continent:{name:'The Continent',rows:[
  ['geralt','Geralt of Rivia','S','m',0,'kick','The White Wolf. A witcher from Kaer Morhen who takes contracts nobody else will, and grunts about it',['sl-fight','sl-collab','sl-creator-group']],
  ['yennefer','Yennefer of Vengerberg','A','f',0,'kick','Sorceress. Smells of lilac and gooseberries, and does not suffer fools',['sl-early-access','sl-contract']],
  ['ciri','Ciri','A','f',0,'kick','Lady of Space and Time, trained at Kaer Morhen. Rides Kelpie through Novigrad faster than the guards can shout',['sl-speedrun','sl-challenge','sl-fight']],
  ['dandelion','Dandelion','B','m',0,'kick','Bard, poet, owner of The Chameleon. Will turn your deeds into a song whether you like it or not',['sl-podcast','sl-house-party','sl-raid-train']],
  ['priscilla','Priscilla','B','f',0,'kick','The Lark. Sings The Wolven Storm at The Chameleon and the whole room goes quiet',['sl-podcast','sl-celeb-guest']],
  ['triss','Triss Merigold','B','f',0,'kick','Sorceress hiding mages out of Novigrad under the Church of the Eternal Fire’s nose',['sl-early-access','sl-guest']],
  ['vesemir','Vesemir','B','m',0,'kick','The oldest witcher at Kaer Morhen. Teaches the Gauntlet and cooks a terrible stew',['sl-fight','sl-showmatch']],
  ['zoltan','Zoltan Chivay','C','m',0,'kick','Dwarf, axe, a parrot that swears. Plays Gwent at The Chameleon for the fun of it',['sl-showmatch','vc-hang-out']],
  ['lambert','Lambert','C','m',0,'kick','Witcher with a sharp tongue. Hates everyone, shows up anyway',['sl-challenge','sl-collab']],
  ['eskel','Eskel','C','m',0,'kick','Witcher with a scarred face and the kindest manners at Kaer Morhen',['sl-collab','sl-trip']],
  ['sigismund','Sigismund Dijkstra','B','m',0,'','Former Redanian spymaster. Owns half of Novigrad’s bathhouses and all of its secrets',['sl-contract','vc-intro']],
 ]},
 narnia:{name:'Narnia',rows:[
  ['peter','Peter Pevensie','A','m',0,'','High King Peter the Magnificent of Cair Paravel',['sl-contract','sl-fight']],
  ['susan','Susan Pevensie','B','f',0,'','Queen Susan the Gentle. Best archer in Narnia',['sl-showmatch','sl-charity']],
  ['edmund','Edmund Pevensie','B','m',0,'','King Edmund the Just. Learned the hard way and judges fairly',['sl-talkshow','sl-guest']],
  ['lucy','Lucy Pevensie','B','f',0,'','Queen Lucy the Valiant. First through the wardrobe, first to believe',['sl-charity','sl-meetup']],
  ['caspian','Caspian','A','m',0,'','King Caspian the Tenth. Sails the Dawn Treader to the edge of the world',['sl-trip','sl-car']],
  ['tumnus','Mr. Tumnus','C','m',0,'','The faun under the lamp-post in the Lantern Waste. Tea, sardines on toast, and a flute',['sl-guest','vc-hang-out']],
  ['trumpkin','Trumpkin','D','m',0,'','Red dwarf, the king’s messenger. Doesn’t believe in lions until he has to',['sl-trip','sl-challenge']],
  ['aravis','Aravis Tarkheena','C','f',1,'','Calormene noblewoman who rode north to Narnia and never looked back',['sl-car','sl-speedrun']],
 ]},
 locals:{name:'Locals',rows:[
  ['wren','Wren (Barmaid at The Prancing Pony)','C','f',0,'','Pours the ale in Bree and knows every traveller by their boots',['vc-date','vc-hang-out','sl-meetup']],
  ['hal','Hal (Smith on the Street of Steel)','C','m',0,'','Forges blades for half the knights in King’s Landing. Burns easy, laughs easier',['vc-date','sl-merch']],
  ['maera','Maera (Flower seller in Hierarch Square)','C','f',1,'','Sells roses from Toussaint by the Novigrad fountain',['vc-date','vc-intro']],
  ['corin','Corin (Gate guard of Minas Tirith)','C','m',0,'','Guards the Great Gate on the first circle. Lets you in if you make him laugh',['vc-date','vc-hang-out']],
  ['isolde','Isolde (Stable master in Hogsmeade)','C','f',0,'','Keeps the Thestrals fed and the carriages running to the castle',['vc-date','sl-car']],
  ['tobin','Tobin (Ferryman on Blackwater Bay)','D','m',1,'','Rows anyone across the bay for a copper and a story',['vc-date','sl-trip']],
  ['elsbeth','Elsbeth (Cook at the Castle Black mess)','D','f',0,'','Feeds the Night’s Watch. Her stew is the warmest thing north of Winterfell',['vc-date','vc-hang-out']],
  ['oren','Oren (Gold Cloak sergeant)','D','m',0,'','City Watch sergeant at the Mud Gate. Seen it all, fined most of it',['sl-charity']],
 ]},
};

import {KEEP_POP} from '../classic-vice.js';
import {lookForNpc} from '../../src/classic/vice/npc-looks.mjs';
import {generateRandomCharacter} from '../../src/random-character.mjs';
/** Ids of Popstar celebrities still around in the Realms: none (KEEP_POP is empty). */
export function keepIds(){return new Set(KEEP_POP);}

// Where each crowd gathers. A place's crowd is everyone whose crowd lists it.
const HANGOUTS={
 westeros:['winterfell','castleblack','kingslanding','events','court','police','club'],
 middleearth:['minastirith','rivendell','hobbiton','bree','home','mountdoom','yacht'],
 wizarding:['hogwarts','hogsmeade','bree','events'],
 continent:['novigrad','kaermorhen','club','events'],
 narnia:['cairparavel','lanternwaste','yacht','events'],
 locals:['bree','home','kingslanding','novigrad','minastirith','hogsmeade','castleblack','police','court','club'],
};
export const VICE_CROWDS=Object.fromEntries(Object.entries(CROWDS).map(([id,c])=>[id,c.name]));

const hash=t=>{let h=2166136261;for(const ch of t)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;return h;};

/** The Realms' people as celebrities: {id, name, grade, roles, offers, look, vice, crowd, platform, blurb}.
 * Anyone with a hand-dressed look in src/classic/vice/npc-looks.mjs wears it; everyone else gets a look from Popstar's
 * outfit generator (everydayLook below), seeded by the person so it never changes. The row's skin column wins. */
export function vicePeople(celebs){
 return Object.entries(CROWDS).flatMap(([crowd,c])=>c.rows.map(([key,name,grade,sex,skin,platform,blurb,offers])=>{
  const own=lookForNpc(name)||lookForNpc(key);
  return {id:`vc_${key}`,name,grade,roles:['vice',crowd],offers,look:own?{...own,skinTone:skin}:everydayLook(`fw:${key}`,sex,skin),vice:true,crowd,platform,blurb};
 }));
}

/** Who can be in the room at each Vice City place: the crowds that hang out there, plus the stars who stayed. */
export function viceVenues(people,celebs){
 const out={};
 for(const p of people)for(const pl of HANGOUTS[p.crowd]||[])(out[pl]||(out[pl]=[])).push(p.id);
 return out;
}

/** A streamer city's own people (stream-cities/), built the same way as Miami's: rows by crowd, a hand-dressed look
 * when there is one, otherwise a borrowed look. Ids are `<city>_<key>`, crowds `<city>:<crowd>`, so they never land in
 * Miami's rooms; they're in the room only at the places their crowd hangs out in their own city (streamCityVenues). */
export function streamCityPeople(city,celebs){
 return Object.entries(city.people||{}).flatMap(([crowd,c])=>c.rows.map(([key,name,grade,sex,skin,platform,blurb,offers])=>{
  const set=city.looks?.[key],own=typeof set==='object'&&set?set:lookForNpc(name)||lookForNpc(key);
  return {id:`${city.id}_${key}`,name,grade,roles:['vice',crowd],offers,look:own?{...own,skinTone:skin}:everydayLook(`${city.id}:${key}`,sex,skin,typeof set==='number'?set:0,city.hair,city.dress),vice:true,city:city.id,crowd:`${city.id}:${crowd}`,platform,blurb};
 }));
}
// The rig's sequin and chrome fabrics (10 to 13) are stage wear: nobody wears them to the market or the office.
const STAGE_FABRICS=new Set([10,11,12,13]);
/** A look from Popstar's outfit generator (src/random-character.mjs), seeded by the person so it never changes, rolled
 * again until it's in everyday fabrics (and, if the city lists them, one of its hair colours). A city's `looks` can
 * hand-dress someone ({key: rig look}) or skip to a later roll ({key: n}) when a roll doesn't suit them. */
function everydayLook(key,sex,skin,from=0,hair=null,dress=null){
 for(let n=from;;n++){
  let seed=hash(`${key}#${n}`);const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const look=generateRandomCharacter(rng,{bodyType:sex==='f'?1:0,skinTone:skin});
  const ok=!Object.entries(look).some(([k,v])=>/Variant$/.test(k)&&STAGE_FABRICS.has(v))&&(!hair||hair.includes(look.hairColor))&&(!dress||dress(look));
  if(ok||n>from+60)return look;
 }
}
/** Who can be in the room at each of a streamer city's places: its crowds by `hangouts`, plus `hangouts.visitors`
 * ({place: [celebrity ids]}) for people from elsewhere who turn up there. */
export function streamCityVenues(city,people){
 const out={},add=(pl,id)=>{(out[pl]||(out[pl]=[])).includes(id)||out[pl].push(id);};
 for(const p of people)if(p.city===city.id)for(const pl of city.hangouts[p.crowd.slice(city.id.length+1)]||[])add(pl,p.id);
 for(const [pl,ids] of Object.entries(city.hangouts.visitors||{}))for(const id of ids)add(pl,id);
 return out;
}
