import {isAudience} from './audience.js';
import {groupOffers} from './group-offerings.js';
const year=day=>Math.floor(Math.max(0,day-1)/365)+1;
export const brandPeople=s=>(s.brands||[]).flatMap(b=>b.collections||[]).filter(c=>c.status==='preparing').reduce((n,c)=>n+c.people,0);
export function backingBusy(s,id){return (s.music?.pending||[]).some(a=>a.groupId===id)||(s.music?.productions||[]).some(a=>a.backing?.group===id)||(s.performances||[]).some(a=>['scheduled','active'].includes(a.status)&&a.backing?.group===id)||(s.brands||[]).some(b=>b.collections.some(a=>a.status==='preparing'&&a.backing?.group===id));}
export function backingActive(s,b){return !!b&&s.groups.some(g=>g.id===b.group&&g.side==='movement'&&!g.disruption);}
export function backingOptions(s,kind='music',productType){
 const team=s.characters.find(c=>c.id==='ivan')?.group;
 return s.groups.filter(g=>!isAudience(g)&&g.id!==team).flatMap(g=>{
  const same=s.music?.promotionYear===year(s.day),remaining=Math.max(0,(same?s.music?.cooldowns?.[g.id]||0:0)-s.day),cooldown=14*2**Math.min(20,same?s.music?.groupUses?.[g.id]||0:0);
  const reason=g.side!=='movement'?'Bring this group into your circle':g.disruption?'Group is disrupted':backingBusy(s,g.id)?'Group is already assigned':remaining?`Ready in ${remaining} days`:null;
  return groupOffers(g.id,kind,productType).map(o=>({...o,group:g.id,groupName:g.name,cooldown,reason}));
 });
}
export function backingForecast(s,selection,kind,productType){
 if(!selection)return {cost:0,people:0,backing:null,error:null};
 const option=backingOptions(s,kind,productType).find(o=>o.group===selection.group&&o.effect===selection.effect);
 return {cost:option?.cost||0,people:option?.people||0,backing:option?{group:option.group,groupName:option.groupName,name:option.name,description:option.description,effect:option.effect,bonus:option.bonus,cost:option.cost,people:option.people}:null,error:option?.reason||(!option?'This group does not offer that backing for this project':null)};
}
export function backingBenefit(b,kind){if(!b)return '';return b.effect==='reviews'?`+${b.bonus.toFixed(1)} review score`:`+${Math.round(b.bonus*100)}% ${kind==='live'?'ticket demand':kind==='brand'?'product demand':'launch streams / sales · 7d'}`;}
export function reserveBacking(s,b,end){if(!b)return;s.music??={};if(s.music.promotionYear!==year(s.day)){s.music.promotionYear=year(s.day);s.music.cooldowns={};s.music.groupUses={};s.music.uses={};}s.music.cooldowns??={};s.music.groupUses??={};const uses=s.music.groupUses[b.group]||0;s.music.cooldowns[b.group]=end+14*2**Math.min(20,uses);s.music.groupUses[b.group]=uses+1;}
