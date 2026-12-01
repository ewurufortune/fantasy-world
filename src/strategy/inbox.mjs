// Direct messages from fans and contacts, written about things that actually happened this week.
// A reply nudges the sender's enthusiasm and trust a little; nothing else changes.
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const clamp=v=>Math.max(0,Math.min(100,v));
const live=c=>c&&!['dead','removed'].includes(c.status);
const warm=(label,reply)=>({label,reply,tone:'warm'}),brief=(label,reply)=>({label,reply,tone:'brief'}),cold=(label,reply)=>({label,reply,tone:'cold'});
const EFFECT={warm:{enthusiasm:6,legitimacy:2},brief:{enthusiasm:2,legitimacy:0},cold:{enthusiasm:-6,legitimacy:-3}};
export function weeklyMessages(s,report){
 if(!s.annual||!report)return [];
 const player=s.characters.find(c=>c.id==='ivan');if(!player)return [];
 const P=player.name,week=(s.log||[]).filter(e=>e.day>report.day-7&&e.day<=report.day);
 const fans=s.characters.filter(c=>live(c)&&s.groups.some(g=>g.id===c.group&&g.audience));
 const fan=key=>fans.length?fans[hash(`${s.seed}:${key}`)%fans.length]:null;
 const out=[],add=(key,from,text,replies)=>{if(from&&out.length<3)out.push({id:`dm-${report.day}-${key}`,day:report.day,from:from.id,name:from.name,text,replies,answer:null});};
 for(const e of week){
  if(e.type==='burner'&&e.burner?.exposed)add(`burner-${e.id}`,fan(`burner-${e.id}`),`Was that burner account really you? I spent an hour defending you in the comments. Please tell me they got it wrong.`,[warm('It was me. I’m sorry.',`Okay. I’m disappointed, but thank you for not lying to me.`),cold('Don’t believe everything you read.',`I wanted to believe you. That answer didn’t help.`)]);
  if(e.type==='alliance'&&/→ regime/.test(e.detail||'')){const who=e.title.replace(/ changes (personal allegiance|sides).*$/,''),traitor=s.characters.find(c=>c.name===who);
   if(traitor)add(`turn-${e.id}`,traitor,`Don’t take it personally. ${s.characters.find(c=>c.id===s.alliances?.regime?.leader)?.name||'The establishment'} can do things for my career that you can’t do yet.`,[cold('I won’t forget this.',`Then don’t. I made my choice.`),brief('Good luck with that.',`I don’t need luck. I have backing now.`)]);}
 }
 for(const r of (report.music?.entries||[]).filter(r=>r.rank&&(!r.last||r.rank<r.last)).slice(0,1))add(`chart-${r.id}`,fan(`chart-${report.day}`),`Number ${r.rank}!!! I was telling everyone about “${r.name}” before it charted. I want that on the record.`,[warm('You were first. I see you!',`I’m screaming. My friends are never hearing the end of this.`),brief('Thank you!',`Okay, short and sweet. I’ll take it!`)]);
 for(const show of report.performances||[]){const full=show.attendance>=show.capacity*.9;
  add(`show-${show.day}-${show.venue}`,fan(`show-${show.day}`),full?`I drove six hours to see you at ${show.name}, and my feet still hurt from standing all night. Worth every minute.`:`I was at ${show.name}. It wasn’t full, but I screamed loud enough for everyone who stayed home.`,full?[warm('Six hours?! Thank you for coming.',`I’d do it again tomorrow. Come back soon, please!`),brief('Glad you made it.',`Me too. Best night of my year.`)]:[warm('I heard you. Thank you.',`You heard me?! Okay, I’m crying now.`),brief('Thanks for coming.',`Always. Next time I’m bringing friends.`)]);break;}
 for(const name of report.releases||[])add(`release-${name}`,fan(`release-${name}`),`I’ve had “${name}” on repeat since it came out. My mom asked me to turn it down, so I turned it up.`,[warm('Tell your mom I said hi!',`She says hi back. She’s secretly a fan now too.`),brief('Thank you for listening.',`I’ll keep listening. Please make more.`)]);
 const low=(s.musicCatalog||[]).find(r=>Number.isFinite(r.reviewScore)&&r.reviewScore<4&&r.releasedDay>report.day-7&&r.releasedDay<=report.day);
 if(low)add(`review-${low.id}`,fan(`review-${low.id}`),`Ignore that review of “${low.name}”. Whoever wrote it clearly didn’t listen to the bridge.`,[warm('That bridge is my favourite part.',`See? Critics don’t know anything.`),brief('Thanks. I needed that.',`Anytime. Keep going.`)]);
 return out;
}
export function addMessages(s,messages){s.inbox=[...(s.inbox||[]),...messages.filter(m=>!(s.inbox||[]).some(x=>x.id===m.id))].slice(-60);}
export function answerMessage(s,id,index){
 const message=(s.inbox||[]).find(m=>m.id===id),choice=message?.replies[index];if(!message||!choice||message.answer!=null)return null;
 message.answer=index;const sender=s.characters.find(c=>c.id===message.from),effect=EFFECT[choice.tone];
 if(sender){sender.enthusiasm=clamp(sender.enthusiasm+effect.enthusiasm);sender.movement.legitimacy=clamp(sender.movement.legitimacy+effect.legitimacy);}
 return message;
}
