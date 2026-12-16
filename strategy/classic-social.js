// Classic mode, phase 3: social. Clubs, parties, NPC interactions, personal relationships and dates,
// the council (staff, tasks, scheduled events, crises) and the annual award shows.
// Each section names the Essential Popstar 1 file it follows.
import {internals as I,findNPC,findPackage} from './classic.js';
import {mail} from './classic-career.js';
import {FIRST_NAMES,LAST_NAMES} from './classic-data/musicians.js';
import {EVENT_TITLES_BY_ROLE} from './classic-data/events.js';
import {NO_STAFF_CRISES,STAFF_CRISES} from './classic-data/crises.js';
import {audience,fameFloor,boostAudience,coolAudience} from './classic-market.js';
import {STAR} from './classic-data/star.js';
import {VICE_PEOPLE} from './classic-data/vice-city.js';
import {isVice} from './classic-vice.js';

const DAY=86400000,WEEK=7*DAY;
const date=s=>new Date(s.date);
const addDays=(iso,n)=>new Date(new Date(iso).getTime()+n*DAY).toISOString();
export const TIERS=['S','A','B','C','D','E','F'];
export const score=npc=>I.relationshipScore(npc);

export function ensureSocial(s){
 s.player.properties=s.player.properties||[];
 s.player.brand=s.player.brand||[];
 s.social={tweets:[],celebrityEvents:null,venue:null,partyGuests:null,friendParties:[],...(s.social||{})};
 s.council={employees:[],events:[],lastPayday:null,crises:[],history:[],generatedAnnual:{},...(s.council||{})};
 if(!s.social.celebrityEvents||s.social.celebrityEvents.year!==date(s).getUTCFullYear())s.social.celebrityEvents=celebrityEvents(s);
 return s;
}

// ---- tweets (twitterSlice.generateNPCTweet); the X app reads them ----
export function tweet(s,author,content,{handle,fans=0,verified=false}={}){
 s.social.tweets.unshift({id:`tw${s.nextId++}`,author,handle:handle||`@${author.replace(/\s+/g,'')}`,content,fans,verified,week:s.week,date:s.date,likes:Math.floor(I.rng(s)*Math.max(50,fans*.001)),retweets:Math.floor(I.rng(s)*Math.max(10,fans*.0002))});
 if(s.social.tweets.length>120)s.social.tweets.length=120;
}

// ---- NPC tiers (getNPCTier, used across the social screens) ----
export function npcTier(s,npc){
 const sorted=[...s.npcs].sort((a,b)=>b.fans-a.fans),i=sorted.findIndex(n=>n.id===npc.id),size=Math.ceil(sorted.length/TIERS.length);
 return TIERS[Math.min(Math.floor(i/size),TIERS.length-1)];
}
// ---- the grade shown for someone: Essential Popstar 2.5's scale (S, A, B, C, D) ----
// A real celebrity shows their 2.5 grade; anyone else is ranked by fans into five even bands. npcTier above keeps
// Essential Popstar 1's seven bands for the clubs, parties and property checks that depend on them.
const GRADES=STAR.tiers.slice().reverse();
export function npcGrade(s,npc){
 const named=STAR.celebrities.find(c=>c.name===npc.name)||STAR.peopleGrades.find(p=>p.name===npc.name);
 if(named)return named.grade;
 const sorted=[...s.npcs].sort((a,b)=>b.fans-a.fans),i=sorted.findIndex(n=>n.id===npc.id),size=Math.ceil(sorted.length/GRADES.length);
 return GRADES[Math.min(Math.floor(Math.max(0,i)/size),GRADES.length-1)];
}
const byTier=(s,tiers)=>{const sorted=[...s.npcs].sort((a,b)=>b.fans-a.fans),size=Math.ceil(sorted.length/TIERS.length);return sorted.filter((n,i)=>tiers.includes(TIERS[Math.min(Math.floor(i/size),6)]));};
function removeNPC(s,id){s.npcs=s.npcs.filter(n=>n.id!==id);s.contracts=s.contracts.filter(c=>c.npcId!==id);}
const relate=(s,npc,text,change)=>{npc.relationship=[...(npc.relationship||[]),{text,change}];};

// ---- clubs (app/utils/clubNamesArray.tsx, fTeirClub, cTeirClub, aTeirClub) ----
const SEASONAL_CLUBS=[{name:'Fortunato Subana Lounge',months:[0,2]},{name:'The Velvet Room',months:[3,5]},{name:'Sky Lounge 73',months:[6,8]},{name:'The Golden Suite',months:[9,11]}];
const EVENT_TYPES=['Private Showcase','VIP Album Listening Party','Exclusive Birthday Bash','Industry Mixer','After Party','Label Launch Party','Album Release Party','Award Win After Party','Music Video Premiere',"New Year's Eve Party",'Listening Session with Fans','Secret Pop-Up Show','Luxury Yacht Party','Red Carpet Gala','Artist Appreciation Night','Platinum Celebration Party','Movie Premiere Afterparty','Brand Endorsement Launch','Fashion Week Afterparty','All-Black Attire Gala','Studio Release Celebration','Collaboration Announcement Event','Producers & Songwriters Meetup','Rooftop Champagne Celebration','Record-Breaking Sales Bash','Streaming Milestone Celebration','Exclusive Dinner with Executives','Battle of the DJs','Songwriting Camp Retreat','Music Festival Kickoff Party','Meet & Greet with Superfans','Grammy Pre-Show Party','Oscars Afterparty','Soundtrack Release Event','Late-Night Studio Party','White Party Extravaganza','Backstage VIP Experience','Billion Streams Celebration','Silent Disco Networking Event','Unreleased Music Listening Party','Celebrity Poker Night','Viral Hit Celebration','Global Tour Announcement Party','Super Bowl Halftime Afterparty','A-List Mansion Pool Party','High Stakes Casino Night','Coachella VIP Afterparty','Exclusive Midnight Album Drop','Hollywood Hills Mansion Party'];
// In the Realms the year's big nights are feasts and revels thrown by its heroes, at their own halls.
const VICE_FEASTS=['Midwinter Feast','Harvest Revel','Name-day Feast','Victory Feast','Masked Revel','Hunt Supper','Tourney Eve Feast','Midsummer Revel','Bonfire Night','Feast of the First Snow','Spring Dance','Night of Ballads'];
const VICE_HALLS={westeros:['in the Great Hall of Winterfell','in the Red Keep','in the Castle Black mess hall','at the Tourney Grounds'],middleearth:['on the Party Field in Hobbiton','in the Hall of Fire in Rivendell','at The Prancing Pony','in the Citadel of Minas Tirith','at the Green Dragon in Bywater'],wizarding:['in the Great Hall at Hogwarts','at The Three Broomsticks','on the Hogwarts Quidditch pitch'],continent:['at The Chameleon in Novigrad','at the Rosemary and Thyme','at Kaer Morhen','in Hierarch Square'],narnia:['at Cair Paravel','in the Lantern Waste','aboard the Dawn Treader']};
const viceHosts=()=>VICE_PEOPLE.filter(p=>VICE_HALLS[p.crowd]);
function celebrityEvents(s){
 const year=date(s).getUTCFullYear();
 // Same two rolls a month as Popstar's, so the save's random stream stays where it was.
 if(isVice(s.star?.city||'vicecity')&&viceHosts().length){
  const hosts=viceHosts();
  return {year,list:Array.from({length:12},(_,month)=>{const host=I.pick(s,hosts),feast=I.pick(s,VICE_FEASTS),halls=VICE_HALLS[host.crowd];return {name:`${host.name}'s ${feast} ${halls[month%halls.length]}`,month};})};
 }
 const top=[...s.npcs].sort((a,b)=>b.fans-a.fans).slice(0,50);
 return {year,list:Array.from({length:12},(_,month)=>({name:`${I.pick(s,top).name}'s ${I.pick(s,EVENT_TYPES)}`,month}))};
}
export function eliteVenueName(s){
 const d=date(s),m=d.getUTCMonth(),day=d.getUTCDate();
 const ev=s.social.celebrityEvents?.list.find(e=>e.month===m);
 if(ev&&day>=7&&day<=14)return ev.name;
 return (SEASONAL_CLUBS.find(c=>m>=c.months[0]&&m<=c.months[1])||SEASONAL_CLUBS[0]).name;
}
export function clubs(s){
 return [
  {id:'neon',name:'The Neon Club',price:1000,description:'Mingle with up-and-coming artists',tiers:['E','F'],count:4},
  {id:'rosetta',name:'Club Rosetta',price:5000,description:'Network with established industry players',tiers:['C','D'],count:3},
  {id:'elite',name:eliteVenueName(s),price:100000,description:'Exclusive access to industry elites',tiers:['A','B'],count:4},
 ];
}
// Social.tsx: under 10M reach you pay the door; above it the club pays you to show up.
export function enterClub(s,clubId){
 I.active(s);const c=clubs(s).find(x=>x.id===clubId)||I.fail('Unknown club.');
 const vip=audience(s)>=10000000;
 if(!vip)I.spendMoney(s,c.price);else s.player.money+=c.price;
 const pool=I.shuffle(s,byTier(s,c.tiers));
 s.social.venue={id:c.id,name:c.name,context:'club',npcIds:(pool.length?pool:[...s.npcs].sort((a,b)=>b.fans-a.fans)).slice(0,c.count).map(n=>n.id)};
 return {paid:!vip,amount:c.price};
}
export function leaveVenue(s){s.social.venue=null;}

// ---- NPC interaction (app/npcInteraction/[id].tsx) ----
const PROPERTY_TYPES=['Designer Fashion','Custom Clothing','Jewelry','Custom Jewelry','Cars','Aircrafts','Ships','Real Estate','Art','Collectibles','Personal Staff','Philanthropy'];
export const INTERACTION_ENERGY={complement:5,insult:5,attack:5,perform:40,rob:25};
const PERFORMANCE_LINES=['{npc} cheered the loudest for your performance! That was a real showstopper!','Your performance had {npc} on their feet! They loved it.','{npc} was blown away by your stage presence. Total superstar energy!','{npc} couldn’t stop clapping. You owned that stage!',"{npc} said it was the best performance they've seen all year.",'{npc} was caught singing along the entire time. A fan for life!','{npc} recorded the whole thing and posted it with the caption: ‘ICONIC.’','You left {npc} speechless. That’s how legends are made.','After that performance, {npc} started calling you the next big thing.','By the time you finished, {npc} was already trying to buy tickets for your next show.'];
const ATTACK_LINES=["{npc} tried to defend themselves, but it was no use. They're gone now...",'The fight was brutal, but {npc} managed to escape, shaken but alive.',"{npc} didn't stand a chance. You finished them off with ease.","You went in for the kill, but {npc} barely survived. They'll remember this."];
const NEWS={complement:['Rumor has it {npc} was seen exchanging compliments with {player}. Looks like someone\'s making friends!','Spotted: {npc} and {player} having a friendly moment. Could this be the start of a new alliance?'],insult:['Things got heated between {npc} and {player} during a recent exchange. Some harsh words were thrown!','{npc} was seen having a disagreement with {player}. Fans are wondering if there\'s a feud brewing.'],attack:['Shocking news! {npc} and {player} got into a physical altercation. Sources say it didn\'t end well...','Tensions boiled over when {player} allegedly attacked {npc}. It seems things have escalated!'],perform:['{npc} was seen enjoying a performance by {player}. Could this be the start of something big?','Fans are buzzing about {npc}\'s reaction to {player}\'s performance.'],rob:['BREAKING: {npc} reportedly robbed at an exclusive {context} with {player}! Security investigating...','Sources say {npc} left the {context} with significantly lighter pockets. What really happened?']};
export function interact(s,npcId,action,context='club'){
 I.active(s);const npc=findNPC(s,npcId)||I.fail('They have left.');
 const cost=INTERACTION_ENERGY[action];if(cost==null)I.fail('Unknown interaction.');
 I.spendEnergy(s,cost,action);
 const fill=t=>t.replace(/\{npc\}/g,npc.name).replace(/\{player\}/g,s.player.name).replace(/\{context\}/g,context);
 const wanted=I.pick(s,PROPERTY_TYPES),tier=npcTier(s,npc);
 const owned=s.player.properties.find(p=>p.type===wanted&&TIERS.indexOf(p.tier)<=TIERS.indexOf(tier));
 let message='',killed=false;
 if(action==='rob'){
  const ok=I.rng(s)<(context==='party'?.7:.4),amount=Math.floor(I.rng(s)*(npc.fans/800))+10000;
  if(ok){['Was robbed successfully','Lost trust in you','Feels violated'].forEach(t=>relate(s,npc,t,'negative'));s.player.money+=amount;message=`You robbed ${npc.name} and got away with ${I.money(amount)}!`;}
  else{
   ['Caught you trying to rob them','Views you as a criminal','Will never trust you again','Spreading word about your attempted robbery'].forEach(t=>relate(s,npc,t,'negative'));
   const others=I.shuffle(s,s.npcs.filter(o=>o.id!==npc.id)).slice(0,Math.floor(Math.min(5+npc.fans/1e8*15,20)));
   for(const o of others)relate(s,npc,`${o.name} heard about your attempted robbery`,'negative');
   message=`${npc.name} stopped you trying to rob them! This won't end well for your reputation...`;
  }
 }else if(action==='complement'){
  if(owned){relate(s,npc,`Was complimented and impressed by your ${wanted}`,'positive');message=`${npc.name} couldn't stop talking about your ${owned.name}. Compliments get you far.`;}
  else{relate(s,npc,'Received an awkward compliment','negative');message=`That compliment fell flat. ${npc.name} is not impressed by your lack of taste in ${wanted}.`;}
 }else if(action==='insult'){
  relate(s,npc,owned?`Was insulted but impressed by your ${wanted}`:'Was insulted and unimpressed','negative');
  message=owned?`${npc.name} was offended, but your ${owned.name} kept them from firing back too hard.`:`${npc.name} rolled their eyes at your insult, unimpressed by your lack of a proper ${wanted}.`;
 }else if(action==='attack'){
  killed=I.rng(s)<.5;relate(s,npc,killed?'Was attacked and killed':'Survived an attack','negative');
  message=fill(I.pick(s,ATTACK_LINES));
 }else{relate(s,npc,'Enjoyed your performance','positive');message=fill(I.pick(s,PERFORMANCE_LINES));}
 const media=s.npcs.find(n=>n.role==='Media Relations Specialist');
 tweet(s,media?media.name:`${npc.name}${I.pick(s,['News','Stats','Fans','Data','Base','SZN','Central'])}`,fill(I.pick(s,NEWS[action])),{fans:(media||npc).fans});
 if(killed){removeNPC(s,npc.id);if(s.social.venue)s.social.venue.npcIds=s.social.venue.npcIds.filter(id=>id!==npc.id);if(s.social.partyGuests)s.social.partyGuests=s.social.partyGuests.filter(id=>id!==npc.id);}
 return {message,killed,score:killed?null:score(npc)};
}
export const isFriend=npc=>score(npc)>=60;

// ---- parties (app/package/partiesComponent.tsx) ----
export const MINIMUM_PARTY_BUDGET=50000,PARTY_ENERGY=30;
export function throwParty(s,budget){
 I.active(s);const b=Math.floor(Number(budget));
 if(s.energy.current<PARTY_ENERGY)I.fail(`You need ${PARTY_ENERGY} energy to throw a party.`);
 if(!(b>0))I.fail('Enter a budget.');
 if(b>s.player.money)I.fail("You can't afford that budget.");
 if(b<MINIMUM_PARTY_BUDGET){s.social.partyGuests=[];return [];}
 s.player.money-=b;s.energy.current-=PARTY_ENERGY;
 const lo=Math.floor(b/37500)*1e6,hi=Math.ceil(b/30000)*1e6;
 const eligible=s.npcs.filter(n=>n.fans>=lo&&n.fans<=hi),random=I.shuffle(s,[...s.npcs]);
 let guests=eligible.length>=4?[...eligible.slice(0,4),random[0]]:[...eligible,...random.slice(0,5-eligible.length)];
 guests=guests.filter((n,i,a)=>a.findIndex(x=>x.id===n.id)===i);
 s.social.partyGuests=guests.map(n=>n.id);
 tweet(s,'PartyWatch',`${s.player.name} threw a party last night and ${guests.map(g=>g.name).slice(0,3).join(', ')} showed up!`,{fans:500000});
 return s.social.partyGuests;
}
// Friends (score above 49) host their own parties each week.
function friendParties(s){
 const friendly=s.npcs.filter(n=>score(n)>49),count=Math.max(1,Math.floor(friendly.length/5));
 s.social.friendParties=I.shuffle(s,[...friendly]).slice(0,count).map(host=>{
  const ht=TIERS.indexOf(npcTier(s,host));
  const guests=I.shuffle(s,s.npcs.filter(n=>n.id!==host.id&&Math.abs(TIERS.indexOf(npcTier(s,n))-ht)<=1)).slice(0,4);
  return {hostId:host.id,guestIds:[host.id,...guests.map(g=>g.id)]};
 });
}

// ---- personal relationships and dates (app/package/FriendsAndDates.tsx) ----
export const DATE_OPTIONS={
 vehicles:[{name:'Luxury SUV',price:5500},{name:'Limousine',price:15000},{name:'Sports Car',price:15800},{name:'Vintage Car',price:20600}],
 meals:[{name:'Breakfast',price:5100},{name:'Lunch',price:8150},{name:'Dinner',price:8200},{name:'Home-cooked Meal',price:550},{name:'Michelin Star Restaurant',price:15500}],
 activities:[{name:'Movie',price:150},{name:'Concert',price:1200},{name:'Spa Day',price:1300},{name:'Amusement Park',price:1150},{name:'Yacht Party',price:11000},{name:'Hot Air Balloon Ride',price:1800}],
 afterDate:[{name:'Walk in the Park',price:0},{name:'Relax at Home',price:0},{name:'Romantic Hotel',price:20500},{name:'Night Club',price:10000},{name:'Private Beach Party',price:15800}],
};
export function relationshipLists(s){
 const contract=id=>s.contracts.find(c=>c.npcId===id);
 return {
  feed:s.npcs.filter(n=>(n.relationship||[]).length>4||n.isLoveInterest||contract(n.id)),
  connections:s.npcs.filter(n=>n.isLoveInterest||(score(n)>50&&!contract(n.id))),
  business:s.npcs.filter(n=>contract(n.id)),
 };
}
const POSITIVE_HEADLINES=['{npc} Spotted Having a Great Time with {player}','Insiders Report: {npc} Speaks Highly of Working with {player}',"{npc} and {player}: A Friendship That's Taking the Industry By Storm","{npc} Praises {player}'s Recent Work in Interview",'{player} and {npc} Spotted Shopping Together in Beverly Hills','{npc} Reveals "Special Bond" with {player} on Recent Podcast'];
const NEGATIVE_HEADLINES=['{npc} Avoids Questions About Recent Drama with {player}',"Sources Say {npc} Left Event Early After {player}'s Arrival",'Industry Insiders Notice Tension Between {npc} and {player}','{npc} Unfollows {player} on Social Media Following Dispute',"{npc}'s Latest Post Appears to Shade {player}, Fans Speculate"];
const CONTRACT_HEADLINES={Security:["{npc} Ensures {player}'s Safety at Recent Industry Event","{npc}'s Security Team Handles Crowd Control at {player}'s Latest Appearance"],'Legal Associate':['{npc} Represents {player} in Recent Contract Negotiation',"Attorney {npc} Secures Favorable Terms in {player}'s Recent Deal"],'Public Rep':["{npc} Coordinates Successful Press Campaign for {player}'s Latest Project","PR Strategy by {npc} Boosts {player}'s Public Image"],Default:["{npc} Working Closely with {player} on New Projects","Industry Professional {npc} Joins {player}'s Team"]};
// A stable headline per person, so the feed does not change on every render.
export function mediaCard(s,npc){
 const c=s.contracts.find(x=>x.npcId===npc.id),sc=score(npc),seed=(npc.id*7+(npc.relationship||[]).length)%97;
 const at=list=>list[seed%list.length].replace(/\{npc\}/g,npc.name).replace(/\{player\}/g,s.player.name);
 if(npc.isLoveInterest)return {type:'romance',source:'Page Six',headline:`${npc.name} and ${s.player.name} Spotted Together at Exclusive Event`};
 if(c)return {type:'business',source:'E! News',headline:at(CONTRACT_HEADLINES[c.options?.[0]?.name]||CONTRACT_HEADLINES.Default)};
 if(sc<0)return {type:'enemy',source:'The Shade Room',headline:at(NEGATIVE_HEADLINES)};
 return {type:'friend',source:'TMZ',headline:at(POSITIVE_HEADLINES)};
}
export function askOnDate(s,npcId){
 const npc=findNPC(s,npcId)||I.fail('They have left.');
 if(npc.isLoveInterest)I.fail(`You're already seeing ${npc.name}. Plan a date.`);
 npc.isLoveInterest=true;relate(s,npc,'Became a love interest','positive');
 tweet(s,'Page Six',`${npc.name} and ${s.player.name} spotted together at an exclusive event. Romance rumors are heating up!`,{fans:3000000,verified:true});
}
export function goOnDate(s,npcId,choices){
 I.active(s);const npc=findNPC(s,npcId)||I.fail('They have left.');
 if(!npc.isLoveInterest)I.fail(`Ask ${npc.name} out first.`);
 const picks=Object.keys(DATE_OPTIONS).map(k=>DATE_OPTIONS[k].find(o=>o.name===choices?.[k])||I.fail('Finish planning the date.'));
 const total=picks.reduce((t,o)=>t+o.price,0);
 if(s.player.money<total)I.fail(`This date costs ${I.money(total)}.`);
 s.player.money-=total;relate(s,npc,'Went on a wonderful date','positive');
 return total;
}
export function breakUp(s,npcId){
 const npc=findNPC(s,npcId)||I.fail('They have left.');
 if(!npc.isLoveInterest)I.fail(`You're not dating ${npc.name}.`);
 npc.isLoveInterest=false;relate(s,npc,'Broke up','negative');
}

// ---- council (store/councilSlice.tsx, components/Council) ----
export const STAFF_ROLES=['Manager','Publicist','Agent'];
const BASE_SALARY={Manager:5000,Publicist:4000,Agent:4500};
export const ANNUAL_EVENTS=[
 {name:'Billboard Music Awards',month:4,dayStart:12,dayEnd:22,type:'award',description:'A major awards show recognizing commercial performance.',fan:2.5,money:1.8},
 {name:'MTV Video Music Awards',month:8,dayStart:8,dayEnd:18,type:'award',description:'A high-profile awards show celebrating music videos.',fan:2.2,money:1.5},
 {name:'American Music Awards',month:10,dayStart:15,dayEnd:25,type:'award',description:'A major music awards show determined by fan votes.',fan:2,money:1.8},
 {name:'MET Gala',month:4,dayStart:1,dayEnd:7,type:'party',description:'The most exclusive fashion event of the year.',fan:3,money:1},
 {name:'Coachella',month:3,dayStart:10,dayEnd:25,type:'appearance',description:"The world's most famous music festival.",fan:2.5,money:2.5},
 {name:'Super Bowl Halftime Show',month:1,dayStart:1,dayEnd:15,type:'appearance',description:'The most-watched musical performance of the year.',fan:4,money:3},
 {name:'BET Awards',month:5,dayStart:20,dayEnd:30,type:'award',description:'Celebrating African American and other minorities in music, acting, sports, and entertainment.',fan:2.8,money:2},
 {name:'Soul Train Music Awards',month:10,dayStart:5,dayEnd:15,type:'award',description:'Honoring the best in R&B, soul, rap, jazz, and gospel music.',fan:2.3,money:1.7},
 {name:'iHeartRadio Music Awards',month:2,dayStart:10,dayEnd:20,type:'award',description:'Awards based on radio airplay, sales data, and social media.',fan:2.4,money:1.6},
 {name:'BRIT Awards',month:1,dayStart:20,dayEnd:28,type:'award',description:"The British Phonographic Industry's annual pop music awards.",fan:2.6,money:1.9},
];
const TASKS={
 Manager:[{name:'Fan Engagement Campaign',description:'Launch a targeted campaign to boost your fanbase',effect:{type:'fans',value:2.5},duration:4},{name:'Industry Networking',description:'Build connections with industry figures',effect:{type:'relationship',value:5},duration:3},{name:'Schedule Strategic Appearances',description:'Find and book events that will boost your career',effect:{type:'events',value:1},duration:2}],
 Publicist:[{name:'Suppress Negative Press',description:'Counter negative stories circulating about you',effect:{type:'relationship',value:3},duration:2},{name:'Leak Strategic Gossip',description:'Plant stories that undermine competitors',effect:{type:'npcFans',value:-1.5},duration:3},{name:'Media Tour Arrangement',description:'Book a series of high-profile media appearances',effect:{type:'events',value:2},duration:4}],
 Agent:[{name:'Negotiate Endorsements',description:'Secure lucrative brand deals and sponsorships',effect:{type:'fans',value:1},duration:3},{name:'Book Festival Appearances',description:'Get you slots at major music festivals',effect:{type:'events',value:1},duration:4},{name:'Contract Optimization',description:'Review and improve your existing contracts',effect:{type:'fans',value:.5},duration:2}],
};
const getEmployee=(s,id)=>s.council.employees.find(e=>e.id===id)||I.fail('That staff member has left.');
export function hireStaff(s,role){
 I.active(s);if(!STAFF_ROLES.includes(role))I.fail('Pick a role.');
 if(s.council.employees.some(e=>e.role===role))I.fail(`You already have a ${role.toLowerCase()}.`);
 const salary=BASE_SALARY[role];
 if(s.player.money<salary*4)I.fail(`You need ${I.money(salary*4)} to hire a ${role.toLowerCase()}.`);
 const e={id:`emp${s.nextId++}`,name:`${I.pick(s,FIRST_NAMES)} ${I.pick(s,LAST_NAMES)}`,role,level:1,salary,hiringDate:s.date,effectiveness:60+Math.floor(I.rng(s)*20),assignedTaskId:null,
  tasks:TASKS[role].map((t,i)=>({...t,id:`${role}-${i}`,progress:0,isActive:false}))};
 s.council.employees.push(e);s.player.money-=salary;
 const crisis=s.council.crises.find(c=>c.roleAffected===role&&!c.isResolved);
 if(crisis){s.council.crises=s.council.crises.filter(c=>c!==crisis);s.council.history.unshift({...crisis,isResolved:true,pendingDecision:null,resolutionText:`You hired a new ${role.toLowerCase()} which resolved the crisis.`});}
 return e;
}
export function fireStaff(s,id){getEmployee(s,id);s.council.employees=s.council.employees.filter(e=>e.id!==id);}
export function levelUpStaff(s,id){
 const e=getEmployee(s,id);if(e.level>=5)I.fail('Already at the top level.');
 const cost=10000*e.level;I.spendMoney(s,cost);
 e.level++;e.effectiveness+=10;e.salary=Math.floor(e.salary*1.2);return cost;
}
export function assignTask(s,employeeId,taskId){
 const e=getEmployee(s,employeeId);for(const t of e.tasks){t.isActive=false;t.progress=0;}
 const t=e.tasks.find(x=>x.id===taskId)||I.fail('Unknown task.');t.isActive=true;e.assignedTaskId=t.id;
}
function makeEvent(s,{title,description,date,type,npcIds,fanGain,moneyGain,relationshipChange,annual}){
 const ev={id:`ev${s.nextId++}`,title,description,date,eventType:type,npcIds,effects:{fanGain,moneyGain,relationshipIds:npcIds,relationshipChange},isCompleted:false,annual:!!annual};
 if(type==='award')ev.nominations=awardNominations(s,title);
 s.council.events.push(ev);return ev;
}
// progressEmployeeTasks.
function progressTasks(s){
 const now=date(s),year=now.getUTCFullYear();
 for(const e of s.council.employees){
  const t=e.tasks.find(x=>x.id===e.assignedTaskId);if(!t?.isActive)continue;
  t.progress++;if(t.progress<t.duration)continue;
  t.isActive=false;t.progress=0;e.assignedTaskId=null;
  const factor=(50+e.effectiveness+e.level*10)/100;
  if(t.effect.type==='events'){
   const n=Math.round(t.effect.value*factor);
   for(let i=0;i<n;i++){
    if(e.level>=5&&I.rng(s)<.4){
     const month=(now.getUTCMonth()+1+Math.floor(I.rng(s)*3))%12;
     const options=ANNUAL_EVENTS.filter(a=>a.month===month&&(s.council.generatedAnnual[a.name]||0)<year);
     if(options.length){
      const a=I.pick(s,options);let d=new Date(Date.UTC(year,month,a.dayStart+Math.floor(I.rng(s)*(a.dayEnd-a.dayStart+1)),12));if(d<now)d=new Date(Date.UTC(year+1,month,d.getUTCDate(),12));
      const ids=I.shuffle(s,s.npcs.filter(n=>n.role==='Artiste'&&(n.fans>1e6||n.quality>4))).slice(0,3+Math.floor(I.rng(s)*4)).map(n=>n.id);
      makeEvent(s,{title:a.name,description:a.description,date:d.toISOString(),type:a.type,npcIds:ids,fanGain:Math.floor((50000+Math.floor(I.rng(s)*100000))*a.fan),moneyGain:Math.floor((25000+Math.floor(I.rng(s)*50000))*a.money),relationshipChange:3,annual:true});
      s.council.generatedAnnual[a.name]=year;
      if(a.type==='award')mail(s,`${a.name} Committee`,`You're going to the ${a.name}`,`${e.name} got you on the guest list for the ${a.name} on ${d.toDateString()}.`);
      continue;
     }
    }
    const tpl=I.pick(s,EVENT_TITLES_BY_ROLE[e.role]||EVENT_TITLES_BY_ROLE.Manager);
    const ids=I.shuffle(s,[...s.npcs]).slice(0,2+Math.floor(I.rng(s)*3)).map(n=>n.id);
    makeEvent(s,{title:tpl.title,description:tpl.description,date:addDays(s.date,7*(1+Math.floor(I.rng(s)*3))),type:tpl.eventType==='award'?'appearance':tpl.eventType,npcIds:ids,fanGain:500+Math.floor(I.rng(s)*2000)*e.level,moneyGain:1000+Math.floor(I.rng(s)*5000)*e.level,relationshipChange:1+Math.floor(I.rng(s)*e.level)});
   }
  }else if(t.effect.type==='fans'){const gain=Math.floor(audience(s)*t.effect.value/100*factor);boostAudience(s,gain,`${e.name}'s ${t.name}`);I.note(s,`${e.name}'s ${t.name} won you ${gain.toLocaleString('en-US')} fans.`);}
  else if(t.effect.type==='relationship'){for(const n of I.shuffle(s,[...s.npcs]).slice(0,Math.round(t.effect.value*factor)))relate(s,n,`${e.name} built a connection for you`,'positive');I.note(s,`${e.name} finished ${t.name}.`);}
  else if(t.effect.type==='npcFans'){const rival=I.pick(s,s.npcs.filter(n=>n.role==='Artiste').sort((a,b)=>b.fans-a.fans).slice(0,20));const loss=Math.floor(rival.fans*Math.abs(t.effect.value)/100*factor);rival.fans-=loss;tweet(s,'TheShadeRoom',`Messy! New stories about ${rival.name} are everywhere this week. 👀`,{fans:2e7,verified:true});I.note(s,`${e.name}'s gossip cost ${rival.name} ${loss.toLocaleString('en-US')} fans.`);}
 }
}
function payroll(s,result){
 if(!s.council.lastPayday){s.council.lastPayday=s.date;return;}
 if(Math.floor((date(s)-new Date(s.council.lastPayday))/WEEK)>=4){
  s.council.lastPayday=s.date;const due=s.council.employees.reduce((t,e)=>t+e.salary,0);
  if(due){s.player.money-=due;result.payroll=due;}
 }
}
// Events you can attend: due this week or last week. Older ones lapse (removeOutdatedEvents).
export const dueEvents=s=>s.council.events.filter(e=>!e.isCompleted&&new Date(e.date)<=date(s));
export const upcomingEvents=s=>s.council.events.filter(e=>!e.isCompleted&&new Date(e.date)>date(s)).sort((a,b)=>new Date(a.date)-new Date(b.date));
function expireEvents(s){s.council.events=s.council.events.filter(e=>e.isCompleted?false:new Date(e.date).getTime()>date(s).getTime()-WEEK);}
// app/events: red carpet (outfit, jewelry, car), an interview answer, then rewards scaled by reach.
export const BRAND_TRAITS={sassy:['Party Animal','Pop Royalty','Glamorous Diva','Edgy Rockstar','Trendsetter'],forceful:['Industry Mogul','Trendsetter','Cultural Disruptor','Rebel'],humble:['Fan Favorite','Rising Star','Industry Sweetheart'],proud:['Icon','Superstar','Living Legend','Cultural Pioneer']};
export const INTERVIEW_ANSWERS=[{style:'sassy',text:'Respond with sass and confidence',impact:1.2},{style:'forceful',text:'Respond forcefully and directly',impact:1.1},{style:'humble',text:'Be humble and appreciative',impact:1.3},{style:'proud',text:'Respond proudly, highlighting your achievements',impact:1}];
export function interviewQuestion(ev){
 const t=['What are your thoughts on {topic}?','How do you feel about {event} tonight?','Can you share your perspective on {situation}?','What inspired you to {action}?'],k={topic:["the attention you're getting",'your newfound popularity','the competition'],event:['this incredible turnout','being part of this moment',"tonight's atmosphere"],situation:["the challenges you've faced",'the rumors circulating','your recent successes'],action:['make such a bold statement','take on this opportunity','achieve this level of success']};
 const n=ev.id.length+ev.title.length;let q=t[n%4];for(const [key,v] of Object.entries(k))q=q.replace(`{${key}}`,v[n%v.length]);return q;
}
export function attendEvent(s,eventId,{outfit,jewelry,car,answer}={}){
 I.active(s);const ev=s.council.events.find(e=>e.id===eventId)||I.fail('That event is over.');
 if(ev.isCompleted)I.fail('You already attended.');if(new Date(ev.date)>date(s))I.fail(`${ev.title} is on ${new Date(ev.date).toDateString()}.`);
 const tierValue=id=>{const p=s.player.properties.find(x=>x.id===id);return p?6-TIERS.indexOf(p.tier):0;};
 const a=INTERVIEW_ANSWERS.find(x=>x.style===answer)||INTERVIEW_ANSWERS[3];
 const trait=I.pick(s,BRAND_TRAITS[a.style]);
 if(s.player.brand.length>=3)s.player.brand.splice(Math.floor(I.rng(s)*s.player.brand.length),1);
 s.player.brand.push(trait);
 const impression=Math.min(5,Math.max(1,Math.ceil((tierValue(outfit)+tierValue(jewelry)+tierValue(car))/18*5*a.impact)));
 const mult=.5+impression/5*1.5,reach=audience(s),cut=8e6;
 let fans,money;
 if(reach<=cut){fans=Math.round(reach*.05*mult);money=Math.round(reach*.02*mult);}
 else{const log=Math.log10(1+(reach-cut)/cut)*.8;fans=Math.round(cut*.05*mult+(reach-cut)*.05*mult*log);money=Math.round(cut*.02*mult+(reach-cut)*.02*mult*log);}
 boostAudience(s,fans,ev.name||'An event');s.player.money+=money;ev.isCompleted=true;
 for(const id of ev.npcIds){const n=findNPC(s,id);if(n)relate(s,n,`Spent time with you at ${ev.title}`,'positive');}
 let show=null;if(ev.eventType==='award')show=runAwardShow(s,ev);
 tweet(s,'Red Carpet Report',`${s.player.name} turned heads at ${ev.title}! ${impression>=4?'Best dressed of the night.':impression===3?'A solid look.':'Fashion critics were not kind.'}`,{fans:4000000,verified:true});
 return {impression,fans,money,trait,show};
}

// crises (checkForCrisis, progressCrises, CrisisModal)
function decisionOptions(s,role,severity,staffId){
 const fans=audience(s),sv=Math.min(5,Math.max(1,severity||1));
 const small=Math.max(10000,Math.round(fans*.01*sv/5)),large=Math.max(25000,Math.round(fans*.025*sv/5));
 const fanSmall=Math.min(2.5,Math.max(.5,1+sv*.3)),fanLarge=Math.min(6,Math.max(2,3+sv*.6)),rel=Math.max(1,Math.floor(sv/2));
 const riskyFans=I.rng(s)<.25,riskyMoney=!riskyFans&&I.rng(s)<.6;
 const opts=[
  {id:'money',text:`Pay for damage control (${I.money(large)} + 3% of your fanbase)`,type:'loseMoney',value:large,fanScaling:.03},
  {id:'fans',text:`Issue a public statement (70% chance to lose ${fanSmall.toFixed(1)}% fans)`,type:'loseFans',value:I.rng(s)<.7?fanSmall:0},
  {id:'risky',text:`Take a calculated risk (25% chance to lose ${fanLarge.toFixed(1)}% fans, 60% chance to pay ${I.money(small)} + 0.5% of fanbase)`,type:riskyFans?'loseFans':'loseMoney',value:riskyFans?fanLarge:riskyMoney?small:0,fanScaling:riskyFans?0:riskyMoney?.005:0},
  {id:'relationships',text:`Deflect blame to industry partners (damage ${rel} relationship${rel>1?'s':''})`,type:'loseRelationships',value:rel},
 ];
 if(staffId)opts.unshift({id:'fire',text:`Let your ${role.toLowerCase()} take the fall (staff will be fired)`,type:'fireStaff',value:0,staffId});
 return opts;
}
export function decisionEnergy(opt,severity){const b=severity+2;return opt.type==='fireStaff'?Math.round(b*1.5):opt.type==='loseFans'?Math.max(1,b-1):opt.type==='loseRelationships'?b+22:b;}
function checkCrises(s){
 const d=date(s),key=`${d.getUTCFullYear()}-${d.getUTCMonth()}`;
 if(d.getUTCDate()>7||s.council.lastCrisis===key)return;
 s.council.lastCrisis=key;
 for(const role of STAFF_ROLES){
  if(I.rng(s)>=.35||s.council.crises.some(c=>c.roleAffected===role))continue;
  const staff=s.council.employees.find(e=>e.role===role),tpl=I.pick(s,(staff?STAFF_CRISES:NO_STAFF_CRISES)[role]);
  const severity=staff?Math.min(5,Math.max(1,staff.level)):3;
  s.council.crises.push({id:`cr${s.nextId++}`,roleAffected:role,title:tpl.title,description:tpl.description,resolutionText:tpl.resolutionText,prompts:tpl.decisionPrompts,startDate:s.date,duration:Math.floor(2+severity/5*4),weeksElapsed:0,severity,isResolved:false,pendingDecision:{prompt:tpl.decisionPrompts[0],options:decisionOptions(s,role,severity,staff?.id)}});
  mail(s,'Council','Crisis: '+tpl.title,tpl.description);
 }
}
function progressCrises(s){
 s.council.crises=s.council.crises.filter(c=>{
  if(c.pendingDecision)return true;
  c.weeksElapsed++;
  if(c.weeksElapsed>=c.duration){c.isResolved=true;s.council.history.unshift(c);return false;}
  if(I.rng(s)<.3){const staff=s.council.employees.find(e=>e.role===c.roleAffected);c.pendingDecision={prompt:c.prompts[Math.min(c.weeksElapsed%c.prompts.length,c.prompts.length-1)],options:decisionOptions(s,c.roleAffected,c.severity,staff?.id)};}
  return true;
 });
}
export function resolveCrisis(s,crisisId,optionId,npcIds=[]){
 I.active(s);const c=s.council.crises.find(x=>x.id===crisisId)||I.fail('That crisis is over.');
 const o=c.pendingDecision?.options.find(x=>x.id===optionId)||I.fail('Pick a response.');
 I.spendEnergy(s,decisionEnergy(o,c.severity),'respond');
 let result='';
 if(o.type==='loseMoney'){const v=o.value+Math.round(audience(s)*(o.fanScaling||0));s.player.money-=v;result=v?`You paid ${I.money(v)}.`:'It cost you nothing this time.';}
 else if(o.type==='loseFans'){const v=Math.round(audience(s)*o.value/100);coolAudience(s,v,'A crisis went badly');result=v?`You lost ${v.toLocaleString('en-US')} fans.`:'Fans let it slide.';}
 else if(o.type==='fireStaff'){s.council.employees=s.council.employees.filter(e=>e.id!==o.staffId);result=`Your ${c.roleAffected.toLowerCase()} was fired.`;}
 else{const picks=npcIds.map(id=>findNPC(s,id)).filter(Boolean).slice(0,o.value);const targets=picks.length?picks:I.shuffle(s,s.npcs.filter(n=>score(n)>0)).slice(0,o.value);for(const n of targets)relate(s,n,'You blamed them for your crisis','negative');result=`You damaged ${targets.length} relationship${targets.length===1?'':'s'}.`;}
 c.pendingDecision=null;return result;
}

// ---- annual award shows (nominationsSlice + AnnualAwardShow.tsx) ----
const GENRE_CATEGORIES={'Billboard Music Awards':[['Top Pop Artist','Pop'],['Top Rap Artist','Rap'],['Top R&B Artist','R&B'],['Top Country Artist','Country']],'MTV Video Music Awards':[['Best Pop Video','Pop'],['Best Rap Video','Rap'],['Best R&B Video','R&B']],'American Music Awards':[['Favorite Pop Artist','Pop'],['Favorite Rap Artist','Rap'],['Favorite Country Artist','Country'],['Favorite R&B Artist','R&B']],'BET Awards':[['Best Male Rap Artist','Rap'],['Best Female Rap Artist','Rap'],['Best Male R&B/Pop Artist','R&B'],['Best Female R&B/Pop Artist','R&B'],['Best New Artist','Rap'],['Album of the Year','R&B']],'Soul Train Music Awards':[['Best R&B/Soul Male Artist','R&B'],['Best R&B/Soul Female Artist','R&B'],['Best Rap Song of the Year','Rap'],['Song of the Year','R&B']],'iHeartRadio Music Awards':[['Best Pop Artist','Pop'],['Best Rap Artist','Rap'],['Best R&B Artist','R&B'],['Best Country Artist','Country']],'BRIT Awards':[['British Artist of the Year','Pop'],['British Single','Pop'],['British Album of the Year','Pop'],['Rising Star Award','Pop'],['International Artist of the Year','Pop']]};
const eligibleYear=(p,year)=>(p.releaseDate&&new Date(p.releaseDate).getUTCFullYear()===year)||(p.weeksOut>=0&&p.weeksOut<=52);
const newArtist=s=>s.packages.released.length>0&&Math.max(0,...s.packages.released.map(p=>p.weeksOut||0))<=52&&fameFloor(s)<=4000000;
const artistNominee=(s,n)=>n==='player'?{name:s.player.name,artist:s.player.name,isPlayer:true}:{name:n.name,artist:n.name,npcId:n.id,isPlayer:false};
const pkgNominee=(s,p)=>({name:p.name,artist:p.isPlayerPackage?s.player.name:p.collaborators[0]?.name,isPlayer:!!p.isPlayerPackage,npcIds:p.isPlayerPackage?[]:p.collaborators.map(c=>c.id),type:p.type});
export function awardNominations(s,show){
 const year=date(s).getUTCFullYear(),artists=s.npcs.filter(n=>n.role==='Artiste'),pr=s.player.pronoun,genre=s.genre.last,mine=s.packages.released;
 const out=[];
 for(const [name,g] of GENRE_CATEGORIES[show]||[]){
  const male=/male/i.test(name)&&!/female/i.test(name),female=/female/i.test(name);
  let pool=artists.filter(n=>n.genre===g&&(!male||n.pronoun==='he')&&(!female||n.pronoun==='she')).slice(0,4);
  const nominees=pool.map(n=>artistNominee(s,n));
  let player=g===genre&&(!male||pr==='he')&&(!female||pr==='she')&&(/video/i.test(name)?mine.some(p=>p.type==='Video Shoots'):mine.length>0);
  if(name==='Best New Artist')player=player&&newArtist(s);
  if(player)nominees.push(artistNominee(s,'player'));
  if(nominees.length)out.push({category:name,nominees:nominees.slice(0,5),playerNominated:player});
 }
 const all=[...mine,...s.npcPackages.released].filter(p=>eligibleYear(p,year)),bySales=l=>[...l].sort((a,b)=>(b.totalSales||0)-(a.totalSales||0));
 for(const name of ['Song of the Year','Album of the Year','Best New Artist','Best Collaboration','Best Music Video']){
  let nominees;
  if(name==='Best New Artist'){nominees=artists.filter(n=>n.fans<=4000000).slice(0,4).map(n=>artistNominee(s,n));if(newArtist(s))nominees.push(artistNominee(s,'player'));}
  else{const type={'Song of the Year':['Studio Recording'],'Album of the Year':['Album'],'Best Music Video':['Video Shoots'],'Best Collaboration':['Studio Recording','Album']}[name];
   const seen=new Set();nominees=bySales(all.filter(p=>type.includes(p.type)&&(name!=='Best Collaboration'||p.collaborators.length>0))).filter(p=>{const k=p.isPlayerPackage?'player':p.collaborators[0]?.id;if(seen.has(k))return false;seen.add(k);return true;}).slice(0,5).map(p=>pkgNominee(s,p));}
  if(nominees.length)out.push({category:name,nominees,playerNominated:nominees.some(n=>n.isPlayer)});
 }
 const mineNoms=out.filter(c=>c.playerNominated);
 if(mineNoms.length){s.player.nominations=(s.player.nominations||0)+mineNoms.length;mail(s,`${show} Committee`,`${show} nominations`,`You are nominated for ${mineNoms.map(c=>c.category).join(', ')}.`);}
 return out;
}
function runAwardShow(s,ev){
 const year=date(s).getUTCFullYear(),label=ev.title.includes('MTV')?'MTV VMAs':ev.title;
 const categories=(ev.nominations||[]).map(c=>({...c,winner:I.pick(s,c.nominees)}));
 const won=[];
 for(const c of categories){
  if(c.winner.isPlayer){const a=`${c.category} - ${label} ${year}`;s.player.awards.push(a);won.push(a);}
  else for(const id of c.winner.npcIds||[c.winner.npcId]){const n=findNPC(s,id);if(n)n.awards=(n.awards||0)+1;}
 }
 ev.results=categories;
 if(won.length)I.note(s,`You won ${won.length} award${won.length>1?'s':''} at the ${ev.title}!`);
 return {categories,won};
}

// ---- weekly hook ----
// The Social tab is gone from the game (docs/removed-social-tab.md), so nobody can hire staff, attend
// their events or answer a crisis. The council stays switched off: no salaries, tasks, crises or crisis
// fan losses. Saved staff and crises are kept untouched, and turning this back on resumes them.
export const SCENE={council:false};
export function socialWeek(s,result){
 ensureSocial(s);
 friendParties(s);
 s.social.venue=null;s.social.partyGuests=null;
 expireEvents(s);
 if(!SCENE.council)return;
 payroll(s,result);
 progressTasks(s);
 checkCrises(s);
 progressCrises(s);
 // packageManager: each crisis still waiting on your decision costs 3% of your fans.
 const pending=s.council.crises.filter(c=>c.pendingDecision).length;
 if(pending){const lost=Math.floor(audience(s)*pending*.03);coolAudience(s,lost,'Crises left waiting');if(result)result.crisisFans=lost;}
}
