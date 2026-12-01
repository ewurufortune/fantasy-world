import {chartArtists} from './music-releases.js';
import {recognitionMilestones} from './recognition.js';
// Game momentum, independent of permanent public profile.
export const ARTIST_BOOSTS={breakthrough:{points:300,days:28},established:{points:650,days:35},acclaimed:{points:1200,days:42},icon:{points:2200,days:56},legacy:{points:3000,days:70}};
const milestones=new Map(recognitionMilestones.map(m=>[m.id,m]));
const hash=text=>{let n=2166136261;for(const c of text){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return (n>>>0)/4294967296;};
export function artistMomentum(s,activity=s.music?.week||{},day=s.day){
 const seen=new Set(),boosts=[];
 for(const r of s.annualResults||[]){
  const key=`${r.id}:${r.year}`,milestone=milestones.get(r.id);
  if(!r.awarded||!milestone||!Number.isFinite(r.day)||r.day>day||seen.has(key))continue;
  seen.add(key);const rule=ARTIST_BOOSTS[milestone.tier]||ARTIST_BOOSTS.acclaimed,remaining=r.day+rule.days-day;
  if(remaining<=0)continue;
  boosts.push({id:key,title:r.title||milestone.title,expires:r.day+rule.days,remaining,points:rule.points*remaining/rule.days});
 }
 const musicPoints=Math.max(0,activity.streams||0)/10000+Math.max(0,activity.sales||0)/10;
 const milestonePoints=boosts.reduce((sum,b)=>sum+b.points,0);
 return {musicPoints,milestonePoints,points:musicPoints+milestonePoints,boosts};
}
export function closeArtistWeek(s){
 const m=s.music;if(m.artistChartDay===s.day)return;
 m.artistChartHistory??={};const previous=new Map((m.artistChart||[]).map(r=>[r.id,r.rank]));
 const week=Math.floor(s.day/7),seen=new Set();
 const rows=chartArtists.filter(a=>!seen.has(a.name)&&seen.add(a.name)).map(a=>{
  const id=`artist:${a.name}`,base=100+Math.pow(hash(`${s.seed}:${id}`),2)*2400;
  const wave=.65+.55*(1+Math.sin(week*.65+hash(id)*Math.PI*2))/2;
  return {id,name:a.name,artist:a.genre,owned:false,points:base*wave};
 });
 const momentum=artistMomentum(s);
 if(momentum.points>0)rows.push({id:'artist:player',name:s.characters.find(c=>c.id==='ivan')?.name||'You',artist:'Your current momentum',owned:true,...momentum});
 m.artistChart=rows.sort((a,b)=>b.points-a.points||a.id.localeCompare(b.id)).slice(0,100).map((r,i)=>{
  const rank=i+1,last=previous.get(r.id)||null,old=m.artistChartHistory[r.id];
  const entry={...r,rank,last,peak:Math.min(old?.peak||101,rank),weeks:(old?.weeks||0)+1,movement:last?(rank===last?'same':rank<last?'up':'down'):(old?'reentry':'new')};
  m.artistChartHistory[r.id]={peak:entry.peak,weeks:entry.weeks};return entry;
 });
 m.artistChartDay=s.day;m.artistMomentum=momentum;
}
