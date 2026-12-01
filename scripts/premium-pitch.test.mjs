import test from 'node:test';
import assert from 'node:assert/strict';
import {premiumPitchCard,answerPremiumPitch,PITCH_FIRST_DAY,PITCH_INTERVAL_DAYS,PITCH_VARIANT_IDS} from '../src/strategy/premium-pitch.mjs';
const game=day=>({day,status:'active',characters:[{id:'playerCrew0',name:'Casey'},{id:'playerCrew1',name:'Felicity'}]});
const free={premium:false,available:true,weekEnded:true};
test('the Premium pitch waits for week three, then asks every ten weeks forever',()=>{
 const s=game(PITCH_FIRST_DAY-7);
 assert.equal(premiumPitchCard(s,[],free),null);
 s.day=PITCH_FIRST_DAY;assert.ok(premiumPitchCard(s,[],free));
 s.day+=7;assert.equal(premiumPitchCard(s,[],free),null);
 for(let i=0;i<20;i++){s.day+=PITCH_INTERVAL_DAYS;answerPremiumPitch(s,false);assert.ok(premiumPitchCard(s,[],free),`ask ${i+2} still shows`);}
});
test('Premium players, unavailable stores and mid-week turns never see it',()=>{
 assert.equal(premiumPitchCard(game(50),[],{...free,premium:true}),null);
 assert.equal(premiumPitchCard(game(50),[],{...free,available:false}),null);
 assert.equal(premiumPitchCard(game(50),[],{...free,weekEnded:false}),null);
});
test('all seven variants appear, with moment-specific ones at the right moments',()=>{
 const s=game(PITCH_FIRST_DAY),seen=new Set();
 const moments=[[],[{action:{},success:false,title:'x'}],[{action:{},success:true}]];
 for(let i=0;i<21;i++){const card=premiumPitchCard(s,moments[i%3],free);seen.add(card.premiumPitch.variant);answerPremiumPitch(s,i%2===0);s.day+=PITCH_INTERVAL_DAYS;}
 assert.deepEqual([...seen].sort(),[...PITCH_VARIANT_IDS].sort());
 const after=game(30);after.premiumPitch={count:1};const loss=premiumPitchCard(after,[{action:{},success:false,title:'Lost'}],free);
 assert.equal(loss.premiumPitch.variant,'close-loss');
 assert.equal(loss.speakerName,'Casey');assert.equal(loss.reactions.length,2);
});
