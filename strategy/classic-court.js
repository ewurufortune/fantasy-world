// Fantasy World: the court. Every place on the Realms map has one (Winterfell's Great Hall, the Red Keep's throne room,
// the Prancing Pony's common room). The ruler sits there with their champion, and the people around them change week
// to week: their family, their officers, and the representatives of the houses and orders of the region.
//
// Tap someone at court and act on them:
//  · the ruler: declare war (only then can you raid or capture the place, classic-conquest.js), then march on it;
//  · anyone: challenge them to a duel (beat a place's champion and the gate is easier to take while you're at war);
//  · anyone carrying something worth having: steal it;
//  · an order's or a house's representative: bribe them or lean on them, so their men stay home when you attack.
// Get caught and the court throws you out for a few weeks. All of it is bloodless: duels end when someone yields.
import {internals as I} from './classic.js';
import {level} from './classic-star.js';
import {mail} from './classic-career.js';
import {REALM_HOLDS,ensureConquest,duelLevel,placeName,defenders} from './classic-conquest.js';

const GRADE_LEVEL={D:3,C:4,B:6,A:8,S:10};
export const DUEL_ENERGY=20,STEAL_ENERGY=15,SCHEME_ENERGY=10,WAR_ENERGY=10;
/** Weeks before you can duel the same person again, and weeks a court keeps you out after you're caught. */
export const DUEL_REST=2,BARRED_WEEKS=4;
/** How many of the court's regulars (beyond the ruler and champion) are there in a given week. */
export const AT_COURT=5;

// m(name, role, grade, extra): `cutout` people are drawn as our own rig silhouettes; `carries` is what can be stolen;
// `org` is the house or order they speak for: `share` of the defenders who stay home once it's swayed, `bribe` in gold.
const m=(name,role,grade,extra={})=>({name,role,grade,...extra});
const org=(name,share,bribe)=>({name,share,bribe});

/** Each place's court: the hall, what the ruler and champion carry, and the regulars. */
export const COURTS={
 winterfell:{hall:'The Great Hall of Winterfell',carries:{'Arya Stark':'Needle'},people:[
  m('Lord Edric Cerwyn','the Queen’s consort','C',{cutout:true}),m('Rickard Stark','the Queen’s son and heir','D',{cutout:true}),
  m('Maester Wolkan','maester of Winterfell, for the Citadel','C',{cutout:true,org:org('the Citadel',.05,4000)}),
  m('Lord Robett Glover','lord of Deepwood Motte, for the Northern lords','B',{cutout:true,org:org('the Northern lords',.3,25000)}),
  m('Lady Alysane Mormont','for House Mormont of Bear Island','C',{cutout:true,org:org('House Mormont',.1,8000)}),
  m('Podrick Payne','visiting from King’s Landing','C',{carries:'a Kingsguard white cloak'}),m('Samwell Tarly','visiting Grand Maester','C',{carries:'the Citadel’s copy of the Northern lineages'})]},
 kingslanding:{hall:'The Throne Room of the Red Keep',carries:{'Brienne of Tarth':'Oathkeeper'},people:[
  m('Tyrion Lannister','Hand of the King','A',{carries:'the Hand’s chain of office'}),m('Bronn of the Blackwater','Master of Coin','B',{carries:'the keys to the treasury'}),
  m('Davos Seaworth','Master of Ships','C',{org:org('the royal fleet',.15,30000)}),m('Samwell Tarly','Grand Maester','C',{org:org('the Citadel',.05,15000)}),
  m('Podrick Payne','Kingsguard','C'),m('Ser Adrian Thorne','Commander of the Gold Cloaks','C',{cutout:true,org:org('the Gold Cloaks',.3,60000)}),
  m('The High Septon','for the Faith of the Seven','B',{cutout:true,org:org('the Faith Militant',.1,40000)})]},
 minastirith:{hall:'The Hall of the Kings in the Citadel',carries:{'Aragorn':'Andúril'},people:[
  m('Arwen Undómiel','the Queen','A',{carries:'the Evenstar'}),m('Éowyn','Lady of Ithilien','B',{carries:'the sword that slew the Witch-king'}),
  m('Prince Imrahil','Prince of Dol Amroth','B',{cutout:true,org:org('the knights of Dol Amroth',.2,60000)}),
  m('Beregond','Captain of the White Company','C',{cutout:true,org:org('the White Company',.15,30000)}),
  m('Ioreth','the oldest healer of the Houses of Healing','D',{cutout:true}),m('Gimli','Lord of the Glittering Caves, visiting','A',{carries:'his Dwarvish war axe'}),
  m('Legolas','Lord of the elves of Ithilien','A',{carries:'the bow of the Galadhrim'})]},
 rivendell:{hall:'The Hall of Fire',carries:{'Elrond':'Vilya, the Ring of Air','Glorfindel':'his gilded elven sword'},people:[
  m('Elladan','Elrond’s son','B',{cutout:true}),m('Elrohir','Elrond’s son','B',{cutout:true}),
  m('Lindir','minstrel of the Hall of Fire','C',{cutout:true}),m('Bilbo Baggins','Elrond’s guest, writing his book','C',{carries:'the Red Book of Westmarch'}),
  m('Galadriel','Lady of Lórien, for the White Council','S',{org:org('the White Council',.25,200000)}),
  m('Gandalf','the White Rider, passing through','S',{carries:'Glamdring'})]},
 hobbiton:{hall:'The parlour at Bag End',carries:{'Merry Brandybuck':'his Barrow-blade'},people:[
  m('Rosie Cotton','the Mayor’s wife','D'),m('Frodo Gardner','the Mayor’s eldest son','D',{cutout:true}),
  m('Pippin Took','the Thain of the Shire','C',{org:org('the Tooks of Tuckborough',.2,3000)}),
  m('Robin Smallburrow','for the Shirriffs','D',{cutout:true,org:org('the Shirriffs',.3,1500)}),
  m('Fredegar Bolger','of Budgeford','D',{cutout:true}),m('Ted Sandyman','the miller','D',{cutout:true})]},
 bree:{hall:'The common room of The Prancing Pony',carries:{},people:[
  m('Marigold Butterbur','the Reeve’s wife','D',{cutout:true}),m('Nob','hobbit servant at the Pony','D',{cutout:true}),
  m('Bill Ferny','for the Ferny gang of Staddle','D',{cutout:true,org:org('the Ferny gang',.25,500),carries:'a purse of stolen pennies'}),
  m('Wren','barmaid at the Pony','D',{cutout:true}),m('Harry Goatleaf','keeper of the West Gate','D',{cutout:true,org:org('the Bree gate-wardens',.3,800)}),
  m('Dírhael of the Dúnedain','for the Rangers of the North','C',{cutout:true,org:org('the Rangers of the North',.2,2000)})]},
 hogwarts:{hall:'The Great Hall of Hogwarts',carries:{'Neville Longbottom':'the Sword of Gryffindor'},people:[
  m('Rubeus Hagrid','Keeper of Keys and Grounds','B',{carries:'the keys to the castle'}),m('Filius Flitwick','Charms professor','B',{cutout:true}),
  m('Hermione Granger','for the Ministry of Magic','A',{org:org('the Ministry of Magic',.3,40000)}),
  m('Kingsley Shacklebolt','for the Order of the Phoenix','B',{org:org('the Order of the Phoenix',.25,25000)}),
  m('Luna Lovegood','visiting for The Quibbler','B',{carries:'her Spectrespecs'}),m('Harry Potter','Head of the Auror Office','S',{carries:'the Invisibility Cloak'})]},
 hogsmeade:{hall:'The back room of The Three Broomsticks',carries:{},people:[
  m('Barnaby Pelt','Madam Rosmerta’s husband, the postmaster','D',{cutout:true}),m('Aberforth Dumbledore','landlord of the Hog’s Head','C',{cutout:true,org:org('the Hog’s Head regulars',.15,1500)}),
  m('George Weasley','for Weasleys’ Wizard Wheezes','C',{carries:'a box of Skiving Snackboxes',org:org('Weasleys’ Wizard Wheezes',.15,3000)}),
  m('Ron Weasley','co-owner of the Wheezes','B'),m('Tilly Pelt','Madam Rosmerta’s daughter','D',{cutout:true})]},
 castleblack:{hall:'The mess hall at Castle Black',carries:{},people:[
  m('Jon Snow','ranger, back from beyond the Wall','A',{carries:'Longclaw'}),m('Val','for the Free Folk','C',{cutout:true,org:org('the Free Folk',.3,5000)}),
  m('Three-Finger Hobb','cook of the Night’s Watch','D',{cutout:true}),m('Ghost','Jon Snow’s direwolf','C',{cutout:true})]},
 kaermorhen:{hall:'The great hall of Kaer Morhen',carries:{'Geralt of Rivia':'his silver sword'},people:[
  m('Ciri','Vesemir’s ward','A',{carries:'Zireael'}),m('Lambert','witcher of the Wolf School','B'),m('Eskel','witcher of the Wolf School','B'),
  m('Yennefer of Vengerberg','for the Lodge of Sorceresses','A',{carries:'her obsidian star',org:org('the Lodge of Sorceresses',.3,20000)}),
  m('Triss Merigold','sorceress, visiting','B')]},
 novigrad:{hall:'Dijkstra’s hall above the bathhouse in Gildorf',carries:{},people:[
  m('Dandelion','owner of The Chameleon','B',{carries:'his lute'}),m('Priscilla','the singer at The Chameleon','B'),
  m('Francis Bedlam','the King of Beggars','C',{cutout:true,org:org('the King of Beggars’ men',.2,30000)}),
  m('Hierarch Wilmar Kessel','for the Church of the Eternal Fire','B',{cutout:true,org:org('the Witch Hunters',.25,50000)}),
  m('Aldona Dijkstra','Dijkstra’s sister, who keeps his books','C',{cutout:true,carries:'the ledger of Novigrad’s debts'})]},
 cairparavel:{hall:'The Hall of the Four Thrones',carries:{},people:[
  m('Queen Aurelia','the Queen','B',{cutout:true,carries:'a star-silver ring from Ramandu’s island'}),m('Prince Rilian','the heir','B',{cutout:true}),
  m('Peter Pevensie','High King of old','A',{carries:'Rhindon'}),m('Lucy Pevensie','Queen Lucy the Valiant','B',{carries:'the fire-flower cordial'}),
  m('Susan Pevensie','Queen Susan the Gentle','B',{carries:'her horn'}),m('Trufflehunter','for the Old Narnians','C',{cutout:true,org:org('the Old Narnians',.25,15000)})]},
 lanternwaste:{hall:'Mr. Tumnus’s cave',carries:{},people:[
  m('Brenna','Mr. Tumnus’s wife','D',{cutout:true}),m('Tavin','Mr. Tumnus’s son','D',{cutout:true}),
  m('Mr. Beaver','for the beavers of the dam','D',{cutout:true,org:org('the Beavers of the Dam',.25,800)}),
  m('Mrs. Beaver','keeper of the dam','D',{cutout:true,carries:'her sewing machine'})]},
 mountdoom:{hall:'The Sammath Naur',carries:{},people:[
  m('Gorlûk','captain of the orcs of Cirith Ungol','C',{cutout:true,org:org('the orcs of Cirith Ungol',.3,40000)}),
  m('Grishbag','captain of the Barad-dûr ruins','C',{cutout:true,org:org('the orcs of the Barad-dûr',.25,30000),carries:'a shard of the Black Gate'})]},
};

const unit=(text)=>{let h=2166136261;for(const ch of text){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return (h>>>0)/4294967296;};

/** Who is at court this week: the ruler, the champion, and up to five regulars, changing week to week. */
export function courtOf(s,id){
 const h=REALM_HOLDS[id],court=COURTS[id];if(!h||!court)return null;
 const c=ensureConquest(s),held=!!c.held[id];
 const regulars=[...court.people].sort((a,b)=>unit(`${id}:${s.week}:${a.name}`)-unit(`${id}:${s.week}:${b.name}`)).slice(0,AT_COURT);
 const champ={...h.champion,carries:court.carries[h.champion.name],champion:true};
 const stolen=new Set((c.items||[]).map(x=>`${x.from}|${x.name}`));
 const people=[...(held?[]:[{...h.ruler,grade:'A',carries:court.carries[h.ruler.name],ruler:true}]),champ,...regulars]
  .map(p=>({...p,carries:p.carries&&!stolen.has(`${p.name}|${p.carries}`)?p.carries:undefined,swayed:!!(p.org&&c.sway[id]?.[p.org.name])}));
 return {id,place:placeName(id),hall:court.hall,ruler:held?{name:s.player?.name||'You',role:`${h.title}, since you took it`}:h.ruler,title:h.title,
  yours:held,atWar:c.war[id]!=null,barred:barredFrom(s,id),people,defenders:defenders(s,id),army:h.army};
}
export function barredFrom(s,id){
 const at=ensureConquest(s).barred[id];
 return at!=null&&s.week-at<BARRED_WEEKS?`The guards at ${placeName(id)} won’t let you in for ${BARRED_WEEKS-(s.week-at)} more weeks.`:'';
}
const find=(s,id,name)=>courtOf(s,id)?.people.find(p=>p.name===name)||I.fail(`${name} isn’t at court this week.`);
const gradeLevel=p=>GRADE_LEVEL[p.grade]||4;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

/** The odds of each thing you can do to someone at court, for the person's sheet. */
export function personOptions(s,id,name){
 const p=find(s,id,name),c=ensureConquest(s),barred=barredFrom(s,id),opts=[];
 const lastDuel=c.dueled[`${id}:${name}`];
 if(p.ruler){
  if(c.war[id]==null)opts.push({id:'war',name:`Declare war on ${p.name}`,energy:WAR_ENERGY,locked:barred});
  else opts.push({id:'march',name:`March on ${placeName(id)}`,locked:''});
 }
 opts.push({id:'duel',name:`Challenge ${p.name} to a duel`,energy:DUEL_ENERGY,odds:duelOdds(s,p),
  locked:barred||(lastDuel!=null&&s.week-lastDuel<DUEL_REST?`${p.name} won’t fight you again so soon.`:'')});
 if(p.carries)opts.push({id:'steal',name:`Steal ${p.carries}`,energy:STEAL_ENERGY,odds:stealOdds(s,p),locked:barred});
 if(p.org&&!p.swayed){
  opts.push({id:'bribe',name:`Bribe ${p.org.name}`,cost:p.org.bribe,energy:SCHEME_ENERGY,odds:1,locked:barred||(s.player.money<p.org.bribe?`You need ${I.money(p.org.bribe)}.`:'')});
  opts.push({id:'blackmail',name:`Lean on ${p.name} with what you know`,energy:SCHEME_ENERGY,odds:schemeOdds(s,p),locked:barred});
 }
 return {person:p,options:opts};
}
export const duelOdds=(s,p)=>clamp(.5+.09*(duelLevel(s)-gradeLevel(p)),.05,.95);
export const stealOdds=(s,p)=>clamp(.45+.07*(level(s,'starQuality')-gradeLevel(p)),.05,.9);
export const schemeOdds=(s,p)=>clamp(.4+.08*(level(s,'celebrity')-gradeLevel(p)),.05,.9);
const roll=s=>I.rng(s);
function addXp(s,stat,amount){if(s.star?.xp&&stat in s.star.xp)s.star.xp[stat]+=amount;}
function result(s,entry){const c=ensureConquest(s);c.log=[...c.log,{week:s.week,...entry}].slice(-20);return entry;}

/** Declare war on a place's ruler. Raiding and capturing it open up (classic-conquest.js). */
export function declareWar(s,id){
 I.active(s);const h=REALM_HOLDS[id]||I.fail('Nobody rules here.');const c=ensureConquest(s);
 if(c.held[id])I.fail(`You already hold ${placeName(id)}.`);
 if(c.war[id]!=null)I.fail(`You are already at war with ${h.ruler.name}.`);
 const why=barredFrom(s,id);if(why)I.fail(why);
 I.spendEnergy(s,WAR_ENERGY,'declare war');
 c.war[id]=s.week;
 mail(s,h.ruler.name,`War with ${placeName(id)}`,`${h.ruler.name} has called the banners of ${placeName(id)}. ${h.champion.name} will hold the gate.`);
 return result(s,{kind:'war',id,won:true,place:placeName(id),headline:`You declared war on ${h.ruler.name}`,
  line:`You stood before the whole court in ${COURTS[id].hall} and threw down your gauntlet. ${h.ruler.name} rose from the seat and said ${placeName(id)} would be ready for you. You can march on it now.`});
}

/** Challenge someone at court to a duel. It ends when one of you yields. */
export function duel(s,id,name){
 I.active(s);const p=find(s,id,name),c=ensureConquest(s);
 const opt=personOptions(s,id,name).options.find(o=>o.id==='duel');if(opt.locked)I.fail(opt.locked);
 I.spendEnergy(s,DUEL_ENERGY,'fight a duel');
 c.dueled[`${id}:${name}`]=s.week;
 const won=roll(s)<duelOdds(s,p),place=placeName(id);
 if(won){
  addXp(s,'fame',20*gradeLevel(p));
  if(p.champion)c.beaten[id]=s.week;
  return result(s,{kind:'duel',id,won,place,who:name,headline:`${name} yielded`,
   line:`${name} lowered their blade in front of the whole court of ${place} and yielded.${p.champion?` ${place}’s champion is beaten: if you march on it in the next few weeks, the gate will be easier to take.`:''}`});
 }
 addXp(s,'starQuality',5*gradeLevel(p));
 return result(s,{kind:'duel',id,won,place,who:name,headline:`You yielded to ${name}`,
  line:`${name} had you on one knee before the court of ${place}. You yielded, and you learned something about your own guard.`});
}

/** Steal what someone at court is carrying. Caught, and the court throws you out for a few weeks. */
export function steal(s,id,name){
 I.active(s);const p=find(s,id,name),c=ensureConquest(s);
 if(!p.carries)I.fail(`${name} has nothing worth taking.`);
 const why=barredFrom(s,id);if(why)I.fail(why);
 I.spendEnergy(s,STEAL_ENERGY,'steal');
 const won=roll(s)<stealOdds(s,p),place=placeName(id);
 if(won){
  c.items=[...c.items,{name:p.carries,from:name,place:id,week:s.week}];addXp(s,'starQuality',15*gradeLevel(p));
  mail(s,name,`${p.carries} is gone`,`${name} has turned ${COURTS[id].hall} upside down looking for ${p.carries}.`);
  return result(s,{kind:'steal',id,won,place,who:name,item:p.carries,headline:`You took ${p.carries}`,
   line:`While the court of ${place} was at supper, you lifted ${p.carries} from ${name} and walked out with it under your cloak.`});
 }
 c.barred[id]=s.week;
 return result(s,{kind:'steal',id,won,place,who:name,item:p.carries,headline:`${name} caught your hand`,
  line:`${name} caught your wrist with ${p.carries} half in your cloak. The guards walked you out of ${place}, and you won’t be let back in for ${BARRED_WEEKS} weeks.`});
}

/** Bribe an order's or a house's representative: sure, but it costs gold. Their men stay home when you attack. */
export function bribe(s,id,name){
 I.active(s);const p=find(s,id,name),c=ensureConquest(s);
 if(!p.org)I.fail(`${name} speaks for nobody.`);if(p.swayed)I.fail(`${p.org.name} is already with you.`);
 const why=barredFrom(s,id);if(why)I.fail(why);
 I.spendMoney(s,p.org.bribe);I.spendEnergy(s,SCHEME_ENERGY,'do that');
 (c.sway[id]??={})[p.org.name]={by:'bribe',week:s.week,share:p.org.share};
 return result(s,{kind:'bribe',id,won:true,place:placeName(id),who:name,headline:`${p.org.name} is with you`,
  line:`${name} weighed the purse and put it away. When you march on ${placeName(id)}, ${p.org.name} will stay home: ${Math.round(p.org.share*100)}% fewer men on the walls.`});
}
/** Lean on a representative with what you know about them: free, but they may call the guards. */
export function blackmail(s,id,name){
 I.active(s);const p=find(s,id,name),c=ensureConquest(s);
 if(!p.org)I.fail(`${name} speaks for nobody.`);if(p.swayed)I.fail(`${p.org.name} is already with you.`);
 const why=barredFrom(s,id);if(why)I.fail(why);
 I.spendEnergy(s,SCHEME_ENERGY,'do that');
 const won=roll(s)<schemeOdds(s,p),place=placeName(id);
 if(won){
  (c.sway[id]??={})[p.org.name]={by:'scheme',week:s.week,share:p.org.share};addXp(s,'celebrity',10*gradeLevel(p));
  return result(s,{kind:'blackmail',id,won,place,who:name,headline:`${name} gave in`,
   line:`You told ${name} quietly what you know, and what it would do to them if it came out. They went pale. When you march on ${place}, ${p.org.name} will stay home.`});
 }
 c.barred[id]=s.week;
 return result(s,{kind:'blackmail',id,won,place,who:name,headline:`${name} called the guards`,
  line:`${name} laughed in your face and called the guards. You’re out of the court of ${place} for ${BARRED_WEEKS} weeks.`});
}
