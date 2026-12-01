import {milestoneProjects} from './milestone-projects.js';
import {milestoneWording} from './milestone-wording.js';
import {recognitionNames} from './recognition-names.js';
import {milestoneConnections} from './milestone-connections.js';
export const milestoneTiers=[
 {id:'breakthrough',name:'Breakthrough',description:'First selections and invitations.'},
 {id:'established',name:'Established',description:'Bigger stages, covers and performances.'},
 {id:'acclaimed',name:'Acclaimed',description:'Major awards and headline invitations.'},
 {id:'icon',name:'Icon',description:'The biggest honors and global stages.'},
 {id:'legacy',name:'Legacy',description:'A body of work built over several years.'},
];
const legacy=/Video Vanguard|Hall of Fame|Lifetime|Gershwin|Kennedy Center Honoree|Polar Music|National Medal|National Order|Academy Fellowship|Icon Award|Global Icon|Ultimate Icon|Outstanding Achievement|Outstanding Song Collection|Trustees Award|Person of the Year$|Career Retrospective|Legend Slot|Walk of Fame|Wax Figure/;
function lane(title){
 if(/Fashion|Vogue|Met Gala|GQ Cover|Vanity Fair|Victoria's Secret/.test(title))return 'Fashion';
 if(/Humanitarian|Peace|UNESCO|UNICEF|Ambassador|National Medal|National Order|City|State Artist|White House|Inauguration/.test(title))return 'Cultural impact';
 if(/Cover|Selection|Freshman|DSCVR/.test(title))return 'Media';
 if(/Set$|Concert|Performance$|Ceremony|Telecast|Residency|Halftime|Anthem|Guest|Live Lounge|COLORS|Episode|Unplugged|Debut|Membership|Tribute|Commission|Parade/.test(title))return 'Stages';
 return 'Awards';
}
function requirements(id,title,category,tier){
 const groups=milestoneConnections[id];
 if(!groups)throw Error('Missing reviewed milestone connections: '+id);
 let audience=category==='Fashion'?'trendFollowers':category==='Media'?'trendFollowers':category==='Stages'?'coreFans':'enthusiasts';
 if(/Alternative|Mercury|Polaris|Primavera|Pitchfork|Newport/.test(title))audience='liveAudience';
 const level=milestoneTiers.findIndex(x=>x.id===tier),trust=[40,50,60,72,78][level];
 return {groups:[...new Set(groups)].slice(0,level===0?1:2),audiences:{[audience]:trust,...(level>=2?{public:trust-5}:{})}};
}
export const recognitionMilestones=recognitionNames.map((row,index)=>{
 const tier=legacy.test(row.title)?'legacy':row.source==='Top Prestige'?(row.sourceTier==='S+'?'icon':'acclaimed'):({C:'breakthrough',B:'breakthrough',A:'established',S:'acclaimed','S+':'icon'}[row.sourceTier]);
 const category=lane(row.title),once=tier==='legacy'||/Best New Artist|Freshman|30 Under 30|Membership|Artist on the Rise|DSCVR|Up Next|RADAR|Debut/.test(row.title);
 return {...row,wording:milestoneWording[row.id],tier,category,once,deadline:tier==='legacy'?365:60+(index*17%290),...requirements(row.id,row.title,category,tier),recruits:0,public:0,requires:[],hold:0,careerWins:[],minYears:tier==='legacy'?5:0,
 description:'Meet the requirements by the listed date. Your career wins carry forward.'};
});
const byTitle=title=>{const o=recognitionMilestones.find(o=>o.title===title);if(!o)throw Error('Unknown recognition: '+title);return o;};
function link(title,prerequisite,count=1){byTitle(title).careerWins.push({ids:[byTitle(prerequisite).id],count});}
link('Saturday Night Live Host and Musical Guest','Saturday Night Live Musical Guest',2);
link('Apple Music Super Bowl Halftime Show','Guest in the Super Bowl Halftime Show');
link('Guest in the Super Bowl Halftime Show','Perform a Super Bowl Pregame Anthem');
link('Glastonbury Pyramid Stage Headline Set','Reading and Leeds Headline Set');
link('Coachella Headline Set','Bonnaroo Headline Set');
link('Sphere Residency','Las Vegas Residency',2);
link('Wembley Stadium Headline Concert','Madison Square Garden Headline Concert',2);
link('Madison Square Garden Headline Concert','The O2 Arena Headline Concert');
link('Vogue Cover','British Vogue Cover');
link('Met Gala Invitation','Vogue World Performance');
link('CFDA Fashion Awards — Fashion Icon Award','Vogue Cover',2);
link('The Fashion Awards — Outstanding Achievement Award','The Fashion Awards — Cultural Innovator Award',2);
link('TIME Cover','TIME100 Selection');
link('Grand Ole Opry Membership','Grand Ole Opry Debut');
link('United Nations Messenger of Peace Appointment','UNICEF Goodwill Ambassador Appointment',2);
link('UNESCO Goodwill Ambassador Appointment','UNESCO Artist for Peace Appointment');
link('Grammy Awards — Lifetime Achievement Award','Grammy Awards — Album of the Year',3);
link('Rock & Roll Hall of Fame — Performer Induction','Grammy Awards — Best Rock Album',2);
link('Rock & Roll Hall of Fame — Performer Induction','Glastonbury Pyramid Stage Headline Set',2);
link('Songwriters Hall of Fame — Induction','Grammy Awards — Song of the Year',2);
link('Songwriters Hall of Fame — Johnny Mercer Award','Songwriters Hall of Fame — Induction');
link('The Ivors — Academy Fellowship','The Ivors — Songwriter of the Year',3);
link('The Ivors — Outstanding Song Collection','The Ivors — Best Song Musically and Lyrically',2);
link('Latin Grammy Awards — Lifetime Achievement Award','Latin Grammy Awards — Album of the Year',3);
link('BRIT Awards — Global Icon','BRIT Awards — Artist of the Year',3);
link('MTV Video Music Awards — Video Vanguard Award','MTV Video Music Awards — Video of the Year',3);
link('CMA Awards — Willie Nelson Lifetime Achievement Award','CMA Awards — Entertainer of the Year',3);
link('Glastonbury Legend Slot','Glastonbury Pyramid Stage Headline Set',2);
// Other legacy honors offer a broad route through previous major wins, not a single railroad.
const major=recognitionMilestones.filter(o=>['acclaimed','icon'].includes(o.tier)&&o.category==='Awards').map(o=>o.id);
for(const o of recognitionMilestones){
 if(o.tier==='legacy'&&!o.careerWins.length)o.careerWins.push({ids:major,count:5,label:'Major award wins (Acclaimed or Icon tiers)'});
 if(o.tier==='legacy')o.winningYears=3;
}
// Project gates cover recording awards and live opportunities; specific flagship gates follow.
for(const o of recognitionMilestones)o.projects=milestoneProjects(o);
const album={type:'record',kind:'album',thisYear:true,rating:8,count:1};
const track={type:'record',kind:'track',thisYear:true,rating:8,count:1};
for(const title of ['Grammy Awards — Album of the Year','Latin Grammy Awards — Album of the Year','BRIT Awards — Album of the Year','Mercury Prize — Album of the Year','Grammy Awards — Best Rock Album','The Ivors — Best Album'])byTitle(title).projects=[{...album}];
for(const title of ['Grammy Awards — Song of the Year','Grammy Awards — Record of the Year','Latin Grammy Awards — Song of the Year','The Ivors — Best Song Musically and Lyrically'])byTitle(title).projects=[{...track}];
byTitle('NPR Tiny Desk Concert').projects=[{type:'record',kind:'track',count:2},{type:'show',rating:7,count:1}];
for(const title of ['Coachella Headline Set','Glastonbury Pyramid Stage Headline Set'])byTitle(title).projects=[{type:'record',kind:'track',count:5},{type:'tour',stops:3,rating:7.5,occupancy:.7}];
byTitle('Apple Music Super Bowl Halftime Show').projects=[{type:'record',kind:'track',count:3,streams:1000000},{type:'show',count:3,capacity:10000,occupancy:.8,rating:8}];
for(const title of ['Rock & Roll Hall of Fame — Performer Induction','Grammy Awards — Lifetime Achievement Award','Songwriters Hall of Fame — Induction'])byTitle(title).projects=[{type:'record',kind:'album',count:3,rating:8}];
export function careerWinCount(s,ids){return new Set((s.annualResults||[]).filter(r=>r.awarded&&ids.includes(r.id)).map(r=>`${r.id}:${r.year}`)).size;}
export function careerRequirements(s,o,objectives=recognitionMilestones){
 const year=Math.floor(Math.max(0,s.day-1)/365)+1,checks=[];
 for(const r of o.careerWins||[]){const current=careerWinCount(s,r.ids);checks.push({label:`${r.label||objectives.find(x=>x.id===r.ids[0])?.title||'Career wins'}: ${current} / ${r.count} wins`,met:current>=r.count,milestoneIds:r.ids,current,required:r.count});}
 if(o.minYears)checks.push({label:`Career year ${year} / ${o.minYears}`,met:year>=o.minYears});
 if(o.winningYears){const years=new Set((s.annualResults||[]).filter(r=>r.awarded&&objectives.some(o=>o.id===r.id)).map(r=>r.year)).size;checks.push({label:`Years with a milestone win: ${years} / ${o.winningYears}`,met:years>=o.winningYears});}
 return checks;
}
