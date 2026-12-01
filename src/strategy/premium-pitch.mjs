import {formatFunds} from './currency.mjs';
// Non-intrusive Premium invitation for free players. It never stops for good; it simply waits between asks.
export const PITCH_FIRST_DAY=21,PITCH_INTERVAL_DAYS=70;
const BENEFITS={income:14,crew:25,success:10};
const failed=e=>e.action&&e.success===false&&!/^Canceled:/.test(e.title||'');
const won=e=>e.action&&e.success===true;
// `when` limits a variant to a fitting moment; the rotation skips variants whose moment has not come.
const VARIANTS=[
 {id:'sponsors',speaker:'manager',
  line:()=>`I had lunch today with the people who bankroll the bigger acts. They told me straight that they don’t back anyone who still looks like they’re running on a shoestring. If we go Premium, our connections start paying us an extra ${formatFunds(BENEFITS.income)} every week, and we get ${BENEFITS.crew} more people on the crew. I think we’re ready for that.`,
  accept:'You’re right. Let’s take it to the next level.',decline:'Not yet. I want to prove we can do it like this first.',
  declined:'Fine, I respect that. But I’m going to ask you again when you’re bigger.'},
 {id:'close-loss',speaker:'manager',when:c=>c.failed,
  line:()=>`That one hurt, and I’m not going to pretend it didn’t. We were close, but close doesn’t get anybody’s name on a poster. With Premium, every move we make gets ${BENEFITS.success} more points of a chance to land. I hate losing by that little.`,
  accept:'Then let’s stop losing by inches.',decline:'We’ll get it next time without any help.',
  declined:'I hope you’re right. I really do.'},
 {id:'big-win',speaker:'manager',when:c=>c.won,
  line:()=>'Did you hear them? People are starting to say your name like they already know you. This is exactly when the big acts start spending money on themselves, because the attention won’t wait for us to catch up.',
  accept:'Then let’s spend it. Take me to the next level.',decline:'Let’s enjoy this first. Ask me another time.',
  declined:'Deal. Today we celebrate.'},
 {id:'recruiting',speaker:'manager',
  line:()=>`Every time we try to bring someone new in, it drags on for days because I’m doing half the legwork myself. With Premium, recruiting takes a quarter less time, and we’d finally have a crew big enough to cover me.`,
  accept:'Okay. Let’s build the team properly.',decline:'We’re managing. Let’s keep it how it is.',
  declined:'Managing, sure. My feet would disagree, but okay.'},
 {id:'label',speaker:'publicist',
  line:c=>`I’ll be honest with you, because ${c.managerName} won’t be. The label people only take meetings with acts that already look like they’re running a real operation. Right now you look like you’re borrowing the van. Premium won’t make you talented, but it will stop you looking small.`,
  accept:'Then I don’t want to look small. Let’s do it.',decline:'If they can’t see it now, that’s their loss.',
  declined:'Bold. I hope they agree with you.',celebration:'Good. Now they’ll have to take you seriously.'},
 {id:'front-door',speaker:'manager',
  line:()=>'Can I be honest? I can keep sneaking us in through side doors, and I’m good at it. But sooner or later somebody has to pay for the front door, and I’d rather it was us than a promoter who thinks he owns you.',
  accept:'You’ve been carrying this. Let’s go Premium.',decline:'Keep using the side doors for now.',
  declined:'Side doors it is. I know every one of them anyway.'},
 {id:'gentle-repeat',speaker:'manager',when:c=>c.declinedBefore,
  line:()=>'I’m not going to keep pushing this, I promise. I just want you to know the offer is still on the table, because what we’ve built has gotten bigger since the last time I asked.',
  accept:'Alright. I’m ready now.',decline:'Still no, but thanks for asking.',
  declined:'Understood. I’ll leave it alone for a while.'},
];
export const PITCH_VARIANT_IDS=VARIANTS.map(v=>v.id);
const CELEBRATION='Now that’s what I’m talking about! Give me an hour and I’ll have half this city calling us back.';
export function premiumPitchDue(s,{premium,available}){
 if(premium||!available||s.status!=='active'||s.day<PITCH_FIRST_DAY)return false;
 const last=s.premiumPitch?.lastDay;
 return !Number.isFinite(last)||s.day-last>=PITCH_INTERVAL_DAYS;
}
// Call once per turn after the week's update cards are built. Records the ask so it waits ten weeks.
export function premiumPitchCard(s,events,options){
 if(!options.weekEnded||!premiumPitchDue(s,options))return null;
 const person=id=>s.characters.find(c=>c.id===id&&c.status!=='dead');
 const manager=person('playerCrew0'),publicist=person('playerCrew1')||manager;
 const state=s.premiumPitch||{count:0};
 const context={failed:events.some(failed),won:events.some(won),declinedBefore:!!state.declined,managerName:manager?.name||'my manager'};
 const ordered=VARIANTS.map((_,i)=>VARIANTS[(state.count+i)%VARIANTS.length]);
 // Rotate in order so every variant gets its turn; a moment-specific one waits until its moment arrives.
 const variant=ordered.find(v=>!v.when||v.when(context));
 const speaker=variant.speaker==='publicist'?publicist:manager;
 s.premiumPitch={...state,lastDay:s.day,count:state.count+1,lastVariant:variant.id};
 return {id:`premium-pitch-${s.day}`,day:s.day,category:'Premium',location:'office',sceneKey:'premium-pitch',
  speaker:speaker?.id||null,speakerName:speaker?.name||'Manager',line:variant.line(context),action:5,
  encounter:true,reactions:[variant.accept,variant.decline],reactionReplies:['',variant.declined],
  nextLabel:'Continue',reply:'',details:'',followup:'',
  premiumPitch:{variant:variant.id,celebration:variant.celebration||CELEBRATION}};
}
export function answerPremiumPitch(s,accepted){s.premiumPitch={...(s.premiumPitch||{count:0}),declined:!accepted};}
