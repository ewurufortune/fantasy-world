import {pressureThreats} from '../../strategy/pressure-story.js';
export function rivalryScenes(s,e){
 const r=e.rivalry;if(!r)return [];
 const boss=s.characters.find(c=>c.id===r.broker),rival=s.characters.find(c=>c.id===r.rival),manager=s.characters.find(c=>c.id==='playerCrew0');
 if(!boss||!rival)return [];
 const key=`rivalry-${e.id}`,cards=[];
 const add=(speaker,line,extra={})=>cards.push({id:e.id,day:e.day,category:'Industry rivalry',location:'backstage',sceneKey:key,speaker:speaker.id,speakerName:speaker.name,attribution:`${speaker.name} · ${speaker.id===boss.id?'The Establishment':speaker.id===rival.id?'Competing artist':'Your manager'}`,line,action:5,emotion:'confident',flavor:true,outcome:e.title,details:r.title,nextLabel:'Continue',...extra});
 const choices=(answers,responses)=>({encounter:true,reactions:answers,reactionReplies:responses});
 if(r.phase==='challenge'){
  add(boss,`I hear you want to ${r.phrase}. So does ${rival.name}, and I’m backing that campaign. You’ve made a few friends, but don’t mistake that for having this sewn up.`,{dialogue:[{speaker:'narrator',text:`Backstage, ${boss.name} stops you before you can leave. The establishment figure has brought ${rival.name} along, and this clearly isn’t a friendly introduction.`}],...choices(['Then you’ll have to get used to seeing me here.','Why come tell me unless you’re worried?'],['Enjoy the attention. We’ll see who still answers your calls when you need something.','Because I would rather you hear it from me than find out at the last minute.'])});
  add(rival,`I wanted to ${r.phrase} before anyone started talking about you. I’m not stepping aside just because you’ve arrived.`,{emotion:'annoyed',...choices(['Good. I want to earn it.','You don’t have to like me.'],['Then I suppose we both have work to do.','I don’t. But you’re going to remember me.'])});
 }else if(r.phase==='pressure'){
  add(boss,`You’re getting closer to your goal, and people who used to take my calls are making time for you. I don’t like that. ${rival.name} still has my backing.`,{emotion:'angry',...choices(['Maybe they like what I’m doing.','You sound a lot less relaxed than last time.'],['Then let’s see whether they keep liking it when they have to choose.','You wanted my attention. Now you have it.'])});
 }else if(r.phase==='threat'){
  const actor=s.characters.find(c=>c.id===r.coordinator),target=s.groups.find(g=>g.id===r.target);if(!actor||!target||!manager)return [];
  add(manager,`${actor.name} is acting for ${boss.name}. They’ve told your supporters in ${target.name} to ${pressureThreats[r.pressureVariant??0].replaceAll('Lucian',boss.name)}. They want ${rival.name} to get “${r.title}” instead of you! Your supporters haven’t given in, but this could scare them away.`,{location:'office',emotion:'concerned',details:`Intimidation is scheduled to finish in ${Math.max(0,r.end-e.day)} days. It can raise group fear and lower enthusiasm; it does not automatically remove your milestone.`,...choices(['I’m not giving up because they’re scared of competition.','I need to make sure my supporters are all right.'],['Then keep your supporters close. They’re the ones taking the pressure.','A favor can help rebuild their confidence. We’ll find out whether the threat worked when the assignment ends.'])});
 }else if(r.phase==='won'){
  add(boss,`Congratulations. You managed to ${r.phrase}, even with me backing someone else. I won’t pretend I’m pleased.`,{emotion:'annoyed',...choices(['I hope you were watching.','You could have just wished me luck.'],['I was. That’s why we’re having this conversation.','And you could have chosen an easier person to embarrass. Enjoy your moment.'])});
 }else if(r.phase==='missed'&&manager){
  add(manager,`You didn’t manage to ${r.phrase} this year. I know it hurts after all that pressure, but it doesn’t mean ${rival.name} won. We know which requirements we missed, and we still have other opportunities.`,{location:'office',emotion:'soft',...choices(['I’m angry, but I’m not done.','Let me look at what went wrong.'],['Good. We’ll choose our next move when you’re ready.','The milestone has the requirements. We can work on those or choose another goal.'])});
 }
 return cards;
}
