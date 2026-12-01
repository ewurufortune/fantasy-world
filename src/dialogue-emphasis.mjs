import names from './localization/proper-names.mjs';
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const terms=[...names,'Lucian Grange','Bodak W.A.P.','Bodak','Chinedu','Martin','Normani','Winnie','Felicity','Casey','Remy'];
const pattern=new RegExp('(?<![\\p{L}\\p{N}])('+[...new Set(terms)].filter(x=>x.length>2).sort((a,b)=>b.length-a.length).map(escape).join('|')+')(?![\\p{L}\\p{N}])','gu');
export function dialogueEmphasis(text){return text.split(/(\*\*[^*]+\*\*)/g).flatMap(part=>{
 if(part.startsWith('**')&&part.endsWith('**'))return [{text:part.slice(2,-2),bold:true}];
 const out=[];let end=0;for(const m of part.matchAll(pattern)){if(m.index>end)out.push({text:part.slice(end,m.index),bold:false});out.push({text:m[0],bold:true});end=m.index+m[0].length;}if(end<part.length)out.push({text:part.slice(end),bold:false});return out;
});}
