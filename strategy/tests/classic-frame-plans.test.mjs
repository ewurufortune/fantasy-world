// Every framed scene, in every city: each place's actions, each career move at each tier, each opportunity and each
// thing you do with a star, played back to back so the variety code's repeat branches run too. Every word the frame
// player reads must be a string, and filling it in (your name, who you're with, your song) must not throw.
import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';

// plans.ts imports its neighbours without extensions, the way Metro resolves them.
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
 try{return await next(spec,ctx);}catch(e){
  if(!/^\\.{1,2}\\//.test(spec))throw e;
  for(const ext of ['.ts','.tsx']){try{return await next(spec+ext,ctx);}catch{}}
  throw e;
 }
}`),import.meta.url);

const Star=await import('../classic-star.js');
const {CITIES,CITY_MOVES,CITY_OPPORTUNITIES}=await import('../classic-cities.js');
const {STAR}=await import('../classic-data/star.js');
const {LOVE}=await import('../classic-data/love.js');
const {DRAMA}=await import('../classic-data/drama.js');
const {SOCIAL_OPPS,SERIES_OPPS}=await import('../classic-data/social-posts.js');
const {forgetFrames}=await import('../classic-frame-variety.js');
const {framePlan,fill}=await import('../../src/classic/frames/plans.ts');

const TEXT=['caption','title','sub','from'];
const words={name:'Nova Reign',with:'Kai',song:'Glow'};
function check(result,place,label){
 const plan=framePlan(result,place,'starter');
 if(!plan)return 0;
 for(const k of TEXT)assert.equal(typeof plan[k],'string',`${label}: ${k} is ${plan[k]}`);
 if(plan.tag!==undefined)assert.equal(typeof plan.tag,'string',`${label}: tag is ${plan.tag}`);
 for(const k of ['lines','comments']){
  assert.ok(Array.isArray(plan[k]),`${label}: ${k} is not a list`);
  plan[k].forEach((t,i)=>assert.equal(typeof t,'string',`${label}: ${k}[${i}] is ${t}`));
 }
 assert.ok(plan.beats.length>0,`${label}: no beats`);
 // What FramePlayer does with them.
 for(const k of TEXT)fill(plan[k],words);
 if(plan.tag)fill(plan.tag,words);
 [...plan.lines,...plan.comments].forEach(t=>fill(t,words));
 return 1;
}

const ALL_MOVES=[...STAR.moves,...CITY_MOVES];
const OPPS=[...STAR.opportunities,...CITY_OPPORTUNITIES,...LOVE.opportunities,...DRAMA.storyOpportunities,...SOCIAL_OPPS,...SERIES_OPPS];

for(const c of CITIES)test(`every framed scene in ${c.name||c.id} plays without missing words`,()=>{
 const s={week:1,star:{city:c.id}};
 const places=Star.placesHere(s);
 let framed=0;
 // Twice over, so the second pass runs into repeats of the same place, person and kind.
 for(let pass=0;pass<2;pass++){
  forgetFrames();
  for(const p of places){
   for(const m of ALL_MOVES.filter(m=>m.place===p.id)){
    for(const w of [null,'Kai'])framed+=check({kind:'move',id:m.id,place:p.id,title:Star.here(m.name||''),with:w},p.id,`${c.id}/${p.id}/move ${m.id}`);
   }
   for(const o of OPPS){
    const title=Star.here(o.tiers?.[0]?.name||o.name||'');
    framed+=check({kind:'offer',id:o.id,title,place:p.id,with:'Kai'},p.id,`${c.id}/${p.id}/offer ${o.id}`);
   }
   for(const social of ['photo','date','breakup','chat'])framed+=check({kind:'social',social,with:'Kai',who:'Kai'},p.id,`${c.id}/${p.id}/social ${social}`);
  }
  for(const a of STAR.actions)for(let tier=0;tier<5;tier++){
   framed+=check({kind:'action',id:a.id,tier,title:`${a.name||a.id} with Kai`},null,`${c.id}/action ${a.id} tier ${tier}`);
   framed+=check({kind:'action',id:a.id,tier,title:''},null,`${c.id}/action ${a.id} tier ${tier} (untitled)`);
  }
 }
 assert.ok(framed>100,`only ${framed} framed scenes ran`);
});

test('fill leaves missing words empty instead of crashing',()=>{
 assert.equal(fill(undefined,words),'');
 assert.equal(fill(null,words),'');
 assert.equal(fill('{name} with {with}',words),'Nova Reign with Kai');
});
