// Streamer Life's answer to a release: the Big Stream. You plan one (a format, a guest, a sponsor), spend the weeks
// before it building hype with your normal streams, and on the night it goes live at Next Week. The weekly report
// shows the peak and where it landed on the week's Most-Watched Streams chart, the way a release shows its chart debut.
// It goes on the year's record like any stream, so a big night counts toward the Streamer Awards.
//
// State lives on s.stream: `big` (the one you've planned) and `bigHistory` (every one you've done).
// classic-stream.js record() adds the hype as you stream; this file plans, cancels and runs the night.
import {internals as I} from './classic.js';
import {mail} from './classic-career.js';
import {ensureStream,totalFollowers,fmt,rollStream,scaleStream,record,followerTier,roster,npcFollowers,streamUnit as unit,
 BIG_HYPE_MAX} from './classic-stream.js';

/** The kinds of Big Stream. `at` is the follower count that opens one, `prep` the weeks to build it up, `power` how big
 * a night it is, `cost` what it costs to put on. */
export const BIG_FORMATS=[
 {id:'premiere',name:'Video premiere',at:0,prep:1,power:1.8,cost:200,
  blurb:'Cut a proper video, premiere it live and watch it with chat.'},
 {id:'irl24',name:'24-hour IRL marathon',at:1000,prep:2,power:2.3,cost:1000,
  blurb:'A full day and night across Miami with a camera crew, no breaks.'},
 {id:'charity',name:'Charity marathon',at:5000,prep:2,power:2.1,cost:500,charity:true,
  blurb:'Twelve hours for a good cause. Every tip goes to charity, and it clears your name if chat is angry with you.'},
 {id:'subathon',name:'Subathon',at:25000,prep:2,power:2.9,cost:5000,
  blurb:'Every new sub adds time to the clock. It runs as long as chat keeps it going.'},
 {id:'fightcard',name:'Your own fight card',at:100000,prep:3,power:3.3,cost:50000,
  blurb:'You book the arena, the fighters and the main event. The whole internet tunes in.'},
 {id:'festival',name:'Your own streaming festival',at:1000000,prep:3,power:4,cost:250000,
  blurb:'Two stages at the Arsht Center, every big streamer in the city and you hosting it live.'},
];
const FORMATS=new Map(BIG_FORMATS.map(f=>[f.id,f]));
/** Who sponsors the night. `pay` scales with your followers; `cut` takes a little off the crowd for the ad reads;
 * `heat` stirs up trouble afterwards. */
export const BIG_SPONSORS=[
 {id:'none',name:'No sponsor',pay:0,cut:0,heat:0,blurb:'Nobody to thank but chat.'},
 {id:'drink',name:'G Fuel',pay:1,cut:.05,heat:0,blurb:'The energy drink. Pays well. Two ad reads an hour.'},
 {id:'chair',name:'Secretlab',pay:.7,cut:.02,heat:0,blurb:'The gaming chair you sit in. Pays less, barely noticed.'},
 {id:'adread',name:'RAID: Shadow Legends',pay:3,cut:.05,heat:2,blurb:'The mobile game ad everyone skips. Pays the most by far. Chat won’t like it.'},
];
const SPONSORS=new Map(BIG_SPONSORS.map(x=>[x.id,x]));
export const sponsorPay=(s,id)=>Math.round((SPONSORS.get(id)?.pay||0)*150*Math.pow(totalFollowers(s)/1000+1,.75));

/** The guests you could book: the city's streamers nearest above you, a few you can reach and one long shot. */
export function guestOptions(s){
 const total=totalFollowers(s),w=s.week;
 const people=roster().filter(p=>!p.handle).map(p=>({id:p.id,name:p.name,platform:p.platform,grade:p.grade,followers:npcFollowers(p,w)})).sort((a,b)=>a.followers-b.followers);
 const above=people.filter(p=>p.followers>=total);
 const picks=(above.length?above:people.slice(-4)).slice(0,4);
 return picks.map(p=>({...p,fee:guestFee(p.followers),reach:p.followers<=Math.max(5e4,total*60)}));
}
const guestFee=f=>Math.round(Math.max(100,f*.002)/50)*50;

/** What you can plan right now, for the Live tab. */
export function bigView(s){
 const st=ensureStream(s),total=totalFollowers(s),big=st.big;
 return {
  planned:big?{...big,weeksLeft:Math.max(0,big.week-s.week),max:BIG_HYPE_MAX}:null,
  formats:BIG_FORMATS.map(f=>({...f,locked:total<f.at?`Opens at ${fmt(f.at)} followers.`:''})),
  sponsors:BIG_SPONSORS.map(x=>({...x,amount:sponsorPay(s,x.id)})),
  guests:guestOptions(s),
  history:(st.bigHistory||[]).slice(-5).reverse(),
 };
}

/** Books a Big Stream. `guest` is a streamer's id from guestOptions (or none), `sponsor` a BIG_SPONSORS id.
 * Pays the cost and the guest's fee now; the sponsor pays now too. Returns a line for the Live tab. */
export function planBigStream(s,{format,guest=null,sponsor='none'}){
 I.active(s);const st=ensureStream(s);
 if(st.big)I.fail(`You already have your ${st.big.name.toLowerCase()} booked.`);
 const f=FORMATS.get(format)||I.fail('Pick what kind of Big Stream.');
 if(totalFollowers(s)<f.at)I.fail(`That opens at ${fmt(f.at)} followers.`);
 const sp=SPONSORS.get(sponsor)||I.fail('Pick a sponsor, or none.');
 const g=guest?guestOptions(s).find(x=>x.id===guest)||I.fail('That guest isn’t available.'):null;
 if(g&&!g.reach)I.fail(`${g.name}’s team says you’re not big enough yet.`);
 const cost=f.cost+(g?g.fee:0),pay=sponsorPay(s,sp.id);
 if(s.player.money+pay<cost)I.fail(`You need ${I.money(cost-pay)} more.`);
 s.player.money+=pay-cost;
 st.big={format:f.id,name:f.name,week:s.week+f.prep,planned:s.week,hype:0,cost,
  guest:g?{id:g.id,name:g.name,followers:g.followers}:null,sponsor:sp.id,sponsorName:sp.name,sponsorPay:pay};
 const when=f.prep===1?'at the end of this week':`in ${f.prep} weeks`;
 return `Your ${f.name.toLowerCase()}${g?` with ${g.name}`:''} goes live ${when}. Everything you stream before then builds the hype.`;
}
/** Calls it off. The cost is gone, and a sponsor wants its money back. */
export function cancelBigStream(s){
 I.active(s);const st=ensureStream(s),big=st.big||I.fail('Nothing is booked.');
 s.player.money-=big.sponsorPay||0;st.big=null;
 return `You called off your ${big.name.toLowerCase()}.${big.sponsorPay?` ${big.sponsorName} took back ${I.money(big.sponsorPay)}.`:''}`;
}

// ---- the week's Most-Watched Streams ----
const NPC_WHAT=['Just Chatting','Ranked until sunrise','IRL across Miami','A subathon, day {d}','A reaction marathon','A charity stream','A collab with the house','A speedrun attempt','A cooking stream gone wrong','A watch party','A boxing watch-along','A late-night podcast'];
/** The ten most-watched streams of a week in the city, and where you'd be on it. Worked out from the week, so it's the
 * same every time it's asked. Your entry is your biggest stream that week. */
/** Last week's biggest streams in the city, or only one platform's (the Twitch, YouTube and Kick apps). */
export function watchChart(s,week=s.week,platform=null){
 const st=ensureStream(s);
 const rows=roster().filter(p=>!platform||p.platform===platform).map(p=>{
  const f=npcFollowers(p,week),u=unit(`${p.id}:${week}:watch`);
  // Most weeks a channel does a normal stream; now and then it does something huge.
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
 premiere:'Chat counted down the last ten seconds together, and the comments never stopped.',
 irl24:'Twenty-four hours, six neighbourhoods and one very tired camera operator.',
 charity:'The donation bar kept filling. Chat cried. You cried.',
 subathon:'The clock kept climbing. Every time it nearly ran out, chat saved it.',
 fightcard:'Walkouts, knockouts and a main event nobody will forget.',
 festival:'Two stages, every big name in the city, and you on the mic all night.',
};
/** At Next Week: if your Big Stream's night has come, it goes live. Puts the result on `result.bigStream`. */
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
 const rankLine=rank&&rank<=10?`It was the #${rank} most-watched stream in the city this week.`:`It didn’t crack the week’s top ten.`;
 mail(s,'Going Live',`${f.name}: ${fmt(rec.viewers)} watching`,`${night.line} Peak ${rec.viewers.toLocaleString('en-US')} watching, +${rec.followers.toLocaleString('en-US')} followers and +${rec.clips.toLocaleString('en-US')} from clips. ${rankLine}${raised?` You raised ${I.money(raised)}.`:''}${sp.heat?` The ${sp.name} sponsorship has chat angry with you.`:''}`);
 if(result){result.bigStream=night;}
 return night;
}
