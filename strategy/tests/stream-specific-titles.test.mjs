import test from 'node:test';
import assert from 'node:assert/strict';
import {VICE_OPPORTUNITIES,STREAM_PEOPLE} from '../classic-data/vice-city.js';
import {STREAM_CITIES} from '../stream-cities/index.js';
import {brandIn} from '../classic-stream-deals.js';
import * as S from '../classic-star.js';
import * as C from '../classic.js';

// Fortune's specificity rule (2026-11-30): every opportunity names a real show, venue, brand or one of the game's people.
// Nothing says "someone", "a cable show" or "a small streamer", and no city borrows Miami's places or people.
const MIAMI=/Versailles|Bird Bowl|Grove House|Metromover|Bayfront|Worldcenter|Wynwood|Brickell|Club Space|Knight Center|Chase Stadium|Kaseya|Hard Rock Bet|WPLG|Pollo Tropical|loanDepot|Noah Blake|Priya Dev|Kai Cenat|Clip King/;
const VAGUE=/\b(someone|somebody|a small streamer|a mid-size|a cable (show|talk show|dating show)|a top-50 streamer|a famous|a celebrity|a movie star|an athlete|a reality-TV star|a local (radio|pizza)|a betting app|a crypto casino|a global brand|a phone company|a dealer lends)\b/i;
const titles=[];
for(const o of VICE_OPPORTUNITIES)o.tiers.forEach(t=>titles.push(['vicecity',o.id,t.name]));
for(const c of STREAM_CITIES){
 for(const o of VICE_OPPORTUNITIES){const r=c.renames[o.id];(r?.names||o.tiers.map(t=>t.name)).forEach(n=>titles.push([c.id,o.id,n,!r]));}
 for(const o of c.opportunities)o.tiers.forEach(t=>titles.push([c.id,o.id,t.name]));
}

test('no opportunity title is vague',()=>{
 const bad=titles.filter(([,,n])=>VAGUE.test(n.replace(/\{caller\|([^}]+)\}/g,'$1')));
 assert.deepEqual(bad,[]);
});
test('no streamer city borrows Miami places or people in an opportunity title',()=>{
 const bad=titles.filter(([c,,n])=>c!=='vicecity'&&MIAMI.test(n));
 assert.deepEqual(bad,[]);
});
test('a {caller|…} title names one of that city’s own people',()=>{
 for(const [c,id,n] of titles)for(const [,name] of n.matchAll(/\{caller\|([^}]+)\}/g)){
  const p=S.celebrityNamed(name);
  assert.ok(p,`${c} ${id}: ${name} isn't one of the game's people`);
  if(c!=='vicecity')assert.equal(p.city,c,`${c} ${id}: ${name} lives in ${p.city||'Miami'}`);
 }
});
test('the person a title names makes the call, and a streamer who walks up takes the {caller} place',()=>{
 const s=C.createClassicGame({name:'Nova',seed:3});S.ensureStar(s);
 const o=S.opportunity('sl-collab');
 const phoned=S.starInternals.makeOffer(s,o,4,'test');
 assert.equal(S.offerName(phoned),'Ride east with Aragorn and a company of Rangers');
 assert.equal(phoned.caller?.name,'Aragorn');
 const met=S.starInternals.makeOffer(s,o,4,'test',{face:S.celebrityNamed('Legolas')});
 assert.equal(S.offerName(met),'Ride east with Legolas and a company of Rangers');
});
// Fantasy World has no other cities to fly to (STREAM_CITIES is empty), so the old London check becomes the Realms' own:
// an everyday opportunity is called in by one of the Realms' people, never a leftover Popstar celebrity.
test('in the Realms an everyday opportunity is called in by one of the Realms’ own people',()=>{
 for(const seed of [3,4,5]){
  const s=C.createClassicGame({name:'Nova',seed});S.ensureStar(s);
  for(const id of ['sl-celeb-guest','sl-brand','sl-meetup','sl-talkshow','sl-fight']){
   const made=S.starInternals.makeOffer(s,S.opportunity(id),1,'test');
   if(!made.caller?.name)continue;
   assert.ok(S.celebrityNamed(made.caller.name)?.vice,`${id}: ${made.caller.name} is not one of the Realms' people`);
  }
 }
});
test('a brand job is for the brand the offer names',()=>{
 assert.equal(brandIn('Secretlab sends a chair and a cheque'),'Secretlab');
 assert.equal(brandIn('Activision’s early-access weekend for the next Call of Duty'),'Activision');
 assert.equal(brandIn('Mr Bigg’s sponsors one stream'),'Mr Bigg’s');
});
