// Source labels: celebrity-progression.xlsx, rows 8–14 of each named sheet.
// Points are game balancing, not a claim that subjective star quality can be measured.
export const CAREER_TRACKS=[
 {id:'fame',name:'Fame',help:'How many people recognize your name or face. Bad attention can raise this too.',stages:['Unknown','Locally noticed','Known in a niche','Breaking through','Mainstream name','International name','Enduring household name']},
 {id:'celebrity',name:'Celebrity',help:'How interested people are in your life and personality, even between releases.',stages:['No public interest','Personal curiosity','Emerging persona','Following your life','Regular celebrity coverage','Persona as a major attraction','Cultural fixture']},
 {id:'craft',name:'Star quality',help:'How strongly you hold people’s attention when you perform. Practice and bold choices can develop it.',stages:['No evident presence','Glimmers','Distinctive presence','Consistently compelling','Scene-stealing','Commanding presence','Exceptional magnetism']},
];
export function prepareCareer(s){s.career??={points:{fame:0,celebrity:0,craft:0},completed:[],choices:{},history:[]};for(const t of CAREER_TRACKS)s.career.points[t.id]??=0;s.career.completed??=[];s.career.choices??={};s.career.history??=[];return s.career;}
export const careerStage=(s,key)=>Math.min(6,Math.floor(Math.max(0,s.career?.points?.[key]||0)/100));
export function careerChoice(s,quest,choice){return s.career?.choices?.[quest]?.includes(choice)??s.progress[quest]?.decisions?.some(d=>d.id===choice)??false;}
export function completeCareerChapter(s,q,p){
 if(q.arc!=='career')return;
 const career=prepareCareer(s);if(career.completed.includes(q.id))return;
 const delta={};for(const t of CAREER_TRACKS){const gain=(q.careerReward?.[t.id]||0)+(p.careerDelta?.[t.id]||0),before=career.points[t.id];career.points[t.id]=Math.max(0,Math.min(600,before+gain));delta[t.id]=career.points[t.id]-before;}
 career.completed.push(q.id);career.choices[q.id]=(p.decisions||[]).map(d=>d.id);career.time=q.careerTime;career.history.push({id:q.id,title:q.title,time:q.careerTime,venue:q.venue,outcome:p.outcome,delta});p.reward.career=delta;
 const player=s.roster.find(c=>c.id==='player');if(player)player.celebrityTier=['E','E','D','C','B','A','S'][careerStage(s,'fame')];
}
