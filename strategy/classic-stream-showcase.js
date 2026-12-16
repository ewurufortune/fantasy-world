// Fantasy World's weekly showcase (seeded from Going Live's): the week's notable moments, played as scenes after Next
// Week and before the weekly report (src/classic/WeeklyShowcase.tsx draws them).
//
// What can play, most notable first: a rival realm asking for your oath (it ends on your answer, so it always plays),
// your Great Quest, passing your rival in the Hall of Heroes, a bannermen milestone, a great event opening (Bilbo's
// Birthday Party, the Quidditch Final …), a rival calling you out, an ally sending their bannermen, your banishment
// lifted, and the scandal blowing over. At most MAX_SCENES play in a week; the rest stay as lines in the report. Raids and comebacks
// can happen often, so each plays at most once in a while (COOLDOWN). Whatever plays is left out of the report, so the
// same thing never shows twice.
import {ensureStream,fmt,STREAM_EVENTS} from './classic-stream.js';

export const MAX_SCENES=2;
const ORDER=['feat','switch-offer','big','rival-win','milestone','event','callout','raid','unbanned','heat-cleared'];
const COOLDOWN={raid:6,'heat-cleared':8,unbanned:8};

/** This week's candidate moments from the Next Week result, in order of how notable they are. */
export function showcaseCandidates(s,result){
 const st=ensureStream(s),r=result?.stream;
 // Feats (classic-feats.js): the tourney day, a pilgrimage stop, the feast night. They play even with bannermen off.
 const feats=(result?.feats?.scenes||[]).map(x=>({...x,key:`feat-${x.key}-${x.stop??''}`}));
 if(!r)return feats;
 const out=[...feats];
 if(r.big)out.push({type:'big',key:`big-${r.big.format}-${r.big.week}`,night:r.big,subject:bigSubject(r.big)});
 for(const m of r.moments||[])if(m.type==='rival-win')out.push({...m,key:`rival-win-${m.id}-${s.week}`});
 // Crossing two milestones in one week (a viral month) plays the bigger one.
 if(r.milestones?.length){const at=Math.max(...r.milestones);out.push({type:'milestone',key:`milestone-${at}`,at,all:r.milestones,total:r.total});}
 for(const id of r.events||[]){
  const e=STREAM_EVENTS.find(x=>x.id===id),t=st.events[id];if(!e||!t)continue;
  const edition=t.edition||1;
  out.push({type:'event',key:`event-${id}-${t.year??edition}`,id,name:e.name,place:e.place,weeks:e.weeks,edition,subject:edition>1?`${e.name} is back`:`${e.name} is on`});
 }
 for(const m of r.moments||[])if(m.type!=='rival-win')out.push({...m,key:`${m.type}-${m.id||m.platform||''}-${s.week}`});
 return out.sort((a,b)=>ORDER.indexOf(a.type)-ORDER.indexOf(b.type));
}
// The Great Quest's mail is titled like this (classic-stream-big.js), so the report can leave it out.
const bigSubject=n=>`${n.name}: ${fmt(n.viewers)} watching`;

/** Picks this week's showcase and marks it in the save, so raids and comebacks don't play week after week.
 * Returns the scenes to play and what they cover (report lines and mail subjects), for the report to leave out. */
export function pickShowcase(s,result){
 const st=ensureStream(s),seen=st.showcase=st.showcase||{last:{},keys:[]};
 const scenes=[];
 for(const c of showcaseCandidates(s,result)){
  if(scenes.length>=MAX_SCENES)break;
  if(seen.keys.includes(c.key))continue;
  // One of a kind a week: a second raid the same week stays a report line.
  if(scenes.some(x=>x.type===c.type))continue;
  const cool=COOLDOWN[c.type];if(cool&&seen.last[c.type]!=null&&s.week-seen.last[c.type]<cool)continue;
  scenes.push({...c,week:s.week});
 }
 for(const c of scenes){seen.last[c.type]=s.week;seen.keys.push(c.key);}
 seen.keys=seen.keys.slice(-40);
 return {scenes,lines:scenes.map(c=>c.line).filter(Boolean),subjects:scenes.map(c=>c.subject).filter(Boolean),
  big:scenes.some(c=>c.type==='big'),milestones:scenes.some(c=>c.type==='milestone')};
}
