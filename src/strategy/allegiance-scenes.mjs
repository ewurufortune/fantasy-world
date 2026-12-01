const choose=(items,key)=>{let h=0;for(const c of String(key))h=(Math.imul(h,31)+c.charCodeAt(0))>>>0;return items[h%items.length];};
export function establishmentAllegiance(s,e){
 if(e.type!=='alliance'||e.detail?.match(/→\s*(movement|regime|neutral)/)?.[1]!=='regime')return null;
 const name=e.title.replace(/ changes (personal allegiance|sides).*$/,'');
 const personal=/changes personal allegiance/.test(e.title);
 const group=!personal?s.groups.find(g=>g.name===name):null;
 const individual=personal?s.characters.find(c=>c.name===name):null;
 const members=group?s.characters.filter(c=>c.group===group.id&&!['dead','removed'].includes(c.status)):individual?[individual]:[];
 const lead=members.find(c=>c.id===group?.leader)||members[0];
 const subject=group&&lead?`${lead.name}’s circle`:name;
 const boss=s.characters.find(c=>c.id===s.rivalry?.broker&&c.side==='regime')||s.characters.find(c=>c.id===s.alliances?.regime?.leader&&c.side==='regime');
 const power=boss?.name||'the establishment';
 const line=choose([
  `${subject} is taking orders from ${power} now.`,
  `${power} has brought ${subject} into line.`,
  `${subject} has fallen in line with the establishment. ${boss?`${boss.name} has more people to call on now.`:'They have more people to call on now.'}`,
  `${subject} is doing the establishment’s bidding now.`
 ],e.id);
 const names=members.map(c=>c.name).join(', ');
 const details=group?`${names?`That circle includes ${names}. `:''}${power} can now draw on the circle’s money and connections to work against you. Members who have sided with the establishment can be sent to pressure your supporters or help a rival get ahead. It doesn’t mean everyone in the circle has turned on you, but we need to watch who starts doing their dirty work.`:`${name} can now work against you for the establishment, including putting pressure on your supporters. ${boss?`${boss.name} has another person to call on.`:'They have another person to call on.'}`;
 return {line,details,reply:'What does that mean for us?',emotion:'concerned',action:12,followup:group?'Keep close to the people in that circle who still trust you. We don’t want the establishment turning them against you as well.':`Keep an eye on who ${name} approaches, especially among your supporters.`};
}
