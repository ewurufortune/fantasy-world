import test from 'node:test';import assert from 'node:assert/strict';
import {runtime as E} from '../src/strategy/engine-runtime.js';
import {burnerPost,burnerStatus,burnerTargets,BURNER} from '../src/strategy/burner.mjs';
import {maybeOfferCollab,answerCollab,COLLAB} from '../src/strategy/collabs.mjs';
import {weeklyMessages,addMessages,answerMessage} from '../src/strategy/inbox.mjs';
import {newPlaques,plaqueWall} from '../src/strategy/plaques.mjs';
import {relationshipWeb} from '../src/strategy/relationship-web.mjs';
import {yearReview} from '../src/strategy/year-review.mjs';
import {recordQuote,quotable} from '../src/strategy/quotes.mjs';
import {tabloidCover} from '../src/strategy/tabloid.mjs';
import {presentationBeats} from '../src/strategy/presentation-beats.mjs';
import {addCampaignSocial} from '../src/strategy/campaign-social.mjs';
const game=()=>{const s=E.createGame(418,{background:'scratch',name:'Nova'});s.day=20;return s;};
const report=(day=21,extra={})=>({day,funds:130,change:0,music:{entries:[]},performances:[],releases:[],...extra});

test('burner: weekly cooldown, rising risk, repeatable roll and real effects',()=>{
 const s=game(),target=burnerTargets(s)[0];assert.ok(target,'the establishment boss is always a target');
 const copy=structuredClone(s),first=burnerPost(s,{move:'shade',targetId:target.id}),again=burnerPost(copy,{move:'shade',targetId:target.id});
 assert.equal(first.exposed,again.exposed,'same save, same result');
 assert.throws(()=>burnerPost(s,{move:'defend'}),/day 27/);
 assert.equal(burnerStatus(s).risk,BURNER.baseRisk+BURNER.repeatRisk-BURNER.techSaving);
 assert.ok(s.socialFeed.pending.some(p=>p.kind==='burnerShade'));assert.ok(s.log.some(e=>e.type==='burner'));
 assert.throws(()=>{s.day+=7;burnerPost(s,{move:'shade',targetId:'nobody'});},/Choose who/);
});
test('burner exposure costs audience trust and appears as a scandal cover',()=>{
 const s=game();let post;for(let i=0;i<20&&!post?.exposed;i++){post=burnerPost(s,{move:'defend'});s.day+=7;}
 assert.ok(post.exposed,'repeated use eventually gets caught');
 const cover=tabloidCover(s,report(post.day+1));assert.match(cover.headline,/secret burner exposed/);assert.equal(cover.tone,'scandal');
});
test('collab offers are spaced out, pay once and move support',()=>{
 const s=game();s.groups.forEach(g=>g.side='movement');const offer=maybeOfferCollab(s);assert.ok(offer);assert.equal(maybeOfferCollab(s),null,'one open offer at a time');
 const artist=s.characters.find(c=>c.id===offer.artistId),before=artist.movement.legitimacy,funds=s.funds;
 answerCollab(s,offer.id,true);assert.equal(s.funds,funds+offer.fee);assert.equal(artist.movement.legitimacy,Math.min(100,before+COLLAB.support));
 assert.equal(answerCollab(s,offer.id,false),null,'answers are final');
 s.day+=COLLAB.gap-1;assert.equal(maybeOfferCollab(s),null);s.day+=1;assert.ok(maybeOfferCollab(s));
});
test('fan messages come from real events and a reply only counts once',()=>{
 const s=game(),r=report(21,{releases:['Midnight'],music:{entries:[{id:'m',name:'Midnight',kind:'track',rank:40,last:null}]}});
 const messages=weeklyMessages(s,r);assert.ok(messages.length>=2);assert.ok(messages.every(m=>!/\{\w+\}/.test(m.text)));assert.ok(messages.some(m=>/Midnight/.test(m.text)));
 assert.equal(weeklyMessages(s,report(21)).length,0,'quiet weeks bring no messages');
 addMessages(s,messages);addMessages(s,messages);assert.equal(s.inbox.length,messages.length);
 const sender=s.characters.find(c=>c.id===messages[0].from),before=sender.enthusiasm;
 answerMessage(s,messages[0].id,0);assert.ok(sender.enthusiasm>before);const after=sender.enthusiasm;answerMessage(s,messages[0].id,0);assert.equal(sender.enthusiasm,after);
});
test('plaques award each level once and only upgrade',()=>{
 const s=game();s.musicCatalog=[{id:'t',kind:'track',name:'Hit',releasedDay:1}];s.music??={};s.music.stats={t:{total:{streams:1200000}}};
 assert.deepEqual(newPlaques(s).map(p=>p.level),['gold']);assert.deepEqual(newPlaques(s),[]);
 s.music.stats.t.total.streams=6000000;assert.deepEqual(newPlaques(s).map(p=>p.level),['platinum']);assert.equal(plaqueWall(s)[0].level,'platinum');
});
test('relationship web only uses recorded sides, rivalries and logged outcomes',()=>{
 const s=game(),[a,b,c]=s.characters.filter(c=>c.id!=='ivan'&&!String(c.id).startsWith('playerCrew')&&c.side!=='movement').slice(0,3);
 s.log.push({id:9001,day:5,type:'alliance',title:`${a.name} changes personal allegiance`,detail:'movement → regime. Their group has its own allegiance.'});
 s.log.push({id:9002,day:6,action:{tactic:'fundraise',target:b.id},success:false,title:'x'});
 s.log.push({id:9003,day:7,action:{tactic:'community',target:c.id},success:true,title:'x'});
 const web=relationshipWeb(s),kind=id=>web.find(n=>n.id===id)?.kind;
 assert.equal(kind(a.id),'betrayal');assert.equal(kind(b.id),'refused');assert.equal(kind(c.id),'helped');assert.ok(web.some(n=>n.kind==='boss'));
 assert.ok(web.every(n=>n.id!=='ivan'&&!String(n.id).startsWith('playerCrew')));assert.ok(!web.some(n=>/owe/i.test(JSON.stringify(n.notes))));
});
test('year review appears only in the week that crosses the year end',()=>{
 const s=game();s.weeklySummaries=[{day:364,income:10,music:{streams:5000,payout:3}}];
 assert.equal(yearReview(s,report(364)),null);const review=yearReview(s,report(366));assert.equal(review.year,1);assert.equal(review.streams,5000);assert.equal(review.earned,13);
});
test('public answers are quoted back once in the tabloid and the feed',()=>{
 const s=game();assert.deepEqual(quotable({location:'podcast',speakerName:'Host'}),{kind:'podcast',about:'Host'});assert.equal(quotable({location:'office'}),null);
 recordQuote(s,{id:'c1',text:'Of course I want to be famous! Everyone does.',kind:'podcast'});recordQuote(s,{id:'c1',text:'again',kind:'podcast'});
 assert.equal(s.quotes.length,1);assert.equal(s.quotes[0].text,'Of course I want to be famous!');
 assert.match(tabloidCover(s,report(21)).headline,/Of course I want to be famous/);
 const posts=[];for(let i=0;i<3;i++){const f=addCampaignSocial(s,[],[]).find(c=>c.social?.feed);if(f)posts.push(...f.social.posts);s.day+=4;}
 assert.equal(posts.filter(p=>p.kind==='quote').length,1);
});
test('beats come before the update they introduce',()=>{
 const s=game(),manager=s.characters.find(c=>c.id==='playerCrew0'),who=s.characters.find(c=>c.id!=='ivan'&&c.side!=='movement');
 const turn={id:1,day:20,type:'alliance',title:`${who.name} changes personal allegiance`,detail:'movement → regime.'};
 const show={id:2,day:20,type:'performance',title:'Show complete',show:{venue:'The Roxy',attendance:400,capacity:500}};
 const award={id:3,day:20,type:'objective',title:'Awarded: Grammy Awards — Best Pop Solo Performance'};
 const out=presentationBeats(s,[{id:1},{id:2},{id:3,achievement:{kind:'award'}},{id:4,achievement:{kind:'spread'}}],[turn,show,award,{id:4,day:20,type:'objective',title:'Awarded: Vogue Cover'}]);
 assert.deepEqual(out.map(c=>c.voiceNote?'voice':c.dressingRoom?'dressing':c.ceremony?'ceremony':c.id),['voice',1,'dressing',2,'ceremony',3,4]);
 assert.match(out[0].voiceNote.text,new RegExp(manager.name));assert.equal(out[4].ceremony.nominees.filter(n=>n.id==='ivan').length,1);
});
test('collab requests require an owned circle, including secondary membership',()=>{
 const s=game();s.groups.forEach(g=>g.side='neutral');assert.equal(maybeOfferCollab(s),null);
 const artist=s.characters.find(c=>c.recordingArtist&&c.id!=='ivan'),g=s.groups.find(g=>g.id!==artist.group);
 g.side='movement';artist.groups=[g.id];
 s.characters.forEach(c=>{if(c.id!==artist.id)c.recordingArtist=false;});
 const offer=maybeOfferCollab(s);assert.equal(offer.artistId,artist.id);
 answerCollab(s,offer.id,true);s.day+=28;assert.equal(maybeOfferCollab(s),null,'same artist waits 180 days');
 s.day+=152;assert.equal(maybeOfferCollab(s).artistId,artist.id);
});
