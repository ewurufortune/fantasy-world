import {circles} from './industry-circles.js';
import {audienceRoster} from './industry-audiences.js';
export const INDUSTRY_ROSTER_VERSION=3;
export const industryScenario={title:'Entertainment circles',movement:'Your Movement',regime:'The Establishment',summary:'Build support across entertainment circles and five distinct audiences. Pursue any annual milestone independently.',briefing:'Choose a goal for this year. Win the circles and audience segments it needs before its deadline.',source:''};
const regime=new Set(['police','council','court','retail','agency','radio','spotify','luxury','mainstream','royalty']);
export const industryGroups=circles.map((circle,i)=>{
 const side=['students','web'].includes(circle.id)?'movement':regime.has(circle.id)?'regime':'neutral';
 const ms=side==='movement'?78:side==='neutral'?38:22,rs=side==='regime'?78:side==='neutral'?45:15;
 const fiction=circle.members.every(c=>c.fictional),section=circle.powerBase||'Social circles';
 return {sourceId:circle.sourceId||null,properName:!!circle.sourceId,id:circle.id,name:circle.name,short:circle.short,powerBase:section,audience:false,category:circle.id==='factory'?'Labor':circle.id==='radio'?'Media, Independent':'Business',district:['university','oldtown','riverside','civic'][i%4],side,people:circle.id==='students'?60:circle.id==='web'?25:20,income:circle.id==='students'?10:circle.id==='web'?8:4,base:10,leader:(circle.members.find(c=>c.name===circle.leaderName)||circle.members[0]).id,description:fiction?'A close-knit circle with connections across the industry.':'An entertainment circle whose members have connections across the industry.',movement:{ideology:ms,legitimacy:ms,financial:Math.max(8,ms-20)},regime:{ideology:rs,legitimacy:rs,financial:rs},fear:side==='movement'?24:35,enthusiasm:side==='movement'?72:55,x:90+(i%12%4)*200,y:100+Math.floor(i%12/4)*165,icon:section==='Music'?'♫':section==='Screen & stage'?'★':'◆'};
});
const memberMap=new Map();
for(const g of circles)for(const [i,c]of g.members.entries()){
 const existing=memberMap.get(c.id);
 if(existing){existing.groups.push(g.id);if(g.sourceId)Object.assign(existing,{bodyType:c.bodyType,skinTone:c.skinTone,recordingArtist:!!(c.recordingArtist||existing.recordingArtist)});}
 else memberMap.set(c.id,{...c,group:g.id,groups:[g.id],memberIndex:i});
}
const memberDefs=[...memberMap.values()];
memberDefs.push({id:'ivan',name:'The Player',group:'students',bodyType:0,skinTone:0,fictional:true,memberIndex:4});
export const industryCharacters=memberDefs.map((c,i)=>{
 const g=industryGroups.find(g=>g.id===c.group),side=c.id==='ivan'||['aleks','mirna'].includes(c.id)?'movement':g.side==='movement'?(c.memberIndex<2?'movement':c.memberIndex===2?'neutral':'regime'):c.memberIndex===0?g.side:c.memberIndex===1?'regime':'neutral';
 return {...c,side,role:c.id==='ivan'?'Artist & organizer':c.fictional?'Circle member':'Entertainer / industry professional',bio:c.fictional?`A member of ${g.name}.`:`${c.name} belongs to ${g.name}.`,portrait:i,portraitKey:'circle_'+c.id,skills:c.id==='ivan'?['Writing']:[['Writing','Organization','Negotiation','Public Speaking','Fundraising','Technology'][i%6]],qualities:[],profile:40+i%5*8,influence:g.leader===c.id?70:45+i%4*5,status:'available',until:0,location:g.id,fear:25,enthusiasm:70};
});
industryGroups.push(...structuredClone(audienceRoster.groups));
industryCharacters.push(...structuredClone(audienceRoster.characters));
