// Fantasy World's answer to a release: the Great Quest (Going Live's Big Stream; internal names kept). You plan one (a
// kind of quest, a companion, a patron), spend the weeks before it spreading the rumour with your normal deeds, and it
// sets out at Next Week. The weekly report shows the crowd and where it landed on the week's Bards' Board, the way a
// release shows its chart debut. It goes on the year's record like any deed, so a great quest counts toward the Tourney
// of the Hand.
//
// State lives on s.stream: `big` (the one you've planned) and `bigHistory` (every one you've done).
// classic-stream.js record() adds the hype as you stream; this file plans, cancels and runs the night.
import {internals as I} from './classic.js';
import {mail} from './classic-career.js';
import {ensureStream,totalFollowers,fmt,rollStream,scaleStream,record,followerTier,roster,npcFollowers,streamUnit as unit,
 BIG_HYPE_MAX} from './classic-stream.js';

/** The kinds of Great Quest. `at` is the bannermen count that opens one, `prep` the weeks to spread the rumour,
 * `power` how big a quest it is, `cost` what it costs to set out. */
export const BIG_FORMATS=[
 {id:'premiere',name:'A tourney run',at:0,prep:1,power:1.8,cost:200,
  blurb:'Ride every event in the lists at the Tourney Grounds outside King’s Landing in one day: the quintain, the joust and the melee.'},
 {id:'irl24',name:'A journey along the East Road',at:1000,prep:2,power:2.3,cost:1000,
  blurb:'Bree to Rivendell in one go: Weathertop, the Last Bridge and the Ford of Bruinen, with no stops at any inn.'},
 {id:'charity',name:'A relief ride',at:5000,prep:2,power:2.1,cost:500,charity:true,
  blurb:'Carts of grain to Flea Bottom and herbs to the Houses of Healing in Minas Tirith. Every coin of tribute goes to the cause, and it clears your name if anyone is angry with you.'},
 {id:'subathon',name:'A night-long vigil on the Wall',at:25000,prep:2,power:2.9,cost:5000,
  blurb:'Hold the gate at Castle Black from dusk till dawn. Every new bannerman who rides in keeps the torches lit a little longer.'},
 {id:'fightcard',name:'A monster contract',at:100000,prep:3,power:3.3,cost:50000,
  blurb:'Take down the griffin of White Orchard on a contract from the Novigrad notice board, with Geralt’s blessing. The whole Continent waits for the news.'},
 {id:'festival',name:'A dragon hunt',at:1000000,prep:3,power:4,cost:250000,
  blurb:'Ride after a wild dragon over the Narrow Sea and drive it back to the Dragonmont. Nobody so much as scratches Drogon.'},
];
const FORMATS=new Map(BIG_FORMATS.map(f=>[f.id,f]));
/** The patron house behind the quest. `pay` scales with your bannermen; `cut` takes a little off the crowd for the
 * praise you have to sing; `heat` stirs up trouble afterwards. */
export const BIG_SPONSORS=[
 {id:'none',name:'No patron',pay:0,cut:0,heat:0,blurb:'Nobody to thank but your own bannermen.'},
 {id:'drink',name:'Honeydukes',pay:1,cut:.05,heat:0,blurb:'The Hogsmeade sweetshop. Pays well. You hand out Chocolate Frogs at every stop.'},
 {id:'chair',name:'Weasleys’ Wizard Wheezes',pay:.7,cut:.02,heat:0,blurb:'Ron and George’s joke shop. Pays less, and nobody minds a few Puking Pastilles in your saddlebags.'},
 {id:'adread',name:'Bronn’s Highgarden wine',pay:3,cut:.05,heat:2,blurb:'Bronn wants a toast to his new vintage every hour. Pays the most by far. Everyone groans.'},
];
const SPONSORS=new Map(BIG_SPONSORS.map(x=>[x.id,x]));
export const sponsorPay=(s,id)=>Math.round((SPONSORS.get(id)?.pay||0)*150*Math.pow(totalFollowers(s)/1000+1,.75));

/** The companions you could ask: the heroes nearest above you, a few you can reach and one long shot. */
export function guestOptions(s){
 const total=totalFollowers(s),w=s.week;
 const people=roster().filter(p=>!p.handle).map(p=>({id:p.id,name:p.name,platform:p.platform,grade:p.grade,followers:npcFollowers(p,w)})).sort((a,b)=>a.followers-b.followers);
 const above=people.filter(p=>p.followers>=total);
 const picks=(above.length?above:people.slice(-4)).slice(0,4);
 return picks.map(p=>({...p,fee:guestFee(p.followers),reach:p.followers<=Math.max(5e4,total*60)}));
}
const guestFee=f=>Math.round(Math.max(100,f*.002)/50)*50;

/** What you can plan right now, for the Deeds tab. */
export function bigView(s){
 const st=ensureStream(s),total=totalFollowers(s),big=st.big;
 return {
  planned:big?{...big,weeksLeft:Math.max(0,big.week-s.week),max:BIG_HYPE_MAX}:null,
  formats:BIG_FORMATS.map(f=>({...f,locked:total<f.at?`Opens at ${fmt(f.at)} bannermen.`:''})),
  sponsors:BIG_SPONSORS.map(x=>({...x,amount:sponsorPay(s,x.id)})),
  guests:guestOptions(s),
  history:(st.bigHistory||[]).slice(-5).reverse(),
 };
}

/** Plans a Great Quest. `guest` is a hero's id from guestOptions (or none), `sponsor` a BIG_SPONSORS id.
 * Pays the cost and the companion's fee now; the patron pays now too. Returns a line for the Deeds tab. */
export function planBigStream(s,{format,guest=null,sponsor='none'}){
 I.active(s);const st=ensureStream(s);
 if(st.big)I.fail(`You already have ${st.big.name.toLowerCase()} planned.`);
 const f=FORMATS.get(format)||I.fail('Pick what kind of quest.');
 if(totalFollowers(s)<f.at)I.fail(`That opens at ${fmt(f.at)} bannermen.`);
 const sp=SPONSORS.get(sponsor)||I.fail('Pick a patron, or none.');
 const g=guest?guestOptions(s).find(x=>x.id===guest)||I.fail('That companion can’t ride with you.'):null;
 if(g&&!g.reach)I.fail(`${g.name} sends word that you’re not known well enough yet.`);
 const cost=f.cost+(g?g.fee:0),pay=sponsorPay(s,sp.id);
 if(s.player.money+pay<cost)I.fail(`You need ${I.money(cost-pay)} more.`);
 s.player.money+=pay-cost;
 st.big={format:f.id,name:f.name,week:s.week+f.prep,planned:s.week,hype:0,cost,
  guest:g?{id:g.id,name:g.name,followers:g.followers}:null,sponsor:sp.id,sponsorName:sp.name,sponsorPay:pay};
 const when=f.prep===1?'at the end of this week':`in ${f.prep} weeks`;
 return `Your quest, ${f.name.toLowerCase()}${g?`, with ${g.name} at your side`:''}, sets out ${when}. Every deed you do before then spreads the rumour.`;
}
/** Calls it off. The cost is gone, and a patron wants its gold back. */
export function cancelBigStream(s){
 I.active(s);const st=ensureStream(s),big=st.big||I.fail('Nothing is booked.');
 s.player.money-=big.sponsorPay||0;st.big=null;
 return `You called off ${big.name.toLowerCase()}.${big.sponsorPay?` ${big.sponsorName} took back ${I.money(big.sponsorPay)}.`:''}`;
}

// ---- the week's Bards' Board ----
const NPC_WHAT=['Tales by the fire at The Prancing Pony','Sparring in the Winterfell yard till sunrise','A ride across the Pelennor Fields','A vigil on the Wall, night {d}','A duel in Hierarch Square','Bread for the Flea Bottom orphans','A hunt with the Bree Rangers','A race round the walls of Novigrad','A feast at the Green Dragon gone wrong','A night at The Chameleon','A bout in the Bits','Songs at The Three Broomsticks'];
/** The ten most-sung deeds of a week across the Realms, and where you'd be on it. Worked out from the week, so it's the
 * same every time it's asked. Your entry is your biggest deed that week. */
/** Last week's most-sung deeds, or only one realm's (Westeros, Middle-earth or the Continent). */
export function watchChart(s,week=s.week,platform=null){
 const st=ensureStream(s);
 const rows=roster().filter(p=>!platform||p.platform===platform).map(p=>{
  const f=npcFollowers(p,week),u=unit(`${p.id}:${week}:watch`);
  // Most weeks a hero does an ordinary deed; now and then something huge.
  const spike=unit(`${p.id}:${week}:spike`)<.06?3+u*4:1;
  return {id:p.id,name:p.name,platform:p.platform,viewers:Math.round(f*(.006+u*.012)*spike),what:NPC_WHAT[Math.floor(unit(`${p.id}:${week}:what`)*NPC_WHAT.length)].replace('{d}',String(2+Math.floor(u*20))),you:false};
 });
 const mine=st.weekBest[week];
 if(mine&&(!platform||platform===st.platform))rows.push({id:'player',name:s.player?.name||'You',platform:st.platform,viewers:mine.viewers,what:mine.what,you:true});
 rows.sort((a,b)=>b.viewers-a.viewers);
 const ranked=rows.map((r,i)=>({...r,rank:i+1}));
 return {week,top:ranked.slice(0,10),you:ranked.find(r=>r.you)||null};
}

// ---- the night ----
const NIGHT_LINES={
 premiere:'The stands counted down your last pass together, and nobody sat down again until the laurels were handed out.',
 irl24:'Weathertop at dusk, the Last Bridge at midnight and the Ford of Bruinen at dawn, with Elrond waiting at the gate.',
 charity:'The carts kept rolling in. Flea Bottom cheered. The healers in Minas Tirith wept. So did you.',
 subathon:'The torches kept burning. Every time one nearly went out, another rider came up the lift to light it.',
 fightcard:'Three nights tracking it through the Velen fields, one long fight at the ruined tower, and a griffin feather to bring back to Novigrad.',
 festival:'Over the Narrow Sea and back, the wild dragon turned for the Dragonmont, and every realm saw the sky light up.',
};
/** At Next Week: if your Great Quest's day has come, it sets out. Puts the result on `result.bigStream`. */
export function bigStreamWeek(s,result){
 const st=ensureStream(s),big=st.big;
 if(!big||s.week<big.week)return null;
 const f=FORMATS.get(big.format)||BIG_FORMATS[0],sp=SPONSORS.get(big.sponsor)||BIG_SPONSORS[0];
 const hype=big.hype||0,draw=big.guest?.05*Math.pow(big.guest.followers,.88):0;
 let r=rollStream(s,{tier:followerTier(s),hype:f.power*(1+.1*hype)*(1-sp.cut),draw});
 r=scaleStream(r,{followers:1.6});
 const what=`Your ${f.name.toLowerCase()}${big.guest?` with ${big.guest.name}`:''}`;
 const rec=record(s,r,what,{kind:'big',charity:!!f.charity});
 const raised=f.charity?Math.round(r.tips*1.5):0;
 if(f.charity&&st.heat){st.heat=0;}
 if(sp.heat)st.heat=Math.min(3,(st.heat||0)+sp.heat);
 const chart=watchChart(s,s.week),rank=chart.you?.rank||null;
 const night={format:f.id,name:f.name,week:s.week,viewers:rec.viewers,followers:rec.followers,clips:rec.clips,tips:rec.tips,raised,hype,rank,guest:big.guest?.name||null,
  sponsor:sp.id==='none'?null:sp.name,platform:rec.platformName,line:NIGHT_LINES[f.id]||'',heat:!!sp.heat};
 (st.bigHistory=st.bigHistory||[]).push(night);
 st.big=null;
 const rankLine=rank&&rank<=10?`It was number ${rank} on the Bards’ Board this week.`:`It didn’t make the top ten on the Bards’ Board.`;
 mail(s,'The Bards’ Board',`${f.name}: ${fmt(rec.viewers)} watching`,`${night.line} ${rec.viewers.toLocaleString('en-US')} onlookers at the height of it, ${rec.followers.toLocaleString('en-US')} new bannermen and ${rec.clips.toLocaleString('en-US')} more from the tales. ${rankLine}${raised?` You raised ${I.money(raised)}.`:''}${sp.heat?` All those toasts to ${sp.name} have your bannermen grumbling.`:''}`);
 if(result){result.bigStream=night;}
 return night;
}
