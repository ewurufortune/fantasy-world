// Weekly gossip cover built only from things that happened this week. Quiet weeks get no cover.
const MASTHEADS=['STARWATCH','THE GLOSS','HOT GOSSIP'];
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const pick=(items,key)=>items[hash(key)%items.length];
import {quoteSetting} from './quotes.mjs';
// Real places the player visited this week; the caption is gossip framing, not a new event.
const SPOTTED={club:'leaving the club long after midnight',cafe:'hiding behind sunglasses at a café',street:'walking alone and deep in thought',rooftop:'at a rooftop party with mystery friends',backstage:'slipping out of a stage door',recording:'arriving at the studio before sunrise',rehearsal:'arriving at rehearsal before sunrise',hotel:'checking into a hotel with the curtains closed',awards:'working the red carpet',redcarpet:'working the red carpet',podcast:'leaving a podcast studio',talkshow:'leaving a TV studio',tourbus:'climbing onto the tour bus',musicvideo:'on a music video set',livingroom:'having friends over at home',bedroom:'at home with the blinds down'};
export function tabloidCover(s,report,places=[]){
 if(!s.annual||!report)return null;
 const player=s.characters.find(c=>c.id==='ivan');if(!player)return null;
 const P=player.name,week=(s.log||[]).filter(e=>e.day>report.day-7&&e.day<=report.day),name=id=>s.characters.find(c=>c.id===id)?.name;
 const stories=[];const add=(priority,key,headline,story)=>stories.push({priority,key,headline,story});
 for(const e of week){
  if(e.type==='objective'&&/^Awarded:/.test(e.title)){const honor=e.title.replace(/^Awarded:\s*/,'');add(100,`award:${e.id}`,`${P} finally gets ${honor}`,pick([`After chasing it all year, ${P} has earned ${honor}. Friends say ${P} has not stopped smiling since the news came through.`,`${P} earned ${honor} this week, and everyone who said it would never happen is suddenly very quiet.`],e.id));}
  if(e.type==='rivalry'&&e.rivalry){const rival=name(e.rivalry.rival)||'A rival',goal=e.rivalry.phrase,phase=e.rivalry.phase;
   if(phase==='challenge')add(60,`rival:${e.id}`,`${rival} wants what ${P} wants`,`${rival} and ${P} are both trying to ${goal} this year. Only one of them can do it, and neither is pretending to be friendly about it.`);
   if(phase==='pressure')add(65,`rival:${e.id}`,`${rival} is getting nervous`,`${P} is getting closer to the chance to ${goal}, and ${rival}'s team has started making angry phone calls.`);
   if(phase==='won')add(90,`rival:${e.id}`,`${P} beats ${rival}`,`${rival} wanted the chance to ${goal}. ${P} got there first, and ${rival} is not taking it well.`);
   if(phase==='missed')add(70,`rival:${e.id}`,`${P} falls short`,`${P} wanted the chance to ${goal} this year and did not make it. ${rival} is enjoying the news far more than anyone should.`);}
  if(e.type==='alliance'&&/→\s*regime\b/.test(e.detail||'')){const who=e.title.replace(/ changes (personal allegiance|sides).*$/,'');add(75,`turn:${e.id}`,`${who} turns on ${P}`,`${who} has stopped backing ${P} and joined the industry establishment instead. Old friends are calling it a betrayal.`);}
  if(e.type==='alliance'&&/→\s*movement\b/.test(e.detail||'')){const who=e.title.replace(/ changes (personal allegiance|sides).*$/,'');add(35,`ally:${e.id}`,`${who} picks ${P}'s side`,`${who} is now openly backing ${P}. Their friends did not see that coming.`);}
 }
 for(const e of week)if(e.type==='burner'&&e.burner){const b=e.burner;
  if(b.exposed)add(95,`burner:${e.id}`,`${P}'s secret burner exposed`,b.targetName?`${P} was caught running an anonymous account that attacked ${b.targetName}. ${b.targetName} is furious, and fans are deleting their old posts defending ${P}.`:`${P} was caught running an anonymous account that defended ${P}. Fans who believed it was a stranger feel completely fooled.`);
  else if(b.targetName)add(42,`burner:${e.id}`,`Mystery account goes after ${b.targetName}`,`An anonymous account spent the week attacking ${b.targetName}. Nobody knows who is behind it, and everyone has a theory.`);}
 for(const q of (s.quotes||[]).filter(q=>q.day>report.day-7&&q.day<=report.day))add(q.kind==='award'?45:62,`quote:${q.id}`,`${P}: “${q.text}”`,`${P} said it ${quoteSetting(q,P)}, and people have not stopped talking about it.`);
 for(const o of (s.collabs?.offers||[]).filter(o=>o.answer&&o.answeredDay>report.day-7&&o.answeredDay<=report.day))add(o.answer==='accepted'?48:44,`collab:${o.id}`,o.answer==='accepted'?`${P} jumps on ${o.artistName}'s new song`:`${P} turns down ${o.artistName}`,o.answer==='accepted'?`${P} is featured on “${o.song}”, and ${o.artistName}'s fans are already arguing about whose verse is better.`:`${o.artistName} asked ${P} to feature on “${o.song}” and got a no. ${o.artistName}'s friends are calling it disrespectful.`);
 const entries=(report.music?.entries||[]).filter(r=>r.rank);
 for(const r of entries){const chart=r.kind==='album'?'Billboard 200':'Hot 100';
  if(!r.last)add(85,`chart:${r.id}`,`“${r.name}” crashes the ${chart} at #${r.rank}`,`Nobody expected ${P}'s ${r.kind==='album'?'album':'song'} to chart this week. Now the people who ignored it are pretending they were fans from the start.`);
  else if(r.rank<r.last)add(55,`chart:${r.id}`,`“${r.name}” climbs to #${r.rank}`,`It was at #${r.last} last week. ${P}'s team is refreshing the chart every hour.`);
  else if(r.rank>r.last+5)add(40,`chart:${r.id}`,`Is “${r.name}” losing steam?`,`${P}'s ${r.kind==='album'?'album':'song'} slipped from #${r.last} to #${r.rank}. ${P}'s team insists everything is fine.`);}
 for(const show of report.performances||[]){const full=show.attendance>=show.capacity*.95,empty=show.attendance<show.capacity*.4;
  if(full)add(80,`show:${show.day}:${show.venue}`,`${P} sells out ${show.name}`,`${show.attendance.toLocaleString()} people packed into ${show.name} to see ${P}. Fans who missed out are already begging for another date.`);
  else if(empty)add(45,`show:${show.day}:${show.venue}`,`Empty seats for ${P} at ${show.name}`,`Only ${show.attendance.toLocaleString()} of ${show.capacity.toLocaleString()} tickets sold for ${P}'s show. That has to hurt.`);
  else if(show.rating>=8)add(50,`show:${show.day}:${show.venue}`,`${P} stuns ${show.name}`,`Fans at ${show.name} are calling it the best show they have seen this year.`);}
 for(const release of report.releases||[])add(58,`release:${release}`,`${P} drops “${release}”`,`${P}'s new release came out this week. Now everyone wants to know if it will be a hit or a flop.`);
 if(report.change>=60)add(30,`money:${report.day}`,`${P} is making serious money`,`${P}'s bank balance grew by $${Math.round(report.change)}K this week. Somebody is getting expensive taste.`);
 if(s.funds<12)add(52,`broke:${report.day}`,`Is ${P} going broke?`,`${P}'s team is down to $${Math.max(0,Math.round(s.funds))}K. Insiders say the next few weeks will decide everything.`);
 if(!stories.length)return null;
 stories.sort((a,b)=>b.priority-a.priority||a.key.localeCompare(b.key));
 const [lead,...rest]=stories,seed=hash(`${s.seed}:${report.day}`);
 const spot=places.find(p=>SPOTTED[p]);
 const paparazzi=spot?{location:spot,caption:`Spotted: ${P} ${SPOTTED[spot]}.`}:null;
 return {paparazzi,masthead:MASTHEADS[seed%MASTHEADS.length],issue:Math.floor(report.day/7),day:report.day,headline:lead.headline,story:lead.story,tone:lead.priority>=75&&/turns on|falls short|Empty seats|going broke|losing steam|burner/.test(lead.headline)?'scandal':'glam',sides:rest.slice(0,3).map(x=>x.headline),badge:pick(['EXCLUSIVE','SHOCK','WORLD EXCLUSIVE','INSIDE STORY'],`${seed}:badge`)};
}
