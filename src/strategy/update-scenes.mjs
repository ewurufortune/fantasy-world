import {addCampaignSocial} from './campaign-social.mjs';
import {tabloidCover} from './tabloid.mjs';
import {newPlaques} from './plaques.mjs';
import {maybeOfferCollab} from './collabs.mjs';
import {weeklyMessages,addMessages} from './inbox.mjs';
import {yearReview} from './year-review.mjs';
import {presentationBeats} from './presentation-beats.mjs';
import {establishmentAllegiance} from './allegiance-scenes.mjs';
import {weeklyAccountPresentation} from './weekly-account-presentation.mjs';
import {formatFunds} from './currency.mjs';
import {atmosphereScene} from './atmosphere-scenes.mjs';
import {rivalryScenes} from './rivalry-scenes.mjs';
import {achievementPresentation} from './achievement-scenes.mjs';
import {suppressEstablishmentScene,intimidationScene} from './intimidation-scenes.mjs';
import {runtime as E} from './engine-runtime.js';
import {ticketPresale} from './ticket-presale.mjs';
const EGoalTitle=id=>E.OBJECTIVES.find(o=>o.id===id)?.title||'\0';
import {conversationBeats,isEstablishmentTraining} from './direct-scenes.mjs';
import {varySceneCards} from './scene-variety.mjs';
import {factionText,SIDE_NAMES} from './terminology.mjs';
import {plainUpdate,entityDialogue,sentenceStart,failedTactic} from './dialogue-wording.mjs';
const pick=(items,n)=>{let hash=0;for(const c of String(n??0))hash=(Math.imul(hash,31)+c.charCodeAt(0))>>>0;return items[hash%items.length];};
const person=(s,id)=>s.characters.find(c=>c.id===id);
const entity=(s,id)=>person(s,id)||s.groups.find(g=>g.id===id);
const productionReadyLine=e=>{
 const name=(e.detail||'').replace(/ is ready to release\.$/,'');
 return name&&name!==e.detail?`The recording for “${name}” is complete. It’s ready for release.`:'The recording is complete. It’s ready for release.';
};
const sentence=s=>/[.!?]$/.test(s)?s:s+'.';
export function urgentUpdate(e){return e.type==='milestone-ready'||e.type==='ending'||(e.type==='regime'&&e.success&&['detain','houseArrest'].includes(e.opponentAction?.tactic)&&/is restricted|is detained|is arrested/.test(e.detail||''))||e.type==='violence';}
// Presentation and saved feed pacing only; no payments or allegiance changes.
export function buildUpdateScenes(s,events,report){
 const manager=person(s,'playerCrew0')||null,publicist=person(s,'playerCrew1')||manager,producer=person(s,'playerCrew2')||manager;
 const cards=[];
 const add=(e,values)=>cards.push({id:e.id??`update-${cards.length}`,day:e.day??s.day,category:'Memo',location:'office',speaker:manager?.id||null,speakerName:manager?.name||'Manager',line:sentence(e.title||'Your update is ready'),details:plainUpdate(e.detail||''),reply:pick(['What changed?','Walk me through it.','What does that mean for us?'],e.id),followup:'Review your available people and choose your next move.',action:5,urgent:urgentUpdate(e),...values});
 for(const e of events){
  if(e.type==='atmosphere'){const moment=atmosphereScene(s,e);if(moment)cards.push(moment);continue;}
  if(e.type==='rivalry'){cards.push(...rivalryScenes(s,e));continue;}
  if(isEstablishmentTraining(e)||suppressEstablishmentScene(e))continue;
  if(['planned','economy'].includes(e.type)||(report&&e.type==='music'&&e.title==='Weekly music report'))continue;
  if(e.action&&typeof e.success==='boolean'){
   const c=person(s,e.action.coordinator),target=entity(s,e.action.target),name=entityDialogue(s,target),t=e.action.tactic;
   const success={fraternize:pick([`We made progress building connections with ${name}.`,`Our outreach to ${name} went well.`,`We’ve built some trust with ${name}.`],e.id),meet:`The conversation with ${name} went well.`,community:`Our community work with ${name} paid off.`,fundraise:`The fundraiser with ${name} brought in money.`,recruit:`Our approach to ${name} worked. That doesn’t automatically mean they’ve joined us.`,train:`The training session with ${name} is over.`,press:`Our press outreach to ${name} worked.`,boycott:`The boycott weakened ${name}’s financial backing for the regime.`,strike:`The strike weakened ${name}’s financial backing for the regime.`,noncooperation:`Withdrawing cooperation weakened ${name}’s backing for the regime.`,rest:'The recovery break helped our people regain confidence.'};
   if(['fraternize','meet','community','recruit'].includes(t)&&target){
    const ours=Math.max(...Object.values(target.movement||{})),theirs=Math.max(...Object.values(target.regime||{}));
    const status=target.side==='movement'?`They’re backing ${SIDE_NAMES.our} now. This helps us maintain that relationship.`:ours>theirs?`Right now, they lean more toward ${SIDE_NAMES.our}, but they haven’t joined us yet.`:`They still haven’t joined ${SIDE_NAMES.our}. We need to build more support before they’ll switch sides.`;
    success[t]=(t==='recruit'?`Our approach to ${name} went well.`:success[t])+' '+status;
   }
   const cancelled=/^Canceled:/.test(e.title);
   const failure=cancelled?'That assignment was cancelled before it could finish.':failedTactic(t,name);
   const rawDetails=plainUpdate(e.detail||'').replace(/^.*? → .*?\. /,'');
   const details=!e.success&&!cancelled?rawDetails.replace(/The action fails to win its target\. Funds and time were spent; organizers need a better match of skills, support and preparation\./,`${failure} We still spent the assignment’s time and funds. The group lost enthusiasm, and ${c?.name||'the coordinator'} became more fearful.`):rawDetails;
   const speaker=c&&c.id!=='ivan'&&c.side==='movement'&&c.status==='available'?c:manager;
   add(e,{outcome:cancelled?null:e.success?'success':'warning',speaker:speaker?.id||null,speakerName:speaker?.name||'Manager',location:['train','rest'].includes(t)?'rehearsal':'office',line:e.success?(success[t]||`Our plan involving ${name} worked.`):failure,action:e.success?pick([2,10,16],e.id):pick([3,4,12],e.id),details,followup:e.success?t==='recruit'?'Check their personal loyalty. A successful approach builds trust; joining also depends on their other loyalties and fear.':t==='train'?'A completed session can teach skills, but learning is not guaranteed. Check which skills were actually gained.':'Keep building on that result. One successful tactic does not guarantee that an entire group will join.':'Check the coordinator’s skills and the target’s support before trying again. Repeating the same plan may waste more funds.'});continue;
  }
  if(e.type==='alliance'){
   const establishment=establishmentAllegiance(s,e);if(establishment){add(e,{category:'Memo',...establishment});continue;}
   const rawWho=e.title.replace(/ changes (personal allegiance|sides).*$/,''),who=sentenceStart(entityDialogue(s,s.characters.find(c=>c.name===rawWho)||s.groups.find(g=>g.name===rawWho)||{name:rawWho})),side=e.detail?.match(/→\s*(movement|regime|neutral)/)?.[1];
   const line=side==='movement'?`${who} now backs us.`:side==='regime'?`${who} is now backing the regime.`:side==='neutral'?`${who} is staying undecided for now.`:sentence(e.title);
   add(e,{category:'Memo',line,action:side==='movement'?16:side==='regime'?12:4,followup:/personal/.test(e.title)?'That is one person’s decision. It does not change their whole group’s loyalty.':'Group loyalty and personal loyalty are separate. Check the members before choosing a coordinator.'});continue;
  }
  if(e.type==='regime'||e.opponentAction){const intimidation=intimidationScene(s,e);if(intimidation)add(e,intimidation);continue;}
  if(e.type==='leadership'){add(e,{category:'News',line:sentence(e.title),action:23,followup:'A leader can pull a group toward their own loyalties. Check both the leader and the group.'});continue;}
  if(e.type==='training'){add(e,{location:'rehearsal',line:sentence(e.title),action:16,followup:'Use that skill on tactics that need it. Matching skills improve the chance of success.'});continue;}
  if(e.type==='milestone-ready'){const days=e.due-e.day;add(e,{category:'Calendar',location:'office',line:e.booking.line,reply:'When is it?',followup:`In ${days} day${days===1?'':'s'}. It’s in your Calendar. Keep the backing and requirements in place until then.`,action:2});continue;}
  if(e.type==='objective'&&/^Missed:/.test(e.title)&&!e.title.endsWith(s.guidance?.goalId?EGoalTitle(s.guidance.goalId):'\0'))continue;
  if(e.type==='objective'){const won=/^Awarded:/.test(e.title),title=e.title.replace(/^(Awarded|Missed):\s*/, ''),wording=E.OBJECTIVES.find(o=>o.title===title)?.wording;add(e,{achievement:achievementPresentation(e,E.OBJECTIVES),category:'Advisor',location:won?'awards':'office',line:won&&wording?wording.achievementLine+(e.works?.length?` “${e.works[0].name}” helped make it happen.`:''):won?`We did it. ${e.works?.length?`“${e.works[0].name}” helped you earn “${title}” this year.`:`You earned “${title}” this year.`}`:(wording?.missedLine||`We missed “${title}” this year.`),action:won?16:12,followup:won&&E.OBJECTIVES.find(o=>o.title===title)?.once?'This honor stays with you for your career. Check which milestones it builds toward.':'You can still work toward the other milestones. This one returns next year.'});continue;}
  if(e.type==='performance'){add(e,{location:'backstage',speaker:producer?.id||null,speakerName:producer?.name||'Production assistant',line:/cancel/i.test(e.title)?'We’ve had to cancel the remaining shows.':/Tour complete/.test(e.title)?'That’s the final show. The tour is finished.':/Show complete/.test(e.title)?'The show is over. Here’s how it did.':sentence(e.title),action:/cancel/i.test(e.title)?12:16,followup:'The Live page has the attendance, ticket income, merch income and costs for each show.'});continue;}
  if(e.type==='music'){add(e,{location:'recording',speaker:producer?.id||null,speakerName:producer?.name||'Producer',line:/Production complete/.test(e.title)?productionReadyLine(e):/interrupted/i.test(e.title)?'The music assignment was interrupted. We need to check who is available.':/promotion.*launch|promotion.*ready/i.test(e.title)?'The promotion is live.':sentence(e.title),action:/interrupted/i.test(e.title)?12:2,followup:'Open Music to check the release and its current assignments.'});continue;}
  add(e,{category:['briefing','ending'].includes(e.type)?'Advisor':'Memo',line:sentence(e.title),action:e.type==='violence'?12:5});
 }
 if(report){
  add({id:`week-${report.day}`,day:report.day,title:'This week’s accounts'},{category:'Advisor',...weeklyAccountPresentation(report),action:2,followup:report.pending?'Check the remaining assignments before committing more people.':'We can plan another move. Your manager can help you work toward your goal.'});
  const fearful=s.characters.find(c=>c.side!=='movement'&&!['dead','removed','imprisoned','detained','house_arrest'].includes(c.status)&&Math.max(...Object.values(c.movement))>=60&&Math.max(...Object.values(c.movement))>Math.max(...Object.values(c.regime))&&c.fear>=c.enthusiasm);
  if(fearful)add({id:`fear-${report.day}-${fearful.id}`,day:s.day,title:'Someone needs reassurance',detail:`${fearful.name}: fear ${Math.round(fearful.fear)}, enthusiasm ${Math.round(fearful.enthusiasm)}.`},{category:'Advisor',line:`${fearful.name} leans toward us, but fear is holding them back.`,action:22,followup:'Community work with their group can reduce fear in that group. Check the person’s own fear too; group support and personal readiness are different.'});
  if(s.funds<12)add({id:`funds-${report.day}`,day:s.day,title:'Funds are running low',detail:`Available cash: ${formatFunds(s.funds)}.`},{category:'Advisor',line:'We’re short on funds. We should raise money before making expensive plans.',action:9,followup:'Ask your manager about raising money. Fundraising with an allied group is one option.'});
  const entries=report.music?.entries?.filter(r=>r.rank)||[];
  // New entries and climbs get their own celebration before the publicist explains the numbers.
  for(const r of entries.filter(r=>!r.last||r.rank<r.last))cards.push({id:`chart-moment-${report.day}-${r.id}`,day:report.day,category:'Charts',chartMoment:{id:r.id,name:r.name,kind:r.kind,rank:r.rank,last:r.last||null,chart:r.kind==='album'?'Billboard 200':'Hot 100',record:(s.musicCatalog||[]).find(x=>x.id===r.id)||null}});
  for(const r of entries)add({id:`chart-${report.day}-${r.id}`,day:report.day,title:'Chart update',detail:`${r.name}: ${r.kind==='album'?'Billboard 200':'Hot 100'} #${r.rank}${r.last?`, previously #${r.last}`:', new entry or re-entry'}.`},{location:'recording',category:'News',speaker:publicist?.id||null,speakerName:publicist?.name||'Publicist',line:`“${r.name}” is at number ${r.rank} on the ${r.kind==='album'?'Billboard 200':'Hot 100'}.`,action:r.last&&r.rank>r.last?4:16,followup:'Check the chart and your music report to see the numbers behind that position.'});
 }
 const scenes=presentationBeats(s,varySceneCards(s,conversationBeats(s,cards,events),events),events);
 if(report){
  const end=[];
  for(const p of newPlaques(s))end.push({id:`plaque-${p.recordId}-${p.level}`,day:report.day,category:'Plaque',plaque:p});
  const collab=maybeOfferCollab(s);if(collab)end.push({id:collab.id,day:report.day,category:'Collab request',collab});
  const messages=weeklyMessages(s,report);if(messages.length){addMessages(s,messages);end.push({id:`dms-${report.day}`,day:report.day,category:'Messages',dms:messages.map(m=>m.id)});}
  const places=scenes.map(c=>c.location).filter(l=>l&&l!=='office');
  const presale=ticketPresale(s,{venues:E.TOUR_VENUES,forecast:E.tourForecast});if(presale)end.push({id:presale.id,day:report.day,category:'Ticket sales',presale});
  const cover=tabloidCover(s,report,places);if(cover)end.push({id:`tabloid-${report.day}`,day:report.day,category:'Gossip',tabloid:cover});
  const review=yearReview(s,report);if(review)end.push({id:`year-${review.year}`,day:report.day,category:'Year in review',yearReview:review});
  scenes.push(...end);
 }
 return addCampaignSocial(s,scenes.map(card=>({...card,...Object.fromEntries(['line','details','followup','reply'].map(key=>[key,factionText(card[key]||'')]))})),events,report);
}
