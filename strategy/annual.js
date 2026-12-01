import {syncPublicProfile} from './public-profile.js';
import {updateRivalry} from './rivalry.js';
import {announceMilestones} from './milestone-calendar.js';
export {upcomingMilestones,milestoneBooking} from './milestone-calendar.js';
import {recognitionMilestones} from './recognition.js';
export {milestoneTiers,careerWinCount,careerRequirements} from './recognition.js';
export const annualMilestones=recognitionMilestones;
export const campaignYear=day=>Math.floor(Math.max(0,day-1)/365)+1;
export const yearDay=day=>day===0?0:(day-1)%365+1;
export function resolveAnnual(s,objectives,requirements,log){
 s.annualResults??=[];syncPublicProfile(s,objectives);const year=campaignYear(s.day);
 if(s.milestoneYear!==year){s.milestoneYear=year;s.objectives={};log(s,'briefing',`Year ${year} begins`,'Annual milestones reopen. Your groups, resources, relationships and ongoing assignments carry forward.');}
 announceMilestones(s,objectives,requirements,log);
 for(const o of objectives){const due=(year-1)*365+o.deadline;if(s.day!==due||s.annualResults.some(r=>r.id===o.id&&(r.year===year||(o.once&&r.awarded))))continue;
  const checks=requirements(s,o),awarded=checks.every(c=>c.met);
  const works=awarded?checks.filter(c=>c.project).flatMap(c=>c.works):[];
  s.annualResults.push({id:o.id,title:o.title,year,day:s.day,awarded,checks,works});if(awarded)s.objectives[o.id]=s.day;
  const profileGain=syncPublicProfile(s,objectives);
  log(s,'objective',`${awarded?'Awarded':'Missed'}: ${o.title}`,`Year ${year}. ${awarded?'All requirements met on the deadline.':'Requirements not met: '+checks.filter(c=>!c.met).map(c=>c.label).join('; ')}. ${o.once&&awarded?'This career honor is permanently earned.':'This milestone returns next year.'}`,{works,profileGain,profile:s.characters.find(c=>c.id==='ivan')?.profile});
 }
 updateRivalry(s,objectives,requirements,log);
}
