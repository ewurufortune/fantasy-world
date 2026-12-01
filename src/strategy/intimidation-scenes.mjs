import {entityDialogue} from './dialogue-wording.mjs';
import {pressureThreats,pressureIdentity} from '../../strategy/pressure-story.js';
export function suppressEstablishmentScene(e){
 if(e.type==='regime'||e.opponentAction)return e.opponentAction?.tactic!=='intimidate'||typeof e.success!=='boolean'||/^Cancel[le]*d:/i.test(e.title||'');
 return (e.type==='training'&&/repression|regime|establishment/i.test(e.detail||''))||
 (e.type==='intelligence'&&/^Opponent plan:/i.test(e.title||''))||
 (e.type==='leadership'&&/leader supports (regime|the establishment)/i.test(e.detail||''));
}
export function intimidationScene(s,e){
 if(e.opponentAction?.tactic!=='intimidate'||typeof e.success!=='boolean'||suppressEstablishmentScene(e))return null;
 const a=e.opponentAction,actor=s.characters.find(c=>c.id===a.coordinator),target=s.characters.find(c=>c.id===a.target)||s.groups.find(g=>g.id===a.target);
 if(!actor||!target)return null;
 let hash=2166136261;for(const c of JSON.stringify([e.id,e.day,a.id,actor.id,target.id]))hash=Math.imul(hash^c.charCodeAt(0),16777619);
 const ownTeam=target.id==='playerTeam'||target.playerTeam===true;
 const contact=s.characters.find(c=>c.id===target.leader&&!['dead','removed'].includes(c.status))||s.characters.find(c=>c.group===target.id&&c.id!=='ivan'&&!['dead','removed'].includes(c.status));
 const recipient=ownTeam?'our team':contact?`${contact.name} and their friends in ${entityDialogue(s,target)}`:entityDialogue(s,target);
 const {boss,rival}=pressureIdentity(s,a),contest=a.rivalry;
 const demand=pressureThreats[a.pressureVariant??(hash>>>0)%pressureThreats.length].replaceAll('Lucian',boss);
 const connection=actor.name===boss?'is using the establishment’s contacts to threaten':`is doing ${boss}’s dirty work and threatened`;
 const stakes=contest?` ${actor.id===rival?.id?`${actor.name} wants`:`They want ${rival?.name||'their chosen artist'} to get`} “${contest.title}” instead of you.`:'';
 const outcome=e.success?`The threat worked. ${ownTeam?'Our team is':'They’re'} frightened and less willing to get involved.`:`The intimidation failed. ${ownTeam?'We':'They'} refused to drop you just to keep ${boss} happy.`;
 const report=`${actor.name} ${connection} ${recipient}: ${demand}.${stakes} ${outcome}`;
 const allegiance=actor.name===boss?'I run the establishment.':`I’m working with ${boss}, and I’m not ashamed of it.`;
 const goal=contest?` ${actor.id===rival?.id?'I want':`We want ${rival?.name||'our artist'} to get`} “${contest.title}”. You’re in the way.`:'';
 const line=`${allegiance}${goal} I told ${recipient} to ${demand}. ${e.success?'Now they’re scared. How long do you think they’ll keep risking their own work for you?':'They refused. Fine! Let’s see how brave they feel when they need a favor from us.'}`;
 return {category:'Industry pressure',location:'backstage',sceneKey:`pressure-${e.id}`,speaker:actor.id,speakerName:actor.name,attribution:actor.name===boss?'The Establishment':`${actor.name} · Backed by ${boss}`,line,details:report,action:e.success?5:3,emotion:e.success?'confident':'angry',flavor:true,encounter:true,dialogue:[{speaker:'narrator',text:`${actor.name} ${connection} ${recipient}.${stakes} ${outcome}`}],outcome:'',nextLabel:'Continue',reactions:['You’re threatening my friends because you can’t beat me?','Tell your people I’m still here.'],reactionReplies:[e.success?'You can call it whatever you want. They’re the ones who have to decide how much you’re worth.':'Keep laughing. I haven’t forgotten whose side they chose.',actor.name===boss?'You’re speaking to the person who makes the calls. I heard you.':`I’ll tell ${boss} exactly what you said.`],intimidation:true};
}
