// How an opportunity actually goes once you show up. A duel has a winner, a tourney has a placing, a merchant's
// patronage comes with deeds to do, a sworn oath ties you down, a ride with another hero can go great or start a feud,
// and a bard's ballad can carry you far or turn on you. (Internal ids and names kept from Going Live.)
//
// classic-star.js calls offerOutcome() when you show up to an opportunity in the Realms and hands the result to
// classic-stream.js streamOffer(), which scales the stream by it and puts its line first in the scene.
// An outcome is {text, viewers, followers, cash, charity}; side effects (a brand job, a contract, a rival) land here.
import {internals as I} from './classic.js';
import {VICE_OPPORTUNITIES} from './classic-data/vice-city.js';
import {ensureStream,liveRoll,DUTY_NAMES,PLATFORMS,clipsTo,fmt} from './classic-stream.js';
import {startRival} from './classic-stream-rivals.js';

let OPPS=null;
const tierCash=(id,tier)=>{OPPS=OPPS||new Map(VICE_OPPORTUNITIES.map(o=>[o.id,o]));return OPPS.get(id)?.tiers[tier]?.cash||0;};

// ---- practice ----
/** Moves that count as practice for a kind of competition. Practice in the last six weeks raises your odds. */
export const PRACTICE={
 fight:['kaermorhen.spar','winterfell.yard','novigrad.fistfight'],
 game:['vc.events.tilt','vc.club.gwent','kaermorhen.gauntlet','cairparavel.archery'],
 football:['hogwarts.broom'],
};
const PRACTICE_OF=new Map(Object.entries(PRACTICE).flatMap(([k,ids])=>ids.map(id=>[id,k])));
/** Called after a move in the Realms: if it was practice, it's remembered for six weeks. */
export function notePractice(s,moveId){
 const k=PRACTICE_OF.get(moveId);if(!k)return;
 const st=ensureStream(s),p=st.practice=st.practice||{};
 // Once a week counts: practising twice in one week is still one week of practice.
 p[k]=[...new Set([...(p[k]||[]).filter(w=>w>s.week-6),s.week])];
}
export function practice(s,k){const p=ensureStream(s).practice?.[k]||[];return Math.min(3,p.filter(w=>w>s.week-6).length);}

// ---- patrons' jobs ----
// Which kind of deed each patron wants. A patron pays half now (the opportunity's cash) and the rest, the bonus,
// when you do the deeds it asks for within two weeks.
// The patron is the one the offer names ("Hot Pie wants your face on his loaves" → Hot Pie); `cats` is the kind of deed
// it wants at each tier, D to S. `named[0]` is who it is when the title doesn't name them.
const BRANDS={
 'sl-brand':{cats:['food','gaming','irl','irl','irl'],named:['Honeydukes','gaming']},
 'sl-early-access':{cats:['gaming'],named:['Madam Malkin’s','gaming']},
 'sl-adread':{cats:['gaming'],named:['Bronn','gaming']},
};
/** The patron an offer's title names: its first words before "wants", "builds"…, or before a possessive ("George Weasley’s"). */
export function brandIn(title){
 const t=String(title||'');
 const m=t.match(/^(.+?) (?:sponsors|sends|builds|makes|wants|gives|lets|pays|offers)\b/)||t.match(/^([^ ]+(?: [A-Z][^ ]*)*)’s /);
 return m?m[1]:null;
}
function addDuty(s,id,tier,cash,title=''){
 const b=BRANDS[id];if(!b)return null;
 const brand=brandIn(title)||b.named[0],cat=b.cats[Math.min(tier,b.cats.length-1)]||b.named[1];
 const st=ensureStream(s),need=tier>=3?3:2;
 const duty={id:`${id}:${s.week}:${st.streams}`,brand,cat,need,done:0,until:s.week+2,bonus:Math.max(100,Math.round(cash||150*(tier+1)))};
 st.duties=[...st.duties,duty].slice(-4);
 return duty;
}

// ---- outcomes ----
const pick=(s,tag,list)=>list[Math.floor(liveRoll(s,tag)*list.length)];
/** Works out how an opportunity goes. Call before the stream; returns the outcome for streamOffer. */
export function offerOutcome(s,id,tier,title=''){
 const st=ensureStream(s),cash=tierCash(id,tier),r=liveRoll(s,`offer:${id}`);
 const pay=n=>{const v=Math.round(n);if(v)s.player.money+=v;return v;};
 switch(id){
  case 'sl-fight':{
   const p=practice(s,'fight'),win=.35+.1*p,draw=.1;
   if(r<win){const bonus=pay(cash*.5);return {result:'win',viewers:1.2,followers:1.6,cash:bonus,text:`You won${p?'':' without much training'}. The moment you knocked the sword from their hand is in every ballad.${bonus?` The victor’s purse: ${I.money(bonus)}.`:''}`};}
   if(r<win+draw)return {result:'draw',viewers:1.1,followers:1.1,text:'A draw. Both sides of the crowd are sure their hero won.'};
   return {result:'loss',viewers:1.3,followers:.8,text:`You yielded.${p?'':' Spar with Geralt at Kaer Morhen before the next one.'} Everyone watched it happen.`};
  }
  case 'sl-showmatch':case 'sl-speedrun':{
   const p=practice(s,'game'),score=r+.12*p;
   if(score>.95){const bonus=pay(cash);return {result:'1st',viewers:1.2,followers:1.5,cash:bonus,text:`You took first place and the laurel crown.${bonus?` The champion’s purse: ${I.money(bonus)}.`:''}`};}
   if(score>.75){const bonus=pay(cash*.5);return {result:'2nd',viewers:1.1,followers:1.25,cash:bonus,text:`Second place, one pass away.${bonus?` ${I.money(bonus)} for the runner-up.`:''}`};}
   if(score>.45)return {result:'top4',viewers:1,followers:1,text:'You made the last four, then a better rider unhorsed you.'};
   return {result:'out',viewers:.9,followers:.85,text:`Out in the first round.${p?'':' Practise first: tilt at the quintain on the Tourney Grounds, or run the Gauntlet at Kaer Morhen.'}`};
  }
  case 'sl-football':{
   const p=practice(s,'football');
   if(r<.25+.08*p)return {result:'motm',viewers:1.1,followers:1.4,text:'You caught the Snitch. Lee Jordan is still shouting about it on the wireless.'};
   return {result:'played',text:'You flew the whole match and didn’t fall off your broom once.'};
  }
  case 'sl-brand':case 'sl-early-access':{
   const d=addDuty(s,id,tier,cash,title);
   return {duty:d,text:`${d.brand} wants ${d.need} ${DUTY_NAMES[d.cat]} deeds under their name in the next two weeks. Do them and they pay another ${I.money(d.bonus)}.`};
  }
  case 'sl-adread':{
   st.heat=Math.min(3,(st.heat||0)+2);
   const d=addDuty(s,id,tier,cash,title);
   return {viewers:1.1,text:`The gold is huge. The crowd groaned through every word of it.${d?` They want ${d.need} tourney deeds under their name in the next two weeks for the other ${I.money(d.bonus)}.`:''}`};
  }
  case 'sl-contract':{
   const exclusive=tier>=1,weeks=[26,26,52,104,156][tier]||26;
   st.contract={platform:st.platform,exclusive,until:s.week+weeks-1,subMult:exclusive?1.3+.1*tier:1.2,tier};
   const name=PLATFORMS[st.platform].name,other=PLATFORMS[clipsTo(st.platform)].name;
   return {contract:st.contract,text:exclusive?`You’re sworn to ${name} for ${weeks} weeks. Your tithes pay ${Math.round((st.contract.subMult-1)*100)}% more, but your tales carry half as far in ${other}, and you can’t ride under another banner.`:`You’ve taken service in ${name} for ${weeks} weeks: your tithes pay 20% more.`};
  }
  case 'sl-platform-offer':{
   const c=st.contract&&s.week<=st.contract.until?st.contract:null;
   st.heat=Math.min(3,(st.heat||0)+1);
   // The Continent's heralds cry your name for the night: your bannermen there get a crowd to start from.
   const main=st.followers[st.platform]||0,push=st.platform==='kick'?0:Math.max(50,Math.round(main*(.04+.02*tier)));
   st.followers.kick=(st.followers.kick||0)+push;
   const got=push?` The Continent’s heralds cried your name in every square: ${fmt(push)} new bannermen on the Continent.`:'';
   if(c?.exclusive){st.contract=null;return {viewers:.8,followers:.7,text:`You took the gold and broke your oath to ${PLATFORMS[c.platform].name}. It’s over, and your bannermen call you an oathbreaker.${got}`};}
   return {viewers:.8,followers:.7,text:`The gold is yours. Fewer people came to watch, and your bannermen call you a turncloak.${got}`};
  }
  case 'sl-collab':case 'sl-raid-train':{
   if(r<.3)return {result:'great',viewers:1.2,followers:1.5,text:'You fought like you’d trained together for years. Half their bannermen rode home under your banner.'};
   if(r<.85)return {result:'fine',text:''};
   const rival=startRival(s,'collab');
   return {result:'bad',viewers:1.1,followers:.9,text:rival?`It went wrong. ${rival.name} is telling every inn on the road whose fault it was.`:'It went wrong. The long, awkward ride home is already a tavern joke.'};
  }
  case 'sl-podcast':case 'sl-celeb-guest':case 'sl-talkshow':case 'sl-documentary':case 'sl-reality':{
   if(r<.2)return {result:'viral',viewers:1.3,followers:2.2,text:pick(s,'clipline',['One verse from it is everywhere. Bannermen won’t stop riding in.','A minstrel set your best line to music and the whole Continent is singing it already.'])};
   if(r<.3){st.heat=Math.min(3,(st.heat||0)+1);return {result:'hot-take',viewers:1.3,followers:.9,text:'You said something you shouldn’t have. Every tavern is repeating it, and not kindly.'};}
   return {result:'fine',text:''};
  }
  case 'sl-charity':{
   const had=st.heat>0;st.heat=0;
   return {charity:true,viewers:1.2,followers:1.2,text:`Every coin of tribute went to the cause tonight.${had?' It also cleared the air: nobody is angry with you any more.':''}`};
  }
  case 'sl-frontpage':return {viewers:2.5,followers:2.5,text:'The heralds cried your name from every gate tonight. New faces everywhere.'};
  case 'sl-creator-group':{
   const names=['the Bree Rangers','the Brotherhood Without Banners','the Grey Company','the Company of the Wolf'];
   st.group={name:names[Math.floor(liveRoll(s,'group')*names.length)],until:s.week+25};
   return {text:`You rode with ${st.group.name} for a season. Every deed brings more bannermen while you’re with them.`};
  }
  default:return null;
 }
}
