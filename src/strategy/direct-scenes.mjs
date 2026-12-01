import {encounter} from './tactic-encounters.mjs';
import {TONES,tacticRequest,tacticReply} from './tactic-dialogue.mjs';
import {memberOf} from '../../strategy/membership.js';
import {suppressEstablishmentScene,intimidationScene} from './intimidation-scenes.mjs';
export function isEstablishmentTraining(e){return e.opponentAction?.tactic==='trainRegime'||(e.type==='training'&&/repression|regime|establishment/i.test(e.detail||''));}
export function completedSceneEvent(e){return e.type==='movement'&&!!e.action&&typeof e.success==='boolean'&&!/^Canceled:/.test(e.title||'');}
// Presentation-only randomness: stable for a completed action, independent of its result
// and of the simulation RNG. Reloading cannot reroll the request or the outcome.
export function requestTone(e){
 const key=JSON.stringify([e.id,e.day,e.action?.tactic,e.action?.target,e.action?.coordinator]);
 let hash=2166136261;
 for(const char of key)hash=Math.imul(hash^char.charCodeAt(0),16777619);
 return TONES[(hash>>>0)%TONES.length];
}
const live=c=>c&&c.id!=='ivan'&&c.status==='available';
export function directScene(s,e,card){
 if(!e||!completedSceneEvent(e))return card;
 const a=e.action,t=a.tactic,target=s.characters.find(c=>c.id===a.target),group=s.groups.find(g=>g.id===(target?.group||a.target)),coordinator=s.characters.find(c=>c.id===a.coordinator);
 const members=s.characters.filter(c=>memberOf(c,group?.id)&&live(c));
 const gained=members.find(c=>(e.detail||'').includes(`${c.name} learned `));
 const voice=target&&live(target)?target:t==='train'?(gained||members[0]):t==='rest'&&live(coordinator)?coordinator:members.find(c=>c.id!==a.coordinator)||members[0];
 if(!voice)return {...card,flavor:false,dialogue:undefined,setup:undefined,line:card.outcome||card.line,reactions:undefined,encounter:false,impact:undefined};
 const who='you',detail=e.detail||'';
 const leader=a.coordinator==='ivan'?'me':a.coordinator===voice.id?'you':coordinator?.name||'the coordinator';
 const requests={
 charity:`We want to offer some practical help to ${who}. Will you give us a chance?`,
 meetGroup:`I’d like to talk with ${who} about supporting me.`,
 socialEvent:`I organized this gathering so I can get to know ${who}. Come join us.`,
 concert:`This performance is for ${who}. I want to show you why I deserve your support.`,
 picket:`We’re bringing our message directly to ${who}. Please hear us out.`,
 dramatize:'We’re making a public statement to draw attention to me. I want to know whether it speaks to you.',
 symbol:'We’re displaying this symbol to show where I stand. Does the message mean something to you?',
 wear:'I’m wearing my symbol to make my support clear. Will you support us too?',
 harass:'You keep defending Lucian’s people. Would they defend you if it cost them something?',
 changeLeader:`I’m asking everyone to put ${leader} in charge. Will you back that change?`,
 funeral:'We’re here to remember the person we lost and stand together. Will you stand with us?',
 hunger:'I’m refusing food to draw attention to our cause. Will you hear our appeal?',
 hide:'I need to keep a low profile for a while. Can we arrange that?',
 leave:'I need to leave the country for now. Can we make the arrangements?',
 travel:'I’m arranging a visit so we can work together in person.',
 };
 // Each alternate is a whole request, not a generic quip attached to a task.
 const humble={
 charity:`We’ve brought some help for ${who}. It won’t solve everything, but will you let us contribute?`,
 socialEvent:`Thanks for coming to our gathering. I’d like to get to know ${who} a little better.`,
 concert:`Thanks for coming to our show. I hope this performance gives ${who} a reason to support me.`,
 picket:`We’re here on this picket line to ask ${who} for support. Please give us a moment to explain.`,
 dramatize:'We’ve put together this public demonstration to draw attention to me. Will you give our message a chance?',
 symbol:'We’ve put up this symbol for me. I hope it gives you a reason to hear us out.',
 wear:'I’m wearing my symbol today. I’d appreciate your support, if our message means something to you.',
 harass:'I used to respect you. Watching you defend the people pushing us around is embarrassing.',
 changeLeader:`I’m asking the circle to consider ${leader} for leadership. Will you support that change?`,
 funeral:'Thank you for coming to remember the person we lost. We need each other right now. Will you stand with us?',
 hunger:'I’ve begun this hunger strike because I need our appeal to be heard. Will you listen?',
 hide:'I need the time out of sight we discussed. Can you help me keep a low profile?',
 leave:'It’s time for the move we planned. Can you help me leave the country?',
 travel:'Thanks for welcoming me on this visit. I hope we can work together while I’m here.',
 };
 const egotistical={
 charity:`We’ve brought help for ${who}. I want to be the one people remember showing up. Will you accept it?`,
 socialEvent:`I put this gathering together to bring ${who} closer to me. Come spend time with us—I think you’ll want to stay.`,
 concert:`This is our show, and I want to make an impression on ${who}. Give us your attention. I intend to earn your support tonight.`,
 picket:`We’ve brought this picket line to ${who}. I’m not here to be ignored. Will you hear our case and back us?`,
 dramatize:'I put this public demonstration together to get people looking at me. Now that I have your attention, will you back us?',
 symbol:'We’ve put our symbol on display. I want people to recognize me everywhere. Will you stand with us?',
 wear:'I’m wearing my symbol. I want people to see me and know exactly where I stand. Will you stand with me?',
 harass:'Go on, tell everyone why you’re so desperate to keep the establishment happy. I’m listening.',
 changeLeader:`I called for this leadership change because I want ${leader} in charge. I’m asking you to back that choice.`,
 funeral:'We’re here to remember the person we lost. I want to lead the show of solidarity. Will you stand with us?',
 hunger:'I’ve started this hunger strike. I intend to make myself impossible to ignore. Will you hear our appeal?',
 hide:'It’s time for the plan to keep me out of sight. I want to return on my own terms. Can you arrange it?',
 leave:'It’s time for the move we planned. I want to leave the country on my terms. Can we get this done?',
 travel:'I made this visit because I want to work with you. I have big plans for my career. Will you hear them?',
 };
 const tone=requestTone(e);
 const request=tacticRequest(t,tone)||(tone==='humble'?humble[t]:tone==='haughty'?egotistical[t]:requests[t])||requests[t]||`I arranged this meeting to ask ${who} for help with our next step.`;
 let yes='I’m interested. You’ve made progress with us.',no='I’m not convinced. You’ll need to do more to win our support.';
 if(['meet','fraternize','recruit'].includes(t)){
  yes=t==='recruit'&&detail.includes('joins personally')?'Yes. I’m joining your circle.':t==='recruit'&&detail.includes('fear prevents')?'I want to help, but I’m too afraid to join right now.':voice.side==='movement'&&t!=='recruit'?'You have my support. I’m glad we talked.':'I’m interested, but you need to convince me a little more before I commit.';
  no='No, I’m not ready to back you. You haven’t convinced me.';
 }
 if(t==='fundraise'){yes='Yes. We’ll contribute.';no='No. We’re not contributing this time.';}
 if(['community','charity'].includes(t)){yes='Thank you. This helps, and I trust you more.';no='This hasn’t earned our trust. We need something different.';}
 if(t==='press'){yes='Your message makes sense to me. I’m more willing to trust you.';no='I heard your message, but it didn’t convince me.';}
 if(['boycott','strike','noncooperation'].includes(t)){yes='The appeal worked. Our group is pulling back its backing for the establishment.';no='Our group isn’t willing to pull back its backing this time.';}
 if(t==='rest'){yes='I feel better. I’m more ready to get back to work.';no='I’m still on edge. The break didn’t help this time.';}
 if(t==='changeLeader'){yes=`The change is agreed. ${a.coordinator==='ivan'?'You lead':(coordinator?.name||'The new leader')+' leads'} our circle now.`;no='The challenge didn’t succeed. Our circle’s leadership stays the same.';}
 if(t==='train'){const marker=`${voice.name} learned `,skill=detail.includes(marker)?detail.split(marker)[1].split(/[;.]/)[0]:null;yes=no=skill?`I’ve learned ${skill}. I’m ready to put it to use.`:'I haven’t gained a new skill yet. I need more practice.';}
 if(t==='socialEvent'){yes='Come join us. I’d like to get to know you better.';no='I’m not interested in getting closer right now.';}
 if(t==='concert'){yes='That connected with me. I’m more interested in you.';no='The performance didn’t win me over.';}
 if(t==='harass'){yes="Don’t embarrass me in front of everybody! But... you’re right. I’ve been defending people who wouldn’t do the same for me.";no="You came over here to humiliate me? Get out of my face. You haven’t changed my mind.";}
 if(t==='hide'){yes='You can keep a lower profile for now.';no='The plan to keep a lower profile didn’t work.';}
 if(t==='leave'){yes='The relocation went through.';no='The relocation didn’t go through.';}
 if(t==='travel'){yes='The visit went ahead.';no='The visit didn’t go ahead.';}
 const replyKind=t==='fraternize'?'hang':t==='meet'?(voice.side==='movement'?'ally':'progress'):['community','charity'].includes(t)?'community':['boycott','strike','noncooperation'].includes(t)?'withdraw':['fundraise','press'].includes(t)?t:null;
 const reply=tacticReply(replyKind,e.success,(String(e.id).split('').reduce((n,c)=>n+c.charCodeAt(0),0))%3);
 if(reply){if(e.success)yes=reply;else no=reply;}
 const location=['train'].includes(t)?'rehearsal':t==='rest'?'hotel':t==='concert'?'club':t==='press'?'podcast':['socialEvent','fundraise'].includes(t)?'rooftop':['protest','picket','strike','community','dramatize','harass'].includes(t)?'street':t==='changeLeader'?'office':'cafe';
 return encounter(s,e,{...card,direct:true,dialogueRevision:4,requestTone:tone,flavor:true,sceneKey:`direct-${e.id}`,location,speaker:voice.id,speakerName:voice.name,attribution:`${voice.name} · ${group?.name||voice.role}`,dialogue:[{speaker:'player',text:request,action:5}],line:e.success?yes:no,outcome:card.outcome||card.line,details:card.details,action:e.success?2:3,setup:undefined,reactions:undefined,encounter:false,impact:undefined,performance:false,nextLabel:'Continue'});
}
export function conversationBeats(s,cards,events){return cards.filter(card=>{const e=events.find(e=>e.id===card.id);return !e||!isEstablishmentTraining(e);}).map(card=>directScene(s,events.find(e=>e.id===card.id),card));}
// Rebuild pending tactic cards too, so old conversations do not remain in an existing save.
export function simplifySavedRecap(s){
 const recap=s.sceneUpdates;if(!recap)return;
 const cards=[];let index=0;
 for(let i=0;i<recap.cards.length;i++){
  const card=recap.cards[i],e=(s.log||[]).find(e=>e.id===card.id);
  if(/-(response|affected)$/.test(String(card.id))||e&&(isEstablishmentTraining(e)||suppressEstablishmentScene(e)))continue;
  if(card.flavor&&!e&&!card.direct)continue;
  const intimidation=e?.opponentAction?intimidationScene(s,e):null;
  if(e?.opponentAction&&!intimidation)continue;
  if(i<recap.index)index++;
  if(intimidation){cards.push({...card,...intimidation});}
  else cards.push(card.direct&&card.dialogueRevision===4?card:e?directScene(s,e,card):card);
 }
 if(index>=cards.length)delete s.sceneUpdates;else s.sceneUpdates={...recap,cards,index};
}

// Stable scene variation: dialogue advances and save reloads must not move the cast.
export function cafeMeetingSeated(sceneKey){
 let hash=2166136261;
 for(const char of String(sceneKey))hash=Math.imul(hash^char.charCodeAt(0),16777619);
 return (hash>>>0)%2===0;
}
