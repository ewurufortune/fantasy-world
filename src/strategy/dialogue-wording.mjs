// Display labels stay unchanged; spoken group names use articles and sentence casing.
export function groupDialogue(group){
 if(!group)return 'the group';
 const name=group.name;
 if(group.properName)return /^the\s/i.test(name)?'the '+name.slice(4):name;
 if(group.playerTeam||/^Team\s|^Young Hollywood$|^Industry royalty$/i.test(name))return name==='Industry royalty'?'industry royalty':name;
 if(/^the\s/i.test(name))return 'the '+name.slice(4);
 const preserve=/^(A-list|Broadway|Disney|Hollywood|R&B|Latin|Afrobeats|K-pop|EDM|LGBTQ|Gen-Z)/.test(name);
 const phrase=preserve?name:name[0].toLowerCase()+name.slice(1);
 return 'the '+phrase.replace(/ Audience$/, ' audience');
}
export function entityDialogue(s,entity){return !entity?'the group':s.groups.some(g=>g.id===entity.id)?groupDialogue(entity):entity.name;}
export const sentenceStart=text=>text.charAt(0).toUpperCase()+text.slice(1);
const goals={crew:'headline Coachella',backing:'headline Madison Square Garden',coalition:'win the Grammy for Album of the Year',independent:'headline Glastonbury'};
export function goalDialogue(goal){const verb=goal.wording?.goalPhrase||goals[goal.id];return verb?{choose:`My goal is to ${verb}.`,ask:`How can I ${verb}?`,help:`Help me ${verb}.`}:{choose:`My goal is “${goal.title}”.`,ask:`What do I need for “${goal.title}”?`,help:`Let’s work on “${goal.title}”.`};}
export function tacticPlan(E,s,move){if(!move)return 'Let’s look at our options.';const r=move.request||move,c=E.character(s,r.coordinator)?.name||'our coordinator',target=E.character(s,r.target)||E.group(s,r.target),name=entityDialogue(s,target);const verbs={fraternize:`build connections with ${name}`,meet:`talk with ${name}`,community:`organize community work with ${name}`,fundraise:`raise funds with ${name}`,recruit:`ask ${name} to join us`,train:`run training for ${name}`,press:`speak to the press about our work with ${name}`,petition:`organize a petition aimed at ${name}`,boycott:`organize a boycott targeting ${name}`,strike:`organize a strike involving ${name}`,noncooperation:`organize noncooperation with ${name}`,protest:`organize a protest aimed at ${name}`,rest:'take time to recover'};return verbs[r.tactic]?`Let’s have ${c} ${verbs[r.tactic]}.`:`Let’s put ${c} in charge of “${E.tactic(r.tactic)?.name||move.title}”.`;}
export function plainUpdate(text=''){return text.replace(/\blegitimacy\b/gi,'trust').replace(/\bideology\b/gi,'agreement with our ideas').replace(/\bcompetencies\b/gi,'skills').replace(/\bcompetency\b/gi,'skill').replace(/\balliance membership\b/gi,'loyalty').replace(/\bfinancial support\b/gi,'financial backing');}
export function failedTactic(tactic,name){
 const lines={
  fraternize:`Our outreach to ${name} didn’t build more trust in our circle.`,
  meet:`Our meeting with ${name} didn’t persuade them to support our circle more.`,
  community:`Our community work with ${name} didn’t build trust or reduce their fear this time.`,
  recruit:`Our recruitment attempt with ${name} didn’t work. This attempt didn’t bring them into our circle.`,
  fundraise:`The fundraiser with ${name} didn’t bring in money.`,
  press:`Our publicity effort with ${name} didn’t increase audience trust.`,
  boycott:`Our boycott didn’t weaken ${name}’s financial backing for the establishment.`,
  strike:`Our strike didn’t weaken ${name}’s financial backing for the establishment.`,
  noncooperation:`Withdrawing cooperation didn’t weaken ${name}’s backing for the establishment.`,
  train:`Training with ${name} hit a setback. It didn’t give the group the confidence boost we wanted. Skill gains are reported separately.`,
  rest:`The recovery break with ${name} didn’t restore confidence this time.`,
  petition:`Our petition aimed at ${name} didn’t build more trust in our circle.`,
  protest:`Our protest aimed at ${name} didn’t gain the support we wanted.`,
 };
 return lines[tactic]||`Our assignment involving ${name} didn’t achieve its intended effect.`;
}
// Only use second person when the named individual is the actual listener.
export function addressedEntity(s,target,listener){return target&&target.id===listener&&s.characters.some(c=>c.id===target.id)?'you':entityDialogue(s,target);}
export function addressListener(text,listenerName){
 if(!text||!listenerName)return text;
 const escaped=listenerName.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 return text.replace(new RegExp(`(?<![\\w])${escaped}[’']s(?![\\w])`,'g'),'your')
 .replace(new RegExp(`(?<![\\w])${escaped}(?![\\w])`,'g'),'you')
 .replace(/\byou (stands|leads|wants|needs|knows|says|has|is|was)\b/g,(_,verb)=>'you '+({stands:'stand',leads:'lead',wants:'want',needs:'need',knows:'know',says:'say',has:'have',is:'are',was:'were'}[verb]))
 .replace(/^you\b/,'You').replace(/^your\b/,'Your');
}
export function sceneAddress(s,card,playerName){
 const listener=s.characters.find(c=>c.id===card.speaker)?.name;
 return {...card,setup:addressListener(card.setup,listener),dialogue:card.dialogue?.map(turn=>({...turn,text:addressListener(turn.text,turn.speaker==='player'?listener:playerName)})),line:addressListener(card.line,playerName)};
}
