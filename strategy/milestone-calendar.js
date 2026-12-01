export function milestoneBooking(o){
 const title=o.title;
 if(o.wording)return {kind:o.wording.kind,status:({performance:'Performance booked',cover:'Cover booked',commission:'Commission lined up',award:'Requirements met',honor:'On the calendar'})[o.wording.kind],line:o.wording.readyLine};
 if(/Awards —|Prize —|Hall of Fame —|The Ivors —|Honoree|National Medal|National Order|MusiCares Person of the Year —/.test(title))return {kind:'award',status:'Requirements met',line:`You’ve met the requirements for “${title}”. The award is still ahead of us.`};
 if(/Cover$/.test(title))return {kind:'cover',status:'Cover booked',line:`Your “${title}” cover is booked. We have a date to look forward to.`};
 if(/Invitation|Membership|Appointment|Selection|Freshman Class/.test(title))return {kind:'invitation',status:'On the calendar',line:`You’ve qualified for “${title}”. It’s now on your calendar.`};
 if(/Commission/.test(title))return {kind:'commission',status:'Commission lined up',line:`We’ve lined up “${title}”. The commission is on your calendar.`};
 if(/Headline|Performance|Concert|Halftime|Telecast|Musical Guest|Residency|Live Lounge|Tiny Desk|COLORS|Unplugged|Television Episode|Opry Debut|Tribute|Legend Slot|Ceremony|Kick Off Show|Pregame Anthem|National Anthem/.test(title))return {kind:'performance',status:'Performance booked',line:`You’ve been booked to perform: “${title}”. Let’s get ready for it.`};
 return {kind:'honor',status:'On the calendar',line:`You’ve met the requirements for “${title}”. We’ve put the occasion on your calendar.`};
}
export function upcomingMilestones(s,objectives,requirements){
 const year=Math.floor(Math.max(0,s.day-1)/365)+1;
 return objectives.flatMap(o=>{
  const due=(year-1)*365+o.deadline;
  if(due<=s.day||s.annualResults?.some(r=>r.id===o.id&&(r.year===year||(o.once&&r.awarded))))return [];
  const checks=requirements(s,o),ready=checks.every(c=>c.met),notice=s.milestoneNotices?.[`${year}:${o.id}`];
  if(!ready&&!notice)return [];
  return [{id:o.id,title:o.title,calendarLabel:o.wording?.calendarLabel||o.title,year,due,daysLeft:due-s.day,ready,checks,...milestoneBooking(o)}];
 }).sort((a,b)=>a.due-b.due||a.title.localeCompare(b.title));
}
export function announceMilestones(s,objectives,requirements,log){
 s.milestoneNotices??={};
 for(const item of upcomingMilestones(s,objectives,requirements)){
  const key=`${item.year}:${item.id}`,prior=s.milestoneNotices[key];
  if(!prior&&item.ready){
   s.milestoneNotices[key]={day:s.day};
   log(s,'milestone-ready',item.title,`${item.line} ${item.daysLeft} days to go. Keep the requirements met until then.`,{milestoneId:item.id,due:item.due,booking:item});
  }
 }
}
