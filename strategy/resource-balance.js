import {backgroundGroups} from './backgrounds.js';
// Apply the October economy adjustment once. Banked cash and past receipts stay intact.
export function applyResourceBalance(s){
 if(!s.annual||s.scenario!=='lovelace')return;
 const partners=backgroundGroups(s);
 if(!s.resourceIncomeBalance){
  for(const g of s.groups){
   if(g.audience)continue;
   if(g.id==='playerTeam'||partners.includes(g.id)){if(g.income===14)g.income=6;}
   else if(g.id==='web'){if(g.income===18)g.income=8;}
   else if(g.id!=='students'&&g.income===8)g.income=4;
  }
  s.resourceIncomeBalance=1;
 }
 if(s.resourcePeopleBalance)return;
 const next=g=>g.people===36?(g.id==='playerTeam'?24:partners.includes(g.id)?12:g.people):g.people;
 const total=side=>s.groups.filter(g=>g.side===side).reduce((n,g)=>n+next(g),0);
 const sum=list=>(list||[]).reduce((n,a)=>n+(a.people||0),0);
 const reserved=sum(s.actions)+sum(s.music?.pending)+sum(s.music?.productions)
  +sum((s.performances||[]).filter(t=>['scheduled','active'].includes(t.status)))
  +sum((s.brands||[]).flatMap(b=>b.collections||[]).filter(c=>c.status==='preparing'));
 // Retry as work finishes, instead of stranding booked projects with too few crew.
 if(reserved>total('movement')||sum(s.regimeActions)>total('regime'))return;
 for(const g of s.groups)g.people=next(g);
 s.resourcePeopleBalance=1;
}
