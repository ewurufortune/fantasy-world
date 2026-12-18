// Fantasy World: attacking places. Every place on the Realms map has a ruler, a champion who
// fights for it and an army, which is just a number. At a place you can attack it, which plays as a scene with two
// opposite choices: raid it (strike, take what you can carry and ride off) or capture it (take the seat and hold it).
// A place you hold pays you a weekly tithe, and only a place you hold can be sacked: plunder everything and leave it
// to its old ruler, or keep it and keep the tithe.
//
// Your army is the men who'd ride under your banner: Renown brings fighters, Patronage brings the houses' men.
// Violence stays bloodless: gates fall, champions yield, men ride home with their wounds bound.
//
// Every ruler's family tree is the same as anyone's (classic-family.js).
//
// State lives on s.conquest: `held` ({place: {since, ruler}}), `raided` ({place: week}), `sacked` ({place: week}),
// `log` (the last results).
import {internals as I} from './classic.js';
import {level} from './classic-star.js';
import {mail} from './classic-career.js';
import {familyOf} from './classic-family.js';

const GRADE_LEVEL={D:3,C:4,B:6,A:8,S:10};

/** Who rules each place on the Realms map, their champion, their army and their treasury in gold. A ruler's family is
 * in classic-family.js, like everyone else's. */
export const REALM_HOLDS={
 bree:{title:'Reeve of Bree',ruler:{name:'Barliman Butterbur',role:'Reeve of Bree and keeper of The Prancing Pony'},
  champion:{name:'Halleth of the North',role:'a Ranger of the Dúnedain who keeps the West Gate',grade:'C',madeUp:true},army:800,treasury:8000},
 hobbiton:{title:'Mayor of the Shire',ruler:{name:'Samwise Gamgee',role:'Mayor of the Shire, at Bag End'},
  champion:{name:'Merry Brandybuck',role:'Master of Buckland, captain of the Shirriffs',grade:'C'},army:1500,treasury:12000},
 lanternwaste:{title:'Lord of the Lantern Waste',ruler:{name:'Mr. Tumnus',role:'Lord of the Lantern Waste, at his cave by the lamp-post'},
  champion:{name:'Trumpkin',role:'the Red Dwarf, Caspian’s old captain',grade:'C'},army:2000,treasury:10000},
 hogsmeade:{title:'Head of the Hogsmeade Council',ruler:{name:'Madam Rosmerta',role:'landlady of The Three Broomsticks and head of the village council'},
  champion:{name:'Ginny Potter',role:'Chaser for the Holyhead Harpies',grade:'B'},army:900,treasury:25000},
 hogwarts:{title:'Headmistress of Hogwarts',ruler:{name:'Minerva McGonagall',role:'Headmistress of Hogwarts'},
  champion:{name:'Neville Longbottom',role:'Herbology professor, who once drew the Sword of Gryffindor',grade:'B'},army:1200,treasury:60000},
 castleblack:{title:'Lord Commander of the Night’s Watch',ruler:{name:'Eddison Tollett',role:'Lord Commander of the Night’s Watch'},
  champion:{name:'Tormund Giantsbane',role:'the wildling chief who holds the gate with the Watch',grade:'B'},army:5000,treasury:15000},
 kaermorhen:{title:'Master of Kaer Morhen',ruler:{name:'Vesemir',role:'the oldest witcher, master of Kaer Morhen'},
  champion:{name:'Geralt of Rivia',role:'the White Wolf',grade:'S'},army:400,treasury:20000},
 rivendell:{title:'Lord of Rivendell',ruler:{name:'Elrond',role:'Lord of Rivendell'},
  champion:{name:'Glorfindel',role:'the elf-lord who once slew a Balrog',grade:'A'},army:8000,treasury:150000},
 novigrad:{title:'Master of the Free City of Novigrad',ruler:{name:'Sigismund Dijkstra',role:'master of the free city of Novigrad'},
  champion:{name:'Zoltan Chivay',role:'the dwarf who never lost a tavern brawl',grade:'B'},army:30000,treasury:300000},
 cairparavel:{title:'King of Narnia',ruler:{name:'Caspian X',role:'King of Narnia, at Cair Paravel'},
  champion:{name:'Edmund Pevensie',role:'King Edmund the Just',grade:'B'},army:20000,treasury:200000},
 winterfell:{title:'Queen in the North',ruler:{name:'Sansa Stark',role:'Queen in the North'},
  champion:{name:'Arya Stark',role:'her sister, who trained with the Faceless Men',grade:'A'},army:40000,treasury:250000},
 minastirith:{title:'King of Gondor',ruler:{name:'Aragorn',role:'King Elessar of Gondor and Arnor'},
  champion:{name:'Faramir',role:'Prince of Ithilien and Steward of Gondor',grade:'A'},army:80000,treasury:600000},
 kingslanding:{title:'King of the Six Kingdoms',ruler:{name:'Bran Stark',role:'King of the Six Kingdoms, Bran the Broken'},
    champion:{name:'Brienne of Tarth',role:'Lord Commander of the Kingsguard',grade:'A'},army:100000,treasury:1000000},
 mountdoom:{title:'Warlord of Gorgoroth',ruler:{name:'Ugrûsh',role:'the orc warlord of the plateau of Gorgoroth',madeUp:true},
  champion:{name:'Bolg the Stone-Troll',role:'the cave troll at the foot of the Sammath Naur',grade:'A',madeUp:true},army:150000,treasury:400000},
};

export const RAID_ENERGY=25,CAPTURE_ENERGY=40,SACK_ENERGY=20;
/** Weeks before you can raid the same place again. */
export const RAID_COOLDOWN=4;
/** Weeks a sacked place has nothing left worth taking. */
export const SACK_RECOVERY=26;
/** Share of a held place's treasury it pays you each week. */
export const TITHE=.02;

export function ensureConquest(s){
 if(!s.conquest)s.conquest={held:{},raided:{},sacked:{},log:[]};
 const c=s.conquest;c.held??={};c.raided??={};c.sacked??={};c.log??=[];
 // From the court (classic-court.js): wars you've declared, houses and orders you've swayed, champions you've beaten,
 // things you've stolen, and courts that have thrown you out.
 c.war??={};c.sway??={};c.beaten??={};c.items??=[];c.barred??={};c.dueled??={};
 return c;
}

/** The men who'd ride under your banner. Renown brings fighters; Patronage brings the houses' men. */
export function armyOf(s){
 const r=level(s,'fame'),p=level(s,'celebrity');
 return Math.round((200*2**r+100*2**p)/50)*50;
}
/** Your sword arm for a duel with a place's champion: Renown and Gracefulness together, 1 to 10. */
export const duelLevel=s=>(level(s,'fame')+level(s,'starQuality'))/2;
const champLevel=hold=>GRADE_LEVEL[hold.champion.grade]||5;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const fmt=n=>Math.round(n).toLocaleString('en-US');

/** What's left in a place's treasury: nothing much for half a year after it's sacked. */
export function treasuryOf(s,id){
 const h=REALM_HOLDS[id],c=ensureConquest(s),at=c.sacked[id];
 if(!h)return 0;
 if(at!=null&&s.week-at<SACK_RECOVERY)return Math.round(h.treasury*(.1+.9*(s.week-at)/SACK_RECOVERY));
 return h.treasury;
}
/** Weeks a beaten champion is still nursing their pride (and won't hold the gate as well). */
export const BEATEN_WEEKS=6;
/** The men who'd actually defend a place: its army, less the share each order or house you've swayed keeps at home. */
export function defenders(s,id){
 const h=REALM_HOLDS[id];if(!h)return 0;
 const swayed=Object.values(ensureConquest(s).sway[id]||{}).reduce((n,x)=>n+(x.share||0),0);
 return Math.round(h.army*Math.max(.3,1-swayed));
}
const beatenChampion=(s,id)=>{const at=ensureConquest(s).beaten[id];return at!=null&&s.week-at<BEATEN_WEEKS;};

/** The odds of winning, 0 to 1: your army against theirs, and your sword against their champion. */
export function odds(s,id,how){
 const h=REALM_HOLDS[id];if(!h)return 0;
 const ratio=armyOf(s)/defenders(s,id),duel=duelLevel(s)-champLevel(h);
 const base=how==='raid'?.45+.25*Math.log2(ratio*2):.35+.3*Math.log2(ratio);
 return clamp(base+.05*duel+(beatenChampion(s,id)?.15:0),.05,.95);
}
/** Why you can't do it right now, or '' if you can. */
export function blocked(s,id,how){
 const h=REALM_HOLDS[id],c=ensureConquest(s);
 if(!h)return 'Nobody rules here.';
 const mine=armyOf(s);
 if(how==='sack')return c.held[id]?'':`You can only sack ${placeName(id)} once you hold it.`;
 if(c.held[id])return `You already hold ${placeName(id)}.`;
 if(c.war[id]==null)return `You aren’t at war with ${h.ruler.name}. Declare war at the court of ${placeName(id)} first.`;
 const need=defenders(s,id);
 if(how==='raid'){
  if(c.raided[id]!=null&&s.week-c.raided[id]<RAID_COOLDOWN)return `${placeName(id)} is still on its guard after your last raid. Come back in ${RAID_COOLDOWN-(s.week-c.raided[id])} weeks.`;
  if(mine<need/4)return `You need ${fmt(need/4)} men to raid ${placeName(id)}. ${fmt(mine)} ride with you.`;
 }
 if(how==='capture'&&mine<need)return `You need ${fmt(need)} men to besiege ${placeName(id)}. ${fmt(mine)} ride with you.`;
 return '';
}
export function placeName(id){
 const names={bree:'Bree',hobbiton:'Hobbiton',lanternwaste:'the Lantern Waste',hogsmeade:'Hogsmeade',hogwarts:'Hogwarts',castleblack:'Castle Black',
  kaermorhen:'Kaer Morhen',rivendell:'Rivendell',novigrad:'Novigrad',cairparavel:'Cair Paravel',winterfell:'Winterfell',minastirith:'Minas Tirith',
  kingslanding:'King’s Landing',mountdoom:'Mount Doom'};
 return names[id]||id;
}

/** Everything the place screen and the attack scene show. Null for places nobody rules. */
export function holdView(s,id){
 const h=REALM_HOLDS[id];if(!h)return null;
 const c=ensureConquest(s),held=c.held[id];
 return {id,place:placeName(id),title:h.title,ruler:held?{name:s.player?.name||'You',role:`${h.title}, since you took it`}:h.ruler,
  deposed:held?h.ruler:null,champion:h.champion,army:h.army,defenders:defenders(s,id),atWar:c.war[id]!=null,beaten:beatenChampion(s,id),treasury:treasuryOf(s,id),
  yours:!!held,since:held?.since??null,tithe:held?Math.round(treasuryOf(s,id)*TITHE):0,mine:armyOf(s),duel:duelLevel(s),
  raid:{odds:odds(s,id,'raid'),locked:blocked(s,id,'raid'),energy:RAID_ENERGY,loot:Math.round(treasuryOf(s,id)*.15)},
  capture:{odds:odds(s,id,'capture'),locked:blocked(s,id,'capture'),energy:CAPTURE_ENERGY,cost:Math.round(defenders(s,id)/2)},
  sack:{locked:blocked(s,id,'sack'),energy:SACK_ENERGY,loot:Math.round(treasuryOf(s,id)*.6)}};
}

const roll=s=>I.rng(s);
function addXp(s,stat,amount){if(s.star?.xp&&stat in s.star.xp)s.star.xp[stat]+=amount;}
function lose(s,share){
 // Men who ride home with their wounds bound don't ride with you for a while: a little Patronage XP goes with them.
 const xp=s.star?.xp;if(xp)xp.celebrity=Math.max(0,Math.round(xp.celebrity*(1-share)));
}
function logIt(s,entry){const c=ensureConquest(s);c.log=[...c.log,{week:s.week,...entry}].slice(-20);return entry;}

/** Raid a place: hit it, take what you can carry from its treasury, ride off. Returns the scene's result. */
export function raid(s,id){
 I.active(s);const h=REALM_HOLDS[id]||I.fail('Nobody rules here.');
 const why=blocked(s,id,'raid');if(why)I.fail(why);
 I.spendEnergy(s,RAID_ENERGY,'raid');
 const c=ensureConquest(s),p=odds(s,id,'raid'),won=roll(s)<p,place=placeName(id);
 c.raided[id]=s.week;
 if(won){
  const loot=Math.round(treasuryOf(s,id)*.15);s.player.money+=loot;addXp(s,'fame',Math.round(40+h.army/500));
  mail(s,h.ruler.name,`You raided ${place}`,`${h.ruler.name} has sent riders to every inn: whoever brings in the raider of ${place} will be well paid.`);
  return logIt(s,{kind:'raid',id,won,place,loot,headline:`You raided ${place}`,
   line:`Your men hit ${place} at dawn and were gone before ${h.champion.name} could reach the gate, with ${I.money(loot)} from ${h.ruler.name}’s treasury.`});
 }
 lose(s,.05);
 return logIt(s,{kind:'raid',id,won,place,loot:0,headline:`${h.champion.name} drove you off`,
  line:`${h.champion.name} met your men at the gate of ${place} and turned them back. They rode home with their wounds bound and nothing in their saddlebags.`});
}

/** Capture a place: a siege, then a duel with its champion at the gate. Win and the place is yours. */
export function capture(s,id){
 I.active(s);const h=REALM_HOLDS[id]||I.fail('Nobody rules here.');
 const why=blocked(s,id,'capture');if(why)I.fail(why);
 const cost=Math.round(defenders(s,id)/2);
 if(s.player.money<cost)I.fail(`A siege of ${placeName(id)} costs ${I.money(cost)} in food and pay for your men.`);
 I.spendEnergy(s,CAPTURE_ENERGY,'lay siege');
 s.player.money-=cost;
 const c=ensureConquest(s),p=odds(s,id,'capture'),won=roll(s)<p,place=placeName(id);
 if(won){
  c.held[id]={since:s.week,ruler:h.ruler.name};delete c.war[id];delete c.sway[id];addXp(s,'fame',Math.round(100+h.army/200));
  const f=familyOf(h.ruler.name),near=[...f.spouse,...f.children].slice(0,2).map(x=>x.name),kin=near.length?` ${near.join(' and ')} fled with ${h.ruler.name}.`:'';
  mail(s,h.ruler.name,`${place} has fallen`,`${h.ruler.name} has gone into exile and swears to take ${place} back.${kin}`);
  return logIt(s,{kind:'capture',id,won,place,cost,headline:`${place} is yours`,
   line:`${h.champion.name} yielded at the gate, ${h.ruler.name} rode out under a white banner, and your banner went up over ${place}. It pays you ${I.money(Math.round(treasuryOf(s,id)*TITHE))} every week.${kin}`});
 }
 lose(s,.15);
 return logIt(s,{kind:'capture',id,won,place,cost,headline:`The siege of ${place} failed`,
  line:`${h.champion.name} beat your best at the gate, and ${h.ruler.name}’s men held the walls. Your army broke camp and went home.`});
}

/** Sack a place you hold: take everything, and leave it to its old ruler. Or spare it and keep the weekly tithe. */
export function sack(s,id,spare=false){
 I.active(s);const h=REALM_HOLDS[id]||I.fail('Nobody rules here.');
 const why=blocked(s,id,'sack');if(why)I.fail(why);
 const c=ensureConquest(s),place=placeName(id);
 if(spare){
  addXp(s,'celebrity',60);
  return logIt(s,{kind:'spare',id,won:true,place,loot:0,headline:`You spared ${place}`,
   line:`You told your men to put the torches down. ${place} cheered your name in the streets, and it keeps paying you every week.`});
 }
 I.spendEnergy(s,SACK_ENERGY,'sack it');
 const loot=Math.round(treasuryOf(s,id)*.6);s.player.money+=loot;
 delete c.held[id];c.sacked[id]=s.week;addXp(s,'fame',80);
 return logIt(s,{kind:'sack',id,won:true,place,loot,headline:`You sacked ${place}`,
  line:`Your men emptied ${place}’s treasury and its storehouses and rode out with ${I.money(loot)}. ${h.ruler.name} came back to an empty hall, and it will be half a year before there is anything left worth taking.`});
}

/** At Next Week: every place you hold pays its tithe. */
export function conquestWeek(s,result){
 const c=ensureConquest(s);let total=0;const lines=[];
 for(const id of Object.keys(c.held)){const t=Math.round(treasuryOf(s,id)*TITHE);total+=t;lines.push(`${placeName(id)} paid you ${I.money(t)}.`);}
 if(total){s.player.money+=total;if(result)result.conquest={tithes:total,lines};}
 return total;
}
