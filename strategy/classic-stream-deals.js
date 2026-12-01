// How an opportunity actually goes once you show up. Before this, every opportunity in Miami was "show up, get paid".
// Now a fight has a winner, a tournament has a placing, a brand deal comes with a job to do, a platform contract ties
// you down, a collab can go great or start a beef, and a podcast clip can blow up or blow up in your face.
//
// classic-star.js calls offerOutcome() when you show up to a Miami opportunity and hands the result to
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
 fight:['fightarena.train','vc.fightarena.weigh-in'],
 game:['vc.home.game-night','neonbar.arcade','neonbar.bracket','vc.hotel.show-floor'],
 football:['southbeach.beach-football','vc.southbeach.play-match'],
};
const PRACTICE_OF=new Map(Object.entries(PRACTICE).flatMap(([k,ids])=>ids.map(id=>[id,k])));
/** Called after a move in Miami: if it was practice, it's remembered for six weeks. */
export function notePractice(s,moveId){
 const k=PRACTICE_OF.get(moveId);if(!k)return;
 const st=ensureStream(s),p=st.practice=st.practice||{};
 // Once a week counts: practising twice in one week is still one week of practice.
 p[k]=[...new Set([...(p[k]||[]).filter(w=>w>s.week-6),s.week])];
}
export function practice(s,k){const p=ensureStream(s).practice?.[k]||[];return Math.min(3,p.filter(w=>w>s.week-6).length);}

// ---- brand jobs ----
// Which kind of stream each brand wants. A brand deal pays half now (the opportunity's cash) and the rest, the bonus,
// when you do the streams it asks for within two weeks.
// The brand is the one the offer names ("Secretlab sends a chair and a cheque" → Secretlab); `cats` is the kind of stream
// it wants at each tier, D to S (sl-brand runs a local food spot, Secretlab, a drink, a phone or bank, a sportswear name).
const BRANDS={
 'sl-brand':{cats:['food','gaming','irl','irl','irl'],named:['Secretlab','gaming']},
 'sl-early-access':{cats:['gaming'],named:['The game’s publisher','gaming']},
 'sl-adread':{cats:['gaming'],named:['RAID: Shadow Legends','gaming']},
};
/** The brand an offer's title names: its first words before "sponsors", "wants"…, or before a possessive ("Activision’s"). */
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
   if(r<win){const bonus=pay(cash*.5);return {result:'win',viewers:1.2,followers:1.6,cash:bonus,text:`You won${p?'':' without much training'}. The knockout clip is everywhere.${bonus?` Winner’s bonus: ${I.money(bonus)}.`:''}`};}
   if(r<win+draw)return {result:'draw',viewers:1.1,followers:1.1,text:'A draw. Both chats are sure their side won.'};
   return {result:'loss',viewers:1.3,followers:.8,text:`You lost.${p?'':' Train at the Overtown Boxing Club before the next one.'} Everyone watched it happen.`};
  }
  case 'sl-showmatch':case 'sl-speedrun':{
   const p=practice(s,'game'),score=r+.12*p;
   if(score>.95){const bonus=pay(cash);return {result:'1st',viewers:1.2,followers:1.5,cash:bonus,text:`You took first place.${bonus?` The winner’s share: ${I.money(bonus)}.`:''}`};}
   if(score>.75){const bonus=pay(cash*.5);return {result:'2nd',viewers:1.1,followers:1.25,cash:bonus,text:`Second place, one game away.${bonus?` ${I.money(bonus)} for the runner-up.`:''}`};}
   if(score>.45)return {result:'top4',viewers:1,followers:1,text:'You made the top four, then ran out of luck.'};
   return {result:'out',viewers:.9,followers:.85,text:`Out in the first round.${p?'':' Practise first: game nights at home, the Bird Bowl bracket.'}`};
  }
  case 'sl-football':{
   const p=practice(s,'football');
   if(r<.25+.08*p)return {result:'motm',viewers:1.1,followers:1.4,text:'You were man of the match. Your goal is the clip of the week.'};
   return {result:'played',text:'You played the full match and didn’t embarrass yourself.'};
  }
  case 'sl-brand':case 'sl-early-access':{
   const d=addDuty(s,id,tier,cash,title);
   return {duty:d,text:`${d.brand} wants ${d.need} ${DUTY_NAMES[d.cat]} streams in the next two weeks. Do them and they pay another ${I.money(d.bonus)}.`};
  }
  case 'sl-adread':{
   st.heat=Math.min(3,(st.heat||0)+2);
   const d=addDuty(s,id,tier,cash,title);
   return {viewers:1.1,text:`The money is huge. Chat groaned through every second of it.${d?` They want ${d.need} gaming streams in the next two weeks for the other ${I.money(d.bonus)}.`:''}`};
  }
  case 'sl-contract':{
   const exclusive=tier>=1,weeks=[26,26,52,104,156][tier]||26;
   st.contract={platform:st.platform,exclusive,until:s.week+weeks-1,subMult:exclusive?1.3+.1*tier:1.2,tier};
   const name=PLATFORMS[st.platform].name,other=PLATFORMS[clipsTo(st.platform)].name;
   return {contract:st.contract,text:exclusive?`You’re exclusive to ${name} for ${weeks} weeks. Subs pay ${Math.round((st.contract.subMult-1)*100)}% more, but your clips do half as well on ${other}, and you can’t switch.`:`You’re a ${name} partner for ${weeks} weeks: subs pay 20% more.`};
  }
  case 'sl-platform-offer':{
   const c=st.contract&&s.week<=st.contract.until?st.contract:null;
   st.heat=Math.min(3,(st.heat||0)+1);
   // Kick puts you on its front page for the night: your Kick channel gets a crowd to start from.
   const main=st.followers[st.platform]||0,push=st.platform==='kick'?0:Math.max(50,Math.round(main*(.04+.02*tier)));
   st.followers.kick=(st.followers.kick||0)+push;
   const got=push?` Kick put you on its front page for the night: +${fmt(push)} followers on Kick.`:'';
   if(c?.exclusive){st.contract=null;return {viewers:.8,followers:.7,text:`You took the money and broke your ${PLATFORMS[c.platform].name} deal. It’s over, and chat calls you a sellout.${got}`};}
   return {viewers:.8,followers:.7,text:`The money cleared. Fewer people watched, and chat calls you a sellout.${got}`};
  }
  case 'sl-collab':case 'sl-raid-train':{
   if(r<.3)return {result:'great',viewers:1.2,followers:1.5,text:'The chemistry was ridiculous. Half their chat followed you home.'};
   if(r<.85)return {result:'fine',text:''};
   const rival=startRival(s,'collab');
   return {result:'bad',viewers:1.1,followers:.9,text:rival?`It went sideways. ${rival.name} is making a video about it.`:'It went sideways. The awkward silence is already a meme.'};
  }
  case 'sl-podcast':case 'sl-celeb-guest':case 'sl-talkshow':case 'sl-documentary':case 'sl-reality':{
   if(r<.2)return {result:'viral',viewers:1.3,followers:2.2,text:pick(s,'clipline',['One clip from it is everywhere. Your follower count won’t stop moving.','Somebody clipped your best line and it has millions of views already.'])};
   if(r<.3){st.heat=Math.min(3,(st.heat||0)+1);return {result:'hot-take',viewers:1.3,followers:.9,text:'You said something you shouldn’t have. It’s trending, and not in a good way.'};}
   return {result:'fine',text:''};
  }
  case 'sl-charity':{
   const had=st.heat>0;st.heat=0;
   return {charity:true,viewers:1.2,followers:1.2,text:`Every tip went to charity tonight.${had?' It also cleared the air: nobody is angry with you any more.':''}`};
  }
  case 'sl-frontpage':return {viewers:2.5,followers:2.5,text:'The platform put you on its front page for the night. New people everywhere.'};
  case 'sl-creator-group':{
   const names=['the Night Shift crew','the Biscayne Boys','the Late Club','Team Overtime'];
   st.group={name:names[Math.floor(liveRoll(s,'group')*names.length)],until:s.week+25};
   return {text:`You joined ${st.group.name} for a season. Every stream brings 10% more followers while you’re in.`};
  }
  default:return null;
 }
}
